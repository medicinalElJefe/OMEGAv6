import {getMandala20736Field} from './mandala20736Runtime';
import {sourceFieldTransportR1091} from './relationalFieldRuntimeR1091';
import {renderAtlasFieldRasterR734} from './atlasFieldRasterR734.mjs';
import {buildSourceTessellationR769} from './sourceTessellationR769.mjs';
import {hashText} from './system/portableSha256.mjs';

export const APPLIED_FOCUS = {
 explore:{channel:'C',field:'predict.continuity',group:144,tile:12},
 motion:{channel:'motion',field:'math.normalized_motion_relativity',group:12,tile:24},
 recovery:{channel:'Phi',field:'phi.phi_recoverability',group:144,tile:12},
 constraint:{channel:'q',field:'predict.contradiction_q',group:12,tile:6},
 memory:{channel:'scar',field:'psc.Scar_Score',group:12,tile:24},
 geometry:{channel:'symmetry',field:'geom.symmetry_value',group:144,tile:24}
} as const;
export type AppliedFocus=keyof typeof APPLIED_FOCUS;
export async function executeAppliedFocus(input:{origin:number;focus:AppliedFocus;actions:number[];mapping:number;rho:number;initial:number}){
 if(!Number.isSafeInteger(input.origin)||input.origin<0||input.origin>=20736||!Object.hasOwn(APPLIED_FOCUS,input.focus))throw Error('FOCUS_INPUT');
 const spec=APPLIED_FOCUS[input.focus];
 const [field,transport]=await Promise.all([getMandala20736Field(),sourceFieldTransportR1091(spec.field,spec.group)]);
 const receipt=transport.execute({origin:input.origin,actions:[...input.actions],mapping:input.mapping,rho:input.rho,initial:input.initial});
 if(!receipt.transport.passed)throw Error('FOCUS_TRANSPORT_FAILED');
 transport.replay(receipt);
 const raster=renderAtlasFieldRasterR734(field,spec.channel);
 const addresses=receipt.transport.frames.map((f:any)=>f.address);
 const frames=addresses.map((address:number)=>({address,x:field.x[address],y:field.y[address],z:field.z[address],phase:field.phase[address],value:raster.values[address],successor:field.routeNext[address]}));
 const endpoint=addresses.at(-1);
 const tile=buildSourceTessellationR769(field,raster,endpoint,spec.tile);
 const body={schema:'OMEGA_APPLIED_FOCUS_V1',input:{...input,actions:[...input.actions]},receipt,frames,tile,projectionAuthority:'RELEASE_MANDALA_DERIVED',canonicalMutation:false,empirical:false};
 return {...body,sha256:hashText(JSON.stringify(body))};
}
export async function replayAppliedFocus(raw:any){
 if(raw?.schema!=='OMEGA_APPLIED_FOCUS_V1')throw Error('FOCUS_SCHEMA');
 const expected=await executeAppliedFocus(raw.input);
 if(JSON.stringify(expected)!==JSON.stringify(raw))throw Error('FOCUS_REPLAY_MISMATCH');
 return expected;
}

/** Directed resolution over a declared finite candidate set. Source gates are read,
 * never changed. A target can be resolved without all candidate histories being equal.
 * All-mode readings share one source; they are not independent observations. */
