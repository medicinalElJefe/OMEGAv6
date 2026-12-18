import {chromium} from 'playwright';
import {verifyWeatherAfterSettled} from './helpers/r1090-weather-proof.mjs';
const base=(process.env.OMEGA_E2E_URL||process.env.OMEGA_PUBLIC_URL||'http://127.0.0.1:4173').replace(/\/$/,'');
const expectedSha=String(process.env.OMEGA_EXPECTED_SHA||'').trim();
if(expectedSha){
 if(!/^[0-9a-f]{40}$/i.test(expectedSha))throw Error('R560 exact SHA required');
 const r=await fetch(base+'/omega-build-receipt.json?r560='+Date.now(),{headers:{'cache-control':'no-cache'}});
 if(!r.ok)throw Error('R560 receipt HTTP '+r.status);
 const receipt=await r.json();
 if(receipt?.source?.sha!==expectedSha||receipt?.promotion?.promotedMergeSha!==expectedSha)throw Error('R560 exact SHA mismatch');
}
// External weather-provider outages are truthful ERROR states, not application deployment failures.
// Inspect the same target's 502 evidence; never accept arbitrary HTTP errors or fake forecast values.
async function assertWeatherProviderUnavailable(page,widget,label){
 // Take an atomic DOM snapshot. A provider may recover between the earlier ERROR
 // state check and a later locator lookup; do not misclassify READY as an outage.
 const observed=await widget.evaluate(el=>({
  state:el.getAttribute('data-weather-state'),
  error:el.querySelector('.earth-r375-error')?.textContent||'',
  target:el.querySelector('.earth-r375-head small')?.textContent||''
 }));
 if(observed.state==='READY'&&!observed.error){
  // Re-probe with a fresh, witnessed forecast response instead of treating
  // disappearing error text as success.
  const target=observed.target.match(/(-?\d+\.\d+)°,\s*(-?\d+\.\d+)°/);
  if(!target)throw Error(label+': recovered READY has no valid target coordinates');
  const responsePromise=page.waitForResponse(r=>r.url().includes('/api/earth/weather?')&&r.request().method()==='GET',{timeout:45000});
  await widget.getByRole('button',{name:'Refresh weather'}).click();
  const response=await responsePromise;
  if(![200,502].includes(response.status()))throw Error(label+': recovered refresh unexpected HTTP '+response.status());
  const payload=await response.json();
  const state=response.status()===200?'READY':'ERROR';
  await page.waitForFunction(({studio,state})=>{
    const el=studio?document.querySelector('[data-r563-forecast-panel] [data-weather-state]'):document.querySelector('[data-omega7-native="earth.weather"] [data-earth-view="WEATHER"]');
    return el?.getAttribute('data-weather-state')===state;
  },{studio:label.includes('studio'),state},{timeout:45000});
  const snapshot=await widget.evaluate(el=>({
   state:el.getAttribute('data-weather-state'),
   error:el.querySelector('.earth-r375-error')?.textContent||'',
   current:el.querySelector('.earth-r375-head h3')?.textContent||'',
   forecastCards:el.querySelectorAll('.earth-r375-hourly-card,.earth-r375-day-card').length
  }));
  if(response.status()===200){
   if(snapshot.state!=='READY'||snapshot.error||!payload?.current||!payload?.target||typeof payload.current.temperatureC!=='number'||!Number.isFinite(payload.current.temperatureC)||!Number.isFinite(Number(payload.target.lat))||!Number.isFinite(Number(payload.target.lon))||Math.abs(Number(payload.target.lat)-Number(target[1]))>0.00015||Math.abs(Number(payload.target.lon)-Number(target[2]))>0.00015||/—/.test(snapshot.current))throw Error(label+': recovered provider HTTP 200 lacks coherent weather view');
   console.log('R560 '+label+' provider recovered after ERROR transition, refresh HTTP 200 and coherent READY view PASS');
   return;
  }
  if(payload?.state!=='PROVIDER_UNAVAILABLE'||payload?.current!==null||!Array.isArray(payload?.hourly)||payload.hourly.length||!Array.isArray(payload?.daily)||payload.daily.length||payload?.canonicalMutation!==false||typeof payload?.evidenceHash!=='string'||!payload.evidenceHash||snapshot.state!=='ERROR'||!/OMEGA request failed \(502\)/.test(snapshot.error)||snapshot.forecastCards||!/—/.test(snapshot.current))throw Error(label+': refresh 502 did not produce complete truthful provider-unavailable evidence');
  console.log('R560 '+label+' provider transiently recovered then reverted to witnessed 502; honest ERROR view PASS');
  return;
 }
 if(observed.state!=='ERROR'||!/OMEGA request failed \(502\)/.test(observed.error))throw Error(label+': incoherent weather state '+JSON.stringify(observed));
 const error=observed.error;
 if(!/OMEGA request failed \(502\)/.test(error))throw Error(label+': unexpected weather error '+error);
 const target=await widget.locator('.earth-r375-head small').innerText();
 const match=target.match(/(-?\d+\.\d+)°,\s*(-?\d+\.\d+)°/);
 if(!match)throw Error(label+': weather target coordinates unavailable');
 const response=await page.request.get(base+'/api/earth/weather?lat='+match[1]+'&lon='+match[2],{timeout:45000});
 if(response.status()===200){
  // A successful probe does not guarantee the next provider request succeeds.
  // Capture the refresh request itself and classify its exact response.
  const refreshResponsePromise=page.waitForResponse(r=>r.url().includes('/api/earth/weather?')&&r.request().method()==='GET',{timeout:45000});
  await widget.getByRole('button',{name:'Refresh weather'}).click();
  const refreshResponse=await refreshResponsePromise;
  const expectedState=refreshResponse.status()===200?'READY':'ERROR';
  await page.waitForFunction(({studio,expectedState})=>{const el=studio?document.querySelector('[data-r563-forecast-panel] [data-weather-state]'):document.querySelector('[data-omega7-native="earth.weather"] [data-earth-view="WEATHER"]');return el?.getAttribute('data-weather-state')===expectedState}, {studio:label.includes('studio'),expectedState},{timeout:45000});
  const state=await widget.getAttribute('data-weather-state');
  if(refreshResponse.status()===200){
   if(state!=='READY')throw Error(label+': refresh HTTP 200 but widget state '+state);
   console.log('R560 '+label+' provider recovered and refresh READY (HTTP 200)');
   return;
  }
  if(refreshResponse.status()!==502)throw Error(label+': refresh unexpected HTTP '+refreshResponse.status()+'; state '+state);
  const refreshPayload=await refreshResponse.json();
  if(refreshPayload?.state!=='PROVIDER_UNAVAILABLE'||refreshPayload?.current!==null||!Array.isArray(refreshPayload?.hourly)||refreshPayload.hourly.length||!Array.isArray(refreshPayload?.daily)||refreshPayload.daily.length||refreshPayload?.canonicalMutation!==false||typeof refreshPayload?.evidenceHash!=='string'||!refreshPayload.evidenceHash)throw Error(label+': refresh 502 invalid outage envelope '+JSON.stringify(refreshPayload).slice(0,1000));
  if(state!=='ERROR')throw Error(label+': refresh 502 did not render ERROR; state '+state);
  if(!/OMEGA request failed \(502\)/.test(await widget.locator('.earth-r375-error').innerText()))throw Error(label+': refresh 502 error not visible');
  if(await widget.locator('.earth-r375-hourly-card,.earth-r375-day-card').count())throw Error(label+': fabricated cards after refresh 502');
  if(!/—/.test(await widget.locator('.earth-r375-head h3').innerText()))throw Error(label+': stale current temperature survived refresh 502');
  console.log('R560 '+label+' refresh provider reverted to 502; truthful unavailable UI PASS');
  return;
 }
 if(response.status()!==502)throw Error(label+': weather API unexpected HTTP '+response.status());
 const payload=await response.json();
 if(payload?.state!=='PROVIDER_UNAVAILABLE'||payload?.current!==null||!Array.isArray(payload?.hourly)||payload.hourly.length||!Array.isArray(payload?.daily)||payload.daily.length||payload?.canonicalMutation!==false||typeof payload?.evidenceHash!=='string'||!payload.evidenceHash)throw Error(label+': unproven provider-outage envelope '+JSON.stringify(payload).slice(0,1000));
 if(await widget.locator('.earth-r375-hourly-card,.earth-r375-day-card').count())throw Error(label+': fabricated forecast cards during provider outage');
 console.log('R560 '+label+' truthful provider outage PASS (502, hashed unavailable envelope, no fabricated forecast)');
}
const browser=await chromium.launch({headless:true});
try{
 for(const [name,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){
  const context=await browser.newContext({viewport,extraHTTPHeaders:{'cache-control':'no-cache'}});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  try{
   await page.goto(base+'/?omega7=1&r560='+Date.now(),{waitUntil:'domcontentloaded',timeout:45000});
   await page.locator('.o7-app[data-omega7="true"]').waitFor({state:'visible',timeout:30000});
   await page.locator('.o7-nav-r519').getByRole('button',{name:'Explore'}).click();
   await page.locator('.o7-r519-portal[data-r519-visual-navigation="EXPLORE"] button[data-r519-direct="Earth Now"]').click();
   await page.waitForFunction(()=>document.querySelector('.o7-main')?.getAttribute('data-native-route')==='Earth Now',null,{timeout:20000});
   const studioButton=page.locator('[data-r563-weather-open="true"]');
   await studioButton.click();
   const studio=page.locator('[data-r563-weather-studio="true"]');
   await studio.waitFor({state:'visible',timeout:30000});
   // R590: returned geocoding must change both forecast and radar target, not just search text.
   const location=studio.locator('[data-r589-weather-location="true"]');
   await location.waitFor({state:'visible'});
   // R800: execute the Tucson target on both desktop and mobile; verify forecast and map receive it.
   await location.locator('[data-r798-tucson-weather]').click();
   await page.waitForFunction(()=>{
    const target=document.querySelector('[data-r589-weather-target]')?.textContent||'';
    const forecast=document.querySelector('[data-r563-forecast-panel] .earth-r375-head small')?.textContent||'';
    return target.includes('32.22260')&&target.includes('-110.97470')&&forecast.includes('32.2226')&&forecast.includes('-110.9747');
   },null,{timeout:30000});
   await location.getByRole('button',{name:'Return to Earth target'}).click();
   await location.getByRole('textbox',{name:'Search Weather Studio location'}).fill('Tucson, Arizona');
   const responsePromise=page.waitForResponse(r=>r.url().includes('/api/earth/geocode?q=')&&r.request().method()==='GET',{timeout:45000});
   await location.getByRole('button',{name:'Find location'}).click();
   const geo=await responsePromise;
   if(!geo.ok())throw Error(name+': weather geocode HTTP '+geo.status());
   const payload=await geo.json();
   const expected=(payload?.results||[])[0];
   if(!expected||!Number.isFinite(Number(expected.lat))||!Number.isFinite(Number(expected.lon)))throw Error(name+': no valid returned location');
   await location.getByRole('listbox',{name:'Weather location results'}).getByRole('button').first().click();
   await page.waitForFunction(({lat,lon})=>{
    const target=document.querySelector('[data-r589-weather-target]')?.textContent||'';
    const forecast=document.querySelector('[data-r563-forecast-panel] .earth-r375-head small')?.textContent||'';
    return target.includes(lat.toFixed(5))&&target.includes(lon.toFixed(5))&&forecast.includes(lat.toFixed(4))&&forecast.includes(lon.toFixed(4));
   },{lat:Number(expected.lat),lon:Number(expected.lon)},{timeout:30000});
   // R591: inspect real map tile URL coordinates after geocoded target change.
   await page.waitForFunction(({lat,lon})=>{
    const radar=document.querySelector('[data-r580-radar-map]');
    const base=radar?.querySelector('.omega-r580-tile img:not(.omega-r580-radar)');
    if(!base)return false;
    const match=base.getAttribute('src')?.match(/\/(\d+)\/(\d+)\/(\d+)\.png$/);
    if(!match)return false;
    const z=Number(match[1]),x=Number(match[2]),y=Number(match[3]),n=2**z;
    const latitude=Math.max(-85,Math.min(85,lat));
    const tx=(lon+180)/360*n,ty=(1-Math.asinh(Math.tan(latitude*Math.PI/180))/Math.PI)/2*n;
    return Math.abs(x-tx)<=3&&Math.abs(y-ty)<=3;
   },{lat:Number(expected.lat),lon:Number(expected.lon)},{timeout:30000});
   // R804: changing search text must invalidate an older, deliberately delayed geocode response.
   const pendingQuery='OMEGA stale geocode sentinel';
   let releaseStale;
   const staleRelease=new Promise(resolve=>{releaseStale=resolve});
   await page.route('**/api/earth/geocode?q=*',async route=>{
    if(new URL(route.request().url()).searchParams.get('q')!==pendingQuery){await route.continue();return}
    await staleRelease;
    try{await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({results:[{lat:1,lon:1,name:'Stale location'}]})})}catch{}
   });
   await location.getByRole('textbox',{name:'Search Weather Studio location'}).fill(pendingQuery);
   const staleRequest=page.waitForRequest(r=>r.url().includes('/api/earth/geocode?')&&new URL(r.url()).searchParams.get('q')===pendingQuery,{timeout:15000});
   await location.getByRole('button',{name:'Find location'}).click();
   await staleRequest;
   await location.getByRole('textbox',{name:'Search Weather Studio location'}).fill('Tucson');
   releaseStale();
   await page.waitForTimeout(250);
   if(await location.getByRole('listbox',{name:'Weather location results'}).count())throw Error(name+': stale geocode results were applied after input edit');
   await page.unroute('**/api/earth/geocode?q=*');
   await location.getByRole('button',{name:'Return to Earth target'}).click();
   const satPanel=studio.locator('[data-r563-satellite-panel="true"]');
   const forecastPanel=studio.locator('[data-r563-forecast-panel="true"]');
   await satPanel.waitFor({state:'visible'});
   await forecastPanel.waitFor({state:'visible'});
   await page.waitForFunction(()=>{const s=document.querySelector('[data-r563-weather-studio]');return !!s&&s.querySelectorAll('select option').length>0},null,{timeout:30000});
   await page.waitForFunction(()=>['READY','ERROR'].includes(document.querySelector('[data-r563-forecast-panel] [data-weather-state]')?.getAttribute('data-weather-state')),null,{timeout:30000});
   if(await forecastPanel.locator('[data-weather-state]').getAttribute('data-weather-state')!=='READY')await assertWeatherProviderUnavailable(page,forecastPanel.locator('[data-weather-state]'),name+' studio');
   await verifyWeatherAfterSettled(page,forecastPanel,name+' studio');
   const observed=satPanel.locator('figure img');
   await observed.waitFor({state:'visible',timeout:30000});
   await page.waitForFunction(()=>{const img=document.querySelector('[data-r563-satellite-panel] figure img');return !!img&&img.complete},null,{timeout:30000});
   if(!(await observed.evaluate(img=>img.naturalWidth>0)))throw Error(name+': NOAA satellite image did not load');
   await page.locator('[data-r563-earth-open="true"]').click();
   await studio.waitFor({state:'hidden',timeout:15000});
   const workspace=page.locator('[data-omega7-native="earth.weather"]');
   await workspace.waitFor({state:'visible',timeout:30000});
   await workspace.locator('[data-r560-weather-open="true"]').click();
   const weather=workspace.locator('[data-earth-view="WEATHER"]');
   await weather.waitFor({state:'visible',timeout:30000});
   await page.waitForFunction(()=>{const el=document.querySelector('[data-earth-view="WEATHER"]');return el&&['READY','ERROR'].includes(el.getAttribute('data-weather-state'))},null,{timeout:30000});
   if(await weather.getAttribute('data-weather-state')!=='READY')await assertWeatherProviderUnavailable(page,weather,name+' Earth weather');
   await verifyWeatherAfterSettled(page,workspace,name+' Earth weather');
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('.o7-nav-r519').getByRole('button',{name:'Explore'}).click();
   await page.locator('.o7-r519-portal[data-r519-visual-navigation="EXPLORE"] button[data-r519-direct="Earth Now"]').click();
   await page.waitForFunction(()=>document.querySelector('.o7-main')?.getAttribute('data-native-route')==='Earth Now',null,{timeout:20000});
   await page.locator('[data-earth-view="WEATHER"]').waitFor({state:'visible',timeout:30000});
   await page.locator('[data-r560-satellite-open="true"]').click();
   await page.locator('[data-earth-view="WEATHER"]').waitFor({state:'hidden',timeout:30000});
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   if(overflow>8)throw Error(name+': horizontal overflow '+overflow);
   if(errors.length)throw Error(name+': page errors '+errors.join(' | ').slice(0,700));
   console.log('R560 '+name+' weather source, persistence, satellite switch, layout PASS');
  }finally{await context.close()}
 }
}finally{await browser.close()}
