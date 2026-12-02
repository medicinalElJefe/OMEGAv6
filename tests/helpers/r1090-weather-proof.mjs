// Classify the exact browser weather response rather than a transient rendered state.
// A separate API probe may recover while the original widget still displays a 502,
// or the widget may remount after target changes. Neither is a valid production failure.
export function verifyUnavailableWeatherEnvelope(payload,label){
 if(payload?.schema!=='OMEGA_EARTH_WEATHER_R375'||payload?.ok!==false||payload?.state!=='PROVIDER_UNAVAILABLE'||payload?.current!==null||!Array.isArray(payload?.hourly)||payload.hourly.length!==0||!Array.isArray(payload?.daily)||payload.daily.length!==0||payload?.canonicalMutation!==false||typeof payload?.evidenceHash!=='string'||!/^[0-9a-f]{64}$/i.test(payload.evidenceHash))throw Error(label+': invalid 502 weather truth envelope '+JSON.stringify(payload).slice(0,1000));
 const attempts=payload?.sources?.openMeteo;
 if(attempts?.ok!==false||Number(attempts.attemptCount)!==2||attempts.retried!==true||!Array.isArray(attempts.attempts)||attempts.attempts.length!==2)throw Error(label+': missing bounded weather-provider attempt scars');
}
export async function assertRenderedWeatherTruth(widget,label,response){
 const status=response.status(),state=status===200?'READY':status===502?'ERROR':null;
 if(!state)throw Error(label+': weather API unexpected HTTP '+status);
 const payload=await response.json();
 if(state==='ERROR')verifyUnavailableWeatherEnvelope(payload,label);
 else if(payload?.schema!=='OMEGA_EARTH_WEATHER_R375'||payload?.ok!==true||payload?.canonicalMutation!==false||!payload?.current||!Array.isArray(payload?.hourly)||payload.hourly.length<24||!Array.isArray(payload?.daily)||payload.daily.length<7)throw Error(label+': incomplete HTTP 200 weather evidence');
 if(typeof payload?.evidenceHash!=='string'||!/^[0-9a-f]{64}$/i.test(payload.evidenceHash))throw Error(label+': weather response missing SHA-256 evidence receipt');
 const lat=Number(payload?.target?.lat),lon=Number(payload?.target?.lon);
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error(label+': returned weather target invalid');
 // The actual rendered panel must be painted from this exact response; a
 // previous READY/ERROR state, another target, or another request hash fails.
 await widget.locator('[data-weather-state="'+state+'"][data-weather-evidence-hash="'+payload.evidenceHash+'"][data-weather-target="'+lat.toFixed(5)+','+lon.toFixed(5)+'"]').waitFor({state:'attached',timeout:30000});
 if(state==='ERROR'){
  const error=await widget.locator('.earth-r375-error').textContent({timeout:10000});
  if(!error||!/OMEGA request failed \(502\)/.test(error))throw Error(label+': 502 missing explicit unavailable UI '+String(error));
  if(await widget.locator('.earth-r375-hourly-card,.earth-r375-day-card').count())throw Error(label+': 502 fabricated forecast cards');
  if(!/—/.test(await widget.locator('.earth-r375-head h3').innerText()))throw Error(label+': 502 retained stale temperature');
 }else{
  if(await widget.locator('.earth-r375-hourly-card').count()<24)throw Error(label+': HTTP 200 missing returned hourly cards');
 }
 return state;
}
export async function verifyWeatherAfterSettled(page,widget,label){
 // Observe the request triggered by an explicit refresh. The pre-existing
 // widget's READY/ERROR state is not proof of the response that painted it.
 await widget.locator('[data-weather-state]').waitFor({state:'attached'});
 const weather=widget.locator('[data-weather-state]');
 await page.waitForFunction(el=>el&&['READY','ERROR'].includes(el.getAttribute('data-weather-state')),await weather.elementHandle(),{timeout:30000});
 const target=await widget.locator('.earth-r375-head small').innerText();
 const match=target.match(/(-?\d+\.\d+)°,\s*(-?\d+\.\d+)°/);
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

