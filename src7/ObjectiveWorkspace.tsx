import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,ArrowRight,FolderOpen,FileText,Sparkles,Download} from 'lucide-react';
import {OBJECTIVE_PREFIX,OBJECTIVE_EVENT,INTENTS,interpretObjective,createObjective,decodeObjective,saveObjective,readObjectives,addObjectiveSource,createObjectiveBundle,makeObjectiveReport,deriveObjective,resolveObjectiveParent,investigationWorkbookRows} from './objectiveProjectRuntime.mjs';
import {attachHostReturn,continuationState,createSourceContinuation,projectFamily,suggestContinuation,LANE_LABELS} from './objectiveContinuity.mjs';
import {HybridRuntimeSnapshotProviderR238,useHybridRuntimeSnapshotR238} from '../src/HybridRuntimeSnapshotR238';
import HybridCommandDeckR237 from '../src/HybridCommandDeckR237';
import {executeCombinedObjective,sourceStatisticsSvg} from './objectiveCombinedWorkflow.mjs';
import {recoverObjectiveCreation,withObjectiveExecutionLock} from './objectiveRecovery.mjs';
import ProjectLocalInference from './ProjectLocalInference';
import './objectiveWorkspace.css';
const labels:Record<string,string>={CREATE:'Create a composition',INVESTIGATE:'Investigate sources',UNDERSTAND:'Understand sources',AUTOMATE:'Schedule local work',BUILD:'Build and test software'};
const downloads=(name:string,blob:Blob)=>{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
const addr=()=>{try{const n=Number(localStorage.getItem('omega.v6.address')??11498);return Number.isInteger(n)&&n>=0&&n<20736?n:11498}catch{return 11498}};
const message=(e:unknown)=>e instanceof Error?e.message:String(e);
function BuildReturn({output,busy,onRetain}:{output:any;busy:boolean;onRetain:(output:any,job:any)=>void}){
 const {jobs,refresh,stale}=useHybridRuntimeSnapshotR238();
 const job=jobs.find((x:any)=>x.id===output.jobId&&x.targetDeviceId===output.deviceId);
 const proofs=Array.isArray(job?.returnPacket?.stepProofs)?job.returnPacket.stepProofs:[];
 return <div className='o7-objective-output'><h3>Software execution</h3><p>{job?.status||'Return not currently available'} · {output.action}</p><small>{output.jobId}</small>{proofs.map((p:any,i:number)=><p key={i}>{p.op}: {p.ok===true?'Returned successfully':String(p.error||'Not successful')}</p>)}<button onClick={()=>void refresh()}>Refresh exact host return</button>{job&&<button onClick={()=>downloads('omega-host-return.json',new Blob([JSON.stringify(job,null,2)],{type:'application/json'}))}>Download host receipt</button>}{output.hostReturn?<small>Retained {output.hostReturn.scope.replaceAll('_',' ').toLowerCase()} · SHA-256 {output.hostReturn.sha256}</small>:job&&!stale&&['COMPLETE','DONE','FAILED','CANCELLED'].includes(String(job.status).toUpperCase())&&<button disabled={busy} onClick={()=>onRetain(output,job)}>Retain exact host return in project</button>}<small>Host return is not installation or Canon acceptance.</small></div>;
}
function LocalReturnView({output}:{output:any}){
 const result=output.result;
 const csv=output.operation==='CSV_STATS'&&Number.isSafeInteger(result?.dataRows)&&result.dataRows>=0&&Array.isArray(result.columns)&&result.columns.every((x:unknown)=>typeof x==='string');
 const inventory=output.operation==='HASH_TREE'&&Number.isSafeInteger(result?.count)&&result.count>=0&&Array.isArray(result.files)&&result.count===result.files.length;
 return <div className='o7-objective-output' data-r798-local-return={output.returnedState||'QUEUED'}>
  <h3>{output.operation==='CSV_STATS'?'Local CSV inspection':'Local file inventory'}</h3><p>{output.returnedState||'Queued'} · {output.path}</p>
  {csv&&<div className='o7-r798-return-metrics'><div><strong>{result.dataRows.toLocaleString()}</strong><small>Data rows</small></div><div><strong>{result.columns.length.toLocaleString()}</strong><small>Columns</small></div><div><strong>{result.columns.slice(0,16).join(' · ')||'No headers'}</strong><small>{result.columns.length>16?'First 16 column names':'Column names'}</small></div></div>}
  {inventory&&<div className='o7-r798-return-metrics'><div><strong>{result.count.toLocaleString()}</strong><small>Files inventoried</small></div><div><strong>SHA-256</strong><small>Per-file byte receipts retained</small></div></div>}
  {result&&<><p><small>Actual local worker return: {String(result.state||'RETURNED').replaceAll('_',' ').toLowerCase()}. File inspection does not establish semantic validation.</small></p><details><summary>Inspect original return data</summary><pre className='o7-r798-return-json'>{JSON.stringify(result,null,2)}</pre></details><button onClick={()=>downloads('omega-local-return.json',new Blob([JSON.stringify(output,null,2)],{type:'application/json'}))}><Download size={15}/> Download local return</button></>}
  <small>Job {output.jobId}</small>{output.resultSha256&&<small>Result SHA-256: {output.resultSha256}</small>}{output.error&&<p role='alert'>{output.error}</p>}
 </div>
}
function CreationPreview({bundleId}:{bundleId:string}){
 const [preview,setPreview]=useState<{svg:string;audio:string}|null>(null),[error,setError]=useState('');
 useEffect(()=>{let active=true;const urls:string[]=[];setPreview(null);setError('');void import('../src/creationBundleStoreR1049.mjs').then(m=>m.readCreationBundleR1049(bundleId)).then(row=>{if(!active)return;const svg=URL.createObjectURL(new Blob([row.files['composition.svg']],{type:'image/svg+xml'})),audio=URL.createObjectURL(new Blob([row.files['sonification.wav']],{type:'audio/wav'}));urls.push(svg,audio);setPreview({svg,audio})}).catch(e=>{if(active)setError(message(e))});return()=>{active=false;urls.forEach(URL.revokeObjectURL)}},[bundleId]);
 return preview?<figure className='o7-objective-creation-preview'><img src={preview.svg} alt='Verified procedural composition'/><figcaption>Related source-packet sonification</figcaption><audio controls src={preview.audio} preload='none'/></figure>:<p role={error?'alert':'status'}>{error||'Verifying retained composition bytes…'}</p>;
}
export default function ObjectiveWorkspace({onNavigate}:{onNavigate:(route:string)=>void}){
 const [draft,setDraft]=useState(''),[choice,setChoice]=useState(''),[project,setProject]=useState<any>(null),[directory,setDirectory]=useState<any[]>([]),[issue,setIssue]=useState(''),[busy,setBusy]=useState(false),[step,setStep]=useState(''),[token,setToken]=useState(''),[path,setPath]=useState('.'),[delay,setDelay]=useState(0);
 const [parentState,setParentState]=useState('NO_PARENT');
 const [family,setFamily]=useState<any[]>([]),[nextKind,setNextKind]=useState(''),[nextGoal,setNextGoal]=useState(''),[handoff,setHandoff]=useState<any>(null);
 const lock=useRef(false),mounted=useRef(false),raw=useRef<string|null>(null),cancel=useRef<AbortController|null>(null);
 const localStudio=typeof window!=='undefined'&&window.location.origin==='http://127.0.0.1:4177';
 const [localSession,setLocalSession]=useState<'UNKNOWN'|'CHECKING'|'CONNECTED'|'HELD'>('UNKNOWN');
 const sessionEpoch=useRef(0);
 const observeLocal=async()=>{
  const epoch=++sessionEpoch.current;
  if(!localStudio){setLocalSession('UNKNOWN');return}
  setLocalSession('CHECKING');
  try{
   const {observeOwnerLaunchR797}=await import('./workspaces/OmegaLocalHubPanelR884');
   const observed=await observeOwnerLaunchR797();
   if(mounted.current&&epoch===sessionEpoch.current)setLocalSession(observed?'CONNECTED':'HELD');
  }catch{if(mounted.current&&epoch===sessionEpoch.current)setLocalSession('HELD')}
 };
 useEffect(()=>{
  if(project?.kind!=='AUTOMATE'||!localStudio)return;
  void observeLocal();
  const focus=()=>void observeLocal();
  window.addEventListener('focus',focus);
  return()=>{sessionEpoch.current++;window.removeEventListener('focus',focus)};
 },[project?.id,project?.kind,localStudio]);
 const localAccess=async()=>{
  const {requestHub,ownerLaunchAccessR797}=await import('./workspaces/OmegaLocalHubPanelR884');
  // An explicitly entered manual credential is an intentional override;
  // otherwise use the existing launch lease, never copy a token into storage.
  const access=token.trim()?token.trim():ownerLaunchAccessR797();
  if(!access||(token.trim()&&!/^[A-Za-z0-9_-]{32,256}$/.test(access)))throw Error('Connect the approved local workstation or enter its private token.');
  let status;
  try{status=await requestHub(access,'/api/hub/status')}catch(e){if(localStudio&&!token.trim())setLocalSession('HELD');throw e}
  if(status.ok!==true||status.schema!=='OMEGA_LOCAL_EDGE_HUB_R881'||status.scope!=='LOCAL_LOOPBACK_ONLY'||status.physicalPcAccepted!==false)throw Error('Local Hub authority not established.');
  if(localStudio&&!token.trim())setLocalSession('CONNECTED');
  return {requestHub,access};
 };
 const refresh=async()=>{try{const rows=await readObjectives(localStorage);if(mounted.current){setDirectory(rows.projects);if(rows.issues.length)setIssue(rows.issues.join('; '))}}catch(e){if(mounted.current)setIssue(message(e))}};
 useEffect(()=>{mounted.current=true;void refresh();const sync=()=>void refresh();window.addEventListener(OBJECTIVE_EVENT,sync);window.addEventListener('storage',sync);return()=>{mounted.current=false;window.removeEventListener(OBJECTIVE_EVENT,sync);window.removeEventListener('storage',sync)}},[]);
 useEffect(()=>{
  let active=true,sequence=0;
  if(!project?.parent){setParentState('NO_PARENT');return()=>{active=false}}
  setParentState('CHECKING');
  const check=()=>{const current=++sequence;void resolveObjectiveParent(localStorage,project).then((result:any)=>{if(active&&current===sequence)setParentState(result.state)}).catch((e:unknown)=>{if(active&&current===sequence){setParentState('ERROR');setIssue(message(e))}})};
  check();window.addEventListener(OBJECTIVE_EVENT,check);window.addEventListener('storage',check);
  return()=>{active=false;window.removeEventListener(OBJECTIVE_EVENT,check);window.removeEventListener('storage',check)};
 },[project?.id,project?.parent?.id,project?.parent?.sha256,project?.parent?.revision]);
 const persist=async(p:any,expected:string|null=raw.current)=>{
  const value=await saveObjective(localStorage,p,expected);raw.current=value;if(mounted.current)setProject(p);window.dispatchEvent(new Event(OBJECTIVE_EVENT));return p;
 };
 const act=async(fn:()=>Promise<void>)=>{if(lock.current)return;lock.current=true;setBusy(true);setIssue('');try{await fn()}catch(e){if(mounted.current)setIssue(message(e))}finally{lock.current=false;if(mounted.current){setBusy(false);setStep('')}}};
 const open=async(id:string)=>act(async()=>{const value=localStorage.getItem(OBJECTIVE_PREFIX+id),p=await decodeObjective(value);raw.current=value;setProject(p);setToken('');setPath('.');setDelay(0)});
 const start=()=>void act(async()=>{const plan=interpretObjective(draft);const next=handoff?await createSourceContinuation(handoff,choice||plan.kind,draft,createObjective):createObjective(draft,choice||plan.kind,addr());await persist(next,null);setDraft('');setChoice('');setHandoff(null)});
 useEffect(()=>{let live=true;if(!project){setFamily([]);return}void projectFamily(project,directory).then(rows=>{if(live)setFamily(rows)}).catch(()=>{if(live)setFamily([])});return()=>{live=false}},[project,directory]);
 useEffect(()=>{setNextKind(project?suggestContinuation(project):'')},[project?.id,project?.state,project?.outputs?.length]);
 useEffect(()=>{setNextGoal('')},[project?.id]);
 const continueStage=()=>void act(async()=>{if(!continuationState(project).allowed)throw Error(continuationState(project).reason);const saved=localStorage.getItem(OBJECTIVE_PREFIX+project.id);if(saved!==raw.current)throw Error('Project changed; reopen before continuing.');const parent=await decodeObjective(saved);await persist(await createSourceContinuation(parent,nextKind,nextGoal,createObjective),null);setToken('');setPath('.');setDelay(0)});
 const importContinuation=(file:File)=>void act(async()=>{if(file.size>1200000)throw Error('Project record exceeds the import bound.');const parent=await decodeObjective(await file.text());if(!['READY','RETURNED'].includes(parent.state))throw Error('This record has unresolved execution. Reopen it on the original device.');if(parent.state==='RETURNED'&&!continuationState(parent).allowed)throw Error(continuationState(parent).reason);if(parent.state==='READY'&&(parent.outputs.length||parent.plan))throw Error('This is not an untouched draft.');setHandoff(parent);setDraft('');setChoice(suggestContinuation(parent));});
 const recordOutput=async(p:any,output:any,state='RETURNED')=>persist({...p,revision:p.revision+1,state,outputs:[...p.outputs,output],error:null});
 const combined=(resume=false)=>void act(async()=>{
  const controller=new AbortController();cancel.current=controller;
  try{
   await withObjectiveExecutionLock(project.id,()=>executeCombinedObjective(project,{
    persist,resume,signal:controller.signal,onStep:(s:string)=>setStep(s==='INVESTIGATE'?'Investigating sources':'Creating verified production files'),
    investigate:async(p:any,signal:AbortSignal)=>{
     const {initCorpusPack,corpusState}=await import('../src/corpusRuntime');await initCorpusPack();if(signal.aborted)throw Error('OBJECTIVE_CANCELLED');
     const {compileAllModesTruthFusionR151}=await import('../src/allModesTruthFusionR151');
     const {sourceBackedModeSummary,compileSourceTraversal}=await import('../src/sourceBackedModeRuntimeR21');
     const record=corpusState(p.address);
     return {kind:'REPORT',report:makeObjectiveReport(p,record,compileAllModesTruthFusionR151(record),sourceBackedModeSummary(record),compileSourceTraversal(p.address,64))};
    },
    create:async(p:any,signal:AbortSignal)=>{
     const {initCorpusPack,corpusState}=await import('../src/corpusRuntime');await initCorpusPack();
     const {pointFromAddress,svgSource}=await import('./workspaces/CreationDesignStudioR881');
     const {retainCreationZipR1049,readCreationBundleR1049,listCreationBundlesR1049}=await import('../src/creationBundleStoreR1049.mjs');
     const record=corpusState(p.address),recovered=await recoverObjectiveCreation(p,record,{read:readCreationBundleR1049,list:listCreationBundlesR1049,storage:localStorage});
     return recovered??createObjectiveBundle(p,record,pointFromAddress,svgSource,retainCreationZipR1049,localStorage,(s:string)=>setStep('Creating '+s.toLowerCase()),signal);
    }
   }));
  }finally{cancel.current=null}
 });
 const readLocalReturn=async(p:any,output:any,connection:Awaited<ReturnType<typeof localAccess>>,terminalOnly=false)=>{
  const response=await connection.requestHub(connection.access,'/api/hub/jobs/'+output.jobId),job=response.job as any;
  if(job?.id!==output.jobId||job.operation!==output.operation||(job.args?.path??job.args?.source)!==output.path)throw Error('Local job identity mismatch.');
  const terminal=['COMPLETED','FAILED','HELD','CANCELLED'].includes(job.state);
  if(terminalOnly&&!terminal)return false;
  const result={...output,returnedState:job.state,resultSha256:job.result_sha256??null,result:job.result??null,error:job.error??null};
  if(JSON.stringify(result).length>150000)throw Error('Return exceeds project bound; inspect exact worker history.');
  await persist({...p,revision:p.revision+1,state:job.state==='COMPLETED'?'RETURNED':['FAILED','HELD','CANCELLED'].includes(job.state)?'HELD':'QUEUED',outputs:p.outputs.map((x:any)=>x===output?result:x)});
  return terminal;
 };
 const run=()=>void act(async()=>withObjectiveExecutionLock(project.id,async()=>{
  if(!project||project.state!=='READY'||project.outputs.length)throw Error('Open a ready objective. Interrupted work is not automatically replayed.');
  // Validation and read-only connection proof precede the durable RUNNING
  // transition. A disconnected PC must not turn an untouched plan into an
  // ambiguous submitted job.
  let connection:Awaited<ReturnType<typeof localAccess>>|null=null;
  if(project.kind==='AUTOMATE'){
   if(!path.trim()||path.startsWith('/')||path.includes('\\')||path.includes(':')||path.split('/').includes('..'))throw Error('Use a path relative to your approved local root.');
   connection=await localAccess();
  }
  const active=await persist({...project,state:'RUNNING',revision:project.revision+1});
  try{
   if(active.kind==='AUTOMATE'){
    if(!connection)throw Error('Local connection was not established.');
    const {requestHub,access}=connection;
    const operation=/\.csv$/i.test(path)?'CSV_STATS':'HASH_TREE',args=operation==='CSV_STATS'?{source:path}:{path};
    const response=await requestHub(access,'/api/hub/jobs','POST',{operation,args,scheduled_ms:Date.now()+delay*1000});
    const job=response.job as any;if(!/^[a-f0-9]{32}$/.test(job?.id)||job.operation!==operation)throw Error('Queue outcome unknown. Inspect existing Hub history before another submission.');
    const queued=await recordOutput(active,{kind:'LOCAL_JOB',jobId:job.id,operation,path,scheduledMs:job.scheduled_ms},'QUEUED');
    // A successful queue has already been durably recorded. Only read this
    // exact job ID; never requeue after a timeout or drop an accepted receipt.
    if(localStudio&&delay===0){
     try{
      setStep('Reading the accepted local job');
      const output=queued.outputs[queued.outputs.length-1];
      for(let attempt=0;attempt<8&&mounted.current;attempt++){
       if(await readLocalReturn(queued,output,connection,true))break;
       await new Promise(resolve=>setTimeout(resolve,500));
      }
     }catch(e){if(mounted.current)setIssue('Job retained. Retrieve its exact return when available: '+message(e))}
    }
    return;
   }
   setStep('Loading the established source corpus');
   const {initCorpusPack,corpusState}=await import('../src/corpusRuntime');await initCorpusPack();const record=corpusState(active.address);
   if(active.kind==='CREATE'){
    const {pointFromAddress,svgSource}=await import('./workspaces/CreationDesignStudioR881');
    const {retainCreationZipR1049}=await import('../src/creationBundleStoreR1049.mjs');
    const output=await createObjectiveBundle(active,record,pointFromAddress,svgSource,retainCreationZipR1049,localStorage,(s:string)=>{if(mounted.current)setStep(s==='RENDER'?'Rendering the composition':s==='SOMA'?'Producing related audio':'Verifying '+s.toLowerCase())});
    await recordOutput(active,output);
   }else{
    const {compileAllModesTruthFusionR151}=await import('../src/allModesTruthFusionR151');
    const {sourceBackedModeSummary,compileSourceTraversal}=await import('../src/sourceBackedModeRuntimeR21');
    const report=makeObjectiveReport(active,record,compileAllModesTruthFusionR151(record),sourceBackedModeSummary(record),compileSourceTraversal(active.address,64));
    await recordOutput(active,{kind:'REPORT',report});
   }
  }catch(e){await persist({...active,revision:active.revision+1,state:active.kind==='AUTOMATE'?'REVIEW_REQUIRED':'HELD',error:message(e)});throw e}
 }));
 const inspectLocal=()=>void act(async()=>{
  const output=project?.outputs.find((x:any)=>x.kind==='LOCAL_JOB');if(!output)throw Error('No queued local job.');
  // The existing worker owns its SQLite receipt. Do not call a transport return independent semantic or physical verification.
  await readLocalReturn(project,output,await localAccess());
 });
 const buildQueued=async(job:any)=>{
  if(!project||project.kind!=='BUILD'||project.state!=='READY'||project.outputs.length)throw Error('Project changed; retain returned job identity in Hybrid Link.');
  await recordOutput(project,{kind:'HOST_JOB',...job},'QUEUED');
 };
 const retainHostReturn=(output:any,job:any)=>void act(async()=>{if(project.state!=='QUEUED'||!project.outputs.includes(output)||output.hostReturn)throw Error('Reopen the exact queued software project.');const returned=await attachHostReturn(output,job);await persist({...project,revision:project.revision+1,state:returned.state,outputs:project.outputs.map((x:any)=>x===output?returned.output:x),error:returned.state==='HELD'?'Host return did not establish a successful build and test. Inspect retained proof.':null});});
 const authorizeSai=()=>void act(async()=>{
  if(project.state!=='RETURNED'||!project.outputs.some((x:any)=>x.kind==='REPORT')||project.outputs.some((x:any)=>x.kind==='SAI_RUN'))throw Error('Source investigation required; no duplicate authorization.');
  if(!window.confirm('Send this objective and canonical address to the existing cloud synthesis service? Imported local files are not sent.'))return;
  const pending=await persist({...project,state:'REVIEW_REQUIRED',revision:project.revision+1,error:'Authorization pending. Inspect existing durable runs before retrying.'});
  const {authorizeProjectSynthesis}=await import('../src/SaiCloudExecution');
  const snapshot=await authorizeProjectSynthesis(pending.address,pending.objective);
  const {id,headSha256,address,query,sourceSha256,state}=snapshot;
  await recordOutput(pending,{kind:'SAI_RUN',id,headSha256,address,query,sourceSha256,state},'RETURNED');
 });
 const runSai=(output:any,dispatch:boolean)=>void act(async()=>{
  if(project.state!=='RETURNED'||output.kind!=='SAI_RUN'||output.address!==project.address||output.query!==project.objective)throw Error('Project synthesis identity held.');
  let p=project,expected=output;
  if(dispatch){
   if(output.state!=='AUTHORIZED')throw Error('Only an exact authorized run may execute.');
   expected={...output,state:'DISPATCH_REQUESTED'};
   p=await persist({...project,revision:project.revision+1,outputs:project.outputs.map((x:any)=>x===output?expected:x)});
  }
  const {dispatchProjectSynthesis,verifySaiCloudReturn}=await import('../src/SaiCloudExecution');
  const returned=dispatch?await dispatchProjectSynthesis(expected):await verifySaiCloudReturn(expected.id,expected);
  if(returned.result&&JSON.stringify(returned.result).length>120000)throw Error('Cloud result exceeds project bound; inspect durable SAI history.');
  await persist({...p,revision:p.revision+1,outputs:p.outputs.map((x:any)=>x.kind==='SAI_RUN'&&x.id===expected.id?{...expected,state:returned.state,...(returned.result?{result:returned.result}:{})}:x)});
 });
 const createInProject=()=>void act(async()=>withObjectiveExecutionLock(project.id,async()=>{
  if(project.state!=='RETURNED'||!project.outputs.some((x:any)=>x.kind==='REPORT')||project.outputs.some((x:any)=>x.kind==='CREATION'))throw Error('A completed investigation without an existing composition is required.');
  const active=await persist({...project,state:'RUNNING',revision:project.revision+1,error:null});
  try{
   const {initCorpusPack,corpusState}=await import('../src/corpusRuntime');await initCorpusPack();
   const {pointFromAddress,svgSource}=await import('./workspaces/CreationDesignStudioR881');
   const {retainCreationZipR1049}=await import('../src/creationBundleStoreR1049.mjs');
   const output=await createObjectiveBundle(active,corpusState(active.address),pointFromAddress,svgSource,retainCreationZipR1049,localStorage,(s:string)=>{if(mounted.current)setStep('Producing '+s.toLowerCase())});
   await recordOutput(active,output);
  }catch(e){await persist({...active,state:'REVIEW_REQUIRED',revision:active.revision+1,error:message(e)});throw e}
 }));
 const recoverSingle=()=>void act(async()=>withObjectiveExecutionLock(project.id,async()=>{
  if(project.plan||!['RUNNING','REVIEW_REQUIRED','HELD'].includes(project.state)||!['CREATE','INVESTIGATE','UNDERSTAND'].includes(project.kind)||project.outputs.some((x:any)=>x.kind==='CREATION'))throw Error('No interrupted composition to recover.');
  const {initCorpusPack,corpusState}=await import('../src/corpusRuntime');await initCorpusPack();
  const {readCreationBundleR1049,listCreationBundlesR1049}=await import('../src/creationBundleStoreR1049.mjs');
  const recovered=await recoverObjectiveCreation(project,corpusState(project.address),{read:readCreationBundleR1049,list:listCreationBundlesR1049,storage:localStorage});
  if(!recovered)throw Error('No committed composition found. Existing sources and results remain intact. Continue as a new project rather than repeat an uncertain write.');
  await recordOutput(project,recovered);
 }));
 const exportStatistics=(report:any)=>void act(async()=>{
  const {writeXlsxLite}=await import('../src/xlsxLiteR153');const rows=investigationWorkbookRows(report);
  if(rows.length<=1)throw Error('No tabular analysis returned.');
  downloads('omega-source-statistics.xlsx',new Blob([writeXlsxLite(rows,'Source statistics')],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 });
 const originalSource=(s:any)=>void act(async()=>{
  if(s.format==='xlsx'||s.format==='docx'){const {verifyOfficeSource}=await import('./objectiveSourceIntake.mjs');const bytes=await verifyOfficeSource(s,{replay:true});downloads(s.name,new Blob([bytes]));}
  else downloads(s.name,new Blob([s.text],{type:'text/plain;charset=utf-8'}));
 });
 const derive=()=>void act(async()=>{
  const next=await deriveObjective(project,'CREATE','Create a geometric interpretation of: '+project.objective.slice(0,1150));
  await persist(next,null);
 });
 const openParent=()=>void act(async()=>{
 const result=await resolveObjectiveParent(localStorage,project);
 if(result.state!=='MATCHED'){setParentState(result.state);throw Error('The original project no longer matches the retained reference; it was not opened.')}
 raw.current=result.raw;setProject(result.project);setToken('');setPath('.');setDelay(0);
 });
 const creationDownload=(id:string)=>void act(async()=>{const {readCreationBundleR1049}=await import('../src/creationBundleStoreR1049.mjs');const row=await readCreationBundleR1049(id);downloads('omega-composition.zip',row.blob)});
 const creationOpen=(id:string)=>void act(async()=>{const {initCorpusPack,corpusState}=await import('../src/corpusRuntime');await initCorpusPack();const {reopenCreationBundleR1049}=await import('../src/creationBundleStoreR1049.mjs');await reopenCreationBundleR1049(id,localStorage,sessionStorage,corpusState);onNavigate('Create')});
 return <section className='o7-objective' aria-label='OMEGA objective workspace'>
  {!project?<><div className='o7-objective-hero'><div className='o7-objective-kicker'><Sparkles size={17}/> Your intelligent workspace</div><h1>What do you want to accomplish?</h1><p>Start with an objective. OMEGA keeps your source context, computation and returned work together.</p>{handoff&&<div className='o7-continuity-transfer'><strong>Continue from {handoff.objective}</strong><small>{handoff.sources.length} retained sources · address {handoff.address}. Choose a new objective; previous jobs and approvals are not transferred.</small><button disabled={busy} onClick={()=>setHandoff(null)}>Clear selected record</button></div>}<form onSubmit={e=>{e.preventDefault();start()}}><textarea aria-label='Project objective' placeholder='Describe what you want to create, investigate, or accomplish…' value={draft} onChange={e=>setDraft(e.target.value)} maxLength={1200} required rows={3}/><div className='o7-objective-actions'><select aria-label='Objective approach' value={choice} onChange={e=>setChoice(e.target.value)}><option value=''>Suggest an approach</option>{INTENTS.map(k=><option key={k} value={k}>{labels[k]}</option>)}</select><button disabled={busy||!draft.trim()} type='submit'>Start project <ArrowRight size={16}/></button></div></form></div><div className='o7-objective-examples'>{[{k:'CREATE',t:'Create geometric artwork and related audio'},{k:'INVESTIGATE',t:'Investigate a source state and its relationships'},{k:'AUTOMATE',t:'Schedule a local file inventory'},{k:'BUILD',t:'Build and test my software project'}].map(x=><button key={x.k} onClick={()=>{setChoice(x.k);setDraft(x.t)}}>{x.t}<ArrowUpRight size={14}/></button>)}</div></>:
  <><div className='o7-objective-projecthead'><button disabled={busy} onClick={()=>{setProject(null);raw.current=null;setToken('')}}><FolderOpen size={15}/> All projects</button><span>{labels[project.kind]}</span><h2>{project.objective}</h2>{project.parent&&<div><small>Continued from project {project.parent.id} · {({CHECKING:'Checking prior record',MATCHED:'Prior record matches',MISSING:'Prior record not found',CHANGED:'Prior record changed',INVALID_RECORD:'Prior record invalid',INVALID_REFERENCE:'Prior reference invalid',ERROR:'Prior record unavailable'} as Record<string,string>)[parentState]||'Checking prior record'}</small>{parentState==='MATCHED'&&<button disabled={busy} onClick={openParent}>Open verified prior project</button>}<small>Byte matching detects changes, not signed provenance.</small></div>}<p>Source address {project.address.toLocaleString()} · {project.state==='RUNNING'&&!busy?'Interrupted — inspect retained output before continuing':project.state==='RETURNED'?'Returned work':project.state==='READY'?'Ready to review':'Work retained'}</p></div>
  {project.state==='READY'&&<div className='o7-objective-plan'><h3>Proposed approach</h3>{project.kind==='CREATE'?<><p>Generate a formal geometric composition, coordinate data, editable project and source-related audio with the existing studio.</p><label>Representation<select value={project.mode} disabled={busy} onChange={e=>{const mode=e.target.value;void act(async()=>{await persist({...project,mode,revision:project.revision+1})})}}>{['dodecahedron','mandala','tessellation','pointillism','atlas3d','landscape-microspiral','landscape-engraving','landscape-tessellation','landscape-pointillism','landscape-spiral'].map(m=><option key={m}>{m}</option>)}</select></label><label><input type='checkbox' checked={project.spiral} disabled={busy} onChange={e=>{const spiral=e.target.checked;void act(async()=>{await persist({...project,spiral,revision:project.revision+1})})}}/> Spiral coloration</label><small>Formal procedural composition, not unrestricted AI image generation. Attached files are retained references.</small></>:project.kind==='BUILD'?<p>Use the authenticated computer's existing declared build, test and package commands. Source edits require the existing governed repair path.</p>:project.kind==='AUTOMATE'?<p>Run an approved-root file inventory or CSV inspection on the existing local worker, immediately or at a specified delay.</p>:<p>Evaluate the existing source packet and its 241 mode/lens readings, source-backed formulas, canonical traversal and literal matches in your imported files. No missing evidence is inferred.</p>}
  <label className='o7-objective-file'><FileText size={16}/> Add local source files<input type='file' accept='.txt,.csv,.json,.md,.xlsx,.docx' disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)void act(async()=>{await persist(await addObjectiveSource(project,file))});e.target.value=''}}/></label>
  </div>}
  {project.sources.map((s:any)=><p key={s.sha256} className='o7-objective-source'>{s.name} · retained locally {s.coverage?.truncated?'· partial extraction':''} <button disabled={busy} onClick={()=>originalSource(s)}>Download original</button></p>)}
  {project.kind==='AUTOMATE'&&['READY','QUEUED','REVIEW_REQUIRED'].includes(project.state)&&<div className='o7-objective-plan'>{localStudio&&<div className='o7-r798-project-connection' data-r798-project-connection={localSession.toLowerCase()}><div><strong>{localSession==='CONNECTED'?'Local workstation connected':localSession==='CHECKING'?'Checking local connection…':localSession==='HELD'?'Local connection required':'Checking workstation'}</strong><small>{localSession==='CONNECTED'?'The same owner session connects your projects and local computation. No token copying.':'Reconnect through the connected Studio launcher or use the manual connection below.'}</small></div><button type='button' disabled={busy||localSession==='CHECKING'} onClick={()=>void observeLocal()}>Check connection</button></div>}{localStudio?<details><summary>Manual local authentication</summary><label>Private local Hub token<input type='password' autoComplete='off' value={token} onChange={e=>setToken(e.target.value)}/></label><small>Manual token stays in memory and is sent only to the original loopback service.</small></details>:<><label>Private local Hub token<input type='password' autoComplete='off' value={token} onChange={e=>setToken(e.target.value)}/></label><small>Token stays in memory and is sent only to the authenticated loopback service.</small></>}{project.state==='READY'?<><label>Approved relative directory or CSV<input value={path} onChange={e=>setPath(e.target.value)}/></label><label>Delay in seconds<input type='number' min={0} max={604800} value={delay} onChange={e=>setDelay(Math.max(0,Math.min(604800,Math.floor(Number(e.target.value)||0))))}/></label></>:project.state==='QUEUED'?<button disabled={busy} onClick={inspectLocal}>Retrieve exact local return</button>:<button onClick={()=>onNavigate('Hybrid Link')}>Inspect worker history</button>}</div>}
  {project.kind==='BUILD'&&<HybridRuntimeSnapshotProviderR238>{project.state==='READY'?<HybridCommandDeckR237 showOperationalWorkspace={false} onObjectiveJobQueued={buildQueued}/>:project.outputs.filter((x:any)=>x.kind==='HOST_JOB').map((x:any)=><BuildReturn key={x.jobId} output={x} busy={busy} onRetain={retainHostReturn}/>)}</HybridRuntimeSnapshotProviderR238>}
  {(project.state==='RETURNED'||project.outputs.some((x:any)=>x.kind==='LOCAL_AI'))&&<ProjectLocalInference key={project.id} project={project} busy={busy} localStudio={localStudio} token={token} setToken={setToken} localAccess={localAccess} persist={persist} act={act}/>}
  {project.state==='READY'&&project.kind!=='BUILD'&&<button className='o7-objective-primary' disabled={busy} onClick={run}>Execute this approach <ArrowRight size={16}/></button>}
  {project.state==='READY'&&['CREATE','INVESTIGATE','UNDERSTAND'].includes(project.kind)&&<button disabled={busy} onClick={()=>combined()}>Investigate and create in one workflow</button>}{!busy&&project.plan&&['RUNNING','REVIEW_REQUIRED'].includes(project.state)&&<button onClick={()=>combined(true)}>Resume unfinished workflow</button>}{!busy&&!project.plan&&['RUNNING','REVIEW_REQUIRED','HELD'].includes(project.state)&&['CREATE','INVESTIGATE','UNDERSTAND'].includes(project.kind)&&!project.outputs.some((x:any)=>x.kind==='CREATION')&&<button onClick={recoverSingle}>Recover committed composition</button>}{busy&&cancel.current&&<button onClick={()=>cancel.current?.abort()}>Cancel remaining work</button>}{project.plan&&<div className='o7-objective-plan'><h3>Project workflow</h3>{project.plan.steps.map((s:any)=><p key={s.id}>{s.id==='INVESTIGATE'?'Source investigation':'Production composition'} · {s.state.toLowerCase()}</p>)}</div>}{step&&<p role='status'>{step}…</p>}{project.error&&<p role='alert'>{project.error}</p>}
  {project.outputs.map((x:any,i:number)=>x.kind==='CREATION'?<div key={i} className='o7-objective-output'><h3>Composition produced</h3><CreationPreview bundleId={x.bundleId}/><p>{x.artifactCount} verified artifacts: SVG, coordinate data, editable project and related audio.</p><button disabled={busy} onClick={()=>creationDownload(x.bundleId)}><Download size={15}/> Download production bundle</button><button disabled={busy} onClick={()=>creationOpen(x.bundleId)}>Open editable composition</button><small>{x.sourceUse}</small></div>:x.kind==='REPORT'?<div key={i} className='o7-objective-output'><h3>Source investigation returned</h3><p>Mode 188: {x.report.mode188.decision} · {x.report.sourceContracts.length} source contracts · {x.report.modeFusion.channels.length} total mode and lens readings.</p><p>Canonical traversal: {x.report.traversal.path.length} states. Source agreement: {(x.report.modeFusion.consensus.agreement*100).toFixed(1)}% (internal coherence, not independent evidence).</p>{x.report.inputs.map((f:any)=><details key={f.sha256}><summary>{f.name} · {f.matchingLineCount} literal matches</summary>{f.excerpts.map((e:any,i:number)=><p key={i}>{e.location||'Line '+e.line}: {e.text}</p>)}{f.coverage&&<p>{f.coverage.truncated?'Partial extraction. ':''}{f.coverage.formulaAuthority||f.coverage.scope}</p>}{f.tables?.map((t:any)=><div key={t.name}><h4>{t.name} — {t.dataRows} data rows analyzed</h4><div style={{overflowX:'auto'}}><table><thead><tr><th>Column</th><th>Numeric</th><th>Blank</th><th>Mean</th><th>Minimum</th><th>Maximum</th></tr></thead><tbody>{t.columns.map((c:any)=><tr key={c.column}><td>{c.label||'Column '+c.column}</td><td>{c.numericCount}</td><td>{c.blankCount}</td><td>{c.mean??'—'}</td><td>{c.min??'—'}</td><td>{c.max??'—'}</td></tr>)}</tbody></table></div></div>)}</details>)}<button onClick={()=>downloads('omega-source-investigation.json',new Blob([JSON.stringify(x.report,null,2)],{type:'application/json'}))}>Download source investigation</button><button onClick={()=>onNavigate('Atlas')}>Explore the Atlas</button>{x.report.inputs.some((f:any)=>f.tables?.length>0)&&<><button disabled={busy} onClick={()=>exportStatistics(x.report)}>Download analysis workbook</button>{x.report.inputs.some((f:any)=>f.tables?.some((t:any)=>t.columns.some((c:any)=>c.numericCount>0&&!c.numericalOverflow&&Number.isFinite(c.mean))))&&<button disabled={busy} onClick={()=>void act(async()=>{downloads('omega-source-measurements.svg',new Blob([sourceStatisticsSvg(x.report)],{type:'image/svg+xml'}))})}>Download source measurement visualization</button>}</>}{project.state==='RETURNED'&&!project.outputs.some((v:any)=>v.kind==='CREATION')&&<button disabled={busy} onClick={createInProject}>Create composition in this project</button>}{project.state==='RETURNED'&&!project.outputs.some((v:any)=>v.kind==='SAI_RUN')&&<button disabled={busy} onClick={authorizeSai}>Ask SAI to synthesize this objective</button>}<small>{x.report.limitations.join(' ')}</small></div>:x.kind==='SAI_RUN'?<div key={i} className='o7-objective-output'><h3>Source-bound SAI synthesis</h3><p>{x.result?String(x.result.payload?.text||'No text returned. Inspect the saved result.'):x.state==='AUTHORIZED'?'Source authorization retained. Execute to obtain a synthesis.':'Inspect the exact durable run before continuing.'}</p>{x.state==='AUTHORIZED'&&<button disabled={busy} onClick={()=>runSai(x,true)}>Execute authorized synthesis</button>}<button disabled={busy} onClick={()=>runSai(x,false)}>Inspect saved result</button>{x.result&&<button onClick={()=>downloads('omega-sai-synthesis.json',new Blob([JSON.stringify(x.result,null,2)],{type:'application/json'}))}>Download verified execution return</button>}<small>Model synthesis over packaged source, not independent empirical truth. Imported files were not sent.</small></div>:x.kind==='LOCAL_JOB'?<LocalReturnView key={i} output={x}/>:null)}
  <div className='o7-continuity'>
   <h3>Connected project stages</h3>
   {family.length>0&&<div className='o7-continuity-list'>{family.map(row=><button key={row.id} type='button' aria-current={row.id===project.id?'step':undefined} disabled={busy||row.id===project.id} onClick={()=>void open(row.id)}><span><strong>{row.objective}</strong><small>{LANE_LABELS[row.kind]} · {row.state.replaceAll('_',' ').toLowerCase()} · {row.sourceCount} sources · {row.outputCount} returns</small>{row.link!=='ROOT'&&<small>{row.link==='EXACT_PARENT'?'Exact parent revision verified':row.link==='PARENT_NOT_LOCAL'?'Parent record not on this device':row.link==='PARENT_REVISION_CHANGED'?'Parent has a newer or different revision':'Parent digest mismatch — inspect origin'}</small>}</span><ArrowUpRight size={16}/></button>)}</div>}
   {continuationState(project).allowed?<form className='o7-continuity-form' onSubmit={e=>{e.preventDefault();continueStage()}}><label>Next stage<select value={nextKind} onChange={e=>setNextKind(e.target.value)} disabled={busy}>{INTENTS.map(k=><option value={k} key={k}>{LANE_LABELS[k]}</option>)}</select></label><label>What should this stage accomplish?<textarea value={nextGoal} onChange={e=>setNextGoal(e.target.value)} required maxLength={1200} rows={2} placeholder='Describe the next result you want…' disabled={busy}/></label><small>Retains exact source bytes and parent revision; no job is submitted until you execute the new stage.</small><button className='o7-objective-primary' type='submit' disabled={busy||!nextGoal.trim()}>Continue project <ArrowRight size={16}/></button></form>:<p>{continuationState(project).reason}</p>}
  </div>
  <button disabled={busy} onClick={()=>downloads('omega-project-'+project.id+'.json',new Blob([raw.current||''],{type:'application/json'}))}>Export project record</button>
  </>}
  {issue&&<p role='alert' className='o7-objective-error'>{issue}</p>}
  {!project&&<div className='o7-objective-library'><h2>Continue your work</h2>{directory.length===0?<p>New projects and returned artifacts will be retained here.</p>:directory.map(p=><button key={p.id} disabled={busy} onClick={()=>void open(p.id)}><FolderOpen size={18}/><span><strong>{p.objective}</strong><small>{labels[p.kind]} · {p.state.toLowerCase()}</small></span><ArrowUpRight size={16}/></button>)}</div>}
 </section>;
}