export type DirectedFocusRequest={
 origin:number;focus:AppliedFocus;mapping:number;rho:number;initial:number;
 candidates:number[][];
 target:{address:number;minimumValue?:number;maximumContradiction?:number;minimumMemory?:number;requireStay?:boolean};
};
export async function resolveDirectedFocus(input:DirectedFocusRequest){
 const {origin,focus,mapping,rho,initial,target}=input;
 if(!Number.isSafeInteger(origin)||origin<0||origin>=20736||!Object.hasOwn(APPLIED_FOCUS,focus)||
 !target||!Number.isSafeInteger(target.address)||target.address<0||target.address>=20736||
 (target.minimumValue!==undefined&&!Number.isFinite(target.minimumValue))||
 (target.maximumContradiction!==undefined&&!Number.isFinite(target.maximumContradiction))||
 (target.minimumMemory!==undefined&&!Number.isFinite(target.minimumMemory))||
 (target.requireStay!==undefined&&typeof target.requireStay!=='boolean')||
 !Array.isArray(input.candidates)||input.candidates.length<1||input.candidates.length>16||
 input.candidates.some(a=>!Array.isArray(a)||a.length>12||a.some(v=>![1,-1,2,-2].includes(v)))||
 new Set(input.candidates.map(a=>JSON.stringify(a))).size!==input.candidates.length)throw Error('DIRECTED_FOCUS_INPUT');
 const request={origin,focus,mapping,rho,initial,candidates:input.candidates.map(a=>[...a]),target:{address:target.address,...(target.minimumValue!==undefined?{minimumValue:target.minimumValue}:{}),...(target.maximumContradiction!==undefined?{maximumContradiction:target.maximumContradiction}:{}),...(target.minimumMemory!==undefined?{minimumMemory:target.minimumMemory}:{}),...(target.requireStay!==undefined?{requireStay:target.requireStay}:{})}};
 const spec=APPLIED_FOCUS[focus];
 const [{corpusState},{compileAllModesTruthFusionR151},{validateModeBuildR1083},{compactFusionR1075}]=await Promise.all([
 import('./corpusRuntime'),import('./allModesTruthFusionR151'),import('./sourceConceptionR1083.mjs'),import('./sourceModeMissionR1075.mjs')]);
 const source=await sourceFieldTransportR1091(spec.field,spec.group);
 const context=new Map<number,any>();
 const modeAt=(address:number)=>{
  if(!context.has(address)){
   const record=corpusState(address),fusion=compileAllModesTruthFusionR151(record);
   context.set(address,{address,decision:record.metrics.decision,mode188:record.metrics.mode188,contradiction:record.metrics.contradiction,
    fusion:compactFusionR1075(fusion),audit:validateModeBuildR1083(fusion),
    formulaContracts:fusion.sourceFormulaContracts,readings:fusion.channels.map(c=>({id:c.id,provenance:c.provenance,gate:c.gate,score:c.score,contract:c.recordContract}))});
  }return context.get(address);
 };
 const candidates=request.candidates.map((actions,index)=>{
  const receipt=source.execute({origin,actions,mapping,rho,initial});
  source.replay(receipt);
  const t=receipt.transport,addresses=t.frames.map((f:any)=>f.address),last=t.frames.at(-1),mode=modeAt(last.address);
  addresses.forEach(modeAt);
  const conditions={transport:t.passed===true,address:last.address===target.address,
   value:target.minimumValue===undefined||last.value>=target.minimumValue,
   contradiction:target.maximumContradiction===undefined||mode.contradiction<=target.maximumContradiction,
   memory:target.minimumMemory===undefined||t.history.final>=target.minimumMemory,
   gate:!target.requireStay||(mode.decision==='STAY'&&mode.mode188==='STAY')};
  return {index,actions,addresses,endpoint:last.address,sourceValue:last.value,memory:t.history.final,conditions,qualifies:Object.values(conditions).every(Boolean),receipt};
 });
 const qualified=candidates.filter(c=>c.qualifies);
 // No fabricated optimization score: every qualifying history survives.
 const resolution={status:qualified.length===0?'NO_QUALIFYING_CANDIDATE':qualified.length===1?'UNIQUE_QUALIFYING_CANDIDATE':'MULTIPLE_QUALIFYING_HISTORIES',
  qualifying:qualified.map(c=>c.index),candidateCount:candidates.length,scope:'DECLARED_CANDIDATES_ONLY',globalOptimality:false};
 const body={schema:'OMEGA_DIRECTED_FOCUS_V1',request,source:source.provenance,candidates,modeContexts:[...context.values()].sort((a,b)=>a.address-b.address),resolution,canonicalMutation:false,empirical:false};
 return {...body,sha256:hashText(JSON.stringify(body))};
}
export async function replayDirectedFocus(raw:any){
 if(raw?.schema!=='OMEGA_DIRECTED_FOCUS_V1')throw Error('DIRECTED_FOCUS_SCHEMA');
 const expected=await resolveDirectedFocus(raw.request);
 if(JSON.stringify(expected)!==JSON.stringify(raw))throw Error('DIRECTED_FOCUS_REPLAY_MISMATCH');
 return expected;
}

