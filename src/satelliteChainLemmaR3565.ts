import{useEffect,useState}from'react';

export type SatelliteLemmaViewR3565='SOURCE'|'AMPLITUDE'|'PHASE'|'COHERENCE'|'INTERFEROGRAM'|'DEFORMATION'|'ELEVATION'|'POLARIMETRY'|'MULTI_BAND'|'TIME_STACK'|'SCAR_UNCERTAINTY'|'PROOF';
export type SatelliteLemmaStateR3565='LOADING'|'READY'|'UNAVAILABLE';

export interface SatelliteLemmaResultR3565{
 schema:'OMEGA_SATELLITE_CHAIN_LEMMA_R3565';
 state:SatelliteLemmaStateR3565;
 resolution:number;
 fields:Partial<Record<SatelliteLemmaViewR3565,number[]>>;
 sourceMask?:Uint8Array;pairMask?:Uint8Array;
 sourceRgb?:Uint8ClampedArray; // exact sampled current optical RGB(A), never a radar product
 previousRgb?:Uint8ClampedArray; // matching earlier optical anchor, same admitted sensor/target
 anchors:{current:string;previous:string;currentDate?:string;previousDate?:string;sourceLayer?:string;evidenceBound:boolean;evidenceHash:string;lat:number;lon:number};
 metrics:{temporalResidual:number;meanGradient:number;meanCoherence:number;scar:number;support:number;cloudPenalty:number};
 operator:string;
 truthClass:'DERIVED_TRIANGULATED';
 boundary:string;
 error?:string;
}

const clamp=(v:number)=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
const day=(offset:number)=>new Date(Date.now()+offset*86400000).toISOString().slice(0,10);
const ANCHOR_TIMEOUT_MS_R487=12000;
const loadImage=(src:string,timeoutMs=ANCHOR_TIMEOUT_MS_R487)=>new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();let settled=false;const timer=window.setTimeout(()=>{if(settled)return;settled=true;img.onload=null;img.onerror=null;img.src='';reject(new Error(`Satellite anchor image timeout after ${timeoutMs} ms`))},timeoutMs);img.onload=()=>{if(settled)return;settled=true;window.clearTimeout(timer);img.onerror=null;resolve(img)};img.onerror=()=>{if(settled)return;settled=true;window.clearTimeout(timer);img.onload=null;reject(new Error('Satellite anchor image unavailable'))};img.src=src});
const imageMaterialityR419=(img:HTMLImageElement)=>{const n=32,canvas=document.createElement('canvas');canvas.width=n;canvas.height=n;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('Canvas unavailable');ctx.drawImage(img,0,0,n,n);const p=ctx.getImageData(0,0,n,n).data,bins=new Set<number>();let opaque=0,min=1,max=0;for(let i=0;i<p.length;i+=4){const a=p[i+3]/255;if(a<.1)continue;opaque++;const l=(.2126*p[i]+.7152*p[i+1]+.0722*p[i+2])/255;min=Math.min(min,l);max=Math.max(max,l);bins.add(Math.round(l*31))}return{opaque,bins:bins.size,span:opaque?max-min:0}};
const materialAnchorR419=(q:{opaque:number;bins:number;span:number})=>q.opaque>=256&&(q.bins>=4||q.span>=.025);
const loadFirstImage=async(sources:{src:string;date:string}[])=>{const attempts=await Promise.all(sources.map(async candidate=>{try{const img=await loadImage(candidate.src),quality=imageMaterialityR419(img);return materialAnchorR419(quality)?{candidate,img,quality,error:null}:{candidate,img:null,quality:null,error:new Error(`Satellite anchor image non-material: opaque=${quality.opaque} bins=${quality.bins} span=${quality.span.toFixed(4)}`)}}catch(error){return{candidate,img:null,quality:null,error}}}));for(const attempt of attempts){if(attempt.img&&attempt.quality)return{...attempt.candidate,img:attempt.img,quality:attempt.quality}}
 const reasons=attempts.map(({candidate,error})=>{
  const reason=error instanceof Error?error.message:'Satellite anchor image unavailable';
  return candidate.date+' '+reason.slice(0,192);
 });
 throw new Error(reasons.join(' | ')||'Satellite anchor image unavailable across bounded fallback dates');
};
// R790.1: the global Earth instrument already admits these two current VIIRS
// sources. Reuse their exact layer identities locally, without mixing dates
// from different sensors or increasing the existing per-image timeout.
const NOAA_LOCAL_LAYERS_R790=['VIIRS_NOAA21_CorrectedReflectance_TrueColor','VIIRS_NOAA20_CorrectedReflectance_TrueColor'] as const;
type AnchorCandidateR790={src:string;date:string};
const loadNoaaPairR790=async(current:AnchorCandidateR790[],previous:AnchorCandidateR790[],paired:(a:AnchorCandidateR790[],b:AnchorCandidateR790[])=>Promise<readonly [Awaited<ReturnType<typeof loadFirstImage>>,Awaited<ReturnType<typeof loadFirstImage>>]>)=>{
 const attempts=await Promise.all(NOAA_LOCAL_LAYERS_R790.map(async sourceLayer=>{
  const switchLayer=(rows:AnchorCandidateR790[])=>rows.map(row=>({...row,src:row.src+'&layer='+sourceLayer}));
  try{return {sourceLayer,anchors:await paired(switchLayer(current),switchLayer(previous)),error:null}}catch(error){return{sourceLayer,anchors:null,error}}
 }));
 for(const attempt of attempts)if(attempt.anchors)return{sourceLayer:attempt.sourceLayer,anchors:attempt.anchors};
 throw new Error(attempts.map(attempt=>attempt.sourceLayer+' '+String(attempt.error)).join('; '));
};
const pixels=(img:HTMLImageElement,n:number)=>{const canvas=document.createElement('canvas');canvas.width=n;canvas.height=n;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('Canvas unavailable');ctx.drawImage(img,0,0,n,n);return ctx.getImageData(0,0,n,n).data};
const lum=(p:Uint8ClampedArray,i:number)=>(.2126*p[i]+.7152*p[i+1]+.0722*p[i+2])/255;
const idx=(x:number,y:number,n:number)=>Math.max(0,Math.min(n-1,y))*n+Math.max(0,Math.min(n-1,x));
const sample=(a:number[],x:number,y:number,n:number)=>a[idx(x,y,n)];

