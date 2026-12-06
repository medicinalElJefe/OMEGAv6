// R791 exact returned-array coverage and field-specific visual encodings.
// No display value confers calibration, physical measurement or Canon authority.
export const LENS_FIELDS_R791={
 SOURCE:['Observed optical luminance','normalized optical luminance'],
 AMPLITUDE:['Optical intensity / gradient proxy','relative optical index'],
 PHASE:['Optical gradient direction','normalized direction cycle'],
 COHERENCE:['Temporal optical similarity proxy','relative similarity'],
 INTERFEROGRAM:['Signed optical luminance change','normalized signed optical difference'],
 DEFORMATION:['Optical change / curvature proxy','relative signed proxy, not displacement'],
 ELEVATION:['Optical gradient relief proxy','relative optical index, not height'],
 POLARIMETRY:['RGB channel spread','relative optical index, not radar polarization'],
 MULTI_BAND:['Optical intensity / color mixture','relative optical index'],
 TIME_STACK:['Two-date optical change','relative optical difference'],
 SCAR_UNCERTAINTY:['Optical residual burden','relative uncertainty index'],
 PROOF:['Computed optical support index','relative support, not admission proof']
};
/** @param {ArrayLike<number>|undefined} values @param {number} width @param {number} height @param {ArrayLike<number>} [mask] */
export function arrayCoverageR791(values,width,height,mask){
 const expected=width*height;
 const dimensions=Number.isSafeInteger(width)&&Number.isSafeInteger(height)&&width>0&&height>0&&Number.isSafeInteger(expected);
 const shape=dimensions&&!!values&&values.length===expected&&(!mask||mask.length===expected);
 let actual=0,masked=0,nonfinite=0,min=Infinity,max=-Infinity;
 if(shape)for(let i=0;i<expected;i++){
  if(mask&&mask[i]!==1){masked++;continue}
  const v=values[i];if(!Number.isFinite(v)){nonfinite++;continue}
  actual++;min=Math.min(min,v);max=Math.max(max,v);
 }
 return{expected:dimensions?expected:0,actual,masked,nonfinite,shape,bound:actual>0,complete:shape&&actual===expected,range:actual?[min,max]:null};
}
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
const ramp=(stops,t)=>{const u=t*(stops.length-1),i=Math.min(stops.length-2,Math.floor(u));return mix(stops[i],stops[i+1],u-i)};
export function lensRgbR791(view,value,proxy=false){
 if(!Number.isFinite(value))return null;
 const t=Math.max(0,Math.min(1,value));
 if(view==='PHASE'||(view==='INTERFEROGRAM'&&!proxy)){
  const a=t*2*Math.PI;return [0,2*Math.PI/3,4*Math.PI/3].map(p=>Math.round(128+110*Math.cos(a+p)));
 }
 if(view==='INTERFEROGRAM'||view==='DEFORMATION'||view==='MULTI_BAND'&&!proxy)return ramp([[31,76,154],[225,231,233],[172,55,38]],t);
 if(view==='COHERENCE')return ramp([[24,30,48],[37,117,145],[232,245,180]],t);
 if(view==='ELEVATION')return ramp([[30,64,91],[62,119,87],[181,156,106],[250,244,222]],t);
 if(view==='POLARIMETRY')return ramp([[38,31,65],[76,114,174],[225,177,83]],t);
 if(view==='MULTI_BAND')return ramp([[22,40,69],[40,152,148],[241,212,114]],t);
 if(view==='TIME_STACK')return ramp([[18,27,43],[74,113,188],[246,203,91]],t);
 if(view==='SCAR_UNCERTAINTY')return ramp([[23,49,58],[174,134,63],[230,79,52]],t);
 if(view==='PROOF')return ramp([[27,35,43],[36,128,117],[221,239,198]],t);
 const q=Math.round(t*255);return [q,q,q];
}
/** @param {string} view @param {number} width @param {number} height @param {(i:number)=>number|null|undefined} read @param {{proxy?:boolean,sourceRgb?:Uint8ClampedArray}} [options] */
export function lensImageR791(view,width,height,read,{proxy=false,sourceRgb}={}){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>262144)throw Error('LENS_RENDER_SIZE_HELD');
 const n=width*height,rgba=new Uint8ClampedArray(n*4);let actual=0;
 for(let i=0;i<n;i++){
  const value=read(i);
  if(!Number.isFinite(value))continue;
  if(view==='SOURCE'&&sourceRgb?.length===n*4&&sourceRgb[i*4+3]<26)continue;
  const rgb=view==='SOURCE'&&sourceRgb?.length===n*4?Array.from(sourceRgb.subarray(i*4,i*4+3)):lensRgbR791(view,value,proxy);
  if(!rgb)continue;
  rgba.set([...rgb,255],i*4);actual++;
 }
 return{rgba,actual,width,height};
}

// Explicit render admission: native evidence first, then bounded optical data,
// then source-only returned catalogue context. Demonstrations require consent.
export function lensAdmissionR791({view,maskHeld=false,nativeBound=false,lemmaBound=false,contextPreviewUrl,allowDemo=false}){
 if(maskHeld)return 'HELD';
 if(nativeBound)return 'NATIVE';
 if(lemmaBound)return 'OPTICAL';
 if(view==='SOURCE'&&typeof contextPreviewUrl==='string'&&contextPreviewUrl.trim())return 'CONTEXT';
 return allowDemo?'DEMO':'HELD';
}

// Readout semantics follow the selected admitted optical field, never the
// underlying SAR mission metadata. All optical indices are normalized.
const OPTICAL_GUIDES_R791={
 SOURCE:['darker optical return','brighter optical return'],
 AMPLITUDE:['lower relative optical index','higher relative optical index'],
 PHASE:['direction cycle start (0)','direction cycle end (1)'],
 COHERENCE:['lower optical similarity','higher optical similarity'],
 INTERFEROGRAM:['negative optical change','positive optical change'],
 DEFORMATION:['lower signed optical proxy','higher signed optical proxy'],
 ELEVATION:['lower optical relief index','higher optical relief index'],
 POLARIMETRY:['lower RGB channel spread','higher RGB channel spread'],
 MULTI_BAND:['lower optical mixture index','higher optical mixture index'],
 TIME_STACK:['less two-date optical change','more two-date optical change'],
 SCAR_UNCERTAINTY:['lower optical residual burden','higher optical residual burden'],
 PROOF:['lower computed optical support','higher computed optical support']
};
export function opticalReadoutR791(view,coverage,anchors){
 if(!Object.hasOwn(LENS_FIELDS_R791,view)||!coverage?.shape||!coverage.bound||!coverage.range||!anchors?.sourceLayer||!anchors.currentDate||!anchors.previousDate)return null;
 const [meaning,units]=LENS_FIELDS_R791[view], [low,high]=OPTICAL_GUIDES_R791[view];
 const evidence=view==='SOURCE'?'OBSERVED OPTICAL CONTEXT':'DERIVED_TRIANGULATED';
 // SOURCE uses this scale for luminance while its image retains the observed RGB.
 const stops=Array.from({length:13},(_,i)=>'rgb('+lensRgbR791(view,i/12,true).join(',')+')');
 const gradient='linear-gradient(90deg, '+stops.join(', ')+')';
 return {meaning,units,low,high,gradient,evidence,coverage:coverage.actual+'/'+coverage.expected+' valid samples',range:coverage.range.map(v=>Number(v.toPrecision(4))).join(' … '),source:anchors.sourceLayer,dates:view==='SOURCE'?anchors.currentDate:anchors.currentDate+' / '+anchors.previousDate,physicalSarAdmitted:false};
}
