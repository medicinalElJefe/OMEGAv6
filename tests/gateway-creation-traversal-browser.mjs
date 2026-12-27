import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';

// Candidate browser proof only: no private media, PC connection or canonical mutation.
const base=(process.env.OMEGA_E2E_URL||'http://127.0.0.1:4173').replace(/\/$/,'');
const origin=new URL(base);
if(!['127.0.0.1','localhost'].includes(origin.hostname))throw Error('This candidate test must use the local fixture server.');
const browser=await chromium.launch({headless:true,executablePath:process.env.OMEGA_CHROMIUM_EXECUTABLE||undefined});
async function prove(label,viewport){
 const context=await browser.newContext({viewport,acceptDownloads:true});
 const page=await context.newPage(), errors=[], external=[], writes=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.route('**/*',async r=>{
  const request=r.request(),u=new URL(request.url());
  if(u.origin!==origin.origin){external.push(u.origin);return r.abort()}
  if(request.method()!=='GET'&&request.method()!=='HEAD'){writes.push(u.pathname);return r.abort()}
  if(u.pathname.startsWith('/api/')){
   let data={state:'HELD',status:'HELD',truthBoundary:'C364 browser fixture only'};
   if(u.pathname==='/api/status')data={...data,state:'READY',status:'READY',hybridLink:{state:'DEVICE_PROOF_REQUIRED',nativeExecutionClaimed:false}};
   if(u.pathname==='/api/hybrid/status')data={...data,state:'DEVICE_PROOF_REQUIRED',nativeExecutionClaimed:false,devices:[],jobs:[],events:[]};
   return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
  }
  return r.continue();
 });
 await page.addInitScript(()=>{if(localStorage.getItem('omega.v6.address')===null)localStorage.setItem('omega.v6.address','188')});
 try{
  await page.goto(base+'/?omega7=1',{waitUntil:'domcontentloaded',timeout:45000});
  const top=page.getByRole('navigation',{name:'Gateway workspaces'});
  await top.getByRole('button',{name:'Creation Studio',exact:true}).waitFor({state:'visible',timeout:30000});
  const shell=page.locator('.o7-app');
  const domains=shell.locator('.o7-nav-r519');
  await domains.getByRole('button',{name:'Create',exact:true}).click();
  assert.equal(await page.locator('[data-r912-menu-route="Visual Instrument"]').count(),0);
  await page.locator('[data-r912-menu-route="Create"]').click();
  const create=page.locator('[data-omega7-native="work.create"][data-route="Create"]');
  await create.waitFor({state:'visible',timeout:30000});
  assert.equal(new URL(page.url()).searchParams.get('omega7route'),'Create');
  const card=create.locator('[data-gateway-creation-paths="true"]');
  await card.getByText('Continue artwork on my computer',{exact:true}).click();
  assert.match(await card.innerText(),/Browser and desktop project formats are separate/);
  await card.getByRole('button',{name:'Open Creation Studio',exact:true}).click();
  const studio=create.locator('[data-r881-creation-studio="REAL_COMPUTED_20736"]');
  await studio.waitFor({state:'visible',timeout:30000});
  await studio.locator('canvas').waitFor({state:'visible'});
  assert.equal(await studio.getByRole('spinbutton',{name:'Atlas address'}).inputValue(),'188');
  assert(await studio.getByRole('button',{name:'PNG',exact:true}).isEnabled());
  const downloadPromise=page.waitForEvent('download',{timeout:30000});
  await studio.getByRole('button',{name:'PNG',exact:true}).click();
  const download=await downloadPromise;
  const png=await readFile(await download.path());
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(png.subarray(12,16).toString(),'IHDR');
  assert.ok(png.readUInt32BE(16)>0&&png.readUInt32BE(20)>0&&png.length>10000);
  const sha=createHash('sha256').update(png).digest('hex');
  await studio.getByText(/exported with byte receipt/).waitFor({state:'visible',timeout:10000});
  const overflow=await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth);
  assert.ok(overflow<=12,label+' Creation viewport overflow '+overflow);
  await card.getByRole('button',{name:'Explore Visual Traversal',exact:true}).click();
  const research=page.locator('[data-omega7-native="forecast.visual"][data-route="Visual Instrument"]');
  await research.waitFor({state:'visible',timeout:30000});
  assert.equal(new URL(page.url()).searchParams.get('omega7route'),'Visual Instrument');
  assert.equal(await domains.locator('button.active').getAttribute('aria-label'),'Explore');
  assert.equal(await page.locator('[data-r912-menu-route="Create"]').count(),0);
  assert.equal(await page.locator('[data-r881-creation-studio]').count(),0);
  await research.getByRole('button',{name:'Open Seven-Star Color Traversal',exact:true}).waitFor({state:'visible'});
  await research.getByRole('button',{name:'Open Historical RH Graph',exact:true}).waitFor({state:'visible'});
  await research.getByRole('button',{name:'Open Seven-System Formation Lab',exact:true}).waitFor({state:'visible'});
  await page.reload({waitUntil:'domcontentloaded'});
  await research.waitFor({state:'visible',timeout:30000});
  assert.equal(await domains.locator('button.active').getAttribute('aria-label'),'Explore');
  assert.equal(await research.getAttribute('data-address'),'188');
  await research.locator('[data-gateway-visual-traversal]').getByRole('button',{name:'Open Creation Studio',exact:true}).click();
  await create.waitFor({state:'visible',timeout:30000});
  assert.equal(await create.getAttribute('data-address'),'188');
  await top.getByRole('button',{name:'Visual Traversal',exact:true}).click();
  await research.waitFor({state:'visible',timeout:30000});
  assert(!await page.locator('[data-omega7-failure]').count());
  assert.deepEqual(writes,[]);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({label,route:'Create → Visual Instrument → Create → Visual Instrument',address:188,pngBytes:png.length,pngWidth:png.readUInt32BE(16),pngHeight:png.readUInt32BE(20),sha256:sha,externalRequestsBlocked:external.length,localWriteRequests:0,canonicalMutation:false}));
 }finally{await context.close()}
}
try{
 await prove('desktop',{width:1440,height:960});
 await prove('mobile',{width:390,height:844});
 console.log('Gateway creation / visual traversal browser separation PASS; exported PNG independently parsed and hashed; desktop installation not asserted.');
}finally{await browser.close()}
