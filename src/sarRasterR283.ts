import{clamp01R280,normalizeDbR280,normalizeLinearR280,normalizePhaseR280,normalizeSignedR280}from'./sarVisualMathR280';
export interface SarRasterFieldR283{
 width:number;height:number;sourceId:string;native:boolean;
 nativeIntensity?:number[];validMask?:number[];sourceUnits?:string;sampling?:{sourceWidth:number;sourceHeight:number;selectedIfdOffset:number;overview:boolean;method:string;validSamples:number;totalSamples:number};georeference?:{bound:boolean;affineBound?:boolean;gcpBound?:boolean;method:string;crs:string|null;epsg:number|null;affine:number[]|null;corners:Array<{x:number;y:number}|null>;gcpCount?:number;gcps?:Array<{pixel:number;line:number;zPixel:number;x:number;y:number;z:number}>};
 amplitudeDb?:number[];beta0?:number[];sigma0?:number[];gamma0?:number[];terrainFlattenedGamma0?:number[];complexI?:number[];complexQ?:number[];phaseRad?:number[];interferogramPhaseRad?:number[];correctedInterferometricPhaseRad?:number[];unwrappedPhaseRad?:number[];correctedUnwrappedPhaseRad?:number[];unwrapComponentId?:number[];coherence?:number[];losDisplacementM?:number[];correctedLosDisplacementM?:number[];deformationEastM?:number[];deformationNorthM?:number[];deformationUpM?:number[];elevationM?:number[];polarimetricPower?:number[];multiBandRelative?:number[];timeStackRelative?:number[];uncertainty?:number[];quality?:number[];
 scarBurden?:number[];proofCoverage?:number[];
 derivationR336?:{schema:string;sourceId:string;evidenceClass:string;operators:string[];truthBoundary:string};
 pairDerivationR341?:{schema:string;masterSourceId:string;slaveSourceId:string;gridIdentity:string;sampledGridIdentity?:boolean;subpixelCoregistrationBound?:boolean;interferometricPhaseValidity?:'HELD'|'ESTABLISHED';windowRadius:number;commonValid:number};
 calibrationR343?:{schema:string;source:string[];validSamples:number};
 physicalClosureR343?:{schema:string;coregistrationBound:boolean;interferometricPhaseValidated:boolean;calibrationBound:boolean;terrainFlattenedBound:boolean;unwrappedPhaseBound:boolean;correctionLedgerBound:boolean;losDisplacementBound:boolean;correctedLosBound?:boolean;proof:string[];scars:string[]};
 ranges?:{nativeIntensity?:[number,number];amplitudeDb?:[number,number];beta0?:[number,number];sigma0?:[number,number];gamma0?:[number,number];terrainFlattenedGamma0?:[number,number];losDisplacementM?:[number,number];correctedLosDisplacementM?:[number,number];elevationM?:[number,number];polarimetricPower?:[number,number];multiBandRelative?:[number,number];timeStackRelative?:[number,number]};
}
import {summarizeFieldR788} from './system/collectiveFieldR788.js';
type DisplayFieldR788 = {field:string;expected:number;actual:number;bound:boolean;complete:boolean;shape:boolean;masked:number;nonfinite:number;range:number[]|null};
const displayFieldsR788=new WeakMap<SarRasterFieldR283,Map<string,DisplayFieldR788>>();
function displayKeyR788(r:SarRasterFieldR283,view:string):string {
 return view==='SOURCE'?(r.nativeIntensity?.length?'nativeIntensity':'amplitudeDb'):
  view==='AMPLITUDE'?(r.terrainFlattenedGamma0?.length?'terrainFlattenedGamma0':r.gamma0?.length?'gamma0':r.sigma0?.length?'sigma0':r.beta0?.length?'beta0':r.amplitudeDb?.length?'amplitudeDb':'nativeIntensity'):
  view==='TIME_STACK'?'timeStackRelative':
  view==='PHASE'?'phaseRad':
  view==='INTERFEROGRAM'?(r.correctedInterferometricPhaseRad?.length?'correctedInterferometricPhaseRad':'interferogramPhaseRad'):
  view==='COHERENCE'?'coherence':
  view==='DEFORMATION'?(r.correctedLosDisplacementM?.length?'correctedLosDisplacementM':'losDisplacementM'):
  view==='ELEVATION'?'elevationM':
  view==='POLARIMETRY'?'polarimetricPower':
  view==='MULTI_BAND'?'multiBandRelative':
  view==='SCAR_UNCERTAINTY'?(r.uncertainty?.length?'uncertainty':'scarBurden'):
  view==='PROOF'?(r.quality?.length?'quality':'proofCoverage'):'amplitudeDb';
}
// Prepared snapshots are created only for the React display; ordinary callers receive fresh summaries.
export function prepareSarRasterDisplayR788(r:SarRasterFieldR283|undefined):SarRasterFieldR283|undefined {
 if(!r)return undefined;
 const snapshot={...r};
 const summaries=new Map<string,DisplayFieldR788>();
 for(const view of ['SOURCE','AMPLITUDE','TIME_STACK','PHASE','INTERFEROGRAM','COHERENCE','DEFORMATION','ELEVATION','POLARIMETRY','MULTI_BAND','SCAR_UNCERTAINTY','PROOF']){
  const field=displayKeyR788(snapshot,view);
  if(!summaries.has(field))summaries.set(field,fieldSummaryR788(snapshot,field));
 }
 displayFieldsR788.set(snapshot,summaries);return snapshot;
}
function fieldSummaryR788(r:SarRasterFieldR283,field:string):DisplayFieldR788 {
 const expected=r.width*r.height;
 if(!Number.isSafeInteger(r.width)||!Number.isSafeInteger(r.height)||r.width<=0||r.height<=0||!Number.isSafeInteger(expected))return{field,expected:0,actual:0,bound:false,complete:false,shape:false,masked:0,nonfinite:0,range:null};
 const values=(r as any)[field];
 const power=['terrainFlattenedGamma0','gamma0','sigma0','beta0'].includes(field);
 const displayValues=power&&values?.length===expected?values.map((v:number)=>v>0?v:NaN):values;
 return {field,...summarizeFieldR788(displayValues,expected,r.validMask)};
}
export function rasterIndexR283(r:SarRasterFieldR283,x01:number,y01:number){const x=Math.max(0,Math.min(r.width-1,Math.round(x01*(r.width-1)))),y=Math.max(0,Math.min(r.height-1,Math.round(y01*(r.height-1))));return y*r.width+x}
export function rasterCoverageR283(r:SarRasterFieldR283,view:string){
 const field=displayKeyR788(r,view);
 return displayFieldsR788.get(r)?.get(field)||fieldSummaryR788(r,field);
}
export function rasterVisualValueR283(r:SarRasterFieldR283,view:string,x01:number,y01:number){
 if(!Number.isFinite(x01)||!Number.isFinite(y01))return null;
 const coverage=rasterCoverageR283(r,view),field=coverage.field,i=rasterIndexR283(r,x01,y01);
 if(!coverage.shape||!coverage.bound||r.validMask&&!(r.validMask[i]>0))return null;
 const v=(r as any)[field]?.[i];if(!Number.isFinite(v))return null;
 const declared=(r.ranges as any)?.[field],observed=coverage.range||[0,1];
 const q=Array.isArray(declared)&&declared.length===2&&declared.every(Number.isFinite)&&declared[0]<=declared[1]?declared:observed;
 if(view==='SOURCE'||view==='AMPLITUDE'){
  if(field==='amplitudeDb')return normalizeDbR280(v,declared?.length===2&&declared.every(Number.isFinite)&&declared[0]<=declared[1]?q[0]:-30,declared?.length===2&&declared.every(Number.isFinite)&&declared[0]<=declared[1]?q[1]:5);
  if(field!=='nativeIntensity')return v>0?normalizeDbR280(10*Math.log10(v),-35,10):null;
  if(q[0]>=0&&q[1]>q[0]&&v>=0)return normalizeLinearR280(Math.log1p(v),Math.log1p(q[0]),Math.log1p(q[1]));
  return normalizeLinearR280(v,q[0],q[1]);
 }
 if(view==='PHASE'||view==='INTERFEROGRAM')return normalizePhaseR280(v);
 if(view==='COHERENCE'||view==='SCAR_UNCERTAINTY'||view==='PROOF')return clamp01R280(v);
 if(view==='DEFORMATION'||view==='MULTI_BAND')return normalizeSignedR280(v,Math.max(Math.abs(q[0]),Math.abs(q[1]),1e-9));
 if(view==='TIME_STACK'||view==='ELEVATION'||view==='POLARIMETRY')return normalizeLinearR280(v,q[0],q[1]);
 return null;
}
export function rasterTruthBoundaryR283(){return'R283/R336/R343 rendering preserves source, calibrated, pair-derived, corrected, unwrapped and metric fields as separate evidence layers. AMPLITUDE prefers terrain-flattened gamma0, gamma0, sigma0 or beta0 only when those arrays are explicitly materialized; otherwise it falls back to declared amplitude/native DN without relabeling. INTERFEROGRAM prefers a correction-ledger field only when bound. DEFORMATION prefers corrected LOS only when materialized. Missing arrays/pixels remain missing as NaN/masked; no display path promotes an absent physical correction.'}
