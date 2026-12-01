import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {addressCount,encode12,decode12,partitionAddress,translate,cycleProof,coupledCoverage,nestedAt,cartesianAt,signedResidual,algebraIdentity,initialState,pressurePacket,applyPressure,executeStructuralDynamic,verifyStructuralDynamic,rankVisitation,sphereEntityOperators,replaySphereEntityOperators} from '../src/system/structuralDynamicRelativity.mjs';
import {structuralDynamicFrame,structuralDynamicSvg} from '../src/system/structuralDynamicFrame.mjs';
const start=performance.now();
for(let depth=1;depth<=64;depth++){
 const n=addressCount(depth),x=n-1n;assert.equal(encode12(decode12(x,depth)),String(x));
 for(const step of [37,73,-37,-73])assert.equal(cycleProof(step,depth).fullCycle,true);
 assert.equal(algebraIdentity(x,depth).verified,true);
 for(const factors of [[2,2,3],[2,3,2],[3,2,2]]){const p=partitionAddress(x,depth,factors);assert.equal(p.prefixes.at(-1).start,String(x));assert.equal(p.prefixes.at(-1).size,'1')}
}
for(const s of [37,73,-37,-73]){
 const seen=new Uint8Array(20736);for(let i=0;i<20736;i++){const a=Number(translate(0,s,i,4));assert.equal(seen[a],0);seen[a]=1;}assert.ok(seen.every(x=>x===1));
}
assert.equal(cycleProof(12,4).period,'1728');assert.equal(cycleProof(0,4).period,'1');
const coverage=coupledCoverage();assert.equal(coverage.synchronous,'20736');assert.equal(coverage.independent,'429981696');assert.equal(coverage.synchronousFull,false);assert.equal(coverage.independentFull,true);
const seen=new Set();for(let i=0;i<20736;i++){const p=nestedAt({outerIndex:i,innerIndex:i});seen.add(p.linear)}assert.equal(seen.size,20736);
// Exhaustive small Cartesian negative control, analytic large bijection.
const small=new Set();for(let i=0;i<20736*12;i++)small.add(cartesianAt(i,1).linear);assert.equal(small.size,20736*12);
assert.notEqual(cartesianAt(0).linear,cartesianAt(429981695).linear);
assert.equal(signedResidual(0,20735,4),'1');assert.equal(signedResidual(20735,0,4),'-1');
assert.throws(()=>partitionAddress(0,4,[2,3,3]));assert.throws(()=>translate('01',37,1,4));
const state=initialState({entity:20735,origin:20735}),next=applyPressure(state,pressurePacket({command:'UNIT',weight:800000,attenuation:500000,observed:'1'}));
assert.equal(next.traversal.position,'0');assert.equal(next.phase.residual,'1');assert.equal(next.memory.visits[0].weight,400000);assert.equal(next.evidence.contradictions,1);assert.ok(Object.isFrozen(next.memory.visits));assert.equal(state.sequence,0);
const commands=[{entity:0,pressure:{command:'U37'}},{entity:20735,pressure:{command:'UNIT'}},{entity:0,pressure:{command:'U37_INVERSE',attenuation:0}}];
const receipt=await executeStructuralDynamic(commands);assert.equal(receipt.materializedEntities,2);assert.equal(receipt.logicalCapacity,'429981696');assert.equal(receipt.states[0].traversal.position,'0');assert.deepEqual(await verifyStructuralDynamic(JSON.parse(JSON.stringify(receipt))),receipt);
const tampered=structuredClone(receipt);tampered.states[0].memory.carry=77;await assert.rejects(verifyStructuralDynamic(tampered),/REPLAY/);
const candidates=[{address:1,score:1},{address:2,score:1}],visits=[{address:'2',weight:1000000}];
assert.deepEqual(rankVisitation(candidates,visits,{gain:0}).map(c=>c.address),[1,2]);assert.deepEqual(rankVisitation(candidates,visits,{gain:500000}).map(c=>c.address),[2,1]);
// Synthetic ranking fixture: fixed relevance labels, not learned or clinical evidence.
const baseline=rankVisitation(candidates,visits,{gain:0})[0].address===2?1:0,weighted=rankVisitation(candidates,visits,{gain:500000})[0].address===2?1:0;
for(const view of ['SPHERE','DODECAHEDRON','TESSELLATION','SPIRAL','VECTOR']){const frame=structuralDynamicFrame({view,step:37});assert.equal(frame.samples.length,144);assert.ok(frame.samples.every(p=>[p.x,p.y,p.dx,p.dy].every(Number.isFinite)));assert.equal((structuralDynamicSvg(frame).match(/data-address=/g)||[]).length,144)}
for(const entity of [0,37,73,20735]){const x=sphereEntityOperators(entity,37);assert.deepEqual(replaySphereEntityOperators(x,entity),x)}
console.log(JSON.stringify({schema:'OMEGA_SDR_ACCEPTANCE_V1',exactResolutions:64,individualCycles:4,smallIndependentPairs:20736*12,synchronousPairs:20736,logicalCapacity:429981696,materializedEntities:receipt.materializedEntities,baselinePrecisionAt1:baseline,weightedPrecisionAt1:weighted,benchmarkMs:performance.now()-start,evidenceSha256:receipt.sha256,authority:'FORMAL_AND_SYNTHETIC_FIXTURE_ONLY'}));

