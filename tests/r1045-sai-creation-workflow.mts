import assert from 'node:assert/strict';
import {zipSync,unzipSync} from 'fflate';
import {pointFromAddress,svgSource} from '../src7/workspaces/CreationDesignStudioR881';
import {byteReceiptR881,dodecaShellPointR988} from '../src/system/creationCanonR881.mjs';
import {prepareCreationProjectR1045,readCreationHandoffR1045,executeCreationWorkflowR1045,verifyCreationBundleR1045} from '../src/system/creationWorkflowR1045.mjs';
const map=()=>{const m=new Map<string,string>();return {getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>void m.set(k,v),removeItem:(k:string)=>void m.delete(k)}};
const storage=map(),session=map(),address=37,record={address,stateId:address+1,metrics:{continuity:.8,plasticity:.6,contradiction:.1,burden:.4,evidence:.6,scar:.2,rsc:.4,geometry:.5,stability:.7}};
const opts={objective:'Recursive shell engraving and SOMA sonification',mode:'dodecahedron',spiral:true};
await prepareCreationProjectR1045(storage,session,record,opts);
await assert.rejects(()=>readCreationHandoffR1045(storage,session,()=>({...record,stateId:1})));
const preview=await readCreationHandoffR1045(storage,session,()=>record,{consume:false});assert.equal(preview.address,address);assert.deepEqual(await readCreationHandoffR1045(storage,session,()=>record,{consume:false}),preview);
const scene=await readCreationHandoffR1045(storage,session,()=>record);assert.equal(scene.address,address);assert.deepEqual(scene,preview);assert.equal(await readCreationHandoffR1045(storage,session,()=>record),null);
await assert.rejects(()=>prepareCreationProjectR1045(storage,session,null,opts),/SOURCE_PACKET_IDENTITY/);
const points=Array.from({length:20736},(_,i)=>dodecaShellPointR988(i)),options={scene,record,points,renderSvg:svgSource};
const result=await executeCreationWorkflowR1045(options);
assert.equal(await verifyCreationBundleR1045(unzipSync(zipSync(result.files,{level:1})),result.manifest),true);
assert.equal(result.manifest.stages.length,6);assert.equal(result.manifest.audio.frames,132300);assert.ok(result.manifest.audio.peak>0);
const bad={...result.files,'sonification.wav':result.files['sonification.wav'].slice()};bad['sonification.wav'][100]^=1;await assert.rejects(()=>verifyCreationBundleR1045(bad,result.manifest));
await assert.rejects(()=>executeCreationWorkflowR1045({...options,renderSvg:undefined}),/RENDERER_REQUIRED/);
const controller=new AbortController();controller.abort();await assert.rejects(()=>executeCreationWorkflowR1045({...options,signal:controller.signal}),/CANCELLED/);
const forgedManifest=structuredClone(result.manifest),forgedFiles={...result.files,'sonification.wav':bad['sonification.wav']};
const forgedReceipt=await byteReceiptR881(forgedFiles['sonification.wav']);forgedManifest.artifacts.find(r=>r.name==='sonification.wav').sha256=forgedReceipt.sha256;forgedFiles['manifest.json']=new TextEncoder().encode(JSON.stringify(forgedManifest));
await assert.rejects(()=>verifyCreationBundleR1045(forgedFiles,forgedManifest),/AUDIO_REPLAY_MISMATCH/);
const badPoints=points.slice();badPoints[0]={...badPoints[0],rowId:1};await assert.rejects(()=>executeCreationWorkflowR1045({...options,points:badPoints}),/GEOMETRY_ADDRESS/);
const tess=await executeCreationWorkflowR1045({...options,scene:{...scene,mode:'tessellation',spiral:false},points:Array.from({length:20736},(_,i)=>pointFromAddress(i))});assert.equal(tess.manifest.artifacts.some(r=>r.name==='shells.obj'),false);
console.log('R1045 SAI CREATION WORKFLOW PASS: exact source handoff, existing renderer, all 20,736 coordinates, material invariance, original SOMA PCM, ZIP byte replay and cancellation/refusal');

