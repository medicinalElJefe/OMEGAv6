import {chromium} from 'playwright';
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
// Classify the exact browser weather response rather than a transient rendered state.
// A separate API probe may recover while the original widget still displays a 502,
// or the widget may remount after target changes. Neither is a valid production failure.
function verifyUnavailableWeatherEnvelope(payload,label){
 if(payload?.schema!=='OMEGA_EARTH_WEATHER_R375'||payload?.ok!==false||payload?.state!=='PROVIDER_UNAVAILABLE'||payload?.current!==null||!Array.isArray(payload?.hourly)||payload.hourly.length!==0||!Array.isArray(payload?.daily)||payload.daily.length!==0||payload?.canonicalMutation!==false||typeof payload?.evidenceHash!=='string'||!/^[0-9a-f]{64}$/i.test(payload.evidenceHash))throw Error(label+': invalid 502 weather truth envelope '+JSON.stringify(payload).slice(0,1000));
 const attempts=payload?.sources?.openMeteo;
 if(attempts?.ok!==false||Number(attempts.attemptCount)!==2||attempts.retried!==true||!Array.isArray(attempts.attempts)||attempts.attempts.length!==2)throw Error(label+': missing bounded weather-provider attempt scars');
}
async function assertRenderedWeatherTruth(widget,label,response){
 const status=response.status(),state=status===200?'READY':status===502?'ERROR':null;
 if(!state)throw Error(label+': weather API unexpected HTTP '+status);
 const payload=await response.json();
 if(state==='ERROR')verifyUnavailableWeatherEnvelope(payload,label);
 else if(payload?.schema!=='OMEGA_EARTH_WEATHER_R375'||payload?.ok!==true||payload?.canonicalMutation!==false||!payload?.current||!Array.isArray(payload?.hourly)||payload.hourly.length<24||!Array.isArray(payload?.daily)||payload.daily.length<7)throw Error(label+': incomplete HTTP 200 weather evidence');
 await widget.locator('[data-weather-state]').waitFor({state:'attached',timeout:30000});
 await widget.locator('[data-weather-state="'+state+'"]').waitFor({state:'attached',timeout:30000});
 if(state==='ERROR'){
  const error=await widget.locator('.earth-r375-error').textContent({timeout:10000});
  if(!error||!/OMEGA request failed \\(502\\)/.test(error))throw Error(label+': 502 missing explicit unavailable UI '+String(error));
  if(await widget.locator('.earth-r375-hourly-card,.earth-r375-day-card').count())throw Error(label+': 502 fabricated forecast cards');
  if(!/—/.test(await widget.locator('.earth-r375-head h3').innerText()))throw Error(label+': 502 retained stale temperature');
 }else{
  if(await widget.locator('.earth-r375-hourly-card').count()<24)throw Error(label+': HTTP 200 missing returned hourly cards');
 }
 return state;
}
async function verifyWeatherAfterSettled(page,widget,label){
 // Observe the request triggered by an explicit refresh. The pre-existing
 // widget's READY/ERROR state is not proof of the response that painted it.
 await widget.locator('[data-weather-state]').waitFor({state:'attached'});
 const weather=widget.locator('[data-weather-state]');
 await page.waitForFunction(el=>el&&['READY','ERROR'].includes(el.getAttribute('data-weather-state')),await weather.elementHandle(),{timeout:30000});
 const target=await widget.locator('.earth-r375-head small').innerText();
 const match=target.match(/(-?\\d+\\.\\d+)°,\\s*(-?\\d+\\.\\d+)°/);
 if(!match)throw Error(label+': weather target coordinates unavailable');
 const lat=Number(match[1]),lon=Number(match[2]);
 const responsePromise=page.waitForResponse(r=>{
  if(r.request().method()!=='GET')return false;
  const u=new URL(r.url());
  return u.pathname==='/api/earth/weather'&&Math.abs(Number(u.searchParams.get('lat'))-lat)<.00011&&Math.abs(Number(u.searchParams.get('lon'))-lon)<.00011;
 },{timeout:45000});
 await widget.getByRole('button',{name:'Refresh weather'}).click();
 const response=await responsePromise;
 const state=await assertRenderedWeatherTruth(widget,label,response);
 console.log('R560 '+label+' correlated refresh '+state+' HTTP '+response.status()+' · explicit provider truth');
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
