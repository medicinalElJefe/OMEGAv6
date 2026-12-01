import {runDurableOrbitChunk} from '../system/orbitExecutionR1080.mjs';
import {replayLaneOrbit} from '../system/phaseOrbitR1080.mjs';
import {replayModeContextR1075,foldModeReturnsR1076} from '../sourceModeMissionR1075.mjs';
import {replayCoupledFieldR1050,packCoupledTransferR1050,packAtlasOutputR1051} from '../atlasCoupledFieldR1050.mjs';
import {replaySphereEntityOperators} from '../system/structuralDynamicRelativity.mjs';
import {replaySphereLaneR1040} from '../sphereLaneExecutionR1040.mjs';
import {correlateFieldR999} from '../saiRelationalLearningR992.mjs';
import {decodeCell,capabilityProfile} from './swarmCoreR121.js';
import {continuationSeedR1042,replaySourceSphereLaneR1041} from '../sourceSphereLaneR1041.mjs';
import {resultDigestR1012} from '../sphereResultBytesR1012.mjs';
const ACTIVE=new Set(['QUEUED','RUNNING']),RETAINED=new Set(['QUEUED','RUNNING','PAUSED']);
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const RESULT_KIND_R1048=Object.freeze({DETERMINISTIC:'DETERMINISTIC_CELL_ANALYSIS',WORKERS_AI:'WORKERS_AI_CELL_SYNTHESIS',GENESIS:'GENESIS_MACHINE',OPTICAL_CHAIN:'OPTICAL_MACHINE_CHAIN'});
export class HierarchyLifecycleR1031{
 constructor(storage){this.storage=storage;this.tail=Promise.resolve()}
 run(action){const result=this.tail.then(action);this.tail=result.catch(()=>{});return result}
 async executeOrbitChunk(key,spec,options){return this.run(()=>runDurableOrbitChunk(this.storage,key,spec,options))}
 async arm(delay=100){const now=Date.now()+delay,prior=await this.storage.getAlarm();if(prior===null||prior<=Date.now()||prior>now)await this.storage.setAlarm(now)}
 async save(owner,m,indexKey,recordKey,admission=false){
  if(!admission){await this.storage.put(recordKey+m.id,m);return m}
  const ids=await owner.ids(),live=[],closed=[];
  for(const id of ids){const row=await owner.get(id);(row&&RETAINED.has(row.status)?live:closed).push(id)}
  if(live.length>=64)throw Error('HIERARCHY_MISSION_CAPACITY_REACHED');
  const keep=new Set([...live,...closed.slice(0,63-live.length)]);
  await this.arm();
  await this.storage.put({[recordKey+m.id]:m,[indexKey]:[m.id,...ids.filter(id=>keep.has(id))]});
  return m;
 }
 async admitSweep(owner,group,missions,extra={}){
  const ids=await owner.ids(),live=[],closed=[];
  for(const id of ids){const row=await owner.get(id);(row&&RETAINED.has(row.status)?live:closed).push(id)}
  if(missions.length!==12||live.length+missions.length>64)throw Error('HIERARCHY_MISSION_CAPACITY_REACHED');
  const keep=new Set([...live,...closed.slice(0,64-live.length-missions.length)]);
  await this.arm();
  await this.storage.put({...extra,...Object.fromEntries([['mission_ids',[...missions.map(m=>m.id).reverse(),...ids.filter(id=>keep.has(id))]],['sweep:'+group.id,group],...missions.map(m=>['mission:'+m.id,m])])});
 }
 async commitBatch(owner,m,recordKey,batch,verified){
  const writes={[recordKey+m.id]:m};
  for(let i=0;i<batch.length;i++){
   const b=batch[i],out=verified[i];
   if(out)writes['hierarchy-return:'+m.id+':'+b.domain+':'+b.phase]=out.rows.filter(x=>x.ok).map(x=>({lane:x.lane,cellId:x.cellId,index:x.index,executor:x.executor,receipt:x.receipt,resultJson:x.resultJson}));
  }
  await this.storage.put(writes);return m;
 }
 async next(owner){for(const id of (await owner.ids()).slice().reverse()){const m=await owner.get(id);if(m&&ACTIVE.has(m.status))return id}return null}
 async alarm(owner){return this.run(async()=>{const id=await this.next(owner);if(!id)return;await this.arm(30000);try{await owner.process(id)}finally{if(await this.next(owner))await this.arm(250)}})}
}
export function reserveHierarchyBatchR1031(m,count){
 const batch=m.queue.splice(0,count);m.inFlightBranches=batch.map(b=>({domain:b.domain,phase:b.phase,count:b.cells.length}));return batch
}
export function recoverHierarchyBatchR1031(m){
 const uncertain=Array.isArray(m.inFlightBranches)?m.inFlightBranches:[];
 if(uncertain.length){for(const branch of uncertain){m.failedCells+=branch.count;m.failedBranches++;if(m.organ)m.organ.failed[branch.domain]++}
  m.interruptedBranches=(m.interruptedBranches||0)+uncertain.length;m.interruptedCells=(m.interruptedCells||0)+uncertain.reduce((n,b)=>n+b.count,0);
  m.inFlightBranches=[];m.activeBranches=0;
 }
 const queued=m.queue.reduce((n,b)=>n+b.cells.length,0);
 return m.completedCells+m.failedCells+queued===m.totalCells&&m.completedBranches+m.failedBranches+m.queue.length===m.totalBranches;
}
export async function validHierarchyCellR1031(data,task){
 const r=data?.receipt,result=data?.result;
 if(!Object.hasOwn(RESULT_KIND_R1048,task.executor)||result?.kind!==RESULT_KIND_R1048[task.executor])return false;
 if(task.modeContext||result.modeReturn!==undefined){try{replayModeContextR1075(result.modeReturn,task.lane,task.modeContext)}catch{return false}}
 if(task.requireModeContext===true&&(!task.modeContext||!result.modeReturn))return false;
 if(result.phaseOrbit!==undefined){try{replayLaneOrbit(result.phaseOrbit,task.lane)}catch{return false}}
 if(result.structuralDynamic!==undefined){try{replaySphereEntityOperators(result.structuralDynamic,task.lane,task.lane)}catch{return false}}
 if(task.executor==='DETERMINISTIC'){
  if(result.lane!==task.lane||typeof result.summary!=='string'||!result.metrics||typeof result.metrics!=='object'||Array.isArray(result.metrics))return false;
  if(task.requireSpherePhase||result.spherePhase!==undefined){try{replaySphereLaneR1040(result.spherePhase,task.lane)}catch{return false}}
  if(task.sourcePhase||result.sourceSpherePhase!==undefined){try{replaySourceSphereLaneR1041(result.sourceSpherePhase,task.lane,task.sourcePhase)}catch{return false}}
  if(task.requireSpherePhase&&!task.sourcePhase&&result.sourceSpherePhase!==undefined)return false;
 }else if(result.spherePhase!==undefined||result.sourceSpherePhase!==undefined)return false;
 return data?.ok===true&&r?.schema==='OMEGA_SWARM_CELL_RECEIPT_R121'&&r.taskId===task.taskId&&r.missionId===task.missionId&&r.cellId===task.cellId&&r.index===task.index&&r.lane===task.lane&&r.executor===task.executor&&r.canonicalMutation===false&&hex(r.resultSha256)&&result&&typeof result.kind==='string'&&!['PROVIDER_GATED','SERVICE_GATED','OPTICAL_CHAIN_FAILED'].includes(result.kind)&&result.ok!==false&&await resultDigestR1012(JSON.stringify(result))===r.resultSha256;
}
export async function validateHierarchyBranchR1031(m,b,data){
 const payload=data?.branch||data,receipt=payload?.receipt,rows=payload?.results;
 if(receipt?.schema!=='OMEGA_BRANCH_RECEIPT_R123'||receipt.missionId!==m.id||receipt.domain!==b.domain||receipt.phase!==b.phase||receipt.cells!==b.cells.length||receipt.canonicalMutation!==false||!Array.isArray(rows)||rows.length!==b.cells.length||!hex(receipt.merkleRoot))return null;
 const seen=new Set(),leaves=[],verifiedRows=[],contributions=[];
 for(const row of rows){
  const cell=b.cells.find(c=>c.id===row.cellId);
  if(!cell||seen.has(row.cellId)||row.index!==cell.index||row.lane!==cell.lane||row.executor!==cell.executor||typeof row.ok!=='boolean')return null;
  seen.add(row.cellId);
  if(!row.ok){verifiedRows.push({...row,receiptSha:null,receipt:null,resultJson:null,summary:'Cell return failed; no payload admitted'});continue}
  if(!hex(row.receiptSha)||typeof row.resultJson!=='string'||new TextEncoder().encode(row.resultJson).length>65536||row.receipt?.resultSha256!==row.receiptSha)return null;
  let result;try{result=JSON.parse(row.resultJson)}catch{return null}
  const task={taskId:m.id+':'+cell.index,missionId:m.id,cellId:cell.id,index:cell.index,lane:cell.lane,executor:cell.executor,sourcePhase:cell.sourcePhase,modeContext:cell.modeContext,requireModeContext:!!m.modeContext,requireSpherePhase:cell.executor==='DETERMINISTIC'};
  if(!await validHierarchyCellR1031({ok:true,result,receipt:row.receipt},task)||await resultDigestR1012(row.resultJson)!==row.receiptSha)return null;
  const summary=String(result.summary||result.truthBoundary||'').trim();
  verifiedRows.push({...row,summary:summary.slice(0,900)});
  leaves.push(row.receiptSha);
  if(cell.executor==='WORKERS_AI'&&summary)contributions.push({cellId:cell.id,role:cell.profile?.domainRole,summary:summary.slice(0,1400)});
 }
 if(m.sphereInput==='PROJECTED_SCAR'&&verifiedRows.some(row=>row.ok&&row.executor==='DETERMINISTIC'&&!b.cells.find(cell=>cell.id===row.cellId)?.sourcePhase))return null;
 if(receipt.completed!==leaves.length||receipt.failed!==rows.length-leaves.length)return null;
 let level=leaves.sort();if(!level.length)level=[await resultDigestR1012('OMEGA_EMPTY_MERKLE_R123')];
 while(level.length>1){const next=[];for(let i=0;i<level.length;i+=2)next.push(await resultDigestR1012(level[i]+'|'+(level[i+1]||level[i])));level=next}
 if(level[0]!==receipt.merkleRoot)return null;
 return {receipt,rows:verifiedRows,contributions};
}
export function accountHierarchyBranchR1031(m,b,verified){
 const receipt=verified?.receipt,ok=receipt?.completed||0,bad=b.cells.length-ok,success=bad===0;
 m.completedCells+=ok;m.failedCells+=bad;m.completedBranches+=success?1:0;m.failedBranches+=success?0:1;
 if(m.organ){m.organ.completed[b.domain]+=success?1:0;m.organ.failed[b.domain]+=success?0:1}
 if(receipt)m.branchReceipts.push({...receipt,organ:b.organ});
 const rows=verified?.rows||b.cells.map(c=>({cellId:c.id,index:c.index,lane:c.lane,executor:c.executor,ok:false,status:502,receiptSha:null,summary:'Branch return unavailable or identity/digest invalid; outcome not admitted'}));
 if(Array.isArray(m.laneReturnArchive))m.laneReturnArchive.push(...rows.map(x=>{const projected=x.ok&&m.sphereInput==='PROJECTED_SCAR'&&x.executor==='DETERMINISTIC'?JSON.parse(x.resultJson).sourceSpherePhase:null;return {lane:x.lane,cellId:x.cellId,index:x.index,executor:x.executor,ok:x.ok,status:x.status,receiptSha:x.receiptSha??null,...(projected?{projectedAfter:projected.after}: {})}})); 
 if(m.modeContext)m.modeReconvergence=foldModeReturnsR1076(m.modeReconvergence,rows);
 m.recentCellReturns=[...rows.map(x=>({cellId:x.cellId,index:x.index,lane:x.lane,executor:x.executor,ok:x.ok,status:x.status,receiptSha:x.receiptSha,summary:String(x.summary||'').slice(0,900)})).reverse(),...(m.recentCellReturns||[])].slice(0,36);
 m.providerContributions=[...m.providerContributions,...(verified?.contributions||[])].slice(0,24);
}

