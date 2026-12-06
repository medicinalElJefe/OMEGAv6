import assert from 'node:assert/strict';
import {rasterVisualValueR283,rasterCoverageR283,prepareSarRasterDisplayR788,type SarRasterFieldR283} from '../src/sarRasterR283';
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
console.log('R326/R336/R788 field identity, precedence, mask and missingness behavioral regression PASS');
