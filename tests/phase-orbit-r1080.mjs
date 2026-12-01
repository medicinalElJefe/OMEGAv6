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
