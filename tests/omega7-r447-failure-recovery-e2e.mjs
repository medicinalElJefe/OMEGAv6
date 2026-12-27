import {chromium} from 'playwright';

const base=(process.env.OMEGA_E2E_URL||'http://127.0.0.1:4173').replace(/\/$/,'');

async function openExact(page,route){
 await page.locator('.o7-search-trigger').click();
 const input=page.locator('.o7-command input');
 await input.fill(route);
 const result=page.locator(`[data-command-route="${route}"]`);
 await result.waitFor({state:'visible',timeout:10000});
 await result.click();
 await page.waitForFunction(r=>document.querySelector('.o7-main')?.getAttribute('data-native-route')===r,route,{timeout:15000});
 await page.locator('.o7-native-host').waitFor({state:'visible',timeout:15000});
}

async function dynamicImportFailure(browser){
 const context=await browser.newContext({viewport:{width:1440,height:960}});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(base+'/?omega7=1',{waitUntil:'domcontentloaded',timeout:30000});
 await page.locator('.o7-app').waitFor({state:'visible',timeout:30000});
 let injected=false;
 await page.route('**/assets/*.js',async r=>{
  // Route-independent imports may still be loading. Fail the requested workspace itself.
  const path=new URL(r.request().url()).pathname;
  if(path.includes('/WorkCreateWorkspaceR443-')){
   injected=true;await r.abort('failed');return;
  }
  await r.continue();
 });
 await openExact(page,'Workspace');
 const failure=page.locator('.o7-native-host [data-omega7-failure]');
 await failure.waitFor({state:'visible',timeout:15000});
 const text=await failure.innerText();
 if(!text.includes('Your OMEGA state was not discarded.'))throw new Error('R447 capability boundary did not preserve user-state message');
 if(!await page.locator('.o7-app').isVisible())throw new Error('R447 shell died with capability chunk failure');
 await page.unroute('**/assets/*.js');
 await page.locator('.o7-native-toolbar button').click();
 await openExact(page,'Earth Now');
 await page.waitForFunction(()=>Boolean(document.querySelector('.o7-native-workspace'))&&!document.querySelector('.o7-native-loading'),{timeout:20000});
 if(await page.locator('[data-omega7-failure]').count())throw new Error('R447 shell did not recover by navigating to another capability');
 if(!injected)throw new Error('R447 failed to inject a real lazy-chunk failure');
 if(errors.length>1)throw new Error('R447 unexpected repeated page errors: '+errors.join(' | ').slice(0,1600));
 await context.close();
}

// R1188: a CSS preload rejection remains cached by React.lazy even if the
// error boundary clears state. Reproduce the exact production failure, return
// the asset, and require explicit recovery of the same route and saved project.
async function retryCssPreloadFailure(browser){
 const context=await browser.newContext({viewport:{width:1440,height:960}});
 const page=await context.newPage();
 let documentLoads=0;page.on('framenavigated',frame=>{if(frame===page.mainFrame())documentLoads++});
 await page.goto(base+'/?omega7=1',{waitUntil:'domcontentloaded',timeout:30000});
 const objective=page.getByRole('region',{name:'OMEGA objective workspace'});
 await objective.getByLabel('Project objective').fill('Synthetic archive retry fixture');
 await objective.getByRole('button',{name:'Start project'}).click();
 const saved=await page.evaluate(()=>{
  const key=Object.keys(localStorage).find(k=>k.startsWith('omega7.objective.')&&JSON.parse(JSON.parse(localStorage.getItem(k)).content).objective==='Synthetic archive retry fixture');
  return key?{key,bytes:localStorage.getItem(key)}:null;
 });
 if(!saved?.bytes)throw Error('R1188 fixture project was not persisted');
 let injected=false;
 await page.route('**/assets/OmegaWorkspaceCockpitR18-*.css',r=>{injected=true;return r.abort('failed')});
 await openExact(page,'Archive Census');
 const failure=page.locator('.o7-native-host [data-omega7-failure]');
 await failure.waitFor({state:'visible',timeout:20000});
 if(!injected||!/Unable to preload CSS/.test(await failure.innerText()))throw Error('R1188 did not reproduce the exact CSS preload rejection');
 const reload=failure.getByRole('button',{name:'Reload this workspace',exact:true});
 if(!await reload.isVisible()||!/(unsaved, in-memory edits may be lost)/i.test(await failure.innerText()))throw Error('R1188 reload must be explicit and warn before discarding in-memory state');
 const brokenUrl=page.url(),beforeRetry=documentLoads;
 await page.unroute('**/assets/OmegaWorkspaceCockpitR18-*.css');
 // Clearing only a React boundary is not enough. User must explicitly reload.
 if(documentLoads!==beforeRetry||!await failure.isVisible())throw Error('R1188 failure unexpectedly triggered an automatic reload');
 await reload.click();
 await page.waitForFunction(()=>document.querySelector('.o7-main')?.getAttribute('data-native-route')==='Archive Census'&&document.querySelector('.o7-executor-host[data-r512-executor-route="Archive Census"] .o7-native-workspace')&&!document.querySelector('[data-omega7-failure]'),null,{timeout:30000});
 if(page.url()!==brokenUrl||documentLoads!==beforeRetry+1)throw Error('R1188 did not reload the exact workspace once');
 if(await page.evaluate(key=>localStorage.getItem(key),saved.key)!==saved.bytes)throw Error('R1188 reloading changed the saved project bytes');
 await context.close();
}

