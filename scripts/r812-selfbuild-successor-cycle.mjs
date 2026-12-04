import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {evaluateSuccessorCycleR535} from '../src/system/selfBuildSuccessorAdmissionR535.js';
import {verifySuccessorSourcesR542} from '../src/system/selfBuildSourceBytesProofR542.js';

export const R812_SCHEMA='OMEGA_GOVERNED_SUCCESSOR_CYCLE_R812';
const digestR1097=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
// This measures advancement of verified proposal evidence, not source execution.
// Each dependency is resolved from the retained frontier, and only the newly
// verified source capsule contributes to the next commitment.
function measureSuccessorSequenceR1097(priorState,manifest,source,admission){
 const retained=new Set(priorState.admittedSourceCapsules);
 const genesis={intent:'EXTEND_VERIFIED_SUCCESSOR_PROPOSAL',predecessorGeneration:priorState.generation,admittedIds:[...retained],canonicalMutation:false};
 let head=digestR1097(genesis),verifiedBytes=0;
 const steps=[];
 for(const id of admission.executionOrder){
  const capsule=manifest.capsules.find(c=>c.id===id),proof=source.checked.find(p=>p.capsuleId===id);
  if(!proof||!Number.isSafeInteger(proof.sourceBytes)||proof.sourceBytes<0||retained.has(id)||capsule.prerequisites.some(p=>!retained.has(p)))throw Error('R1097_SUCCESSOR_FRONTIER_INVALID');
  const before={resolvedCapsules:retained.size,verifiedNewSourceBytes:verifiedBytes};
  retained.add(id);verifiedBytes+=proof.sourceBytes;
  const body={intent:'RESOLVE_NEXT_SOURCE_VERIFIED_CAPSULE',capsuleId:id,target:proof.target,dependencies:[...capsule.prerequisites],sourceSha256:proof.actualSha256,previousHash:head,before,after:{resolvedCapsules:retained.size,verifiedNewSourceBytes:verifiedBytes},capsuleDelta:1,sourceByteDelta:proof.sourceBytes};
  head=digestR1097(body);steps.push({...body,stepSha256:head});
 }
 return {schema:'OMEGA_MEASURED_SUCCESSOR_SEQUENCE_R1097',genesis,genesisSha256:digestR1097(genesis),steps,head,verifiedNewSourceBytes:verifiedBytes,verifiedNewCapsules:steps.length,sourceExecutionClaimed:false,sourceMutationAuthorized:false,canonicalMutation:false,productionAdmissionAuthorized:false};
}
/** Prepare a new bounded candidate cycle. Does not mutate the prior state or admit source. */
export function prepareSuccessorCycleR812({priorState,manifest,root=process.cwd()}){
 const bytes=verifySuccessorSourcesR542(manifest,{root});
 const admission=evaluateSuccessorCycleR535({priorState,capsules:manifest?.capsules,sourceProofs:manifest?.sourceProofs,deploymentProof:manifest?.deploymentProof});
 const reasons=[...bytes.reasons,...admission.reasons];
 // A manifest-supplied deploymentProof is a claim, not an independently checked GitHub/Worker receipt.
 // Never issue a pipeline-ready decision from self-asserted production evidence.
 const sourceReady=bytes.valid&&admission.status==='READY_FOR_SEPARATE_GOVERNED_REVIEW';
 const measuredSequence=sourceReady?measureSuccessorSequenceR1097(priorState,manifest,bytes,admission):null;
 const ready=false; // Source-only evaluation cannot authorize promotion.
 const cycle=ready?{
  schema:R812_SCHEMA,revision:'R812',active:true,generation:0,maxAutonomousGenerations:manifest.capsules.length,
  currentCapsuleId:null,admittedSourceCapsules:[],receipts:[],
  predecessor:{schema:priorState.schema||null,generation:priorState.generation,admittedSourceCapsules:[...priorState.admittedSourceCapsules],productionSha:manifest.deploymentProof.exactPromotedSha},
  roadmap:admission.executionOrder.map(id=>{
   const capsule=manifest.capsules.find(c=>c.id===id);
   const proof=bytes.checked.find(p=>p.capsuleId===id);
   return{id,title:String(capsule.title||id),target:capsule.target,prerequisites:[...capsule.prerequisites],sourceSha256:proof.actualSha256,risk:'REVIEW_REQUIRED'};
  }),
  sourceMutationAuthorized:false,canonicalAdmission:false,productionAdmissionAuthorized:false,
  requiresR245GeneratorExtension:true,requiresR503WorkerAdmission:true,requiresR164ResidualGate:true
 }:null;
 return{schema:R812_SCHEMA,status:sourceReady?'SOURCE_VERIFIED_AWAITING_INDEPENDENT_PRODUCTION_PROOF':'HELD',reasons:sourceReady?[...reasons,'INDEPENDENT_PRODUCTION_PROOF_REQUIRED']:reasons,sourceProof:bytes,admission,measuredSequence,cycle};
}

