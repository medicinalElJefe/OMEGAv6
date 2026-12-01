
import {hashText} from './system/portableSha256.mjs';
export const CONCEPTION_POLICY_R1083='R21_ORDINAL_TARGET_RELATIVE';
export const CONCEPTION_FIELDS_R1083=Object.freeze(['continuity','contradiction','burden','scar','geometry']);
export const CONCEPTION_MAPPINGS_R1083=Object.freeze([[37,73],[37,-73],[-37,73],[-37,-73],[73,37],[73,-37],[-73,37],[-73,-37]].map(Object.freeze));
const addr=x=>Number.isSafeInteger(x)&&x>=0&&x<20736;
const mod=x=>((x%20736)+20736)%20736;
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const modes=['EXECUTED_EXACT','SOURCE_PACKET','DERIVED_RUNTIME','GATED_MISSING_INPUTS'];
// All source readings belong to one source packet; they are not independent votes.
export function modeConceptionR1083(p){
 const counts=Object.fromEntries(modes.map(k=>[k,p.sourceContracts.filter(x=>x[1]===k).length]));
 return {schema:'OMEGA_MODE_CONCEPTION_R1083',policy:CONCEPTION_POLICY_R1083,sourceModeCount:p.modeFusion.sourceCount,canonCount:p.modeFusion.canonCount,contracts:counts,sourceGroups:1,independentEmpiricalObservationsEstablished:0,gateAgreement:p.sourceDecision===p.driveGate.decision,unresolvedContracts:p.sourceContracts.filter(x=>x[1]==='GATED_MISSING_INPUTS').map(x=>x[0]),manifestSha256:p.manifestSha256,regionSha256:p.regionSha256,authority:'CONDITIONAL_SOURCE_CONTEXT_NOT_ADMISSION',canonicalMutation:false};
}
export function weakOrderR1083(values,reverse=false){
 if(!Array.isArray(values)||values.length<1||values.length>177||!values.every(finite))throw Error('CONCEPTION_SEQUENCE_INVALID');
 const unique=[...new Set(values)].sort((a,b)=>a-b),ranks=new Map(unique.map((x,i)=>[x,i]));
 return values.map(x=>reverse?unique.length-1-ranks.get(x):ranks.get(x));
}
export function ordinalSignatureR1083(values){
 const a=weakOrderR1083(values),b=weakOrderR1083(values,true);
 // Fixed monotone increasing or decreasing calibration; equality is retained.
 return JSON.stringify(a)<JSON.stringify(b)?a:b;
}
const equal=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
function fieldCompatible(expected,observed,omit){
 const a=expected.filter((_,i)=>i!==omit),b=observed.filter((_,i)=>i!==omit);
 if(!a.length)return true;
 const order=weakOrderR1083(b);
 return equal(weakOrderR1083(a),order)||equal(weakOrderR1083(a,true),order);
}
// One common erroneous time and one persistent field may be discarded, not
// one arbitrary error per comparison. Full weak-order checks preserve ties.
export function compatibleHistoryR1083(expected,observed,{faultyFields=0,faultyTimes=0}={}){
 if(![0,1].includes(faultyFields)||![0,1].includes(faultyTimes)||!Array.isArray(expected)||expected.length!==5||!Array.isArray(observed)||observed.length!==5)throw Error('CONCEPTION_FAULT_MODEL');
 const n=expected[0]?.length;
 if(!Number.isInteger(n)||n<1||n>177||[...expected,...observed].some(x=>!Array.isArray(x)||x.length!==n||!x.every(finite)))throw Error('CONCEPTION_SEQUENCE_INVALID');
 for(let t=-1;t<(faultyTimes?n:0);t++){
  const bad=expected.flatMap((a,i)=>fieldCompatible(a,observed[i],t)?[]:[i]);
  if(bad.length<=faultyFields)return {compatible:true,discardedTime:t<0?null:t,discardedFields:bad};
 }
 return {compatible:false};
}
export function pathAddressesR1083(origin,mapping,actions){
 if(!addr(origin)||!Number.isInteger(mapping)||!CONCEPTION_MAPPINGS_R1083[mapping]||!Array.isArray(actions)||actions.length>176||!actions.every(a=>[1,-1,2,-2].includes(a)))throw Error('CONCEPTION_PATH_INVALID');
 const steps=CONCEPTION_MAPPINGS_R1083[mapping],out=[origin];
 for(const a of actions)out.push(mod(out[out.length-1]+Math.sign(a)*steps[Math.abs(a)-1]));
 return out;
}
export function targetResolutionR1083(survivors,target){
 if(!['origin','mapping','joint','decision'].includes(target))throw Error('CONCEPTION_TARGET_INVALID');
 const values=[...new Set(survivors.map(h=>JSON.stringify(target==='joint'?[h.origin,h.mapping]:h[target])))].map(JSON.parse);
 return {status:values.length===0?'CONTRADICTED':values.length===1?'RESOLVED_WITHIN_DECLARED_CANDIDATES':'UNRESOLVED',target,values,remaining:survivors.length};
}
export async function resolveSourceConceptionR1083(reader,input){
 if(!hex(reader?.manifestSha256)||typeof reader.row!=='function')throw Error('CONCEPTION_SOURCE_REQUIRED');
 if(!input||!Array.isArray(input.candidates)||input.candidates.length<1||input.candidates.length>16||!Array.isArray(input.actions)||input.actions.length>12||!['origin','mapping','joint','decision'].includes(input.target))throw Error('CONCEPTION_REQUEST_BOUND');
 const {actions,target}=input,faultyFields=input.faultyFields??0,faultyTimes=input.faultyTimes??0;
 const observed=input.observed;
 if(![0,1].includes(faultyFields)||![0,1].includes(faultyTimes)||!Array.isArray(observed)||observed.length!==5||observed.some(x=>!Array.isArray(x)||x.length!==actions.length+1||!x.every(finite)))throw Error('CONCEPTION_OBSERVATION_INVALID');
 const candidates=input.candidates.map(h=>({origin:h?.origin,mapping:h?.mapping,addresses:pathAddressesR1083(h?.origin,h?.mapping,actions)}));
 if(new Set(candidates.map(h=>h.origin+':'+h.mapping)).size!==candidates.length)throw Error('CONCEPTION_DUPLICATE_CANDIDATE');
 const rows=await readConceptionRowsR1083(reader,candidates.map(h=>h.addresses));
 const survivors=[];
 for(const h of candidates){
  const expected=CONCEPTION_FIELDS_R1083.map((_,i)=>h.addresses.map(a=>rows.get(a).values[i]));
  const witness=compatibleHistoryR1083(expected,observed,{faultyFields,faultyTimes});
  if(witness.compatible)survivors.push({origin:h.origin,mapping:h.mapping,decision:rows.get(h.origin).decision,witness});
 }
 const request={candidates:candidates.map(({origin,mapping})=>({origin,mapping})),actions,target,observed,faultyFields,faultyTimes};
 const result={schema:'OMEGA_SOURCE_CONCEPTION_RESOLUTION_R1083',manifestSha256:reader.manifestSha256,request,fields:CONCEPTION_FIELDS_R1083,sourceRows:[...rows.values()],survivors,resolution:targetResolutionR1083(survivors,target),authority:'BOUNDED_RELEASE_PROJECTION_NOT_ARCHIVE_R21_CERTIFICATE',candidateCompleteness:'CALLER_DECLARED_NOT_GLOBAL',empirical:false,canonicalMutation:false};
 return {...result,receiptSha256:hashText(JSON.stringify(result))};
}
export async function replaySourceConceptionR1083(reader,receipt){
 const expected=await resolveSourceConceptionR1083(reader,receipt?.request);
 if(JSON.stringify(receipt)!==JSON.stringify(expected))throw Error('CONCEPTION_RECEIPT_MISMATCH');
 return expected;
}
export function affinePathR1083(values,rho=.972,initial=0){
 if(!Array.isArray(values)||values.length>176||!values.every(finite)||!finite(initial)||!finite(rho)||rho<0||rho>1)throw Error('CONCEPTION_AFFINE_INVALID');
 let A=1,B=0,H=initial;
 for(const v of values){A*=rho;B=rho*B+v;H=rho*H+v;}
 return {A,B,initial,final:H,residual:H-(A*initial+B),authority:'AFFINE_MODEL_NOT_FIXED_POINT_ACTIVATION'};
}

