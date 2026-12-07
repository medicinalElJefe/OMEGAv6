import assert from 'node:assert/strict';
import {summarizeFieldR788,atlasHierarchyR788} from '../src/system/collectiveFieldR788.js';
import {prepareSarRasterDisplayR788,rasterVisualValueR283,rasterCoverageR283,type SarRasterFieldR283} from '../src/sarRasterR283';
import worker,{addressCandidateR152} from '../services/opticalMachineR152.js';
import {OPTICAL_UI_R152} from '../services/opticalUiR152.js';
import {compileOpticalFieldsR791} from '../src/satelliteChainLemmaR3565';
import {arrayCoverageR791,lensImageR791,lensRgbR791,LENS_FIELDS_R791,opticalReadoutR791,temporalFramesR792,opticalSampleR793,fieldExplanationR794} from '../src/system/sarLensEvidenceR791.js';

assert.deepEqual(summarizeFieldR788([0,999,NaN,4],4,[1,0,1,1]),{expected:4,actual:2,masked:1,nonfinite:1,shape:true,bound:true,complete:false,range:[0,4]});
const r:SarRasterFieldR283={width:2,height:2,sourceId:'synthetic-test',native:true,validMask:[1,0,1,1],nativeIntensity:[1,999,NaN,3],amplitudeDb:[-10,-10,-10,-10],phaseRad:[0,1,NaN,Math.PI],sigma0:[1,1,0,4]};
const p=prepareSarRasterDisplayR788(r)!;
assert.equal(rasterCoverageR283(p,'SOURCE').actual,2);
assert.deepEqual(rasterCoverageR283(p,'SOURCE').range,[1,3]);
assert.equal(rasterVisualValueR283(p,'SOURCE',1,0),null);
assert.equal(rasterVisualValueR283(p,'SOURCE',0,1),null); // no per-pixel fallback to another field
assert.equal(rasterVisualValueR283(p,'PHASE',1,0),null);
assert.equal(rasterVisualValueR283(p,'AMPLITUDE',0,1),null); // zero power is not a finite dB display value
assert.equal(rasterCoverageR283(p,'AMPLITUDE').actual,2);
assert.equal(rasterCoverageR283({...r,validMask:[1]},'SOURCE').bound,false);
assert.equal(rasterCoverageR283({...r,nativeIntensity:[1,2,3,4,5]},'SOURCE').bound,false);
assert.equal(rasterVisualValueR283({...r,validMask:[1]},'SOURCE',0,0),null);
assert.equal(r.nativeIntensity![1],999); // source unchanged
const better=(a:any,b:any)=>b.scalar_focus-a.scalar_focus||b.continuity-a.continuity||a.address-b.address;
let best:any=null,seen=0,counts={STAY:0,TURN:0,HOLD:0};
const all=Array.from({length:20736},(_,i)=>addressCandidateR152(i,532)).sort(better);
for(let offset=0;offset<20736;offset+=288){
 const res=await worker.fetch(new Request('https://unit.test/api/optical/atlas-chunk?offset='+offset+'&wavelength_nm=532'));
 assert.equal(res.status,200);const d=await res.json();
 assert.equal(d.authority,'SCREEN_ONLY');assert.equal(d.offset,offset);assert.equal(d.count,288);assert.equal(d.total,20736);assert.equal(d.nextOffset,offset+288<20736?offset+288:null);assert.equal(d.collective.observed,288);
 const expected=all.filter(x=>x.address>=offset&&x.address<offset+288);
 assert.equal(d.best.address,expected[0].address);
 for(const level of d.collective.levels){assert.equal(level.groups.reduce((s:number,g:any)=>s+g.observed,0),288);for(const g of level.groups){const members=expected.filter(x=>x.address>=g.offset&&x.address<g.offset+g.capacity);assert.equal(g.bestAddress,members[0].address);assert.equal(g.observed,members.length);assert.equal(g.complete,members.length===g.capacity)}}
 seen+=d.count;for(const k of ['STAY','TURN','HOLD'] as const)counts[k]+=d.counts[k];
 if(!best||better(d.best,best)<0)best=d.best;
}
assert.equal(seen,20736);assert.equal(best.address,all[0].address);
for(const k of ['STAY','TURN','HOLD'] as const)assert.equal(counts[k],all.filter(x=>x.gate===k).length);
assert.equal((await worker.fetch(new Request('https://unit.test/api/optical/atlas-chunk?offset=1&wavelength_nm=532'))).status,400);
assert.equal((await worker.fetch(new Request('https://unit.test/api/optical/atlas-chunk?offset=0&wavelength_nm=900'))).status,400);
assert.throws(()=>atlasHierarchyR788([all[0],all[0]]));
assert.deepEqual(atlasHierarchyR788(all.slice(0,288)),atlasHierarchyR788(all.slice(0,288).reverse()));
const scripts=[...OPTICAL_UI_R152.matchAll(/<script>([\s\S]*?)<\/script>/g)];assert.equal(scripts.length,1);new Function(scripts[0][1]);
for(const id of ['scanAtlasR788','cancelAtlasR788','openAtlasBestR788','scanStatusR788'])assert.ok(OPTICAL_UI_R152.includes('id="'+id+'"'));
// Exercise the actual UI page admission and async generation code.
const atlasSource=scripts[0][1].slice(scripts[0][1].indexOf('var atlasRequestR788=0;'),scripts[0][1].indexOf('var scanControllerR788'));
const pageResponse=async(offset:number,w:number)=>(await worker.fetch(new Request('https://unit.test/api/optical/atlas?offset='+offset+'&limit=144&wavelength_nm='+w))).json();
const page450=await pageResponse(0,450),page650=await pageResponse(0,650),lastPage=await pageResponse(20592,650);
const buildUI=new Function('state','$','api','renderAtlas','renderSelected','renderQueue','renderMetrics','log',atlasSource+'\nreturn {validateAtlasPageR788,invalidateAtlasR788,loadAtlas};');
const cells=new Map<string,any>();
const get=(id:string)=>{if(!cells.has(id))cells.set(id,{value:'',textContent:'',disabled:false});return cells.get(id)};
get('wavelength').value='450';get('offset').value='0';
const uiState:any={items:[],selected:null,lastScreen:null,tier2:null};
const pending:Array<{resolve:(value:any)=>void,reject:(error:Error)=>void}>=[];
const ui=buildUI(uiState,get,()=>new Promise((resolve,reject)=>pending.push({resolve,reject})),()=>{},()=>{},()=>{},()=>{},()=>{});
assert.equal(ui.validateAtlasPageR788(page450,0,450).length,144);
assert.equal(ui.validateAtlasPageR788(lastPage,20592,650).length,144);
for(const bad of [{...page450,items:page450.items.slice(0,143)},{...page450,items:[...page450.items.slice(0,143),page450.items[0]]},{...page450,items:page450.items.map((x:any,i:number)=>i===0?{...x,address:0.5}:x)},{...page450,items:page450.items.map((x:any,i:number)=>i===0?{...x,l:(x.l+1)%12}:x)},{...page450,wavelength_nm:650},{...page450,nextOffset:null}]){
 assert.throws(()=>ui.validateAtlasPageR788(bad,0,450),/mismatch/);
}
let request=ui.loadAtlas();assert.equal(pending.length,1);
get('wavelength').value='650';ui.invalidateAtlasR788();
pending.shift()!.resolve(page450);await request;
assert.equal(uiState.items.length,0);assert.equal(uiState.selected,null);assert.equal(get('screenCandidate').disabled,true);
request=ui.loadAtlas();pending.shift()!.resolve(page650);await request;
assert.equal(uiState.items.length,144);assert.equal(uiState.selected.wavelength_nm,650);assert.equal(get('screenCandidate').disabled,false);
uiState.lastScreen={stale:true};uiState.tier2={stale:true};
get('offset').value='144';ui.invalidateAtlasR788();assert.equal(uiState.lastScreen,null);assert.equal(uiState.tier2,null);assert.equal(uiState.items.length,0);
get('offset').value='0';request=ui.loadAtlas();pending.shift()!.resolve({...page650,items:page650.items.slice(0,143)});await request;
assert.equal(uiState.items.length,0);assert.equal(get('screenCandidate').disabled,true);assert.match(get('fieldSubtitle').textContent,/Atlas unavailable/);
assert.ok(scripts[0][1].includes("cancelScanR788('Wavelength changed · previous scan invalidated.');invalidateAtlasR788()"));
assert.ok(scripts[0][1].includes("$('offset').addEventListener('input',invalidateAtlasR788)"));
console.log('R788 LIVING LIGHT PAGE ADMISSION PASS · actual source callbacks · complete unique addresses · late wavelength refusal · cleared stale candidate and queue');

