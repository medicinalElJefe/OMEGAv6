import assert from "node:assert/strict";
import {solve} from "./solver.mjs";
let cases=0;
for(let a=0;a<16;a++)for(let c=0;c<16;c++)for(let b=0;b<4;b++){
 const A=[a,c].map(v=>[[v&1,v>>1&1],[v>>2&1,v>>3&1]]),t=[b&1,b>>1&1];
 let sat=false;
 for(let x=0;x<4;x++)for(let y=0;y<4;y++)if(A.every((M,j)=>M.reduce((s,row,i)=>row.reduce((z,v,k)=>z^(v&(x>>i)&(y>>k)&1),s),0)===t[j]))sat=true;
 const r=solve(A,t);assert.equal(r.status,sat?"SAT":"UNSAT");cases++;
}
assert.equal(solve([[[1]]],[1],0).status,"UNKNOWN");
assert.equal(solve([[[1]]],[1],1).status,"UNKNOWN");
assert.equal(solve([[[0]]],[1]).status,"UNSAT");
assert.equal(solve([Array.from({length:12},()=>Array(12).fill(1))],[1]).rank,1);
console.log(JSON.stringify({cases,status:"PASS"}));