/** Exact endpoint path census under the existing signed R1083 mapping.
 * Count every ordered path up to the requested depth without expanding the tree.
 * Materialize only a bounded deterministic prefix; memory-qualified paths outside
 * that prefix remain unresolved. This is not a physical trajectory search. */
export async function discoverDirectedPaths(origin:number,target:number,mapping:number,depth=8,limit=16){
 const N=20736;
 const {CONCEPTION_MAPPINGS_R1083}=await import('./sourceConceptionR1083.mjs');
 if(![origin,target].every(a=>Number.isSafeInteger(a)&&a>=0&&a<N)||!Number.isSafeInteger(mapping)||!CONCEPTION_MAPPINGS_R1083[mapping]||
 !Number.isSafeInteger(depth)||depth<0||depth>12||!Number.isSafeInteger(limit)||limit<1||limit>16)throw Error('DIRECTED_DISCOVERY_INPUT');
 const [a,b]=CONCEPTION_MAPPINGS_R1083[mapping],actions=[1,-1,2,-2],steps=[a,-a,b,-b],mod=(x:number)=>((x%N)+N)%N;
 const counts=[new Float64Array(N)];counts[0][target]=1;
 for(let n=1;n<=depth;n++){
  const prev=counts[n-1],next=new Float64Array(N);
  for(let x=0;x<N;x++)for(const step of steps)next[x]+=prev[mod(x+step)];
  counts.push(next);
 }
 const byLength=counts.map(c=>c[origin]),total=byLength.reduce((x,y)=>x+y,0),candidates:number[][]=[];
 const walk=(x:number,n:number,path:number[])=>{
  if(candidates.length>=limit||counts[n][x]===0)return;
  if(n===0){candidates.push([...path]);return}
  for(let i=0;i<4&&candidates.length<limit;i++){path.push(actions[i]);walk(mod(x+steps[i]),n-1,path);path.pop()}
 };
 for(let n=0;n<=depth&&candidates.length<limit;n++)walk(origin,n,[]);
 return {origin,target,mapping,depth,limit,byLength,total,candidates,complete:candidates.length===total,scope:'ORDERED_SIGNED_PATHS_WITHIN_DECLARED_DEPTH',canonicalMutation:false};
}

