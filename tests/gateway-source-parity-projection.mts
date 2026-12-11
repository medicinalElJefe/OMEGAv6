import assert from 'node:assert/strict';
import {createSourceParityQuotientR2026121002 as project,type ParityFactorR2026121002 as Factor} from '../src/sourceParityQuotientR2026121002.ts';
function weight(fs:readonly Factor[],bits:readonly number[]){return fs.reduce((acc,f)=>acc*BigInt(f.weights[f.scope.reduce((i,v)=>2*i+bits[v],0)]),1n);}
let fixtures=0,assignments=0;
for(let n=2;n<=8;n++)for(let seed=0;seed<24;seed++){
 const fs:Factor[]=[];
 for(let i=1;i<n;i++)if((i+seed)%3!==0)fs.push({scope:[i-1,i],weights:(i+seed)%2?[2,0,0,3]:[0,5,7,0]});
 for(let i=0;i<n;i++)fs.push({scope:[i],weights:[1+(seed+i)%5,1+(seed+2*i)%7]});
 fs.push({scope:[n-1,0],weights:[1,2,3,4]});
 const original=JSON.stringify(fs),p=project(n,fs);assert.equal(p.status,'PROJECTED');assert.equal(JSON.stringify(fs),original);
 let a=0n,b=0n;
 for(let j=0;j<2**n;j++){const bits=Array.from({length:n},(_,i)=>(j>>i)&1);a+=weight(fs,bits);assignments++;}
 for(let j=0;j<2**p.roots.length;j++){const vals=new Map<number,0|1>(p.roots.map((v,i)=>[v,((j>>i)&1) as 0|1]));const bits=p.lift(vals);const full=Array.from({length:n},(_,i)=>vals.get(i)??0);const w=weight(p.residual,full);assert.equal(w,weight(fs,bits));b+=w;}
 assert.equal(a,b);fixtures++;
}
const fs:Factor[]=[];
for(let start=0;start<20736;start+=12)for(let j=1;j<12;j++)fs.push({scope:[start,start+j],weights:[1,0,0,1]});
const large=project(20736,fs);assert.equal(large.roots.length,1728);assert.equal(large.mapping.length,20736);assert.equal(large.residual.length,19008);
assert.equal(project(2,[{scope:[0,1],weights:[1,0,0,1]},{scope:[0,1],weights:[0,1,1,0]}]).status,'CONTRADICTORY');
assert.equal(project(1,[{scope:[0],weights:[0,0]}]).status,'CONTRADICTORY');
assert.throws(()=>project(2,[{scope:[0,0],weights:[1,1,1,1]}]));
assert.throws(()=>project(2,[{scope:[0,2],weights:[1,1,1,1]}]));
assert.throws(()=>project(2,[{scope:[0],weights:[1,-1]}]));
assert.throws(()=>project(248833,[]));
console.log('Exact scoped parity fixtures: '+fixtures+'; exhaustive source assignments: '+assignments+'; synthetic 20,736-coordinate mapping: 1,728 roots; R248 STAY.');
