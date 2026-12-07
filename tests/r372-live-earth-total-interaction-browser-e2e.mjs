import {chromium} from 'playwright';
import {lensRgbR791,LENS_FIELDS_R791} from '../src/system/sarLensEvidenceR791.js';

const base=(process.env.OMEGA_E2E_URL||process.env.OMEGA_PUBLIC_URL||'').replace(/\/$/,'');
const expectedSha=String(process.env.OMEGA_EXPECTED_SHA||process.env.OMEGA_PROMOTED_SHA||'').trim();
if(!base)throw new Error('OMEGA_E2E_URL or OMEGA_PUBLIC_URL required');
if(!/^[0-9a-f]{40}$/i.test(expectedSha))throw new Error('OMEGA_EXPECTED_SHA or OMEGA_PROMOTED_SHA must be exact promoted SHA');

const receipt=await fetch(base+'/omega-build-receipt.json',{headers:{'cache-control':'no-cache'}}).then(async r=>{if(!r.ok)throw new Error(`receipt HTTP ${r.status}`);return r.json()});
function verifyReceipt(receipt){
 if(receipt?.schema!=='OMEGA_GOVERNED_BUILD_RECEIPT_V1'||receipt?.source?.sha!==expectedSha||receipt?.promotion?.promotedMergeSha!==expectedSha||receipt?.promotion?.authority!=='GITHUB_MERGE_PARENTS')throw new Error(`R372 exact source/promotion receipt mismatch for ${expectedSha}`);
}
verifyReceipt(receipt);

async function contained(page,label){
 const overflow=await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth);
 if(overflow>12)throw new Error(`${label}: R372 introduced ${overflow}px horizontal overflow`);
}
function targetResponse(response,path,lat,lon){
 const url=new URL(response.url());
 return url.pathname===path&&Math.abs(Number(url.searchParams.get('lat'))-lat)<0.000011&&Math.abs(Number(url.searchParams.get('lon'))-lon)<0.000011;
}
function verifyTarget(data,lat,lon,label){
 if(!Number.isFinite(data?.target?.lat)||!Number.isFinite(data?.target?.lon)||Math.abs(data.target.lat-lat)>0.000011||Math.abs(data.target.lon-lon)>0.000011||!/^[0-9a-f]{64}$/i.test(data?.evidenceHash||''))throw new Error(`${label}: returned evidence target/hash mismatch`);
}
async function bindTarget(page,action,lat,lon){
 const waiting=page.waitForResponse(r=>targetResponse(r,'/api/earth/evidence',lat,lon),{timeout:30000});
 await action();const response=await waiting;
 if(!response.ok())throw new Error(`Earth evidence HTTP ${response.status()}`);
 const evidence=await response.json();verifyTarget(evidence,lat,lon,'Earth');
 await page.waitForFunction(({lat,lon,hash})=>{
  const coords=document.querySelectorAll('.earth-r72-coords input');
  const boundHash=document.querySelector('.earth-r72-proof code')?.textContent;
  return coords.length===2&&Math.abs(Number(coords[0].value)-lat)<0.000011&&Math.abs(Number(coords[1].value)-lon)<0.000011&&boundHash===hash;
 },{lat,lon,hash:evidence.evidenceHash},{timeout:45000}).catch(async error=>{
  const rendered=await page.evaluate(()=>({coords:[...document.querySelectorAll('.earth-r72-coords input')].map(x=>x.value),hash:document.querySelector('.earth-r72-proof code')?.textContent,errors:[...document.querySelectorAll('.earth-r8-error')].map(x=>x.textContent)}));
  throw new Error('R372 Earth target/evidence did not converge after API response: '+JSON.stringify({target:{lat,lon},expectedHash:evidence.evidenceHash,rendered})+'; '+String(error));
 });
}
async function searchTarget(page,{input,find,results,query}){
 await input.fill(query);
 const waiting=page.waitForResponse(r=>{const u=new URL(r.url());return u.pathname==='/api/earth/geocode'&&u.searchParams.get('q')===query},{timeout:30000});
 await find.click();const response=await waiting;
 if(!response.ok())throw new Error(`Geocode HTTP ${response.status()}: ${query}`);
 const data=await response.json(),row=data?.results?.[0];
 if(!Number.isFinite(Number(row?.lat))||!Number.isFinite(Number(row?.lon)))throw new Error(`No numeric location returned for ${query}`);
 const first=results.first();await first.waitFor({state:'visible',timeout:15000});
 const shown=await first.innerText();
 if(!shown.includes(String(row.name||row.displayName)))throw new Error(`Place picker differs from returned geocoder result: ${query}`);
 await bindTarget(page,()=>first.click(),Number(row.lat),Number(row.lon));
}
async function waitSarAnalytical(page,timeout=45000){
 await page.waitForFunction(()=>{const el=document.querySelector('.sar-r285-live .sar-r280');if(!el)return false;const cards=[...el.querySelectorAll('.r284-lens-card')],head=el.querySelector('.r280-screen-head b')?.textContent||'',lemma=el.querySelector('.r3565-lemma-canvas[data-truth-class="DERIVED_TRIANGULATED"]'),native=head.includes('BOUND MEASUREMENT FIELD')?el.querySelector('.r280-canvas'):null;return cards.length===12&&cards.every(card=>card.querySelector('.r3565-mini-lemma,.r284-mini-grid')?.querySelector('canvas[data-painted="true"]'))&&Boolean((lemma||native)?.querySelector('canvas[data-painted="true"]'))},null,{timeout});
}
async function sarAnalyticalState(sarInstrument){
 return sarInstrument.evaluate(el=>{const visible=node=>{if(!node)return false;const s=getComputedStyle(node),r=node.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.height>0},head=el.querySelector('.r280-screen-head b')?.textContent||'',lemma=el.querySelector('.r3565-lemma-canvas[data-truth-class="DERIVED_TRIANGULATED"]'),native=head.includes('BOUND MEASUREMENT FIELD')?el.querySelector('.r280-canvas'):null,field=visible(lemma)?lemma:visible(native)?native:null,bitmap=field?.querySelector('canvas[data-painted="true"]'),pixels=bitmap?.getContext('2d')?.getImageData(0,0,bitmap.width,bitmap.height).data||[],pixelStats=(()=>{let valid=0;const colors=new Set();for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]===255){valid++;if(colors.size<4096)colors.add(pixels[i]+','+pixels[i+1]+','+pixels[i+2])}return{count:valid,unique:colors.size}})(),status=el.querySelector('.r374-below-canvas-status');return{kind:field===lemma?'DERIVED_TRIANGULATED':field===native?'BOUND_NATIVE':'PENDING',count:pixelStats.count,unique:pixelStats.unique,view:status?.getAttribute('data-view-status')||'',head}});
}

