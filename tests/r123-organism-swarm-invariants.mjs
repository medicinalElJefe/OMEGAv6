import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planOrganismMissionR123} from '../src/swarm/swarmOrganismR123.js';

const full=planOrganismMissionR123({intent:'exercise the complete organism fabric',mode:'FULL',requestedCells:1728,providerBudget:12,genesisBudget:1,opticalBudget:1,branchConcurrency:12,evidence:[{id:'ctx',summary:'operator supplied context'}]});
assert.equal(full.selected.length,1728);
assert.equal(full.branchCount,144);
assert.equal(full.organBranchCounts.length,12);
assert.ok(full.organBranchCounts.every(x=>x===12));
assert.ok(full.branches.every(x=>x.cells.length===12));
assert.equal(full.hierarchy.seed,1);
assert.equal(full.hierarchy.organs,12);
assert.equal(full.hierarchy.branches,144);
assert.equal(full.hierarchy.cells,1728);
assert.equal(full.hierarchy.lanes,20736);
assert.equal(full.totalProviderBudget,12);
assert.equal(full.cellAiBudget,11);
assert.equal(full.budgets.reconvergence,1);
assert.ok(full.selected.every(x=>x.id.startsWith('omega-cell-')));
assert.equal(full.evidence.length,1);
assert.equal(full.evidence[0].authority,'OPERATOR_SUPPLIED_NOT_INDEPENDENTLY_VERIFIED');
const executors=full.branches.flatMap(b=>b.cells.map(c=>c.executor));
assert.ok(executors.filter(x=>x==='WORKERS_AI').length<=11);
assert.ok(executors.filter(x=>x==='GENESIS').length<=1);
assert.ok(executors.filter(x=>x==='OPTICAL_CHAIN').length<=1);
assert.equal(full.branchConcurrency,12);

const pipeline=planOrganismMissionR123({intent:'pipeline mission',mode:'PIPELINE',providerBudget:0,branchConcurrency:99,deadlineMs:1});
assert.equal(pipeline.branchConcurrency,12);
assert.equal(pipeline.budgets.providerTotal,0);
assert.equal(pipeline.reconvergeWithAI,false);
assert.equal(pipeline.deadlineMs,30000);

const worker=fs.readFileSync('src/workerR116.js','utf8');
const organism=fs.readFileSync('src/swarm/swarmOrganismR123.js','utf8');
const api=fs.readFileSync('src/swarm/swarmApiR121.js','utf8');
const cell=fs.readFileSync('src/swarm/swarmCellR121.js','utf8');
const wrangler=fs.readFileSync('wrangler.jsonc','utf8');
const ui=fs.readFileSync('src/OmegaOrganismR123.tsx','utf8');
for(const gate of ['OBJECTIVE_NOT_RETURNED','SYNTHESIS_FAILURE','NO_SYNTHESIS_RETURNED','OBJECTIVE NOT PROVEN','data-r625-mission-satisfied'])assert.ok(ui.includes(gate),`R625 organism UI missing fail-closed truth gate: ${gate}`);

const convergence=fs.readFileSync('src/OmegaConvergenceSurfaceR416.tsx','utf8');

for(const klass of ['OmegaSwarmBranch','OmegaSwarmOrgan','OmegaSwarmOrganismCoordinator'])assert.ok(worker.includes(klass),`worker export missing ${klass}`);
assert.ok(worker.includes("path.startsWith('/api/swarm/')"));
for(const binding of ['OMEGA_SWARM_BRANCH','OMEGA_SWARM_ORGAN','OMEGA_SWARM_ORGANISM'])assert.ok(wrangler.includes(binding),`wrangler binding missing ${binding}`);
assert.ok(wrangler.includes('"main": "src/workerR116.js"'),'R116 deployment spine must remain canonical entrypoint');
assert.ok(organism.includes('OMEGA_BRANCH_RECEIPT_R123')&&organism.includes('OMEGA_ORGANISM_RECEIPT_R123'),'R123 organism provenance must remain explicit in runtime receipts');
for(const klass of ['OmegaSwarmBranch','OmegaSwarmOrgan','OmegaSwarmOrganismCoordinator'])assert.ok(wrangler.includes(`"${klass}": {"type": "durable-object", "storage": "sqlite"}`),`R123 ${klass} namespace must remain live on SQLite under declarative exports`);
for(const control of ["parts[2]==='pause'","parts[2]==='resume'","parts[2]==='cancel'","parts[2]==='replay'"])assert.ok(organism.includes(control),`organism mission control missing ${control}`);
for(const proof of ['OMEGA_BRANCH_RECEIPT_R123','OMEGA_ORGANISM_RECEIPT_R123','merkleRoot','RESULT_RECEIPT_NOT_CANON','RETURNED_NOT_ADMITTED'])assert.ok(organism.includes(proof),`proof boundary missing ${proof}`);
assert.ok(organism.includes("this.env.OMEGA_SWARM_ORGAN"));
assert.ok(organism.includes("this.env.OMEGA_SWARM_BRANCH"));
assert.ok(organism.includes("this.env.OMEGA_SWARM_CELL"));
for(const route of ['/api/swarm/organism/manifest','/api/swarm/organism/status','/api/swarm/organism/missions'])assert.ok(api.includes(route),`organism API missing ${route}`);
assert.ok(api.includes('organism\\/organs\\/')||api.includes('organism\/organs\/')||api.includes('organism/organs'),'organ API regex route missing');
assert.ok(api.includes('organism\\/branches\\/')||api.includes('organism\/branches\/')||api.includes('organism/branches'),'branch API regex route missing');
assert.ok(cell.includes('OPERATOR_SUPPLIED_NOT_INDEPENDENTLY_VERIFIED'));
assert.ok(cell.includes('evidencePackets'));
assert.ok(ui.includes('Seed → 12 Organs → 144 Branches → 1,728 Cells'));
assert.ok(ui.includes('LAUNCH ORGANISM'));
assert.ok(ui.includes('PAUSE')&&ui.includes('RESUME')&&ui.includes('CANCEL')&&ui.includes('REPLAY'));
assert.ok(convergence.includes('OmegaOrganismR123'));
console.log('R123 organism swarm invariants PASS · R123 provenance preserved · three SQLite declarative exports live');