const sourceReadingPolicy=Object.freeze({
 SOURCE_EXECUTED_EXACT:'REPLAY_EXACT_SOURCE_COMPUTATION_WITHIN_SCOPE',
 SOURCE_PACKET:'VERIFY_SOURCE_PACKET_AND_DEPENDENCIES',
 DERIVED_RUNTIME:'RECONSTRUCT_FROM_DECLARED_INPUTS',
 GATED_MISSING_INPUTS:'AWAIT_REQUIRED_INPUTS_NO_TRUTH_PROMOTION',
 CATALOG_LENS:'ADVISORY_PATTERN_ONLY',
 CANON_AUTHORITY_LENS:'EXISTING_CANON_AUTHORITY_SCOPE_ONLY'
});
export function modeReadingContractR1083(provenance){
 if(!Object.hasOwn(sourceReadingPolicy,provenance))throw Error('CONCEPTION_PROVENANCE_INVALID');
 return {policy:CONCEPTION_POLICY_R1083,action:sourceReadingPolicy[provenance],sourceDependency:'SHARED_CANONICAL_PACKET',independentEmpiricalWeight:0,admissionAuthority:'R125_UNCHANGED'};
}

async function readConceptionRowsR1083(reader,paths){
 if(!hex(reader?.manifestSha256)||typeof reader.row!=='function')throw Error('CONCEPTION_SOURCE_REQUIRED');
 const addresses=[...new Set(paths.flat())];
 const regions=[...new Set(addresses.map(x=>Math.floor(x/144)))];
 if(regions.length>32)throw Error('CONCEPTION_REGION_BUDGET');
 const rows=new Map();
 for(const address of addresses){
  const row=await reader.row(address),regionSha256=reader.manifest?.regions?.[Math.floor(address/144)]?.sha256;
  if(row?.address!==address||!hex(regionSha256)||!CONCEPTION_FIELDS_R1083.every(k=>finite(row.metrics?.[k]))||!['STAY','TURN','ESCALATE'].includes(row.metrics.decision))throw Error('CONCEPTION_SOURCE_ROW_INVALID');
  rows.set(address,{address,regionSha256,values:CONCEPTION_FIELDS_R1083.map(k=>row.metrics[k]),decision:row.metrics.decision});
 }

 return rows;
}
export async function boundedConceptionBodyR1083(request){
 const limit=65536,declared=Number(request.headers.get('content-length'));
 if(declared>limit)throw Error('CONCEPTION_REQUEST_BUDGET');
 if(!request.body)throw Error('CONCEPTION_REQUEST_REQUIRED');
 const reader=request.body.getReader(),chunks=[];let length=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>limit){await reader.cancel();throw Error('CONCEPTION_REQUEST_BUDGET')}chunks.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(length);let pos=0;for(const c of chunks){bytes.set(c,pos);pos+=c.byteLength}
 return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}
