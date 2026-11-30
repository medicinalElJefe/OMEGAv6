// Recover an already committed production bundle without repeating the render.
// Existing R1049 verification checks retained bytes, manifest and stage receipts.
import {objectiveScene,objectiveCreationOutput} from './objectiveProjectRuntime.mjs';
import {byteReceiptR881,encodeStudioProjectR977,STUDIO_PROJECT_PREFIX_R1025} from '../src/system/creationCanonR881.mjs';
const keys=['continuity','plasticity','contradiction','burden','evidence','scar','rsc','geometry','stability'];
export async function recoverObjectiveCreation(project,record,{read,list,storage}){
 const scene=objectiveScene(project),packet=await encodeStudioProjectR977(scene);
 if(record?.address!==scene.address||record.stateId!==scene.address+1||!keys.every(k=>Number.isFinite(record.metrics?.[k])))throw Error('Recovery source record invalid.');
 const source={address:scene.address,stateId:record.stateId,metrics:Object.fromEntries(keys.map(k=>[k,record.metrics[k]])),authority:'CURRENT_PACKAGED_PROJECTED_SOURCE_NOT_EMPIRICAL'};
 const expected=(await byteReceiptR881(source)).sha256;
 let row=await read(project.id,{allowMissing:true});
 if(!row){
  // Pre-R1078 bundles used random IDs. Verify exact embedded editable project.
  const matches=(await list()).filter(r=>r.address===scene.address&&r.objective===scene.prompt);
  if(matches.length>32)throw Error('Recovery candidate bound exceeded.');
  const candidates=[];
  for(const entry of matches){
   const candidate=await read(entry.id);
   const original=new TextDecoder('utf-8',{fatal:true}).decode(candidate.files['project.json']);
   const embedded=JSON.parse(original);
   if(embedded.scene?.project===scene.project)candidates.push(candidate);
  }
  if(candidates.length>1)throw Error('Multiple retained outputs match the project; inspect the creation library.');
  row=candidates[0]??null;
 }
 if(!row)return null;
 if(new TextDecoder('utf-8',{fatal:true}).decode(row.files['project.json'])!==packet||row.manifest.sourceSha256!==expected||row.manifest.address!==scene.address||row.manifest.objective!==scene.prompt)throw Error('Retained creation does not match the current project and source. No replacement generated.');
 const key=STUDIO_PROJECT_PREFIX_R1025+scene.project,prior=storage.getItem(key);
 if(prior!==null&&prior!==packet)throw Error('Editable project changed; recover via the original creation library.');
 if(prior===null)storage.setItem(key,packet);
 return objectiveCreationOutput(scene,row.receipt);
}
export async function withObjectiveExecutionLock(id,run,locks=globalThis.navigator?.locks){
 if(!/^[a-f0-9-]{36}$/.test(id)||typeof run!=='function'||!locks?.request)throw Error('Exclusive project execution requires a secure browser supporting Web Locks.');
 return locks.request('omega-objective:'+id,{mode:'exclusive',ifAvailable:true},async lock=>{
  if(!lock)throw Error('This project is already executing in another workspace.');
  return run();
 });
}