console.log(JSON.stringify({result:'PASS',scope:'synthetic SAR and reduced-order optical kernel, not live measurement or browser acceptance',seen,best:best.address,counts}));

// R791: use the exact full-resolution optical compiler and shared pixel encoder.
// Synthetic deterministic source buffers, not live provider or browser evidence.
const side791=256,size791=side791*side791;
const a791=new Uint8ClampedArray(size791*4),b791=new Uint8ClampedArray(size791*4);
for(let i=0;i<size791;i++){const x=i%side791,y=Math.floor(i/side791);a791.set([x,y,(x+y)%256,255],i*4);b791.set([Math.max(0,x-8),y,(x+y)%256,255],i*4)}
const excluded791=128*side791+128;
a791[excluded791*4+3]=0;b791[(excluded791+10)*4+3]=0;
const compiled791=compileOpticalFieldsR791(a791,b791,side791);
assert.equal(Object.keys(compiled791.fields).length,12);
assert.equal(compiled791.fields.SOURCE[0],0);
assert.equal(compiled791.sourceMask[excluded791],0);
assert.equal(compiled791.pairMask[excluded791+1],0);
assert.equal(compiled791.pairMask[excluded791+10],0);
assert.equal(compiled791.pairedValid,size791-6);
for(const view of Object.keys(LENS_FIELDS_R791) as Array<keyof typeof LENS_FIELDS_R791>){
 const field=compiled791.fields[view],mask=view==='SOURCE'?compiled791.sourceMask:compiled791.pairMask;
 const coverage=arrayCoverageR791(field,side791,side791,mask);
 assert.equal(coverage.expected,size791);
 assert.equal(coverage.actual,view==='SOURCE'?size791-1:size791-6);
 assert.equal(coverage.masked,view==='SOURCE'?1:6);
 assert.equal(coverage.nonfinite,0);assert.equal(coverage.complete,false);
 const image=lensImageR791(view,side791,side791,i=>field[i],{proxy:true,sourceRgb:a791});
 assert.equal(image.actual,coverage.actual);assert.equal(image.rgba.length,size791*4);
 assert.equal(image.rgba[excluded791*4+3],0);assert.equal(image.rgba[3],255);
}
const rgb791=lensImageR791('SOURCE',side791,side791,i=>compiled791.fields.SOURCE[i],{proxy:true,sourceRgb:a791});
const sample791=side791*73+91;
assert.deepEqual(Array.from(rgb791.rgba.slice(sample791*4,sample791*4+4)),Array.from(a791.slice(sample791*4,sample791*4+4)));
assert.deepEqual(lensRgbR791('PHASE',0),lensRgbR791('PHASE',1));
assert.equal(lensRgbR791('AMPLITUDE',NaN),null);
assert.notDeepEqual(lensRgbR791('INTERFEROGRAM',.25,true),lensRgbR791('INTERFEROGRAM',.25,false));
assert.equal(arrayCoverageR791([0,NaN,1,2],2,2,[1,1,0,1]).nonfinite,1);
assert.equal(arrayCoverageR791([0,1],2,2).shape,false);
assert.equal(arrayCoverageR791([0,1,2,3],2,2,[1]).shape,false);
assert.throws(()=>compileOpticalFieldsR791(a791,b791,255),/SHAPE_HELD/);
assert.throws(()=>compileOpticalFieldsR791(a791,new Uint8ClampedArray(size791*4),side791),/No common valid/);
assert.throws(()=>lensImageR791('SOURCE',513,513,()=>0),/SIZE_HELD/);
console.log('R791 FULL FIELD PASS: 12 x 65,536 positions; exact RGB, alpha masks, zero values, cyclic phase, proxy distinction, held invalid grids');

