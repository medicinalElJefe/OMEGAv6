import {validateMode188EvidenceScopeR1188} from './mode188EvidenceScopeR1188.mjs';
import {DEVELOPMENT_POLICY_R14,conceptionDevelopmentR14} from './conceptionDevelopmentR14.mjs';
import {CONCEPTION_POLICY_R1083,modeConceptionR1083} from './sourceConceptionR1083.mjs';
// One R151/R311 source-derived authority context through the existing R125 hierarchy.
// R151 is evaluated from the canonical corpus at release build time, not presented
// as 241 live independent executors or observations. R125 remains admission authority.
export const MODE_CONTEXT_R1075='R151_SOURCE_FUSION';
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const unit=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1;
const address=x=>Number.isInteger(x)&&x>=0&&x<20736;
const gates=['STAY','TURN','ESCALATE'];
const operators=['CARRY','CONSTRUCT','PRUNE','TURN','ESCALATE'];
export function modeContextPolicyR1075(value){
 if(value===undefined||value===null)return null;
 if(value!==MODE_CONTEXT_R1075)throw Error('MODE_CONTEXT_POLICY_INVALID');
 return value;
}
export function compactFusionR1075(f){
 if(f?.schema!=='OMEGA_ALL_MODES_TRUTH_FUSION_R151'||f.channelCount!==241||f.sourceModeCount!==179||f.canonAuthorityCount!==62||f.canonicalMutation!==false||!Array.isArray(f.channels)||f.channels.length!==241||new Set(f.channels.map(x=>x.id)).size!==241)throw Error('MODE_FUSION_CENSUS_INVALID');
 const p=f.provenance,c=f.consensus,o=f.operator;
 const row={schema:'OMEGA_RELEASE_MODE_FUSION_R1075',address:f.address,sourceCount:179,canonCount:62,
  provenance:{trusted:p.trustedSourceChannels,catalog:p.catalogLensChannels,canon:p.canonLensChannels,gatedContracts:p.gatedSourceBacked},
  consensus:{trusted:c.trusted,catalog:c.catalog,canon:c.canon,fused:c.fused,dispersion:c.dispersion,agreement:c.agreement,confidence:c.truthConfidence},
  operator:{canonical:o.canonical,advisory:o.advisory,pressure:Object.fromEntries(operators.map(k=>[k,o.pressure[k]]))},
  fingerprint:f.fingerprint};
 validateFusionR1075(row,f.address);return row;
}
export function validateFusionR1075(f,lane){
 if(!address(lane)||f?.schema!=='OMEGA_RELEASE_MODE_FUSION_R1075'||f.address!==lane||f.sourceCount!==179||f.canonCount!==62||!f.provenance||!f.consensus||!f.operator||!/^[a-f0-9]{8}$/.test(f.fingerprint))throw Error('MODE_FUSION_IDENTITY_INVALID');
 const p=f.provenance,c=f.consensus,o=f.operator;
 if(![p.trusted,p.catalog,p.canon,p.gatedContracts].every(x=>Number.isInteger(x)&&x>=0)||p.trusted+p.catalog>179||p.canon!==62||p.gatedContracts>20||!['trusted','catalog','canon','fused','dispersion','agreement','confidence'].every(k=>unit(c[k]))||!operators.includes(o.canonical)||!operators.includes(o.advisory)||!operators.every(k=>unit(o.pressure?.[k])))throw Error('MODE_FUSION_VALUES_INVALID');
 return f;
}
export async function sourceModeContextR1075(reader,lane){
 if(!address(lane)||reader?.manifest?.modeFusionSchema!=='OMEGA_RELEASE_MODE_FUSION_R1075'||!hex(reader.manifestSha256))throw Error('MODE_FUSION_SOURCE_REQUIRED');
 const row=await reader.row(lane);validateFusionR1075(row.modeFusion,lane);
 const regionSha256=reader.manifest.regions[Math.floor(lane/144)]?.sha256;
 if(!hex(regionSha256)||row.address!==lane||row.stateId!==lane+1||!address(row.autoPing?.dataNext)||!gates.includes(row.metrics?.decision)||!row.mode188||!gates.includes(row.mode188.decision)||typeof row.mode188.sratio!=='number'||!Number.isFinite(row.mode188.sratio)||row.mode188.sratio<0||!Array.isArray(row.modes)||row.modes.length!==20)throw Error('MODE_FUSION_SOURCE_ROW_INVALID');
 const packet={schema:'OMEGA_SOURCE_MODE_CONTEXT_R1075',lane,manifestSha256:reader.manifestSha256,regionSha256,modeFusion:row.modeFusion,
  conceptionPolicy:DEVELOPMENT_POLICY_R14,sourceContracts:row.modes,driveGate:{ratio:row.mode188.sratio,decision:row.mode188.decision,packetGate:row.mode188.packetGate},...(row.mode188GeometryEvidence!==undefined?{mode188GeometryEvidence:validateMode188EvidenceScopeR1188(row.mode188GeometryEvidence)}:{}),sourceDecision:row.metrics.decision,sourceNext:row.autoPing.dataNext,
  authority:'RELEASE_PROJECTED_MODE_CONTEXT_NOT_EMPIRICAL',canonicalMutation:false};
 return validateModeContextR1075(packet,lane);
}
export function validateModeContextR1075(p,lane){
 if(!address(lane)||p?.schema!=='OMEGA_SOURCE_MODE_CONTEXT_R1075'||p.lane!==lane||!hex(p.manifestSha256)||!hex(p.regionSha256)||p.authority!=='RELEASE_PROJECTED_MODE_CONTEXT_NOT_EMPIRICAL'||p.canonicalMutation!==false||!address(p.sourceNext)||!gates.includes(p.sourceDecision)||!gates.includes(p.driveGate?.decision)||typeof p.driveGate.ratio!=='number'||!Number.isFinite(p.driveGate.ratio)||p.driveGate.ratio<0||typeof p.driveGate.packetGate!=='string')throw Error('MODE_CONTEXT_INVALID');
 validateFusionR1075(p.modeFusion,lane);
 if(p.mode188GeometryEvidence!==undefined)validateMode188EvidenceScopeR1188(p.mode188GeometryEvidence);
 if(p.conceptionPolicy!==undefined&&p.conceptionPolicy!==CONCEPTION_POLICY_R1083&&p.conceptionPolicy!==DEVELOPMENT_POLICY_R14)throw Error('CONCEPTION_POLICY_INVALID');
 const modes=p.sourceContracts;
 if(!Array.isArray(modes)||modes.length!==20||new Set(modes.map(x=>x[0])).size!==20||modes.some(x=>!Array.isArray(x)||x.length!==4||!/^M0(?:0[1-9]|1[0-9]|20)$/.test(x[0])||!['EXECUTED_EXACT','SOURCE_PACKET','DERIVED_RUNTIME','GATED_MISSING_INPUTS'].includes(x[1])||!(x[2]===null||typeof x[2]==='string'||typeof x[2]==='number'&&Number.isFinite(x[2]))||!Array.isArray(x[3])||x[3].some(v=>typeof v!=='string')))throw Error('MODE_CONTEXT_CONTRACTS_INVALID');
 return p;
}
// Source traversal is the existing R21 autoPing.dataNext mapping. A gate
// disagreement is retained, never averaged into a new canonical decision.
export function modeContextReturnR1075(p,lane){
 validateModeContextR1075(p,lane);
 const states=Object.fromEntries(['EXECUTED_EXACT','SOURCE_PACKET','DERIVED_RUNTIME','GATED_MISSING_INPUTS'].map(s=>[s,p.sourceContracts.filter(x=>x[1]===s).length]));
 return {schema:'OMEGA_MODE_CONTEXT_RETURN_R1075',source:p,sourceContracts:states,
  ...([CONCEPTION_POLICY_R1083,DEVELOPMENT_POLICY_R14].includes(p.conceptionPolicy)?{conception:modeConceptionR1083(p)}:{}),
  ...(p.conceptionPolicy===DEVELOPMENT_POLICY_R14?{development:conceptionDevelopmentR14(p)}:{}),
  traversal:{from:lane,next:p.sourceNext,sourceDecision:p.sourceDecision,driveDecision:p.driveGate.decision,gateAgreement:p.sourceDecision===p.driveGate.decision,advisoryOperator:p.modeFusion.operator.advisory,canonicalOperator:p.modeFusion.operator.canonical},
  canonicalMutation:false,authority:'SOURCE_CONTEXT_EVALUATED_NOT_CANON_ADMISSION'};
}
export function replayModeContextR1075(result,lane,expected){
 const p=expected??result?.source;
 const replay=modeContextReturnR1075(p,lane);
 if(JSON.stringify(replay)!==JSON.stringify(result))throw Error('MODE_CONTEXT_RETURN_DRIFT');
 return replay;
}
export async function bindModeBranchR1075(reader,m,b){
 if(m.modeContext!==MODE_CONTEXT_R1075)return;
 if(!reader||reader.manifestSha256!==m.sourceManifestSha256)throw Error('MODE_CONTEXT_SOURCE_MANIFEST_CHANGED');
 await Promise.all(b.cells.map(async c=>{c.modeContext=await sourceModeContextR1075(reader,c.lane)}));
}