async function stableSarStatusGeometry(sarInstrument,expectedView,timeout=5000){
 const deadline=Date.now()+timeout;
 let previous=null,last=null;
 while(Date.now()<deadline){
  await sarInstrument.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const sample=await sarInstrument.evaluate((el,view)=>{
   const status=el.querySelector('.r374-below-canvas-status'),screen=el.querySelector('.r280-screen');
   if(!status||!screen)return null;
   const s=status.getBoundingClientRect(),r=screen.getBoundingClientRect();
   return{view:status.getAttribute('data-view-status')||'',statusTop:s.top,screenTop:r.top,screenBottom:r.bottom,screenHeight:r.height,gap:s.top-r.bottom};
  },expectedView);
  last=sample;
  const valid=sample&&sample.view===expectedView&&sample.statusTop>=sample.screenBottom-1;
  const stable=valid&&previous&&Math.abs(sample.statusTop-previous.statusTop)<.5&&Math.abs(sample.screenBottom-previous.screenBottom)<.5&&Math.abs(sample.screenHeight-previous.screenHeight)<.5;
  if(stable)return sample;
  previous=valid?sample:null;
 }
 throw new Error(`SAR ${expectedView} status/screen geometry did not settle into two consecutive unobstructed frames · ${JSON.stringify(last)}`);
}

const VIEW_EXPECTATIONS=[
 ['Satellite','.earth-r279-satellite'],
 ['Planet','.earth-r281-globe'],
 ['Global motion','.earth-r279-instrument[data-earth-mode="MOTION"]'],
 ['Evidence','.earth-r279-instrument[data-earth-mode="EVIDENCE"]'],
 ['Weather','.earth-r375-weather[data-earth-view="WEATHER"]'],
 ['Earth / space','.earth-r279-instrument[data-earth-mode="SPACE"]'],
 ['Ground','.earth-r279-ground'],
 ['Calculus','.earth-r279-calculus'],
 ['SAR Truth','.earth-r283-sar']
];
const LENS_IDS=['SOURCE','AMPLITUDE','PHASE','COHERENCE','INTERFEROGRAM','DEFORMATION','ELEVATION','POLARIMETRY','MULTI_BAND','TIME_STACK','SCAR_UNCERTAINTY','PROOF'];