const {OmegaSwarmOrganismCoordinator,OmegaSwarmBranch,OmegaSwarmOrgan}=await import('../src/swarm/swarmOrganismR123.js');
const {OmegaSwarmAutonomicCoordinator}=await import('../src/swarm/swarmAutonomicR125.js');
const {OmegaSwarmCell}=await import('../src/swarm/swarmCellR121.js');
const store1031=()=>{const data=new Map();return{alarm:null,async get(k){return structuredClone(data.get(k))},async put(k,v){if(typeof k==='object'){for(const [a,b] of Object.entries(k))data.set(a,structuredClone(b))}else data.set(k,structuredClone(v))},async getAlarm(){return this.alarm},async setAlarm(at){this.alarm=at}}};
const env1031={};const binding1031=Class=>{const values=new Map();return{idFromName:n=>n,get:id=>{if(!values.has(id))values.set(id,new Class({storage:store1031()},env1031));return values.get(id)}}};
env1031.OMEGA_SWARM_CELL=binding1031(OmegaSwarmCell);env1031.OMEGA_SWARM_BRANCH=binding1031(OmegaSwarmBranch);env1031.OMEGA_SWARM_ORGAN=binding1031(OmegaSwarmOrgan);
const request1031=(path,body)=>new Request('https://hierarchy.internal'+path,body===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
for(const C of [OmegaSwarmOrganismCoordinator,OmegaSwarmAutonomicCoordinator]){
 const storage=store1031(),root=new C({storage},env1031),body={intent:'bounded deterministic hierarchy proof',mode:'SOLO',requestedCells:1,scope:{type:'CELL',domain:3,phase:2,regulation:1},providerBudget:0,genesisBudget:0,opticalBudget:0};
 const savedAlarm=storage.setAlarm;storage.setAlarm=async()=>{throw Error('test alarm failure')};
 assert.equal((await root.fetch(request1031('/missions',body))).ok,false);assert.equal((await root.ids()).length,0);storage.setAlarm=savedAlarm;
 const results=await Promise.all([root.fetch(request1031('/missions',body)),root.fetch(request1031('/missions',body))]);assert.ok(results.every(r=>r.status===202));
 const ids=await Promise.all(results.map(async r=>(await r.json()).mission.id));assert.notEqual(ids[0],ids[1]);
 const calls=await Promise.all([root.fetch(request1031('/missions/'+ids[0]+'/tick',{})),root.fetch(request1031('/missions/'+ids[0]+'/tick',{}))]);assert.ok(calls.every(r=>r.ok));
 const done=await root.get(ids[0]);assert.equal(done.status,'COMPLETE');assert.equal(done.completedCells,1);assert.equal(done.failedCells,0);assert.equal(done.recentCellReturns.length,1);assert.match(done.recentCellReturns[0].receiptSha,/^[a-f0-9]{64}$/);
 await root.alarm();assert.equal((await root.get(ids[1])).status,'COMPLETE');
 const admission=await root.fetch(request1031('/missions',body)),interrupted=await root.get((await admission.json()).mission.id);
 const {reserveHierarchyBatchR1031}=await import('../src/swarm/hierarchyLifecycleR1031.js');reserveHierarchyBatchR1031(interrupted,1);interrupted.status='RUNNING';await root.save(interrupted);
 const restarted=new C({storage},env1031);restarted.runBranch=async()=>{throw Error('must not replay')};
 await restarted.alarm();const held=await restarted.get(interrupted.id);assert.equal(held.status,'FAILED');assert.equal(held.interruptedCells,1);assert.equal(held.failedCells,1);assert.equal(held.completedCells,0);
}
console.log('R1031 HIERARCHY EXECUTION PASS: actual local cell/branch/organ/coordinator execution for both engines, unique admission, alarm failure refusal, serialized ticks, remaining queue progress and interrupted work not replayed.');

const {planAutonomicMissionR125}=await import('../src/swarm/swarmAutonomicR125.js');
for(const plan of [planOrganismMissionR123,planAutonomicMissionR125]){
 const p=plan({intent:'build optical convergence',mode:'FULL'});
 assert.equal(p.budgets.providerTotal,0);assert.equal(p.budgets.genesis,0);assert.equal(p.budgets.optical,0);
 assert.ok(p.branches.flatMap(b=>b.cells).every(c=>c.executor==='DETERMINISTIC'));
}
for(const C of [OmegaSwarmOrganismCoordinator,OmegaSwarmAutonomicCoordinator]){
 const storage=store1031(),root=new C({storage},env1031),body={intent:'terminal accounting proof',mode:'FULL',scope:{type:'BODY'},providerBudget:0,genesisBudget:0,opticalBudget:0};
 const admit=async()=>{const response=await root.fetch(request1031('/missions',body));assert.equal(response.status,202);return root.get((await response.json()).mission.id)};
 const invariant=m=>{
  assert.equal(m.completedCells+m.failedCells+(m.cancelledCells||0)+(m.timedOutCells||0),m.totalCells);
  assert.equal(m.completedBranches+m.failedBranches+(m.cancelledBranches||0)+(m.timedOutBranches||0),m.totalBranches);
  assert.equal(m.queue.length,0);assert.equal(m.activeBranches,0);
 };
 const cancelled=await admit();
 const res=await root.fetch(request1031('/missions/'+cancelled.id+'/cancel',{}));assert.equal(res.status,200);
 assert.equal((await res.json()).mission.progress,100);
 const stopped=await root.get(cancelled.id);invariant(stopped);assert.equal(stopped.status,'CANCELLED');assert.equal(stopped.cancelledCells,1728);assert.equal(stopped.failedCells,0);
 await root.fetch(request1031('/missions/'+cancelled.id+'/cancel',{}));assert.deepEqual(await root.get(cancelled.id),stopped);
 const expired=await admit();expired.deadlineAt=Date.now()-1;await root.save(expired);
 root.runBranch=async()=>{throw Error('terminal work must not dispatch')};
 await root.fetch(request1031('/missions/'+expired.id+'/tick',{}));
 const timed=await root.get(expired.id);invariant(timed);assert.equal(timed.status,'TIMED_OUT');assert.equal(timed.timedOutCells,1728);
 const crash=await admit();const {reserveHierarchyBatchR1031}=await import('../src/swarm/hierarchyLifecycleR1031.js');
 reserveHierarchyBatchR1031(crash,1);crash.status='RUNNING';await root.save(crash);
 await root.fetch(request1031('/missions/'+crash.id+'/cancel',{}));
 const recovered=await root.get(crash.id);invariant(recovered);assert.equal(recovered.interruptedCells,12);assert.equal(recovered.failedCells,12);assert.equal(recovered.cancelledCells,1716);
}
console.log('R1032 terminal conservation and explicit specialist budget regressions PASS');

const {runCellTaskR121}=await import('../src/swarm/swarmCellR121.js');
const {decodeCell,capabilityProfile}=await import('../src/swarm/swarmCoreR121.js');
const {computeSphereLaneR1040,replaySphereLaneR1040}=await import('../src/sphereLaneExecutionR1040.mjs');
let phaseCounts=Array(12).fill(0),sphereMoved=0;
for(const planner of [planOrganismMissionR123,planAutonomicMissionR125]){
 const seen=new Set();
 for(let laneSlot=0;laneSlot<12;laneSlot++){
  const p=planner({intent:'full lane coverage',mode:'FULL',laneSlot});
  const cells=p.branches.flatMap(b=>b.cells);assert.equal(cells.length,1728);
  for(const cell of cells){assert.equal(cell.lane,cell.index*12+laneSlot);assert.ok(!seen.has(cell.lane));seen.add(cell.lane)}
 }
 assert.equal(seen.size,20736);assert.throws(()=>planner({intent:'bad lane',laneSlot:12}),/INVALID_LANE_SLOT/);
}
for(let index=0;index<1728;index++){
 const a=decodeCell(index),p=capabilityProfile(a);
 for(let slot=0;slot<12;slot++){
  const lane=index*12+slot,out=await runCellTaskR121({}, {intent:'lane computation',executor:'DETERMINISTIC',lane},a,p);
  assert.equal(out.lane,lane);assert.equal(out.kind,'DETERMINISTIC_CELL_ANALYSIS');
  const phase=out.spherePhase;assert.equal(phase.lane,lane);assert.equal(phase.phase,slot);assert.equal(phase.agent,lane);assert.equal(phase.inner,lane);assert.ok(Math.abs(phase.residual)<=1e-12);assert.deepEqual(replaySphereLaneR1040(phase,lane),phase);phaseCounts[slot]++;
  if(phase.turn===0)assert.equal(phase.before,phase.after);else if(phase.before!==phase.after)sphereMoved++;
 }
}
for(const C of [OmegaSwarmOrganismCoordinator,OmegaSwarmAutonomicCoordinator]){
 const storage=store1031(),root=new C({storage},env1031);
 const res=await root.fetch(request1031('/missions',{intent:'full hierarchy lane plane',mode:'FULL',laneSlot:7,branchConcurrency:12,providerBudget:0,genesisBudget:0,opticalBudget:0}));
 assert.equal(res.status,202);const id=(await res.json()).mission.id;
 for(let n=0;n<12;n++)await root.alarm();
 const done=await root.get(id);assert.equal(done.status,'COMPLETE');assert.equal(done.completedCells,1728);assert.equal(done.completedBranches,144);
 assert.equal(done.laneReturnArchive.length,1728);const lanes=new Set();
 for(let offset=0;offset<1728;offset+=144){
  const result=await root.fetch(request1031('/missions/'+id+'/lane-returns?offset='+offset+'&limit=144')),page=await result.json();
  assert.equal(page.offset,offset);assert.equal(page.rows.length,144);
  for(const row of page.rows){assert.equal(row.lane%12,7);assert.equal(row.ok,true);assert.match(row.receiptSha,/^[a-f0-9]{64}$/);assert.ok(!lanes.has(row.lane));lanes.add(row.lane)}
 }
 assert.equal(lanes.size,1728);
}
assert.deepEqual(phaseCounts,Array(12).fill(1728));assert.ok(sphereMoved>13000);
assert.throws(()=>replaySphereLaneR1040({...computeSphereLaneR1040(0),after:99},0));
console.log('R1040 SPHERE LANE COMPUTATION PASS: all 20,736 addressed phase computations, independent numerical replay and conservation');
console.log('R1033 all 20,736 deterministic lane computations and both full hierarchical lane-plane archive regressions PASS');

const sweepStore=store1031(),sweepRoot=new OmegaSwarmOrganismCoordinator({storage:sweepStore},env1031);
const sweepBody={intent:'all lane deterministic return',confirmFullAtlas:true,providerBudget:0};
assert.equal((await sweepRoot.fetch(request1031('/atlas-sweeps',{intent:'no consent'}))).status,400);
assert.equal((await sweepRoot.fetch(request1031('/atlas-sweeps',{...sweepBody,providerBudget:1}))).status,400);
const oldPut=sweepStore.put;sweepStore.put=async()=>{throw Error('injected atomic storage failure')};
assert.equal((await sweepRoot.fetch(request1031('/atlas-sweeps',sweepBody))).status,400);assert.equal((await sweepRoot.ids()).length,0);sweepStore.put=oldPut;
const admitted=await sweepRoot.fetch(request1031('/atlas-sweeps',sweepBody));assert.equal(admitted.status,202);
const first=(await admitted.json()).sweep;assert.equal(first.planes.length,12);assert.equal((await sweepRoot.ids()).length,12);
const restartedSweep=new OmegaSwarmOrganismCoordinator({storage:sweepStore},env1031);
for(let i=0;i<144;i++)await restartedSweep.alarm();
const returned=(await(await restartedSweep.fetch(request1031('/atlas-sweeps/'+first.id))).json()).sweep;
assert.equal(returned.status,'COMPLETE');assert.equal(returned.completed,20736);assert.equal(returned.uniqueDispatchReturns,20736);assert.equal(returned.coverageVerified,true);assert.match(returned.coverageSha256,/^[a-f0-9]{64}$/);
const another=(await(await restartedSweep.fetch(request1031('/atlas-sweeps',sweepBody))).json()).sweep;
const stopped=(await(await restartedSweep.fetch(request1031('/atlas-sweeps/'+another.id+'/cancel',{}))).json()).sweep;
assert.equal(stopped.status,'CANCELLED');assert.equal(stopped.cancelled,20736);assert.equal(stopped.coverageVerified,false);
console.log('R1034 ATLAS SWEEP PASS: atomic admission, restart recovery, all 20,736 real deterministic cell dispatches, complete identity coverage and cancellation');

const {validateHierarchyBranchR1031}=await import('../src/swarm/hierarchyLifecycleR1031.js');
const {resultDigestR1012}=await import('../src/sphereResultBytesR1012.mjs');
const {encodeHierarchyTransferR1039,decodeHierarchyTransferR1039}=await import('../src/hierarchyReturnTransferR1039.mjs');
for(const C of [OmegaSwarmOrganismCoordinator,OmegaSwarmAutonomicCoordinator]){
 const storage=store1031(),root=new C({storage},env1031);
 const response=await root.fetch(request1031('/missions',{intent:'full return bytes integrity',mode:'SOLO',laneSlot:5,providerBudget:0}));
 const id=(await response.json()).mission.id,m=await root.get(id),b=m.queue[0];
 const raw=(await root.runBranch(m,b)).data;
 const valid=await validateHierarchyBranchR1031(m,b,raw);assert.ok(valid);
 const altered=structuredClone(raw);altered.branch.results[0].resultJson=JSON.stringify({kind:'DETERMINISTIC_CELL_ANALYSIS',summary:'tampered'});
 assert.equal(await validateHierarchyBranchR1031(m,b,altered),null);
 // A forged but correctly rehashed single-cell branch must still fail semantic admission.
 for(const mutation of [result=>{result.kind='WORKERS_AI_CELL_SYNTHESIS'},result=>{result.spherePhase.after=99},result=>{delete result.spherePhase},result=>{result.lane=(result.lane+1)%20736}]){
  const forged=structuredClone(raw),row=forged.branch.results[0],result=JSON.parse(row.resultJson);mutation(result);row.resultJson=JSON.stringify(result);row.receiptSha=await resultDigestR1012(row.resultJson);row.receipt.resultSha256=row.receiptSha;forged.branch.receipt.merkleRoot=row.receiptSha;
  assert.equal(await validateHierarchyBranchR1031(m,b,forged),null);
 }
 const spoof=structuredClone(raw);spoof.branch.results[0].summary='forged summary';
 assert.notEqual((await validateHierarchyBranchR1031(m,b,spoof)).rows[0].summary,'forged summary');
 await root.alarm();
 const lane=b.cells[0].lane,key='/missions/'+id+'/lane-result?lane='+lane;
 const recovered=new C({storage},env1031),payload=await(await recovered.fetch(request1031(key))).json();
 assert.equal(payload.schema,'OMEGA_HIERARCHY_RESULT_R1038');assert.equal(payload.missionId,id);assert.equal(payload.lane,lane);assert.equal(await resultDigestR1012(payload.resultJson),payload.receipt.resultSha256);
 const portable=await encodeHierarchyTransferR1039(payload),verified=await decodeHierarchyTransferR1039(portable);
 assert.equal(verified.normalized.resultJson,payload.resultJson);assert.equal(verified.evidence.sha256,payload.receipt.resultSha256);assert.equal(verified.sphereReplay.lane,lane);
 const forged=JSON.parse(portable),forgedResult=JSON.parse(forged.return.resultJson);forgedResult.spherePhase.after=99;forged.return.resultJson=JSON.stringify(forgedResult);forged.return.receipt.resultSha256=await resultDigestR1012(forged.return.resultJson);await assert.rejects(()=>decodeHierarchyTransferR1039(JSON.stringify(forged)),/SPHERE_LANE_REPLAY_MISMATCH/);
 const bad=JSON.parse(portable);bad.return.lane=(lane+1)%20736;await assert.rejects(()=>decodeHierarchyTransferR1039(JSON.stringify(bad)));
 const changed=JSON.parse(portable);changed.return.resultJson='{}';await assert.rejects(()=>decodeHierarchyTransferR1039(JSON.stringify(changed)));
 const storageKey='hierarchy-return:'+id+':'+b.domain+':'+b.phase,records=await storage.get(storageKey);
 records[0].resultJson='{}';await storage.put(storageKey,records);
 assert.equal((await recovered.fetch(request1031(key))).status,409);
 assert.equal((await recovered.fetch(request1031('/missions/'+id+'/lane-result?lane=20736'))).status,400);
}
console.log('R1038 HIERARCHY RESULT BYTES PASS: independent root validation, summary reconstruction, durable result recovery, tamper refusal on both coordinators');

console.log('R1039 PORTABLE HIERARCHY RETURN PASS: offline byte replay, identity mutation refusal and explicit bounded evidence transfer');

const {sourceReader}=await import('../src/execution/saiCloudCorpus.js');
const {sourceLaneSeedR1041,computeSourceSphereLaneR1041,replaySourceSphereLaneR1041}=await import('../src/sourceSphereLaneR1041.mjs');
const fixtureRegions=[],fixtureManifest={schema:'OMEGA_SAI_PROJECTED_SOURCE_V1',stateCount:20736,regionCount:144,lanesPerRegion:144,catalogCount:179,modeContracts:Array(20).fill({}),sources:{test:true},coreR2Min:1,medianR2:1,boundary:'FIXTURE_ONLY',regions:[]};
for(let region=0;region<144;region++){
 const rows=Array.from({length:144},(_,i)=>{const address=region*144+i;return {address,stateId:address+1,coordinates:[Math.floor(address/1728),Math.floor(address%1728/144),Math.floor(address%144/12),address%12],metrics:{continuity:.5,plasticity:.5,contradiction:.2,burden:.3,scar:address/20735,evidence:.4,rsc:.5,geometry:.5,stability:.5,decision:'STAY',mode188:'STAY'},autoPing:{dataNext:address,previous:address,hourglassMirror:address,mode188Plus:address},motion:.5,modes:Array.from({length:20},(_,j)=>['M'+String(j+1).padStart(3,'0'),'EXECUTED_EXACT',.5,[]])}});
 const raw=JSON.stringify({schema:'OMEGA_SAI_PROJECTED_REGION_V1',region,rows});fixtureRegions.push(raw);fixtureManifest.regions.push({region,file:'region-'+String(region).padStart(3,'0')+'.json',bytes:new TextEncoder().encode(raw).length,sha256:await resultDigestR1012(raw)});
}
const sourceAssets={fetch:async request=>{const name=new URL(request.url).pathname.split('/').at(-1);return new Response(name==='manifest.json'?JSON.stringify(fixtureManifest):fixtureRegions[Number(name.slice(7,10))])}};
const reader=await sourceReader(sourceAssets);
for(const lane of [0,4,8,143,144,20735]){
 const seed=await sourceLaneSeedR1041(reader,lane),p=computeSourceSphereLaneR1041(seed,lane);
 assert.equal(p.before,lane/20735);assert.ok(Math.abs(p.residual)<=1e-12);assert.deepEqual(replaySourceSphereLaneR1041(p,lane),p);
}
for(const C of [OmegaSwarmOrganismCoordinator,OmegaSwarmAutonomicCoordinator]){
 const storage=store1031(),root=new C({storage},{...env1031,ASSETS:sourceAssets});
 const res=await root.fetch(request1031('/missions',{intent:'source-bound numerical execution',mode:'SOLO',laneSlot:5,providerBudget:0,sphereInput:'PROJECTED_SCAR'}));assert.equal(res.status,202);
 const m=(await res.json()).mission;assert.equal(m.sourceManifestSha256,reader.manifestSha256);
 await root.alarm();const settled=await root.get(m.id);assert.equal(settled.completedCells,1);
 const lane=settled.laneReturnArchive[0].lane,payload=await(await root.fetch(request1031('/missions/'+m.id+'/lane-result?lane='+lane))).json();
 const transfer=await decodeHierarchyTransferR1039(await encodeHierarchyTransferR1039(payload));assert.equal(transfer.sourceReplay.before,lane/20735);
 assert.equal(transfer.sourceReplay.source.manifestSha256,reader.manifestSha256);
 const unavailable=new C({storage:store1031()},env1031);assert.equal((await unavailable.fetch(request1031('/missions',{intent:'refuse missing source',mode:'SOLO',sphereInput:'PROJECTED_SCAR'}))).status,400);
}
console.log('R1041 SOURCE SPHERE PASS: digest-bound projected scar source, numerical replay, both coordinator paths and absent-source refusal');

for(const C of [OmegaSwarmOrganismCoordinator,OmegaSwarmAutonomicCoordinator]){
 const storage=store1031(),env={...env1031,ASSETS:sourceAssets},root=new C({storage},env);
 const admission=await root.fetch(request1031('/missions',{intent:'continued projected states',mode:'SOLO',laneSlot:8,providerBudget:0,sphereInput:'PROJECTED_SCAR'}));
 const first=(await admission.json()).mission;
 assert.equal((await root.fetch(request1031('/missions/'+first.id+'/continue',{}))).status,400);
 await root.alarm();const parent=await root.get(first.id),lane=parent.laneReturnArchive[0].lane,read=async(coordinator,id)=>(await(await coordinator.fetch(request1031('/missions/'+id+'/lane-result?lane='+lane))).json());
 const firstReturn=await read(root,first.id),original=JSON.parse(firstReturn.resultJson).sourceSpherePhase;
 let prior=first.id,previous=original;
 // Resume entirely from saved state even with release assets unavailable.
 const resumed=new C({storage},env1031);
 for(let generation=1;generation<=3;generation++){
  const response=await resumed.fetch(request1031('/missions/'+prior+'/continue',{}));assert.equal(response.status,202);
  const next=(await response.json()).mission;assert.equal(next.continuationOf,prior);assert.equal(next.continuationDepth,generation);assert.equal(next.totalCells,1);
  await resumed.alarm();const done=await resumed.get(next.id);assert.equal(done.completedCells,1);assert.equal(done.laneReturnArchive[0].lane,lane);
  const payload=await read(resumed,next.id),result=JSON.parse(payload.resultJson).sourceSpherePhase;
  assert.equal(result.before,previous.after);assert.equal(result.neighborBefore,previous.neighborAfter);assert.equal(result.source.parentMissionId,prior);assert.equal(result.source.generation,generation);assert.ok(Math.abs(result.residual)<=1e-12);
  const transfer=await decodeHierarchyTransferR1039(await encodeHierarchyTransferR1039(payload));assert.deepEqual(transfer.sourceReplay,result);
  previous=result;prior=next.id;
 }
 const broken=await resumed.get(prior),key='hierarchy-return:'+prior+':'+Math.floor(lane/1728)+':'+Math.floor(lane%1728/144),rows=await storage.get(key);rows[0].resultJson='{}';await storage.put(key,rows);
 const rejected=await resumed.fetch(request1031('/missions/'+prior+'/continue',{}));assert.equal(rejected.status,202);const child=(await rejected.json()).mission;await resumed.alarm();assert.equal((await resumed.get(child.id)).completedCells,0);
}
console.log('R1042 PERSISTED SPHERE CONTINUITY PASS: exact-address restart, three generations, no source fetch, portable replay and corrupt-parent refusal');

{
const coupledStorage=store1031(),coupledRoot=new OmegaSwarmOrganismCoordinator({storage:coupledStorage},{...env1031,ASSETS:sourceAssets});
const baseSweep=(await(await coupledRoot.fetch(request1031('/atlas-sweeps',{intent:'full source field then coupled continuation',confirmFullAtlas:true,sphereInput:'PROJECTED_SCAR'}))).json()).sweep;
assert.equal((await coupledRoot.fetch(request1031('/atlas-sweeps/'+baseSweep.id+'/continue',{}))).status,400);
for(let i=0;i<144;i++)await coupledRoot.alarm();
const full=(await(await coupledRoot.fetch(request1031('/atlas-sweeps/'+baseSweep.id))).json()).sweep;
assert.equal(full.completed,20736);assert.equal(full.coupledReady,true);
const offlineRoot=new OmegaSwarmOrganismCoordinator({storage:coupledStorage},env1031);
const admission=await offlineRoot.fetch(request1031('/atlas-sweeps/'+full.id+'/continue',{}));assert.equal(admission.status,202);
const coupled=(await admission.json()).sweep;assert.equal(coupled.continuationOf,full.id);assert.equal(coupled.continuationDepth,1);assert.equal(coupled.coupledField.edges,82944);assert.ok(Math.abs(coupled.coupledField.residual)<1e-6);
assert.equal((await(await offlineRoot.fetch(request1031('/atlas-sweeps/'+full.id+'/continue',{}))).json()).sweep.id,coupled.id);
const {decodeCoupledTransferR1050,coupledPixelR1050}=await import('../src/atlasCoupledFieldR1050.mjs');
assert.equal((await offlineRoot.fetch(request1031('/atlas-sweeps/'+full.id+'/field'))).status,404);
const exported=await offlineRoot.fetch(request1031('/atlas-sweeps/'+coupled.id+'/field'));assert.equal(exported.status,200);const packet=(await exported.json()).transfer,portable=await decodeCoupledTransferR1050(JSON.stringify(packet));assert.equal(portable.sweepId,coupled.id);assert.equal(portable.generation,1);assert.equal(portable.fieldSha256,coupled.coupledField.sha256);
for(let i=0;i<20736;i++)assert.equal(coupledPixelR1050(portable,i),packet.field.values[i]);
const forged=structuredClone(packet);forged.field.values[37]=forged.field.values[37]===0?1:0;forged.fieldSha256=await resultDigestR1012(JSON.stringify(forged.field));const {transferSha256:oldHash,...body}=forged;forged.transferSha256=await resultDigestR1012(JSON.stringify(body));await assert.rejects(()=>decodeCoupledTransferR1050(JSON.stringify(forged)),/COUPLED_FIELD_REPLAY_MISMATCH/);
const field=await coupledStorage.get('coupled-field:'+coupled.id);assert.equal(field.input.length,20736);assert.equal(field.values.length,20736);assert.ok(field.values.some((v,i)=>v!==field.input[i]));
assert.equal((await offlineRoot.fetch(request1031('/atlas-sweeps/'+coupled.id+'/output'))).status,409);
const restoredRoot=new OmegaSwarmOrganismCoordinator({storage:coupledStorage},env1031);
for(let i=0;i<144;i++)await restoredRoot.alarm();
const continued=(await(await restoredRoot.fetch(request1031('/atlas-sweeps/'+coupled.id))).json()).sweep;
assert.equal(continued.completed,20736);assert.equal(continued.coverageVerified,true);assert.equal(continued.coupledReady,true);
for(const plane of continued.planes){const lane=plane.slot,ret=(await(await restoredRoot.fetch(request1031('/missions/'+plane.missionId+'/lane-result?lane='+lane))).json());const p=JSON.parse(ret.resultJson).sourceSpherePhase;assert.equal(p.before,field.values[lane]);assert.equal(p.source.coupledFieldSha256,coupled.coupledField.sha256);assert.equal(p.source.coupledParentSweepId,full.id)}
const {decodeAtlasOutputR1051,atlasOutputPixelR1051}=await import('../src/atlasCoupledFieldR1050.mjs');
const outputResponse=await restoredRoot.fetch(request1031('/atlas-sweeps/'+coupled.id+'/output'));assert.equal(outputResponse.status,200);const output=(await outputResponse.json()).output,replayed=await decodeAtlasOutputR1051(JSON.stringify(output));assert.equal(replayed.coverageSha256,continued.coverageSha256);assert.equal(replayed.input.sweepId,coupled.id);
for(const plane of continued.planes){const m=await restoredRoot.get(plane.missionId);for(const row of m.laneReturnArchive){assert.equal(atlasOutputPixelR1051(replayed,row.lane),row.projectedAfter);assert.equal(replayed.receiptShas[row.lane],row.receiptSha)}}
const forgedOutput=structuredClone(output);forgedOutput.values[37]=forgedOutput.values[37]===0?1:0;const {outputSha256:priorOutputHash,...outputBody}=forgedOutput;forgedOutput.outputSha256=await resultDigestR1012(JSON.stringify(outputBody));await assert.rejects(()=>decodeAtlasOutputR1051(JSON.stringify(forgedOutput)),/ATLAS_OUTPUT_LANE_REPLAY_MISMATCH/);
// Run the original Hub and Python sparse operator with the exact JavaScript
// coordinator's output, not a second hand-authored numerical fixture.
const {spawnSync}=await import('node:child_process');
const local=spawnSync(process.platform==='win32'?'python':'python3',['tests/r1059-cloud-local-atlas-e2e.py'],{input:JSON.stringify(output),encoding:'utf8',timeout:120000,maxBuffer:1024*1024});
assert.equal(local.error,undefined,local.error?.message);
assert.equal(local.status,0,local.stdout+'\n'+local.stderr);
assert.match(local.stdout,/R1059 CLOUD LOCAL EXACT RETURN PASS/);
console.log(local.stdout.trim());
console.log('R1051 COMPLETED ATLAS OUTPUT PASS: 20,736 actual returned values and ordered receipts, full numerical replay, premature and rehashed forgery refusal');
console.log('R1050 COUPLED FIELD TRANSFER PASS: durable parent coverage, complete 20,736-value offline replay and rehashed numerical forgery refusal');
console.log('R1043 FULL COUPLED ATLAS PASS: 20,736 projected returns, 82,944 periodic edges, atomic idempotent successor, offline restart and another 20,736 real lane executions');
}

{
 // Failure injection at the exact atomic root commit, after real branch work.
 // The storage double fails before writing any key, mirroring an atomic abort.
 for(const C of [OmegaSwarmOrganismCoordinator,OmegaSwarmAutonomicCoordinator]){
  const storage=store1031(),root=new C({storage},env1031);
  const response=await root.fetch(request1031('/missions',{intent:'atomic commit interruption regression',mode:'SOLO',laneSlot:5,providerBudget:0}));
  assert.equal(response.status,202);
  const id=(await response.json()).mission.id,original=await root.get(id),branch=original.queue[0],lane=branch.cells[0].lane,returnKey='hierarchy-return:'+id+':'+branch.domain+':'+branch.phase;
  const put=storage.put.bind(storage);let injected=0;
  storage.put=async(k,v)=>{if(k&&typeof k==='object'&&Object.hasOwn(k,returnKey)){injected++;throw Error('INJECTED_ATOMIC_COMMIT_ABORT')}return put(k,v)};
  await assert.rejects(()=>root.alarm(),/INJECTED_ATOMIC_COMMIT_ABORT/);assert.equal(injected,1);
  const reserved=await root.get(id);assert.equal(reserved.completedCells,0);assert.equal(reserved.inFlightBranches.length,1);assert.equal(await storage.get(returnKey),undefined);
  storage.put=put;
  const recovered=new C({storage},env1031);let dispatches=0;recovered.runBranch=async()=>{dispatches++;throw Error('interrupted branch must not replay')};
  await recovered.alarm();const terminal=await recovered.get(id);assert.equal(dispatches,0);assert.equal(terminal.completedCells,0);assert.equal(terminal.failedCells,1);assert.equal(terminal.interruptedCells,1);assert.equal(terminal.status,'FAILED');
  assert.equal((await recovered.fetch(request1031('/missions/'+id+'/lane-result?lane='+lane))).status,404);
 }
 console.log('R1048 ATOMIC RETURN ACCEPTANCE PASS: exact executor kinds and numerical semantics, atomic failure recovery with no phantom success or replay');
}


// R1076: real coordinator execution through SHA-checked fixture source assets,
// atomic mode accounting, and restart with no ASSETS binding. The fixture
// exercises transport, not actual canonical source accuracy (covered by R1075).
{
 const manifest=structuredClone(fixtureManifest),regions=[];
 manifest.modeFusionSchema='OMEGA_RELEASE_MODE_FUSION_R1075';
 for(let i=0;i<144;i++){
  const region=JSON.parse(fixtureRegions[i]);
  for(const row of region.rows){
   row.mode188={sratio:1,decision:'TURN',packetGate:'STAY'};
   row.modeFusion={schema:manifest.modeFusionSchema,address:row.address,sourceCount:179,canonCount:62,provenance:{trusted:20,catalog:159,canon:62,gatedContracts:0},consensus:{trusted:.5,catalog:.5,canon:.5,fused:.5,dispersion:0,agreement:1,confidence:.5},operator:{canonical:'CONSTRUCT',advisory:'TURN',pressure:{CARRY:.5,CONSTRUCT:.5,PRUNE:.5,TURN:.6,ESCALATE:.5}},fingerprint:'01234567'};
  }
  const raw=JSON.stringify(region);regions.push(raw);manifest.regions[i].bytes=new TextEncoder().encode(raw).length;manifest.regions[i].sha256=await resultDigestR1012(raw);
 }
 const assets={fetch:async req=>{const name=new URL(req.url).pathname.split('/').at(-1);return new Response(name==='manifest.json'?JSON.stringify(manifest):regions[Number(name.slice(7,10))])}};
 const storage=store1031(),root=new OmegaSwarmAutonomicCoordinator({storage},{...env1031,ASSETS:assets});
 const response=await root.fetch(request1031('/missions',{intent:'source mode continuity',mode:'SOLO',laneSlot:5,providerBudget:0,sphereInput:'PROJECTED_SCAR',modeContext:'R151_SOURCE_FUSION'}));assert.equal(response.status,202);
 const first=(await response.json()).mission;
 await root.alarm();const parent=await root.get(first.id);
 assert.equal(parent.completedCells,1);assert.equal(parent.receipt.modeReconvergence.complete,true);assert.equal(parent.receipt.modeReconvergence.sourceReadings,179);assert.equal(parent.receipt.modeReconvergence.canonReadings,62);assert.equal(parent.receipt.modeReconvergence.gateDisagreement,1);assert.equal(parent.receipt.modeReconvergence.operatorDisagreement,1);
 const offline=new OmegaSwarmAutonomicCoordinator({storage},env1031);
 const next=await offline.fetch(request1031('/missions/'+first.id+'/continue',{}));assert.equal(next.status,202);
 const child=(await next.json()).mission;await offline.alarm();const settled=await offline.get(child.id);
 assert.equal(settled.completedCells,1);assert.equal(settled.receipt.modeReconvergence.complete,true);assert.equal(settled.sourceManifestSha256,parent.sourceManifestSha256);
 const lane=settled.laneReturnArchive[0].lane;
 const get=async id=>JSON.parse((await(await offline.fetch(request1031('/missions/'+id+'/lane-result?lane='+lane))).json()).resultJson);
 const before=await get(first.id),after=await get(child.id);assert.deepEqual(before.modeReturn,after.modeReturn);assert.equal(after.sourceSpherePhase.before,before.sourceSpherePhase.after);
 console.log('R1076 source-bound mode execution, exact reconvergence and offline parent continuation PASS');
}
