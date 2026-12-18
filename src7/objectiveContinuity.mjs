// Gateway project continuity. Operates on existing objective records, not a
// second job queue, Canon, model, or storage authority.
import {classifyHostReturnR728} from '../src/hybridHostProofScopeR728.mjs';
export const LANES = ['INVESTIGATE','UNDERSTAND','CREATE','BUILD','AUTOMATE'];
export const LANE_LABELS = {
 INVESTIGATE:'Investigate evidence', UNDERSTAND:'Understand results',
 CREATE:'Create production assets', BUILD:'Build and test software',
 AUTOMATE:'Run local work'
};
export function continuationState(project) {
 if (!project) return {allowed:false, reason:'Open a project first.'};
 if (project.state !== 'RETURNED' || !project.outputs?.length)
  return {allowed:false, reason:'Resolve the current project before starting a dependent stage.'};
 if(project.outputs.some(o=>o.kind==='SAI_RUN'&&(o.state!=='VERIFIED'||o.result?.runId!==o.id||o.result?.executorId!=='WORKERS_AI'||!(/^[a-f0-9]{64}$/.test(o.result?.resultFingerprint||'')))))
  return {allowed:false, reason:'Retrieve the existing cloud synthesis before continuing.'};
 if(project.outputs.some(o=>o.kind==='LOCAL_JOB'&&o.returnedState!=='COMPLETED'))
  return {allowed:false, reason:'Retrieve the exact completed local job first.'};
 if(project.outputs.some(o=>o.kind==='HOST_JOB'&&o.hostReturn?.scope!=='BUILD_TEST_RETURNED'&&o.hostReturn?.scope!=='BUILD_TEST_PACKAGE_RETURNED'))
  return {allowed:false, reason:'A verified build and test return is required.'};
 return {allowed:true,reason:'Retain the original record and carry its sources into a new stage.'};
}
export function suggestContinuation(project) {
 const has = kind=>project.outputs?.some(o=>o.kind===kind);
 if(has('REPORT')&&!has('CREATION'))return 'CREATE';
 if(has('CREATION'))return 'BUILD';
 if(has('HOST_JOB'))return 'AUTOMATE';
 if(has('LOCAL_JOB'))return 'UNDERSTAND';
 return 'INVESTIGATE';
}
export async function contentDigest(value) {
 const bytes=new TextEncoder().encode(JSON.stringify(value));
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
// Family links are observational: a changed/missing parent is not silently
// certified. A later parent revision remains distinct from the cited snapshot.
export async function projectFamily(current, directory) {
 const byId=new Map(directory.map(p=>[p.id,p]));
 byId.set(current.id,current);
 const family=new Set([current.id]);
 let cursor=current;
 while(cursor.parent?.id&&!family.has(cursor.parent.id)&&byId.has(cursor.parent.id)){
  family.add(cursor.parent.id);cursor=byId.get(cursor.parent.id);
 }
 let added=true;
 while(added){added=false;for(const p of byId.values())if(p.parent?.id&&family.has(p.parent.id)&&!family.has(p.id)){family.add(p.id);added=true;}}
 const rows=[];
 for(const id of family){
  const p=byId.get(id),parent=p.parent,found=parent&&byId.get(parent.id);
  let link='ROOT';
  if(parent)link=!found?'PARENT_NOT_LOCAL':found.revision!==parent.revision?'PARENT_REVISION_CHANGED':await contentDigest(found)===parent.sha256?'EXACT_PARENT':'PARENT_DIGEST_MISMATCH';
  rows.push({id:p.id,objective:p.objective,kind:p.kind,state:p.state,revision:p.revision,createdAt:p.createdAt,link,sourceCount:p.sources.length,outputCount:p.outputs.length});
 }
 return rows.sort((a,b)=>String(a.createdAt).localeCompare(String(b.createdAt))||a.id.localeCompare(b.id));
}
// Only a live, correlated return can be attached. The digest records observed
// bytes; it does not establish installed software or experimental truth.
export async function attachHostReturn(output, job) {
 if(output?.kind!=='HOST_JOB'||!job||job.id!==output.jobId||job.targetDeviceId!==output.deviceId)throw Error('Host job identity mismatch.');
 const status=String(job.status||'').toUpperCase();
 if(!['COMPLETE','DONE','FAILED','CANCELLED'].includes(status))throw Error('Host work is not terminal.');
 const classification=classifyHostReturnR728(job);
 const proofs=Array.isArray(job.returnPacket?.stepProofs)?job.returnPacket.stepProofs:[];
 if(proofs.length>128)throw Error('Host proof bound exceeded; inspect original host history.');
 const packet={status,scope:classification.scope,observed:classification.observed,failed:classification.failed,
  proofCount:proofs.length,sha256:await contentDigest(job),resultFingerprint:String(job.returnPacket?.resultFingerprint||'').slice(0,256),
  installationProved:false,canonicalMutation:false};
 return {output:{...output,hostReturn:packet},state:classification.projectVerified?'RETURNED':'HELD'};
}
// A portable record can supply sources only, never portable authorization or
// execution receipts. In-flight records cannot be imported as ready work.
export async function createSourceContinuation(parent,kind,objective,createObjective) {
 if(!LANES.includes(kind)||!['READY','RETURNED'].includes(parent.state)||(parent.state==='READY'&&(parent.outputs.length||parent.plan))||(parent.state==='RETURNED'&&!continuationState(parent).allowed))throw Error('Only an untouched draft or resolved source project can be continued.');
 if(typeof objective!=='string'||!objective.trim()||objective.length>1200)throw Error('Describe the new stage.');
 const next=createObjective(objective,kind,parent.address);
 return {...next,sources:structuredClone(parent.sources),parent:{id:parent.id,revision:parent.revision,sha256:await contentDigest(parent)}};
}
