// Bounded deterministic shard execution. Checkpoints bind every transition to its predecessor.
import {orbitAt,orbitShard,memoryStep} from './phaseOrbitR1080.mjs';
const sha=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value))))).map(x=>x.toString(16).padStart(2,'0')).join('');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export async function executeOrbitChunk(spec,{retention=972000,initialActivation=0,previous=null}={}){
 const shard=orbitShard(spec),count=BigInt(shard.count);
 if(count>256n)throw Error('ORBIT_CHUNK_BUDGET');
 memoryStep(initialActivation,{retention,deposit:0});
 let activation=initialActivation,head='0'.repeat(64);
 if(previous!==null){
  if(previous.schema!=='OMEGA_ORBIT_CHUNK_R1080'||previous.shard.depth!==shard.depth||previous.shard.orbit!==shard.orbit||previous.shard.phaseClass!==shard.phaseClass||previous.shard.endExclusive!==shard.start||previous.retention!==retention)throw Error('ORBIT_PREDECESSOR_MISMATCH');
  const {sha256,...body}=previous;if(await sha(body)!==sha256)throw Error('ORBIT_PREDECESSOR_DIGEST');
  activation=previous.finalActivation;head=previous.sha256;
 }
 const startActivation=activation,events=[];
 for(let i=0n;i<count;i++){
  const point=orbitAt({depth:shard.depth,orbit:shard.orbit,phaseClass:shard.phaseClass,tick:BigInt(shard.start)+i});
  // Explicit synthetic workload: phase-index deposit, not a trained model.
  const deposit=point.relativePhase*1000;
  activation=memoryStep(activation,{retention,deposit});
  const body={point,deposit,activation,prior:head};head=await sha(body);events.push({...body,sha256:head});
 }
 const body={schema:'OMEGA_ORBIT_CHUNK_R1080',shard,retention,startActivation,predecessor:previous?.sha256??null,events,finalActivation:activation,head,authority:'DETERMINISTIC_FORMAL_WORKLOAD_ONLY',canonicalMutation:false};
 return {...body,sha256:await sha(body)};
}
export async function verifyOrbitChunk(receipt,previous=null){
 if(receipt?.schema!=='OMEGA_ORBIT_CHUNK_R1080')throw Error('ORBIT_RECEIPT_SCHEMA');
 const expected=await executeOrbitChunk(receipt.shard,{retention:receipt.retention,initialActivation:receipt.startActivation,previous});
 if(!same(receipt,expected))throw Error('ORBIT_CHUNK_REPLAY_MISMATCH');return expected;
}
// Storage must be exclusively owned/serialized by the caller (R1031 lifecycle).
// Only a fully replayed checkpoint chain can be used for continuation.
export async function runDurableOrbitChunk(storage,key,spec,{retention=972000,initialActivation=0}={}){
 if(typeof key!=='string'||! /^[a-zA-Z0-9_-]{1,96}$/.test(key))throw Error('ORBIT_JOB_KEY');
 const storageKey='orbit-job:'+key,record=await storage.get(storageKey),history=record?.history??[];
 if(!Array.isArray(history)||history.length>=64)throw Error('ORBIT_HISTORY_BUDGET');
 let previous=null;
 for(const r of history)previous=await verifyOrbitChunk(r,previous);
 if(record&&(record.schema!=='OMEGA_ORBIT_JOB_R1080'||record.key!==key||record.head!==previous?.sha256))throw Error('ORBIT_JOB_DRIFT');
 const receipt=await executeOrbitChunk(spec,{retention,initialActivation,previous});
 const next={schema:'OMEGA_ORBIT_JOB_R1080',key,history:[...history,receipt],head:receipt.sha256,canonicalMutation:false};
 await storage.put(storageKey,next);return receipt;
}
