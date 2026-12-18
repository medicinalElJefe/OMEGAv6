import assert from 'node:assert/strict';
import {test} from 'node:test';
import {continuationState,suggestContinuation,projectFamily,contentDigest,attachHostReturn,createSourceContinuation} from '../src7/objectiveContinuity.mjs';
const root={id:'root',revision:3,kind:'INVESTIGATE',state:'RETURNED',objective:'Sources',createdAt:'2026-12-17T00:00:00Z',address:36,sources:[{name:'sample',text:'source'}],outputs:[{kind:'REPORT'}]};
const fresh=(objective,kind,address)=>({id:'new',objective,kind,address,state:'READY',sources:[],outputs:[],revision:0,createdAt:'2026-12-17T01:00:00Z'});
test('source-only continuation retains address, bytes and exact parent not outputs',async()=>{
 const child=await createSourceContinuation(root,'BUILD','Build',fresh);
 assert.equal(child.address,36);assert.deepEqual(child.sources,root.sources);assert.notEqual(child.sources,root.sources);
 assert.deepEqual(child.outputs,[]);assert.equal(child.state,'READY');assert.equal(child.parent.sha256,await contentDigest(root));
});
test('all five lanes are available',async()=>{for(const kind of ['INVESTIGATE','UNDERSTAND','CREATE','BUILD','AUTOMATE'])assert.equal((await createSourceContinuation(root,kind,'New',fresh)).kind,kind)});
test('unsettled local, cloud and host jobs cannot be replayed',async()=>{
 for(const state of ['RUNNING','QUEUED','REVIEW_REQUIRED','HELD'])await assert.rejects(createSourceContinuation({...root,state},'BUILD','Build',fresh));
 for(const output of [{kind:'LOCAL_JOB',returnedState:'RUNNING'},{kind:'SAI_RUN',state:'AUTHORIZED'},{kind:'HOST_JOB'}]){
  assert.equal(continuationState({...root,outputs:[output]}).allowed,false);
  await assert.rejects(createSourceContinuation({...root,outputs:[output]},'BUILD','Build',fresh));
 }
});
test('no imported active plan disguised as ready',async()=>{await assert.rejects(createSourceContinuation({...root,state:'READY',outputs:[],plan:{}},'CREATE','New',fresh))});
test('family exact revision, updated revision, missing parent, digest mismatch',async()=>{
 const child=await createSourceContinuation(root,'CREATE','Art',fresh);
 assert.equal((await projectFamily(child,[root])).find(x=>x.id==='new').link,'EXACT_PARENT');
 assert.equal((await projectFamily(child,[{...root,revision:4}])).find(x=>x.id==='new').link,'PARENT_REVISION_CHANGED');
 assert.equal((await projectFamily(child,[]))[0].link,'PARENT_NOT_LOCAL');
 assert.equal((await projectFamily(child,[{...root,objective:'Changed'}])).find(x=>x.id==='new').link,'PARENT_DIGEST_MISMATCH');
});
test('family discovers siblings and unrelated projects excluded',async()=>{
 const child=await createSourceContinuation(root,'CREATE','Art',fresh);
 const sibling={...child,id:'other'};
 const rows=await projectFamily(child,[root,sibling,{...root,id:'unrelated'}]);
 assert.deepEqual(new Set(rows.map(r=>r.id)),new Set(['root','new','other']));
});
test('host identity, live state and health-only return fail closed',async()=>{
 const output={kind:'HOST_JOB',jobId:'job',deviceId:'device'};
 const job={id:'job',targetDeviceId:'device',status:'COMPLETE',returnPacket:{stepProofs:[{op:'DESKTOP_HEALTH',ok:true}]}};
 await assert.rejects(attachHostReturn(output,{...job,id:'wrong'}));await assert.rejects(attachHostReturn(output,{...job,status:'RUNNING'}));
 const health=await attachHostReturn(output,job);assert.equal(health.state,'HELD');assert.equal(health.output.hostReturn.scope,'HOST_HEALTH_RETURNED');
});
test('actual build/test/package proof classified without installation promotion',async()=>{
 const output={kind:'HOST_JOB',jobId:'job',deviceId:'device'};
 const job={id:'job',targetDeviceId:'device',status:'COMPLETE',returnPacket:{stepProofs:['BUILD','TEST','PACKAGE'].map(op=>({op,ok:true}))}};
 const got=await attachHostReturn(output,job);assert.equal(got.state,'RETURNED');assert.equal(got.output.hostReturn.scope,'BUILD_TEST_PACKAGE_RETURNED');assert.equal(got.output.hostReturn.installationProved,false);assert.equal(got.output.hostReturn.sha256,await contentDigest(job));
 assert.equal(continuationState({...root,outputs:[got.output]}).allowed,true);
 assert.equal((await attachHostReturn(output,{...job,returnPacket:{stepProofs:[{op:'BUILD',ok:true},{op:'TEST',ok:false}]}})).state,'HELD');
});
test('recommendation is advisory and follows actual returned work',()=>{assert.equal(suggestContinuation(root),'CREATE');assert.equal(suggestContinuation({...root,outputs:[{kind:'CREATION'}]}),'BUILD');assert.equal(suggestContinuation({...root,outputs:[{kind:'HOST_JOB'}]}),'AUTOMATE');});
test('cloud receipt requires verified identity and executor',()=>{
 const run={kind:'SAI_RUN',id:'run',state:'VERIFIED',result:{runId:'run',executorId:'WORKERS_AI',resultFingerprint:'a'.repeat(64)}};
 assert.equal(continuationState({...root,outputs:[run]}).allowed,true);
 assert.equal(continuationState({...root,outputs:[{...run,state:'FAILED'}]}).allowed,false);
 assert.equal(continuationState({...root,outputs:[{...run,result:{...run.result,runId:'other'}}]}).allowed,false);
});
test('unchanged ready draft may be transferred but cannot transfer authorizations',async()=>{
 const child=await createSourceContinuation({...root,state:'READY',outputs:[]},'CREATE','New work',fresh);
 assert.deepEqual(child.outputs,[]);assert.equal(child.state,'READY');
});
test('native objective format: retain verified source bytes through actual encode/decode and CAS storage',async()=>{
 const {createObjective,addObjectiveSource,saveObjective,decodeObjective,readObjectives}=await import('../src7/objectiveProjectRuntime.mjs');
 const m=new Map(),storage={get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
 let draft=createObjective('Source investigation','INVESTIGATE',188);
 const raw=new TextEncoder().encode('Verified source bytes');
 draft=await addObjectiveSource(draft,{name:'source.txt',size:raw.length,arrayBuffer:async()=>raw.buffer});
 const envelope=await saveObjective(storage,draft);
 const verified=await decodeObjective(envelope);
 const child=await createSourceContinuation(verified,'BUILD','Build a new project stage',createObjective);
 const saved=await saveObjective(storage,child);
 const restored=await decodeObjective(saved);
 assert.equal(restored.parent.sha256,await contentDigest(verified));assert.equal(restored.address,188);
 assert.deepEqual(restored.sources,verified.sources);assert.deepEqual(restored.outputs,[]);
 assert.equal((await readObjectives(storage)).projects.length,2);
 assert.equal((await projectFamily(restored,[verified])).find(x=>x.id===restored.id).link,'EXACT_PARENT');
 await assert.rejects(saveObjective(storage,child,null),/changed/);
});
