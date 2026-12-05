import assert from 'node:assert/strict';
import {executeAppliedFocus,replayAppliedFocus,APPLIED_FOCUS,resolveDirectedFocus,replayDirectedFocus,discoverDirectedPaths,resolveAffineNeed,replayAffineNeed} from '../src/appliedFocusRuntime';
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

const signed=[[37,73],[37,-73],[-37,73],[-37,-73],[73,37],[73,-37],[-73,37],[-73,-37]];
for(let mapping=0;mapping<8;mapping++){
 const [a,b]=signed[mapping],mod=(x:number)=>((x%20736)+20736)%20736;
 const expected=new Map<number,number>();let frontier=[20735];
 for(let depth=0;depth<=4;depth++){for(const x of frontier)expected.set(x,(expected.get(x)||0)+1);frontier=frontier.flatMap(x=>[a,-a,b,-b].map(d=>mod(x+d)))}
 for(const target of [20735,0,mod(20735+a),mod(20735+b),1234]){
  const found=await discoverDirectedPaths(20735,target,mapping,4,16);
  assert.equal(found.total,expected.get(target)||0);
  assert.equal(found.complete,found.total===found.candidates.length);
  assert(found.candidates.every(p=>p.reduce((x,v)=>mod(x+Math.sign(v)*(Math.abs(v)===1?a:b)),20735)===target));
 }
}
const unit=await discoverDirectedPaths(20735,0,0,3);
assert.equal(unit.total,3);
assert.equal(unit.complete,true);
const capped=await discoverDirectedPaths(0,0,0,12,1);
assert(capped.total>1&&!capped.complete);
console.log('Exact bounded path census compared to exhaustive ordered enumeration');

const {affinePathExtrema}=await import('../src/system/affinePathExtremaR1101.mjs');
const fieldValues=Float64Array.from({length:20736},(_,i)=>Math.sin(i*.13)+i%12/7);
for(let mapping=0;mapping<8;mapping++){
 const [a,b]=signed[mapping],mod=(x:number)=>((x%20736)+20736)%20736;
 for(const rho of [.972,1,.25]){
  let frontier=[{a:20735,h:-2.5}],all=frontier.slice();
  for(let depth=1;depth<=6;depth++){frontier=frontier.flatMap(f=>[a,-a,b,-b].map(d=>{const x=mod(f.a+d);return {a:x,h:rho*f.h+fieldValues[x]}}));all.push(...frontier)}
  for(const target of [20735,0,36,72,1234]){
   const actual=all.filter(x=>x.a===target),found=affinePathExtrema(fieldValues,{origin:20735,target,mapping,depth:6,rho,initial:-2.5});
   assert.equal(found.total,actual.length);
   if(actual.length){assert.equal(found.min.memory,Math.min(...actual.map(x=>x.h)));assert.equal(found.max.memory,Math.max(...actual.map(x=>x.h)))}
  }
 }
}
const allNeed=await resolveAffineNeed({origin:0,focus:'explore',mapping:0,rho:.972,initial:0,depth:12,target:{address:0}});
assert.equal(allNeed.status,'VERIFIED_WITNESS_MEETS_NEED');
assert.equal(allNeed.extrema.total,(await discoverDirectedPaths(0,0,0,12)).total);
assert.equal(allNeed.witness.candidates[0].memory,allNeed.extrema.max.memory);
assert.equal(allNeed.qualifyingHistoryCount,null);
assert.deepEqual(await replayAffineNeed(allNeed),allNeed);
const rejected=await resolveAffineNeed({...allNeed.request,target:{address:0,minimumMemory:allNeed.extrema.max.memory+1}});
assert.equal(rejected.status,'NO_MODEL_PATH_MEETS_NEED_IN_SCOPE');
await assert.rejects(()=>replayAffineNeed({...allNeed,status:'fake'}),/MISMATCH/);
console.log('Affine target resolution: all bounded paths, exact extrema, replayed release witness');

const {prepareAffineNeedRecipe,recoverAffineNeedLedger,AFFINE_NEED_EVENT_R1101}=await import('../src/appliedFocusRuntime');
const {appendLedgerR1085,SAI_LEDGER_KEY_R1085}=await import('../src/saiLedgerContinuityR1085.mjs');
const saved=new Map<string,string>(),storage={getItem:(key:string)=>saved.get(key)??null,setItem:(key:string,v:string)=>saved.set(key,v)};
const recipe=await prepareAffineNeedRecipe(allNeed);
appendLedgerR1085(storage,AFFINE_NEED_EVENT_R1101,recipe);
const raw=saved.get(SAI_LEDGER_KEY_R1085)!;
assert.deepEqual((await recoverAffineNeedLedger(raw,0,'explore')).result,allNeed);
assert.equal(saved.get(SAI_LEDGER_KEY_R1085),raw);
await assert.rejects(()=>recoverAffineNeedLedger(raw,1,'explore'),/NO_MATCH/);
appendLedgerR1085(storage,AFFINE_NEED_EVENT_R1101,{...recipe,resultSha256:'0'.repeat(64)});
await assert.rejects(()=>recoverAffineNeedLedger(saved.get(SAI_LEDGER_KEY_R1085)!,0,'explore'),/SOURCE_MISMATCH/);
