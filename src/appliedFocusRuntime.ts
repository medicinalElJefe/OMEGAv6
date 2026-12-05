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
