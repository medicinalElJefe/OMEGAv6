import {planDevelopmentR15,replayDevelopmentR15} from '../src/conceptionInvestigationPlanR15.mjs';
import assert from 'node:assert/strict';
import {conceptionDevelopmentR14 as f,modeDevelopmentCensusR14} from '../src/conceptionDevelopmentR14.mjs';
const make=()=>({canonicalMutation:false,lane:0,modeFusion:{sourceCount:179,canonCount:62},manifestSha256:'a'.repeat(64),regionSha256:'b'.repeat(64),sourceDecision:'STAY',driveGate:{decision:'TURN'},sourceContracts:Array.from({length:20},(_,i)=>['M0'+String(i+1).padStart(2,'0'),i<5?'EXECUTED_EXACT':i<10?'SOURCE_PACKET':i<15?'DERIVED_RUNTIME':'GATED_MISSING_INPUTS',i<15?i:null,i<15?[]:['measurement']])});
const p=make(),v=f(p);
assert.equal(v.established.length,10);assert.equal(v.conceivable.length,5);assert.equal(v.unresolved.length,5);
assert.equal(v.requests.length,11);assert.equal(v.requests[0].id,'GATE:SOURCE_MODE188');
assert.equal(v.executionAuthorized,false);assert.equal(v.promotion,'NOT_EVALUATED');
assert.deepEqual(f({...p,sourceContracts:[...p.sourceContracts].reverse()}),v);
for(const mutate of [q=>q.sourceContracts[19][2]=3,q=>q.sourceContracts[19][3]=[],q=>q.sourceContracts[19][0]=q.sourceContracts[0][0],q=>q.manifestSha256='bad',q=>q.canonicalMutation=true]){
 const q=make();mutate(q);assert.throws(()=>f(q));
}
console.log('R14 conception classification, exact missing dependencies, invariance, and rejection controls passed');

const formulas=p.sourceContracts.map(([id,state,value,missing])=>({id,state,value,missing}));
const resolutionContract={independentEmpiricalWeight:0,admissionAuthority:'R125_UNCHANGED'};
const catalog=Array.from({length:179},(_,i)=>{
 const id='catalog-'+i,f=i<20?formulas[i]:null;
 return {id:'SRC:'+id,name:i===20||i===21?'Duplicate':'Mode '+i,provenance:'CATALOG_LENS',resolutionContract,recordContract:{recordId:id,candidateFormulaIds:f?[f.id]:[],siblingIds:i===20||i===21?['catalog-20','catalog-21']:[id],sourceFormulaId:f?.id??null,binding:f?'UNIQUE_NAME_LINK_NOT_IDENTITY_PROOF':'NO_EXPLICIT_FORMULA_LINK',formulaStatus:f?.state??null,missing:f?.missing??[]}};
});
const canon=Array.from({length:62},(_,i)=>({id:'CANON:'+i,name:'Lens '+i,provenance:'CANON_AUTHORITY_LENS',resolutionContract,recordContract:{scoreAuthority:'CANON_LENS_ACTIVATION_NOT_FORMULA_VALUE'}}));
const fusion={schema:'OMEGA_ALL_MODES_TRUTH_FUSION_R151',canonicalMutation:false,canonicalAdmissionAuthority:'R125',address:0,fingerprint:'fixture',channels:[...catalog,...canon],sourceFormulaContracts:formulas};
const census=modeDevelopmentCensusR14(fusion);
assert.deepEqual(census.counts,{recordedIdentities:241,conceivable:77,unresolved:164});
assert.deepEqual(modeDevelopmentCensusR14({...fusion,channels:[...fusion.channels].reverse()}),census);
assert.equal(census.records.filter(x=>x.name==='Duplicate').length,2);
assert(census.records.every(x=>x.independentEmpiricalWeight===0));
const bad=structuredClone(fusion);bad.channels[0].recordContract.sourceFormulaId='M020';assert.throws(()=>modeDevelopmentCensusR14(bad));
const forgedWeight=structuredClone(fusion);forgedWeight.channels[0].resolutionContract.independentEmpiricalWeight=1;assert.throws(()=>modeDevelopmentCensusR14(forgedWeight));
console.log('R14 individual 241-channel census, identity and authority checks passed');

const fullFixture=structuredClone(fusion);
for(const f of fullFixture.sourceFormulaContracts){f.formula='fixture:'+f.id;f.source='fixture/source/'+f.id;f.inputs=['declared input'];}
for(const row of fullFixture.channels){if(row.id.startsWith('SRC:')){row.recordContract.scoreAuthority='SEMANTIC_ROUTING_SCORE_NOT_FORMULA_VALUE';row.recordContract.canonicalMutation=false;}else row.recordContract.canonicalMutation=false;}
const plan=planDevelopmentR15(fullFixture,{budget:12});
assert.equal(plan.proposals.length,12);
assert.equal(plan.considered,251);
assert.equal(plan.omitted,239);
assert.equal(plan.executionAuthorized,false);
assert.equal(plan.proposals.filter(x=>x.kind==='RECOVER_FORMULA_INPUT').length,5);
assert.equal(new Set(plan.proposals.filter(x=>x.kind==='RECOVER_FORMULA_INPUT').map(x=>x.id)).size,5);
assert.deepEqual(replayDevelopmentR15(fullFixture,plan),plan);
assert.deepEqual(planDevelopmentR15({...fullFixture,channels:[...fullFixture.channels].reverse(),sourceFormulaContracts:[...fullFixture.sourceFormulaContracts].reverse()},{budget:12}),plan);
const scoped=planDevelopmentR15(fullFixture,{target:'SRC:catalog-19',budget:64});
assert.deepEqual(scoped.proposals.map(x=>x.kind),['RECOVER_FORMULA_INPUT','VERIFY_ASSOCIATION']);
const duplicatePlan=planDevelopmentR15(fullFixture,{target:'SRC:catalog-20'});
assert.equal(duplicatePlan.proposals.length,1);
assert.deepEqual(duplicatePlan.proposals[0].modeIds,['SRC:catalog-20']);
assert.throws(()=>planDevelopmentR15(fullFixture,{target:'UNKNOWN'}),/PLAN_SCOPE/);
assert.throws(()=>planDevelopmentR15(fullFixture,{budget:0}),/PLAN_SCOPE/);
assert.throws(()=>planDevelopmentR15(fullFixture,{budget:65}),/PLAN_SCOPE/);
for(const mutate of [q=>q.proposals[0].expectedEvidence='forged',q=>q.executionAuthorized=true,q=>q.omitted=0,q=>q.receiptSha256='0'.repeat(64)]){
 const q=structuredClone(plan);mutate(q);assert.throws(()=>replayDevelopmentR15(fullFixture,q),/REPLAY_MISMATCH/);
}
const changedSource=structuredClone(fullFixture);changedSource.sourceFormulaContracts[0].source='changed';
assert.throws(()=>replayDevelopmentR15(changedSource,plan),/REPLAY_MISMATCH/);
const changedProof=structuredClone(fullFixture);changedProof.channels[0].recordContract.proof='changed';
assert.throws(()=>replayDevelopmentR15(changedProof,plan),/REPLAY_MISMATCH/);
console.log('R15 bounded planner, source-contract receipt, scoped identity, and tamper rejection passed');
