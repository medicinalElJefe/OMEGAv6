import {initCorpusPack,meta,value} from './corpusPack';
import {corpusState} from './corpusRuntime';
import {compileAllModesTruthFusionR151} from './allModesTruthFusionR151';
import {validateModeBuildR1083} from './sourceConceptionR1083.mjs';
import {compileRelationalFieldR1091} from './system/relationalFieldTransportR1091.mjs';
import {hashText} from './system/portableSha256.mjs';
export async function relationalFieldCatalogR1091(){
 await initCorpusPack();
 return meta().models.map((m:any)=>({name:String(m.f),residual:Number(m.res),r2:Number(m.r2)})) as {name:string;residual:number;r2:number}[];
}
export async function sourceFieldTransportR1091(name:string,groupSize:number){
 const catalog=await relationalFieldCatalogR1091(),descriptor=catalog.find(m=>m.name===name);
 if(!descriptor)throw Error('UNKNOWN_RELEASE_FIELD');
 const field=compileRelationalFieldR1091(Float64Array.from({length:20736},(_,a)=>value(a,name)),groupSize);
 const provenance={kind:'EMBEDDED_RELEASE_RECONSTRUCTION',version:String(meta().version),field:descriptor,sourceSha256:field.sourceSha256};
 const bind=(result:any)=>{
  const first=corpusState(result.origin),last=corpusState(result.frames.at(-1).address);
  const modes=(r:ReturnType<typeof corpusState>)=>({address:r.address,decision:r.metrics.decision,mode188:r.metrics.mode188,audit:validateModeBuildR1083(compileAllModesTruthFusionR151(r))});
  const body={schema:'OMEGA_RELEASE_RELATIONAL_RECEIPT_R1091',provenance,transport:result,modeContext:{origin:modes(first),destination:modes(last)},canonicalMutation:false,empirical:false};
  return {...body,receiptSha256:hashText(JSON.stringify(body))};
 };
 return {provenance,field,execute:(input:any)=>bind(field.receipt(input)),replay:(raw:any)=>{const expected=bind(field.replay(raw?.transport));if(JSON.stringify(expected)!==JSON.stringify(raw))throw Error('RELEASE_RELATIONAL_RECEIPT_MISMATCH');return expected}};
}