export function foldModeReturnsR1076(prior,rows){
 const acc=prior?structuredClone(prior):{schema:'OMEGA_MODE_RECONVERGENCE_R1076',returned:0,sourceReadings:0,canonReadings:0,contracts:{EXECUTED_EXACT:0,SOURCE_PACKET:0,DERIVED_RUNTIME:0,GATED_MISSING_INPUTS:0},driveGates:{STAY:0,TURN:0,ESCALATE:0},gateDisagreement:0,operatorDisagreement:0,confidenceSum:0,agreementSum:0,canonicalMutation:false};
 for(const row of rows){
  if(!row.ok)continue;
  const returned=replayModeContextR1075(JSON.parse(row.resultJson).modeReturn,row.lane);
  acc.returned++;acc.sourceReadings+=179;acc.canonReadings+=62;
  for(const key of Object.keys(acc.contracts))acc.contracts[key]+=returned.sourceContracts[key];
  acc.driveGates[returned.traversal.driveDecision]++;
  if(!returned.traversal.gateAgreement)acc.gateDisagreement++;
  if(returned.traversal.canonicalOperator!==returned.traversal.advisoryOperator)acc.operatorDisagreement++;
  acc.confidenceSum+=returned.source.modeFusion.consensus.confidence;
  acc.agreementSum+=returned.source.modeFusion.consensus.agreement;
 }
 return acc;
}
export function summarizeModeReturnsR1076(acc,expected,completed){
 const a=acc??foldModeReturnsR1076(null,[]);
 if(a.returned!==completed||a.sourceReadings!==a.returned*179||a.canonReadings!==a.returned*62||Object.values(a.contracts).reduce((x,y)=>x+y,0)!==20*a.returned||Object.values(a.driveGates).reduce((x,y)=>x+y,0)!==a.returned||a.returned>expected)throw Error('MODE_RECONVERGENCE_ACCOUNTING_HELD');
 return {...a,expected,unreturned:expected-a.returned,complete:a.returned===expected,meanConfidence:a.returned?a.confidenceSum/a.returned:null,meanAgreement:a.returned?a.agreementSum/a.returned:null,authority:'RELEASE_PROJECTED_CONTEXT_COVERAGE_NOT_INDEPENDENT_TRUTH'};
}
