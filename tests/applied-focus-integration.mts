import assert from 'node:assert/strict';
import {executeAppliedFocus,replayAppliedFocus,APPLIED_FOCUS,resolveDirectedFocus,replayDirectedFocus} from '../src/appliedFocusRuntime';
for(const focus of Object.keys(APPLIED_FOCUS) as (keyof typeof APPLIED_FOCUS)[]){
 const r=await executeAppliedFocus({origin:20735,focus,actions:[1,2,-1,-2],mapping:0,rho:.972,initial:0});
 assert.equal(r.frames[0].address,20735);
 assert.equal(r.frames.at(-1).address,20735);
 assert.equal(r.tile.cells.length,APPLIED_FOCUS[focus].tile**2);
 assert.equal(r.receipt.transport.passed,true);
 assert.equal(r.canonicalMutation,false);
 assert.deepEqual(await replayAppliedFocus(r),r);
 await assert.rejects(()=>replayAppliedFocus({...r,sha256:'0'.repeat(64)}));
}
await assert.rejects(()=>executeAppliedFocus({origin:20736,focus:'explore',actions:[],mapping:0,rho:.972,initial:0}));
console.log('Applied focus source integration passed');

const request={origin:0,focus:'explore' as const,mapping:0,rho:.972,initial:0,candidates:[[1,2,-1,-2],[2,1,-2,-1],[1,1,-2]],target:{address:0}};
const result=await resolveDirectedFocus(request);
assert.equal(result.resolution.status,'MULTIPLE_QUALIFYING_HISTORIES');
assert.deepEqual(result.resolution.qualifying,[0,1]);
assert.equal(result.candidates[2].endpoint,1);
assert(result.modeContexts.every(m=>m.readings.length===241&&m.formulaContracts.length===20));
assert.equal(result.modeContexts.length,new Set(result.candidates.flatMap(c=>c.addresses)).size);
assert.deepEqual(await replayDirectedFocus(result),result);
const none=await resolveDirectedFocus({...request,target:{address:2}});
assert.equal(none.resolution.status,'NO_QUALIFYING_CANDIDATE');
const unique=await resolveDirectedFocus({...request,target:{address:1}});
assert.deepEqual(unique.resolution.qualifying,[2]);
const values=result.candidates.slice(0,2).map(c=>c.memory);
if(values[0]!==values[1]){
 const selected=await resolveDirectedFocus({...request,target:{address:0,minimumMemory:Math.max(...values)}});
 assert.equal(selected.resolution.status,'UNIQUE_QUALIFYING_CANDIDATE');
}
await assert.rejects(()=>replayDirectedFocus({...result,resolution:{...result.resolution,qualifying:[2]}}),/MISMATCH/);
await assert.rejects(()=>resolveDirectedFocus({...request,candidates:[[1],[1]]}),/INPUT/);
console.log('Directed source resolution, all-mode contexts, bounded candidates and replay passed');