/** Settle unstarted work separately from failed or uncertain dispatched work. */
export function stopHierarchyR1032(m,status,now=Date.now()){
 if(status!=='CANCELLED'&&status!=='TIMED_OUT')throw Error('INVALID_HIERARCHY_STOP');
 if(!recoverHierarchyBatchR1031(m)){m.status='FAILED';m.proofState='QUEUE_CONTINUITY_UNPROVED';return m}
 const cells=m.queue.reduce((n,b)=>n+b.cells.length,0),branches=m.queue.length;
 if(status==='CANCELLED'){m.cancelledCells=cells;m.cancelledBranches=branches;m.cancelledAt=now}
 else{m.timedOutCells=cells;m.timedOutBranches=branches}
 m.queue=[];m.activeBranches=0;m.status=status;m.completedAt=now;m.proofState=status+'_NOT_ADMITTED';
 if(m.synthesisState==='IN_FLIGHT'){m.synthesisState='OUTCOME_UNKNOWN';m.finalSynthesis={provider:'NOT_CONFIRMED',text:'Interrupted synthesis outcome unknown; not replayed.',authority:'NO_RESULT_FABRICATED'}}
 return m
}
export function hierarchyProgressR1032(m){
 const settled=m.completedCells+m.failedCells+(m.cancelledCells||0)+(m.timedOutCells||0);
 return m.totalCells?Math.round(settled/m.totalCells*1000)/10:0
}

