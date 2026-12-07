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

// R792: two returned observations and one derived change field, never an
// invented animation. The earlier image is held unless its admitted identity,
// dimensions and current pair are all present. Pixel validity follows R791.
export function temporalFramesR792(lemma){
 if(lemma?.state!=='READY'||!lemma.anchors?.evidenceBound||!lemma.anchors.evidenceHash||!lemma.anchors.sourceLayer)return null;
 const n=lemma.resolution,N=n*n,a=lemma.sourceRgb,b=lemma.previousRgb,change=lemma.fields?.TIME_STACK,mask=lemma.pairMask;
 const current=lemma.anchors.currentDate,previous=lemma.anchors.previousDate;
 if(!Number.isSafeInteger(n)||n<1||n>256||!(a instanceof Uint8ClampedArray)||!(b instanceof Uint8ClampedArray)||a.length!==N*4||b.length!==N*4||!change||change.length!==N||!mask||mask.length!==N||!/^\d{4}-\d{2}-\d{2}$/.test(current||'')||!/^\d{4}-\d{2}-\d{2}$/.test(previous||'')||previous>=current)return null;
 const days=(Date.parse(current)-Date.parse(previous))/86400000;
 if(!Number.isSafeInteger(days)||days<1||new Date(Date.parse(current)).toISOString().slice(0,10)!==current||new Date(Date.parse(previous)).toISOString().slice(0,10)!==previous)return null;
 const frame=(rgb,date)=>({date,image:lensImageR791('SOURCE',n,n,i=>rgb[i*4+3]>=26?(.2126*rgb[i*4]+.7152*rgb[i*4+1]+.0722*rgb[i*4+2])/255:NaN,{proxy:true,sourceRgb:rgb})});
 const earlier=frame(b,previous),later=frame(a,current),difference=lensImageR791('TIME_STACK',n,n,i=>mask[i]===1&&a[i*4+3]>=26&&b[i*4+3]>=26?change[i]:NaN,{proxy:true});
 if(!earlier.image.actual||!later.image.actual||!difference.actual||difference.actual!==arrayCoverageR791(change,n,n,mask).actual)return null;
 return {earlier,later,difference,days,source:lemma.anchors.sourceLayer,evidenceHash:lemma.anchors.evidenceHash,positions:N,observations:2,physicalSarAdmitted:false};
}

// R793: inspect one returned grid address across all 12 fields. Grid indices
// are not surveyed coordinates or independent physical measurements.
export function opticalSampleR793(lemma,row,column){
 const n=lemma?.resolution,N=n*n,anchors=lemma?.anchors;
 if(lemma?.state!=='READY'||!anchors?.evidenceBound||!anchors.evidenceHash||!anchors.sourceLayer||!anchors.currentDate||!anchors.previousDate||anchors.previousDate>=anchors.currentDate||!Number.isSafeInteger(n)||n<1||n>256||!Number.isInteger(row)||!Number.isInteger(column)||row<0||column<0||row>=n||column>=n)return null;
 const a=lemma.sourceRgb,b=lemma.previousRgb,sourceMask=lemma.sourceMask,pairMask=lemma.pairMask;
 if(!(a instanceof Uint8ClampedArray)||!(b instanceof Uint8ClampedArray)||a.length!==N*4||b.length!==N*4||sourceMask?.length!==N||pairMask?.length!==N)return null;
 const index=row*n+column,offset=index*4;
 const rgb=bytes=>bytes[offset+3]>=26?Array.from(bytes.subarray(offset,offset+3)):null;
 const current=rgb(a),previous=rgb(b);
 const fields=Object.entries(LENS_FIELDS_R791).map(([view,[meaning,units]])=>{
  const field=lemma.fields?.[view],mask=view==='SOURCE'?sourceMask:pairMask;
  const shape=field?.length===N;
  const maskValid=mask[index]===1,sourceValid=Boolean(current&&(view==='SOURCE'||previous));
  const value=shape&&maskValid&&sourceValid&&Number.isFinite(field[index])?field[index]:null;
  const state=!shape?'UNBOUND':!maskValid||!sourceValid?'MASKED':value===null?'NONFINITE':'VALID';
  return {view,meaning,units,value,state,rgb:value===null?null:view==='SOURCE'?current:lensRgbR791(view,value,true)};
 });
 return {row,column,index,resolution:n,source:anchors.sourceLayer,currentDate:anchors.currentDate,previousDate:anchors.previousDate,evidenceHash:anchors.evidenceHash,current,previous,fields,physicalSarAdmitted:false};
}

