import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {executeSourceBackedLemmaWorkersR816,verifyExecutedLemmaReceiptsR816,
 deriveSourceBackedLemmasR816,createMeasuredLemmaSessionR1098} from '../scripts/r816-executed-lemma-workers.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'omega-r816-'));
try{
 const relative='src/generated/selfbuildR535/R816Candidate.ts';
 const absolute=path.join(root,relative);
 fs.mkdirSync(path.dirname(absolute),{recursive:true});
 const body='export const r816Fixture = 20736;\n';
 fs.writeFileSync(absolute,body);
 const sourceProof={capsuleId:'R816Candidate',status:'SOURCE_HASH_VERIFIED',
   actualSha256:hash(body),historicalParityClaimed:false};
 const manifest={capsules:[{id:'R816Candidate',title:'Source-based worker audit',
   target:relative,prerequisites:['old']}],sourceProofs:[sourceProof],
   deploymentProof:{exactPromotedSha:'a'.repeat(40),
    liveRuntimeSha:'a'.repeat(40),productionBrowserVerified:true}};
 const priorState={schema:'R170',generation:1,maxAutonomousGenerations:1,
  currentCapsuleId:null,admittedSourceCapsules:['old'],
  roadmap:[{id:'old'}]};
 const derived=deriveSourceBackedLemmasR816({root,manifest,priorState});
 assert.equal(derived.evidence.SOURCE.status,'PASS');
 assert.equal(derived.evidence.CONTINUITY.status,'PASS');
 assert.equal(derived.evidence.DEPENDENCY.status,'PASS');
 assert.equal(derived.evidence.BROWSER,undefined);
 const execution=await executeSourceBackedLemmaWorkersR816({root,manifest,priorState,parallelism:4});
 assert.equal(execution.schema,'OMEGA_R816_EXECUTED_LEMMA_WORKERS');
 assert.equal(execution.actualNodeWorkerThreads,4);
 assert.equal(execution.actualCloudWorkersDispatched,0);
 assert.equal(execution.receipts.length,144);
 assert.equal(execution.audit.valid,true);
 assert.equal(execution.executedCellCount,20736);
 assert.equal(execution.decision,'HELD');
 assert.equal(execution.atlas.stages.find(x=>x.lemma==='WORKER').status,'UNKNOWN');
 assert.equal(execution.atlas.stages.find(x=>x.lemma==='SOURCE').status,'PASS');
 assert.equal(execution.receipts[0].evaluatedCells,144);
 assert.equal(execution.receipts.at(-1).end,20735);
 const broken=structuredClone(execution.receipts);
 broken[0].cellChainRoot='0'.repeat(64);
 assert.equal(verifyExecutedLemmaReceiptsR816({atlas:execution.atlas,receipts:broken}).valid,false);
 assert.equal(verifyExecutedLemmaReceiptsR816({atlas:execution.atlas,receipts:broken.slice(1)}).valid,false);
 const options={root,manifest,priorState,parallelism:4};
 const session=await createMeasuredLemmaSessionR1098(options);
 const baseline=session.snapshot();
 assert.deepEqual(baseline.atlas,execution.atlas);
 assert.deepEqual(baseline.receipts,execution.receipts);
 const returnedCopy=session.snapshot();returnedCopy.receipts[0].cellChainRoot='0'.repeat(64);returnedCopy.atlas.stages[0].status='FAIL';
 assert.deepEqual(session.snapshot(),baseline,'External snapshot mutation cannot poison verified private state');
 const same=await session.advance(options);
 assert.equal(same.change.freshlyExecutedCellCount,0);
 assert.equal(same.change.retainedVerifiedCellCount,20736);
 assert.equal(same.change.actualNodeWorkerThreads,0);
 assert.equal(same.change.before.snapshotSha256,same.change.after.snapshotSha256);
 assert.equal(same.change.previousTransformationSha256,baseline.head);
 fs.writeFileSync(absolute,'export const r816Fixture = 0;\n');
 const changed=await session.advance(options);
 assert.deepEqual(changed.change.changedLemmas.map(s=>s.lemma),['SOURCE']);
 assert.equal(changed.change.freshlyExecutedCellCount,1728);
 assert.equal(changed.change.independentlyRecomputedCellCount,1728);
 assert.equal(changed.change.retainedVerifiedCellCount,19008);
 assert.equal(changed.change.changedPartitionIds.length,12);
 assert.equal(changed.change.actualNodeWorkerThreads,4);
 assert.equal(changed.change.previousTransformationSha256,same.change.changeSha256);
 assert.equal(changed.change.before.snapshotSha256,same.change.after.snapshotSha256);
 assert.equal(changed.snapshot.decision,'HELD');
 const fullDrift=await executeSourceBackedLemmaWorkersR816(options);
 assert.deepEqual(changed.snapshot.atlas,fullDrift.atlas);
 assert.deepEqual(changed.snapshot.receipts,fullDrift.receipts);
 assert.equal(verifyExecutedLemmaReceiptsR816(changed.snapshot).valid,true);
 fs.writeFileSync(absolute,body);
 const restored=await session.advance(options);
 assert.equal(restored.change.freshlyExecutedCellCount,1728);
 assert.deepEqual(restored.snapshot.receipts,baseline.receipts);
 assert.deepEqual(restored.snapshot.atlas,baseline.atlas);
 // Existing production evidence interface: fixture only, not real deployment proof.
 const production={source:'GITHUB_CI_AND_LIVE_WORKER',exactPromotedSha:'a'.repeat(40),liveRuntimeSha:'a'.repeat(40),productionBrowserVerified:true,githubRunConclusion:'success',githubRunId:1};
 const three=await session.advance({...options,independentProductionProof:production});
 assert.deepEqual(three.change.changedLemmas.map(s=>s.lemma),['IDENTITY','BROWSER','RELEASE']);
 assert.equal(three.change.freshlyExecutedCellCount,5184);
 assert.equal(three.change.retainedVerifiedCellCount,15552);
 const fullThree=await executeSourceBackedLemmaWorkersR816({...options,independentProductionProof:production});
 assert.deepEqual(three.snapshot.atlas,fullThree.atlas);
 assert.deepEqual(three.snapshot.receipts,fullThree.receipts);
 assert.equal(three.snapshot.productionAdmissionAuthorized,false);
 assert.equal(three.snapshot.decision,'HELD');
 const pending=session.advance(options);
 await assert.rejects(session.advance(options),/CONCURRENT_TRANSFORMATION_REFUSED/);
 const returned=await pending;
 assert.equal(returned.change.freshlyExecutedCellCount,5184);
 assert.deepEqual(returned.snapshot.receipts,baseline.receipts);
 const final=session.snapshot();
 await assert.rejects(session.advance({...options,parallelism:0}),/INVALID_PARALLELISM/);
 assert.deepEqual(session.snapshot(),final);
 console.log('R1098 PASS: exact 20,736-cell equivalence; 0/1,728/5,184 new cells; verified retention; chain continuity; isolated snapshot; concurrent refusal');
 fs.writeFileSync(absolute,'export const r816Fixture = 0;\n');
 const drift=deriveSourceBackedLemmasR816({root,manifest,priorState});
 assert.equal(drift.evidence.SOURCE.status,'FAIL');
 await assert.rejects(executeSourceBackedLemmaWorkersR816({root,manifest,priorState,parallelism:0}),/INVALID_PARALLELISM/);
 console.log('R816 PASS: 4 real Node worker threads, 144 independently checked receipts, 20,736 evaluated addresses, source drift refusal');
}finally{fs.rmSync(root,{recursive:true,force:true})}