const {landscapeSamplesR1055,landscapeSvgR1055,LANDSCAPE_MODES_R1055,landscapeAddressR1055}=await import('../src/system/landscapeRepresentationR1055.mjs');
const landscape=landscapeSamplesR1055(22);assert.equal(landscape.length,20736);
const kinds=new Set(landscape.map(p=>p.object));for(const id of ['mirror','water','rock','vegetation','sky','sun','ground'])assert.ok(kinds.has(id),'missing '+id);
assert.ok(landscape.some(p=>p.object==='mirror'&&p.reflected!==null));assert.ok(landscape.filter(p=>p.object==='mirror').every(p=>p.rgb[0]===p.rgb[1]&&p.rgb[1]===p.rgb[2]));
assert.equal(landscapeAddressR1055(999,659,1000,660),20735);assert.equal(landscapeAddressR1055(0,0,1000,660),0);
for(const mode of LANDSCAPE_MODES_R1055){
 const plain=landscapeSvgR1055(landscape,mode,22,'#5fcecb',false,0),colored=landscapeSvgR1055(landscape,mode,22,'#5fcecb',true,127);
 assert.equal(plain.replace(/(fill|stroke)="#[0-9a-f]{6}"/g,'$1="#material"'),colored.replace(/(fill|stroke)="#[0-9a-f]{6}"/g,'$1="#material"'));
 if(mode==='landscape-spiral'){assert.equal((plain.match(/<path /g)||[]).length,1);const d=plain.match(/<path d="([^"]+)"/)[1];assert.equal((d.match(/M/g)||[]).length,1);assert.equal((d.match(/L/g)||[]).length,20735)}
 else assert.equal((plain.match(/data-row="/g)||[]).length,20736);
}
const sceneLandscape={...scene,mode:'landscape-microspiral',spiral:true,materialPhase:127};
const returned=await executeCreationWorkflowR1045({...options,scene:sceneLandscape,points:landscape});assert.ok(await verifyCreationBundleR1045(unzipSync(zipSync(returned.files,{level:1})),returned.manifest));
const alteredSvg={...returned.files,'composition.svg':new TextEncoder().encode(new TextDecoder().decode(returned.files['composition.svg']).replace('data-row="0"','data-row="1"'))},alteredManifest=structuredClone(returned.manifest);alteredManifest.artifacts.find(a=>a.name==='composition.svg').sha256=(await byteReceiptR881(alteredSvg['composition.svg'])).sha256;alteredSvg['manifest.json']=new TextEncoder().encode(JSON.stringify(alteredManifest));await assert.rejects(()=>verifyCreationBundleR1045(alteredSvg,alteredManifest),/LANDSCAPE_BUNDLE_REPLAY_MISMATCH/);
console.log('R1055 LANDSCAPE PASS: same 20,736 perspective rays, reflected grayscale, five media, continuous path, exact retained output replay');

const {defaultLandscapeEditsR1056,validateLandscapeEditsR1056,encodeStudioProjectR977,decodeStudioProjectR977}=await import('../src/system/creationCanonR881.mjs');
const defaults=defaultLandscapeEditsR1056();
assert.deepEqual(landscapeSamplesR1055(22,defaults),landscape);
const edits=validateLandscapeEditsR1056({...defaults,mirrorX:-.55,mirrorRadius:.63,sunX:.25,waterWidth:1.12,cameraHeight:2.45});
assert.throws(()=>validateLandscapeEditsR1056({...edits,mirrorRadius:2}),/EDIT_BOUND/);
assert.throws(()=>validateLandscapeEditsR1056({...edits,arbitrary:'ignored'}),/EDIT_SCHEMA/);
const editedScene={...sceneLandscape,mode:'landscape-engraving',landscape:edits};
const projectBytes=await encodeStudioProjectR977(editedScene);
const decoded=await decodeStudioProjectR977(projectBytes);assert.deepEqual(decoded.landscape,edits);
assert.ok(!(await decodeStudioProjectR977(await encodeStudioProjectR977(sceneLandscape))).landscape);
await assert.rejects(()=>encodeStudioProjectR977({...scene,landscape:edits}),/EDIT_MODE_MISMATCH/);
const editedPoints=landscapeSamplesR1055(22,edits);assert.notDeepEqual(editedPoints,landscape);
assert.ok(editedPoints.some((p,i)=>p.object==='mirror'&&landscape[i].object!=='mirror'));
assert.ok(editedPoints.filter(p=>p.object==='mirror').every(p=>p.rgb[0]===p.rgb[1]&&p.rgb[1]===p.rgb[2]));
await assert.rejects(()=>executeCreationWorkflowR1045({...options,scene:editedScene,points:landscape}),/LANDSCAPE_RAY_REPLAY_MISMATCH/);
const editedReturn=await executeCreationWorkflowR1045({...options,scene:editedScene,points:editedPoints});
assert.ok(await verifyCreationBundleR1045(unzipSync(zipSync(editedReturn.files,{level:1})),editedReturn.manifest));
console.log('R1056 EDITABLE WORLD PASS: default byte-compatible rays, bounded editable geometry, exact project and retained return, stale geometry refused');

for(let i=0;i<editedReturn.manifest.stages.length;i++){
 const forged=structuredClone(editedReturn.manifest);forged.stages[i].receipt='a'.repeat(64);
 const files={...editedReturn.files,'manifest.json':new TextEncoder().encode(JSON.stringify(forged))};
 await assert.rejects(()=>verifyCreationBundleR1045(files,forged),/CREATION_STAGE_RECEIPT_MISMATCH/);
}
const wrongRoute=structuredClone(editedReturn.manifest);wrongRoute.route=[];
await assert.rejects(()=>verifyCreationBundleR1045({...editedReturn.files,'manifest.json':new TextEncoder().encode(JSON.stringify(wrongRoute))},wrongRoute),/CREATION_ROUTE_REPLAY_MISMATCH/);
console.log('R1057 RETURN RECEIPTS PASS: all six stage hashes independently reconstructed, route tamper refused, material continuity preserved');


// Consolidation acceptance: run actual embedded source through the existing
// mode evaluator, creation handoff, retained return and editable reopen.
// The packaged numerical projection is not raw workbook or empirical proof.
{
 const {initCorpusPack,corpusState,evaluateCorpusModes}=await import('../src/corpusRuntime');
 const {chartSourceModeFieldR979}=await import('../src/sourceBackedModeRuntimeR21');
 const {restoreCreationProjectR1049}=await import('../src/system/creationWorkflowR1045.mjs');
 await initCorpusPack();
 const source=corpusState(37),chart=chartSourceModeFieldR979(37,1)[0],catalog=evaluateCorpusModes(source);
 assert.equal(source.address,chart.address);
 assert.equal(source.stateId,chart.stateId);
 assert.equal(catalog.count,179);
 assert.equal(catalog.results.length,179);
 assert.equal(catalog.stay+catalog.turn+catalog.escalate,179);
 assert.equal(chart.modes.length,20);
 for(const row of chart.modes){
  if(row.state==='GATED_MISSING_INPUTS')assert.equal(row.value,null);
 }
 const persistent=map(),handoff=map();
 await prepareCreationProjectR1045(persistent,handoff,source,{objective:'Original projected source: shell engraving and SOMA return',mode:'dodecahedron',spiral:true});
 const originalScene=await readCreationHandoffR1045(persistent,handoff,corpusState);
 assert.equal(originalScene.address,source.address);
 const returned=await executeCreationWorkflowR1045({scene:originalScene,record:source,points,renderSvg:svgSource});
 const archived=unzipSync(zipSync(returned.files,{level:1}));
 assert.equal(await verifyCreationBundleR1045(archived,returned.manifest),true);
 assert.equal(returned.manifest.stages.length,6);
 const restoredStorage=map(),restoredSession=map();
 await restoreCreationProjectR1049(restoredStorage,restoredSession,archived,returned.manifest,corpusState);
 const reopened=await readCreationHandoffR1045(restoredStorage,restoredSession,corpusState);
 assert.equal(reopened.address,originalScene.address);
 assert.equal(reopened.mode,originalScene.mode);
 assert.equal(reopened.prompt,originalScene.prompt);
 assert.notEqual(reopened.project,originalScene.project);
 await assert.rejects(()=>restoreCreationProjectR1049(map(),map(),archived,returned.manifest,a=>{
  const row=corpusState(a);return {...row,metrics:{...row.metrics,scar:row.metrics.scar+1}};
 }),/CREATION_REOPEN_SOURCE_CHANGED/);
 console.log('CONSOLIDATION SOURCE TO CREATION PASS: actual embedded corpus, 179 catalog scores and 20 source contracts kept distinct, six-stage original creation return, ZIP verification, editable reopen and source drift refusal');
}
