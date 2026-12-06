import {useRef,useState} from 'react';
import {makeOwnerTensorRequest,verifyOwnerComputePacket,prepareOwnerSuccessor,closeOwnerSuccessor,verifyOwnerSuccessor,OWNER_SUCCESSOR_PLAN,OWNER_SUCCESSOR_MAX_BYTES,OWNER_COMPUTE_MAX_BYTES} from '../../src/execution/ownerComputePacketR1.mjs';

const initial=JSON.stringify({seeds:[{cell:37,lane:73,mass:4096}],steps:4,cell_axis:0,lane_axis:1},null,2);
const actionStyle = {minHeight:44, maxWidth:'100%', whiteSpace:'normal'} as const;
const disclosureStyle = {minHeight:44, paddingBlock:10, boxSizing:'border-box'} as const;
const fileStyle = {display:'block', width:'100%', maxWidth:'100%', minWidth:0, minHeight:44, boxSizing:'border-box'} as const;
function download(text:string,name:string){
 const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export default function OwnerComputeContinuityR1(){
 const [input,setInput]=useState(initial),[draft,setDraft]=useState(''),[message,setMessage]=useState(''),[proof,setProof]=useState<any>(null),[busy,setBusy]=useState(false);
 const generation=useRef(0);
 const [parentPacket,setParentPacket]=useState(''),[successor,setSuccessor]=useState(''),[closure,setClosure]=useState('');
 const prepare=()=>{try{
  if(input.length>16000)throw Error('Input exceeds limit');
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  setDraft(makeOwnerTensorRequest(JSON.parse(input),id));setMessage('Request prepared only. Nothing submitted or executed.');
 }catch(e){setDraft('');setMessage(String(e))}};
 const copyRequest=async()=>{
  const run=generation.current;
  try{
   await navigator.clipboard.writeText(draft);
   if(run===generation.current)setMessage('Prepared request copied.');
  }catch{
   if(run===generation.current)setMessage('Clipboard unavailable. Use Download prepared request to save the same bytes.');
  }
 };
 const importPacket=async(file:File)=>{
  const run=++generation.current;setDraft('');setBusy(true);setProof(null);setParentPacket('');setSuccessor('');setClosure('');setMessage('');
  try{
   if(file.size>OWNER_SUCCESSOR_MAX_BYTES)throw Error('Portable evidence file exceeds limit');
   const bytes=await file.arrayBuffer();
   const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
   const document=JSON.parse(text);
   if(document?.schema===OWNER_SUCCESSOR_PLAN){
    const plan=await verifyOwnerSuccessor(text);
    const parent=await verifyOwnerComputePacket(document.parentPacketText);
    if(run!==generation.current)return;
    setProof(parent);
    setParentPacket(document.parentPacketText);
    setInput(JSON.stringify(JSON.parse(plan.requestText).input,null,2));
    setDraft(plan.requestText);
    setSuccessor(text);
    setMessage('Saved plan verified. Select the returned successor to finish verification.');
    return;
   }
   const next=await verifyOwnerComputePacket(text);
   if(run===generation.current){setProof(next);setParentPacket(text);setMessage('Independent full-state replay matched. Offline origin is not authenticated.')}
  }catch(e){if(run===generation.current)setMessage(String(e))}
  finally{if(run===generation.current)setBusy(false)}
 };
 const prepareSuccessor=async()=>{setDraft('');setBusy(true);setSuccessor('');setClosure('');try{if(input.length>16000)throw Error('Input exceeds limit');const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');const plan=await prepareOwnerSuccessor(parentPacket,JSON.parse(input),id);setSuccessor(plan);setDraft(JSON.parse(plan).requestText);setMessage('Parent evidence and independent prediction bound. Not dispatched.')}catch(e){setMessage(String(e))}finally{setBusy(false)}};
 const closeSuccessor=async(file:File)=>{setBusy(true);setClosure('');try{if(file.size>OWNER_COMPUTE_MAX_BYTES)throw Error('Portable evidence file exceeds limit');const result=await closeOwnerSuccessor(successor,new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()));setClosure(result.state);setMessage('Successor matches its predicted state and exact request. Origin remains unauthenticated.')}catch(e){setMessage(String(e))}finally{setBusy(false)}};
 const adjust=()=>{if(!proof)return;setInput(JSON.stringify(proof.input,null,2));setDraft('');setSuccessor('');setClosure('');setMessage('Verified input copied into editable draft. Original evidence unchanged.')};
 return <section aria-label="Portable owner computation" data-owner-compute-r1="INDEPENDENT_R902_REPLAY" style={{border:'1px solid #60758c',borderRadius:12,padding:12,marginBottom:14,minWidth:0,overflowWrap:'anywhere'}}>
  <header><h3>Owner compute · desktop and mobile continuity</h3><p>Prepare bounded R902 requests, or independently verify a returned owner packet. No new network connection, executor, Canon write, or authenticated origin is implied.</p></header>
  <label>R902 numeric parameters<textarea rows={9} value={input} maxLength={16000} disabled={busy} onChange={e=>{generation.current++;setInput(e.target.value);setDraft('');setSuccessor('');setClosure('');setMessage('Parameters edited. Prepare a request to use these values.')}} style={{display:'block',width:'100%',boxSizing:'border-box',fontFamily:'monospace'}}/></label>
  <div style={{display:'flex',gap:8,flexWrap:'wrap',margin:'10px 0'}}>
   <button type="button" style={actionStyle} disabled={busy} onClick={()=>{setSuccessor('');setClosure('');prepare()}}>Prepare new request</button>
   <button type="button" style={actionStyle} disabled={!draft} onClick={()=>download(draft,'omega-owner-request.json')}>Download prepared request</button>
   {draft&&<button type="button" style={actionStyle} onClick={()=>void copyRequest()}>Copy request</button>}
  </div>
  {draft&&<details><summary style={disclosureStyle}>Exact request bytes</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{draft}</pre></details>}
  <p>Use the existing private owner transport to submit one request after the preceding return is verified. This workspace does not possess or request your GitHub or Hub credentials.</p>
  <label style={{display:'block'}}>Import a portable packet or saved successor plan<input type="file" style={fileStyle} accept=".json,application/json" disabled={busy} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void importPacket(f)}}/></label>
  <p role="status" aria-live="polite">{busy?'Independently replaying exact computation…':message}</p>
  {proof&&<div>
   <h4>Independent computational replay: MATCH</h4>
   <dl style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(125px,1fr))',gap:8}}>
    <div><dt>Active components</dt><dd>{proof.tensor.activeComponents.toLocaleString()}</dd></div>
    <div><dt>Active cells</dt><dd>{proof.tensor.activeCells.toLocaleString()}</dd></div>
    <div><dt>Exact conserved mass</dt><dd>{proof.tensor.totalMassAfter.toLocaleString()}</dd></div>
    <div><dt>Reported elapsed</dt><dd>{(proof.elapsedNs/1e9).toFixed(3)} s</dd></div>
   </dl>
   <p>Full state SHA-256: <code>{proof.tensor.fullStateSha256}</code></p>
   <p>Original request: <code>{proof.requestId}</code> · Hub job: <code>{proof.hubJobId}</code></p>
   <button type="button" style={actionStyle} disabled={busy} onClick={adjust}>Reuse parameters for an adjusted request</button>
   <button type="button" style={actionStyle} disabled={busy||!parentPacket} onClick={()=>void prepareSuccessor()}>Prepare evidence-bound successor</button>
   {successor&&<div><p>Predicted state: <code>{JSON.parse(successor).expectedFullStateSha256}</code></p><button type="button" style={actionStyle} onClick={()=>download(successor,'omega-owner-successor.json')}>Download parent-bound successor plan</button><label style={{display:'block'}}>Verify returned successor<input type="file" style={fileStyle} accept=".json,application/json" disabled={busy} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void closeSuccessor(f)}}/></label><p role="status">{closure}</p></div>}
   <details><summary style={disclosureStyle}>Exact replayed result and transition audit</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(proof.tensor,null,2)}</pre></details>
   <small>Evidence only. Origin, physical-device identity, GPU and empirical truth are not established by this offline import. No SAI training or Canon promotion.</small>
  </div>}
 </section>
}
