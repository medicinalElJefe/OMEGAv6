import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fitRatings,limit} from '../src/gatewayContinuity.mjs';

// Proxy targets from archived projections, never personal feedback or authority.
function load(name,digest){
 const bytes=readFileSync('dist/omega-sai-source/'+name+'.json');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),digest);
 return JSON.parse(bytes);
}
const manifest=load('manifest','6ce4849458a8fb5279fa325c43f0bd5240a8fe56e1922be574ec1885f8469a5e');
const field=manifest.regions.flatMap(({sha256},i)=>load('region-'+String(i).padStart(3,'0'),sha256).rows);
assert.equal(field.length,20736);
field.forEach((r,i)=>assert.equal(r.address,i));
const shuffled=field.map(r=>r.address);
let seed=20736;
for(let i=shuffled.length-1;i>0;i--){
 seed=(Math.imul(1664525,seed)+1013904223)>>>0;
 const j=Math.floor(seed/4294967296*(i+1));
 [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
}
for(const [label,target] of Object.entries({
 continuity:m=>m.continuity>=.5,
 burden:m=>m.burden>=.5,
 contradiction:m=>m.contradiction>=.24,
 plasticity:m=>m.plasticity>=.5,
 stability:m=>m.stability>=.34
})){
 assert.equal(new Set(field.map(r=>target(r.metrics))).size,2,"Constant proxy target: "+label);
 for(const step of [1,181,188,'shuffle']){
  // A +188 walk visits only 5,184 distinct cells. Restart at each remaining residue.
  const order=field.map((_,i)=>step==='shuffle'?shuffled[i]:(i*step+(step===188?Math.floor(i/5184):0))%20736);
  assert.equal(new Set(order).size,20736);
  const totals=[0,0,0];let wins=0,ties=0;
  for(let start=0;start<field.length;start+=limit){
   const ratings=Array.from({length:limit},(_,j)=>{
    const address=order[start+j];
    const m=field[address].metrics;
    assert.ok(['continuity','plasticity','stability','burden','contradiction'].every(k=>Number.isFinite(m[k])));
    return [address,target(m)];
   });
   const s=fitRatings(ratings)(0);
   const mses=[s.referenceMse,s.previousMse,s.onlineMse];
   mses.forEach((x,i)=>{assert.ok(x>=0&&x<=1);totals[i]+=x/27});
   wins+=Number(s.onlineMse<s.previousMse);ties+=Number(s.onlineMse===s.previousMse);
  }
  console.log(label,step,totals.map(v=>v.toFixed(6)),wins,ties,27-wins-ties);
 }
}
