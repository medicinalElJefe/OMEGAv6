// R1041: source-bound scar projection, independent nested seed per addressed lane.
// Numerical replay does not authenticate exported source or imply empirical validity.
import {agentId,createFabric,getAgent,phaseNeighborR919,phaseSampleR918,submitTask,stepFabric} from './sphereAgentFabricR887.mjs';
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const unit=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1;
export function sphereInputR1041(value){if(value===undefined||value===null||value==='SYNTHETIC')return 'SYNTHETIC';if(value==='PROJECTED_SCAR')return value;throw Error('INVALID_SPHERE_INPUT')}
export async function sourceLaneSeedR1041(reader,lane){
 if(!Number.isSafeInteger(lane)||lane<0||lane>=20736)throw Error('INVALID_SOURCE_LANE');
 const neighbor=phaseNeighborR919(lane,lane%12),[a,b]=await Promise.all([reader.row(lane),reader.row(neighbor)]);
 const seed={schema:'OMEGA_SPHERE_SOURCE_SEED_R1041',lane,neighbor,manifestSha256:reader.manifestSha256,regionSha256:reader.manifest.regions[Math.floor(lane/144)].sha256,neighborRegionSha256:reader.manifest.regions[Math.floor(neighbor/144)].sha256,value:a.metrics.scar,neighborValue:b.metrics.scar,authority:'RELEASE_PROJECTED_SCAR_NOT_EMPIRICAL'};
 computeSourceSphereLaneR1041(seed,lane);return seed;
}
export function computeSourceSphereLaneR1041(seed,lane){
 if(!Number.isSafeInteger(lane)||lane<0||lane>=20736||!['OMEGA_SPHERE_SOURCE_SEED_R1041','OMEGA_SPHERE_CONTINUATION_SEED_R1042'].includes(seed?.schema)||seed.lane!==lane||seed.neighbor!==phaseNeighborR919(lane,lane%12)||!hex(seed.manifestSha256)||!hex(seed.regionSha256)||!hex(seed.neighborRegionSha256)||!unit(seed.value)||!unit(seed.neighborValue)||(seed.schema==='OMEGA_SPHERE_SOURCE_SEED_R1041'?seed.authority!=='RELEASE_PROJECTED_SCAR_NOT_EMPIRICAL':seed.authority!=='PERSISTED_PROJECTED_MODEL_STATE_NOT_EMPIRICAL'||!/^((organism|auto)_[a-f0-9-]{36})$/.test(seed.parentMissionId)||!hex(seed.parentResultSha256)||!Number.isInteger(seed.generation)||seed.generation<1||seed.generation>64)||(seed.neighbor===lane&&seed.value!==seed.neighborValue))throw Error('SOURCE_PHASE_SEED_INVALID');
 const source={schema:seed.schema,lane,neighbor:seed.neighbor,manifestSha256:seed.manifestSha256,regionSha256:seed.regionSha256,neighborRegionSha256:seed.neighborRegionSha256,value:seed.value,neighborValue:seed.neighborValue,authority:seed.authority,...(seed.schema==='OMEGA_SPHERE_CONTINUATION_SEED_R1042'?{parentMissionId:seed.parentMissionId,parentResultSha256:seed.parentResultSha256,generation:seed.generation,...(seed.coupledFieldSha256!==undefined?{coupledFieldSha256:seed.coupledFieldSha256,coupledParentSweepId:seed.coupledParentSweepId}:{})}:{})};
 if(source.coupledFieldSha256!==undefined&&(!hex(source.coupledFieldSha256)||!/^atlas_[a-f0-9-]{36}$/.test(source.coupledParentSweepId)))throw Error('COUPLED_SEED_LINEAGE_INVALID');
 const calculation=computeProjectedLaneValuesR1051(lane,source.value,source.neighborValue);
 return {schema:'OMEGA_SOURCE_SPHERE_LANE_R1041',lane,source,...calculation,authority:'SOURCE_PROJECTED_INDEPENDENT_SPHERE_TRANSFORM_NOT_CANON',canonicalMutation:false};
}
export function computeProjectedLaneValuesR1051(lane,value,neighborValue){
 if(!Number.isSafeInteger(lane)||lane<0||lane>=20736||!unit(value)||!unit(neighborValue))throw Error('PROJECTED_LANE_VALUES_INVALID');
 const neighbor=phaseNeighborR919(lane,lane%12);
 if(neighbor===lane&&value!==neighborValue)throw Error('PROJECTED_NEUTRAL_VALUE_MISMATCH');
 const agent=agentId(0,lane),fabric=createFabric(),a=getAgent(fabric,agent);
 a.values.set(lane,value);a.values.set(neighbor,neighborValue);
 const phase=lane%12,sample=phaseSampleR918(fabric,agent,lane,phase),weight=sample.turn===0?0:.25;
 submitTask(fabric,{agent,inner:lane,kind:sample.turn===0?'OBSERVE':'PHASE_EXCHANGE',...(sample.turn===0?{}:{phase}),weight});
 const [receipt]=stepFabric(fabric,1),neighborAfter=sample.turn===0?receipt.after:receipt.neighborAfter,residual=(receipt.after+neighborAfter)-(value+neighborValue);
 if(!Number.isFinite(residual)||Math.abs(residual)>1e-12)throw Error('SOURCE_PHASE_CONSERVATION_FAILED');
 return {phase,axis:sample.axis,turn:sample.turn,weight,before:value,after:receipt.after,neighborBefore:neighborValue,neighborAfter,residual};
}

export function replaySourceSphereLaneR1041(packet,lane,expectedSeed){
 const expected=computeSourceSphereLaneR1041(expectedSeed??packet?.source,lane);
 if(JSON.stringify(packet)!==JSON.stringify(expected))throw Error('SOURCE_PHASE_REPLAY_MISMATCH');
 return expected;
}

export function continuationSeedR1042(previous,lane,parentMissionId,parentResultSha256,generation,coupling=null){
 const p=replaySourceSphereLaneR1041(previous,lane);
 if(generation!==(p.source.generation??0)+1)throw Error('SOURCE_GENERATION_MISMATCH');
 const {coupledFieldSha256,coupledParentSweepId,...prior}=p.source;
 const seed={...prior,schema:'OMEGA_SPHERE_CONTINUATION_SEED_R1042',value:coupling?coupling.values[lane]:p.after,neighborValue:coupling?coupling.values[p.source.neighbor]:p.neighborAfter,authority:'PERSISTED_PROJECTED_MODEL_STATE_NOT_EMPIRICAL',parentMissionId,parentResultSha256,generation,...(coupling?{coupledFieldSha256:coupling.sha256,coupledParentSweepId:coupling.parentSweepId}:{})};
 computeSourceSphereLaneR1041(seed,lane);return seed;
}
