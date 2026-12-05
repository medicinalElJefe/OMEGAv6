import {modeDevelopmentCensusR14} from './conceptionDevelopmentR14.mjs';
import {validateModeBuildR1083} from './sourceConceptionR1083.mjs';
import {hashText} from './system/portableSha256.mjs';
// Prioritization is an explicit routing heuristic, not evidence or execution authority.
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort(cmp).map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
const digest=x=>hashText(canonical(x));
export function planDevelopmentR15(fusion,{target='ALL',budget=12}={}){
 validateModeBuildR1083(fusion);
 const census=modeDevelopmentCensusR14(fusion),records=census.records;
 if(!Number.isSafeInteger(budget)||budget<1||budget>64||typeof target!=='string'||target!=='ALL'&&!records.some(r=>r.id===target))throw Error('DEVELOPMENT_PLAN_SCOPE');
 const formulas=[...fusion.sourceFormulaContracts].sort((a,b)=>cmp(a.id,b.id)).map(f=>({id:f.id,state:f.state,formula:f.formula,source:f.source,inputs:f.inputs,missing:[...f.missing].sort(cmp),value:f.value}));
 const contracts=[...fusion.channels].sort((a,b)=>cmp(a.id,b.id)).map(r=>({id:r.id,recordContract:r.recordContract,resolutionContract:r.resolutionContract}));
 const snapshotSha256=digest({address:census.address,fingerprint:census.fingerprint,records,formulas,contracts});
 const selected=target==='ALL'?records:records.filter(r=>r.id===target);
 const options=[];
 const add=(kind,tier,subject,modeIds,detail)=>options.push({id:JSON.stringify([kind,subject]),kind,tier,subject,modeIds:[...modeIds].sort(cmp),...detail,authority:'INVESTIGATION_PROPOSAL_ONLY'});
 for(const f of formulas){
  // A conditional name link cannot establish that a formula belongs to a mode.
  const related=selected.filter(r=>r.formulaId===f.id).map(r=>r.id);
  if(target!=='ALL'&&!related.length)continue;
  if(f.state==='GATED_MISSING_INPUTS'){
   for(const input of f.missing)add('RECOVER_FORMULA_INPUT',0,[f.id,input],related,{formulaId:f.id,input,source:f.source,prerequisites:[],expectedEvidence:'TRACEABLE_INPUT_WITH_UNITS_AND_VALIDATED_DOMAIN'});
  }else if(f.state==='DERIVED_RUNTIME')add('VERIFY_DERIVATION',2,[f.id],related,{formulaId:f.id,source:f.source,prerequisites:[],expectedEvidence:'RECONSTRUCT_DECLARED_DERIVATION_AND_COMPARE_CONTROL'});
 }
 for(const r of selected){
  if(r.id.startsWith('CANON:')){
   add('TEST_LENS',5,[r.id],[r.id],{prerequisites:[],expectedEvidence:'TYPED_LENS_RELATION_WITHIN_EXISTING_AUTHORITY'});continue;
  }
  if(!r.formulaId){
   const ambiguous=r.binding==='AMBIGUOUS_NAME_LINK';
   add(ambiguous?'DISAMBIGUATE_ASSOCIATION':'RECOVER_ASSOCIATION',ambiguous?1:4,[r.id],[r.id],{candidateFormulaIds:[...r.candidates].sort(cmp),siblingIds:[...r.siblings].sort(cmp),prerequisites:[],expectedEvidence:'EXPLICIT_SOURCE_IDENTITY_OR_DOCUMENTED_NO_FORMULA_REQUIRED'});continue;
  }
  // Binding and input validity are independent questions; neither proves the other.
  add('VERIFY_ASSOCIATION',3,[r.id,r.formulaId],[r.id],{formulaId:r.formulaId,prerequisites:[],expectedEvidence:'EXPLICIT_CATALOG_TO_FORMULA_SOURCE_RELATION'});
 }
 options.sort((a,b)=>a.tier-b.tier||b.modeIds.length-a.modeIds.length||cmp(a.id,b.id));
 if(new Set(options.map(x=>x.id)).size!==options.length)throw Error('DEVELOPMENT_PLAN_DUPLICATE');
 const body={schema:'OMEGA_DEVELOPMENT_PLAN_R15',policy:'TYPED_DEPENDENCY_PRIORITY_V1',address:census.address,snapshotSha256,target,budget,considered:options.length,omitted:Math.max(0,options.length-budget),proposals:options.slice(0,budget),priorityBoundary:'BLOCKER_CLASS_THEN_CONDITIONAL_MODE_COVERAGE_NOT_INFORMATION_GAIN',authority:'LOCAL_CORPUS_PROPOSAL_NOT_EMPIRICAL',canonicalMutation:false,executionAuthorized:false,admissionAuthority:'R125_UNCHANGED'};
 return {...body,receiptSha256:digest(body)};
}
export function replayDevelopmentR15(fusion,receipt){
 if(receipt?.schema!=='OMEGA_DEVELOPMENT_PLAN_R15')throw Error('DEVELOPMENT_PLAN_SCHEMA');
 const actual=planDevelopmentR15(fusion,{target:receipt.target,budget:receipt.budget});
 if(canonical(receipt)!==canonical(actual))throw Error('DEVELOPMENT_PLAN_REPLAY_MISMATCH');
 return actual;
}
