// Additive conception-development policy. R125 and canonical decisions are unchanged.
export const DEVELOPMENT_POLICY_R14='R14_CONCEPTION_DEVELOPMENT_V1';
const states=new Set(['EXECUTED_EXACT','SOURCE_PACKET','DERIVED_RUNTIME','GATED_MISSING_INPUTS']);
const gates=new Set(['STAY','TURN','ESCALATE']);
const compare=(a,b)=>a<b?-1:a>b?1:0;
export function conceptionDevelopmentR14(p){
 if(!p||p.canonicalMutation!==false||p.modeFusion?.sourceCount!==179||p.modeFusion?.canonCount!==62||!Number.isInteger(p.lane)||p.lane<0||p.lane>=20736||!gates.has(p.sourceDecision)||!gates.has(p.driveGate?.decision)||![p.manifestSha256,p.regionSha256].every(h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h)))throw Error('DEVELOPMENT_CONTEXT_INVALID');
 const rows=p.sourceContracts;
 if(!Array.isArray(rows)||rows.length!==20||new Set(rows.map(r=>r?.[0])).size!==20)throw Error('DEVELOPMENT_CENSUS');
 const established=[],conceivable=[],unresolved=[],requests=[];
 for(const row of [...rows].sort((a,b)=>compare(a[0],b[0]))){
  if(!Array.isArray(row)||row.length!==4)throw Error('DEVELOPMENT_CONTRACT_INVALID');
  const [id,state,value,missing]=row;
  if(!/^M0(?:0[1-9]|1[0-9]|20)$/.test(id)||!states.has(state)||!Array.isArray(missing)||missing.some(x=>typeof x!=='string'||!x.trim())||new Set(missing).size!==missing.length)throw Error('DEVELOPMENT_CONTRACT_INVALID');
  const validValue=typeof value==='string'&&value.length>0||typeof value==='number'&&Number.isFinite(value);
  if(state==='GATED_MISSING_INPUTS'){
   if(value!==null||missing.length===0)throw Error('DEVELOPMENT_MISSING_INPUT_CONTRACT');
   unresolved.push({id,state,missing:[...missing].sort(compare),scope:'SOURCE_FORMULA_DEPENDENCY'});
   for(const dependency of [...missing].sort(compare))requests.push({id:'INPUT:'+id+':'+dependency,formulaId:id,dependency,action:'RECOVER_AND_VALIDATE_EXACT_INPUT',authority:'PROPOSAL_ONLY'});
  }else{
   if(!validValue||missing.length)throw Error('DEVELOPMENT_VALUE_CONTRACT');
   const item={id,state,value,scope:state==='EXECUTED_EXACT'?'EXACT_SOURCE_COMPUTATION':state==='SOURCE_PACKET'?'RECORDED_SOURCE_VALUE':'CONDITIONAL_RUNTIME_DERIVATION'};
   (state==='DERIVED_RUNTIME'?conceivable:established).push(item);
   if(state==='DERIVED_RUNTIME')requests.push({id:'DERIVATION:'+id,formulaId:id,action:'RECONSTRUCT_AND_TEST_DECLARED_DERIVATION',authority:'PROPOSAL_ONLY'});
  }
 }
 if(p.sourceDecision!==p.driveGate.decision)requests.unshift({id:'GATE:SOURCE_MODE188',action:'RECONCILE_GATE_DISAGREEMENT',sourceDecision:p.sourceDecision,driveDecision:p.driveGate.decision,authority:'PROPOSAL_ONLY'});
 return {schema:'OMEGA_CONCEPTION_DEVELOPMENT_R14',policy:DEVELOPMENT_POLICY_R14,lane:p.lane,manifestSha256:p.manifestSha256,regionSha256:p.regionSha256,
 coverage:{sourceRecords:179,canonLenses:62,formulaContracts:20,independentEmpiricalObservations:0,scope:'SHARED_CONTEXT_NOT_241_EXECUTORS'},
 established,conceivable,unresolved,requests,sourceDecision:p.sourceDecision,driveDecision:p.driveGate.decision,
 admissionAuthority:'R125_UNCHANGED',promotion:'NOT_EVALUATED',canonicalMutation:false,executionAuthorized:false};
}

