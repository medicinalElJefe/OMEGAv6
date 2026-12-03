import assert from 'node:assert/strict';
import {compileRelationalFieldR1091} from '../src/system/relationalFieldTransportR1091.mjs';
import {relationalFieldCatalogR1091,sourceFieldTransportR1091} from '../src/relationalFieldRuntimeR1091';
import {value} from '../src/corpusPack';
const N=20736,synthetic=Float64Array.from({length:N},(_,i)=>Math.sin(i*.13)+i%12/7);
for(const B of [12,144,1728]){
 const f=compileRelationalFieldR1091(synthetic,B);
 for(const s of [0,1,-1,37,-37,73,-73,110,-110,N-1,N+37])assert(f.verify(s).passed);
 const a=f.receipt({origin:N-1,actions:[1,1,-2]});assert.equal(a.frames.at(-1).address,0);assert(a.passed);assert.deepEqual(f.replay(a),a);
 const p=f.receipt({origin:0,actions:[1,2,-1,-2]}),q=f.receipt({origin:0,actions:[2,1,-2,-1]});assert(p.addressClosed&&q.addressClosed);assert.notEqual(p.history.final,q.history.final);
 assert.throws(()=>f.replay({...p,sourceSha256:'0'.repeat(64)}),/MISMATCH/);
 assert.throws(()=>f.receipt({origin:-1,actions:[]}),/INVALID/);
}
assert.throws(()=>compileRelationalFieldR1091(new Float64Array(N).fill(NaN),12),/NONFINITE/);
assert.throws(()=>compileRelationalFieldR1091(synthetic,13),/SHAPE/);
const catalog=await relationalFieldCatalogR1091();assert(catalog.length>0);let cases=0;
for(const descriptor of catalog){const data=Float64Array.from({length:N},(_,i)=>value(i,descriptor.name));for(const B of [12,144,1728]){const f=compileRelationalFieldR1091(data,B);for(const s of [37,73,-37,-73,1,-1]){assert(f.verify(s).passed,descriptor.name+' '+B+' '+s);cases++}}}
const source=await sourceFieldTransportR1091('predict.continuity',12),receipt=source.execute({origin:0,actions:[1,2,-1,-2]});assert(receipt.transport.passed);assert.equal(receipt.modeContext.origin.audit.sourceRecords,179);assert.equal(receipt.modeContext.destination.audit.canonLenses,62);assert.deepEqual(source.replay(receipt),receipt);assert.throws(()=>source.replay({...receipt,empirical:true}),/MISMATCH/);
await assert.rejects(sourceFieldTransportR1091('invented',12),/UNKNOWN/);
console.log('R1091 full release numerical fields:',catalog.length,'verified shift/group cases:',cases,'with source-bound mode context and replay');
