// Portable byte-consistent return context, not authenticated provenance or scientific truth.
import {parseCellId} from './swarm/swarmCoreR121.js';
import {resultDigestR1012} from './sphereResultBytesR1012.mjs';
import {replaySphereLaneR1040} from './sphereLaneExecutionR1040.mjs';
import {replaySourceSphereLaneR1041} from './sourceSphereLaneR1041.mjs';
export const MAX_RETURN_TRANSFER_R1039=100000;
const missionPattern=/^(?:org|auto|organism)_[a-f0-9-]{36}$/;
const kinds={DETERMINISTIC:'DETERMINISTIC_CELL_ANALYSIS',WORKERS_AI:'WORKERS_AI_CELL_SYNTHESIS',GENESIS:'GENESIS_MACHINE',OPTICAL_CHAIN:'OPTICAL_MACHINE_CHAIN'};
export async function verifyHierarchyReturnR1039(d){
 const a=parseCellId(d?.cellId),r=d?.receipt;
 if(d?.schema!=='OMEGA_HIERARCHY_RESULT_R1038'||d.ok!==true||d.canonicalMutation!==false||!missionPattern.test(d.missionId)||!Number.isInteger(d.lane)||d.lane<0||d.lane>=20736||!a||a.id!==d.cellId||a.index!==d.index||Math.floor(d.lane/12)!==d.index||!Object.hasOwn(kinds,d.executor)||r?.schema!=='OMEGA_SWARM_CELL_RECEIPT_R121'||r.canonicalMutation!==false||r.missionId!==d.missionId||r.taskId!==d.missionId+':'+d.index||r.cellId!==d.cellId||r.index!==d.index||r.lane!==d.lane||r.executor!==d.executor||typeof d.resultJson!=='string'||new TextEncoder().encode(d.resultJson).length>65536||!/^[a-f0-9]{64}$/.test(r.resultSha256||''))throw Error('Return identity or bounds invalid');
 let result;try{result=JSON.parse(d.resultJson)}catch{throw Error('Return JSON invalid')}
 if(result?.kind!==kinds[d.executor]||result.ok===false||await resultDigestR1012(d.resultJson)!==r.resultSha256)throw Error('Return payload or digest mismatch');
 if(d.executor==='DETERMINISTIC'&&result.lane!==d.lane)throw Error('Deterministic payload lane mismatch');
 const sphereReplay=result.spherePhase===undefined?null:replaySphereLaneR1040(result.spherePhase,d.lane);
 const sourceReplay=result.sourceSpherePhase===undefined?null:replaySourceSphereLaneR1041(result.sourceSpherePhase,d.lane);
 if(sourceReplay&&d.executor!=='DETERMINISTIC')throw Error('Unexpected source phase authority');
 if(sphereReplay&&d.executor!=='DETERMINISTIC')throw Error('Unexpected SPHERE computation authority');
 const normalized={schema:d.schema,ok:true,missionId:d.missionId,lane:d.lane,cellId:d.cellId,index:d.index,executor:d.executor,receipt:{schema:r.schema,missionId:r.missionId,taskId:r.taskId,cellId:r.cellId,index:r.index,lane:r.lane,executor:r.executor,resultSha256:r.resultSha256,canonicalMutation:false},resultJson:d.resultJson,authority:'HASH_VERIFIED_EXECUTION_RETURN_NOT_CANON',canonicalMutation:false};
 const evidence={id:'return-'+d.missionId+'-'+d.lane,type:'HIERARCHY_EXECUTION_RETURN',sha256:r.resultSha256,source:d.missionId,summary:('Lane '+d.lane+' / '+d.executor+': '+String(result.summary||result.truthBoundary||result.kind)+(sourceReplay?' | Replayed projected scar generation '+(sourceReplay.source.generation??0)+' '+sourceReplay.before+' → '+sourceReplay.after+'; source manifest '+sourceReplay.source.manifestSha256+' (origin not authenticated)':sphereReplay?' | Replayed synthetic SPHERE phase '+sphereReplay.phase+' before '+sphereReplay.before+' after '+sphereReplay.after+' residual '+sphereReplay.residual:'')).slice(0,900),authority:'OPERATOR_SUPPLIED_BYTE_VERIFIED_RETURN_ORIGIN_NOT_AUTHENTICATED'};
 return {normalized,evidence,sphereReplay,sourceReplay};
}
export async function encodeHierarchyTransferR1039(d){
 const v=await verifyHierarchyReturnR1039(d);
 return JSON.stringify({schema:'OMEGA_HIERARCHY_TRANSFER_R1039',return:v.normalized,canonicalMutation:false});
}
export async function decodeHierarchyTransferR1039(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_RETURN_TRANSFER_R1039)throw Error('Transfer exceeds bounded import size');
 let d;try{d=JSON.parse(raw)}catch{throw Error('Invalid transfer JSON')}
 if(d?.schema!=='OMEGA_HIERARCHY_TRANSFER_R1039'||d.canonicalMutation!==false)throw Error('Transfer schema refused');
 return verifyHierarchyReturnR1039(d.return);
}
