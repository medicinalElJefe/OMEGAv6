import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {chromium} from 'playwright';

// One exact built UI, a real authenticated local Hub, actual R902 execution.
// Cloud is intentionally offline: no provider or physical-device proof implied.
const child=spawn('python3',['-B','tests/r797-browser-harness.py'],{stdio:['pipe','pipe','inherit']});
let browser,reader;
try{
 reader=createInterface({input:child.stdout});
 const launch=await Promise.race([once(reader,'line').then(([line])=>line),once(child,'exit').then(()=>{throw Error('R797 harness exited before readiness')}),new Promise((_,reject)=>{const t=setTimeout(()=>reject(Error('R797 harness startup held')),30000);t.unref()})]);
 assert.match(launch,/^http:\/\/127\.0\.0\.1:4177\/_omega\/activate\?key=[A-Za-z0-9_-]+$/);
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:960}});
 const page=await context.newPage();
 const errors=[],directHub=[],secretHeaders=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(r.url().startsWith('http://127.0.0.1:8765/'))directHub.push(r.url());if('x-omega-local-token' in r.headers())secretHeaders.push(r.url())});
 await page.goto(launch);
 await page.locator('.o7-app').waitFor({state:'visible',timeout:30000});
 assert.equal(new URL(page.url()).searchParams.has('key'),false,'Activation capability must be removed from address bar');
 await page.locator('[data-r797-local-status="authenticated"]').waitFor({state:'visible',timeout:30000});
 await page.getByRole('button',{name:'Open local computer workspace',exact:true}).click();
 const panel=page.locator('[data-r884-local-hub]');
 await panel.waitFor({state:'visible',timeout:30000});
 await panel.getByRole('button',{name:'Connect local workstation',exact:true}).click();
 await panel.locator('[data-r884-loopback-state="LOOPBACK_AUTHENTICATED"]').waitFor({state:'visible',timeout:15000});
 assert.equal(await panel.getByLabel('Private local token',{exact:true}).inputValue(),'');
 await panel.getByLabel('Operation',{exact:true}).selectOption('SPHERE_TENSOR_STEP');
 const returned=page.waitForResponse(r=>r.url().endsWith('/_omega/hub/api/hub/jobs')&&r.request().method()==='POST',{timeout:15000});
 await panel.getByRole('button',{name:'Submit persistent job',exact:true}).click();
 const accepted=await returned;
 assert.equal(accepted.status(),202);
 const initial=(await accepted.json()).job;
 assert.match(initial.id,/^[a-f0-9]{32}$/);
 const result=await page.evaluate(async id=>{
  const deadline=Date.now()+20000;
  while(Date.now()<deadline){
   const r=await fetch('/_omega/hub/api/hub/jobs/'+id,{credentials:'same-origin',cache:'no-store'});
   if(!r.ok)throw Error('Actual persisted job detail held');
   const job=(await r.json()).job;
   if(job.state==='COMPLETED')return job;
   if(['FAILED','CANCELLED'].includes(job.state))throw Error('Local job failed '+job.state);
   await new Promise(resolve=>setTimeout(resolve,250));
  }
  throw Error('Local job completion held');
 },initial.id);
 assert.equal(result.result.schema,'OMEGA_IMPLICIT_CELL_LANE_TENSOR_R902');
 assert.equal(result.result.conservationExact,true);
 assert.equal(result.result.totalMassBefore,4096);
 assert.equal(result.result.totalMassAfter,4096);
 assert.equal(result.result.physicalPcAccepted,false);
 assert.match(result.result.fullStateSha256,/^[a-f0-9]{64}$/);
 assert.deepEqual(directHub,[]);assert.deepEqual(secretHeaders,[]);
 assert.deepEqual(errors,[]);
 await panel.getByRole('button',{name:'Clear credentials',exact:true}).click();
 await panel.locator('[data-r884-loopback-state="UNCONNECTED"]').waitFor({state:'visible'});
 assert.equal(await page.evaluate(async()=> (await fetch('/_omega/hub/api/hub/status')).status),401);
 await context.close();
 console.log('R797 REAL CONNECTED UI PASS · Home first-hand Hub status · no copied token · one explicit persistent R902 computation · exact conservation · lease revoked · no cloud or device promotion');
}finally{
 await browser?.close();
 reader?.close();
 child.stdin.end();
 if(child.exitCode===null)await Promise.race([once(child,'exit'),new Promise(resolve=>setTimeout(()=>{child.kill();resolve()},5000))]);
}