export type AffineNeedRequest=Omit<DirectedFocusRequest,'candidates'>&{depth:number};
export async function resolveAffineNeed(input:AffineNeedRequest){
 const {origin,focus,mapping,rho,initial,depth,target}=input;
 if(!Object.hasOwn(APPLIED_FOCUS,focus)||!target||
 (target.minimumValue!==undefined&&!Number.isFinite(target.minimumValue))||
 (target.maximumContradiction!==undefined&&!Number.isFinite(target.maximumContradiction))||
 (target.minimumMemory!==undefined&&!Number.isFinite(target.minimumMemory))||
 (target.requireStay!==undefined&&typeof target.requireStay!=='boolean'))throw Error('AFFINE_NEED_INPUT');
 const {affinePathExtrema}=await import('./system/affinePathExtremaR1101.mjs');
 const {initCorpusPack,value}=await import('./corpusPack');
 await initCorpusPack();
 const request={origin,focus,mapping,rho,initial,depth,target:{address:target.address,...(target.minimumValue!==undefined?{minimumValue:target.minimumValue}:{}),...(target.maximumContradiction!==undefined?{maximumContradiction:target.maximumContradiction}:{}),...(target.minimumMemory!==undefined?{minimumMemory:target.minimumMemory}:{}),...(target.requireStay!==undefined?{requireStay:target.requireStay}:{})}};
 const spec=APPLIED_FOCUS[focus],values=Float64Array.from({length:20736},(_,a)=>value(a,spec.field));
 const extrema=affinePathExtrema(values,{origin,target:target.address,mapping,depth,rho,initial});
 const source=await sourceFieldTransportR1091(spec.field,spec.group);
 let witness=null,status='NO_ENDPOINT_PATH_IN_SCOPE';
 if(extrema.max){
  const candidates=[extrema.max.actions];
  if(JSON.stringify(extrema.min.actions)!==JSON.stringify(extrema.max.actions))candidates.push(extrema.min.actions);
  witness=await resolveDirectedFocus({...request,candidates});
  const best=witness.candidates[0];
  if(best.endpoint!==target.address||best.memory!==extrema.max.memory||witness.source.sourceSha256!==source.provenance.sourceSha256)throw Error('AFFINE_WITNESS_MISMATCH');
  // Endpoint conditions are independent of path. Maximum memory proves feasibility
  // or infeasibility of the declared lower bound, not a count of qualifying histories.
  if(!best.conditions.address||!best.conditions.value||!best.conditions.contradiction||!best.conditions.gate||!best.conditions.memory)status='NO_MODEL_PATH_MEETS_NEED_IN_SCOPE';
  else status=best.conditions.transport?'VERIFIED_WITNESS_MEETS_NEED':'MODEL_WITNESS_TRANSPORT_HELD';
 }
 const body={schema:'OMEGA_AFFINE_NEED_R1101',request,source:source.provenance,extrema,witness,status,qualifyingHistoryCount:null,globalOptimalityBeyondDepth:false,canonicalMutation:false,empirical:false};
 return {...body,sha256:hashText(JSON.stringify(body))};
}
export async function replayAffineNeed(raw:any){
 if(raw?.schema!=='OMEGA_AFFINE_NEED_R1101')throw Error('AFFINE_NEED_SCHEMA');
 const result=await resolveAffineNeed(raw.request);
 if(JSON.stringify(result)!==JSON.stringify(raw))throw Error('AFFINE_NEED_REPLAY_MISMATCH');
 return result;
}

export const AFFINE_NEED_EVENT_R1101='R1101_AFFINE_NEED_REPLAY_VERIFIED';
export async function prepareAffineNeedRecipe(raw:any){
 const r=await replayAffineNeed(raw);
 return {schema:'OMEGA_AFFINE_NEED_RECIPE_R1101',request:r.request,sourceSha256:r.source.sourceSha256,resultSha256:r.sha256,canonicalMutation:false,empirical:false};
}
export async function recoverAffineNeedLedger(raw:string|null,origin:number,focus:AppliedFocus){
 const {decodeLedgerR1085,verifyLedgerR1085,SAI_LEDGER_LIMIT_R1085}=await import('./saiLedgerContinuityR1085.mjs');
 if(raw!==null&&new TextEncoder().encode(raw).byteLength>SAI_LEDGER_LIMIT_R1085)throw Error('AFFINE_LEDGER_BUDGET');
 const rows=decodeLedgerR1085(raw),proof=verifyLedgerR1085(rows);
 if(!proof.passed)throw Error('AFFINE_LEDGER_'+proof.reason);
 const entry=[...rows].reverse().find(r=>r.event===AFFINE_NEED_EVENT_R1101&&r.payload?.request?.origin===origin&&r.payload?.request?.focus===focus);
 if(!entry)throw Error('AFFINE_LEDGER_NO_MATCH');
 const p=entry.payload;
 if(p.schema!=='OMEGA_AFFINE_NEED_RECIPE_R1101'||p.canonicalMutation!==false||p.empirical!==false)throw Error('AFFINE_LEDGER_SCHEMA');
 const result=await resolveAffineNeed(p.request);
 if(result.sha256!==p.resultSha256||result.source.sourceSha256!==p.sourceSha256)throw Error('AFFINE_LEDGER_SOURCE_MISMATCH');
 return {result,entryHash:entry.entry_hash,ledgerHead:proof.head};
}
