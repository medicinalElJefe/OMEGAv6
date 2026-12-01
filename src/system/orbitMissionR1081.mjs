// R1081: bounded mission admission and exactly-once local receipt accounting.
import {orbitShard} from './phaseOrbitR1080.mjs';
import {executeOrbitChunk,verifyOrbitChunk} from './orbitExecutionR1080.mjs';
const sha=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x))))).map(x=>x.toString(16).padStart(2,'0')).join('');
const keyOk=k=>typeof k==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(k);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function planOrbitMission(input){
 if(!input||!keyOk(input.id)||!Array.isArray(input.ranges)||!input.ranges.length||input.ranges.length>12)throw Error('ORBIT_MISSION_INPUT');
 const retention=input.retention??972000;if(!Number.isSafeInteger(retention)||retention<0||retention>1000000)throw Error('ORBIT_RETENTION');
 let total=0;const ranges=input.ranges.map((r,i)=>{
  if(r.depth!==undefined&&r.depth!==4)throw Error('CANONICAL_DEPTH_REQUIRED');
  const s=orbitShard({...r,depth:4});if(BigInt(s.count)>4096n)throw Error('RANGE_BUDGET');
  total+=Number(s.count);return {...s,id:String(i),worker:'LOCAL_COORDINATOR'};
 });
 if(total>16384)throw Error('MISSION_BUDGET');
 for(let i=0;i<ranges.length;i++)for(let j=0;j<i;j++){const a=ranges[i],b=ranges[j];if(a.orbit===b.orbit&&a.phaseClass===b.phaseClass&&BigInt(a.start)<BigInt(b.endExclusive)&&BigInt(b.start)<BigInt(a.endExclusive))throw Error('ORBIT_OVERLAP')}
 // One developmental history per orbit/phase within a mission; contiguous work
 // is represented by a single range, not independently initialized fragments.
 if(new Set(ranges.map(r=>r.orbit+':'+r.phaseClass)).size!==ranges.length)throw Error('DUPLICATE_ORBIT_HISTORY');
 return {schema:'OMEGA_ORBIT_MISSION_PLAN_R1081',id:input.id,retention,ranges,total,canonicalMutation:false,authority:'LOCAL_FORMAL_EXECUTION_ONLY'};
}
const recordKey=id=>'orbit-mission-r1081:'+id;
const receiptKey=(id,r,i)=>recordKey(id)+':receipt:'+r+':'+i;
export async function admitOrbitMission(storage,input){
 const plan=planOrbitMission(input),key=recordKey(plan.id),prior=await storage.get(key);
 if(prior){if(!equal(prior.plan,plan))throw Error('MISSION_ID_CONFLICT');return prior}
 const ids=await storage.get('orbit-mission-r1081:ids')??[];if(ids.length>=16)throw Error('ORBIT_MISSION_CAPACITY');
 const m={schema:'OMEGA_ORBIT_MISSION_R1081',plan,planSha256:await sha(plan),ranges:plan.ranges.map(r=>({id:r.id,next:r.start,chunks:0,head:null,status:'PENDING'})),status:'PENDING',canonicalMutation:false};
 await storage.put({[key]:m,'orbit-mission-r1081:ids':[...ids,plan.id]});return m;
}
export async function inspectOrbitMission(storage,id){
 if(!keyOk(id))throw Error('MISSION_ID_INVALID');const m=await storage.get(recordKey(id));if(!m)throw Error('ORBIT_MISSION_NOT_FOUND');
 if(m.schema!=='OMEGA_ORBIT_MISSION_R1081'||m.canonicalMutation!==false||m.plan.id!==id||await sha(m.plan)!==m.planSha256||!equal(planOrbitMission(m.plan),m.plan)||!Array.isArray(m.ranges)||m.ranges.length!==m.plan.ranges.length)throw Error('MISSION_DRIFT');
 let completed=0;const predecessors=[];
 for(let i=0;i<m.ranges.length;i++){
  const r=m.ranges[i],p=m.plan.ranges[i];if(r.id!==p.id||!Number.isInteger(r.chunks)||r.chunks<0||r.chunks>16)throw Error('CHECKPOINT_DRIFT');
  let previous=null,next=p.start;
  for(let j=0;j<r.chunks;j++){const receipt=await storage.get(receiptKey(id,r.id,j));if(!receipt||receipt.shard.start!==next||receipt.shard.orbit!==p.orbit||receipt.shard.phaseClass!==p.phaseClass||receipt.shard.depth!==4||receipt.retention!==m.plan.retention||(!previous&&receipt.startActivation!==0)||BigInt(receipt.shard.endExclusive)>BigInt(p.endExclusive))throw Error('RECEIPT_SCOPE_DRIFT');previous=await verifyOrbitChunk(receipt,previous);next=receipt.shard.endExclusive}
  const status=next===p.endExclusive?'COMPLETE':r.chunks?'RUNNING':'PENDING';
  if(r.next!==next||r.head!==(previous?.sha256??null)||r.status!==status)throw Error('CHECKPOINT_DRIFT');
  completed+=Number(BigInt(next)-BigInt(p.start));predecessors.push(previous);
 }
 const status=completed===m.plan.total?'COMPLETE':completed?'RUNNING':'PENDING';if(m.status!==status)throw Error('MISSION_STATUS_DRIFT');
 return {mission:m,coverage:{total:m.plan.total,completed,pending:m.plan.total-completed,failed:0,overlap:0},predecessors};
}
// Caller already holds the R1031 mutation queue. Atomic storage.put commits
// receipt and progress together; failed computation leaves the checkpoint intact.
export async function tickOrbitMission(storage,id,expectedHead){
 const verified=await inspectOrbitMission(storage,id),m=verified.mission,i=m.ranges.findIndex(r=>r.status!=='COMPLETE');
 if(i<0)return verified;
 const r=m.ranges[i],p=m.plan.ranges[i];
 if(expectedHead!==r.head)throw Error('STALE_ORBIT_CHECKPOINT');
 const count=Number(BigInt(p.endExclusive)-BigInt(r.next));const receipt=await executeOrbitChunk({...p,start:r.next,count:Math.min(256,count)},{retention:m.plan.retention,previous:verified.predecessors[i]});
 const next={...r,next:receipt.shard.endExclusive,chunks:r.chunks+1,head:receipt.sha256,status:receipt.shard.endExclusive===p.endExclusive?'COMPLETE':'RUNNING'};
 const ranges=m.ranges.map((v,j)=>j===i?next:v),updated={...m,ranges,status:ranges.every(v=>v.status==='COMPLETE')?'COMPLETE':'RUNNING'};
 await storage.put({[recordKey(id)]:updated,[receiptKey(id,r.id,r.chunks)]:receipt});return {mission:updated,receipt};
}

// Inspect retained execution only; never synthesize absent returns.
export async function readOrbitEvidenceR1082(storage,id,rangeId,chunkIndex){
 const {mission}=await inspectOrbitMission(storage,id);
 const r=mission.ranges.find(x=>x.id===rangeId);
 if(!r||!Number.isSafeInteger(chunkIndex)||chunkIndex<0||chunkIndex>=r.chunks)throw Error('ORBIT_RECEIPT_NOT_FOUND');
 const receipt=await storage.get(receiptKey(id,rangeId,chunkIndex));
 const previous=chunkIndex===0?null:await storage.get(receiptKey(id,rangeId,chunkIndex-1));
 await verifyOrbitChunk(receipt,previous);
 return {schema:'OMEGA_ORBIT_EVIDENCE_R1082',missionId:id,planSha256:mission.planSha256,rangeId,chunkIndex,receipt,previous,canonicalMutation:false};
}