/** Only a trusted external verifier may authorize the successor proposal.
 * The verifier must independently query the exact GitHub production run and live
 * deployment; values copied from the candidate manifest are never evidence. */
export async function verifyAndPrepareSuccessorCycleR812({priorState,manifest,root=process.cwd(),verifyProduction}){
 const source=prepareSuccessorCycleR812({priorState,manifest,root});
 if(source.status!=='SOURCE_VERIFIED_AWAITING_INDEPENDENT_PRODUCTION_PROOF')return source;
 if(typeof verifyProduction!=='function')return source;
 let proof;
 try{proof=await verifyProduction({expectedSha:manifest.deploymentProof.exactPromotedSha})}
 catch{return{...source,status:'HELD',reasons:[...source.reasons,'INDEPENDENT_PRODUCTION_QUERY_FAILED']}}
 const sha=manifest.deploymentProof.exactPromotedSha;
 const verified=proof?.verified===true&&proof?.source==='GITHUB_CI_AND_LIVE_WORKER'&&
  proof?.exactPromotedSha===sha&&proof?.liveRuntimeSha===sha&&
  proof?.productionBrowserVerified===true&&proof?.githubRunConclusion==='success'&&
  typeof proof?.githubRunId==='number'&&Number.isSafeInteger(proof.githubRunId)&&proof.githubRunId>0;
 if(!verified)return{...source,status:'HELD',reasons:[...source.reasons,'INDEPENDENT_PRODUCTION_PROOF_INVALID']};
 const admission=source.admission;
 const cycle={
  schema:R812_SCHEMA,revision:'R812',active:false,generation:0,maxAutonomousGenerations:manifest.capsules.length,
  currentCapsuleId:null,admittedSourceCapsules:[],receipts:[],
  predecessor:{schema:priorState.schema||null,generation:priorState.generation,admittedSourceCapsules:[...priorState.admittedSourceCapsules],productionSha:sha,githubRunId:proof.githubRunId},
  roadmap:admission.executionOrder.map(id=>{
   const capsule=manifest.capsules.find(c=>c.id===id);
   const row=source.sourceProof.checked.find(p=>p.capsuleId===id);
   return{id,title:String(capsule.title||id),target:capsule.target,prerequisites:[...capsule.prerequisites],sourceSha256:row.actualSha256,risk:'REVIEW_REQUIRED'};
  }),
  sourceMutationAuthorized:false,canonicalAdmission:false,productionAdmissionAuthorized:false,
  requiresR245GeneratorExtension:true,requiresR503WorkerAdmission:true,requiresR164ResidualGate:true
 };
 return{...source,status:'VERIFIED_FOR_SEPARATE_GOVERNED_REVIEW',reasons:[],cycle:{...cycle,measuredSequence:source.measuredSequence},independentProductionProof:{source:proof.source,exactPromotedSha:sha,liveRuntimeSha:proof.liveRuntimeSha,productionBrowserVerified:true,githubRunConclusion:'success',githubRunId:proof.githubRunId}};
}

export function writeSuccessorProposalR812({priorState,manifest,root=process.cwd(),output}){
 const result=prepareSuccessorCycleR812({priorState,manifest,root});
 if(!result.cycle)return result;
 if(!output)throw Error('Explicit output path required');
 const target=path.resolve(output),trusted=path.resolve(root);
 if(!target.startsWith(trusted+path.sep))throw Error('Output must remain inside checkout');
 if(fs.existsSync(target))throw Error('Refusing to overwrite an existing successor proposal');
 fs.mkdirSync(path.dirname(target),{recursive:true});
 fs.writeFileSync(target,JSON.stringify(result.cycle,null,2)+'\n',{flag:'wx'});
 return result;
}

if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(new URL(import.meta.url).pathname)){
 const [manifestPath,outputPath]=process.argv.slice(2);
 if(!manifestPath||!outputPath)throw Error('Usage: node scripts/r812-selfbuild-successor-cycle.mjs manifest.json proposal.json');
 const root=process.cwd();
 const priorState=JSON.parse(fs.readFileSync('public/omega-r170-selfbuild-state.json','utf8'));
 const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
 const result=writeSuccessorProposalR812({priorState,manifest,root,output:outputPath});
 console.log(JSON.stringify({status:result.status,reasons:result.reasons,output:result.cycle?outputPath:null}));
 if(!result.cycle)process.exitCode=2;
}
