import {chromium} from 'playwright';

const base=(process.env.OMEGA_E2E_URL||process.env.OMEGA_PUBLIC_URL||'').replace(/\/$/,'');
const expectedSha=String(process.env.OMEGA_EXPECTED_SHA||process.env.OMEGA_PROMOTED_SHA||'').trim();
if(!base)throw new Error('OMEGA_E2E_URL or OMEGA_PUBLIC_URL required');
if(!/^[0-9a-f]{40}$/i.test(expectedSha))throw new Error('OMEGA_EXPECTED_SHA or OMEGA_PROMOTED_SHA must be the exact promoted SHA');

const receipt=await fetch(base+'/omega-build-receipt.json',{headers:{'cache-control':'no-cache'}}).then(async r=>{if(!r.ok)throw new Error(`receipt HTTP ${r.status}`);return r.json()});
const served=receipt?.promotion?.promotedMergeSha||receipt?.source?.sha||'';
if(served!==expectedSha)throw new Error(`R284 live Earth proof SHA mismatch expected ${expectedSha} served ${served||'NONE'}`);

async function enterEarth(page,label){
 const railEarth=page.getByLabel('Open Earth Now');
 await railEarth.waitFor({state:'visible',timeout:15000});
 await railEarth.click();
 await page.waitForFunction(()=>document.querySelector('.omega-workstation-v2')?.getAttribute('data-panel')==='Earth Now',null,{timeout:30000});
 await page.waitForSelector('.earth-r279',{state:'visible',timeout:30000});
 const tabs=page.locator('.earth-r279-view-tabs button'),count=await tabs.count();if(count!==9)throw new Error(`${label}: live Earth expected nine surfaces including Weather and SAR Truth, found ${count}`);
}

