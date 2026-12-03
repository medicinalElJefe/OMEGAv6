import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {SAI_LEDGER_KEY_R1085,verifyLedgerR1085} from '../src/saiLedgerContinuityR1085.mjs';
const base=(process.env.OMEGA_E2E_URL||'http://127.0.0.1:4173').replace(/\/$/,'');
const browser=await chromium.launch({headless:true});
async function openAtlas(page){
 await page.goto(base+'/?omega7=1&r1093='+Date.now(),{waitUntil:'domcontentloaded',timeout:45000});
 await page.locator('.o7-app[data-omega7="true"]').waitFor({state:'visible',timeout:30000});
 await page.locator('.o7-nav-r519').getByRole('button',{name:'Explore'}).click();
 const portal=page.locator('.o7-r519-portal[data-r519-visual-navigation="EXPLORE"]');
 await portal.locator('button[data-r519-node="Atlas"]').click();
 await portal.locator('button[data-r519-launch="Atlas"]').click();
 const workspace=page.locator('.o7-science-workspace[data-route="Atlas"]');
 await workspace.waitFor({state:'visible',timeout:30000});
 const open=workspace.locator('.o7-open-instrument');
 if(await open.count())await open.click();
 const panel=workspace.locator('[data-r1093-relational="true"]');
 await panel.waitFor({state:'visible',timeout:30000});
 await panel.getByLabel('Relational source field').locator('option').first().waitFor({state:'attached',timeout:30000});
 return {workspace,panel};
}
try{
 for(const [device,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){
  const context=await browser.newContext({viewport,acceptDownloads:true});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  try{
   let {workspace,panel}=await openAtlas(page);
   const origin=Number(await workspace.getAttribute('data-address'));
   assert.ok(Number.isInteger(origin)&&origin>=0&&origin<20736);
   const verified=()=>panel.locator('[data-r1093-verified="true"]');
   const status=()=>panel.getByRole('status');
   const run=()=>panel.getByRole('button',{name:'Compute and verify'});
   await panel.getByLabel('Ordered path actions').fill('0');
   assert.ok(await run().isDisabled());
   await panel.getByLabel('Ordered path actions').fill('1,1,-2');
   await panel.getByLabel('Signed operator mapping').selectOption('1');
   await panel.getByLabel('Relational group size').selectOption('144');
   await panel.getByLabel('Memory retention').fill('0.95');
   await panel.getByLabel('Initial memory').fill('2.5');
   await run().click();
   await verified().waitFor({state:'visible',timeout:30000});
   const hash=await verified().getAttribute('data-receipt-sha256');
   const downloading=page.waitForEvent('download',{timeout:20000});
   await panel.getByRole('button',{name:'Export receipt',exact:true}).click();
   const receipt=JSON.parse(await readFile(await (await downloading).path(),'utf8'));
   assert.equal(receipt.receiptSha256,hash);
   assert.equal(receipt.transport.origin,origin);
   assert.equal(receipt.transport.mapping,1);
   assert.equal(receipt.transport.groupSize,144);
   assert.equal(receipt.transport.frames.at(-1).address,(origin+147)%20736);
   assert.equal(receipt.transport.initial,2.5);
   assert.equal(receipt.transport.rho,.95);
   await panel.getByRole('button',{name:'Replay and retain in SAI'}).click();
   await status().filter({hasText:'Verified receipt retained in SAI ledger.'}).waitFor({timeout:30000});
   const raw=await page.evaluate(key=>localStorage.getItem(key),SAI_LEDGER_KEY_R1085);
   assert.ok(raw);
   assert.ok(verifyLedgerR1085(JSON.parse(raw)).passed);
   assert.deepEqual(JSON.parse(raw).at(-1).payload.receipt,receipt);
   ({workspace,panel}=await openAtlas(page));
   assert.equal(Number(await workspace.getAttribute('data-address')),origin);
   await panel.getByRole('button',{name:'Recover latest SAI receipt'}).click();
   await status().filter({hasText:'SAI receipt recovered and replayed'}).waitFor({timeout:30000});
   assert.equal(await verified().getAttribute('data-receipt-sha256'),hash);
   assert.equal(await panel.getByLabel('Signed operator mapping').inputValue(),'1');
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),SAI_LEDGER_KEY_R1085),raw);
   const input=panel.getByLabel('Import relational receipt');
   await input.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...receipt,empirical:true}))});
   await status().filter({hasText:'MISMATCH'}).waitFor({timeout:30000});
   assert.equal(await verified().count(),0);
   await input.setInputFiles({name:'good.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(receipt))});
   await status().filter({hasText:'Receipt recovered and verified'}).waitFor({timeout:30000});
   assert.equal(await verified().getAttribute('data-receipt-sha256'),hash);
   await page.evaluate(key=>{const rows=JSON.parse(localStorage.getItem(key));rows.at(-1).payload.empirical=true;localStorage.setItem(key,JSON.stringify(rows))},SAI_LEDGER_KEY_R1085);
   await panel.getByRole('button',{name:'Recover latest SAI receipt'}).click();
   await status().filter({hasText:'RELATIONAL_LEDGER_HASH_MISMATCH'}).waitFor({timeout:30000});
   assert.equal(await verified().count(),0);
   assert.equal(errors.length,0,errors.join(' | '));
   console.log('R1093 '+device+' PASS: native Atlas controls, source receipt export/import, retained SAI recovery after reload, corrupt chain and receipt refusal');
  }finally{await context.close()}
 }
}finally{await browser.close()}
