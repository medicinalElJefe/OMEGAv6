import assert from 'node:assert/strict';
import {rowIdR881,coordinatesR881,antipodeR881,turnR881,cycleR881,gateR881,statePacketR881,scopedScoreR881,verifyLedgerSplitR881,atlasR881,byteReceiptR881,disclosureR881,decisionBandR884,typedScarR884,compareFormulasR884,canonicalStateR884,domainShiftR884,PHASES,REGULATION_NAMES,LENS_NAMES,MOTIFS,adjacencyR884,coordinateRouteR884,spanningParentR884,validateSymbolRegistryR884} from '../src/system/creationCanonR881.mjs';
import {creationStudioApiR881} from '../src/system/creationStudioApiR881.mjs';
for(let n=0;n<20736;n++){
 const c=coordinatesR881(n);
 assert.equal(rowIdR881(c),n,'reversible address');
 assert.equal(antipodeR881(antipodeR881(n)),n,'antipode involution');
 assert.equal(turnR881(n,12),n,'T12 closure');
 assert.equal(turnR881(turnR881(n,5),7),n,'T12 composition');
}
let edgeCount=0;
for(let id=1;id<20736;id++){
 const parent=spanningParentR884(id);
 assert.ok(Number.isInteger(parent)&&parent>=0&&parent<id);
 assert.ok(adjacencyR884(id).some(n=>n.rowId===parent));
 edgeCount++;
}
assert.equal(spanningParentR884(0),null);assert.equal(edgeCount,20735);
assert.equal(adjacencyR884(0).length,4);
assert.equal(adjacencyR884(rowIdR881({d:6,p:6,r:6,l:6})).length,8);
const route=coordinateRouteR884(0,20735);
assert.equal(route.rowIds[0],0);assert.equal(route.rowIds.at(-1),20735);assert.equal(route.edgeCount,44);
for(let i=1;i<route.rowIds.length;i++)assert.ok(adjacencyR884(route.rowIds[i-1]).some(n=>n.rowId===route.rowIds[i]));
assert.deepEqual(PHASES,['Declare','Drive','Explore','Sustain','Measure','Boundary','Release','Shift','Refine','Hold','Reframe','Seal']);
assert.deepEqual(MOTIFS,['Observe','Define','Couple','Prune','Close']);
assert.equal(REGULATION_NAMES[0],'Collapse');
assert.equal(REGULATION_NAMES[11],'Regenerative');
assert.equal(LENS_NAMES[11],'Observability');
assert.equal(canonicalStateR884(0).sourceExcelRowID,1);
assert.equal(canonicalStateR884(0).domain,'Sense');
assert.equal(canonicalStateR884(0).nextAction,'Declare');
assert.equal(canonicalStateR884(rowIdR881({d:12,p:12,r:12,l:12})).nextAction,'Seal');
assert.equal(turnR881(0,1),144,'T12 acts on source Phase coordinate');
assert.equal(domainShiftR884(0,1),1728,'Domain shift is distinct from phase turn');
assert.equal(canonicalStateR884(rowIdR881({d:1,p:8,r:1,l:1})).dialConstraint,'REDISTRIBUTE_FIRST');
assert.deepEqual(cycleR881(27,24),{step:27,active_steps:24,skipped:3,phase:'Declare',phaseIndex:0,microLoop188:24});
assert.equal(gateR881({id:'ORION_GATE',verified:true,proofReceipt:'forged'}).state,'HOLD_RULE_SOURCE_NEEDED');
assert.equal(gateR881({id:'R170'}).state,'POLICY_BLOCKED_BRANCH_HELD');
assert.equal(gateR881({id:'CF-N0001'}).state,'OPEN_CANDIDATE');
assert.equal(gateR881({id:'unknown'}).state,'HOLD_EVIDENCE_REQUIRED');
assert.equal(scopedScoreR881({variant:'S_dec',version:'v1',value:2}).scopeLocked,true);
assert.equal(scopedScoreR881({variant:'universal',version:'v1',value:2}).ok,false);
assert.equal(scopedScoreR881({variant:'S_orion',version:'',value:2}).ok,false);
assert.equal(verifyLedgerSplitR881(null).state,'SOURCE_LEDGER_BYTES_REQUIRED');
assert.equal(verifyLedgerSplitR881([{id:'x',tier:'DERIVED_OR_SCOPED'},{id:'x',tier:'DERIVED_OR_SCOPED'}]).ok,false);
assert.equal(verifyLedgerSplitR881([{id:'x',tier:'DERIVED_OR_SCOPED'}]).ok,false);
const packet={time:'2026-11-19T01:00:00Z',units:'m',frame_id:'WGS84_LOCAL_ENU',O_observer:'declared',sigma_orientation:-1,theta_bearing:0,version:'R881',provenance:'DER',step:25,active_steps:23,address:20735};
assert.equal(statePacketR881(packet).ok,true);assert.equal(statePacketR881({...packet,active_steps:26}).ok,false);
assert.equal(statePacketR881({...packet,provenance:'MAGIC'}).ok,false);
const disc=disclosureR881();assert.equal(disc.sourceReported.total,7655);assert.equal(disc.nativePcAccepted,false);
assert.equal(atlasR881(0).dimension_20736_is_physical_claim,false);
const receipt=await byteReceiptR881('hello');
assert.equal(receipt.byteSize,5);assert.equal(receipt.sha256,'2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824');
let response=await creationStudioApiR881(new Request('https://test.invalid/api/creation-studio/atlas?row=20735'));
assert.equal(response.status,200);assert.equal((await response.json()).record.rowId,20735);
response=await creationStudioApiR881(new Request('https://test.invalid/api/creation-studio/atlas?row=20736'));
assert.equal(response.status,400);
response=await creationStudioApiR881(new Request('https://test.invalid/api/creation-studio/disclosure',{method:'POST'}));
assert.equal(response.status,405);
response=await creationStudioApiR881(new Request('https://test.invalid/api/creation-studio/gate?id=ORION_GATE'));
assert.equal((await response.json()).result.state,'HOLD_RULE_SOURCE_NEEDED');
assert.equal(await creationStudioApiR881(new Request('https://test.invalid/api/other')),null);

