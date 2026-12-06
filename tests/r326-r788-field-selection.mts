import assert from 'node:assert/strict';
import {rasterVisualValueR283,rasterCoverageR283,prepareSarRasterDisplayR788,type SarRasterFieldR283} from '../src/sarRasterR283';
import {materializeSarSafeDerivationsR336,resolveAllSarFieldsR336} from '../src/sarDerivationR336';
import type {SarObservationR280} from '../src/sarTruthR280';
const base:SarRasterFieldR283={width:2,height:1,sourceId:'synthetic-r326',native:true,nativeIntensity:[0,3],validMask:[1,1]};
const select=(r:SarRasterFieldR283,view:string,key:string)=>{const p=prepareSarRasterDisplayR788(r)!;assert.equal(rasterCoverageR283(p,view).field,key);return p;};
let r=select({...base,amplitudeDb:[-30,5],beta0:[1,10],sigma0:[1,100],gamma0:[1,1000],terrainFlattenedGamma0:[1,10000]},'AMPLITUDE','terrainFlattenedGamma0');
assert.equal(rasterVisualValueR283(r,'SOURCE',0,0),0);assert.equal(rasterVisualValueR283(r,'SOURCE',1,0),1);
for(const key of ['terrainFlattenedGamma0','gamma0','sigma0','beta0','amplitudeDb','nativeIntensity'] as const){select(r,'AMPLITUDE',key);if(key!=='nativeIntensity'){r={...r};delete r[key];}}
assert.equal(rasterVisualValueR283(r,'AMPLITUDE',1,0),1);
assert.equal(rasterVisualValueR283({...base,validMask:[1,0],amplitudeDb:[-30,5]},'SOURCE',1,0),null);
assert.equal(rasterVisualValueR283({...base,validMask:[1,0],amplitudeDb:[-30,5]},'AMPLITUDE',1,0),null);
assert.equal(rasterVisualValueR283({...base,nativeIntensity:[0,NaN],amplitudeDb:[-30,5]},'SOURCE',1,0),null);
assert.equal(rasterCoverageR283(base,'TIME_STACK').bound,false);
assert.equal(rasterVisualValueR283(base,'TIME_STACK',1,0),null);
assert.equal(rasterVisualValueR283(select({...base,timeStackRelative:[-2,4]},'TIME_STACK','timeStackRelative'),'TIME_STACK',1,0),1);
for(const [view,key] of [['SCAR_UNCERTAINTY','scarBurden'],['PROOF','proofCoverage']] as const){const a=select({...base,[key]:[.2,.8],validMask:[1,0]},view,key);assert.equal(rasterVisualValueR283(a,view,0,0),.2);assert.equal(rasterVisualValueR283(a,view,1,0),null);}
assert.equal(rasterCoverageR283({...base,uncertainty:[.1,.3],scarBurden:[.2,.8]},'SCAR_UNCERTAINTY').field,'uncertainty');
assert.equal(rasterCoverageR283({...base,quality:[.1,.3],proofCoverage:[.2,.8]},'PROOF').field,'quality');


const allFields={...base,validMask:[1,0],phaseRad:[0,1],interferogramPhaseRad:[.5,1],correctedInterferometricPhaseRad:[1.5,2],coherence:[.3,.9],losDisplacementM:[.01,.02],elevationM:[1,2],polarimetricPower:[1,2],multiBandRelative:[.1,.2],timeStackRelative:[.1,.2],uncertainty:[.2,.8],quality:[.1,.9]};
for(const view of ['SOURCE','AMPLITUDE','PHASE','INTERFEROGRAM','COHERENCE','DEFORMATION','ELEVATION','POLARIMETRY','MULTI_BAND','TIME_STACK','SCAR_UNCERTAINTY','PROOF']){
 const p=prepareSarRasterDisplayR788(allFields)!;assert.equal(rasterCoverageR283(p,view).actual,1);assert.equal(rasterVisualValueR283(p,view,1,0),null);
 const invalid={...allFields,validMask:[1]};assert.equal(rasterCoverageR283(invalid,view).bound,false);assert.equal(rasterVisualValueR283(invalid,view,0,0),null);
}
const phase=(v:number)=>((v+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)/(2*Math.PI);
const corrected=select(allFields,'INTERFEROGRAM','correctedInterferometricPhaseRad');assert.equal(rasterVisualValueR283(corrected,'INTERFEROGRAM',0,0),phase(1.5));
const raw={...allFields};delete (raw as Partial<typeof raw>).correctedInterferometricPhaseRad;assert.equal(rasterVisualValueR283(select(raw,'INTERFEROGRAM','interferogramPhaseRad'),'INTERFEROGRAM',0,0),phase(.5));
delete (raw as Partial<typeof raw>).interferogramPhaseRad;assert.equal(rasterCoverageR283(raw,'INTERFEROGRAM').bound,false);assert.equal(rasterVisualValueR283(raw,'INTERFEROGRAM',0,0),null);

const obs={provenance:{sourceId:base.sourceId,processingParameters:{}},truth:'OBSERVED_NATIVE',productLevel:'GRD'} as SarObservationR280;
// Exercise the same materialization → display preparation path as the SAR instrument.
for(const invalidMask of [[],[1],[1,1,1]]){
 const input={...base,validMask:invalidMask};
 const materialized=materializeSarSafeDerivationsR336(obs,input);
 assert.equal(prepareSarRasterDisplayR788(materialized),undefined);
 const results=resolveAllSarFieldsR336(obs,input);
 assert.equal(results.length,12);
 assert.ok(results.every(row=>row.state==='UNBOUND'&&row.actual===0&&!row.calibrated));
 assert.deepEqual(input.validMask,invalidMask);
}
const masked=materializeSarSafeDerivationsR336(obs,{...base,validMask:[1,0]})!;
assert.deepEqual(masked.proofCoverage,[1,0]);
assert.equal(rasterCoverageR283(prepareSarRasterDisplayR788(masked)!,'SOURCE').actual,1);
assert.equal(rasterVisualValueR283(masked,'SOURCE',1,0),null);
const inferred=materializeSarSafeDerivationsR336(obs,{...base,nativeIntensity:[0,NaN],validMask:undefined})!;
assert.deepEqual(inferred.validMask,[1,0]);
console.log('R326/R336/R788 field identity, precedence, mask and missingness behavioral regression PASS');