// R791.1: the selected view must describe the actual optical field, not
// imply a radar measurement through a shared generic legend.
const anchors791={sourceLayer:'VIIRS_NOAA21_CorrectedReflectance_TrueColor',currentDate:'2026-12-05',previousDate:'2026-11-28'};
const coverage791=arrayCoverageR791([0,.5,NaN,1],2,2);
for(const view of Object.keys(LENS_FIELDS_R791)){
 const r=opticalReadoutR791(view,coverage791,anchors791);
 assert.ok(r);
 assert.equal(r.meaning,LENS_FIELDS_R791[view][0]);
 assert.equal(r.units,LENS_FIELDS_R791[view][1]);
 assert.equal(r.coverage,'3/4 valid samples');
 assert.equal(r.range,'0 … 1');
 const stops=[...r.gradient.matchAll(/rgb\((\d+),(\d+),(\d+)\)/g)];
 assert.equal(stops.length,13);
 for(const [i,stop] of stops.entries())assert.deepEqual(stop.slice(1).map(Number),lensRgbR791(view,i/12,true));
 assert.equal(r.source,anchors791.sourceLayer);
 assert.equal(r.evidence,view==='SOURCE'?'OBSERVED OPTICAL CONTEXT':'DERIVED_TRIANGULATED');
 assert.equal(r.dates,view==='SOURCE'?anchors791.currentDate:anchors791.currentDate+' / '+anchors791.previousDate);
 assert.equal(r.physicalSarAdmitted,false);
 assert.ok(r.low!==r.high);
}
assert.equal(opticalReadoutR791('PHASE',coverage791,{...anchors791,currentDate:''}),null);
assert.equal(opticalReadoutR791('DEFORMATION',arrayCoverageR791([NaN],1,1),anchors791),null);
assert.equal(opticalReadoutR791('SOURCE',arrayCoverageR791([1],2,2),anchors791),null);
assert.equal(opticalReadoutR791('UNRECOGNIZED',coverage791,anchors791),null);
console.log('R791.1 SELECTED LENS PASS · exact field terminology, dates, units and coverage · no physical SAR promotion');

