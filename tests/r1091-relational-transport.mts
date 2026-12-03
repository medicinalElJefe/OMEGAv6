import assert from 'node:assert/strict';
import {compileRelationalFieldR1091} from '../src/system/relationalFieldTransportR1091.mjs';
import {relationalFieldCatalogR1091,sourceFieldTransportR1091,parseRelationalActionsR1092,restoreRelationalReceiptR1092,RELATIONAL_RECEIPT_LIMIT_R1092,recoverRelationalLedgerR1093,RELATIONAL_SAI_EVENT_R1093,compareRelationalPathsR1094,restoreRelationalComparisonR1094,RELATIONAL_COMPARISON_LIMIT_R1094} from '../src/relationalFieldRuntimeR1091';
import {appendLedgerR1085,SAI_LEDGER_KEY_R1085} from '../src/saiLedgerContinuityR1085.mjs';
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

assert.deepEqual(parseRelationalActionsR1092('1, -2 2,-1'),[1,-2,2,-1]);
assert.deepEqual(parseRelationalActionsR1092(''),[]);
for(const bad of ['0','1.0','1e0','3','-3',Array(177).fill('1').join(',')])assert.throws(()=>parseRelationalActionsR1092(bad),/RELATIONAL_PATH/);
const mappings=[[37,73],[37,-73],[-37,73],[-37,-73],[73,37],[73,-37],[-73,37],[-73,-37]];
for(let mapping=0;mapping<mappings.length;mapping++){
 const actions=[1,1,-2],origin=N-1,rho=.95,initial=2.5;
 const candidate=source.execute({origin,actions,mapping,rho,initial});
 assert(candidate.transport.passed);
 const [a,b]=mappings[mapping];
 assert.equal(candidate.transport.frames.at(-1).address,((origin+2*a-b)%N+N)%N);
 const recovered=await restoreRelationalReceiptR1092(JSON.stringify(candidate,null,2),origin);
 assert.deepEqual(recovered,candidate);
}
await assert.rejects(restoreRelationalReceiptR1092(JSON.stringify(receipt),1),/ORIGIN_MISMATCH/);
await assert.rejects(restoreRelationalReceiptR1092(JSON.stringify({...receipt,empirical:true}),0),/MISMATCH/);
await assert.rejects(restoreRelationalReceiptR1092(JSON.stringify({...receipt,transport:{...receipt.transport,mapping:1}}),0),/MISMATCH/);
await assert.rejects(restoreRelationalReceiptR1092(JSON.stringify({schema:'untrusted'}),0),/SCHEMA/);
await assert.rejects(restoreRelationalReceiptR1092(' '.repeat(RELATIONAL_RECEIPT_LIMIT_R1092+1),0),/BUDGET/);
console.log('R1092: all eight signed mappings, custom ordered paths, exact receipt roundtrip, wrong-origin and tamper refusal');

const memory=new Map<string,string>();
const storage={getItem:(k:string)=>memory.get(k)??null,setItem:(k:string,v:string)=>{memory.set(k,v)}};
const retained=(r:any)=>({receipt:r,canonicalMutation:false,empirical:false});
appendLedgerR1085(storage,RELATIONAL_SAI_EVENT_R1093,retained(receipt));
const latest=source.execute({origin:0,actions:[2,1,-2,-1],mapping:2});
const last=appendLedgerR1085(storage,RELATIONAL_SAI_EVENT_R1093,retained(latest));
const other=source.execute({origin:1,actions:[1]});
const head=appendLedgerR1085(storage,RELATIONAL_SAI_EVENT_R1093,retained(other));
const raw=storage.getItem(SAI_LEDGER_KEY_R1085)!;
const recovered=await recoverRelationalLedgerR1093(raw,0);
assert.deepEqual(recovered.receipt,latest);
assert.equal(recovered.entryHash,last.entry_hash);
assert.equal(recovered.ledgerHead,head.entry_hash);
assert.equal(recovered.entries,3);
assert.equal(storage.getItem(SAI_LEDGER_KEY_R1085),raw);
await assert.rejects(recoverRelationalLedgerR1093(raw,2),/NO_RECEIPT_FOR_ORIGIN/);
const altered=JSON.parse(raw);altered[0].payload.empirical=true;
await assert.rejects(recoverRelationalLedgerR1093(JSON.stringify(altered),0),/HASH_MISMATCH/);
appendLedgerR1085(storage,RELATIONAL_SAI_EVENT_R1093,retained({...latest,receiptSha256:'0'.repeat(64)}));
await assert.rejects(recoverRelationalLedgerR1093(storage.getItem(SAI_LEDGER_KEY_R1085),0),/MISMATCH/);
console.log('R1093: whole-chain verification, latest matching origin, source replay, read-only recovery and invalid-chain refusal');

for(let mapping=0;mapping<8;mapping++){
 const origin=N-1,rho=.972,initial=2;
 const primary=source.execute({origin,actions:[1,2,-1,-2],mapping,rho,initial});
 const pair=await compareRelationalPathsR1094(primary,[2,1,-2,-1],origin);
 assert.equal(pair.summary.sameEndpoint,true);
 assert.equal(pair.summary.sameOrderedActions,false);
 assert.equal(pair.summary.primaryEndpoint,origin);
 assert.equal(pair.summary.alternativeEndpoint,origin);
 assert.equal(pair.primary.provenance.sourceSha256,pair.alternative.provenance.sourceSha256);
 const independent=(r:any)=>r.transport.frames.slice(1).reduce((h:number,f:any)=>rho*h+value(f.address,'predict.continuity'),initial);
 assert.equal(pair.summary.memoryDelta,independent(pair.alternative)-independent(pair.primary));
 assert.equal(pair.summary.sameFinalModeledMemory,independent(pair.alternative)===independent(pair.primary));
 assert.deepEqual(await restoreRelationalComparisonR1094(JSON.stringify(pair),origin),pair);
}
const identical=await compareRelationalPathsR1094(receipt,receipt.transport.actions,0);
assert.equal(identical.summary.sameEndpoint,true);
assert.equal(identical.summary.sameOrderedActions,true);
assert.equal(identical.summary.sameObservationSequence,true);
assert.equal(identical.summary.sameFinalModeledMemory,true);
assert.equal(identical.summary.memoryDelta,0);
const displaced=await compareRelationalPathsR1094(receipt,[1],0);
assert.equal(displaced.summary.sameEndpoint,false);
await assert.rejects(compareRelationalPathsR1094(receipt,[3],0),/COMPARISON_PATH/);
await assert.rejects(compareRelationalPathsR1094(receipt,[1],1),/COMPARISON_ORIGIN/);
await assert.rejects(restoreRelationalComparisonR1094(JSON.stringify({...identical,summary:{...identical.summary,memoryDelta:1}}),0),/COMPARISON_MISMATCH/);
await assert.rejects(restoreRelationalComparisonR1094(JSON.stringify({...identical,alternative:{...identical.alternative,empirical:true}}),0),/COMPARISON_MISMATCH/);
await assert.rejects(restoreRelationalComparisonR1094(' '.repeat(RELATIONAL_COMPARISON_LIMIT_R1094+1),0),/COMPARISON_BUDGET/);
console.log('R1094: eight mappings, equal endpoints versus ordered histories, independent affine recurrence, paired replay and tamper refusal');