export function laneArchivePageR1033(m,params){
 const rows=Array.isArray(m.laneReturnArchive)?m.laneReturnArchive:[],rawOffset=Number(params.get('offset')??0),rawLimit=Number(params.get('limit')??144);
 const offset=Number.isSafeInteger(rawOffset)&&rawOffset>=0?Math.min(rawOffset,rows.length):0,limit=Number.isSafeInteger(rawLimit)?Math.max(1,Math.min(144,rawLimit)):144;
 const page=rows.slice(offset,offset+limit);
 return {ok:true,schema:'OMEGA_HIERARCHY_LANE_RETURNS_R1033',missionId:m.id,laneSlot:m.laneSlot??null,status:m.status,total:rows.length,offset,rows:page,nextOffset:offset+page.length<rows.length?offset+page.length:null,archiveAvailable:Array.isArray(m.laneReturnArchive),authority:'COORDINATOR_REPORTED_DISPATCH_RETURNS_NOT_CANON',canonicalMutation:false}
}

export async function summarizeAtlasSweepR1034(group,missions){
 if(missions.length!==12||new Set(group.missionIds).size!==12)throw Error('SWEEP_MEMBERSHIP_INVALID');
 const seen=new Set(),leaves=[],planes=[];
 let completed=0,failed=0,cancelled=0,timedOut=0,interrupted=0,invalid=false;
 for(let slot=0;slot<12;slot++){
  const m=missions[slot];
  if(!m||m.id!==group.missionIds[slot]||m.sweepId!==group.id||m.laneSlot!==slot||m.totalCells!==1728||(group.sphereInput&&m.sphereInput!==group.sphereInput)||(group.sourceManifestSha256&&m.sourceManifestSha256!==group.sourceManifestSha256)){invalid=true;continue}
  completed+=m.completedCells;failed+=m.failedCells;cancelled+=m.cancelledCells||0;timedOut+=m.timedOutCells||0;interrupted+=m.interruptedCells||0;
  planes.push({slot,missionId:m.id,status:m.status,completed:m.completedCells,failed:m.failedCells,cancelled:m.cancelledCells||0,timedOut:m.timedOutCells||0});
  let successes=0;
  for(const row of m.laneReturnArchive||[]){
   if(!Number.isInteger(row.lane)||row.lane<0||row.lane>=20736||row.lane%12!==slot||seen.has(row.lane)||typeof row.ok!=='boolean'){invalid=true;continue}
   seen.add(row.lane);
   if(row.ok){if(!hex(row.receiptSha)){invalid=true;continue}successes++;leaves.push([row.lane,row.receiptSha])}
  }
  if(successes!==m.completedCells)invalid=true;
 }
 const active=planes.some(p=>ACTIVE.has(p.status)),paused=planes.some(p=>p.status==='PAUSED'),settled=completed+failed+cancelled+timedOut;
 const allReturned=!invalid&&!active&&!paused&&completed===20736&&settled===20736&&seen.size===20736&&leaves.length===20736&&planes.every(p=>p.status==='COMPLETE');
 const coupledReady=allReturned&&group.sphereInput==='PROJECTED_SCAR'&&(group.continuationDepth??0)<64&&missions.every(m=>canContinueHierarchyR1042(m)&&m.laneReturnArchive.every(row=>typeof row.projectedAfter==='number'&&Number.isFinite(row.projectedAfter)&&row.projectedAfter>=0&&row.projectedAfter<=1));
 let digest=null;
 if(allReturned){leaves.sort((a,b)=>a[0]-b[0]);digest=await resultDigestR1012(JSON.stringify(leaves))}
 return {schema:'OMEGA_ATLAS_SWEEP_R1034',id:group.id,createdAt:group.createdAt,sphereInput:group.sphereInput??'SYNTHETIC',sourceManifestSha256:group.sourceManifestSha256??null,coupledReady,continuationOf:group.continuationOf??null,continuationDepth:group.continuationDepth??0,coupledField:group.coupledField??null,status:invalid?'HELD':active?'RUNNING':paused?'PAUSED':allReturned?'COMPLETE':cancelled?'CANCELLED':timedOut?'TIMED_OUT':'FAILED',total:20736,completed,failed,cancelled,timedOut,interrupted,settled,uniqueDispatchReturns:seen.size,planes,coverageSha256:digest,coverageVerified:allReturned,canonicalMutation:false,authority:'COORDINATOR_REPORTED_DETERMINISTIC_LANE_EXECUTION_NOT_CANON'}
}

