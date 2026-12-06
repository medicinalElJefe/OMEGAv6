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
 console.log('R787.1 BROWSER LAYOUT PASS · actual stylesheet · hidden overflow negative control · 320/390/968 viewport fixtures · keyboard open and close · all reasons preserved');
}finally{await browser.close()}
