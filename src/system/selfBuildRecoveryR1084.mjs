import {capsuleBodyR245} from './governedSelfBuildContractR245.js';
import {hashText} from './portableSha256.mjs';
export const R1084_RECOVERY_SCHEMA='OMEGA_SELFBUILD_SOURCE_RECOVERY_R1084';
export const R1084_TARGETS=Object.freeze({
 SG001:'src/generated/selfbuildR170/workflowCapacityModelR170.ts',
 SG002:'src/generated/selfbuildR170/deploymentConvergenceReceiptR170.ts',
 SG003:'src/generated/selfbuildR170/residualReadOnlyProjectionR170.ts',
 SG004:'src/generated/selfbuildR170/candidateProofReceiptR170.ts',
 SG005:'src/generated/selfbuildR170/currentCapabilityProjectionR170.ts'
});
// Source continuity is distinct from promotion, production acceptance and Canon admission.
// Observations must come from the current checkout or the exact immutable repository tree.
export function auditSelfBuildRecoveryR1084(state,observations){
 const roadmap=state?.roadmap,admitted=state?.admittedSourceCapsules;
 if(!Array.isArray(roadmap)||!Array.isArray(admitted)||!(observations instanceof Map)||roadmap.length>64)throw Error('R1084 invalid recovery inputs');
 const issues=[],byId=new Map(),targets=new Set(),historical=new Set(admitted);
 if(historical.size!==admitted.length)issues.push('DUPLICATE_HISTORICAL_ADMISSION');
 for(const c of roadmap){
  if(!c||typeof c.id!=='string'||byId.has(c.id)||targets.has(c.target)||!Object.hasOwn(R1084_TARGETS,c.id)||R1084_TARGETS[c.id]!==c.target||!Array.isArray(c.prerequisites)||new Set(c.prerequisites).size!==c.prerequisites.length){issues.push('INVALID_CAPSULE_IDENTITY:'+String(c?.id));continue}
  byId.set(c.id,c);targets.add(c.target);
 }
 for(const id of historical)if(!byId.has(id))issues.push('UNKNOWN_HISTORICAL_ADMISSION:'+id);
 if(state.currentCapsuleId&&!byId.has(state.currentCapsuleId))issues.push('UNKNOWN_CURRENT_CAPSULE');
 const order=[],visiting=new Set(),visited=new Set();
 function visit(id){
  if(visited.has(id))return;
  if(visiting.has(id)){issues.push('DEPENDENCY_CYCLE:'+id);return}
  const c=byId.get(id);if(!c){issues.push('MISSING_DEPENDENCY:'+id);return}
  visiting.add(id);for(const d of c.prerequisites)visit(d);visiting.delete(id);visited.add(id);order.push(id);
 }
 for(const id of byId.keys())visit(id);
 const rows=[],effective=new Set();
 for(const id of order){
  const c=byId.get(id),o=observations.get(c.target),expected=capsuleBodyR245(id);
  const status=o?.status==='MISSING'?'MISSING':o?.status==='READ'&&typeof o.text==='string'?(o.text===expected?'EXACT':'DRIFT'):'UNAVAILABLE';
  const missingDependencies=c.prerequisites.filter(d=>!effective.has(d)),admittedBefore=historical.has(id);
  let disposition;
  if(status==='EXACT'&&admittedBefore&&missingDependencies.length===0){disposition='RECOVERED_ADMITTED_SOURCE';effective.add(id)}
  else if(status==='EXACT')disposition='PRESENT_REQUIRES_SOURCE_REVIEW';
  else if(status==='MISSING'&&!admittedBefore)disposition=missingDependencies.length?'WAITING_FOR_PREREQUISITES':'MISSING_READY_FOR_EXISTING_GENERATOR';
  else disposition='SOURCE_RECOVERY_REQUIRED';
  if(disposition==='SOURCE_RECOVERY_REQUIRED'||disposition==='PRESENT_REQUIRES_SOURCE_REVIEW')issues.push(disposition+':'+id);
  if(admittedBefore&&missingDependencies.length)issues.push('ADMITTED_DEPENDENCY_NOT_RECOVERED:'+id);
  rows.push({id,target:c.target,status,disposition,historicalAdmission:admittedBefore,dependencies:[...c.prerequisites],missingDependencies,expectedSha256:hashText(expected),observedSha256:o?.status==='READ'&&typeof o.text==='string'?hashText(o.text):null});
 }
 const ready=rows.filter(r=>r.disposition==='MISSING_READY_FOR_EXISTING_GENERATOR').map(r=>r.id);
 return {schema:R1084_RECOVERY_SCHEMA,state:issues.length?'HELD_SOURCE_RECOVERY':'SOURCE_CONTINUITY_CHECKED',issues:[...new Set(issues)],rows,ready,dependencyOrder:order,effectiveAdmitted:[...effective],historicalAdmissions:[...historical],canonicalAdmission:false,productionAdmission:false,sourceMutationAuthorized:false};
}
export function reconcileSelfBuildRecoveryR1084(state,observations){
 const next=structuredClone(state),recovery=auditSelfBuildRecoveryR1084(state,observations);
 // Historical receipts and admissions are never promoted or erased by a file observation.
 // Clear a stale pointer only if already admitted AND source/dependencies are recovered.
 if(recovery.state==='SOURCE_CONTINUITY_CHECKED'&&recovery.effectiveAdmitted.includes(next.currentCapsuleId))next.currentCapsuleId=null;
 return {...next,recoveryR1084:recovery};
}