const browser=await chromium.launch({headless:true});
try{
 for(const [label,viewport,dpr] of [['desktop',{width:1440,height:960},1],['mobile',{width:390,height:844},2]]){
  const context=await browser.newContext({viewport,deviceScaleFactor:dpr,permissions:['geolocation'],geolocation:{latitude:32.2226,longitude:-110.9747}});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(`${base}/?omega6=1&r372-live=${Date.now()}-${label}`,{waitUntil:'domcontentloaded',timeout:45000});
  await page.getByLabel('Open Earth Now').click();
  await page.waitForFunction(()=>document.querySelector('.omega-workstation-v2')?.getAttribute('data-panel')==='Earth Now',{timeout:30000});
  await page.waitForSelector('.earth-r279',{state:'visible',timeout:30000});

  const displayMenu=page.locator('.earth-r372-display-menu');await displayMenu.waitFor({state:'visible',timeout:10000});
  const focusDisplay=displayMenu.getByRole('button',{name:'Focus display',exact:true});
  const fullScreen=displayMenu.getByRole('button',{name:'Full screen display',exact:true});
  await focusDisplay.click();if(await page.locator('.earth-r72-console').isVisible())throw new Error(`${label}: focus display did not yield Earth console`);await displayMenu.getByRole('button',{name:'Restore panels',exact:true}).click();
  await fullScreen.click();await page.waitForFunction(()=>document.querySelector('.earth-r279-stage')?.getAttribute('data-display-expanded')==='true',{timeout:10000});
  const expanded=await page.locator('.earth-r279-stage').boundingBox();if(!expanded||expanded.width<viewport.width-8||expanded.height<viewport.height-8)throw new Error(`${label}: full screen display did not occupy viewport ${JSON.stringify(expanded)}`);
  await page.locator('.earth-r372-expanded-bar').getByRole('button',{name:'Exit full screen',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.earth-r279-stage')?.getAttribute('data-display-expanded')==='false',{timeout:10000});

  const exact=page.locator('.earth-r372-exact-coords');
  if(!(await exact.count()))throw new Error(`${label}: R372 exact-coordinate advanced control missing`);
  if(await exact.evaluate(el=>el.hasAttribute('open')))throw new Error(`${label}: R372 exact coordinates must default collapsed`);
  if(await page.locator('.earth-r72-console>.earth-r72-coords').count())throw new Error(`${label}: manual coordinates remain primary in Earth console`);

  const place=page.getByLabel('Search Earth location');await place.waitFor({state:'visible',timeout:10000});
  for(const query of ['Tucson Arizona','1600 Pennsylvania Avenue NW, Washington, DC']){
   await searchTarget(page,{input:place,find:page.locator('.earth-r72-console').getByRole('button',{name:'Find',exact:true}),results:page.locator('.earth-r3563-results button'),query});
   await contained(page,`${label} Earth search ${query}`);
  }
  await bindTarget(page,()=>page.locator('.earth-r72-console').getByRole('button',{name:'Use my location',exact:true}).click(),32.2226,-110.9747);

  const tabs=page.locator('.earth-r279-view-tabs button');
  if(await tabs.count()!==9)throw new Error(`${label}: R375 expected 9 Earth views, found ${await tabs.count()}`);
  for(const [name,selector] of VIEW_EXPECTATIONS){
   const tab=tabs.filter({hasText:name}).first();await tab.click();
   if(await tab.getAttribute('aria-pressed')!=='true')throw new Error(`${label}: ${name} tab did not activate`);
   await page.waitForSelector(selector,{state:'visible',timeout:25000});
   const stage=await page.locator('.earth-r279-stage').boundingBox();
   if(!stage||stage.width<(label==='desktop'?500:300)||stage.height<300)throw new Error(`${label}: ${name} stage unusable ${JSON.stringify(stage)}`);
   await contained(page,`${label} ${name}`);
  }

  const weatherTab=tabs.filter({hasText:'Weather'}).first(),weatherPath='/api/earth/weather',weatherLat=32.2226,weatherLon=-110.9747;
  const waitWeather=()=>page.waitForResponse(r=>targetResponse(r,weatherPath,weatherLat,weatherLon),{timeout:30000});
  const decodeWeather=async(response,phase)=>{
   const weather=await response.json();
   if(response.ok()){
    verifyTarget(weather,weatherLat,weatherLon,'Weather');
    if(weather?.schema!=='OMEGA_EARTH_WEATHER_R375'||weather?.canonicalMutation!==false)throw new Error(`${label}: R375 weather schema/authority mismatch after ${phase}`);
    if(!Array.isArray(weather?.hourly)||weather.hourly.length<24||!Array.isArray(weather?.daily)||weather.daily.length<7)throw new Error(`${label}: R375 weather horizon incomplete after ${phase}`);
    if(!weather?.sources?.openMeteo?.ok||!weather?.derived?.truth?.includes('RELATIONAL_FORECAST_STRUCTURE_ONLY'))throw new Error(`${label}: R375 weather provenance/derived boundary missing after ${phase}`);
    return{state:'RETURNED',weather};
   }
   if(response.status()!==502)throw new Error(`${label}: unexpected weather HTTP ${response.status()} after ${phase}`);
   verifyTarget(weather,weatherLat,weatherLon,'Weather provider outage');
   const om=weather?.sources?.openMeteo;
   if(weather?.schema!=='OMEGA_EARTH_WEATHER_R375'||weather?.ok!==false||weather?.state!=='PROVIDER_UNAVAILABLE'||weather?.canonicalMutation!==false)throw new Error(`${label}: R494 weather provider-error truth envelope invalid after ${phase}`);
   if(om?.ok!==false||Number(om?.attemptCount)!==2||om?.retried!==true||!Array.isArray(om?.attempts)||om.attempts.length!==2)throw new Error(`${label}: R494 weather provider-error exact two-attempt scars missing after ${phase}`);
   if(weather?.current!==null||!Array.isArray(weather?.hourly)||weather.hourly.length!==0||!Array.isArray(weather?.daily)||weather.daily.length!==0)throw new Error(`${label}: R494 weather provider failure fabricated forecast payload after ${phase}`);
   if(!String(weather?.truthBoundary||'').includes('No forecast values or derived continuity are emitted'))throw new Error(`${label}: R494 weather provider-error no-fabrication boundary missing after ${phase}`);
   return{state:'ERROR',weather};
  };

  let weatherReturn=waitWeather();
  await weatherTab.click();
  let weatherResult=await decodeWeather(await weatherReturn,'initial request');
  if(weatherResult.state==='ERROR'){
   await page.waitForFunction(()=>document.querySelector('.earth-r375-weather')?.getAttribute('data-weather-state')==='ERROR',{timeout:15000});
   const providerError=((await page.locator('.earth-r375-error').textContent())||'').trim();
   if(!providerError)throw new Error(`${label}: R494 weather provider failure has no explicit UI error`);
   if(await page.locator('.earth-r375-hourly-card,.earth-r375-day-card').count())throw new Error(`${label}: R494 weather provider failure fabricated forecast cards`);
   await page.waitForTimeout(750);
   weatherReturn=waitWeather();
   await page.getByRole('button',{name:'Refresh weather',exact:true}).click();
   weatherResult=await decodeWeather(await weatherReturn,'bounded refresh');
  }
  if(weatherResult.state==='RETURNED'){
   await page.waitForSelector('.earth-r375-weather[data-weather-state="READY"]',{state:'visible',timeout:15000});
   await page.waitForSelector('.earth-r375-hourly-card',{state:'visible',timeout:15000});
   if(await page.locator('.earth-r375-hourly-card').count()<24)throw new Error(`${label}: R375 hourly surface has fewer than 24 returned points`);
   await page.getByRole('button',{name:'Weekly · 7 day',exact:true}).click();
   await page.waitForSelector('.earth-r375-day-card',{state:'visible',timeout:10000});
   if(await page.locator('.earth-r375-day-card').count()<7)throw new Error(`${label}: R375 weekly surface has fewer than 7 returned days`);
  }else{
   await page.waitForFunction(()=>document.querySelector('.earth-r375-weather')?.getAttribute('data-weather-state')==='ERROR',{timeout:15000});
   const retryError=((await page.locator('.earth-r375-error').textContent())||'').trim();
   if(!retryError)throw new Error(`${label}: R494 repeated provider outage has no explicit UI error`);
   if(await page.locator('.earth-r375-hourly-card,.earth-r375-day-card').count())throw new Error(`${label}: R494 repeated provider outage fabricated forecast cards`);
  }
  await contained(page,`${label} Weather returned-or-provider-unavailable truth`);

  const satTab=tabs.filter({hasText:'Satellite'}).first();await satTab.click();
  const satSection=page.locator('.earth-r279-satellite'),satImg=page.locator('.earth-r279-sat-main figure img').first();
  let satellitePixelsProved=false,lastSatelliteTruth=null;
  for(let attempt=1;attempt<=3;attempt++){
   await satSection.waitFor({state:'visible',timeout:15000});
   try{
    await satImg.waitFor({state:'visible',timeout:12000});
    await page.waitForFunction(()=>{const img=document.querySelector('.earth-r279-sat-main figure img');return img?.complete&&img.naturalWidth>100&&img.naturalHeight>100},null,{timeout:16000});
    satellitePixelsProved=true;break;
   }catch(error){
    lastSatelliteTruth=await satSection.evaluate(el=>({
     state:el.getAttribute('data-noaa-state'),attempts:el.getAttribute('data-noaa-attempts'),
     alert:el.querySelector('[role=alert]')?.textContent||null,
     selectedImage:el.querySelector('.earth-r279-sat-main img')?.getAttribute('src')||null,
     coverageCount:el.querySelectorAll('nav[aria-label="Satellite coverage menu"] button').length
    }));
    if(attempt===3)break;
    const retry=page.getByRole('button',{name:'Retry satellite catalogue'});
    await retry.waitFor({state:'visible',timeout:10000});
    if(await retry.isDisabled())await page.waitForFunction(()=>document.querySelector('.earth-r279-satellite')?.getAttribute('data-noaa-state')!=='LOADING',null,{timeout:15000});
    await retry.click();
    await page.waitForFunction(()=>['RETURNED','ERROR'].includes(document.querySelector('.earth-r279-satellite')?.getAttribute('data-noaa-state')||''),null,{timeout:20000});
   }
  }
  if(!satellitePixelsProved)throw new Error(`${label}: real NOAA satellite pixels not proven after bounded source retries: ${JSON.stringify(lastSatelliteTruth)}`);
  if(!new URL(await satImg.getAttribute('src'),base).pathname.startsWith('/api/earth/noaa/image'))throw new Error(`${label}: satellite source path changed`);

  const motionTab=tabs.filter({hasText:'Global motion'}).first();await motionTab.click();
  const motionCanvas=page.getByLabel('Interactive motion Earth view');await motionCanvas.waitFor({state:'visible',timeout:15000});
  const motion=page.locator('.earth-r279-instrument[data-earth-mode="MOTION"]');
  await motion.getByRole('button',{name:'Pause motion',exact:true}).click();
  const resumeMotion=motion.getByRole('button',{name:'Resume motion',exact:true});
  await resumeMotion.waitFor({state:'visible'});
  // The control is rendered inside the intentionally animated globe. Preserve a
  // real pointer activation without requiring its moving box to become stable;
  // the semantic state transition below remains the acceptance condition.
  await resumeMotion.click({force:true});
  await motion.getByRole('button',{name:'Pause motion',exact:true}).waitFor({state:'visible'});
  const refresh=motion.getByRole('button',{name:'Refresh global field',exact:true});await refresh.waitFor({state:'visible',timeout:30000});
  // Open-Meteo is an external source, not canonical OMEGA infrastructure.
  // A provider outage must remain explicit ERROR truth rather than trigger fake
  // fallback data or roll back unrelated source/runtime capabilities.
  await page.waitForFunction(()=>{const el=document.querySelector('.earth-r279-instrument[data-earth-mode="MOTION"]');return ['RETURNED','ERROR'].includes(el?.getAttribute('data-motion-state')||'')},{timeout:30000});
  const initialMotionState=await motion.getAttribute('data-motion-state');
  const beforeMotionObservedAt=await motion.getAttribute('data-motion-observed-at');
  const beforeMotionProvider=await motion.getAttribute('data-motion-provider');
  const beforeRefreshGeneration=Number(await motion.getAttribute('data-motion-refresh-generation')||0);
  if(initialMotionState==='RETURNED'){
   if(!beforeMotionObservedAt||!String(await motion.getAttribute('data-motion-provider')||'').includes('Open-Meteo'))throw new Error(`${label}: returned global motion is missing Open-Meteo provenance/timestamp`);
   if(!/\b[1-9]\d*\/\d+ RETURNED\b/.test(await motion.locator('.earth-kpi').first().innerText()))throw new Error(`${label}: initial global field has no fully returned samples`);
  }else{
   const initialError=((await page.locator('.earth-r279-motion-error').textContent())||'').trim();
   if(!initialError)throw new Error(`${label}: global motion entered ERROR without an explicit provider error surface`);
   if(beforeMotionObservedAt||await motion.getAttribute('data-motion-provider'))throw new Error(`${label}: unavailable global motion fabricated provider/timestamp evidence`);
  }
  await refresh.click();
  await page.waitForFunction(before=>{const el=document.querySelector('.earth-r279-instrument[data-earth-mode="MOTION"]');if(!el)return false;const state=el.getAttribute('data-motion-state')||'',generation=Number(el.getAttribute('data-motion-refresh-generation')||0),provider=el.getAttribute('data-motion-provider')||'';return state==='ERROR'||(state==='RETURNED'&&generation>before&&provider.includes('Open-Meteo'))},beforeRefreshGeneration,{timeout:30000});
  const refreshedState=await motion.getAttribute('data-motion-state');
  await motion.getByRole('button',{name:'Refresh global field',exact:true}).waitFor({state:'visible',timeout:30000});
  if(refreshedState==='RETURNED'){
   if(!/\b[1-9]\d*\/\d+ RETURNED\b/.test(await motion.locator('.earth-kpi').first().innerText()))throw new Error(`${label}: refreshed global field has no fully returned samples`);
   const refreshedMotionObservedAt=await motion.getAttribute('data-motion-observed-at');
   const refreshedGeneration=Number(await motion.getAttribute('data-motion-refresh-generation')||0);
   if(!refreshedMotionObservedAt)throw new Error(`${label}: refreshed global motion returned without observation timestamp`);
   if(refreshedGeneration<=beforeRefreshGeneration)throw new Error(`${label}: successful manual motion refresh did not advance refresh receipt`);
  }else{
   const refreshedError=((await page.locator('.earth-r279-motion-error').textContent())||'').trim();
   if(!refreshedError)throw new Error(`${label}: provider-gated motion refresh failed without explicit error truth`);
   const failedProvider=await motion.getAttribute('data-motion-provider'),failedObservedAt=await motion.getAttribute('data-motion-observed-at'),failedGeneration=Number(await motion.getAttribute('data-motion-refresh-generation')||0);
   if(initialMotionState==='RETURNED'){
    if(failedProvider!==beforeMotionProvider||failedObservedAt!==beforeMotionObservedAt)throw new Error(`${label}: failed refresh did not preserve last-known returned motion evidence`);
    if(failedGeneration!==beforeRefreshGeneration)throw new Error(`${label}: failed motion refresh incorrectly advanced successful-refresh receipt`);
   }else if(failedProvider||failedObservedAt){
    throw new Error(`${label}: provider-unavailable motion fabricated returned-provider evidence`);
   }
  }

  const groundTab=tabs.filter({hasText:'Ground'}).first();await groundTab.click();
  const groundReceipt=page.locator('.earth-ground-r9');
  const groundRefresh=page.getByRole('button',{name:'Refresh ground evidence',exact:true});await groundRefresh.waitFor({state:'visible',timeout:30000});
  // Ground mounts with an automatic source request. Close that request/commit
  // boundary before arming the manual-refresh response listener, otherwise the
  // listener can bind the auto-load response while the UI commits the newer
  // manual response and make an exact hash receipt look falsely stale.
  await page.waitForFunction(()=>{const el=document.querySelector('.earth-ground-r9');return Number(el?.getAttribute('data-ground-refresh-generation')||0)>0&&/^[0-9a-f]{64}$/i.test(el?.getAttribute('data-ground-evidence-hash')||'')&&el?.getAttribute('data-ground-target')==='32.222600,-110.974700'},{timeout:30000});
  await groundRefresh.waitFor({state:'visible',timeout:30000});
  const beforeGroundGeneration=Number(await groundReceipt.getAttribute('data-ground-refresh-generation')||0);
  const groundReturn=page.waitForResponse(r=>targetResponse(r,'/api/earth/ground/evidence',32.2226,-110.9747),{timeout:30000});
  await groundRefresh.click();const groundResponse=await groundReturn;
  if(!groundResponse.ok())throw new Error(`${label}: ground refresh HTTP ${groundResponse.status()}`);
  const ground=await groundResponse.json();verifyTarget(ground,32.2226,-110.9747,'Ground');
  // Source replies may race a newer same-target React commit. Retry at most once,
  // while still requiring exact response hash, generation increment and target.
  const waitExactGround=(hash,before)=>page.waitForFunction(({hash,before,target})=>{
   const el=document.querySelector('.earth-ground-r9');
   return el?.getAttribute('data-ground-evidence-hash')===hash&&Number(el.getAttribute('data-ground-refresh-generation')||0)>before&&el.getAttribute('data-ground-target')===target;
  },{hash,before,target:'32.222600,-110.974700'},{timeout:30000});
  try{await waitExactGround(ground.evidenceHash,beforeGroundGeneration)}
  catch(firstError){
   const observed=await groundReceipt.evaluate(el=>({hash:el.getAttribute('data-ground-evidence-hash'),generation:Number(el.getAttribute('data-ground-refresh-generation')||0),target:el.getAttribute('data-ground-target')}));
   if(observed.generation<=beforeGroundGeneration||observed.target!=='32.222600,-110.974700'||!/^[0-9a-f]{64}$/i.test(observed.hash||''))throw firstError;
   await groundRefresh.waitFor({state:'visible',timeout:20000});
   const pending=page.waitForResponse(r=>targetResponse(r,'/api/earth/ground/evidence',32.2226,-110.9747),{timeout:30000});
   await groundRefresh.click();
   const freshResponse=await pending;
   if(!freshResponse.ok())throw new Error(`${label}: repeat ground refresh HTTP ${freshResponse.status()}`);
   const latest=await freshResponse.json();verifyTarget(latest,32.2226,-110.9747,'Ground');
   await waitExactGround(latest.evidenceHash,observed.generation);
   ground.evidenceHash=latest.evidenceHash;
  }
  if(await groundReceipt.locator('footer code').textContent()!==ground.evidenceHash)throw new Error(`${label}: rendered ground hash differs from correlated refresh receipt`);
  await groundRefresh.waitFor({state:'visible',timeout:20000});
  await contained(page,`${label} refreshed ground`);

  const sarTab=tabs.filter({hasText:'SAR Truth'}).first();await sarTab.click();
  await page.waitForSelector('.sar-r285-live',{state:'visible',timeout:30000});
  await waitSarAnalytical(page);
  const sar=page.locator('.sar-r285-live');
  await searchTarget(page,{input:page.getByLabel('Search SAR location'),find:sar.getByRole('button',{name:'Find location',exact:true}),results:page.locator('.r3564-sar-results button'),query:'Tucson Arizona'});
  await bindTarget(page,()=>sar.getByRole('button',{name:'Use my location',exact:true}).click(),32.2226,-110.9747);
  await waitSarAnalytical(page);
  const sarInstrument=sar.locator('.sar-r280');const cleanToggle=sarInstrument.getByRole('button',{name:'VIEW DETAILS',exact:true});await cleanToggle.waitFor({state:'visible',timeout:10000});if(await sarInstrument.locator('.r280-screen').getAttribute('data-clean-view')!=='true')throw new Error(`${label}: SAR result viewport must default unobstructed`);if(await sarInstrument.locator('.r3565-lemma-badge').isVisible())throw new Error(`${label}: SAR clean view still overlays chain-lemma badge`);await cleanToggle.click();if(await sarInstrument.locator('.r280-screen').getAttribute('data-clean-view')!=='false')throw new Error(`${label}: SAR detail overlay restore failed`);await sarInstrument.getByRole('button',{name:'CLEAN VIEW',exact:true}).click();
  if(await sar.locator('.r280-left').isVisible()||await sar.locator('.r280-right').isVisible())throw new Error(`${label}: SAR must default field-first with inspectors yielded`);const restored=sar.getByRole('button',{name:'RESTORE INSPECTORS',exact:true});await restored.waitFor({state:'visible',timeout:10000});await restored.click();if(!(await sar.locator('.r280-left').isVisible())||!(await sar.locator('.r280-right').isVisible()))throw new Error(`${label}: SAR inspectors did not restore on request`);await sar.getByRole('button',{name:'FOCUS FIELD',exact:true}).click();if(await sar.locator('.r280-left').isVisible()||await sar.locator('.r280-right').isVisible())throw new Error(`${label}: SAR focus field did not yield inspectors`);
  const cards=page.locator('.r284-lens-card');
  if(await cards.count()!==12)throw new Error(`${label}: expected exactly 12 analytical lenses`);
  // Census the real DOM identities, then verify each visible title after
  // scrolling; offscreen paint/layout may be deferred on mobile.
  const identities=await cards.evaluateAll(nodes=>nodes.map(el=>({id:el.getAttribute('data-r794-lens-id'),title:el.querySelector('header b')?.textContent?.trim()})));
  if(JSON.stringify(identities)!==JSON.stringify(LENS_IDS.map(id=>({id,title:id.replaceAll('_',' ')}))))throw new Error(`${label}: incorrect ordered lens census ${JSON.stringify(identities)}`);
  const names=new Set();
  for(let i=0;i<12;i++){
   const card=cards.nth(i),expectedTitle=LENS_IDS[i].replaceAll('_',' ');
   const heading=card.locator('header b');await heading.scrollIntoViewIfNeeded({timeout:10000});
   await heading.waitFor({state:'visible',timeout:10000});
   // Wait for a real rendered title in the viewport, not just a DOM node or
   // nonzero bounding box. Deferred layout previously returned empty innerText.
   await page.waitForFunction(({index,expected})=>{
    const title=document.querySelectorAll('.r284-lens-card')[index]?.querySelector('header b');
    if(!title)return false;
    const rect=title.getBoundingClientRect(),style=getComputedStyle(title);
    return title.innerText.trim()===expected&&rect.width>0&&rect.height>0&&rect.bottom>0&&rect.top<innerHeight&&rect.right>0&&rect.left<innerWidth&&style.visibility==='visible'&&style.display!=='none';
   },{index:i,expected:expectedTitle},{timeout:10000});
   const name=(await heading.innerText()).trim();
   if(name!==expectedTitle)throw new Error(`${label}: visible lens title mismatch ${i}: ${JSON.stringify(name)} expected ${expectedTitle}`);
   names.add(name);await card.click();
   await page.waitForFunction(index=>document.querySelectorAll('.r284-lens-card')[index]?.getAttribute('data-active')==='true',i,{timeout:10000});
   await waitSarAnalytical(page,10000);
   const field=await sarAnalyticalState(sarInstrument);if(field.kind==='PENDING'||field.count<4096||field.unique<8)throw new Error(`${label}: ${LENS_IDS[i]} lacks a material derived/native analytical field ${JSON.stringify(field)}`);
   const blockers=await sarInstrument.locator('.r280-screen').locator('.r3565-lemma-badge,.r284-view-readout,.r285-field-empty,.r280-geometry-overlay,.r284-geometry-hud,.r280-range-labels,.r284-scale').evaluateAll(els=>els.filter(el=>getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility!=='hidden').length);if(blockers!==0)throw new Error(`${label}: ${LENS_IDS[i]} clean SAR view still has ${blockers} obstructing overlay(s)`);
   const statusNode=sarInstrument.locator('.r374-below-canvas-status'),geometry=await stableSarStatusGeometry(sarInstrument,LENS_IDS[i]);
   if(geometry.statusTop<geometry.screenBottom-1)throw new Error(`${label}: ${LENS_IDS[i]} status is not outside the SAR viewport · ${JSON.stringify(geometry)}`);
   if(await statusNode.getAttribute('data-view-status')!==LENS_IDS[i]||field.view!==LENS_IDS[i])throw new Error(`${label}: lens ${i+1} selection did not bind ${LENS_IDS[i]}`);const guide=await sarInstrument.locator('.r381-view-guide').innerText();if(!guide||guide.length<24)throw new Error(`${label}: ${LENS_IDS[i]} lacks an external semantic guide`);
   const thumb=card.locator('.r3565-mini-lemma canvas[data-painted="true"],.r284-mini-grid canvas[data-painted="true"]');const preview=await thumb.evaluate(el=>{const r=el.getBoundingClientRect(),data=el.getContext('2d').getImageData(0,0,el.width,el.height).data;let valid=0;for(let i=3;i<data.length;i+=4)if(data[i]===255)valid++;return{width:el.width,height:el.height,visible:r.width>0&&r.height>0,valid,declared:Number(el.dataset.r791RenderedValid),samples:Number(el.dataset.r791Samples)}});
   if(!preview.visible||preview.width*preview.height!==preview.samples||preview.valid!==preview.declared||preview.valid<104)throw new Error(`${label}: lens ${i+1} full-data bitmap coverage mismatch ${JSON.stringify(preview)}`);
   // R791.1: actual selected-view readout and legend must describe the
   // same admitted source pixels. This is a rendered proof, not a CSS token check.
   const selectedProof=await sarInstrument.evaluate(el=>{
    const guide=el.querySelector('.r381-view-guide'),status=el.querySelector('.r374-below-canvas-status'),selected=el.querySelector('.r284-lens-card[data-active="true"]');
    const main=el.querySelector('.r791-main-pixels canvas[data-painted="true"]'),thumb=selected?.querySelector('canvas[data-painted="true"]');
    const colors=guide?.querySelector('i')?getComputedStyle(guide.querySelector('i')).backgroundImage:'';
    const optical=Boolean(main?.closest('.r3565-lemma-canvas[data-truth-class="DERIVED_TRIANGULATED"]'));
    let samePixels=false,valid=0;
    if(optical&&main&&thumb&&main.width===thumb.width&&main.height===thumb.height){
     const a=main.getContext('2d').getImageData(0,0,main.width,main.height).data,b=thumb.getContext('2d').getImageData(0,0,thumb.width,thumb.height).data;
     samePixels=a.length===b.length&&a.every((v,i)=>v===b[i]);
     for(let i=3;i<a.length;i+=4)if(a[i]===255)valid++;
    }
    const g=guide?.getBoundingClientRect(),bar=guide?.querySelector('i')?.getBoundingClientRect();
    return {optical,view:guide?.getAttribute('data-view-guide'),evidence:guide?.getAttribute('data-r791-guide-evidence'),meaning:guide?.querySelector('b')?.textContent||'',colors,status:status?.textContent||'',sensor:el.getAttribute('data-r790-source-layer'),current:el.getAttribute('data-r790-current-date'),previous:el.getAttribute('data-r790-previous-date'),actual:Number(selected?.getAttribute('data-r791-actual')),expected:Number(selected?.getAttribute('data-r791-expected')),valid,samePixels,positions:(main?.width||0)*(main?.height||0),visible:Boolean(g&&bar&&g.width>0&&g.height>0&&bar.width>0&&bar.height>0)};
   });
   if(selectedProof.view!==LENS_IDS[i]||!selectedProof.visible)throw new Error(`${label}: R791.1 selected guide identity/visibility mismatch ${JSON.stringify(selectedProof)}`);
   if(selectedProof.optical){
    const lens=LENS_IDS[i],expectedClass=lens==='SOURCE'?'OBSERVED OPTICAL CONTEXT':'DERIVED_TRIANGULATED';
    const expectedStops=Array.from({length:13},(_,k)=>lensRgbR791(lens,k/12,true));
    const actualStops=[...selectedProof.colors.matchAll(/rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)/g)].map(m=>m.slice(1).map(Number));
    const dates=lens==='SOURCE'?selectedProof.current:selectedProof.current+' / '+selectedProof.previous;
    if(selectedProof.evidence!==expectedClass||selectedProof.meaning!==LENS_FIELDS_R791[lens][0]||JSON.stringify(actualStops)!==JSON.stringify(expectedStops)||!selectedProof.samePixels||selectedProof.valid!==selectedProof.actual||selectedProof.positions!==selectedProof.expected||!selectedProof.sensor||!selectedProof.current||!selectedProof.previous||![expectedClass,selectedProof.actual+'/'+selectedProof.expected+' valid samples',selectedProof.sensor,dates].every(x=>selectedProof.status.includes(x)))throw new Error(`${label}: R791.1 optical pixels/legend/coverage/provenance mismatch ${JSON.stringify(selectedProof)}`);
   }else if(selectedProof.evidence!=='BOUND FIELD')throw new Error(`${label}: R791.1 native field must not claim optical guide evidence`);
   if(LENS_IDS[i]==='TIME_STACK'){
    const panel=sarInstrument.locator('.r792-temporal');
    if(selectedProof.optical){
     await panel.locator('[data-r792-frame="CHANGE"] canvas[data-painted="true"]').waitFor({state:'visible',timeout:10000});
     const capture=()=>sarInstrument.evaluate(el=>{
      const panel=el.querySelector('.r792-temporal'),main=el.querySelector('.r791-main-pixels canvas[data-painted="true"]');
      const frames=[...panel.querySelectorAll('figure[data-r792-frame]')].map(f=>{const c=f.querySelector('canvas[data-painted="true"]'),r=f.getBoundingClientRect(),p=c?.getContext('2d').getImageData(0,0,c.width,c.height).data||[];let valid=0;for(let i=3;i<p.length;i+=4)if(p[i]===255)valid++;return{key:f.getAttribute('data-r792-frame'),caption:f.textContent,valid,declared:Number(c?.dataset.r791RenderedValid),positions:(c?.width||0)*(c?.height||0),visible:r.width>0&&r.height>0}});
      const change=panel.querySelector('[data-r792-frame="CHANGE"] canvas'),a=main?.getContext('2d').getImageData(0,0,main.width,main.height).data,b=change?.getContext('2d').getImageData(0,0,change.width,change.height).data;
      return{state:panel.getAttribute('data-r792-state'),source:panel.getAttribute('data-r792-source'),hash:panel.getAttribute('data-r792-evidence-hash'),observations:panel.getAttribute('data-r792-observations'),mode:panel.querySelector('.r792-frames')?.getAttribute('data-r792-mode'),frames,changeMatches:Boolean(a&&b&&a.length===b.length&&a.every((v,i)=>v===b[i]))};
     });
     const initial=await capture();
     if(initial.state!=='READY'||initial.observations!=='2'||initial.source!==selectedProof.sensor||!initial.hash||initial.mode!=='PAIR'||initial.frames.length!==3||!initial.changeMatches||!initial.frames.every(f=>f.visible&&f.valid===f.declared&&f.valid>0&&f.positions===selectedProof.expected)||!initial.frames.find(f=>f.key==='EARLIER')?.caption.includes(selectedProof.previous)||!initial.frames.find(f=>f.key==='LATER')?.caption.includes(selectedProof.current))throw new Error(`${label}: R792 returned temporal comparison mismatch ${JSON.stringify(initial)}`);
     for(const key of ['EARLIER','LATER','CHANGE']){
      const button=panel.getByRole('button',{name:key,exact:true});await button.click();
      const actual=await capture();
      if(await button.getAttribute('aria-pressed')!=='true'||actual.mode!==key||actual.frames.length!==1||actual.frames[0].key!==key||actual.frames[0].valid!==initial.frames.find(f=>f.key===key).valid||(key==='CHANGE'&&!actual.changeMatches))throw new Error(`${label}: R792 ${key} selection mismatch ${JSON.stringify(actual)}`);
      await contained(page,`${label} R792 ${key}`);
     }
     await panel.getByRole('button',{name:'COMPARE ALL',exact:true}).click();
     const restored=await capture();
     if(restored.mode!=='PAIR'||restored.frames.length!==3||!restored.changeMatches||restored.hash!==initial.hash)throw new Error(`${label}: R792 restore failed`);
    }else if(await panel.getAttribute('data-r792-state')!=='NATIVE_SINGLE_FIELD')throw new Error(`${label}: R792 native field cannot invent observed temporal frames`);
   }
   // R794: visible explanation must match the selected admitted field.
   const explanation=sarInstrument.locator('.r794-explanation');
   await explanation.waitFor({state:'visible',timeout:10000});
   const explanatoryText=await explanation.innerText();
   if(!explanatoryText.includes('How to read it')||!explanatoryText.includes('Interpretation limit:')||!explanatoryText.includes('Valid coverage'))throw new Error(`${label}: R794 explanation incomplete`);
   if(selectedProof.optical){
    const expected=LENS_IDS[i]==='SOURCE'?'Observed optical context':'Derived optical index';
    if(await explanation.getAttribute('data-r794-evidence')!==expected||!explanatoryText.includes(LENS_FIELDS_R791[LENS_IDS[i]][0])||!explanatoryText.includes(selectedProof.actual+'/'+selectedProof.expected+' valid samples'))throw new Error(`${label}: R794 explanation does not follow selected optical field`);
   }
   const detail=explanation.locator('details.r794-detail');
   if(i===0){
    if(await detail.getAttribute('open')!==null)throw new Error(`${label}: R794 calculation disclosure must start closed`);
    await detail.locator('summary').click();
    if(await detail.getAttribute('open')===null||!(await detail.innerText()).includes('Calculation'))throw new Error(`${label}: R794 calculation disclosure failed`);
    await detail.locator('summary').click();
    if(await detail.getAttribute('open')!==null)throw new Error(`${label}: R794 calculation disclosure failed to close`);
    if(selectedProof.optical){
     const sample=sarInstrument.locator('.r794-sample-disclosure');
     if(await sample.getAttribute('open')!==null)throw new Error(`${label}: R794 sample inspector must start closed`);
     await sample.locator('summary').click();
     const inspector=sample.locator('.r793-inspector');
     await inspector.waitFor({state:'visible',timeout:10000});
     const row=inspector.getByRole('spinbutton',{name:'Optical sample row'}),column=inspector.getByRole('spinbutton',{name:'Optical sample column'});
     await row.fill('0');await column.fill('0');
     if(await inspector.getAttribute('data-r793-index')!=='0'||await inspector.locator('[data-r793-field]').count()!==12)throw new Error(`${label}: R793 sample address/field census mismatch`);
     await inspector.getByRole('button',{name:'Center sample',exact:true}).click();
     const n=Math.sqrt(selectedProof.expected),center=Math.floor(n/2);
     if(await inspector.getAttribute('data-r793-index')!==String(center*n+center))throw new Error(`${label}: R793 center recovery failed`);
     await sample.locator('summary').click();
     if(await sample.getAttribute('open')!==null)throw new Error(`${label}: R794 sample disclosure failed to close`);
    }
   }
   await contained(page,`${label} SAR lens ${i+1}`);
  }
  if(names.size!==12)throw new Error(`${label}: duplicate lens identities ${JSON.stringify([...names])}`);
  for(const mode of ['SLC','GRD']){
   const control=sar.locator('.r285-mode button').filter({hasText:mode}).first();await control.click();
   if(await control.getAttribute('aria-pressed')!=='true')throw new Error(`${label}: ${mode} did not activate`);
  }

  const overflow=await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth);
  if(overflow>12)throw new Error(`${label}: R372 introduced ${overflow}px horizontal overflow`);
  if(errors.length)throw new Error(`${label}: R372 browser errors ${errors.join(' | ')}`);
  await context.close();
 }
 verifyReceipt(await fetch(base+'/omega-build-receipt.json',{headers:{'cache-control':'no-cache'}}).then(r=>{if(!r.ok)throw new Error(`final receipt HTTP ${r.status}`);return r.json()}));
 console.log(`R372 LIVE EARTH TOTAL INTERACTION PASS · exact source + promoted SHA ${expectedSha} before/after · place/address/device target + returned evidence hash · all 9 Earth views · loaded NOAA pixels · motion pause/resume + returned refresh · ground target/hash refresh · SAR targeting + 12 unique derived/native transition-safe lenses actuated + atomic two-frame status/viewport geometry · GRD/SLC · desktop/mobile containment per view/lens · no page errors`);
}finally{await browser.close()}
