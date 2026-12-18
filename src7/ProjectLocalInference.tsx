import {useState} from 'react';
import {inspectProjectInference,projectInferencePrompt,submitProjectInference} from './objectiveLocalInference.mjs';
import {withObjectiveExecutionLock} from './objectiveRecovery.mjs';

type LocalEntry={kind:string;requestId:string;model:string;prompt:string;state:string;jobId:string|null;response?:string;resultSha256?:string;answerMayBeTruncated?:boolean;error?:string};
type Project={id:string;revision:number;state:string;outputs:LocalEntry[]};
type Connection={access:string;requestHub:(access:string,path:string,method?:'GET'|'POST',body?:unknown)=>Promise<Record<string,unknown>>};
type Preview={projectId:string;revision:number;model:string;question:string;requestId:string;prompt:string};
type Props={project:Project;busy:boolean;localStudio:boolean;token:string;setToken:(value:string)=>void;localAccess:()=>Promise<Connection>;persist:(project:Project)=>Promise<Project>;act:(fn:()=>Promise<void>)=>Promise<void>};

export default function ProjectLocalInference({project,busy,localStudio,token,setToken,localAccess,persist,act}:Props){
 const [models,setModels]=useState<string[]>([]),[model,setModel]=useState(''),[question,setQuestion]=useState(''),[jobId,setJobId]=useState('');
 const [preview,setPreview]=useState<Preview|null>(null);
 const entries=project.outputs.filter(x=>x.kind==='LOCAL_AI');
 const pending=entries.find(x=>['SUBMITTING','QUEUED','RUNNING'].includes(x.state));
 const discover=()=>void act(async()=>{
  setModels([]);setModel('');setPreview(null);
  const c=await localAccess(),result=await c.requestHub(c.access,'/api/hub/models');
  if(result.schema!=='OMEGA_LOCAL_MODELS_R899'||!Array.isArray(result.models)||result.models.length>512||result.models.some((name:unknown)=>typeof name!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_.:/-]{0,127}$/.test(name)))throw Error('Local model inventory was invalid.');
  const names=result.models as string[];
  if(!names.length)throw Error('No installed local models were found.');
  setModels(names);setModel(names.length===1?names[0]:'');
 });
 const prepare=()=>void act(async()=>{
  if(!models.includes(model))throw Error('Find and select an installed local model.');
  const requestId=crypto.randomUUID().replaceAll('-','');
  setPreview({projectId:project.id,revision:project.revision,model,question,requestId,prompt:projectInferencePrompt(project,question,requestId)});
 });
 const submit=()=>void act(async()=>{
  if(!preview||preview.projectId!==project.id||preview.revision!==project.revision||preview.model!==model||preview.question!==question||preview.prompt!==projectInferencePrompt(project,question,preview.requestId))throw Error('Project or request changed; preview it again.');
  const c=await localAccess();
  await withObjectiveExecutionLock(project.id,()=>submitProjectInference(project,{model,question,requestId:preview.requestId,persist,submit:async(body:unknown)=>(await c.requestHub(c.access,'/api/hub/jobs','POST',body)).job}));
  setPreview(null);
 });
 const inspect=(entry:LocalEntry)=>void act(async()=>{
  const c=await localAccess(),id=entry.jobId||jobId.trim();
  await withObjectiveExecutionLock(project.id,()=>inspectProjectInference(project,{requestId:entry.requestId,jobId:id,persist,read:async(value:string)=>(await c.requestHub(c.access,'/api/hub/jobs/'+value)).job}));
 });
 return <section className='o7-objective-plan' aria-label='Local project intelligence'>
  <h3>Ask a local model about this project</h3>
  <p>The preview includes the objective, question, source names and hashes, and up to two literal matching excerpts per source. It is sent to the authenticated local Hub and its loopback model service, and retained in local job history and the project record. The model service's configuration determines whether data stays local. Answers are advisory, not verified evidence.</p>
  {localStudio?<details><summary>Manual local authentication</summary><label>Private local Hub token<input type='password' autoComplete='off' value={token} onChange={e=>setToken(e.target.value)}/></label><small>Manual token stays in memory and is sent only to the original loopback service.</small></details>:<label>Private local Hub token<input type='password' autoComplete='off' value={token} onChange={e=>setToken(e.target.value)}/></label>}
  {project.state==='RETURNED'?<>
  <button type='button' disabled={busy} onClick={discover}>Find installed local models</button>
  {models.length>0&&<label>Local model<select value={model} disabled={busy} onChange={e=>{setModel(e.target.value);setPreview(null)}}><option value=''>Select a model</option>{models.map(name=><option key={name}>{name}</option>)}</select></label>}
  <label>Question<textarea value={question} maxLength={1000} disabled={busy} onChange={e=>{setQuestion(e.target.value);setPreview(null)}}/></label>
  {project.outputs.length>=8&&<p>The project output limit has been reached. Continue in a separate project to retain more work.</p>}
  <button type='button' disabled={busy||!!pending||project.outputs.length>=8||!model||!question.trim()} onClick={prepare}>Preview local request</button>
  {preview&&<div><pre className='o7-r798-return-json'>{preview.prompt}</pre><button type='button' disabled={busy||!!pending} onClick={submit}>Submit this local request</button></div>}
  </>:<p>New local requests require returned project work. Retained requests can still be inspected below.</p>}
  {entries.map(entry=><div key={entry.requestId} className='o7-objective-output'>
   <h4>Local model: {entry.model}</h4><p>{entry.state.replaceAll('_',' ').toLowerCase()}{entry.jobId?' · '+entry.jobId:''}</p>
   {entry.state==='SUBMITTING'&&!entry.jobId&&<><p>Submission outcome is uncertain. Inspect local Hub history for the exact request before entering its job ID. No automatic retry occurs.</p><details><summary>Retained request for matching</summary><pre className='o7-r798-return-json'>{entry.prompt}</pre></details><label>Exact local job ID<input value={jobId} onChange={e=>setJobId(e.target.value)} /></label></>}
   {['SUBMITTING','QUEUED','RUNNING'].includes(entry.state)&&<button type='button' disabled={busy||(!entry.jobId&&!jobId.trim())} onClick={()=>inspect(entry)}>Inspect exact local return</button>}
   {entry.response&&<><p>{entry.response}</p><small>Model answer; not independent verification. Hub-reported receipt SHA-256 (not independently verified): {entry.resultSha256}{entry.answerMayBeTruncated?' · answer may be truncated':''}</small></>}
   {entry.error&&<p role='alert'>{entry.error}</p>}
  </div>)}
 </section>;
}
