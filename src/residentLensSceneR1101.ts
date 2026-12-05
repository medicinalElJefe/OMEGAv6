import {mandalaLensWeight,mandalaLensDescriptor,type Mandala20736Field,type FieldLens} from './mandala20736Runtime';
import {LENS_CALCULUS} from './lensCalculus';
import {colorAtlasFieldR734} from './atlasFieldRasterR734.mjs';
import {compileSourceSceneR1101} from './sourceSceneR1101.mjs';
export const RESIDENT_LENSES_R1101=Object.keys(LENS_CALCULUS) as FieldLens[];
const cache=new WeakMap<Mandala20736Field,Map<string,ReturnType<typeof compileSourceSceneR1101>>>();
export function compileResidentLensSceneR1101(field:Mandala20736Field,channel:string){
 let byChannel=cache.get(field);if(!byChannel){byChannel=new Map();cache.set(field,byChannel)}
 const cached=byChannel.get(channel);if(cached)return cached;
 let scene:ReturnType<typeof compileSourceSceneR1101>;
 if(channel.startsWith('LENS:')){
  const name=channel.slice(5) as FieldLens;
  if(!RESIDENT_LENSES_R1101.includes(name))throw Error('RESIDENT_LENS_UNKNOWN');
  if(field.count!==20736)throw Error('RESIDENT_LENS_SHAPE');
  const values=Float32Array.from({length:field.count},(_,i)=>mandalaLensWeight(field,i,name));
  const minimum=Math.min(...values),maximum=Math.max(...values),rgba=new Uint8ClampedArray(field.count*4);
  if(!values.every(Number.isFinite))throw Error('RESIDENT_LENS_NONFINITE');
  const colors=Array.from(values,(v,i)=>{const rgb=colorAtlasFieldR734(v,minimum,maximum,false);rgba.set([...rgb,255],4*i);return 'rgb('+rgb.join(',')+')'});
  const descriptor=mandalaLensDescriptor(name);
  scene={field,raster:{channel,label:descriptor.family,values,rgba,minimum,maximum,authority:'EXISTING_MANDALA_CALCULUS_LENS',descriptor,canonicalMutation:false,physicalMeasurement:false},colors,authority:'RELEASE_MANDALA_PROJECTION_NOT_PHYSICAL_SPACE'} as ReturnType<typeof compileSourceSceneR1101>;
 }else scene=compileSourceSceneR1101(field,channel);
 // Bound the cache; original source arrays retain their identity.
 if(byChannel.size>=4)byChannel.delete(byChannel.keys().next().value!);
 byChannel.set(channel,scene);return scene;
}