// R794: describe the actual admitted field. These are explanatory definitions
// of the existing R791 optical compiler, not new scientific measurements.
const OPTICAL_EXPLANATIONS_R794={
 SOURCE:['The returned satellite image in its original sampled RGB colors.','Look for visible surface and cloud patterns. The luminance legend describes brightness, not the meaning of every RGB color.','Luminance = (0.2126 R + 0.7152 G + 0.0722 B) / 255.','Not calibrated radar backscatter or a survey of the ground beneath clouds.'],
 AMPLITUDE:['A relative index combining current image brightness and local brightness gradients.','Brighter gray indicates a larger combined optical index; edges and bright areas may both contribute.','clamp(0.35 L + 1.95 g), where g is the magnitude of the local luminance gradient.','Not measured radar amplitude or calibrated backscatter.'],
 PHASE:['The direction of local change in optical luminance.','Hue encodes direction, not strength. The two ends of the cyclic scale meet. Flat neighborhoods have no meaningful directional interpretation.','(atan2(gy, gx) + π) / (2π).','Not interferometric radar phase or a displacement measurement.'],
 COHERENCE:['An optical similarity index combining two-date luminance difference, local variation and the available cloud penalty.','Higher values indicate smaller penalties under this model; they do not establish radar coherence.','clamp(1 − 1.35 |L − P| − 0.85 √V − 0.18 C).','Not complex SAR coherence or a probability of accuracy.'],
 INTERFEROGRAM:['A signed comparison of current and earlier optical luminance.','Blue indicates darker current luminance, the neutral midpoint represents zero difference, and red indicates brighter current luminance.','clamp(0.5 + 1.8 (L − P)).','Not a radar interferogram; illumination, cloud or other optical changes can produce the same pattern.'],
 DEFORMATION:['A signed optical index combining two-date luminance difference and local spatial curvature.','Colors distinguish lower and higher values around the midpoint. Local edges and optical changes can contribute.','clamp(0.5 + 1.1 (L − P) + 0.8 D), where D is the four-neighbor luminance Laplacian.','Not ground movement, a direction of physical movement, or displacement in meters.'],
 ELEVATION:['A relative relief-like index constructed from optical brightness gradients.','The terrain-like palette reveals gradient structure; it is not a height scale.','clamp(0.5 − 0.7 gx − 0.7 gy + 0.8 g).','Not a digital elevation model, elevation in meters or terrain reconstruction.'],
 POLARIMETRY:['The spread between the largest and smallest current RGB channels.','Higher values show larger channel separation, not a particular material or radar polarization.','clamp(1.5 × (max(R,G,B) − min(R,G,B)) / 255).','Not polarimetric SAR or a measured scattering matrix.'],
 MULTI_BAND:['A mixture of current optical luminance and RGB channel spread.','Higher values indicate a larger combined index; brightness and color variation can both contribute.','clamp(0.55 L + 0.45 × (max(R,G,B) − min(R,G,B)) / 255).','Not independently measured radar frequency bands or a multispectral retrieval.'],
 TIME_STACK:['The magnitude of luminance change between the two returned dates.','Higher values indicate larger optical differences. Compare the earlier and later RGB images to investigate possible causes.','clamp(2.4 |L − P|).','Only two observations are bound; no intermediate dates or physical motion are inferred.'],
 SCAR_UNCERTAINTY:['A model-defined residual burden combining temporal difference, local variation and available weather penalties.','Higher values indicate greater modeled burden. They are not a calibrated uncertainty probability.','clamp(0.6 |L − P| + 0.45 √V + 0.35 C + 0.08 W).','Not an independently measured error or statistical confidence interval.'],
 PROOF:['A computed optical support index combining the residual burden and optical similarity.','Higher support means lower modeled burden and higher modeled similarity. Coverage separately counts valid samples.','clamp((1 − scar) × (0.58 + 0.42 coherence)).','Not proof of scientific correctness, physical SAR admission or source authentication.']
};
export function fieldExplanationR794({view,admission,result,coverage,source,dates}){
 if(!Object.hasOwn(LENS_FIELDS_R791,view))return null;
 if(admission==='OPTICAL'){
  if(!coverage?.bound||!source||!dates)return null;
  const [meaning,reading,formula,boundary]=OPTICAL_EXPLANATIONS_R794[view];
  return {title:LENS_FIELDS_R791[view][0],meaning,reading,formula,boundary,source,dates,units:LENS_FIELDS_R791[view][1],evidence:view==='SOURCE'?'Observed optical context':'Derived optical index',coverage:coverage.actual+'/'+coverage.expected+' valid samples',physicalSarAdmitted:false};
 }
 if(admission==='NATIVE'&&coverage?.bound&&result?.field){
  return {title:result.field,meaning:result.interpretation||'Returned field with a bound validity mask.',reading:'Colors encode the selected field through its display normalization; the numerical range and declared units describe the underlying values.',formula:result.formula||'Declared upstream field',boundary:'A rendered field does not independently establish calibration, physical accuracy or admission of a different field.',source:source||'Source identity unbound',dates:dates||'Acquisition date unbound',units:result.units||'Units unbound',evidence:result.evidenceClass||'Bound field',coverage:coverage.actual+'/'+coverage.expected+' valid samples',physicalSarAdmitted:false};
 }
 if(admission==='DEMO')return {title:view.replaceAll('_',' '),meaning:'A deterministic demonstration of the display controls, not returned satellite data.',reading:'Colors illustrate the lens encoding only.',formula:'Demonstration generator',boundary:'No observed field, physical units or measurement authority.',source:'Demonstration',dates:'No observation dates',units:'Relative display index',evidence:'Demonstration',coverage:'No observed samples',physicalSarAdmitted:false};
 return {title:view.replaceAll('_',' '),meaning:admission==='CONTEXT'?'A returned catalogue preview provides visual context only; the analytical array is not bound.':'The requested analytical field is not admitted.',reading:result?.interpretation||'Inspect the missing inputs before interpreting an image.',formula:'No admitted calculation',boundary:'No values or physical measurements are inferred for this field.',source:source||'No admitted field source',dates:dates||'No admitted observation dates',units:'Not applicable',evidence:admission==='CONTEXT'?'Catalogue context only':'Field held',coverage:'No admitted field samples',physicalSarAdmitted:false};
}