export function compileOpticalFieldsR791(aPix:Uint8ClampedArray,bPix:Uint8ClampedArray,n:number,evidence?:any){
 const N=n*n;
 if(!Number.isSafeInteger(n)||n<1||n>256||aPix.length!==N*4||bPix.length!==N*4)throw new Error('OPTICAL_GRID_SHAPE_HELD');
 const sourceMask=new Uint8Array(N),pairMask=new Uint8Array(N);
   const L0=new Array<number>(N),L1=new Array<number>(N),spread=new Array<number>(N);
   for(let i=0;i<N;i++){const p=i*4;L0[i]=aPix[p+3]>=26?lum(aPix,p):NaN;L1[i]=bPix[p+3]>=26?lum(bPix,p):NaN;sourceMask[i]=Number.isFinite(L0[i])?1:0;const r=aPix[p]/255,g=aPix[p+1]/255,b=aPix[p+2]/255;spread[i]=Math.max(r,g,b)-Math.min(r,g,b)}
   const fields:Record<SatelliteLemmaViewR3565,number[]>={SOURCE:new Array(N),AMPLITUDE:new Array(N),PHASE:new Array(N),COHERENCE:new Array(N),INTERFEROGRAM:new Array(N),DEFORMATION:new Array(N),ELEVATION:new Array(N),POLARIMETRY:new Array(N),MULTI_BAND:new Array(N),TIME_STACK:new Array(N),SCAR_UNCERTAINTY:new Array(N),PROOF:new Array(N)};
   const cloudPenalty=clamp(Number(evidence?.localConditions?.cloudPct||0)/100),windPenalty=clamp(Number(evidence?.localConditions?.windKph||0)/180);
   let temporalSum=0,gradSum=0,cohSum=0,scarSum=0,supportSum=0,pairedValid=0;
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,l=L0[i],prev=L1[i];
    fields.SOURCE[i]=l;
    if(![l,prev,sample(L0,x-1,y,n),sample(L0,x+1,y,n),sample(L0,x,y-1,n),sample(L0,x,y+1,n)].every(Number.isFinite)){
     for(const key of Object.keys(fields) as SatelliteLemmaViewR3565[])if(key!=='SOURCE')fields[key][i]=NaN;
     continue;
    }
    pairedValid++;pairMask[i]=1;
    const gx=(sample(L0,x+1,y,n)-sample(L0,x-1,y,n))/2,gy=(sample(L0,x,y+1,n)-sample(L0,x,y-1,n))/2,g=Math.hypot(gx,gy),temporal=Math.abs(l-prev),phase=(Math.atan2(gy,gx)+Math.PI)/(2*Math.PI);
    const neighbors=[sample(L0,x-1,y,n),sample(L0,x+1,y,n),sample(L0,x,y-1,n),sample(L0,x,y+1,n)],m=neighbors.reduce((s,v)=>s+v,0)/4,variance=neighbors.reduce((s,v)=>s+(v-m)*(v-m),0)/4;
    const coherence=clamp(1-temporal*1.35-Math.sqrt(variance)*.85-cloudPenalty*.18),residual=clamp(.5+(l-prev)*1.8),div=(sample(L0,x+1,y,n)+sample(L0,x-1,y,n)+sample(L0,x,y+1,n)+sample(L0,x,y-1,n)-4*l),deform=clamp(.5+(l-prev)*1.1+div*.8),terrain=clamp(.5+(-gx*.7-gy*.7)+g*.8),multi=clamp(.55*l+.45*spread[i]),scar=clamp(temporal*.6+Math.sqrt(variance)*.45+cloudPenalty*.35+windPenalty*.08),support=clamp((1-scar)*(.58+.42*coherence));
    fields.SOURCE[i]=l;fields.AMPLITUDE[i]=clamp(.35*l+.65*g*3);fields.PHASE[i]=phase;fields.COHERENCE[i]=coherence;fields.INTERFEROGRAM[i]=residual;fields.DEFORMATION[i]=deform;fields.ELEVATION[i]=terrain;fields.POLARIMETRY[i]=clamp(spread[i]*1.5);fields.MULTI_BAND[i]=multi;fields.TIME_STACK[i]=clamp(temporal*2.4);fields.SCAR_UNCERTAINTY[i]=scar;fields.PROOF[i]=support;
    temporalSum+=temporal;gradSum+=g;cohSum+=coherence;scarSum+=scar;supportSum+=support;
   }
   if(!pairedValid)throw new Error('No common valid optical neighborhoods');
 return {fields,sourceMask,pairMask,pairedValid,metrics:{temporalResidual:temporalSum/pairedValid,meanGradient:gradSum/pairedValid,meanCoherence:cohSum/pairedValid,scar:scarSum/pairedValid,support:supportSum/pairedValid,cloudPenalty}};
}