const fakeReceipt={sha256:'a'.repeat(64)};
assert.equal(validateSymbolRegistryR884(null,fakeReceipt).state,'SOURCE_SYMBOL_REGISTRY_REQUIRED');
const nsSymbols=Array.from({length:41},(_,i)=>({namespace:'N'+Math.floor(i/4),symbol:'S'+i,alias:i%3===0?'Shared Display Name':'Alias '+i}));
assert.equal(validateSymbolRegistryR884(nsSymbols,fakeReceipt).state,'SOURCE_STRUCTURALLY_VALIDATED');
assert.equal(validateSymbolRegistryR884([...nsSymbols.slice(0,40),nsSymbols[0]],fakeReceipt).state,'SYMBOL_COLLISION_HELD');
assert.equal(validateSymbolRegistryR884(nsSymbols.slice(0,40),fakeReceipt).state,'REGISTRY_CARDINALITY_MISMATCH_HELD');
assert.equal(decisionBandR884(scopedScoreR881({variant:'S_orion',version:'v1',value:2}),{variant:'S_orion',version:'v1',low:.7,high:2}).state,'HOLD_RULE_SOURCE_NEEDED');
const sd=scopedScoreR881({variant:'S_dec',version:'R0054_TEST',value:1.2});
const band={variant:'S_dec',version:'R0054_TEST',low:.8,high:2};
assert.equal(decisionBandR884(sd,band).decision,'TURN');
assert.equal(decisionBandR884({...sd,value:.8},band).decision,'ESCALATE');
assert.equal(decisionBandR884({...sd,value:2},band).decision,'STAY');
assert.equal(decisionBandR884(sd,{...band,version:'DIFFERENT'}).state,'SCORE_OR_RULE_SCOPE_MISMATCH_HELD');
assert.equal(decisionBandR884(sd,{...band,low:2,high:2}).state,'INVALID_TURN_BAND');
let turnCount=0;for(let i=0;i<=2000;i++){
 const v=i/1000;const decision=decisionBandR884({...sd,value:v},band);
 if(decision.decision==='TURN')turnCount++;
}
assert.equal(turnCount,1199,'R0054 2001-point interval contains 1.199 model units (exclusive endpoints)');
const scar=typedScarR884({harm_scar:.4,learn_scar:.2,units:'relative',version:'R0061_TEST',source:'DECLARED_FIXTURE'});
assert.equal(scar.ok,true);assert.equal(scar.netScore,'NOT_DEFINED_WITHOUT_VERSIONED_RULE');
assert.equal(typedScarR884({harm_scar:-1,learn_scar:1,units:'relative',version:'v',source:'s'}).ok,false);
const eq=compareFormulasR884([1,2,3],[1+1e-8,2,3],{versionLeft:'a',versionRight:'b'});
assert.equal(eq.allEquivalent,true);assert.equal(eq.passCount,3);
assert.equal(compareFormulasR884([1,2],[1,2.1],{versionLeft:'a',versionRight:'b'}).allEquivalent,false);
assert.equal(compareFormulasR884([1],[NaN],{versionLeft:'a',versionRight:'b'}).state,'NONFINITE_FORMULA_VALUE');
console.log('R881 PASS: all 20736 reversible addresses and antipodes, turn composition, clocks, 7 score scopes, R237/R170/Orion/TIT holds, source split refusal, SHA-256 receipts, Worker API');