export async function sampleSourceConceptionR1083(reader,input){
 if(!input||!Array.isArray(input.actions)||input.actions.length>12)throw Error('CONCEPTION_REQUEST_BOUND');
 const addresses=pathAddressesR1083(input.origin,input.mapping,input.actions),rows=await readConceptionRowsR1083(reader,[addresses]);
 return {schema:'OMEGA_SOURCE_CONCEPTION_SAMPLE_R1083',manifestSha256:reader.manifestSha256,fields:CONCEPTION_FIELDS_R1083,origin:input.origin,mapping:input.mapping,actions:input.actions,addresses,observed:CONCEPTION_FIELDS_R1083.map((_,i)=>addresses.map(a=>rows.get(a).values[i])),sourceRows:[...rows.values()],authority:'MODELED_PATH_NOT_INDEPENDENT_OBSERVATION',canonicalMutation:false,empirical:false};
}
const targetKeyR1083=(h,target)=>JSON.stringify(target==='joint'?[h.origin,h.mapping]:h[target]);
function deletionSetsR1083(n,count){
 const k=Math.min(n,count),out=[];
 function visit(from,p){if(p.length===k){out.push(p);return}for(let i=from;i<=n-(k-p.length);i++)visit(i+1,[...p,i])}
 visit(0,[]);return out;
}
function patternR1083(values,omit){
 const a=values.filter((_,i)=>!omit.includes(i));
 return a.length?JSON.stringify(ordinalSignatureR1083(a)):'EMPTY';
}
// Sufficient pairwise future separation even if each explanation discards its
// own f fields and e times. No assumption of independent empirical channels.
export function futureSeparationR1083(expected,{faultyFields=0,faultyTimes=0}={}){
 const n=expected[0]?.[0]?.length;
 if(!Number.isInteger(n)||n<1||n>13||!Array.isArray(expected)||expected.length>16||expected.some(h=>!Array.isArray(h)||h.length!==5||h.some(v=>!Array.isArray(v)||v.length!==n||!v.every(finite)))||![0,1].includes(faultyFields)||![0,1].includes(faultyTimes))throw Error('CONCEPTION_FUTURE_BOUND');
 const omissions=deletionSetsR1083(n,2*faultyTimes);
 const clean=expected.map(h=>h.map(v=>patternR1083(v,[])));
 const robust=expected.map(h=>omissions.map(o=>h.map(v=>patternR1083(v,o))));
 const pairs=[];
 for(let i=0;i<expected.length;i++)for(let j=i+1;j<expected.length;j++){
  const cleanSeparated=clean[i].some((v,k)=>v!==clean[j][k]);
  const robustSeparated=robust[i].every((row,t)=>row.filter((v,k)=>v===robust[j][t][k]).length<5-2*faultyFields);
  pairs.push({i,j,cleanSeparated,robustSeparated});
 }
 return pairs;
}
export async function planSourceConceptionR1083(reader,receipt){
 const r=await replaySourceConceptionR1083(reader,receipt),{actions,target,faultyFields,faultyTimes}=r.request;
 const base={schema:'OMEGA_SOURCE_CONCEPTION_NEXT_R1083',receiptSha256:r.receiptSha256,manifestSha256:r.manifestSha256,target,canonicalMutation:false,empirical:false,authority:'MODEL_RELATIVE_NEXT_EXPERIMENT_NOT_EXECUTION'};
 if(r.resolution.status!=='UNRESOLVED')return {...base,status:'TARGET_TERMINAL',options:[],recommended:null,recommendedPath:null};
 if(actions.length>=12)return {...base,status:'PATH_BUDGET_EXHAUSTED',options:[],recommended:null,recommendedPath:null};
 const moves=[1,-1,2,-2],hyp=r.survivors,options=[],maxDepth=Math.min(3,12-actions.length),maxExperiments=28;
 // Preserve sequence order: commuting endpoints do not imply equal histories.
 const pathPlans=[];let frontier=[[]];
 for(let d=1;d<=maxDepth;d++){
  frontier=frontier.flatMap(prefix=>moves.map(a=>[...prefix,a]));
  pathPlans.push(...frontier);
 }
 const selected=[],regions=new Set(r.sourceRows.map(x=>Math.floor(x.address/144)));let regionRefused=0,experimentRefused=0;
 for(const path of pathPlans){
  if(selected.length>=maxExperiments){experimentRefused++;continue}
  const paths=hyp.map(h=>pathAddressesR1083(h.origin,h.mapping,[...actions,...path]));
  const union=new Set([...regions,...paths.flat().map(a=>Math.floor(a/144))]);
  if(union.size>32){regionRefused++;continue}
  for(const i of union)regions.add(i);
  selected.push({path,paths});
 }
 const accounting={maxDepth,maxExperiments,considered:pathPlans.length,evaluated:selected.length,regionRefused,experimentRefused,regionCount:regions.size,exhaustiveWithinHorizon:regionRefused===0&&experimentRefused===0};
 if(!selected.length)return {...base,status:'REGION_BUDGET_EXHAUSTED',options:[],recommended:null,recommendedPath:null,accounting};
 const rows=await readConceptionRowsR1083(reader,selected.flatMap(p=>p.paths));
 for(const p of selected){
  const expected=p.paths.map(path=>CONCEPTION_FIELDS_R1083.map((_,i)=>path.map(a=>rows.get(a).values[i])));
  const pairs=futureSeparationR1083(expected,{faultyFields,faultyTimes}).filter(q=>targetKeyR1083(hyp[q.i],target)!==targetKeyR1083(hyp[q.j],target));
  options.push({action:p.path[0],path:p.path,targetPairs:pairs.length,cleanSeparated:pairs.filter(q=>q.cleanSeparated).length,robustSeparated:pairs.filter(q=>q.robustSeparated).length});
 }
 options.sort((a,b)=>b.robustSeparated-a.robustSeparated||b.cleanSeparated-a.cleanSeparated||a.path.length-b.path.length);
 const best=options[0],informative=best.robustSeparated||best.cleanSeparated;
 return {...base,status:informative?'DISCRIMINATING_PATH_PROPOSAL':'NO_DISTINGUISHING_PATH_WITHIN_EVALUATED_BOUND',options,recommended:informative?best.action:null,recommendedPath:informative?best.path:null,accounting};
}

