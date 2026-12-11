import {useRef,useState} from 'react';
import {createSourceParityQuotientR2026121002} from './sourceParityQuotientR2026121002';
type Projection=ReturnType<typeof createSourceParityQuotientR2026121002>;
type Input={schema:'GATEWAY_WEIGHTED_PARITY_FACTORS_V1';variables:number;factors:{scope:number[];weights:number[]}[]};
const MAX_BYTES=8*1024*1024;
export default function SourceParityWorkbenchR2026121002(){
 const [input,setInput]=useState<{data:Input;sha:string;name:string}|null>(null);
 const [result,setResult]=useState<Projection|null>(null),[status,setStatus]=useState('No factor source loaded.');
 const sequence=useRef(0);
 async function load(file:File|undefined){
  const token=++sequence.current;setInput(null);setResult(null);
  if(!file){setStatus('No factor source loaded.');return;}
  try{
   if(!file.size||file.size>MAX_BYTES)throw Error('Source file must be between 1 byte and 8 MiB.');
   setStatus('Checking source bytes…');
   const bytes=await file.arrayBuffer();
   const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
   const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)) as Input;
   if(!data||data.schema!=='GATEWAY_WEIGHTED_PARITY_FACTORS_V1'||!Number.isSafeInteger(data.variables)||data.variables<0||data.variables>248832||!Array.isArray(data.factors))throw Error('Invalid explicit weighted parity source.');
   if(token!==sequence.current)return;
   setInput({data,sha,name:file.name});setStatus('Source loaded. Run projection to validate and compute its relations.');
  }catch(e){if(token===sequence.current)setStatus('Held: '+(e instanceof Error?e.message:String(e)));}
 }
 function run(){
  if(!input)return;
  setResult(null);
  try{
   const p=createSourceParityQuotientR2026121002(input.data.variables,input.data.factors);
   setResult(p);setStatus(p.status==='CONTRADICTORY'?'Contradictory hard parity or zero-support factor detected.':'Projection computed; unresolved factors remain.');
  }catch(e){setStatus('Held: '+(e instanceof Error?e.message:String(e)));}
 }
 function save(){
  if(!input||!result)return;
  const receipt={schema:'GATEWAY_WEIGHTED_PARITY_PROJECTION_V1',sourceFileSha256:input.sha,sourceName:input.name,variables:input.data.variables,status:result.status,source:result.source,roots:result.roots,mapping:result.mapping,residual:result.residual,parityEdges:result.parityEdges,canonicalMutation:false,authority:'SCOPED_USER_SUPPLIED_FACTOR_INPUT'};
  const url=URL.createObjectURL(new Blob([JSON.stringify(receipt)],{type:'application/json'}));
  try{const link=document.createElement('a');link.href=url;link.download='gateway-parity-'+input.sha.slice(0,12)+'.json';link.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}
 }
 return <details className="special-card" data-r2026121002="source-parity-workbench">
  <summary>Source parity projection — exact scoped research operator</summary>
  <p>Load an explicit weighted-factor source JSON with schema GATEWAY_WEIGHTED_PARITY_FACTORS_V1, variables, and factors (ordered scope and nonnegative integer weights). The original source bytes are fingerprinted; this does not infer constraints from unrelated Atlas metrics or modify any canonical record.</p>
  <label>Weighted parity factor JSON <input type="file" accept=".json,application/json" aria-label="Weighted parity factor JSON" onChange={e=>void load(e.currentTarget.files?.[0])}/></label>
  {input&&<p>{input.name} · {input.data.variables.toLocaleString()} variables · {input.data.factors.length.toLocaleString()} factors · SHA-256 <code style={{overflowWrap:'anywhere'}}>{input.sha}</code></p>}
  <button type="button" disabled={!input} onClick={run}>Run exact parity projection</button>
  <p role="status">{status}</p>
  {result&&<><dl><dt>Original coordinates</dt><dd>{result.mapping.length.toLocaleString()}</dd><dt>Parity roots</dt><dd>{result.roots.length.toLocaleString()}</dd><dt>Recognized hard parity relations</dt><dd>{result.parityEdges.toLocaleString()}</dd><dt>Residual factor tables</dt><dd>{result.residual.length.toLocaleString()}</dd></dl><button type="button" onClick={save}>Export actual projection and source lineage</button></>}
  <p>R248 STAY · Exact weighted binary parity projection only. A projected result is not a SAT decision or P=NP proof. No empirical or native acceptance is implied.</p>
 </details>;
}
