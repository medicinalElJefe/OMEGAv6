import {chromium} from 'playwright';
import {computeCanonPathWitnessR763} from '../src/proof/canonNavigationR763.js';
import {createCanonReplayCheckpointR764,deriveCanonTrajectoryR764} from '../src/proof/canonTrajectoryR764.js';
const base=(process.env.OMEGA_E2E_URL||process.env.OMEGA_PUBLIC_URL||'http://127.0.0.1:4173').replace(/\/$/,'');
// R663: PR acceptance must never silently fall back to the already deployed
// OMEGA_PUBLIC_URL when a candidate preview URL was omitted by CI.
if(process.env.GITHUB_ACTIONS==='true'&&process.env.GITHUB_EVENT_NAME==='pull_request'){
 if(!process.env.OMEGA_E2E_URL)throw Error('R663 PR candidate browser proof requires OMEGA_E2E_URL; refusing deployed Worker fallback');
 const host=new URL(base).hostname;
 if(!['127.0.0.1','localhost','[::1]'].includes(host))throw Error('R663 PR candidate browser proof must target local preview, not production: '+host);
}
const expectedSha=process.env.OMEGA_EXPECTED_SHA?.trim()||'';
if(expectedSha){
 if(!/^[a-f0-9]{40}$/.test(expectedSha))throw Error('R608 expected production SHA must be 40 lowercase hexadecimal characters');
 const response=await fetch(base+'/omega-build-receipt.json?r608='+Date.now(),{headers:{'cache-control':'no-cache'},signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('R608 promoted build receipt HTTP '+response.status);
 const receipt=await response.json();
 if(receipt?.schema!=='OMEGA_GOVERNED_BUILD_RECEIPT_V1'||receipt?.source?.sha!==expectedSha||receipt?.promotion?.promotedMergeSha!==expectedSha)
  throw Error('R608 production receipt does not attest exact promoted SHA');
 console.log('R608 deployed SHA attested: '+expectedSha);
}
const r767Witness=computeCanonPathWitnessR763({start:1,targetDecision:'STAY',maxHops:8,maxVisited:12000});
if(r767Witness.result.status!=='FOUND_IN_DECLARED_SYMBOLIC_GRAPH')throw Error('R767 fixture path unavailable');
const r767Trajectory=deriveCanonTrajectoryR764(r767Witness);
const browser=await chromium.launch({headless:true});
try{
 for(const [label,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){
  const page=await browser.newPage({viewport});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(base+'/?omega7=1&r606='+Date.now(),{waitUntil:'domcontentloaded',timeout:45000});
  await page.locator('.o7-app[data-omega7="true"]').waitFor({state:'visible',timeout:30000});
  await page.locator('.o7-nav-r519').getByRole('button',{name:'Explore'}).click();
  await page.locator('.o7-r519-portal[data-r519-visual-navigation="EXPLORE"] button[data-r519-direct="Visual Instrument"]').click();
  const workspace=page.locator('[data-omega7-native="forecast.visual"][data-route="Visual Instrument"]');
  await workspace.waitFor({state:'visible',timeout:30000});
  await workspace.locator('[data-r594-seven-star-entry] button').first().click();
  const instrument=workspace.locator('[data-r605-historical-mandala="true"]');
  await instrument.waitFor({state:'visible',timeout:15000});
  // R609: verify the rendered workbook formula output, not only control visibility.
  const assertFrame=async(seconds)=>{
   const address=Number(await workspace.getAttribute('data-address'));
   if(!Number.isInteger(address)||address<0||address>=20736)throw Error(label+': invalid canonical address '+address);
   const d=Math.floor(address/1728),p=Math.floor(address/144)%12,r=Math.floor(address/12)%12,h=address%12;
   const baseStar=((d+p+r+h)%7)+1;
   const sector=Math.floor(seconds/(86400/7))+1;
   const activeStar=((baseStar+sector-2)%7)+1;
   const operators=['Alpha / Potential','011 Construct','Adaptive Flow','Carrier Field','Omega Integration','01-1 Prune / Refine','Release / Return'];
   const gates=['STAY','STAY','PRUNE','TURN','STAY','INTEGRATE','STAY','STAY','PRUNE','TURN','INTEGRATE','INTEGRATE'];
   const output=await instrument.innerText();
   if(!output.includes('Base star '+baseStar+' → active star '+activeStar))
    throw Error(label+': historical star formula mismatch at address '+address+' clock '+seconds);
   if(!output.includes(operators[activeStar-1]))
    throw Error(label+': historical operator mismatch at address '+address+' clock '+seconds);
   if(!output.includes('Mode 188 gate '+gates[r]))
    throw Error(label+': historical regulation gate mismatch at address '+address);
   if(!(await instrument.locator('[data-r605-sector]').innerText()).includes('Sector '+sector+'/7'))
    throw Error(label+': historical clock sector mismatch at '+seconds);
  };
  await instrument.getByRole('button',{name:'Reset clock to sector 1'}).click();
  await assertFrame(0);
  // R767: real Science path drives historical Time Mandala formula replay and shared viewport.
  const r767Checkpoint=createCanonReplayCheckpointR764(r767Witness,1);
  await page.evaluate(cp=>localStorage.setItem('omega.r764.canonTrajectoryCheckpoint',JSON.stringify(cp)),r767Checkpoint);
  const bridge=instrument.locator('[data-r767-canon-mandala="executable"]');
  await bridge.locator('[data-r767-load]').click();
  await bridge.locator('[data-r767-session]').waitFor({state:'visible',timeout:20000});
  if(!(await bridge.locator('[data-r767-sector]').innerText()).includes('7 independently recomputed path frames'))throw Error(label+': R767 path not computed');
  const selectedFrame=r767Trajectory.frames[2];
  await bridge.locator('[data-r767-frame="2"]').click();
  await page.waitForFunction(address=>Number(document.querySelector('[data-omega7-native="forecast.visual"]')?.getAttribute('data-address'))===address,selectedFrame.atlasAddress20736,{timeout:10000});
  if(JSON.parse(await page.evaluate(()=>localStorage.getItem('omega.r764.canonTrajectoryCheckpoint'))).frame!==2)throw Error(label+': R767 Science checkpoint was not updated');
  await assertFrame(0);
  const a=selectedFrame.atlasAddress20736;
  const expectedStar=((Math.floor(a/1728)+Math.floor(a/144)%12+Math.floor(a/12)%12+a%12)%7)+1;
  if(!(await bridge.locator('[data-r767-frame="2"]').innerText()).includes('star '+expectedStar))throw Error(label+': R767 original workbook projection mismatch');
  await page.evaluate(()=>{
   const key='omega.r764.canonTrajectoryCheckpoint';
   const stored=JSON.parse(localStorage.getItem(key));stored.summary.frameCount=999;
   localStorage.setItem(key,JSON.stringify(stored));
  });
  await bridge.locator('[data-r767-next]').click();
  if(!(await bridge.locator('[data-r767-error]').innerText()).includes('REFUSED:'))throw Error(label+': R767 altered checkpoint was accepted');
  if(Number(await workspace.getAttribute('data-address'))!==selectedFrame.atlasAddress20736)throw Error(label+': R767 tamper changed viewport');
  await page.evaluate(cp=>localStorage.setItem('omega.r764.canonTrajectoryCheckpoint',JSON.stringify(cp)),r767Checkpoint);
  await bridge.locator('[data-r767-load]').click();
  await bridge.locator('[data-r767-session]').waitFor({state:'visible',timeout:10000});
  console.log('R767 '+label+' source-recomputed path × historical workbook execution, real Atlas handoff and tamper refusal PASS');
  // R768: real 7 × path-length sector sweep, clock/Atlas projection and portable
  // recomputed recovery. Rejected imports must not alter the saved checkpoint.
  const sweep=bridge.locator('[data-r768-instrument]');
  await sweep.locator('[data-r768-open]').click();
  await sweep.locator('[data-r768-sweep]').waitFor({state:'visible',timeout:15000});
  if(await sweep.locator('tbody tr').count()!==7)throw Error(label+': R768 missing seven clock sectors');
  if(await sweep.locator('[data-r768-cell]').count()!==7*r767Trajectory.frames.length)throw Error(label+': R768 incomplete sector × path matrix');
  await sweep.locator('[data-r768-cell="4-2"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-r605-sector]')?.textContent?.includes('Sector 4/7'),null,{timeout:10000});
  if(Number(await workspace.getAttribute('data-address'))!==r767Trajectory.frames[2].atlasAddress20736)
   throw Error(label+': R768 matrix did not project the actual Atlas address');
  if(JSON.parse(await page.evaluate(()=>localStorage.getItem('omega.r764.canonTrajectoryCheckpoint'))).frame!==2)
   throw Error(label+': R768 matrix did not persist the chosen Science frame');
  await sweep.locator('[data-r768-export]').click();
  const sweepEditor=sweep.getByLabel('R768 sweep JSON');
  const validSweep=await sweepEditor.inputValue();
  const parsedSweep=JSON.parse(validSweep);
  if(parsedSweep.verifiedStarTransitions!==7*r767Trajectory.frames.length||!parsedSweep.completeSevenSectorCycle)
   throw Error(label+': R768 computed cycle certificate invalid');
  await sweep.locator('[data-r768-recover]').click();
  if(!(await bridge.locator('[data-r767-status]').innerText()).includes('restored'))
   throw Error(label+': R768 valid export was not recovered');
  const beforeTamper=await page.evaluate(()=>localStorage.getItem('omega.r764.canonTrajectoryCheckpoint'));
  parsedSweep.sectors[3].frames[2].activeStar=parsedSweep.sectors[3].frames[2].activeStar%7+1;
  await sweepEditor.fill(JSON.stringify(parsedSweep));
  await sweep.locator('[data-r768-recover]').click();
  if(!(await sweep.locator('[data-r768-error]').innerText()).includes('REFUSED:'))
   throw Error(label+': R768 altered sweep was accepted');
  if(await page.evaluate(()=>localStorage.getItem('omega.r764.canonTrajectoryCheckpoint'))!==beforeTamper)
   throw Error(label+': R768 altered sweep changed persistent Science checkpoint');
  await sweepEditor.fill(validSweep);
  await sweep.locator('[data-r768-recover]').click();
  await instrument.getByRole('button',{name:'Reset clock to sector 1'}).click();
  await assertFrame(0);
  console.log('R768 '+label+' seven-sector × path execution, real clock/Atlas projection, portable recovery and tamper refusal PASS');

  // R663: exercise real browser-side historical evidence comparison, discrepancy and refusal.
  const recon=instrument.locator('[data-r663-reconciliation="true"]');
  // The reconciliation tool is below the historical frame inside a scrollable
  // OMEGA7 workspace. Verify it exists before scrolling it into the painted
  // viewport, and report actual rendered content if an older bundle is served.
  const reconCount=await recon.count();
  if(reconCount!==1){
   const rendered=(await instrument.innerText()).slice(-1800);
   throw Error(label+': expected exactly one R663 reconciliation tool; found '+reconCount+'; historical instrument tail: '+rendered);
  }
  await recon.scrollIntoViewIfNeeded({timeout:10000});
  await recon.waitFor({state:'visible',timeout:15000});
  const evidence=recon.getByLabel('Reconciliation evidence JSON');
  const addressForCompare=Number(await workspace.getAttribute('data-address'));
  const digitsForCompare=[Math.floor(addressForCompare/1728),Math.floor(addressForCompare/144)%12,Math.floor(addressForCompare/12)%12,addressForCompare%12];
  const baseForCompare=(digitsForCompare.reduce((a,b)=>a+b,0)%7)+1;
  const good={sourceId:'STATE_COORDINATES',row:0,address:addressForCompare,digits:digitsForCompare,baseStar:baseForCompare,activeStar:baseForCompare};
  await evidence.fill(JSON.stringify([good,{...good,row:1,activeStar:99}]));
  await recon.locator('[data-r663-compare]').click();
  const comparison=recon.locator('[data-r663-receipt="true"]');
  await comparison.waitFor({state:'visible',timeout:5000});
  if(!(await comparison.innerText()).includes('1 matching rows')||!(await comparison.innerText()).includes('1 field discrepancies'))throw Error(label+': R663 mismatch comparison not executed');
  if(!(await comparison.innerText()).includes('Original source authenticated: no'))throw Error(label+': R663 source provenance inflated');
  // R663: real local file intake must reach the same comparison executor without
  // uploading private bytes or silently retaining a previous receipt.
  const localFile=recon.getByLabel('Import local reconciliation JSON file');
  const fileRows=[good,{...good,row:1,baseStar:99}];
  await localFile.setInputFiles({name:'reconciliation.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fileRows))});
  await page.waitForFunction(expected=>document.querySelector('[aria-label="Reconciliation evidence JSON"]')?.value===expected,JSON.stringify(fileRows),{timeout:10000});
  if(await comparison.count())throw Error(label+': R663 file import retained a stale comparison');
  await recon.locator('[data-r663-compare]').click();
  if(!(await comparison.innerText()).includes('1 matching rows')||!(await comparison.innerText()).includes('1 field discrepancies'))throw Error(label+': R663 local file did not execute formula comparison');
  await localFile.setInputFiles({name:'too-large.json',mimeType:'application/json',buffer:Buffer.alloc(262145,32)});
  await recon.locator('[data-r663-error="true"]').waitFor({state:'visible',timeout:5000});
  if(!(await recon.locator('[data-r663-error]').innerText()).includes('INPUT_TOO_LARGE_256K'))throw Error(label+': R663 oversized local file was accepted');
  if(await evidence.inputValue())throw Error(label+': R663 rejected file retained previous private evidence');
  await evidence.fill(JSON.stringify(Array.from({length:257},(_,i)=>({...good,row:i}))));
  if(await comparison.count())throw Error(label+': R663 stale receipt survived evidence change');
  await recon.locator('[data-r663-compare]').click();
  if(!(await comparison.innerText()).includes('Compared 256 rows'))throw Error(label+': R663 bounded batch failed');
  await recon.locator('[data-r663-next]').click();
  if(!(await comparison.innerText()).includes('Compared 1 rows'))throw Error(label+': R663 next batch failed');
  await evidence.fill(JSON.stringify([{sourceId:'STATE_COORDINATES',row:0,address:addressForCompare}]));
  await recon.locator('[data-r663-compare]').click();
  await recon.locator('[data-r663-error="true"]').waitFor({state:'visible',timeout:5000});
  if(!(await recon.locator('[data-r663-error]').innerText()).includes('UNTESTABLE_SOURCE_ROW'))throw Error(label+': R663 untestable evidence was accepted');
  const initialAddress=await workspace.getAttribute('data-address');
  const before=await instrument.locator('[data-r605-frame]').innerText();
  if(!before.includes('20,736'))throw Error(label+': historical state table missing');
  await instrument.getByRole('button',{name:'Next address'}).click();
  await page.waitForFunction(old=>document.querySelector('[data-omega7-native="forecast.visual"]')?.getAttribute('data-address')!==old,initialAddress,{timeout:10000});
  await assertFrame(0);
  const after=await instrument.locator('[data-r605-frame]').innerText();
  if(before===after)throw Error(label+': source-backed address labels did not advance');
  await instrument.getByRole('button',{name:'Previous address'}).click();
  await page.waitForFunction(old=>document.querySelector('[data-omega7-native="forecast.visual"]')?.getAttribute('data-address')===old,initialAddress,{timeout:10000});
  await instrument.getByRole('button',{name:'Reset clock to sector 1'}).click();
  if(!(await instrument.locator('[data-r605-sector]').innerText()).includes('Sector 1/7'))throw Error(label+': clock reset failed');
  const slider=instrument.getByRole('slider',{name:'Historical clock seconds'});
  await slider.focus();await slider.press('End');
  await assertFrame(86399);
  if(!(await bridge.locator('[data-r767-sector]').innerText()).includes('Workbook sector 7/7'))throw Error(label+': R767 clock did not recompute');
  const clockFrame=r767Trajectory.frames[1];
  const clockAddress=clockFrame.atlasAddress20736;
  const clockBase=((Math.floor(clockAddress/1728)+Math.floor(clockAddress/144)%12+Math.floor(clockAddress/12)%12+clockAddress%12)%7)+1;
  const clockStar=((clockBase+7-2)%7)+1;
  if(!(await bridge.locator('[data-r767-frame="1"]').innerText()).includes('star '+clockStar))throw Error(label+': R767 clock changed without correct workbook formula replay');
  await page.waitForFunction(()=>document.querySelector('[data-r605-sector]')?.textContent?.includes('Sector 7/7'),null,{timeout:10000});
  // R610: sample the interior of every sector, not only first and last.
  // Native range setter + input event exercises React's real controlled onChange.
  for(let sector=1;sector<=7;sector++){
   const seconds=Math.floor((sector-.5)*86400/7);
   await slider.evaluate((element,value)=>{
    const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')?.set;
    if(!setter)throw Error('native range value setter unavailable');
    setter.call(element,String(value));
    element.dispatchEvent(new Event('input',{bubbles:true}));
    element.dispatchEvent(new Event('change',{bubbles:true}));
   },seconds);
   await page.waitForFunction(expected=>document.querySelector('[data-r605-sector]')?.textContent?.includes('Sector '+expected+'/7'),sector,{timeout:10000});
   await assertFrame(seconds);
  }
  const checkbox=instrument.getByRole('checkbox',{name:'Live local clock'});
  await checkbox.check();
  if(!(await slider.isDisabled()))throw Error(label+': live clock did not disable manual clock');
  await checkbox.uncheck();
  if(await slider.isDisabled())throw Error(label+': manual clock did not resume');
  const legacy=workspace.locator('[data-r594-seven-star-entry] details');
  await legacy.locator('summary').click();
  await workspace.locator('[data-r594-seven-star="true"]').waitFor({state:'visible',timeout:10000});
  if(errors.length)throw Error(label+': '+errors.join(' | '));
  await page.close();
 }
 console.log('R606/R663 HISTORICAL MANDALA BROWSER PASS · desktop/mobile · original formulas, canonical traversal, 7 clock sectors, live/manual control, legacy access');
}finally{await browser.close()}