const {inverseStep,independentIndexFor,prioritizeAdmittedBranches}=await import('../src/system/structuralDynamicRelativity.mjs');
for(let d=1;d<=64;d++){const n=addressCount(d);for(const s of [37,73,-37,-73])assert.equal((BigInt(s)*BigInt(inverseStep(s,d))%n+n)%n,1n);}
assert.throws(()=>inverseStep(12,4),/NON_COPRIME/);
for(const q of [0,1,20735,20736,429981695]){const p=cartesianAt(q,4,19,73);assert.equal(independentIndexFor(p.outer,p.inner,4,19,73),String(q))}
assert.throws(()=>applyPressure(Object.freeze(structuredClone(next)),pressurePacket({command:'U37'})),/IMMUTABLE/);
const priorityReceipt=await executeStructuralDynamic([{entity:2,pressure:{command:'U37'}}]);
const branches=[{key:'a',cells:[{lane:1}]},{key:'b',cells:[{lane:2}]}];
const ranked=await prioritizeAdmittedBranches(branches,{ledger:priorityReceipt,gain:500000});assert.deepEqual(ranked.branches,[branches[1],branches[0]]);assert.deepEqual(ranked.priority.baseline,['a','b']);assert.deepEqual(ranked.priority.weighted,['b','a']);
assert.deepEqual((await prioritizeAdmittedBranches(branches,{ledger:priorityReceipt,gain:0})).branches,branches);
await assert.rejects(prioritizeAdmittedBranches(branches,{ledger:tampered,gain:500000}),/REPLAY/);
const {planAutonomicMissionR125,planWeightedAutonomicMissionR1079}=await import('../src/swarm/swarmAutonomicR125.js');
const req={intent:'Compare formal scheduling',mode:'TREE',scope:{type:'BODY'},laneSlot:0,providerBudget:0};
const plan=planAutonomicMissionR125(req),last=plan.branches.at(-1),weightReceipt=await executeStructuralDynamic([{entity:last.cells[0].lane,pressure:{command:'U37'}}]);
const weightedPlan=await planWeightedAutonomicMissionR1079({...req,structuralDynamicPriority:{ledger:weightReceipt,gain:1000000}});
assert.deepEqual(weightedPlan.cells,plan.cells);assert.deepEqual(weightedPlan.budgets,plan.budgets);assert.equal(weightedPlan.branches[0].key,last.key);assert.equal(weightedPlan.totalCells,plan.totalCells);
console.log('Exact Cartesian inverse, forged state refusal and R125 actual admitted-branch scheduling policy PASS. Ranking may improve or worsen results depending on independent relevance.');

const {replayStructuralDynamicFrame,structuralDynamicFrameReceipt}=await import('../src/system/structuralDynamicFrame.mjs');
const {renderStructuralDynamicIntrinsicR656}=await import('../src/continuity/intrinsicSvgR656.js');
const options={origin:37,depth:4,step:73,count:144,view:'DODECAHEDRON'};
const intrinsic=renderStructuralDynamicIntrinsicR656(options),expectedFrame=structuralDynamicFrame(options);
assert.deepEqual(intrinsic.projection.frame,expectedFrame);assert.equal(intrinsic.svg,structuralDynamicSvg(expectedFrame));assert.equal(intrinsic.renderSha256.length,64);
const frameProof=await structuralDynamicFrameReceipt(expectedFrame);assert.equal(frameProof.frameSha256.length,64);assert.equal(frameProof.svgSha256.length,64);
const forgedFrame=structuredClone(expectedFrame);forgedFrame.samples[0].address='0<script>';assert.throws(()=>replayStructuralDynamicFrame(forgedFrame),/FRAME_REPLAY/);
// Coordinate change: translation of origin commutes with translations.
// Prefix resolution change is structural and is NOT a modular homomorphism.
for(let n=1;n<=8;n++){const x='0',offset=37;assert.equal(translate(translate(x,37,13,n),offset,1,n),translate(translate(x,offset,1,n),37,13,n));}
const fine=translate(143,37,1,2),coarse=decode12(fine,2)[0];assert.notEqual(String(coarse),translate(11,37,1,1));
console.log('Intrinsic R655/R656 shared frame and SVG replay, exact frame evidence, coordinate commutation and structural resolution negative control PASS.');