export async function readHierarchyResultR1038(storage,m,params){
 const value=params.get('lane');
 if(value===null||!/^\d{1,5}$/.test(value)||Number(value)>=20736)return {status:400,data:{ok:false,code:'INVALID_LANE_ADDRESS'}};
 const lane=Number(value),entry=(m.laneReturnArchive||[]).find(x=>x.lane===lane);
 if(!entry||!entry.ok)return {status:404,data:{ok:false,code:'SUCCESSFUL_LANE_RETURN_NOT_FOUND'}};
 const rows=await storage.get('hierarchy-return:'+m.id+':'+Math.floor(lane/1728)+':'+Math.floor(lane%1728/144));
 const row=Array.isArray(rows)?rows.find(x=>x.lane===lane):null;
 if(!row)return {status:404,data:{ok:false,code:'RESULT_BYTES_NOT_RETAINED_LEGACY_RETURN'}};
 let result;try{result=JSON.parse(row.resultJson)}catch{return {status:409,data:{ok:false,code:'RESULT_BYTES_INVALID'}}}
 const index=Math.floor(lane/12),expectedCellId=capabilityProfile(decodeCell(index)).cellId;
 if(m.modeContext&&(!result?.modeReturn||result.modeReturn.source?.manifestSha256!==m.sourceManifestSha256))return {status:409,data:{ok:false,code:'RESULT_MODE_CONTEXT_MISSING_OR_DRIFT'}};
 if(row.index!==index||row.cellId!==expectedCellId||(entry.cellId!==undefined&&entry.cellId!==expectedCellId)||(entry.index!==undefined&&entry.index!==index)||(entry.executor!==undefined&&entry.executor!==row.executor)||row.receipt?.resultSha256!==entry.receiptSha||await resultDigestR1012(row.resultJson)!==entry.receiptSha||!await validHierarchyCellR1031({ok:true,result,receipt:row.receipt},{missionId:m.id,taskId:m.id+':'+index,index,lane,cellId:expectedCellId,executor:row.executor}))return {status:409,data:{ok:false,code:'RESULT_BYTES_INTEGRITY_MISMATCH'}};
 if(m.sphereInput==='PROJECTED_SCAR'&&row.executor==='DETERMINISTIC'){try{const p=replaySourceSphereLaneR1041(result.sourceSpherePhase,lane);if(p.source.manifestSha256!==m.sourceManifestSha256||(p.source.generation??0)!==(m.continuationDepth??0)||(m.coupledFieldSha256&&p.source.coupledFieldSha256!==m.coupledFieldSha256))throw Error('SOURCE_MANIFEST_MISMATCH')}catch{return {status:409,data:{ok:false,code:'SOURCE_PHASE_REPLAY_FAILED'}}}}
 return {status:200,data:{ok:true,schema:'OMEGA_HIERARCHY_RESULT_R1038',missionId:m.id,...row,authority:'HASH_VERIFIED_EXECUTION_RETURN_NOT_CANON',canonicalMutation:false}};
}