export function useSatelliteChainLemmaR3565(lat:number,lon:number,evidence?:any,resolution=256){
 const evidenceHash=String(evidence?.evidenceHash||'');
 const[result,setResult]=useState<SatelliteLemmaResultR3565>(()=>({schema:'OMEGA_SATELLITE_CHAIN_LEMMA_R3565',state:'LOADING',resolution,fields:{},anchors:{current:'',previous:'',evidenceBound:false,evidenceHash,lat,lon},metrics:{temporalResidual:0,meanGradient:0,meanCoherence:0,scar:1,support:0,cloudPenalty:0},operator:'PARTITION → TRANSFORM/EXCHANGE → INVARIANT CARRY → SCAR/RESIDUAL CARRY → RE-CONTEXTUALIZE',truthClass:'DERIVED_TRIANGULATED',boundary:'Derived triangulation only; no SAR measurement authority is claimed. GIBS anchors must be materially populated; blank or near-uniform newest-date imagery is rejected in favor of bounded fallback dates.'}));
 useEffect(()=>{let alive=true;const n=Math.max(24,Math.min(256,Math.floor(resolution))),mk=(offset:number)=>({date:day(offset),src:`/api/earth/gibs/image?lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}&date=${day(offset)}&span=2.5&width=256&height=256`}),currentCandidates=[mk(-1),mk(-2),mk(-3)],previousCandidates=[mk(-8),mk(-9),mk(-10)];
  setResult(r=>({...r,state:'LOADING',resolution:n,fields:{},sourceRgb:undefined,previousRgb:undefined,sourceMask:undefined,pairMask:undefined,anchors:{current:currentCandidates[0].src,previous:previousCandidates[0].src,currentDate:currentCandidates[0].date,previousDate:previousCandidates[0].date,evidenceBound:Boolean(evidenceHash),evidenceHash,lat,lon},error:undefined}));
  if(!evidenceHash)return()=>{alive=false};
  (async()=>{try{
   // R788: require a paired, real, single-sensor source. NASA GIBS SNPP blank
   // tiles are not observations. Try a distinct documented MODIS source only
   // after refusing all SNPP dates, and never silently mix two sensor families.
   let aAnchor:Awaited<ReturnType<typeof loadFirstImage>>,bAnchor:Awaited<ReturnType<typeof loadFirstImage>>;
   let sourceLayer='VIIRS_SNPP_CorrectedReflectance_TrueColor';
   const paired=async(current:typeof currentCandidates,previous:typeof previousCandidates)=>{
    const [currentResult,previousResult]=await Promise.allSettled([loadFirstImage(current),loadFirstImage(previous)]);
    if(currentResult.status!=='fulfilled'||previousResult.status!=='fulfilled')
     throw new Error('current: '+(currentResult.status==='rejected'?String(currentResult.reason):'READY')+'; previous: '+(previousResult.status==='rejected'?String(previousResult.reason):'READY'));
    return[currentResult.value,previousResult.value] as const;
   };
   try{[aAnchor,bAnchor]=await paired(currentCandidates,previousCandidates)}
   catch(primaryError){
    if(!alive)return;
    sourceLayer='MODIS_Terra_CorrectedReflectance_TrueColor';
    const switchLayer=(rows:typeof currentCandidates)=>rows.map(row=>({...row,src:row.src+'&layer='+sourceLayer}));
    try{[aAnchor,bAnchor]=await paired(switchLayer(currentCandidates),switchLayer(previousCandidates))}
    catch(secondaryError){
     if(!alive)return;
     // Two concurrent six-image pairs add at most one 12-second timeout
     // interval to the two inherited attempts: 24 bounded requests total.
     try{const recovered=await loadNoaaPairR790(currentCandidates,previousCandidates,paired);sourceLayer=recovered.sourceLayer;[aAnchor,bAnchor]=recovered.anchors}
     catch(noaaError){throw new Error('NASA GIBS SNPP '+String(primaryError)+'; MODIS Terra '+String(secondaryError)+'; '+String(noaaError))}
    }
   }
   if(!alive)return;
   const aPix=pixels(aAnchor.img,n),bPix=pixels(bAnchor.img,n);
   const {fields,sourceMask,pairMask,metrics}=compileOpticalFieldsR791(aPix,bPix,n,evidence);
   if(!alive)return;setResult({schema:'OMEGA_SATELLITE_CHAIN_LEMMA_R3565',state:'READY',resolution:n,fields,sourceRgb:aPix,previousRgb:bPix,sourceMask,pairMask,anchors:{current:aAnchor.src,previous:bAnchor.src,currentDate:aAnchor.date,previousDate:bAnchor.date,sourceLayer,evidenceBound:Boolean(evidenceHash),evidenceHash,lat,lon},metrics,operator:'PARTITION → TRANSFORM/EXCHANGE → INVARIANT CARRY → SCAR/RESIDUAL CARRY → RE-CONTEXTUALIZE',truthClass:'DERIVED_TRIANGULATED',boundary:'NASA GIBS '+sourceLayer+' current/previous true-color anchors (resolved from bounded recent-date fallback sets after R419 materiality admission) plus returned local evidence are transformed into relational proxy fields immediately. SOURCE pixels are observed optical context. AMPLITUDE/PHASE/COHERENCE/INTERFEROGRAM/DEFORMATION/ELEVATION/POLARIMETRY/MULTI_BAND/TIME_STACK/SCAR/PROOF outputs are chain-lemma derived proxies, not native Sentinel-1 SAR measurements, interferometric phase, metric displacement, calibrated backscatter, DEM, or polarimetric products.'});
  }catch(error){if(!alive)return;setResult(r=>({...r,state:'UNAVAILABLE',fields:{},sourceRgb:undefined,previousRgb:undefined,sourceMask:undefined,pairMask:undefined,error:'NASA_GIBS_ANCHOR_UNAVAILABLE: '+(error instanceof Error?error.message:String(error))}))}})();return()=>{alive=false}},[lat,lon,evidenceHash,resolution]);
 const current=result.anchors.lat===lat&&result.anchors.lon===lon&&result.anchors.evidenceHash===evidenceHash&&result.resolution===Math.max(24,Math.min(256,Math.floor(resolution)));
 return current?result:{...result,state:'LOADING',fields:{},sourceRgb:undefined,previousRgb:undefined,sourceMask:undefined,pairMask:undefined,anchors:{...result.anchors,evidenceBound:Boolean(evidenceHash),evidenceHash,lat,lon}};
}