const {listStudioProjectsR1025,readStudioAssetsR1025,STUDIO_ASSET_MAX_BYTES_R1025}=await import('../src/system/creationCanonR881.mjs');
const keys1025=['omega.r881.project.Zeta','omega.r881.project.Alpha','unrelated','omega.r881.project.','omega.r881.project.'+'x'.repeat(257)];
assert.deepEqual(listStudioProjectsR1025({length:keys1025.length,key:i=>keys1025[i]}),['Alpha','Zeta']);
const file1025={name:'sample.txt',size:5,arrayBuffer:async()=>new TextEncoder().encode('hello').buffer};
assert.deepEqual(await readStudioAssetsR1025([file1025],0),[{name:'sample.txt',sha256:receipt.sha256,byteSize:5,proofTier:'OBS',source:'USER_SELECTED_FILE'}]);
await assert.rejects(()=>readStudioAssetsR1025([file1025],1024),/inventory limit/);
await assert.rejects(()=>readStudioAssetsR1025([{...file1025,size:STUDIO_ASSET_MAX_BYTES_R1025+1,arrayBuffer:async()=>{throw Error('must not read')}}],0),/64 MiB/);
await assert.rejects(()=>readStudioAssetsR1025([{...file1025,size:6}],0),/length changed/);
await assert.rejects(()=>readStudioAssetsR1025([file1025,{...file1025,arrayBuffer:async()=>{throw Error('read refused')}}],0),/read refused/);
console.log('R1025 PASS: existing project directory discovery, bounded atomic asset checksums, oversize and failed-read refusal.');

const {landscapeSamplesR1055,landscapeGeometryR1103,landscapeSvgR1055,landscapeAddressR1055}=await import('../src/system/landscapeRepresentationR1055.mjs');
const samples1103=landscapeSamplesR1055(22), geometry1103=landscapeGeometryR1103(samples1103);
assert.equal(geometry1103.length,20736);
let area1103=0;
for(const g of geometry1103){
 assert.equal(landscapeAddressR1055(g.x,g.y,1000,660),g.rowId);
 assert.ok(Math.abs(Math.hypot(g.tx,g.ty)-1)<1e-12);
 assert.equal(g.triangles.length,2);
 for(const [a,b,c] of g.triangles){
  const area=((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2;
  assert.ok(area>0);area1103+=area;
 }
}
assert.ok(Math.abs(area1103-660000)<1e-5);
for(const mode of ['landscape-tessellation','landscape-engraving']){
 const svg=landscapeSvgR1055(samples1103,mode,22,'#5fcecb');
 assert.equal((svg.match(/data-row="/g)||[]).length,20736);
 assert.ok(!svg.includes('NaN'));
 assert.equal(svg,landscapeSvgR1055(samples1103,mode,22,'#5fcecb'));
 if(mode==='landscape-tessellation')assert.equal((svg.match(/<path /g)||[]).length,41472);
}
assert.throws(()=>landscapeGeometryR1103([]),/BOUND/);
console.log('R1103 source geometry: 20736 address centers, 41472 positive-area triangles covering the exact viewport, unit tangent vectors and deterministic SVG.');