/** Exact-membership continuation: no global field mutation, no provider calls. */
export function canContinueHierarchyR1042(m){
 return !!m&&m.status==='COMPLETE'&&m.sphereInput==='PROJECTED_SCAR'&&hex(m.sourceManifestSha256)&&hex(m.merkleRoot)&&m.canonicalMutation===false&&m.completedCells===m.totalCells&&m.failedCells===0&&m.totalCells>0&&m.totalCells<=1728&&m.laneReturnArchive?.length===m.totalCells&&m.laneReturnArchive.every(row=>row.ok&&hex(row.receiptSha))&&['providerTotal','genesis','optical'].every(k=>m.budgets?.[k]===0)&&Number.isInteger(m.continuationDepth??0)&&(m.continuationDepth??0)<64;
}
export function prepareContinuationHierarchyR1042(prior){
 if(!canContinueHierarchyR1042(prior))throw Error('COMPLETE_DETERMINISTIC_PROJECTED_MISSION_REQUIRED');
 const seen=new Set(),map=new Map();
 for(const row of prior.laneReturnArchive){
  if(!Number.isInteger(row.lane)||row.lane<0||row.lane>=20736||seen.has(row.lane)||seen.has('cell:'+Math.floor(row.lane/12)))throw Error('PARENT_LANE_MEMBERSHIP_INVALID');
  seen.add(row.lane);seen.add('cell:'+Math.floor(row.lane/12));
  const index=Math.floor(row.lane/12),address=decodeCell(index),profile=capabilityProfile(address),key=address.domain+':'+address.phase;
  if(!map.has(key))map.set(key,{key,domain:address.domain,phase:address.phase,organ:profile.domainRole,cells:[]});
  map.get(key).cells.push({index,address,id:profile.cellId,profile,lane:row.lane,executor:'DETERMINISTIC',providerEligible:false});
 }
 const queue=[...map.values()].sort((a,b)=>a.domain-b.domain||a.phase-b.phase),now=Date.now(),isOrganism=prior.schema==='OMEGA_ORGANISM_MISSION_R123';
 if(!isOrganism&&prior.schema!=='OMEGA_AUTONOMIC_MISSION_R125')throw Error('PARENT_RUNTIME_INVALID');
 const m={schema:prior.schema,runtimeRevision:prior.runtimeRevision,id:(isOrganism?'organism_':'auto_')+crypto.randomUUID(),status:'QUEUED',intent:prior.intent,laneSlot:prior.laneSlot??null,sphereInput:'PROJECTED_SCAR',sourceManifestSha256:prior.sourceManifestSha256,...(prior.modeContext?{modeContext:prior.modeContext}:{}),continuationOf:prior.id,continuationParentRoot:prior.merkleRoot,continuationDepth:(prior.continuationDepth??0)+1,laneReturnArchive:[],createdAt:now,deadlineAt:now+1800000,totalCells:prior.totalCells,totalBranches:queue.length,completedCells:0,failedCells:0,completedBranches:0,failedBranches:0,queue,activeBranches:0,branchConcurrency:prior.branchConcurrency,maxDeterministicRetries:prior.maxDeterministicRetries,evidence:prior.evidence,budgets:{providerTotal:0,providerCells:0,reconvergence:0,genesis:0,optical:0},providerContributions:[],branchReceipts:[],proofState:'QUEUED_NOT_ADMITTED',canonicalMutation:false,...(isOrganism?{mode:prior.mode,seed:prior.seed,authority:prior.authority,organ:{target:Array.from({length:12},(_,d)=>queue.filter(b=>b.domain===d).length),completed:Array(12).fill(0),failed:Array(12).fill(0)}}:{projection:prior.projection,decision:prior.decision,metrics:prior.metrics,scope:prior.scope,detached:prior.detached,buildCapsule:null})};
 return m;
}
export async function continueHierarchyR1042(owner,prior){const m=prepareContinuationHierarchyR1042(prior);await owner.save(m,true);return m}
export async function loadContinuationBranchR1042(owner,m,b,parent,coupling=null){
 if(!parent||parent.id!==m.continuationOf||!canContinueHierarchyR1042(parent)||parent.merkleRoot!==m.continuationParentRoot||parent.sourceManifestSha256!==m.sourceManifestSha256||m.continuationDepth!==(parent.continuationDepth??0)+1)throw Error('CONTINUATION_PARENT_INVALID');
 const saved=await owner.storage.get('hierarchy-return:'+parent.id+':'+b.domain+':'+b.phase);
 if(!Array.isArray(saved))throw Error('CONTINUATION_PARENT_BYTES_MISSING');
 for(const cell of b.cells){
  const row=saved.find(x=>x.lane===cell.lane),entry=parent.laneReturnArchive.find(x=>x.lane===cell.lane);
  if(!row||!entry?.ok||(entry.executor!==undefined&&entry.executor!=='DETERMINISTIC')||row.executor!=='DETERMINISTIC'||row.cellId!==cell.id||row.receipt?.resultSha256!==entry.receiptSha||await resultDigestR1012(row.resultJson)!==entry.receiptSha)throw Error('CONTINUATION_PARENT_RESULT_INVALID');
  const result=JSON.parse(row.resultJson);
  if(!await validHierarchyCellR1031({ok:true,result,receipt:row.receipt},{missionId:parent.id,taskId:parent.id+':'+cell.index,index:cell.index,lane:cell.lane,cellId:cell.id,executor:'DETERMINISTIC'}))throw Error('CONTINUATION_PARENT_RECEIPT_INVALID');
  const p=replaySourceSphereLaneR1041(result.sourceSpherePhase,cell.lane);
  if(p.source.manifestSha256!==m.sourceManifestSha256||(p.source.generation??0)!==(parent.continuationDepth??0))throw Error('CONTINUATION_SOURCE_MISMATCH');
  if(parent.continuationOf&&p.source.parentMissionId!==parent.continuationOf)throw Error('CONTINUATION_PARENT_LINEAGE_INVALID');
  if(coupling&&coupling.input[cell.lane]!==p.after)throw Error('COUPLED_PARENT_PROJECTION_MISMATCH');
  cell.sourcePhase=continuationSeedR1042(p,cell.lane,parent.id,entry.receiptSha,m.continuationDepth,coupling);
  if(m.modeContext){const returned=replayModeContextR1075(result.modeReturn,cell.lane);if(returned.source.manifestSha256!==m.sourceManifestSha256)throw Error('CONTINUATION_MODE_SOURCE_MISMATCH');cell.modeContext=returned.source;}
 }
}