// R792: exactly two returned RGB observations, separate from the derived field.
const temporalFixture792={state:'READY',resolution:side791,sourceRgb:a791,previousRgb:b791,pairMask:compiled791.pairMask,fields:compiled791.fields,anchors:{...anchors791,evidenceBound:true,evidenceHash:'synthetic-r792-fixture'}};
const frames792=temporalFramesR792(temporalFixture792);
assert.ok(frames792);
assert.equal(frames792.observations,2);
assert.equal(frames792.positions,size791);
assert.equal(frames792.days,7);
assert.equal(frames792.source,anchors791.sourceLayer);
assert.equal(frames792.evidenceHash,temporalFixture792.anchors.evidenceHash);
assert.equal(frames792.physicalSarAdmitted,false);
assert.equal(frames792.earlier.date,anchors791.previousDate);
assert.equal(frames792.later.date,anchors791.currentDate);
assert.equal(frames792.earlier.image.actual,size791-1);
assert.equal(frames792.later.image.actual,size791-1);
assert.equal(frames792.difference.actual,size791-6);
assert.deepEqual(frames792.later.image.rgba,rgb791.rgba);
assert.deepEqual(frames792.difference.rgba,lensImageR791('TIME_STACK',side791,side791,i=>compiled791.fields.TIME_STACK[i],{proxy:true}).rgba);
assert.deepEqual(Array.from(frames792.earlier.image.rgba.slice(sample791*4,sample791*4+4)),Array.from(b791.slice(sample791*4,sample791*4+4)));
assert.notDeepEqual(Array.from(frames792.earlier.image.rgba.slice(sample791*4,sample791*4+4)),Array.from(frames792.later.image.rgba.slice(sample791*4,sample791*4+4)));
assert.equal(frames792.later.image.rgba[excluded791*4+3],0);
assert.equal(frames792.earlier.image.rgba[excluded791*4+3],255);
assert.equal(frames792.earlier.image.rgba[(excluded791+10)*4+3],0);
assert.equal(frames792.later.image.rgba[(excluded791+10)*4+3],255);
assert.equal(frames792.difference.rgba[excluded791*4+3],0);
assert.equal(frames792.difference.rgba[(excluded791+1)*4+3],0);
assert.equal(frames792.difference.rgba[(excluded791+10)*4+3],0);
assert.equal(frames792.earlier.image.rgba[3],255);
for(const invalid of [
 {...temporalFixture792,state:'LOADING'},
 {...temporalFixture792,state:'UNAVAILABLE'},
 {...temporalFixture792,previousRgb:undefined},
 {...temporalFixture792,sourceRgb:new Uint8ClampedArray(4)},
 {...temporalFixture792,previousRgb:new Uint8ClampedArray(size791*4)},
 {...temporalFixture792,resolution:257},
 {...temporalFixture792,pairMask:new Uint8Array(size791-1)},
 {...temporalFixture792,pairMask:new Uint8Array(size791)},
 {...temporalFixture792,fields:{}},
 {...temporalFixture792,fields:{TIME_STACK:[0]}},
 ...[{evidenceBound:false},{evidenceHash:''},{sourceLayer:''},{previousDate:''},{previousDate:anchors791.currentDate},{previousDate:'2026-12-06'},{previousDate:'2026-02-30'},{currentDate:'2026-13-05'}].map(change=>({...temporalFixture792,anchors:{...temporalFixture792.anchors,...change}}))
])assert.equal(temporalFramesR792(invalid),null);
console.log('R792 TEMPORAL COMPARISON PASS · exact earlier/later RGB · derived change equality · independent and pair masks · two real dates only · fail-closed missing provenance');

 // R793 exact selected address across twelve lenses.
 const fixture793={...temporalFixture792,sourceMask:compiled791.sourceMask};
 const point793=opticalSampleR793(fixture793,73,91);
 assert.ok(point793);
 assert.equal(point793.index,sample791);
 assert.equal(point793.fields.length,12);
 assert.equal(point793.source,anchors791.sourceLayer);
 assert.equal(point793.physicalSarAdmitted,false);
 assert.deepEqual(point793.current,Array.from(a791.slice(sample791*4,sample791*4+3)));
 assert.deepEqual(point793.previous,Array.from(b791.slice(sample791*4,sample791*4+3)));
 for(const field of point793.fields){
  assert.equal(field.state,'VALID');
  assert.equal(field.value,compiled791.fields[field.view][sample791]);
  assert.deepEqual(field.rgb,field.view==='SOURCE'?point793.current:lensRgbR791(field.view,field.value,true));
 }
 const zero793=opticalSampleR793(fixture793,0,0);
 assert.equal(zero793.fields[0].value,0);
 assert.equal(zero793.fields[0].state,'VALID');
 const masked793=opticalSampleR793(fixture793,128,128);
 assert.equal(masked793.current,null);
 assert.ok(masked793.previous);
 assert.ok(masked793.fields.every(f=>f.state==='MASKED'&&f.value===null&&f.rgb===null));
 const previousMasked793=opticalSampleR793(fixture793,128,138);
 assert.equal(previousMasked793.previous,null);
 assert.equal(previousMasked793.fields[0].state,'VALID');
 assert.ok(previousMasked793.fields.slice(1).every(f=>f.state==='MASKED'));
 const unbound793=opticalSampleR793({...fixture793,fields:{...fixture793.fields,PHASE:[]}},73,91);
 assert.equal(unbound793.fields.find(f=>f.view==='PHASE').state,'UNBOUND');
 const nonfinite793=Array.from(compiled791.fields.PHASE);nonfinite793[sample791]=NaN;
 const bad793=opticalSampleR793({...fixture793,fields:{...fixture793.fields,PHASE:nonfinite793}},73,91);
 assert.equal(bad793.fields.find(f=>f.view==='PHASE').state,'NONFINITE');
 assert.equal(bad793.fields.find(f=>f.view==='PHASE').value,null);
 for(const [r,c] of [[-1,0],[0,256],[256,0],[.5,0],[0,NaN]])assert.equal(opticalSampleR793(fixture793,r,c),null);
 for(const invalid of [{...fixture793,state:'LOADING'},{...fixture793,state:'UNAVAILABLE'},{...fixture793,previousRgb:undefined},{...fixture793,sourceMask:[]},{...fixture793,pairMask:[]},{...fixture793,anchors:{...fixture793.anchors,evidenceHash:''}}])assert.equal(opticalSampleR793(invalid,73,91),null);
 console.log('R793 SAMPLE INSPECTION PASS · twelve exact sample values and colors · explicit masked/nonfinite/unbound states · no physical promotion');

 // R794 explanations follow the admitted field, never generic radar labels.
 for(const view of Object.keys(LENS_FIELDS_R791)){
  const explanation=fieldExplanationR794({view,admission:'OPTICAL',coverage:coverage791,source:anchors791.sourceLayer,dates:anchors791.currentDate+' / '+anchors791.previousDate});
  assert.ok(explanation);
  assert.equal(explanation.title,LENS_FIELDS_R791[view][0]);
  assert.equal(explanation.units,LENS_FIELDS_R791[view][1]);
  assert.equal(explanation.coverage,'3/4 valid samples');
  assert.equal(explanation.source,anchors791.sourceLayer);
  assert.equal(explanation.physicalSarAdmitted,false);
  assert.equal(explanation.evidence,view==='SOURCE'?'Observed optical context':'Derived optical index');
  assert.ok(explanation.reading.length>20&&explanation.formula.length>10&&explanation.boundary.length>20);
  assert.equal(fieldExplanationR794({view,admission:'OPTICAL',coverage:coverage791,source:'',dates:'date'}),null);
  const held=fieldExplanationR794({view,admission:'HELD'});
  assert.equal(held.coverage,'No admitted field samples');
  assert.equal(held.formula,'No admitted calculation');
  const demo=fieldExplanationR794({view,admission:'DEMO'});
  assert.equal(demo.coverage,'No observed samples');
  assert.equal(demo.physicalSarAdmitted,false);
 }
 const actual794={field:'sigma0',units:'linear sigma0',evidenceClass:'OBSERVED_CALIBRATED',interpretation:'Returned calibrated backscatter field.',formula:'Declared upstream calibration'};
 const native794=fieldExplanationR794({view:'AMPLITUDE',admission:'NATIVE',result:actual794,coverage:coverage791,source:'native-source',dates:'2026-12-05'});
 assert.equal(native794.title,actual794.field);assert.equal(native794.units,actual794.units);assert.equal(native794.formula,actual794.formula);assert.equal(native794.evidence,actual794.evidenceClass);assert.equal(native794.coverage,'3/4 valid samples');
 assert.equal(fieldExplanationR794({view:'SOURCE',admission:'CONTEXT'}).evidence,'Catalogue context only');
 assert.equal(fieldExplanationR794({view:'UNKNOWN',admission:'OPTICAL',coverage:coverage791,source:'x',dates:'x'}),null);
 console.log('R794 FOCUSED EXPLANATION PASS · twelve admitted optical formulas, native metadata, held and demonstration truth boundaries');
