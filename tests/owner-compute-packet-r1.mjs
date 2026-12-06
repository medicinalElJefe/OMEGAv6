import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto,createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto});
import {deriveOwnerTensor,makeOwnerTensorRequest,verifyOwnerComputePacket,canonicalOwnerJSON,OWNER_COMPUTE_PACKET} from '../src/execution/ownerComputePacketR1.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
const input={seeds:[{cell:0,lane:0,mass:4096},{cell:20735,lane:20735,mass:8192},{cell:37,lane:73,mass:12288}],steps:4,cell_axis:0,lane_axis:1};
async function fixture(){
 const requestText=makeOwnerTensorRequest(input,'a'.repeat(32));
 const result=await deriveOwnerTensor(input),digest=sha(canonicalOwnerJSON(result));
 const receipt={schema:'OMEGA_OWNER_PORTAL_RETURN_R1',id:'a'.repeat(32),request_sha256:sha(requestText),operation:'HUB_TENSOR_STEP',state:'COMPLETED',elapsed_ns:1000000,canonical_mutation:false,external_action:false,result:{state:'HUB_TENSOR_REPLAY_MATCH',hubJobId:'b'.repeat(32),hubResultSha256:digest,result,replay:{expected:digest,observed:digest},canonicalMutation:false,physicalPcAccepted:false,gpuComputeProven:false}};
 return {schema:OWNER_COMPUTE_PACKET,requestText,receiptText:JSON.stringify(receipt)};
}
test('Independent closed-form R902 reproduces boundary wrap and known full-state digest',async()=>{
 const x=await deriveOwnerTensor(input);
 assert.equal(x.fullStateSha256,'55b2d687b01aac3be133b5d11314c5dc64bd43867b086d6657a894d0c61c0dee');
 assert.equal(x.activeComponents,45);assert.equal(x.activeCells,15);assert.equal(x.totalMassAfter,24576);
 assert.deepEqual(x.audit.map(a=>a.activeComponents),[9,18,30,45]);
});
test('Maximum admitted input exact digest and mass',async()=>{
 const x=await deriveOwnerTensor({seeds:Array.from({length:128},(_,i)=>({cell:i*163%20736,lane:(i*271+73)%20736,mass:65536*(i+1)})),steps:8,cell_axis:2,lane_axis:3});
 assert.equal(x.fullStateSha256,'1f5fb589b242776653db67b55d3c9dc3ca190c335aa1b2e2f3b568817cbac885');
 assert.equal(x.activeComponents,5760);assert.equal(x.activeCells,1152);assert.equal(x.totalMassAfter,541065216);
});
test('Portable result replays and preserves evidence authority',async()=>{
 const x=await verifyOwnerComputePacket(JSON.stringify(await fixture()));
 assert.equal(x.state,'INDEPENDENT_COMPUTATIONAL_REPLAY_MATCH');
 assert.equal(x.authenticatedOrigin,false);assert.equal(x.canonicalMutation,false);assert.equal(x.gpuComputeProven,false);
});
test('Changed exact request bytes are rejected',async()=>{
 const p=await fixture();p.requestText+=' ';
 await assert.rejects(()=>verifyOwnerComputePacket(JSON.stringify(p)),/digest mismatch/);
});
test('Forged self-consistent receipt digest cannot replace independent computation',async()=>{
 const p=await fixture(),r=JSON.parse(p.receiptText);r.result.result.preview[0].mass++;
 const d=sha(canonicalOwnerJSON(r.result.result));r.result.hubResultSha256=d;r.result.replay={expected:d,observed:d};p.receiptText=JSON.stringify(r);
 await assert.rejects(()=>verifyOwnerComputePacket(JSON.stringify(p)),/independent full computational replay mismatch/i);
});
test('Held, GPU-promoted, duplicate-origin and invalid numeric claims are not admitted',async()=>{
 const p=await fixture(),r=JSON.parse(p.receiptText);r.state='HELD';p.receiptText=JSON.stringify(r);
 await assert.rejects(()=>verifyOwnerComputePacket(JSON.stringify(p)),/scope invalid/);
 const g=await fixture(),v=JSON.parse(g.receiptText);v.result.gpuComputeProven=true;g.receiptText=JSON.stringify(v);
 await assert.rejects(()=>verifyOwnerComputePacket(JSON.stringify(g)),/scope invalid/);
 assert.throws(()=>makeOwnerTensorRequest({...input,steps:9},'a'.repeat(32)));
 assert.throws(()=>makeOwnerTensorRequest({...input,seeds:[{cell:20736,lane:0,mass:4096}]},'a'.repeat(32)));
 assert.throws(()=>makeOwnerTensorRequest({...input,seeds:[{cell:0,lane:0,mass:1}]},'a'.repeat(32)));
});
test('Duplicate seed coordinates aggregate exactly and zero-step preserves input',async()=>{
 const x=await deriveOwnerTensor({seeds:[{cell:20735,lane:20735,mass:7},{cell:20735,lane:20735,mass:5}],steps:0,cell_axis:0,lane_axis:0});
 assert.equal(x.activeComponents,1);assert.equal(x.totalMassAfter,12);assert.deepEqual(x.preview,[{cell:20735,lane:20735,mass:12}]);assert.deepEqual(x.audit,[]);
});
test('Existing workspace mounts the actual editor and importer for both compute and SAI',()=>{
 const s=readFileSync(new URL('../src7/workspaces/DevelopmentComputeWorkspaceR444.tsx',import.meta.url),'utf8');
 const ui=readFileSync(new URL('../src7/workspaces/OwnerComputeContinuityR1.tsx',import.meta.url),'utf8');
 assert.ok(s.includes('<OwnerComputeContinuityR1/>'));assert.ok(ui.includes('verifyOwnerComputePacket(text)'));assert.ok(ui.includes('makeOwnerTensorRequest(JSON.parse(input),id)'));
});