const browser=await chromium.launch({headless:true});
try{
 for(const [name,viewport,dpr] of [['desktop',{width:1440,height:960},1],['mobile',{width:390,height:844},2]]){
  const context=await browser.newContext({viewport,deviceScaleFactor:dpr});const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(`${base}/?omega6=1&r284-live=${Date.now()}-${name}`,{waitUntil:'domcontentloaded',timeout:45000});await page.waitForSelector('main.r71-home,.omega-workstation-v2',{timeout:30000});await enterEarth(page,name);
  const planetButton=page.locator('.earth-r279-view-tabs button').filter({hasText:'Planet'}).first();await planetButton.click();await page.waitForSelector('.earth-r281-globe[data-earth-view="PLANET"]',{state:'visible',timeout:20000});
  let observed=false;for(let attempt=1;attempt<=3;attempt++){
   try{await page.waitForFunction(()=>document.querySelector('.earth-r281-globe')?.getAttribute('data-source-state')==='OBSERVED',null,{timeout:25000});observed=true;break}catch{const reload=page.getByRole('button',{name:'Reload observed texture'});if(await reload.isVisible())await reload.click()}
  }
  const planet=page.locator('.earth-r281-globe');if(!observed){const state=await planet.getAttribute('data-source-state'),text=await planet.innerText();throw new Error(`${name}: live observed Earth did not bind after bounded retries: ${state} · ${text.slice(0,600)}`)}
  const canvas=planet.locator('canvas'),rect=await canvas.boundingBox();if(!rect||rect.width<260||rect.height<420)throw new Error(`${name}: live R284 globe canvas unusable ${JSON.stringify(rect)}`);
  const projection=await planet.getAttribute('data-projection'),crs=await planet.getAttribute('data-source-crs');if(projection!=='WGS84_ELLIPSOID_ORTHOGRAPHIC'||crs!=='EPSG:4326')throw new Error(`${name}: live R284 projection/source identity mismatch ${projection} ${crs}`);
  const sampled=await canvas.evaluate(c=>{const ctx=c.getContext('2d');if(!ctx)return{unique:0};const d=ctx.getImageData(0,0,c.width,c.height).data,u=new Set();for(let y=0;y<c.height&&u.size<96;y+=Math.max(1,Math.floor(c.height/40)))for(let x=0;x<c.width&&u.size<96;x+=Math.max(1,Math.floor(c.width/40))){const i=(y*c.width+x)*4;u.add(`${d[i]},${d[i+1]},${d[i+2]},${d[i+3]}`)}return{unique:u.size,width:c.width,height:c.height,render:Number(c.dataset.surfaceRender||0),dpr:Number(c.dataset.devicePixelRatio||0)}});
  if(sampled.unique<20)throw new Error(`${name}: live R284 returned Earth is not materially varied ${JSON.stringify(sampled)}`);if(dpr===2&&sampled.dpr<1.9)throw new Error(`${name}: live R284 mobile DPR was not preserved ${JSON.stringify(sampled)}`);
  let text=await planet.innerText();for(const token of ['OBSERVED TEXTURE','EPSG:4326','WGS84 ELLIPSOID','SOURCE BRIGHTNESS','DERIVED UTC GEOMETRY','Truth boundary.'])if(!text.includes(token))throw new Error(`${name}: live R284 visual truth missing ${token}`);
  if(!['NASA-GIBS-VIIRS-NOAA21-TRUECOLOR-GLOBAL','NASA-GIBS-VIIRS-NOAA20-TRUECOLOR-GLOBAL'].some(source=>text.includes(source)))throw new Error(`${name}: live R284 missing exact NOAA source identity`);
  await canvas.dispatchEvent('pointermove',{pointerId:1,pointerType:'mouse',isPrimary:true,clientX:rect.x+rect.width/2,clientY:rect.y+rect.height*.44,bubbles:true});await page.waitForSelector('.r284-inspector',{state:'visible',timeout:5000});const inspector=await page.locator('.r284-inspector').innerText();for(const token of ['OBSERVED PIXEL INSPECTOR','RGB','source RGB sampled before illumination transform'])if(!inspector.includes(token))throw new Error(`${name}: live R284 inspector missing ${token}`);
  await page.getByRole('button',{name:'Enable derived UTC illumination'}).click();await page.waitForTimeout(100);text=await planet.innerText();if(!text.includes('DERIVED UTC ILLUMINATION'))throw new Error(`${name}: live R284 derived illumination state was not visible`);await page.getByRole('button',{name:'Show source brightness'}).click();
  const sarButton=page.locator('.earth-r279-view-tabs button').filter({hasText:'SAR Truth'}).first();await sarButton.click();await page.waitForSelector('.earth-r283-sar[data-earth-view="SAR"]',{state:'visible',timeout:15000});if(!(await page.locator('.earth-r283-sar').innerText()).includes('SAR TRUTH INSTRUMENT'))throw new Error(`${name}: inherited R283 SAR Truth instrument missing after R284 deployment`);
  const placeInput=page.getByLabel('Search SAR location');await placeInput.waitFor({state:'visible',timeout:15000});await placeInput.fill('Tucson Arizona');await page.getByRole('button',{name:'Find location'}).click();
  let geocoded=false;for(let attempt=1;attempt<=3;attempt++){try{await page.waitForSelector('.r3564-sar-results button',{state:'visible',timeout:12000});geocoded=true;break}catch{await page.getByRole('button',{name:'Find location'}).click()}}
  if(!geocoded)throw new Error(`${name}: R356.4 place search returned no selectable Tucson result after bounded retries`);
  const resultButtons=page.locator('.r3564-sar-results button');if(await resultButtons.count()<1)throw new Error(`${name}: R356.4 place picker has no selectable results`);await resultButtons.first().click();
  const sarInstrument=page.locator('.sar-r285-live .sar-r280');
  try{
   await page.waitForFunction(()=>{const el=document.querySelector('.sar-r285-live .sar-r280');if(!el)return false;const head=el.querySelector('.r280-screen-head b')?.textContent||'',lemma=el.querySelector('.r3565-lemma-canvas[data-truth-class="DERIVED_TRIANGULATED"]'),native=head.includes('BOUND MEASUREMENT FIELD')?el.querySelector('.r280-canvas'):null;return Boolean(lemma||native)},null,{timeout:45000});
  }catch(error){
   const diag=await page.evaluate(()=>{const el=document.querySelector('.sar-r285-live .sar-r280');return{mounted:!!el,lemmaState:el?.getAttribute('data-r787-lemma-state')||'NOT_MOUNTED',lemmaError:el?.getAttribute('data-r787-lemma-error')||'',evidenceBound:el?.getAttribute('data-r787-evidence-bound')||'unknown',currentAnchor:el?.getAttribute('data-r787-current-anchor')||'',previousAnchor:el?.getAttribute('data-r787-previous-anchor')||'',stage:el?.getAttribute('data-source-stage')||'',head:el?.querySelector('.r280-screen-head b')?.textContent||'',lensCount:el?.querySelectorAll('.r284-lens-card').length||0}}).catch(e=>({probeError:String(e)}));
   // A hidden ancestor can clip a wide grid child while document overflow is zero.
   // Capture real element geometry as an additional diagnostic; live admission still fails.
   let disclosure={state:'NOT_PRESENT'};
   try{
    const summary=sarInstrument.locator('.r787-anchor-diagnostics>summary');
    if(await summary.count()){
     await summary.focus();
     const details=sarInstrument.locator('.r787-anchor-diagnostics');
     if(!(await details.evaluate(el=>el.open)))await summary.press('Enter');
     disclosure=await details.evaluate(el=>{
      const root=el.closest('.sar-r280'),rr=root.getBoundingClientRect(),dr=el.getBoundingClientRect();
      const children=[...el.querySelectorAll(':scope > summary,:scope > p')].map(child=>{
       const r=child.getBoundingClientRect();
       return {tag:child.tagName,left:r.left,right:r.right,width:r.width,scrollWidth:child.scrollWidth,clientWidth:child.clientWidth};
      });
      const fits=dr.left>=rr.left-1&&dr.right<=rr.right+1&&el.scrollWidth<=el.clientWidth+1&&children.every(c=>c.left>=rr.left-1&&c.right<=rr.right+1&&c.scrollWidth<=c.clientWidth+1);
      return {state:fits&&el.open?'OPEN_FITS':'CLIPPED_OR_CLOSED',open:el.open,instrumentWidth:rr.width,disclosureWidth:dr.width,children};
     });
    }
   }catch(probeError){disclosure={state:'PROBE_FAILED',error:String(probeError)}}
   console.log(name+' R787.1 live failure disclosure '+JSON.stringify(disclosure));
   throw new Error(name+': R284 material source-bound SAR unavailable after 45s: '+JSON.stringify(diag)+'; Playwright '+String(error));
  }
  await page.waitForFunction(()=>{const cards=[...document.querySelectorAll('.r284-lens-card')];return cards.length===12&&cards.every(card=>card.querySelector('.r3565-mini-lemma,.r284-mini-grid')?.querySelector('canvas[data-painted="true"]'))},null,{timeout:45000});
  await page.waitForFunction(()=>Boolean(document.querySelector('.sar-r280 .r791-main-pixels canvas[data-painted="true"]')),null,{timeout:45000});
  const lensCards=page.locator('.r284-lens-card');if(await lensCards.count()!==12)throw new Error(`${name}: R356.5 expected 12 analytical lenses, found ${await lensCards.count()}`);
  const state=await sarInstrument.evaluate(el=>{const head=el.querySelector('.r280-screen-head b')?.textContent||'',lemma=el.querySelector('.r3565-lemma-canvas[data-truth-class="DERIVED_TRIANGULATED"]'),native=head.includes('BOUND MEASUREMENT FIELD')?el.querySelector('.r280-canvas'):null,field=lemma||native;if(!field)return{kind:'PENDING',count:0,unique:0,rect:null,populated:0};const r=field.getBoundingClientRect(),bitmap=field?.querySelector('canvas[data-painted="true"]'),pixels=bitmap?.getContext('2d')?.getImageData(0,0,bitmap.width,bitmap.height).data||[],pixelStats=(()=>{let valid=0;const colors=new Set();for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]===255){valid++;if(colors.size<4096)colors.add(pixels[i]+','+pixels[i+1]+','+pixels[i+2])}return{count:valid,unique:colors.size}})(),cards=[...el.querySelectorAll('.r284-lens-card')];return{kind:lemma?'DERIVED_TRIANGULATED':'BOUND_NATIVE',count:pixelStats.count,unique:pixelStats.unique,rect:{width:r.width,height:r.height},populated:cards.filter(card=>card.querySelector('.r3565-mini-lemma,.r284-mini-grid')?.querySelector('canvas[data-painted="true"]')).length}});
  if(state.kind==='PENDING'||state.populated!==12)throw new Error(`${name}: R356.5 analytical state did not settle across all 12 lenses ${JSON.stringify(state)}`);
  const sarText=await page.locator('.earth-r283-sar').innerText();for(const token of ['Use my location','WGS84'])if(!sarText.includes(token))throw new Error(`${name}: R356.5 live SAR surface missing ${token}`);
  if(state.kind==='DERIVED_TRIANGULATED'){
   for(const token of ['CHAIN LEMMA','DERIVED','OBSERVED NASA GIBS','DERIVED OPTICAL PROXY, NOT SAR MEASUREMENT'])if(!sarText.includes(token))throw new Error(`${name}: R790 derived truth/source disclosure missing ${token}`);
   const sensor=await sarInstrument.getAttribute('data-r790-source-layer'),currentDate=await sarInstrument.getAttribute('data-r790-current-date'),previousDate=await sarInstrument.getAttribute('data-r790-previous-date');
   if(!['VIIRS_SNPP_CorrectedReflectance_TrueColor','MODIS_Terra_CorrectedReflectance_TrueColor','VIIRS_NOAA21_CorrectedReflectance_TrueColor','VIIRS_NOAA20_CorrectedReflectance_TrueColor'].includes(sensor||''))throw new Error(`${name}: R790 derived optical sensor identity not admitted ${sensor}`);
   for(const [key,date] of [['current',currentDate],['previous',previousDate]])if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))throw new Error(`${name}: R790 ${key} observed-date identity unavailable ${date}`);
   if(Date.parse(currentDate+'T00:00:00Z')<=Date.parse(previousDate+'T00:00:00Z'))throw Error(name+': source dates must be chronologically ordered');
   for(const [attr,date] of [['data-r787-current-anchor',currentDate],['data-r787-previous-anchor',previousDate]]){
    const anchor=new URL(await sarInstrument.getAttribute(attr),base);
    if(anchor.searchParams.get('date')!==date||(anchor.searchParams.get('layer')||'VIIRS_SNPP_CorrectedReflectance_TrueColor')!==sensor)throw Error(name+': source pair identity drift '+attr);
   }
   if(!sarText.includes(sensor||'')||!sarText.includes(currentDate||'')||!sarText.includes(previousDate||''))throw new Error(`${name}: R790 source/date DOM receipt not visible to user`);
  }else if(!sarText.includes('MEASUREMENT-LINKED RENDERING')&&!sarText.includes('BOUND MEASUREMENT FIELD'))throw new Error(`${name}: R356.5 native-bound truth surface is not explicitly identified`);
  const minSarWidth=name==='desktop'?260:viewport.width*.60;if(!state.rect||state.rect.width<minSarWidth||state.rect.height<260)throw new Error(`${name}: R356.5 analytical field unusable ${JSON.stringify({state,minSarWidth})}`);
  if(state.count<4096||state.unique<8)throw new Error(`${name}: R356.5 analytical field is not materially rendered ${JSON.stringify(state)}`);
  const overflow=await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth);if(overflow>12)throw new Error(`${name}: live R284 Earth introduced ${overflow}px horizontal overflow`);if(errors.length)throw new Error(`${name}: live R284 browser errors ${errors.join(' | ')}`);await context.close();
 }
 console.log(`R356.5 LIVE EARTH/SAR BROWSER PASS · exact promoted SHA ${expectedSha} · real NASA GIBS source rendered · Tucson place search selectable · derived/native transition-safe analytical field materially rendered · all 12 analytical lenses populated · desktop + 2×DPR mobile · no overflow or page errors`);
}finally{await browser.close()}
