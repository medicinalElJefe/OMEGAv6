import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {appendLedgerR1085,exportLedgerArchiveR1096,SAI_LEDGER_KEY_R1085,verifyLedgerR1085} from '../src/saiLedgerContinuityR1085.mjs';
const base=(process.env.OMEGA_E2E_URL||'http://127.0.0.1:4173').replace(/\/$/,'');
const browser=await chromium.launch({headless:true});
const memory=()=>{const values=new Map();return{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}};
try{
 for(const [device,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){
  const context=await browser.newContext({viewport,acceptDownloads:true});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  try{
   await page.goto(base+'/?omega7=1&r1096='+Date.now(),{waitUntil:'domcontentloaded',timeout:45000});
   await page.locator('.o7-app[data-omega7="true"]').waitFor({state:'visible',timeout:30000});
   await page.locator('button[data-r520-full-library="open"]').click();
   const library=page.locator('.o7-r520-library[aria-label="OMEGA complete function library"]');
   await library.locator('[data-r520-route="Kernel Intelligence"]').getByRole('button').click();
   const workspace=page.locator('.o7-development-workspace[data-route="Kernel Intelligence"]');
   await workspace.waitFor({state:'visible',timeout:30000});
   const open=workspace.getByRole('button',{name:'Open full Kernel Intelligence workspace'});
   if(await open.isVisible())await open.click();
   const panel=workspace.locator('.sai-sovereign');
   await panel.waitFor({state:'visible',timeout:30000});
   await panel.getByRole('button',{name:'LEDGER',exact:true}).click();
   const input=panel.getByLabel('Import SAI ledger archive'),status=panel.locator('[data-r1096-archive-status]'),preview=panel.locator('[data-r1096-archive-preview]');
   const storage=memory(),stamp='2026-01-01T00:00:00.000Z';
   appendLedgerR1085(storage,'ORIGINAL',{step:1},stamp);
   const initial=storage.getItem(SAI_LEDGER_KEY_R1085);
   appendLedgerR1085(storage,'GOVERNED_TRANSFORMATION',{step:2},stamp);
   const next=storage.getItem(SAI_LEDGER_KEY_R1085);
   const upload=async raw=>input.setInputFiles({name:'ledger.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exportLedgerArchiveR1096(raw)))});
   await upload(initial);
   await preview.waitFor({state:'visible',timeout:15000});
   assert.match(await preview.innerText(),/0 local → 1 archive/);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAI_LEDGER_KEY_R1085),null);
   await panel.getByRole('button',{name:'Apply verified ledger archive'}).click();
   await status.filter({hasText:'VERIFIED_EXTENSION'}).waitFor({timeout:15000});
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAI_LEDGER_KEY_R1085),initial);
   await upload(next);
   await preview.waitFor({state:'visible',timeout:15000});
   assert.match(await preview.innerText(),/Newly verified entries: 1/);
   assert.match(await preview.innerText(),/Duplicate prefix entry hashes: 0/);
   await panel.getByRole('button',{name:'Apply verified ledger archive'}).click();
   await status.filter({hasText:'VERIFIED_EXTENSION'}).waitFor({timeout:15000});
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAI_LEDGER_KEY_R1085),next);
   await upload(initial);
   await status.filter({hasText:'ROLLBACK_REFUSED'}).waitFor({timeout:15000});
   assert.equal(await preview.count(),0);
   const corrupt=JSON.parse(next);corrupt[1].payload.step=999;
   await upload(JSON.stringify(corrupt));
   await status.filter({hasText:'DIVERGENT_HISTORY'}).waitFor({timeout:15000});
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAI_LEDGER_KEY_R1085),next);
   const dl=page.waitForEvent('download',{timeout:20000});
   await panel.getByRole('button',{name:'Export retained ledger'}).click();
   const exported=JSON.parse(await readFile(await (await dl).path(),'utf8'));
   assert.equal(exported.raw,next);assert.ok(verifyLedgerR1085(JSON.parse(exported.raw)).passed);
   assert.equal(errors.length,0,errors.join(' | '));
   console.log('R1096 '+device+' PASS: native SAI portable archive, measured extension, rollback and fork refusal, export');
  }finally{await context.close()}
 }
}finally{await browser.close()}
