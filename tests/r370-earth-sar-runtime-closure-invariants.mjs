import assert from 'node:assert/strict';
import fs from 'node:fs';
const browser=fs.readFileSync('tests/r370-live-earth-sar-closure-browser-e2e.mjs','utf8');
const earthLive=fs.readFileSync('tests/r284-live-earth-browser-e2e.mjs','utf8');
const totalLive=fs.readFileSync('tests/r372-live-earth-total-interaction-browser-e2e.mjs','utf8');
const verifier=fs.readFileSync('scripts/verify_live_operational_source_authority_r202.mjs','utf8');
const lemma=fs.readFileSync('src/satelliteChainLemmaR3565.ts','utf8');
const instrument=fs.readFileSync('src/SARTruthInstrumentR280.tsx','utf8');
const ci=fs.readFileSync('.github/workflows/ci.yml','utf8');

for(const token of ['Search SAR location','Use my location','Tucson Arizona','waitAnalytical(page)','DERIVED_TRIANGULATED','BOUND_NATIVE','all 12 analytical lenses actuated','GRD/SLC toggled','evidence disclosure actuated','viewport.width*.60'])assert.ok(browser.includes(token),`R391/R370 live acceptance missing ${token}`);
assert.ok(browser.includes(".r3565-mini-lemma,.r284-mini-grid"),'R391 R370 must accept only materially populated derived/native lens previews');
for(const token of ['data-target-lat','data-target-lon','targetBound','field&&field===lemma'])assert.ok(browser.includes(token),`R398 R370 exact-target transition proof missing ${token}`);
assert.ok(browser.includes('count<4096')&&browser.includes('unique<8'),'R391 R370 must retain material-render acceptance for either truth state');
for(const proof of [browser,earthLive,totalLive]){
 assert.ok(!proof.includes('cells.slice(0,1500)'),'R433 material-render proof must not use a row-major prefix as a proxy for the whole analytical field');
 assert.ok(proof.includes("canvas[data-painted=\"true\"]")&&proof.includes("getImageData(0,0,bitmap.width,bitmap.height)"),'R791 requires actual painted RGBA from the entire canvas');
 const start=proof.indexOf('pixelStats=(()=>{'),end=proof.indexOf('})()',start);
 assert.ok(start>=0&&end>start,'R791 full pixel census missing');
 const census=new Function('pixels','return '+proof.slice(start+'pixelStats='.length,end+4));
 const pixels=new Uint8ClampedArray(65536*4);
 // Only the final 4096 pixels carry valid samples. A prefix or alpha-blind
 // implementation must fail, while the complete census preserves all eight colors.
 for(let i=0;i<65536;i++)pixels.set([i%8,17,31,i>=61440?255:0],i*4);
 assert.deepEqual(census(pixels),{count:4096,unique:8});
 pixels[65535*4+3]=0;
 assert.deepEqual(census(pixels),{count:4095,unique:8});
 assert.deepEqual(census(new Uint8ClampedArray(4096*4)),{count:0,unique:0});
 assert.deepEqual(census(new Uint8ClampedArray()),{count:0,unique:0});
 assert.ok(proof.includes('count<4096')&&proof.includes('unique<8'),'R791 cannot lower the inherited material-render thresholds');
}
for(const token of ['paddingLeft','paddingRight','contentWidth','rect.width<centerMetrics.contentWidth-2','rect.width>centerMetrics.rect.width+2'])assert.ok(browser.includes(token),`R393 R370 responsive content-box proof missing ${token}`);
assert.ok(!browser.includes('rect.width<centerRect.width-2'),'R393 R370 must not compare a child border box to the padded parent border box');
assert.ok(browser.includes("document.querySelectorAll('.r309-sar-assets[open]').length>0")&&browser.includes("document.querySelectorAll('.r309-sar-assets[open]').length===0"),'R394 R370 evidence disclosure must wait for real open and close DOM state');
assert.ok(browser.includes('overflow>12'),'R391 R370 must retain no-overflow acceptance');
assert.ok(earthLive.includes('R356.5 analytical state did not settle across all 12 lenses')&&earthLive.includes("kind:lemma?'DERIVED_TRIANGULATED':'BOUND_NATIVE'"),'R391 R284 live proof must atomically accept the derived-to-native source transition');
assert.ok(earthLive.includes("name==='desktop'?260:viewport.width*.60"),'R391 R284 mobile analytical geometry must remain viewport-relative');
assert.ok(totalLive.includes('waitSarAnalytical(page)')&&totalLive.includes('.r3565-mini-lemma,.r284-mini-grid')&&totalLive.includes('derived/native transition-safe lenses actuated'),'R391 R372 total-interaction proof must preserve all 12 lenses across the derived/native transition');
assert.ok(totalLive.includes("resumeMotion.click({force:true})")&&totalLive.includes("name:'Pause motion',exact:true}).waitFor({state:'visible'}"),'R395 R372 animated motion control must retain pointer activation plus a semantic resumed-state postcondition');
assert.match(ci,/id:\s*live_r237\s*\n\s*if:\s*always\(\) && steps\.deploy_worker\.outcome == 'success'/,'R391 R237 live proof must remain independently observable after a sibling post-promotion proof fails');
assert.ok(verifier.includes("tests/r370-live-earth-sar-closure-browser-e2e.mjs"),'production verifier must execute R370 Earth/SAR closure');
for(const token of ['currentCandidates=[mk(-1),mk(-2),mk(-3)]','previousCandidates=[mk(-8),mk(-9),mk(-10)]','loadFirstImage'])assert.ok(lemma.includes(token),`R370 resilient temporal anchor law missing ${token}`);
for(const token of ['data-current-anchor-date','data-previous-anchor-date','lemma.anchors.currentDate','lemma.anchors.previousDate'])assert.ok(instrument.includes(token),`R370 resolved anchor disclosure missing ${token}`);
// R785: Playwright waitForFunction(fn, arg, options) requires a positional
// argument before timeout options. The prior two-argument calls silently used
// the 30-second default despite declaring a 45-second live SAR evidence gate.
for(const [name,source] of [['R284',earthLive],['R370',browser],['R372',totalLive]]){
 const intended=name==='R284'?source.includes('},null,{timeout:45000});'):source.includes('},null,{timeout});');
 assert.ok(intended,name+' must pass source-bound SAR proof timeout as the THIRD Playwright argument');
}
assert.ok(!earthLive.includes('return Boolean(lemma||native)},{timeout:45000})'),
 'R284 source-bound SAR state must not silently use the default 30s timeout');
assert.ok(browser.includes('&&targetBound},null,{timeout});'),
 'R370 exact-target source-bound wait must retain original address proof and actual timeout');
assert.ok(totalLive.includes("&&Boolean((lemma||native)?.querySelector('canvas[data-painted=\"true\"]'))},null,{timeout});"),
 'R372 full Earth analytical wait must retain source truth and actual timeout');

console.log('R394/R393/R391/R370 EARTH/SAR RUNTIME CLOSURE PASS · transition-safe evidence disclosure · resilient temporal anchors · derived-to-native transition-safe live proofs · twelve materially populated lenses · computed parent content-box responsive geometry · independent R237 observation · no authority widening');
