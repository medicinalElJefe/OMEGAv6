/**
 * Read-only CI execution receipt for the entire R815 address space.
 * No candidate manifest or verified promotion is implied by this audit.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createMeasuredLemmaSessionR1098,restoreMeasuredLemmaSessionR1099} from './r816-executed-lemma-workers.mjs';
const root=path.resolve(fileURLToPath(new URL('..',import.meta.url)));
const output=path.join(root,'artifacts/r816-ci-cell-execution-receipt.json');
if(fs.existsSync(output))throw Error('R816_RECEIPT_OVERWRITE_REFUSED');
const priorState=JSON.parse(fs.readFileSync(path.join(root,'public/omega-r170-selfbuild-state.json'),'utf8'));
const session=await createMeasuredLemmaSessionR1098({root,priorState,parallelism:12});
const execution=session.baselineExecution();
const unchanged=await session.advance({root,priorState,parallelism:12});
if(unchanged.change.freshlyExecutedCellCount!==0||unchanged.change.independentlyRecomputedCellCount!==0||
 unchanged.change.retainedVerifiedCellCount!==20736||unchanged.change.actualNodeWorkerThreads!==0||
 unchanged.change.before.snapshotSha256!==unchanged.change.after.snapshotSha256||
 JSON.stringify(unchanged.snapshot.atlas)!==JSON.stringify(execution.atlas)||
 JSON.stringify(unchanged.snapshot.receipts)!==JSON.stringify(execution.receipts))throw Error('R1098_CI_INCREMENTAL_PROOF_FAILED');
if(!execution.audit.valid||execution.executedCellCount!==20736||execution.actualCloudWorkersDispatched!==0||
 execution.decision!=='HELD')throw Error('R816_CI_PROOF_BOUNDARY_FAILED');
const checkpoint=session.checkpoint();
const recovered=restoreMeasuredLemmaSessionR1099(JSON.stringify(checkpoint),{root,priorState,parallelism:12});
const recoveredNoChange=await recovered.advance({root,priorState,parallelism:12});
if(recovered.recovery().independentlyRecomputedCellCount!==20736||
 recovered.recovery().historicalContinuityAuthenticated!==false||
 recoveredNoChange.change.freshlyExecutedCellCount!==0||
 recoveredNoChange.change.retainedVerifiedCellCount!==20736||
 recoveredNoChange.change.actualNodeWorkerThreads!==0||
 JSON.stringify(recoveredNoChange.snapshot.atlas)!==JSON.stringify(execution.atlas)||
 JSON.stringify(recoveredNoChange.snapshot.receipts)!==JSON.stringify(execution.receipts))throw Error('R1099_CI_CHECKPOINT_RECOVERY_FAILED');
const receipt={
 schema:'OMEGA_R816_CI_EXECUTION_RECEIPT_V1',
 provenance:'CI_EXECUTED_ADDRESS_COVERAGE_ONLY',
 workflowRunId:process.env.GITHUB_RUN_ID||null,
 workflowHeadSha:process.env.GITHUB_SHA||null,
 sourceBytesProven:false,
 productionProven:false,
 r503WorkerProven:false,
 ...execution,
 measuredTransformationR1098:unchanged.change,
 measuredLemmaCheckpointR1099:checkpoint,
 measuredRecoveryR1099:recovered.recovery(),
 recoveredTransformationR1099:recoveredNoChange.change
};
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
console.log('R816 CI CELL EXECUTION VERIFIED: '+receipt.executedCellCount+
 ' addresses; '+receipt.receipts.length+' recomputable partition receipts; '+
 receipt.actualNodeWorkerThreads+' real local threads; production/source UNKNOWN; decision HELD');

console.log('R1098 CI MEASURED NO-OP: '+unchanged.change.freshlyExecutedCellCount+' newly executed cells, '+unchanged.change.retainedVerifiedCellCount+' retained verified cells, '+unchanged.change.actualNodeWorkerThreads+' new worker threads');

console.log('R1099 CI CHECKPOINT VERIFIED: '+recovered.recovery().independentlyRecomputedCellCount+' independently recomputed cells at recovery; '+recoveredNoChange.change.freshlyExecutedCellCount+' newly executed cells on unchanged continuation');