// A routing score is not the value returned by the source formula. Catalog
// identities are never collapsed by a common name; binding is conditional.
export function catalogRecordContractR1083(record,matches,siblingIds){
 const candidates=matches.map(x=>x.id),unique=matches.length===1&&siblingIds.length===1;
 return {recordId:String(record.id),identity:'SOURCE_CATALOG_RECORD',binding:unique?'UNIQUE_NAME_LINK_NOT_IDENTITY_PROOF':matches.length?'AMBIGUOUS_NAME_LINK':'NO_EXPLICIT_FORMULA_LINK',candidateFormulaIds:candidates,siblingIds:siblingIds.map(String),sourceFormulaId:unique?matches[0].id:null,scoreAuthority:'SEMANTIC_ROUTING_SCORE_NOT_FORMULA_VALUE',
  inputs:record.inputs??null,outputs:record.outputs??null,proof:record.proof??null,ledger:record.ledger??null,implementation:record.implementation??null,
  formulaStatus:unique?matches[0].state:null,missing:unique?[...matches[0].missing]:[],
  canonicalMutation:false};
}
export function validateModeBuildR1083(fusion){
 const rows=fusion?.channels,formulas=fusion?.sourceFormulaContracts;
 if(!Array.isArray(rows)||rows.length!==241||new Set(rows.map(x=>x.id)).size!==241||!Array.isArray(formulas)||formulas.length!==20||new Set(formulas.map(x=>x.id)).size!==20)throw Error('MODE_BUILD_CONCEPTION_CENSUS');
 const catalog=rows.filter(x=>x.id.startsWith('SRC:')),canon=rows.filter(x=>x.id.startsWith('CANON:')),byId=new Map(formulas.map(x=>[x.id,x]));
 if(catalog.length!==179||canon.length!==62||rows.some(x=>x.resolutionContract?.independentEmpiricalWeight!==0||x.resolutionContract?.admissionAuthority!=='R125_UNCHANGED'))throw Error('MODE_BUILD_CONCEPTION_AUTHORITY');
 for(const row of catalog){
  const c=row.recordContract;
  if(c?.recordId!==row.id.slice(4)||c.scoreAuthority!=='SEMANTIC_ROUTING_SCORE_NOT_FORMULA_VALUE'||c.canonicalMutation!==false||!Array.isArray(c.candidateFormulaIds)||!Array.isArray(c.siblingIds)||!c.siblingIds.includes(c.recordId)||!c.candidateFormulaIds.every(id=>byId.has(id)))throw Error('MODE_BUILD_RECORD_IDENTITY');
  if(c.sourceFormulaId!==null){const f=byId.get(c.sourceFormulaId);if(!f||c.binding!=='UNIQUE_NAME_LINK_NOT_IDENTITY_PROOF'||c.siblingIds.length!==1||c.candidateFormulaIds.length!==1||c.candidateFormulaIds[0]!==f.id||c.formulaStatus!==f.state||JSON.stringify(c.missing)!==JSON.stringify(f.missing))throw Error('MODE_BUILD_FORMULA_LINK')}
  else if(c.formulaStatus!==null||c.missing.length!==0)throw Error('MODE_BUILD_UNBOUND_FORMULA');
 }
 for(const f of formulas){
  if(!/^M0(?:0[1-9]|1[0-9]|20)$/.test(f.id)||!['EXECUTED_EXACT','SOURCE_PACKET','DERIVED_RUNTIME','GATED_MISSING_INPUTS'].includes(f.state)||typeof f.formula!=='string'||typeof f.source!=='string'||!Array.isArray(f.inputs)||!Array.isArray(f.missing)||f.state==='GATED_MISSING_INPUTS'&&(f.value!==null||!f.missing.length)||f.state!=='GATED_MISSING_INPUTS'&&(f.missing.length!==0||!(typeof f.value==='string'||finite(f.value))))throw Error('MODE_BUILD_FORMULA_EVIDENCE');
 }
 if(canon.some(x=>x.recordContract?.scoreAuthority!=='CANON_LENS_ACTIVATION_NOT_FORMULA_VALUE'||x.recordContract.canonicalMutation!==false))throw Error('MODE_BUILD_CANON_LENS');
 return {sourceRecords:179,canonLenses:62,formulaContracts:20,linkedCatalog:catalog.filter(x=>x.recordContract.sourceFormulaId!==null).length,ambiguousCatalog:catalog.filter(x=>x.recordContract.binding==='AMBIGUOUS_NAME_LINK').length,gatedFormulas:formulas.filter(x=>x.state==='GATED_MISSING_INPUTS').length,canonicalMutation:false};
}
