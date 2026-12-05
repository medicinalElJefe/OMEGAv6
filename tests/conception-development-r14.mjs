import assert from 'node:assert/strict';
import {conceptionDevelopmentR14 as f} from '../src/conceptionDevelopmentR14.mjs';
const make=()=>({canonicalMutation:false,lane:0,modeFusion:{sourceCount:179,canonCount:62},manifestSha256:'a'.repeat(64),regionSha256:'b'.repeat(64),sourceDecision:'STAY',driveGate:{decision:'TURN'},sourceContracts:Array.from({length:20},(_,i)=>['M0'+String(i+1).padStart(2,'0'),i<5?'EXECUTED_EXACT':i<10?'SOURCE_PACKET':i<15?'DERIVED_RUNTIME':'GATED_MISSING_INPUTS',i<15?i:null,i<15?[]:['measurement']])});
const p=make(),v=f(p);
assert.equal(v.established.length,10);assert.equal(v.conceivable.length,5);assert.equal(v.unresolved.length,5);
assert.equal(v.requests.length,11);assert.equal(v.requests[0].id,'GATE:SOURCE_MODE188');
assert.equal(v.executionAuthorized,false);assert.equal(v.promotion,'NOT_EVALUATED');
assert.deepEqual(f({...p,sourceContracts:[...p.sourceContracts].reverse()}),v);
for(const mutate of [q=>q.sourceContracts[19][2]=3,q=>q.sourceContracts[19][3]=[],q=>q.sourceContracts[19][0]=q.sourceContracts[0][0],q=>q.manifestSha256='bad',q=>q.canonicalMutation=true]){
 const q=make();mutate(q);assert.throws(()=>f(q));
}
console.log('R14 conception classification, exact missing dependencies, invariance, and rejection controls passed');