// R1043 uses the original R999 periodic operator, not a second field engine.
// Field input is the lane-wise projection of verified R1041/R1042 returns.
// Conservation is asserted for this projection exchange only, not for an
// entire nested 20,736 x 20,736 matrix or across projection reductions.
export async function continueAtlasSweepR1043(owner,group,parents){
 const status=await summarizeAtlasSweepR1034(group,parents);
 if(!status.coupledReady)throw Error('COMPLETE_PROJECTED_ATLAS_WITH_RETURN_VALUES_REQUIRED');
 const previous=await owner.storage.get('atlas-continuation:'+group.id);
 if(previous){const existing=await owner.readSweep(previous);if(!existing||existing.continuationOf!==group.id)throw Error('COUPLED_SUCCESSOR_POINTER_INVALID');return existing}
 const input=Array(20736).fill(null);
 for(const m of parents){
  const archive=new Map(m.laneReturnArchive.map(row=>[row.lane,row]));
  for(let domain=0;domain<12;domain++)for(let phase=0;phase<12;phase++){
   const rows=await owner.storage.get('hierarchy-return:'+m.id+':'+domain+':'+phase);
   if(!Array.isArray(rows)||rows.length!==12)throw Error('COUPLED_PARENT_BRANCH_BYTES_MISSING');
   for(const row of rows){const entry=archive.get(row.lane);if(!entry?.ok||input[row.lane]!==null||row.executor!=='DETERMINISTIC'||row.receipt?.resultSha256!==entry.receiptSha||await resultDigestR1012(row.resultJson)!==entry.receiptSha)throw Error('COUPLED_PARENT_RETURN_INVALID');
    const result=JSON.parse(row.resultJson),index=Math.floor(row.lane/12),profile=capabilityProfile(decodeCell(index));
    if(row.cellId!==profile.cellId||row.lane%12!==m.laneSlot||Math.floor(index/144)!==domain||Math.floor(index%144/12)!==phase||!await validHierarchyCellR1031({ok:true,result,receipt:row.receipt},{missionId:m.id,taskId:m.id+':'+index,index,lane:row.lane,cellId:profile.cellId,executor:'DETERMINISTIC'}))throw Error('COUPLED_PARENT_RECEIPT_INVALID');
    const p=replaySourceSphereLaneR1041(result.sourceSpherePhase,row.lane);if(p.after!==entry.projectedAfter||p.source.manifestSha256!==m.sourceManifestSha256||(p.source.generation??0)!==(m.continuationDepth??0))throw Error('COUPLED_PARENT_PROJECTION_MISMATCH');
    input[row.lane]=p.after;
   }
  }
 }
 if(input.some(v=>typeof v!=='number'||!Number.isFinite(v)||v<0||v>1))throw Error('COUPLED_FIELD_INPUT_INVALID');
 const result=correlateFieldR999(input,{weight:.0625,steps:1});
 if(result.values.some(v=>!Number.isFinite(v)||v<0||v>1))throw Error('COUPLED_FIELD_RANGE_INVALID');
 const field={schema:'OMEGA_ATLAS_COUPLED_FIELD_R1043',parentSweepId:group.id,parentCoverageSha256:status.coverageSha256,sourceManifestSha256:group.sourceManifestSha256,input,values:result.values,weight:result.weight,steps:result.steps,initial:result.initial,total:result.total,residual:result.residual,edges:result.edges,canonicalMutation:false};
 const sha256=await resultDigestR1012(JSON.stringify(field)),id='atlas_'+crypto.randomUUID(),createdAt=Date.now(),continuationDepth=(group.continuationDepth??0)+1;
 const missions=parents.map(prior=>{const m=prepareContinuationHierarchyR1042(prior);if(m.continuationDepth!==continuationDepth)throw Error('COUPLED_GENERATION_MISMATCH');m.sweepId=id;m.coupledFieldSha256=sha256;m.coupledParentSweepId=group.id;return m});
 const next={id,createdAt,sphereInput:'PROJECTED_SCAR',sourceManifestSha256:group.sourceManifestSha256,missionIds:missions.map(m=>m.id),continuationOf:group.id,continuationDepth,coupledField:{sha256,parentCoverageSha256:status.coverageSha256,weight:result.weight,steps:result.steps,initial:result.initial,total:result.total,residual:result.residual,edges:result.edges,authority:'CONSERVATIVE_PROJECTION_EXCHANGE_NOT_CANON'}};
 await owner.lifecycle.admitSweep(owner,next,missions,{['coupled-field:'+id]:field,['atlas-continuation:'+group.id]:id});
 return summarizeAtlasSweepR1034(next,missions);
}
export async function loadCoupledFieldR1043(storage,m){
 const field=await storage.get('coupled-field:'+m.sweepId);
 if(!field||field.schema!=='OMEGA_ATLAS_COUPLED_FIELD_R1043'||field.parentSweepId!==m.coupledParentSweepId||field.sourceManifestSha256!==m.sourceManifestSha256||field.canonicalMutation!==false||await resultDigestR1012(JSON.stringify(field))!==m.coupledFieldSha256)throw Error('COUPLED_FIELD_RECEIPT_INVALID');
 await replayCoupledFieldR1050(field,m.coupledFieldSha256);
 return {...field,sha256:m.coupledFieldSha256};
}

