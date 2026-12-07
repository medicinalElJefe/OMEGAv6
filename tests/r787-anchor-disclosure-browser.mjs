import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';

// Controlled layout reproduction using the actual instrument stylesheet.
// Not a live satellite, full-app navigation, or real-device acceptance.
const css=fs.readFileSync(new URL('../src/sarPresentationR3563.css',import.meta.url),'utf8');
const marker='/* R787.1: keep the unavailable-source explanation';
assert.ok(css.includes(marker));
const oldCss=css.slice(0,css.indexOf(marker)).replace('grid-template-columns:minmax(0,1fr);gap:12px','gap:12px');
const error='2026-12-05 Satellite anchor image timeout after 12000 ms | 2026-12-04 Satellite anchor image non-material: opaque=1024 bins=1 span=0.0000 | 2026-12-03 Satellite anchor image unavailable';
async function probe(browser,width,style){
 const page=await browser.newPage({viewport:{width:width+44,height:844}});
 try{
  await page.setContent('<style>body{margin:0;padding:22px}.sar-r280{overflow:hidden}'+style+'</style><section class="sar-r280"><div style="width:924px;min-width:924px">Oversized sibling fixture</div><details class="r787-anchor-diagnostics"><summary>Satellite imagery unavailable · View attempted dates</summary><p>'+error+'</p></details></section>');
  const summary=page.getByText('Satellite imagery unavailable · View attempted dates',{exact:true});
  await summary.focus();await summary.press('Enter');
  const details=page.locator('.r787-anchor-diagnostics');
  const result=await details.evaluate(el=>{
   const root=el.closest('.sar-r280'),rr=root.getBoundingClientRect(),dr=el.getBoundingClientRect();
   const children=[...el.querySelectorAll(':scope > summary,:scope > p')].map(child=>{const r=child.getBoundingClientRect();return {left:r.left,right:r.right,clientWidth:child.clientWidth,scrollWidth:child.scrollWidth}});
   return {open:el.open,width:rr.width,disclosureWidth:dr.width,documentOverflow:document.documentElement.scrollWidth-innerWidth,
    fits:dr.left>=rr.left-1&&dr.right<=rr.right+1&&el.scrollWidth<=el.clientWidth+1&&children.every(c=>c.left>=rr.left-1&&c.right<=rr.right+1&&c.scrollWidth<=c.clientWidth+1),children};
  });
  assert.equal(await details.locator('p').innerText(),error);
  assert.equal(result.open,true);
  await summary.press('Enter');assert.equal(await details.evaluate(el=>el.open),false);
  return result;
 }finally{await page.close()}
}

const lensIds=['SOURCE','AMPLITUDE','PHASE','COHERENCE','INTERFEROGRAM','DEFORMATION','ELEVATION','POLARIMETRY','MULTI_BAND','TIME_STACK','SCAR_UNCERTAINTY','PROOF'];
async function probeInteractiveDock(browser,width,style,expectedVisibility){
 const page=await browser.newPage({viewport:{width,height:844},deviceScaleFactor:width<621?2:1,isMobile:width<621,hasTouch:width<621});
 try{
  const cards=lensIds.map(id=>'<button class="r284-lens-card" data-r794-lens-id="'+id+'" aria-pressed="false"><header><b>'+id.replaceAll('_',' ')+'</b><span>OPTICAL</span></header><div class="r791-lens-pixels"><canvas width="256" height="256"></canvas></div><footer class="r791-lens-footer">Returned field</footer></button>').join('');
  await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:12px}'+style+'</style><section class="sar-r280"><div style="height:4000px">Offscreen dock fixture</div><section class="r284-lens-dock"><header><b>12 analytical lenses</b></header><div class="r284-lens-grid">'+cards+'</div></section><div class="r280-bottom">Passive footer</div></section>');
  const dock=page.locator('.r284-lens-dock'),footer=page.locator('.r280-bottom');
  assert.equal(await dock.evaluate(el=>getComputedStyle(el).contentVisibility),expectedVisibility);
  assert.equal(await footer.evaluate(el=>getComputedStyle(el).contentVisibility),'auto');
  if(expectedVisibility!=='visible')return;
  const all=dock.locator('.r284-lens-card');
  assert.equal(await all.count(),12);
  assert.deepEqual(await all.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-r794-lens-id'))),lensIds);
  await dock.evaluate(el=>el.addEventListener('click',event=>{const selected=event.target.closest('.r284-lens-card');if(selected)for(const card of el.querySelectorAll('.r284-lens-card'))card.setAttribute('aria-pressed',String(card===selected))}));
  for(let i=0;i<lensIds.length;i++){
   const card=all.nth(i),title=card.locator('header b'),expected=lensIds[i].replaceAll('_',' ');
   await card.scrollIntoViewIfNeeded();await title.waitFor({state:'visible',timeout:10000});
   assert.equal(await title.innerText(),expected);
   const box=await title.evaluate(el=>{const r=el.getBoundingClientRect(),c=el.closest('.r284-lens-card').getBoundingClientRect(),range=document.createRange();range.selectNodeContents(el);const text=range.getBoundingClientRect();return {width:r.width,height:r.height,textWidth:text.width,textHeight:text.height,fits:text.left>=c.left-1&&text.right<=c.right+1&&text.top>=c.top-1&&text.bottom<=c.bottom+1}});
   assert.ok(box.width>0&&box.height>0&&box.textWidth>0&&box.textHeight>0&&box.fits,JSON.stringify({width,expected,box}));
   await card.click();assert.equal(await card.getAttribute('aria-pressed'),'true');
   assert.equal(await dock.locator('.r284-lens-card[aria-pressed="true"]').count(),1);
  }
  console.log('R794.2 INTERACTIVE DOCK PASS '+width+'px · 12 visible distinct titles and activation · passive footer remains deferred');
 }finally{await page.close()}
}
const browser=await chromium.launch({headless:true});
try{
 const negative=await probe(browser,346,oldCss);
 assert.equal(negative.documentOverflow,0,'document width alone must miss the internal clipping fixture');
 assert.equal(negative.fits,false,'unconstrained track must reproduce internal clipping');
 for(const width of [276,346,924]){
  const result=await probe(browser,width,css);
  assert.equal(result.width,width);
  assert.equal(result.fits,true,JSON.stringify(result));
  console.log('R787.1 disclosure layout '+JSON.stringify(result));
 }
 const oldDockCss=css.replace('.sar-r280 .r284-lens-dock{content-visibility:visible;contain-intrinsic-size:none}', '.sar-r280 .r284-lens-dock{content-visibility:auto;contain-intrinsic-size:900px}');
 assert.notEqual(oldDockCss,css,'R794.2 negative control must restore former deferred dock');
 await probeInteractiveDock(browser,390,oldDockCss,'auto');
 for(const width of [320,390,1440])await probeInteractiveDock(browser,width,css,'visible');
 console.log('R787.1 BROWSER LAYOUT PASS · actual stylesheet · hidden overflow negative control · 320/390/968 viewport fixtures · keyboard open and close · all reasons preserved');
}finally{await browser.close()}
