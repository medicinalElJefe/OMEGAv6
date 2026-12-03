import {initCorpusPack,meta,value} from './corpusPack';
import {corpusState} from './corpusRuntime';
import {compileAllModesTruthFusionR151} from './allModesTruthFusionR151';
import {validateModeBuildR1083} from './sourceConceptionR1083.mjs';
import {compileRelationalFieldR1091} from './system/relationalFieldTransportR1091.mjs';
import {decodeLedgerR1085,verifyLedgerR1085,SAI_LEDGER_LIMIT_R1085} from './saiLedgerContinuityR1085.mjs';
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

/** R1092: retain R1091 receipt schema and replay original source, not imported claims. */
export const RELATIONAL_RECEIPT_LIMIT_R1092=1024*1024;
export function parseRelationalActionsR1092(text:string):number[]{
 if(typeof text!=='string'||text.length>2048)throw Error('RELATIONAL_PATH_BUDGET');
 const clean=text.trim();
 if(!clean)return [];
 const parts=clean.split(/[,\s]+/);
 if(parts.length>176||parts.some(p=>!['1','-1','2','-2'].includes(p)))throw Error('RELATIONAL_PATH_INVALID');
 return parts.map(Number);
}
export async function restoreRelationalReceiptR1092(text:string,origin:number){
 if(typeof text!=='string'||text.length>RELATIONAL_RECEIPT_LIMIT_R1092||new TextEncoder().encode(text).byteLength>RELATIONAL_RECEIPT_LIMIT_R1092)throw Error('RELATIONAL_RECEIPT_BUDGET');
 const raw=JSON.parse(text);
 if(raw?.schema!=='OMEGA_RELEASE_RELATIONAL_RECEIPT_R1091'||raw?.provenance?.kind!=='EMBEDDED_RELEASE_RECONSTRUCTION'||typeof raw?.provenance?.field?.name!=='string'||![12,144,1728].includes(raw?.transport?.groupSize))throw Error('RELATIONAL_RECEIPT_SCHEMA');
 if(!Number.isInteger(origin)||origin<0||origin>=20736||raw.transport.origin!==origin)throw Error('RELATIONAL_RECEIPT_ORIGIN_MISMATCH');
 const source=await sourceFieldTransportR1091(raw.provenance.field.name,raw.transport.groupSize);
 const receipt=source.replay(raw);
 if(!receipt.transport.passed)throw Error('RELATIONAL_RECEIPT_VERIFICATION_HELD');
 return receipt;
}

export const RELATIONAL_SAI_EVENT_R1093='R1091_RELATIONAL_TRANSPORT_REPLAY_VERIFIED';
// Recovery is read-only. The entire local chain must validate before selection;
// the selected receipt is then independently replayed against the live release.
export async function recoverRelationalLedgerR1093(raw:string|null,origin:number){
 if(!Number.isInteger(origin)||origin<0||origin>=20736)throw Error('RELATIONAL_RECEIPT_ORIGIN_MISMATCH');
 if(raw!==null&&(raw.length>SAI_LEDGER_LIMIT_R1085||new TextEncoder().encode(raw).byteLength>SAI_LEDGER_LIMIT_R1085))throw Error('RELATIONAL_LEDGER_BUDGET');
 const rows=decodeLedgerR1085(raw),proof=verifyLedgerR1085(rows);
 if(!proof.passed)throw Error('RELATIONAL_LEDGER_'+proof.reason);
 const entry=[...rows].reverse().find((r:any)=>r.event===RELATIONAL_SAI_EVENT_R1093&&r.payload?.receipt?.transport?.origin===origin);
 if(!entry)throw Error('RELATIONAL_LEDGER_NO_RECEIPT_FOR_ORIGIN');
 if(entry.payload.canonicalMutation!==false||entry.payload.empirical!==false)throw Error('RELATIONAL_LEDGER_AUTHORITY_MISMATCH');
 const receipt=await restoreRelationalReceiptR1092(JSON.stringify(entry.payload.receipt),origin);
 return {receipt,entryHash:entry.entry_hash,ledgerHead:proof.head,entries:proof.entries};
}
