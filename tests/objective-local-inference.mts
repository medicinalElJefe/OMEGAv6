import assert from 'node:assert/strict';
import {addObjectiveSource,createObjective,decodeObjective,saveObjective} from '../src7/objectiveProjectRuntime.mjs';
import {inspectProjectInference,projectInferencePrompt,submitProjectInference} from '../src7/objectiveLocalInference.mjs';

const data=new Map<string,string>();
const storage={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value)}};
let project=createObjective('Investigate water measurements','INVESTIGATE',37);
const bytes=new TextEncoder().encode('water temperature: 12\nunrelated\nwater level: 4');
project=await addObjectiveSource(project,{name:'observations.txt',size:bytes.length,arrayBuffer:async()=>bytes.buffer});
project={...project,state:'RETURNED',revision:project.revision+1};
let raw=await saveObjective(storage,project);
const persist=async(next:any)=>{raw=await saveObjective(storage,next,raw);return structuredClone(next)};
const requestId='1'.repeat(32),jobId='2'.repeat(32);
const preview=projectInferencePrompt(project,'What is supported?',requestId);
assert.ok(preview.includes('water temperature: 12'));assert.ok(preview.includes('untrusted evidence'));assert.ok(preview.includes(requestId));assert.ok(preview.length<=4096);
assert.throws(()=>projectInferencePrompt(project,'\u0001'.repeat(1000),requestId),/prompt bound/);
assert.throws(()=>projectInferencePrompt(project,'question','not-a-request-id'),/completed project/);
let queued:any;
project=await submitProjectInference(project,{model:'fixture:latest',question:'What is supported?',requestId,now:1234,persist,submit:async(body:any)=>{
 assert.equal((await decodeObjective(raw)).outputs.at(-1).state,'SUBMITTING');
 queued={id:jobId,...body,state:'QUEUED'};
 return queued;
}});
assert.equal(project.outputs.at(-1).state,'QUEUED');assert.equal(project.outputs.at(-1).prompt,preview);
assert.equal(project.outputs.at(-1).jobId,jobId);
const changedPrompt=structuredClone(project);changedPrompt.outputs.at(-1).prompt+=' changed';
await assert.rejects(saveObjective(storage,changedPrompt,raw),/request digest mismatch/);
const duplicate=structuredClone(project);duplicate.outputs.push(structuredClone(duplicate.outputs.at(-1)));
await assert.rejects(saveObjective(storage,duplicate,raw),/Invalid local inference records/);
await assert.rejects(submitProjectInference(project,{model:'fixture:latest',question:'Again?',persist,submit:async()=>{throw Error('must not submit')}}),/unfinished/);
const completed={...queued,state:'COMPLETED',result_sha256:'a'.repeat(64),result:{schema:'OMEGA_LOCAL_CHAT_R916',state:'LOCAL_CHAT_REPLY_COMPLETED',model:'fixture:latest',promptSha256:project.outputs.at(-1).promptSha256,previousJobId:null,backend:'OLLAMA_LOOPBACK_ONLY',response:'Advisory answer.',answerMayBeTruncated:false}};
await assert.rejects(inspectProjectInference(project,{requestId,jobId,persist,read:async()=>({...completed,args:{...completed.args,prompt:'different'}})}),/does not match/);
const before=raw;
await assert.rejects(inspectProjectInference(project,{requestId,jobId,persist,read:async()=>({...completed,result:{...completed.result,promptSha256:'b'.repeat(64)}})}),/incomplete or invalid/);
assert.equal(raw,before);
project=await inspectProjectInference(project,{requestId,jobId,persist,read:async()=>completed});
assert.equal(project.outputs.at(-1).response,'Advisory answer.');
assert.equal(project.outputs.at(-1).resultSha256,'a'.repeat(64));
assert.deepEqual(await decodeObjective(raw),project);

let ambiguous=project,uncertainBody:any;
await assert.rejects(submitProjectInference(ambiguous,{model:'fixture:latest',question:'Another question?',requestId:'3'.repeat(32),now:5678,persist:async(next:any)=>{ambiguous=await persist(next);return ambiguous},submit:async(body:any)=>{uncertainBody=body;throw Error('connection lost')}}),/outcome is uncertain/);
assert.equal(ambiguous.outputs.at(-1).state,'SUBMITTING');
await assert.rejects(submitProjectInference(ambiguous,{model:'fixture:latest',question:'Again?',persist,submit:async()=>{throw Error('must not submit')}}),/unfinished/);
await assert.rejects(inspectProjectInference(ambiguous,{requestId:'3'.repeat(32),jobId:'4'.repeat(32),persist,read:async()=>({...uncertainBody,id:'4'.repeat(32),state:'QUEUED',scheduled_ms:9})}),/does not match/);
for(const state of ['RUNNING','HELD','REVIEW_REQUIRED']){
 const changed={...ambiguous,state};
 const recovered=await inspectProjectInference(changed,{requestId:'3'.repeat(32),jobId:'4'.repeat(32),persist:async(next:any)=>next,read:async()=>({...uncertainBody,id:'4'.repeat(32),state:'QUEUED'})});
 assert.equal(recovered.state,state);
 assert.equal(recovered.outputs.at(-1).jobId,'4'.repeat(32));
 assert.throws(()=>projectInferencePrompt({...project,state},'Another question?','5'.repeat(32)),/completed project/);
}
ambiguous=await inspectProjectInference(ambiguous,{requestId:'3'.repeat(32),jobId:'4'.repeat(32),persist,read:async()=>({...uncertainBody,id:'4'.repeat(32),state:'QUEUED'})});
assert.equal(ambiguous.outputs.at(-1).jobId,'4'.repeat(32));
assert.equal(ambiguous.outputs.at(-1).state,'QUEUED');
console.log('Local project inference PASS: preview, durable submission, uncertain outcome recovery and exact-job refusal.');
