import {useEffect,useRef,useState} from 'react';
import {corpusState} from './corpusRuntime';
import {openRenderMediaR1049,VIDEO_STORE_R1049} from './renderMediaDatabaseR1049.mjs';
const STORE=VIDEO_STORE_R1049,MAX_BYTES=32*1024*1024,MAX_TOTAL=128*1024*1024,MAX_CLIPS=32;
type Frame={address:number;stateId:number;values:number[]};
type Receipt={schema:'OMEGA_LOCAL_TRAVERSAL_VIDEO_R1029';id:string;createdAt:string;sourceAddresses:number[];sourceSha256:string;sha256:string;bytes:number;mime:string;width:number;height:number;requestedSeconds:number;recordedSeconds:number;fps:number;authority:'LOCAL_SOURCE_MODEL_VIDEO_NOT_PROVIDER_OR_NATIVE';canonicalMutation:false};
type Clip={id:string;receipt:Receipt;blob:Blob};
const digest=async(value:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',value)),b=>b.toString(16).padStart(2,'0')).join('');
const database=():Promise<IDBDatabase>=>openRenderMediaR1049();
async function list():Promise<Clip[]>{const db=await database();try{return await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readonly'),q=tx.objectStore(STORE).getAll();q.onsuccess=()=>resolve(q.result as Clip[]);q.onerror=()=>reject(q.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}}
async function persist(clip:Clip){const db=await database();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE),q=store.getAll();let reason='';q.onsuccess=()=>{const rows=q.result as Clip[];if(rows.length>=MAX_CLIPS||rows.reduce((n,x)=>n+x.blob.size,0)+clip.blob.size>MAX_TOTAL){reason='Local video inventory full; download retained clips before explicitly removing one';tx.abort();return}store.add(clip)};tx.oncomplete=()=>resolve();tx.onabort=()=>reject(Error(reason||tx.error?.message||'Video storage transaction refused'));tx.onerror=()=>{}})}finally{db.close()}}
async function remove(id:string){const db=await database();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).delete(id);tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error||Error('Removal refused'))})}finally{db.close()}}
function frames(address:number,count:number):Frame[]{const out:Frame[]=[];for(let i=0;i<count;i++){if(!Number.isSafeInteger(address)||address<0||address>=20736)throw Error('Invalid source successor');const row=corpusState(address),m=row.metrics;const values=[m.continuity,m.plasticity,m.contradiction,m.burden,m.scar,m.evidence].map(Number);if(values.some(v=>!Number.isFinite(v)||v<0||v>1))throw Error('Invalid source metrics');out.push({address,stateId:row.stateId,values});address=Number(row.autoPing.dataNext)}return out}
function draw(ctx:CanvasRenderingContext2D,width:number,height:number,a:Frame,b:Frame,f:number,progress:number){
 const lerp=(x:number,y:number)=>x+(y-x)*f,v=a.values.map((x,i)=>lerp(x,b.values[i])),cx=width/2,cy=height/2,scale=height/720;
 ctx.fillStyle='#080d15';ctx.fillRect(0,0,width,height);
 // The geometry interpolates adjacent source packets, rather than a wall-clock-only animation.
 for(let ring=0;ring<12;ring++){const m=v[ring%6],radius=(90+ring*18)*scale;ctx.strokeStyle='rgba('+Math.round(80+120*v[2])+','+Math.round(120+100*v[0])+','+Math.round(150+90*v[1])+','+(.25+.55*m)+')';ctx.lineWidth=(1+m*2)*scale;ctx.beginPath();for(let j=0;j<=144;j++){const theta=j*Math.PI*2/144,phase=(a.address+(b.address-a.address)*f)/20736*Math.PI*2,r=radius*(1+.08*Math.sin(theta*12+phase)*m);const x=cx+r*Math.cos(theta+phase),y=cy+r*Math.sin(theta+phase)*(.65+.25*v[1]);if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.stroke()}
 ctx.fillStyle='#e1e9ee';ctx.font=Math.round(19*scale)+'px system-ui';ctx.fillText('OMEGA · SOURCE STATE TRAVERSAL',28*scale,38*scale);
 ctx.font=Math.round(13*scale)+'px monospace';ctx.fillText('STATE '+(a.address+1)+' → '+(b.address+1)+'   C '+v[0].toFixed(4)+'   Φ '+v[1].toFixed(4)+'   q '+v[2].toFixed(4),28*scale,64*scale);
 ctx.fillStyle='#31434d';ctx.fillRect(28*scale,height-26*scale,width-56*scale,3*scale);ctx.fillStyle='#91e0cf';ctx.fillRect(28*scale,height-26*scale,(width-56*scale)*progress,3*scale);
}
async function recordClip(address:number,seconds:number,signal:AbortSignal,onProgress:(n:number)=>void):Promise<Clip>{
 if(![2,6,12,20].includes(seconds))throw Error('Unsupported duration');
 if(typeof MediaRecorder==='undefined'||!HTMLCanvasElement.prototype.captureStream)throw Error('Video encoding unavailable in this browser');
 const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));if(!mime)throw Error('WebM encoder unavailable');
 const route=frames(address,Math.max(2,seconds*2+1)),sourceSha256=await digest(new TextEncoder().encode(JSON.stringify(route)).buffer),width=1280,height=720,fps=24;
 if(signal.aborted)throw Error('Recording cancelled');
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
 draw(ctx,width,height,route[0],route[1],0,0);
 const stream=canvas.captureStream(fps);let recorder:MediaRecorder|undefined,timer=0,deadline=0;
 try{
  recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:3500000});const rec=recorder;
  const chunks:Blob[]=[];let bytes=0;const started=performance.now();
  const blob=await new Promise<Blob>((resolve,reject)=>{
   let finished=false;const fail=(message:string)=>{if(finished)return;finished=true;reject(Error(message));if(rec.state!=='inactive')rec.stop()};
   const cancel=()=>fail('Recording cancelled');signal.addEventListener('abort',cancel,{once:true});
   rec.ondataavailable=event=>{if(event.data.size){bytes+=event.data.size;if(bytes>MAX_BYTES){fail('Video exceeds local clip byte limit');return}chunks.push(event.data)}};
   rec.onerror=()=>fail('Browser video encoder failed');
   rec.onstop=()=>{signal.removeEventListener('abort',cancel);if(finished)return;finished=true;const output=new Blob(chunks,{type:rec.mimeType||mime});if(!output.size)reject(Error('Encoder returned no bytes'));else resolve(output)};
   rec.start(250);
   const tick=()=>{if(finished)return;const progress=Math.min(1,(performance.now()-started)/(seconds*1000)),n=progress*(route.length-1),i=Math.min(route.length-2,Math.floor(n));draw(ctx,width,height,route[i],route[i+1],n-i,progress);onProgress(progress);if(progress>=1){if(rec.state!=='inactive')rec.stop()}else timer=window.setTimeout(tick,1000/fps)};
   deadline=window.setTimeout(()=>fail('Video encoder exceeded time limit'),seconds*1000+10000);tick();
  });
  if(signal.aborted)throw Error('Recording cancelled');
  const id=crypto.randomUUID(),receipt:Receipt={schema:'OMEGA_LOCAL_TRAVERSAL_VIDEO_R1029',id,createdAt:new Date().toISOString(),sourceAddresses:route.map(f=>f.address),sourceSha256,sha256:await digest(await blob.arrayBuffer()),bytes:blob.size,mime:blob.type,width,height,requestedSeconds:seconds,recordedSeconds:(performance.now()-started)/1000,fps,authority:'LOCAL_SOURCE_MODEL_VIDEO_NOT_PROVIDER_OR_NATIVE',canonicalMutation:false};
  if(signal.aborted)throw Error('Recording cancelled');return {id,receipt,blob};
 }finally{clearTimeout(timer);clearTimeout(deadline);if(recorder&&recorder.state!=='inactive')recorder.stop();stream.getTracks().forEach(t=>t.stop())}
}
export default function TraversalVideoR1029({address,libraryOnly=false}:{address:number;libraryOnly?:boolean}){
 const [rows,setRows]=useState<Clip[]>([]),[seconds,setSeconds]=useState(20),[busy,setBusy]=useState(false),[progress,setProgress]=useState(0),[notice,setNotice]=useState(''),[preview,setPreview]=useState<{id:string;url:string}|null>(null);const active=useRef<AbortController|null>(null),mounted=useRef(true),request=useRef(0);
 const refresh=async()=>{const n=++request.current;try{const next=await list();if(mounted.current&&n===request.current)setRows(next.sort((a,b)=>b.receipt.createdAt.localeCompare(a.receipt.createdAt)))}catch(e){if(mounted.current&&n===request.current)setNotice('Media library unavailable: '+String(e))}};
 useEffect(()=>{mounted.current=true;void refresh();return()=>{mounted.current=false;request.current++;active.current?.abort()}},[]);
 useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview.url)},[preview]);
 const run=async()=>{if(active.current)return;const controller=new AbortController();active.current=controller;setBusy(true);setProgress(0);setNotice('Recording source traversal');try{const clip=await recordClip(address,seconds,controller.signal,n=>{if(mounted.current)setProgress(n)});if(controller.signal.aborted)return;await persist(clip);if(mounted.current){setNotice('Video retained · SHA-256 '+clip.receipt.sha256);await refresh();setPreview({id:clip.id,url:URL.createObjectURL(clip.blob)})}}catch(e){if(mounted.current)setNotice('Video operation refused: '+String(e))}finally{active.current=null;if(mounted.current)setBusy(false)}};
 const verified=async(row:Clip)=>{if(row.blob.size!==row.receipt.bytes||row.blob.type!==row.receipt.mime||await digest(await row.blob.arrayBuffer())!==row.receipt.sha256)throw Error('Stored video digest mismatch');return row};
 const open=async(row:Clip)=>{try{await verified(row);if(mounted.current){setPreview({id:row.id,url:URL.createObjectURL(row.blob)});setNotice('Stored video bytes verified')}}catch(e){setNotice(String(e))}};
 const download=async(row:Clip,receipt=false)=>{try{await verified(row);const blob=receipt?new Blob([JSON.stringify(row.receipt,null,2)],{type:'application/json'}):row.blob,url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='omega-traversal-'+row.id+(receipt?'.json':'.webm');a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);setNotice('Verified download initiated')}catch(e){setNotice(String(e))}};
 return <section data-r1029-video-library='LOCAL_SOURCE_VIDEO' aria-label='Traversal video library' style={{borderTop:'1px solid #38434c',padding:'14px 0',margin:'12px 0'}}><h3>Traversal video</h3><p>720p source-state motion recording with retained WebM bytes. Local model visualization, not external AI video generation or native GPU proof.</p>{!libraryOnly&&<div style={{display:'flex',gap:8,flexWrap:'wrap'}}><label>Duration <select aria-label='Video duration' value={seconds} disabled={busy} onChange={e=>setSeconds(Number(e.target.value))}>{[2,6,12,20].map(n=><option key={n} value={n}>{n} seconds</option>)}</select></label><button type='button' disabled={busy} onClick={()=>void run()}>Record traversal video</button>{busy&&<button type='button' onClick={()=>active.current?.abort()}>Cancel recording</button>}{busy&&<progress value={progress} max={1}/>}</div>}{notice&&<p role='status' data-r1029-feedback>{notice}</p>}{preview&&<video aria-label='Verified traversal playback' src={preview.url} controls playsInline style={{width:'100%',maxWidth:960}}/>}<button type='button' onClick={()=>void refresh()}>Refresh videos</button>{rows.map(row=><article key={row.id} data-r1029-clip={row.id} style={{borderTop:'1px solid #38434c',padding:'8px 0'}}><strong>720p · {row.receipt.requestedSeconds}s · state {row.receipt.sourceAddresses[0]+1}</strong><small> · {row.receipt.bytes.toLocaleString()} bytes · SHA {row.receipt.sha256.slice(0,16)}</small><div style={{display:'flex',flexWrap:'wrap',gap:8}}><button type='button' onClick={()=>void open(row)}>Play verified video</button><button type='button' onClick={()=>void download(row)}>Download WebM</button><button type='button' onClick={()=>void download(row,true)}>Download video receipt</button><button type='button' disabled={busy} onClick={()=>{if(window.confirm('Remove this locally retained video?'))void remove(row.id).then(()=>{if(preview?.id===row.id)setPreview(null);return refresh()}).catch(e=>setNotice(String(e)))}}>Remove local video</button></div></article>)}</section>
}