export async function readCoupledTransferR1050(owner,id){
 const group=await owner.storage.get('sweep:'+id);
 if(!group?.coupledField||group.id!==id)throw Error('COUPLED_FIELD_NOT_RETAINED');
 const parent=await owner.storage.get('sweep:'+group.continuationOf);
 if(!parent||parent.id!==group.continuationOf||parent.sourceManifestSha256!==group.sourceManifestSha256||(parent.continuationDepth??0)+1!==group.continuationDepth)throw Error('COUPLED_PARENT_SWEEP_MISMATCH');
 const status=await summarizeAtlasSweepR1034(parent,await Promise.all(parent.missionIds.map(x=>owner.get(x))));
 if(!status.coverageVerified||status.coverageSha256!==group.coupledField.parentCoverageSha256)throw Error('COUPLED_PARENT_COVERAGE_MISMATCH');
 const field=await owner.storage.get('coupled-field:'+id);
 return packCoupledTransferR1050(group,field);
}

export async function readAtlasOutputR1051(owner,id){
 const group=await owner.storage.get('sweep:'+id);
 if(!group?.coupledField||group.id!==id)throw Error('COUPLED_FIELD_NOT_RETAINED');
 const missions=await Promise.all(group.missionIds.map(x=>owner.get(x))),status=await summarizeAtlasSweepR1034(group,missions);
 if(!status.coverageVerified||status.status!=='COMPLETE')throw Error('ATLAS_OUTPUT_COMPLETE_RETURN_REQUIRED');
 const input=await readCoupledTransferR1050(owner,id),receiptShas=Array(20736).fill(null),values=Array(20736).fill(null);
 for(const m of missions){
  if(m.continuationDepth!==group.continuationDepth||m.coupledFieldSha256!==input.fieldSha256||m.coupledParentSweepId!==group.continuationOf)throw Error('ATLAS_OUTPUT_LINEAGE_MISMATCH');
  for(const row of m.laneReturnArchive){if(!row.ok||!hex(row.receiptSha)||receiptShas[row.lane]!==null||typeof row.projectedAfter!=='number'||!Number.isFinite(row.projectedAfter)||row.projectedAfter<0||row.projectedAfter>1)throw Error('ATLAS_OUTPUT_ARCHIVE_MISMATCH');receiptShas[row.lane]=row.receiptSha;values[row.lane]=row.projectedAfter}
 }
 return packAtlasOutputR1051(input,status.coverageSha256,receiptShas,values);
}
