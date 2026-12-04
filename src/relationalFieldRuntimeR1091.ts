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
async function loadVerifiedRelationalSourceR1096(text:string,origin:number){
 if(typeof text!=='string'||text.length>RELATIONAL_RECEIPT_LIMIT_R1092||new TextEncoder().encode(text).byteLength>RELATIONAL_RECEIPT_LIMIT_R1092)throw Error('RELATIONAL_RECEIPT_BUDGET');
 const raw=JSON.parse(text);
 if(raw?.schema!=='OMEGA_RELEASE_RELATIONAL_RECEIPT_R1091'||raw?.provenance?.kind!=='EMBEDDED_RELEASE_RECONSTRUCTION'||typeof raw?.provenance?.field?.name!=='string'||![12,144,1728].includes(raw?.transport?.groupSize))throw Error('RELATIONAL_RECEIPT_SCHEMA');
 if(!Number.isInteger(origin)||origin<0||origin>=20736||raw.transport.origin!==origin)throw Error('RELATIONAL_RECEIPT_ORIGIN_MISMATCH');
 const source=await sourceFieldTransportR1091(raw.provenance.field.name,raw.transport.groupSize);
 const receipt=source.replay(raw);
 if(!receipt.transport.passed)throw Error('RELATIONAL_RECEIPT_VERIFICATION_HELD');
 return {source,receipt};
}
export async function restoreRelationalReceiptR1092(text:string,origin:number){
 return (await loadVerifiedRelationalSourceR1096(text,origin)).receipt;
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

export const RELATIONAL_COMPARISON_LIMIT_R1094=2*RELATIONAL_RECEIPT_LIMIT_R1092;
export async function compareRelationalPathsR1094(primary:any,alternativeActions:number[],origin:number){
 if(!Number.isInteger(origin)||origin<0||origin>=20736||primary?.transport?.origin!==origin)throw Error('RELATIONAL_COMPARISON_ORIGIN');
 validateAlternativeActionsR1096(alternativeActions);
 const {source,receipt:verified}=await loadVerifiedRelationalSourceR1096(JSON.stringify(primary),origin);
 return compareVerifiedPathsR1096(source,verified,alternativeActions,origin);
}
function validateAlternativeActionsR1096(actions:number[]){
 if(!Array.isArray(actions)||actions.length>176||!actions.every(a=>[1,-1,2,-2].includes(a)))throw Error('RELATIONAL_COMPARISON_PATH');
}
// A private helper accepts only receipts produced or independently replayed above.
// Reuse the immutable field index and evaluate the alternative transformation.
function compareVerifiedPathsR1096(source:Awaited<ReturnType<typeof sourceFieldTransportR1091>>,verified:any,alternativeActions:number[],origin:number){
 validateAlternativeActionsR1096(alternativeActions);
 const t=verified.transport;
 if(!t.passed||t.origin!==origin||t.sourceSha256!==source.provenance.sourceSha256||t.groupSize!==source.field.groupSize)throw Error('RELATIONAL_COMPARISON_VERIFICATION_HELD');
 const alternative=source.execute({origin,actions:alternativeActions,mapping:t.mapping,rho:t.rho,initial:t.initial});
 if(!alternative.transport.passed)throw Error('RELATIONAL_COMPARISON_VERIFICATION_HELD');
 const u=alternative.transport;
 const a=t.frames.at(-1),b=u.frames.at(-1);
 const delta=u.history.final-t.history.final;
 if(!Number.isFinite(delta))throw Error('RELATIONAL_COMPARISON_OVERFLOW');
 const summary={
  sameEndpoint:a.address===b.address,
  sameOrderedActions:JSON.stringify(t.actions)===JSON.stringify(u.actions),
  sameObservationSequence:JSON.stringify(t.frames.slice(1).map((f:any)=>f.value))===JSON.stringify(u.frames.slice(1).map((f:any)=>f.value)),
  sameFinalModeledMemory:t.history.final===u.history.final,
  memoryDelta:delta,
  primaryEndpoint:a.address,alternativeEndpoint:b.address,
  primaryMemory:t.history.final,alternativeMemory:u.history.final,
  sourceSha256:t.sourceSha256
 };
 const body={schema:'OMEGA_RELATIONAL_PATH_COMPARISON_R1094',primary:verified,alternative,summary,canonicalMutation:false,empirical:false,authority:'SHARED_RELEASE_SOURCE_ORDERED_MODEL_COMPARISON_NOT_INDEPENDENT_OBSERVATION'};
 return {...body,comparisonSha256:hashText(JSON.stringify(body))};
}
export async function restoreRelationalComparisonR1094(text:string,origin:number){
 if(typeof text!=='string'||text.length>RELATIONAL_COMPARISON_LIMIT_R1094||new TextEncoder().encode(text).byteLength>RELATIONAL_COMPARISON_LIMIT_R1094)throw Error('RELATIONAL_COMPARISON_BUDGET');
 const raw=JSON.parse(text);
 if(raw?.schema!=='OMEGA_RELATIONAL_PATH_COMPARISON_R1094')throw Error('RELATIONAL_COMPARISON_SCHEMA');
 const expected=await compareRelationalPathsR1094(raw.primary,raw.alternative?.transport?.actions,origin);
 if(JSON.stringify(expected)!==JSON.stringify(raw))throw Error('RELATIONAL_COMPARISON_MISMATCH');
 return expected;
}

export const RELATIONAL_COMPARISON_EVENT_R1095='R1095_RELATIONAL_COMPARISON_REPLAY_VERIFIED';
// Store a compact replay recipe and both original receipt commitments, not a
// duplicate of every frame. Recovery depends on the same release source.
function comparisonRecipeR1095(pair:any){
 const t=pair.primary.transport;
 return {schema:'OMEGA_RELATIONAL_COMPARISON_RECIPE_R1095',provenance:pair.primary.provenance,
  request:{origin:t.origin,groupSize:t.groupSize,mapping:t.mapping,rho:t.rho,initial:t.initial,primaryActions:t.actions,alternativeActions:pair.alternative.transport.actions},
  primarySha256:pair.primary.receiptSha256,alternativeSha256:pair.alternative.receiptSha256,comparisonSha256:pair.comparisonSha256,
  canonicalMutation:false,empirical:false};
}
export async function prepareRelationalComparisonR1095(pair:any,origin:number){
 const verified=await restoreRelationalComparisonR1094(JSON.stringify(pair),origin);
 return comparisonRecipeR1095(verified);
}
export async function recoverRelationalComparisonLedgerR1095(raw:string|null,origin:number){
 if(!Number.isInteger(origin)||origin<0||origin>=20736)throw Error('RELATIONAL_COMPARISON_ORIGIN');
 if(raw!==null&&(raw.length>SAI_LEDGER_LIMIT_R1085||new TextEncoder().encode(raw).byteLength>SAI_LEDGER_LIMIT_R1085))throw Error('RELATIONAL_LEDGER_BUDGET');
 const rows=decodeLedgerR1085(raw),proof=verifyLedgerR1085(rows);
 if(!proof.passed)throw Error('RELATIONAL_LEDGER_'+proof.reason);
 const entry=[...rows].reverse().find((r:any)=>r.event===RELATIONAL_COMPARISON_EVENT_R1095&&r.payload?.request?.origin===origin);
 if(!entry)throw Error('RELATIONAL_LEDGER_NO_COMPARISON_FOR_ORIGIN');
 const recipe=entry.payload,q=recipe.request;
 if(recipe.schema!=='OMEGA_RELATIONAL_COMPARISON_RECIPE_R1095'||recipe.canonicalMutation!==false||recipe.empirical!==false||recipe.provenance?.kind!=='EMBEDDED_RELEASE_RECONSTRUCTION'||typeof recipe.provenance.field?.name!=='string'||![12,144,1728].includes(q.groupSize))throw Error('RELATIONAL_COMPARISON_RECIPE_INVALID');
 const source=await sourceFieldTransportR1091(recipe.provenance.field.name,q.groupSize);
 const primary=source.execute({origin,actions:q.primaryActions,mapping:q.mapping,rho:q.rho,initial:q.initial});
 // Both histories are newly computed from this verified source instance.
 // Repeating the primary replay would not advance the requested comparison.
 const comparison=compareVerifiedPathsR1096(source,primary,q.alternativeActions,origin);
 if(JSON.stringify(comparisonRecipeR1095(comparison))!==JSON.stringify(recipe))throw Error('RELATIONAL_COMPARISON_RECIPE_MISMATCH');
 return {comparison,entryHash:entry.entry_hash,ledgerHead:proof.head,entries:proof.entries};
}
