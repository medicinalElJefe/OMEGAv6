import assert from 'node:assert/strict';
import {executeAppliedFocus,replayAppliedFocus,APPLIED_FOCUS} from '../src/appliedFocusRuntime';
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
