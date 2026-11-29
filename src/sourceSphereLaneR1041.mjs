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
 if(!Number.isSafeInteger(lane)||lane<0||lane>=20736||seed?.schema!=='OMEGA_SPHERE_SOURCE_SEED_R1041'||seed.lane!==lane||seed.neighbor!==phaseNeighborR919(lane,lane%12)||!hex(seed.manifestSha256)||!hex(seed.regionSha256)||!hex(seed.neighborRegionSha256)||!unit(seed.value)||!unit(seed.neighborValue)||seed.authority!=='RELEASE_PROJECTED_SCAR_NOT_EMPIRICAL'||(seed.neighbor===lane&&seed.value!==seed.neighborValue))throw Error('SOURCE_PHASE_SEED_INVALID');
 const source={schema:seed.schema,lane,neighbor:seed.neighbor,manifestSha256:seed.manifestSha256,regionSha256:seed.regionSha256,neighborRegionSha256:seed.neighborRegionSha256,value:seed.value,neighborValue:seed.neighborValue,authority:seed.authority};
 const agent=agentId(0,lane),fabric=createFabric(),a=getAgent(fabric,agent);
 a.values.set(lane,source.value);a.values.set(source.neighbor,source.neighborValue);
 const phase=lane%12,sample=phaseSampleR918(fabric,agent,lane,phase),weight=sample.turn===0?0:.25;
 submitTask(fabric,{agent,inner:lane,kind:sample.turn===0?'OBSERVE':'PHASE_EXCHANGE',...(sample.turn===0?{}:{phase}),weight});
 const [receipt]=stepFabric(fabric,1),neighborAfter=sample.turn===0?receipt.after:receipt.neighborAfter,residual=(receipt.after+neighborAfter)-(source.value+source.neighborValue);
 if(!Number.isFinite(residual)||Math.abs(residual)>1e-12)throw Error('SOURCE_PHASE_CONSERVATION_FAILED');
 return {schema:'OMEGA_SOURCE_SPHERE_LANE_R1041',lane,source,phase,axis:sample.axis,turn:sample.turn,weight,before:source.value,after:receipt.after,neighborBefore:source.neighborValue,neighborAfter,residual,authority:'SOURCE_PROJECTED_INDEPENDENT_SPHERE_TRANSFORM_NOT_CANON',canonicalMutation:false};
}
export function replaySourceSphereLaneR1041(packet,lane,expectedSeed){
 const expected=computeSourceSphereLaneR1041(expectedSeed??packet?.source,lane);
 if(JSON.stringify(packet)!==JSON.stringify(expected))throw Error('SOURCE_PHASE_REPLAY_MISMATCH');
 return expected;
}
