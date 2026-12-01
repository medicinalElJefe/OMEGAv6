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
const evidencePath='/orbit-missions/r1081/evidence?range=0&chunk=1';
const evidenceResponse=await call(evidencePath);assert.equal(evidenceResponse.status,200);
const {evidence}=await evidenceResponse.json();assert.equal(evidence.receipt.shard.start,'256');assert.equal(evidence.receipt.predecessor,evidence.previous.sha256);
const framePath='/orbit-missions/r1081/frame?range=0&chunk=0&view=';
const pixelPath='/orbit-missions/r1081/pixel?range=0&chunk=0&view=';
for(const view of ['SPHERE','DODECAHEDRON','TESSELLATION','SPIRAL','VECTOR']){
 const response=await call(framePath+view);assert.equal(response.status,200);
 const {render}=await response.json();const {frame}=render;assert.equal(frame.points.length,256);assert.equal(frame.view,view);
 assert.equal(frame.receiptSha256,orbitStore.get('orbit-mission-r1081:r1081:receipt:0:0').sha256);
 assert.equal((render.svg.match(/data-event=/g)||[]).length,256);assert.match(render.renderSha256,/^[a-f0-9]{64}$/);
 for(const p of frame.points){assert.ok(Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<600&&p.y>=0&&p.y<600);assert.ok(render.svg.includes(p.eventSha256))}
 const p=frame.points[37],hitResponse=await call(pixelPath+view+'&x='+p.x+'&y='+p.y);assert.equal(hitResponse.status,200);
 const {pixel}=await hitResponse.json();assert.equal(pixel.frameSha256,frame.frameSha256);
 const expected=frame.points.filter(q=>(q.x-p.x)**2+(q.y-p.y)**2<=16).map(q=>q.eventSha256);
 assert.deepEqual(pixel.hits.map(q=>q.eventSha256),expected);
 const hit=pixel.hits.find(q=>q.eventSha256===p.eventSha256);assert.equal(hit.inverse.tick,p.tick);assert.equal(hit.inverse.orbit,p.orbit);assert.equal(hit.inverse.outer,p.outer);assert.equal(hit.inverse.inner,p.inner);
}
assert.equal((await call(framePath+'UNKNOWN')).status,400);
assert.equal((await call('/orbit-missions/r1081/evidence?range=0&chunk=2')).status,400);
assert.equal((await call(pixelPath+'SPHERE&x=600&y=0')).status,400);
assert.equal((await call('/orbit-missions/r1081/frame?range=0')).status,400);
console.log('R1082 retained execution evidence, all five intrinsic projections, exact mark inspection and missing-source refusal PASS');
const key='orbit-mission-r1081:r1081:receipt:0:0';const corrupted=orbitStore.get(key);corrupted.finalActivation=1;orbitStore.set(key,corrupted);
assert.equal((await call('/orbit-missions/r1081')).status,400);
console.log('R1081 coordinator admission, stale checkpoint refusal, restart, separate receipt storage and coverage PASS');

assert.equal((await call(evidencePath)).status,400);
assert.equal((await call(framePath+'SPHERE')).status,400);

const {hashText,hashBytes}=await import('../src/system/portableSha256.mjs');
const {createHash}=await import('node:crypto');
const {sha256R654}=await import('../src/continuity/provenFrameR654.js');
for(const value of ['', 'abc','Ω atomic 複合 🧪',...Array.from({length:130},(_,n)=>'a'.repeat(n))]){
 assert.equal(hashText(value),createHash('sha256').update(value).digest('hex'));
 assert.equal(hashBytes(new TextEncoder().encode(value)),hashText(value));
 assert.equal(sha256R654(value),createHash('sha256').update(JSON.stringify(value)).digest('hex'));
}
assert.equal(sha256R654({b:2,a:1}),createHash('sha256').update('{"a":1,"b":2}').digest('hex'));
const {atomicContextR1082,atomicContextInverseR1082,atomicContextMoveR1082,atomicContextAxisR1082,atomicAdditiveInvestigationR1082}=await import('../src/system/phaseOrbitR1080.mjs');
let archived=0;const classes=new Uint32Array(36);
for(let i=0;i<746496;i++){
 const a=atomicContextInverseR1082(i);
 assert.equal(atomicContextR1082(a.element,a.context).address,i);
 classes[a.orbitClass]++;
 if(a.recordAvailability==='ARCHIVED_MODEL_ADDRESS')archived++;
}
assert.equal(archived,20736);assert(classes.every(n=>n===20736));
for(const k of [37,-37,73,-73]){
 let p=atomicContextR1082(6,0);const seen=new Set();
 for(let i=0;i<20736;i++){seen.add(p.context);p=atomicContextMoveR1082(p.element,p.context,k);assert.equal(p.element,6)}
 assert.equal(seen.size,20736);assert.equal(p.context,0)
}
for(let axis=0;axis<4;axis++){
 const names=['domain','shell','phase','lens'];
 for(const r of [0,11,143,1727,20735]){
 const a=atomicContextR1082(1,r),b=atomicContextAxisR1082(1,r,axis,1);
 for(let i=0;i<4;i++)assert.equal(b[names[i]],i===axis?a[names[i]]%12+1:a[names[i]]);
 assert.deepEqual(atomicContextAxisR1082(1,b.context,axis,-1),a);
 }}
const plan=atomicAdditiveInvestigationR1082();assert.equal(plan.length,13);assert(plan.every(p=>p.proposed.recordAvailability==='UNCOMPUTED'&&p.reference.recordAvailability==='ARCHIVED_MODEL_ADDRESS'));
for(const args of [[0,0],[37,0],[1,-1],[1,20736]])assert.throws(()=>atomicContextR1082(...args));
assert.throws(()=>atomicContextInverseR1082(746496));
console.log('Portable digest parity and independent atomic context address/axis/availability tests PASS');

const atomicStoreSize=orbitStore.size;
const atomicRead=async query=>{const r=await call('/atomic-contexts?'+query);assert.equal(r.status,200);return (await r.json()).point};
assert.deepEqual(await atomicRead('element=1&context=0'),atomicContextR1082(1,0));
assert.deepEqual(await atomicRead('address=746495'),atomicContextInverseR1082(746495));
assert.deepEqual(await atomicRead('element=6&context=0&step=-37'),atomicContextMoveR1082(6,0,-37));
assert.deepEqual(await atomicRead('element=1&context=11&axis=3&step=1'),atomicContextAxisR1082(1,11,3,1));
const investigation=await call('/atomic-contexts/investigation');assert.equal(investigation.status,200);
assert.deepEqual((await investigation.json()).plan,atomicAdditiveInvestigationR1082());
for(const q of ['element=1','element=1&context=0&context=1','address=0&element=1','element=1&context=0&axis=4&step=1','element=0&context=0','address=746496','element=1&context=0&axis=1','address=0&other=1','address=01'])assert.equal((await call('/atomic-contexts?'+q)).status,400);
assert.equal(orbitStore.size,atomicStoreSize);
console.log('R1082 read-only internal atomic context, axis traversal, bounded investigation and refusal PASS');

assert.equal((await call('/conception-resolution')).status,405);
assert.equal(orbitStore.size,atomicStoreSize);

assert.equal((await call('/conception-resolution/unknown',{})).status,404);
for(const path of ['/conception-resolution','/conception-resolution/sample','/conception-resolution/next','/conception-resolution/replay'])assert.equal((await call(path,{})).status,400);
assert.equal(orbitStore.size,atomicStoreSize);
