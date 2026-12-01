import assert from 'node:assert/strict';
import {addressCount} from '../src/system/structuralDynamicRelativity.mjs';
import {orbitAt,orbitIndex,orbitCapacity,laneOrbit,replayLaneOrbit,orbitShard,memoryStep} from '../src/system/phaseOrbitR1080.mjs';
for(let d=1;d<=64;d++){const n=addressCount(d);for(const k of [0n,1n,n-1n])for(const c of [0,1])for(const t of [0n,1n,n-1n,n,55n*n-1n]){const p=orbitAt({depth:d,orbit:k,phaseClass:c,tick:t});assert.deepEqual(orbitIndex(p),p)}}
const all=new Set();for(let k=0;k<12;k++)for(let c=0;c<2;c++)for(let t=0;t<660;t++){const p=orbitAt({depth:1,orbit:k,phaseClass:c,tick:t});const key=[p.outer,p.inner,p.relativePhase].join(':');assert(!all.has(key));all.add(key);assert.deepEqual(orbitIndex(p),p)}assert.equal(all.size,15840);
assert.deepEqual(orbitCapacity(),{orbits:'41472',period:'1140480',total:'47297986560'});
for(let lane=0;lane<20736;lane++){const p=laneOrbit(lane);assert.equal(p.outer,String(lane));assert.deepEqual(replayLaneOrbit(p,lane),p)}
assert.throws(()=>replayLaneOrbit({...laneOrbit(37),relativePhase:110},37),/REPLAY/);
assert.equal(orbitShard({start:1140479,count:1}).endExclusive,'1140480');assert.throws(()=>orbitShard({start:1140479,count:2}));
assert.equal(memoryStep(memoryStep(0,{deposit:37000}),{deposit:73000}),108964);assert.equal(memoryStep(memoryStep(0,{deposit:73000}),{deposit:37000}),107956);
console.log('R1080 exact orbit inverse, exhaustive lane binding, bounds and path-dependent memory PASS');

const {executeOrbitChunk,verifyOrbitChunk}=await import('../src/system/orbitExecutionR1080.mjs');
const {HierarchyLifecycleR1031}=await import('../src/swarm/hierarchyLifecycleR1031.js');
const store=new Map(),storage={get:async k=>structuredClone(store.get(k)),put:async(k,v)=>{store.set(k,structuredClone(v))}};
const lifecycle=new HierarchyLifecycleR1031(storage);
const spec={orbit:37,phaseClass:1,start:0,count:12};
const first=await lifecycle.executeOrbitChunk('fixture',spec);
const recovered=new HierarchyLifecycleR1031(storage);
const second=await recovered.executeOrbitChunk('fixture',{...spec,start:12});
assert.equal(second.predecessor,first.sha256);assert.equal(second.startActivation,first.finalActivation);
assert.deepEqual(await verifyOrbitChunk(second,first),second);
const whole=await executeOrbitChunk({...spec,count:24});
assert.equal(whole.finalActivation,second.finalActivation);
assert.deepEqual([...first.events,...second.events].map(e=>e.point),whole.events.map(e=>e.point));
await assert.rejects(recovered.executeOrbitChunk('fixture',{...spec,start:12}),/PREDECESSOR/);
const bad=structuredClone(second);bad.events[0].activation=1;await assert.rejects(verifyOrbitChunk(bad,first),/REPLAY/);
await assert.rejects(executeOrbitChunk({...spec,count:257}),/BUDGET/);
console.log('R1080 durable serialized chunk, restart continuation, memory and replay negative controls PASS');

const {OmegaSwarmAutonomicCoordinator}=await import('../src/swarm/swarmAutonomicR125.js');
const orbitStore=new Map(),orbitStorage={get:async k=>structuredClone(orbitStore.get(k)),put:async(k,v)=>{if(typeof k==='string')orbitStore.set(k,structuredClone(v));else for(const [a,b] of Object.entries(k))orbitStore.set(a,structuredClone(b))}};
let coordinator=new OmegaSwarmAutonomicCoordinator({storage:orbitStorage},{});
const call=(path,body)=>coordinator.fetch(new Request('https://internal'+path,body===undefined?{}:{method:'POST',body:JSON.stringify(body)}));
const input={id:'r1081',ranges:[{orbit:37,phaseClass:0,start:0,count:257},{orbit:37,phaseClass:1,start:0,count:2}]};
assert.equal((await call('/orbit-missions',input)).status,202);
assert.equal((await call('/orbit-missions',{...input,ranges:[input.ranges[0],input.ranges[0]]})).status,400);
let tick=await (await call('/orbit-missions/r1081/tick',{expectedHead:null})).json();assert.equal(tick.ok,true);assert.equal(tick.receipt.shard.count,'256');
coordinator=new OmegaSwarmAutonomicCoordinator({storage:orbitStorage},{});
assert.equal((await call('/orbit-missions/r1081/tick',{expectedHead:null})).status,400);
tick=await (await call('/orbit-missions/r1081/tick',{expectedHead:tick.receipt.sha256})).json();assert.equal(tick.receipt.shard.start,'256');
tick=await (await call('/orbit-missions/r1081/tick',{expectedHead:null})).json();assert.equal(tick.mission.status,'COMPLETE');
const status=await (await call('/orbit-missions/r1081')).json();assert.deepEqual(status.coverage,{total:259,completed:259,pending:0,failed:0,overlap:0});
const key='orbit-mission-r1081:r1081:receipt:0:0';const corrupted=orbitStore.get(key);corrupted.finalActivation=1;orbitStore.set(key,corrupted);
assert.equal((await call('/orbit-missions/r1081')).status,400);
console.log('R1081 coordinator admission, stale checkpoint refusal, restart, separate receipt storage and coverage PASS');
