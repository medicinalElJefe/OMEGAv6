import assert from 'node:assert/strict';
import {verifyUnavailableWeatherEnvelope,assertRenderedWeatherTruth,verifyWeatherAfterSettled} from './helpers/r1090-weather-proof.mjs';

const errorEnvelope=()=>({
 schema:'OMEGA_EARTH_WEATHER_R375',ok:false,state:'PROVIDER_UNAVAILABLE',target:{lat:32.2226,lon:-110.9747},current:null,
 hourly:[],daily:[],canonicalMutation:false,evidenceHash:'a'.repeat(64),
 sources:{openMeteo:{ok:false,attemptCount:2,retried:true,attempts:[{attempt:1},{attempt:2}]}}
});
const readyEnvelope=()=>({
 schema:'OMEGA_EARTH_WEATHER_R375',ok:true,canonicalMutation:false,evidenceHash:'a'.repeat(64),target:{lat:32.2226,lon:-110.9747},
 current:{temperatureC:18},hourly:Array.from({length:48},(_,i)=>({time:i})),
 daily:Array.from({length:7},(_,i)=>({date:i}))
});
const response=(status,payload)=>({
 status:()=>status,json:async()=>payload,
 request:()=>({method:()=> 'GET'}),
 url:()=> 'https://example.test/api/earth/weather?lat=32.22260&lon=-110.97470'
});
function widget({error='OMEGA request failed (502)',temperature='— · Weather',cards=0,receiptHash='a'.repeat(64),receiptState='ERROR'}={}){
 return {
  locator(selector){
   return{
    async waitFor(){
     if(selector.includes('[data-weather-evidence-hash=')){
      if(!selector.includes('[data-weather-evidence-hash="'+receiptHash+'"]')||!selector.includes('[data-weather-state="'+receiptState+'"]')||!selector.includes('[data-weather-target="32.22260,-110.97470"]'))throw Error('rendered receipt does not match response');
     }
    },
    async textContent(){return selector==='.earth-r375-error'?error:''},
    async innerText(){
     if(selector==='.earth-r375-head small')return'32.2226°, -110.9747°';
     return selector==='.earth-r375-head h3'?temperature:'';
    },
    async count(){return selector==='.earth-r375-hourly-card'?cards:selector==='.earth-r375-hourly-card,.earth-r375-day-card'?cards:0},
    async elementHandle(){return{}}
   };
  },
  getByRole(){return{async click(){}}}
 };
}
verifyUnavailableWeatherEnvelope(errorEnvelope(),'valid 502');
assert.throws(()=>verifyUnavailableWeatherEnvelope({...errorEnvelope(),current:{temperatureC:21}},'fabrication'),/invalid 502/);
assert.throws(()=>verifyUnavailableWeatherEnvelope({...errorEnvelope(),sources:{openMeteo:{ok:false,attemptCount:1,retried:false,attempts:[{}]}}},'missing scars'),/attempt scars/);
assert.throws(()=>verifyUnavailableWeatherEnvelope({...errorEnvelope(),evidenceHash:'unverified'},'bad hash'),/invalid 502/);
assert.equal(await assertRenderedWeatherTruth(widget(),'unavailable',response(502,errorEnvelope())),'ERROR');
assert.equal(await assertRenderedWeatherTruth(widget({cards:24,temperature:'18 °C',receiptState:'READY'}),'returned',response(200,readyEnvelope())),'READY');
await assert.rejects(()=>assertRenderedWeatherTruth(widget({error:''}),'hidden outage',response(502,errorEnvelope())),/missing explicit unavailable UI/);
await assert.rejects(()=>assertRenderedWeatherTruth(widget({receiptHash:'b'.repeat(64)}),'stale frame',response(502,errorEnvelope())),/rendered receipt does not match response/);
await assert.rejects(()=>assertRenderedWeatherTruth(widget({receiptState:'READY'}),'stale state',response(502,errorEnvelope())),/rendered receipt does not match response/);
await assert.rejects(()=>assertRenderedWeatherTruth(widget({cards:1}),'fabricated cards',response(502,errorEnvelope())),/fabricated forecast cards/);
await assert.rejects(()=>assertRenderedWeatherTruth(widget({cards:23,receiptState:'READY'}),'missing returned points',response(200,readyEnvelope())),/missing returned hourly cards/);
await assert.rejects(()=>assertRenderedWeatherTruth(widget(),'invalid transport',response(503,errorEnvelope())),/unexpected HTTP 503/);
await assert.rejects(()=>assertRenderedWeatherTruth(widget(),'invalid successful payload',response(200,{...readyEnvelope(),daily:[]})),/incomplete HTTP 200/);
{
 let resolveResponse,clicked=false;
 const observed=response(502,errorEnvelope());
 const controlled={...widget(),getByRole(_kind,opts){assert.equal(opts.name,'Refresh weather');return{click:async()=>{clicked=true;resolveResponse(observed)}}}};
 const page={
  async waitForFunction(_fn,element){assert(element)},
  waitForResponse(match){assert(match(observed));return new Promise(resolve=>{resolveResponse=resolve})}
 };
 await verifyWeatherAfterSettled(page,controlled,'Tucson controlled provider outage');
 assert(clicked,'refresh must actually be activated');
}
console.log('R1090 weather evidence correlation PASS · source 200/502 discriminated · UI failure visible · no fabricated values · two-attempt scars · explicit refresh bound to target response');
