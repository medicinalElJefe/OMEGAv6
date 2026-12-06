import assert from 'node:assert/strict';
import fs from 'node:fs';

const lemma=fs.readFileSync('src/satelliteChainLemmaR3565.ts','utf8');
const live=fs.readFileSync('src/SARLiveTruthR285.tsx','utf8');
const earth=fs.readFileSync('src/EarthObservatoryR8.tsx','utf8');
const instrument=fs.readFileSync('src/SARTruthInstrumentR280.tsx','utf8');
const css=fs.readFileSync('src/sarPresentationR3563.css','utf8');

for(const token of ['OMEGA_SATELLITE_CHAIN_LEMMA_R3565','DERIVED_TRIANGULATED','PARTITION → TRANSFORM/EXCHANGE → INVARIANT CARRY → SCAR/RESIDUAL CARRY → RE-CONTEXTUALIZE','/api/earth/gibs/image?lat=','currentCandidates=[mk(-1),mk(-2),mk(-3)]','previousCandidates=[mk(-8),mk(-9),mk(-10)]','loadFirstImage','imageMaterialityR419','materialAnchorR419','quality.opaque','quality.bins','quality.span'])assert.ok(lemma.includes(token),`R356.5 chain-lemma source missing ${token}`);
for(const token of ['fields.SOURCE','fields.AMPLITUDE','fields.PHASE','fields.COHERENCE','fields.INTERFEROGRAM','fields.DEFORMATION','fields.ELEVATION','fields.POLARIMETRY','fields.MULTI_BAND','fields.TIME_STACK','fields.SCAR_UNCERTAINTY','fields.PROOF'])assert.ok(lemma.includes(token),`R356.5 derived lens missing ${token}`);
assert.ok(lemma.includes('not native Sentinel-1 SAR measurements'),'R356.5 must preserve observed-vs-derived truth boundary');
assert.ok(lemma.includes("q.opaque>=256&&(q.bins>=4||q.span>=.025)"),'R419 must reject blank/near-uniform GIBS anchors before lemma admission');
assert.ok(lemma.includes('ANCHOR_TIMEOUT_MS_R487=12000'),'R487 must bound each external GIBS anchor request so a stalled provider cannot hang the analytical surface');
assert.ok(/setTimeout\(\(\)=>\{[^\n]*img\.onload=null;img\.onerror=null;img\.src='';reject\(/.test(lemma),'R787 must cancel timed-out image transfers, not merely reject while retaining browser network work');
assert.ok(lemma.includes('Promise.all(sources.map(async candidate=>'),'R487 must launch bounded recent-date GIBS candidates concurrently instead of serially compounding provider latency');
assert.ok(lemma.includes('for(const attempt of attempts){if(attempt.img&&attempt.quality)return{...attempt.candidate,img:attempt.img,quality:attempt.quality}'),'R487 must preserve newest-first fallback priority after concurrent materiality evaluation');
assert.ok(!lemma.includes('for(const candidate of sources)try'),'R487 must retire the serial candidate waterfall that caused target-bound production timeouts');
assert.ok(lemma.includes('after R419 materiality admission'),'R419 truth boundary must disclose materiality admission of GIBS anchors');
for(const token of ['evidenceHash:string','result.anchors.lat===lat','result.anchors.lon===lon','result.anchors.evidenceHash===evidenceHash','state:\'LOADING\',fields:{}'])assert.ok(lemma.includes(token),`R398 chain-lemma target/evidence transition guard missing ${token}`);
assert.ok(lemma.includes("if(!evidenceHash)return()=>{alive=false}"),'R420 must not admit a target-only GIBS lemma before returned Earth evidence identity is bound');
assert.ok(lemma.indexOf("if(!evidenceHash)return()=>{alive=false}")<lemma.indexOf("(async()=>{try{"),'R420 evidence admission gate must execute before any bounded GIBS anchor fetch/derivation');

assert.ok(earth.includes('evidence={evidence}'),'Earth must pass returned evidence into SAR triangulation');
assert.ok(live.includes('useSatelliteChainLemmaR3565(lat,lon,evidence)'),'SAR must compile immediate satellite lemma fields from current target/evidence');
assert.ok(live.includes('satelliteLemma={satelliteLemmaR3565}'),'SAR must deliver derived field to the analytical instrument');
assert.ok(instrument.includes('CHAIN LEMMA · TRIANGULATED DERIVED FIELD'),'instrument must expose derived state explicitly');
assert.ok(instrument.includes('LemmaCanvasR3565'),'instrument must render derived full-field surface when native SAR is not bound');
assert.ok(instrument.includes('data-r3565-lemma'),'lens cards must expose derived lemma state');
for(const token of ['data-target-lat','data-target-lon','data-evidence-hash'])assert.ok(instrument.includes(token),`R398 rendered chain-lemma identity missing ${token}`);
assert.ok(instrument.includes('triangulated satellite lemma proxy · not SAR measurement'),'lens footer must preserve truth class');
for(const token of ['.r3565-lemma-canvas','.r3565-mini-lemma','.r3565-lemma-badge'])assert.ok(css.includes(token),`R356.5 presentation missing ${token}`);

// R787: 64-cell source-derived lemmas do not require six full-size 900x600
// remote anchor images. Smaller real imagery reduces transfer and decode load;
// unavailable/non-material imagery must still REFUSE rather than synthesize pixels.
assert.ok(lemma.includes('&span=2.5&width=256&height=256'), 'R787 source GIBS anchors must request bounded 256px real image samples');
assert.ok(lemma.includes('NASA_GIBS_ANCHOR_UNAVAILABLE:'), 'R787 failed anchor admission must retain a visible source-specific error');
const r787Browser=fs.readFileSync('tests/r284-live-earth-browser-e2e.mjs','utf8');
for(const token of ['data-r787-lemma-state','data-r787-lemma-error','data-r787-evidence-bound','data-r787-current-anchor','R284 material source-bound SAR unavailable after 45s'])
 assert.ok(r787Browser.includes(token),'R787 production SAR source diagnostic missing '+token);
for(const token of ['data-r787-lemma-state','data-r787-lemma-error','data-r787-evidence-bound'])
 assert.ok(instrument.includes(token),'R787 truth-bound SAR instrument missing '+token);
assert.ok(r787Browser.includes('return Boolean(lemma||native)},null,{timeout:45000})'),
 'R787 must never accept an unavailable/non-source-bound SAR canvas as a live proof');


for(const token of ["sourceLayer='MODIS_Terra_CorrectedReflectance_TrueColor'","Promise.allSettled([loadFirstImage(current),loadFirstImage(previous)])","currentResult.status!=='fulfilled'||previousResult.status!=='fulfilled'","src:row.src+'&layer='+sourceLayer","sourceLayer,evidenceBound:Boolean(evidenceHash)","'NASA GIBS '+sourceLayer"])
 assert.ok(lemma.includes(token),'R788 exact paired real NASA sensor fallback/provenance missing '+token);
assert.ok(lemma.includes("catch(noaaError){throw new Error('NASA GIBS SNPP '+String(primaryError)+'; MODIS Terra '+String(secondaryError)+'; '+String(noaaError))}"),'R788/R790.1 fail-closed with all four NASA sensor failures preserved');
assert.ok(lemma.includes('try{[aAnchor,bAnchor]=await paired(currentCandidates,previousCandidates)}'),'R788 must prefer existing NASA VIIRS source before switching sensor');
assert.ok(!lemma.includes('Math.random()'),'R788 must not substitute artificial observed satellite samples');

// R790: the end-user must see which *observed optical* sensor and exact dates
// underlie the derived analytical view; no anonymous proxy promoted as native SAR.
for(const token of ['data-r790-source-layer','data-r790-current-date','data-r790-previous-date','OBSERVED NASA GIBS','DERIVED OPTICAL PROXY, NOT SAR MEASUREMENT'])
 assert.ok(instrument.includes(token),'R790 source provenance disclosure missing '+token);
for(const token of ['getAttribute(\'data-r790-source-layer\')','getAttribute(\'data-r790-current-date\')','getAttribute(\'data-r790-previous-date\')','MODIS_Terra_CorrectedReflectance_TrueColor','DERIVED OPTICAL PROXY, NOT SAR MEASUREMENT'])
 assert.ok(r787Browser.includes(token),'R790 live source provenance acceptance missing '+token);

// R787.1: replay the actual TypeScript image loader with controlled browser APIs.
// This is synthetic admission/diagnostic coverage, not a live imagery or device proof.
const {default:ts}=await import('typescript');
const helperStart=lemma.indexOf('const ANCHOR_TIMEOUT_MS_R487='),helperEnd=lemma.indexOf('const pixels=',helperStart);
assert.ok(helperStart>=0&&helperEnd>helperStart,'R787.1 loader source boundary missing');
const compiled=ts.transpileModule(lemma.slice(helperStart,helperEnd),{compilerOptions:{target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
assert.equal(compiled.diagnostics?.filter(d=>d.category===ts.DiagnosticCategory.Error).length||0,0,'loader transpilation must succeed');
const sources=[{src:'first',date:'2026-12-05'},{src:'second',date:'2026-12-04'},{src:'third',date:'2026-12-03'}];
function loaderFixture(kinds){
 const timers=new Map(),started=[],cancelled=[];let nextTimer=0;
 const window={setTimeout(fn,ms){assert.equal(ms,12000);const id=++nextTimer;timers.set(id,fn);return id},clearTimeout(id){timers.delete(id)}};
 class Image {
  set src(value){
   if(!value){cancelled.push(this.request);return}
   this.request=value;started.push(value);
   this.kind=kinds[value];
   if(this.kind==='timeout')return;
   queueMicrotask(()=>this.kind==='unavailable'?this.onerror?.():this.onload?.());
  }
 }
 const document={createElement(tag){assert.equal(tag,'canvas');let image;return {getContext(){return {drawImage(img){image=img},getImageData(){const data=new Uint8ClampedArray(32*32*4);for(let i=0;i<1024;i++){const p=image.kind==='material'?(i%32)*8:64;data.set([p,p,p,255],i*4)}return{data}}}}}}};
 const load=new Function('Image','window','document',compiled.outputText+'\nreturn loadFirstImage;')(Image,window,document);
 return {load,started,cancelled,timers,expire(){for(const [id,fn] of [...timers]){timers.delete(id);fn()}}};
}
// R790.1: complete paired observations are selected together, never spliced.
const noaa=new Function('Image','window','document',compiled.outputText+'\nreturn loadNoaaPairR790;')(null,null,null);
const layers=['VIIRS_NOAA21_CorrectedReflectance_TrueColor','VIIRS_NOAA20_CorrectedReflectance_TrueColor'];
const current=[{src:'/image?date=2026-12-05',date:'2026-12-05'}],previous=[{src:'/image?date=2026-11-28',date:'2026-11-28'}];
const fixture=(outcomes)=>{
 const calls=[];
 const paired=async(a,b)=>{
  const layer=a[0].src.split('&layer=')[1];
  assert.equal(b[0].src.split('&layer=')[1],layer);
  assert.equal(a[0].date,current[0].date);assert.equal(b[0].date,previous[0].date);
  calls.push(layer);
  if(!outcomes[layer])throw Error('incomplete material pair');
  return [a[0],b[0]];
 };
 return {calls,paired};
};
const secondary=fixture({[layers[1]]:true});
const selected=await noaa(current,previous,secondary.paired);
assert.equal(selected.sourceLayer,layers[1]);
assert.deepEqual(secondary.calls,layers);
assert.ok(selected.anchors.every(a=>a.src.endsWith('&layer='+layers[1])));
const both=fixture({[layers[0]]:true,[layers[1]]:true});
assert.equal((await noaa(current,previous,both.paired)).sourceLayer,layers[0]);
const none=fixture({});
await assert.rejects(noaa(current,previous,none.paired),error=>layers.every(layer=>error.message.includes(layer)));
assert.deepEqual(none.calls,layers);
assert.ok(lemma.includes('try{const recovered=await loadNoaaPairR790(currentCandidates,previousCandidates,paired)'));
assert.ok(lemma.includes("catch(noaaError){throw new Error('NASA GIBS SNPP '"));
for(const layer of layers)assert.ok(r787Browser.includes(layer),'exact source identity must be admitted in live proof');
console.log('R790.1 PAIR PASS · deterministic complete NOAA pair selection, both source refusals, date/identity conservation');

// R790.1: execute the actual four-source orchestration, not merely its final catch marker.
const pairStart=lemma.indexOf('   let aAnchor:'),pairEnd=lemma.indexOf('   const aPix=',pairStart);
assert.ok(pairStart>=0&&pairEnd>pairStart);
const orchestration=ts.transpileModule('async function recover(currentCandidates:any[],previousCandidates:any[],alive:boolean){'+lemma.slice(pairStart,pairEnd)+'\nreturn {aAnchor,bAnchor,sourceLayer};}',{compilerOptions:{target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
assert.equal(orchestration.diagnostics?.filter(d=>d.category===ts.DiagnosticCategory.Error).length||0,0);
const allLayers=['VIIRS_SNPP_CorrectedReflectance_TrueColor','MODIS_Terra_CorrectedReflectance_TrueColor',...layers];
function wholePairFixture(available){
 const calls=[];
 const recover=new Function('loadFirstImage','loadNoaaPairR790',orchestration.outputText+'\nreturn recover;')(async rows=>{
  const layer=rows[0].src.split('&layer=')[1]||allLayers[0],date=rows[0].date;
  calls.push({layer,date});
  if(!available.has(layer+'|'+date))throw Error('unavailable '+layer+' '+date);
  return rows[0];
 },noaa);
 return {calls,recover};
}
const bothDates=layer=>[layer+'|'+current[0].date,layer+'|'+previous[0].date];
for(const layer of allLayers){
 const f=wholePairFixture(new Set(bothDates(layer))),result=await f.recover(current,previous,true);
 assert.equal(result.sourceLayer,layer);
 assert.equal(result.aAnchor.date,current[0].date);assert.equal(result.bAnchor.date,previous[0].date);
 assert.equal(f.calls.length,layer===allLayers[0]?2:layer===allLayers[1]?4:8);
}
const crossSensor=wholePairFixture(new Set([layers[0]+'|'+current[0].date,layers[1]+'|'+previous[0].date]));
await assert.rejects(crossSensor.recover(current,previous,true),error=>['NASA GIBS SNPP','MODIS Terra',...layers].every(layer=>error.message.includes(layer)));
assert.equal(crossSensor.calls.length,8,'all four incomplete pairs must be refused');
const stalePair=wholePairFixture(new Set());
assert.equal(await stalePair.recover(current,previous,false),undefined);
assert.equal(stalePair.calls.length,2,'stale generation must not launch additional fallbacks');
console.log('R790.1 FULL ORCHESTRATION PASS · four source preferences · date retention · cross-sensor refusal · stale fallback suppression');

const mixed=loaderFixture({first:'timeout',second:'uniform',third:'unavailable'});
const mixedResult=mixed.load(sources);
const refused=assert.rejects(mixedResult,error=>{
 assert.equal(error.message,'2026-12-05 Satellite anchor image timeout after 12000 ms | 2026-12-04 Satellite anchor image non-material: opaque=1024 bins=1 span=0.0000 | 2026-12-03 Satellite anchor image unavailable');
 return true;
});
assert.deepEqual(mixed.started,['first','second','third'],'all dates must launch concurrently');
await Promise.resolve();mixed.expire();await refused;
assert.deepEqual(mixed.cancelled,['first'],'timed out transfer must be cancelled');
assert.equal(mixed.timers.size,0,'no timers retained');
const recovery=loaderFixture({first:'timeout',second:'material',third:'material'});
const recovered=recovery.load(sources);
await Promise.resolve();recovery.expire();
const chosen=await recovered;
assert.equal(chosen.date,sources[1].date,'newest admissible date wins even when a later date is also material');
assert.equal(chosen.src,'second');assert.equal(recovery.timers.size,0);
await assert.rejects(loaderFixture({}).load([]),/unavailable across bounded fallback dates/);
assert.ok(instrument.includes("satelliteLemma?.state==='UNAVAILABLE'&&satelliteLemma.error"),'R787.1 diagnostic must be gated to unavailable state with an error');
assert.ok(instrument.includes('<details className="r787-anchor-diagnostics">'),'R787.1 diagnostic must have a scoped layout identity');
assert.ok(css.includes('.sar-r280{display:grid;grid-template-columns:minmax(0,1fr);'),'R787.1 root grid must constrain its single column to available width');
for(const selector of ['.sar-r280>.r787-anchor-diagnostics{','.sar-r280>.r787-anchor-diagnostics>summary{','.sar-r280>.r787-anchor-diagnostics>p{']){
 const declaration=css.slice(css.indexOf(selector)+selector.length).split('}')[0];
 assert.ok(css.includes(selector)&&declaration.includes('max-width:100%')&&declaration.includes('min-width:0')&&declaration.includes('white-space:normal')&&declaration.includes('overflow-wrap:anywhere'),'R787.1 diagnostic must wrap within instrument: '+selector);
 assert.ok(!/overflow\s*:\s*hidden|text-overflow\s*:\s*ellipsis/.test(declaration),'R787.1 diagnostic cannot conceal clipped reasons');
}
assert.ok(instrument.includes('<summary>Satellite imagery unavailable · View attempted dates</summary>'),'R787.1 must expose a native interactive disclosure');
assert.ok(instrument.includes('<p>{satelliteLemma.error}</p>'),'R787.1 must render actual returned diagnostic, not an invented status');
console.log('R787.1 SYNTHETIC LOADER PASS · concurrent dates, timeout cancellation, ordered reasons, newest material recovery, empty refusal, native disclosure contract');

console.log('R356.5 SATELLITE CHAIN LEMMA PASS · bounded concurrent recent GIBS current/previous anchors + returned evidence triangulated under R487 latency control · 12 derived proxy fields visible before native SAR closure · explicit DERIVED_TRIANGULATED truth class · no measurement authority inflation');