// An actual component-render exception is not an asset-load failure.
// Keep retry in the current document; never discard live component state merely
// because an ordinary component error reached the boundary.
async function ordinaryRenderFailure(browser){
 const context=await browser.newContext({viewport:{width:1440,height:960}});
 const page=await context.newPage();
 let documentLoads=0;page.on('framenavigated',frame=>{if(frame===page.mainFrame())documentLoads++});
 let injected=false;
 await page.route('**/assets/WorkCreateWorkspaceR443-*.js',r=>{
  injected=true;
  return r.fulfill({status:200,contentType:'text/javascript',body:"export default function Broken(){throw new Error('Synthetic ordinary render failure')}"});
 });
 await page.goto(base+'/?omega7=1',{waitUntil:'domcontentloaded',timeout:30000});
 await openExact(page,'Workspace');
 const failure=page.locator('.o7-native-host [data-omega7-failure]');
 await failure.waitFor({state:'visible',timeout:20000});
 if(!injected||!(/Synthetic ordinary render failure/.test(await failure.innerText())))throw Error('R1188 ordinary component failure was not actually raised');
 if(await failure.getByRole('button',{name:'Reload this workspace',exact:true}).count())throw Error('R1188 ordinary render exception offered a disruptive reload');
 const beforeRetry=documentLoads;
 await failure.getByRole('button',{name:'Retry',exact:true}).click();
 await failure.waitFor({state:'visible',timeout:10000});
 if(documentLoads!==beforeRetry)throw Error('R1188 ordinary Retry reloaded the document');
 await context.close();
}

async function apiFailureContainment(browser){
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.route('**/api/**',r=>r.abort('failed'));
 await page.goto(base+'/?omega7=1',{waitUntil:'domcontentloaded',timeout:30000});
 await page.locator('.o7-app').waitFor({state:'visible',timeout:30000});
 await openExact(page,'Hybrid Link');
 await page.waitForFunction(()=>Boolean(document.querySelector('.o7-native-workspace'))&&!document.querySelector('.o7-native-loading'),{timeout:20000});
 const text=await page.locator('.o7-native-host').innerText();
 if(text.includes('PC ONLINE'))throw new Error('R447 API failure falsely promoted Hybrid to PC ONLINE');
 if(!/DEVICE_PROOF_REQUIRED|BRIDGE ERROR|BROWSER PAIRING REQUIRED|unavailable|proof|offline|held/i.test(text))throw new Error('R447 Hybrid failure did not remain visibly proof-bound');
 if(!await page.locator('.o7-app').isVisible())throw new Error('R447 API failure killed OMEGA7 shell');
 const overflow=await page.evaluate(()=>Math.max(document.body.scrollWidth,document.documentElement.scrollWidth)-window.innerWidth);
 if(overflow>8)throw new Error(`R447 mobile failure surface overflow ${overflow}px`);
 if(errors.length)throw new Error(`R447 API failure produced unhandled page errors: ${errors.join(' | ').slice(0,1800)}`);
 await context.close();
}

const browser=await chromium.launch({headless:true,...(process.env.OMEGA_CHROMIUM_EXECUTABLE?{executablePath:process.env.OMEGA_CHROMIUM_EXECUTABLE}:{})});
try{
 await dynamicImportFailure(browser);
 await retryCssPreloadFailure(browser);
 await ordinaryRenderFailure(browser);
 await apiFailureContainment(browser);
 console.log('OMEGA7 R447 FAILURE PASS · lazy-chunk failure isolated · shell/state retained · alternate route recovers · exact CSS-failure reload returns saved project and route · ordinary render retry stays in-document · API loss fails Hybrid closed · mobile containment preserved');
}finally{await browser.close()}