// On-demand individual channel view. Do not materialize 4,997,376 objects or
// change fusion weights, source formula values, fingerprints or dispatch.
export function modeDevelopmentCensusR14(fusion){
 const rows=fusion?.channels,formulas=fusion?.sourceFormulaContracts;
 if(fusion?.schema!=='OMEGA_ALL_MODES_TRUTH_FUSION_R151'||fusion.canonicalMutation!==false||fusion.canonicalAdmissionAuthority!=='R125'||!Number.isInteger(fusion.address)||fusion.address<0||fusion.address>=20736||!Array.isArray(rows)||rows.length!==241||new Set(rows.map(x=>x.id)).size!==241||!Array.isArray(formulas)||formulas.length!==20||new Set(formulas.map(x=>x.id)).size!==20)throw Error('DEVELOPMENT_CHANNEL_CENSUS');
 const byId=new Map(formulas.map(f=>[f.id,f]));
 if(rows.filter(x=>x.id.startsWith('SRC:')).length!==179||rows.filter(x=>x.id.startsWith('CANON:')).length!==62)throw Error('DEVELOPMENT_CHANNEL_IDENTITY');
 const records=[...rows].sort((a,b)=>compare(a.id,b.id)).map(row=>{
  if(row.resolutionContract?.independentEmpiricalWeight!==0||row.resolutionContract?.admissionAuthority!=='R125_UNCHANGED')throw Error('DEVELOPMENT_CHANNEL_AUTHORITY');
  const base={id:row.id,name:row.name,provenance:row.provenance,identity:'ESTABLISHED_RECORDED_IDENTITY',independentEmpiricalWeight:0,admissionAuthority:'R125_UNCHANGED'};
  if(row.id.startsWith('CANON:')){
   if(row.recordContract?.scoreAuthority!=='CANON_LENS_ACTIVATION_NOT_FORMULA_VALUE'||row.provenance!=='CANON_AUTHORITY_LENS')throw Error('DEVELOPMENT_CANON_LENS');
   return {...base,status:'CONCEIVABLE',scope:'CANON_AUTHORITY_LENS_ONLY',formulaId:null,missing:[],next:'TEST_LENS_RELATION_WITHIN_EXISTING_AUTHORITY'};
  }
  const c=row.recordContract;
  if(c?.recordId!==row.id.slice(4)||!Array.isArray(c.candidateFormulaIds)||!Array.isArray(c.siblingIds)||!c.siblingIds.includes(c.recordId)||!c.candidateFormulaIds.every(id=>byId.has(id)))throw Error('DEVELOPMENT_CATALOG_LINK');
  if(c.sourceFormulaId===null){
   if(!['AMBIGUOUS_NAME_LINK','NO_EXPLICIT_FORMULA_LINK'].includes(c.binding))throw Error('DEVELOPMENT_CATALOG_BINDING');
   return {...base,status:'UNRESOLVED',scope:'CATALOG_TO_FORMULA_ASSOCIATION_NOT_PROVEN',binding:c.binding,formulaId:null,candidates:[...c.candidateFormulaIds],siblings:[...c.siblingIds],missing:[],next:c.candidateFormulaIds.length?'DISAMBIGUATE_SOURCE_IDENTITY':'RECOVER_EXPLICIT_FORMULA_IF_REQUIRED'};
  }
  const f=byId.get(c.sourceFormulaId);
  if(!f||c.binding!=='UNIQUE_NAME_LINK_NOT_IDENTITY_PROOF'||c.siblingIds.length!==1||c.candidateFormulaIds.length!==1||c.candidateFormulaIds[0]!==f.id||c.formulaStatus!==f.state||JSON.stringify(c.missing)!==JSON.stringify(f.missing)||!states.has(f.state))throw Error('DEVELOPMENT_FORMULA_LINK');
  if(f.state==='GATED_MISSING_INPUTS'&&(f.value!==null||!f.missing.length))throw Error('DEVELOPMENT_FORMULA_INPUTS');
  // A formula may be established as a computation while its association with
  // a named catalog entry remains conditional. Never use the legacy routing score.
  return {...base,status:f.state==='GATED_MISSING_INPUTS'?'UNRESOLVED':'CONCEIVABLE',scope:'CONDITIONAL_NAME_LINK_NOT_IDENTITY_PROOF',binding:c.binding,formulaId:f.id,formulaState:f.state,formulaEvidence:f.state==='EXECUTED_EXACT'||f.state==='SOURCE_PACKET'?'ESTABLISHED_IN_SOURCE_SCOPE':f.state==='DERIVED_RUNTIME'?'CONDITIONAL_DERIVATION':'UNRESOLVED',missing:[...f.missing],next:f.state==='GATED_MISSING_INPUTS'?'RECOVER_INPUT_AND_VERIFY_ASSOCIATION':'VERIFY_CATALOG_FORMULA_ASSOCIATION'};
 });
 return {schema:'OMEGA_MODE_DEVELOPMENT_CENSUS_R14',address:fusion.address,fingerprint:fusion.fingerprint,records,counts:{recordedIdentities:records.length,conceivable:records.filter(r=>r.status==='CONCEIVABLE').length,unresolved:records.filter(r=>r.status==='UNRESOLVED').length},canonicalMutation:false,executionAuthorized:false,admissionAuthority:'R125_UNCHANGED'};
}
