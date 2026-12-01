import {unzipSync} from 'fflate';
import {openRenderMediaR1049,CREATION_STORE_R1049} from './renderMediaDatabaseR1049.mjs';
import {verifyCreationBundleR1045,restoreCreationProjectR1049} from './system/creationWorkflowR1045.mjs';
import {byteReceiptR881} from './system/creationCanonR881.mjs';
export const CREATION_BUNDLE_CHANGE_R1049='omega-creation-bundle-changed-r1049';
const MAX_BYTES=32*1024*1024,MAX_TOTAL=128*1024*1024,MAX_ROWS=32,MAX_EXPANDED=64*1024*1024;
const names=new Set(['source.json','coordinates.csv','composition.svg','sonification.wav','audio.json','project.json','shells.obj','manifest.json']);
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
export async function verifyCreationZipR1049(bytes){
 if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>MAX_BYTES)throw Error('CREATION_ZIP_BOUND');
 const seen=new Set();let total=0;
 const files=unzipSync(bytes,{filter:entry=>{
  if(!names.has(entry.name)||seen.has(entry.name)||!Number.isSafeInteger(entry.originalSize)||entry.originalSize<=0||entry.originalSize>MAX_BYTES)throw Error('CREATION_ZIP_ENTRY_INVALID');
  seen.add(entry.name);total+=entry.originalSize;if(total>MAX_EXPANDED)throw Error('CREATION_ZIP_EXPANDED_BOUND');return true;
 }});
 if(!files['manifest.json']||files['manifest.json'].length>65536)throw Error('CREATION_ZIP_MANIFEST_BOUND');
 const manifest=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(files['manifest.json']));
 await verifyCreationBundleR1045(files,manifest);return {files,manifest};
}
async function inStore(mode,run){
 const db=await openRenderMediaR1049();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(CREATION_STORE_R1049,mode),store=tx.objectStore(CREATION_STORE_R1049);let value,reason;
  tx.oncomplete=()=>resolve(value);tx.onabort=()=>reject(reason||tx.error||Error('Creation media transaction refused'));tx.onerror=()=>{};
  const fail=e=>{reason=e instanceof Error?e:Error(String(e));try{tx.abort()}catch{reject(reason)}};
  try{run(store,v=>{value=v},fail)}catch(e){fail(e)}
 })}finally{db.close()}
}
export async function retainCreationZipR1049(bytes,signal,options={}){
 const {manifest}=await verifyCreationZipR1049(bytes);
 if(signal?.aborted)throw Error('CREATION_WORKFLOW_CANCELLED');
 const proof=await byteReceiptR881(bytes),id=options.id??crypto.randomUUID();
 if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))throw Error('CREATION_BUNDLE_ID_INVALID');
 const receipt={schema:'OMEGA_LOCAL_CREATION_BUNDLE_R1049',id,createdAt:new Date().toISOString(),address:manifest.address,stateId:manifest.stateId,objective:manifest.objective,sourceSha256:manifest.sourceSha256,sha256:proof.sha256,bytes:proof.byteSize,artifactCount:manifest.artifacts.length,authority:'LOCAL_VERIFIED_CREATION_BYTES_NOT_CANON_OR_HOST',canonicalMutation:false};
 const row={id,receipt,blob:new Blob([bytes],{type:'application/zip'})};
 if(signal?.aborted)throw Error('CREATION_WORKFLOW_CANCELLED');
 await inStore('readwrite',(store,done,fail)=>{
  const q=store.getAll();
  q.onsuccess=()=>{try{const rows=q.result;if(signal?.aborted)throw Error('CREATION_WORKFLOW_CANCELLED');if(rows.length>=MAX_ROWS||rows.reduce((n,x)=>n+x.blob.size,0)+row.blob.size>MAX_TOTAL)throw Error('Creation artifact capacity reached; download and explicitly remove a retained bundle first');store.add(row);done(receipt)}catch(e){fail(e)}};
 });
 if(typeof window!=='undefined')window.dispatchEvent(new Event(CREATION_BUNDLE_CHANGE_R1049));
 return receipt;
}
export async function listCreationBundlesR1049(){
 return inStore('readonly',(store,done)=>{const rows=[],q=store.openCursor();q.onsuccess=()=>{const cursor=q.result;if(cursor){rows.push(cursor.value.receipt);cursor.continue()}else done(rows.sort((a,b)=>String(b?.createdAt).localeCompare(String(a?.createdAt))))}});
}
export async function readCreationBundleR1049(id,{allowMissing=false}={}){
 if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))throw Error('CREATION_BUNDLE_ID_INVALID');
 const row=await inStore('readonly',(store,done)=>{const q=store.get(id);q.onsuccess=()=>done(q.result)});
 if(row===undefined&&allowMissing)return null;
 const r=row?.receipt;
 if(!r||row.id!==id||r.id!==id||r.schema!=='OMEGA_LOCAL_CREATION_BUNDLE_R1049'||r.canonicalMutation!==false||r.authority!=='LOCAL_VERIFIED_CREATION_BYTES_NOT_CANON_OR_HOST'||!hex(r.sha256)||!(row.blob instanceof Blob)||row.blob.type!=='application/zip'||row.blob.size!==r.bytes||r.bytes>MAX_BYTES)throw Error('CREATION_BUNDLE_STORAGE_RECEIPT_INVALID');
 const bytes=new Uint8Array(await row.blob.arrayBuffer());
 if((await byteReceiptR881(bytes)).sha256!==r.sha256)throw Error('CREATION_BUNDLE_STORED_DIGEST_MISMATCH');
 const result=await verifyCreationZipR1049(bytes),m=result.manifest;
 if(r.address!==m.address||r.stateId!==m.stateId||r.sourceSha256!==m.sourceSha256||r.objective!==m.objective||r.artifactCount!==m.artifacts.length)throw Error('CREATION_BUNDLE_RECEIPT_IDENTITY_MISMATCH');
 return {...result,receipt:r,blob:row.blob};
}
export async function removeCreationBundleR1049(id){
 if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))throw Error('CREATION_BUNDLE_ID_INVALID');
 await inStore('readwrite',(store,done)=>{store.delete(id);done(true)});
 if(typeof window!=='undefined')window.dispatchEvent(new Event(CREATION_BUNDLE_CHANGE_R1049));
}
export async function reopenCreationBundleR1049(id,storage,session,readRecord){
 const row=await readCreationBundleR1049(id);
 return restoreCreationProjectR1049(storage,session,row.files,row.manifest,readRecord);
}
