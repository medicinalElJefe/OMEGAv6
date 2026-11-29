// Exact R1043 projected exchange transfer. Byte consistency and mathematical
// replay do not authenticate the origin of a portable packet or prove Canon.
import {correlateFieldR999} from './saiRelationalLearningR992.mjs';
import {resultDigestR1012} from './sphereResultBytesR1012.mjs';
export const MAX_COUPLED_TRANSFER_R1050=2097152;
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const atlas=x=>typeof x==='string'&&/^atlas_[a-f0-9-]{36}$/.test(x);
const unit=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1;
const dense=x=>Array.isArray(x)&&x.length===20736&&Array.from(x).every(unit);
export async function replayCoupledFieldR1050(field,sha256){
 if(field?.schema!=='OMEGA_ATLAS_COUPLED_FIELD_R1043'||field.canonicalMutation!==false||!atlas(field.parentSweepId)||!hex(field.parentCoverageSha256)||!hex(field.sourceManifestSha256)||!hex(sha256)||!dense(field.input)||!dense(field.values))throw Error('COUPLED_FIELD_RECEIPT_INVALID');
 const serialized=JSON.stringify(field);
 if(new TextEncoder().encode(serialized).length>MAX_COUPLED_TRANSFER_R1050||await resultDigestR1012(serialized)!==sha256)throw Error('COUPLED_FIELD_DIGEST_MISMATCH');
 const r=correlateFieldR999(field.input,{weight:.0625,steps:1});
 if(field.weight!==r.weight||field.steps!==r.steps||field.initial!==r.initial||field.total!==r.total||field.residual!==r.residual||field.edges!==r.edges||field.values.some((v,i)=>v!==r.values[i]))throw Error('COUPLED_FIELD_REPLAY_MISMATCH');
 return field;
}
export async function verifyCoupledTransferR1050(packet){
 if(packet?.schema!=='OMEGA_ATLAS_COUPLED_TRANSFER_R1050'||!atlas(packet.sweepId)||!Number.isSafeInteger(packet.generation)||packet.generation<1||packet.generation>64||packet.canonicalMutation!==false||packet.authority!=='COORDINATOR_FIELD_EXCHANGE_ORIGIN_NOT_AUTHENTICATED_OFFLINE'||packet.sweepId===packet.field?.parentSweepId||!hex(packet.transferSha256))throw Error('COUPLED_TRANSFER_INVALID');
 const body={schema:packet.schema,sweepId:packet.sweepId,generation:packet.generation,fieldSha256:packet.fieldSha256,field:packet.field,canonicalMutation:false,authority:packet.authority};
 if(await resultDigestR1012(JSON.stringify(body))!==packet.transferSha256)throw Error('COUPLED_TRANSFER_DIGEST_MISMATCH');
 await replayCoupledFieldR1050(packet.field,packet.fieldSha256);
 return {...body,transferSha256:packet.transferSha256};
}
export async function packCoupledTransferR1050(group,field){
 const body={schema:'OMEGA_ATLAS_COUPLED_TRANSFER_R1050',sweepId:group.id,generation:group.continuationDepth,fieldSha256:group.coupledField.sha256,field,canonicalMutation:false,authority:'COORDINATOR_FIELD_EXCHANGE_ORIGIN_NOT_AUTHENTICATED_OFFLINE'};
 const packet=await verifyCoupledTransferR1050({...body,transferSha256:await resultDigestR1012(JSON.stringify(body))});
 if(field.parentSweepId!==group.continuationOf||field.parentCoverageSha256!==group.coupledField.parentCoverageSha256||field.sourceManifestSha256!==group.sourceManifestSha256)throw Error('COUPLED_TRANSFER_GROUP_MISMATCH');
 return packet;
}
export async function decodeCoupledTransferR1050(text){
 if(typeof text!=='string'||!text.length||new TextEncoder().encode(text).length>MAX_COUPLED_TRANSFER_R1050)throw Error('COUPLED_TRANSFER_BOUND');
 return verifyCoupledTransferR1050(JSON.parse(text));
}
export function coupledPixelR1050(packet,address){
 if(!Number.isSafeInteger(address)||address<0||address>=20736||packet?.field?.values?.length!==20736||!unit(packet.field.values[address]))throw Error('COUPLED_PIXEL_INVALID');
 return packet.field.values[address];
}
