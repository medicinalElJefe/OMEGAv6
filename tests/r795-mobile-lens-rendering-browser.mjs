import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join,basename} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';

// Render the actual React instrument and its real stylesheet, without external
// satellite requests. Demonstration fields prove UI behavior, not physical SAR.
const dir=mkdtempSync(join(process.cwd(),'r795-browser-'));
let server,browser;
const ids=['SOURCE','AMPLITUDE','PHASE','COHERENCE','INTERFEROGRAM','DEFORMATION','ELEVATION','POLARIMETRY','MULTI_BAND','TIME_STACK','SCAR_UNCERTAINTY','PROOF'];
try{
 writeFileSync(join(dir,'index.html'),'<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;background:#061015;color:#edf6f6}#root{min-width:0}</style></head><body><div id="root"></div><script type="module" src="./entry.jsx"></script></body></html>');
 writeFileSync(join(dir,'entry.jsx'),"import React from 'react';import{createRoot}from'react-dom/client';import Instrument from '/src/SARTruthInstrumentR280.tsx';createRoot(document.getElementById('root')).render(<Instrument/>);");
 server=await createServer({configFile:false,server:{host:'127.0.0.1',port:0},logLevel:'error'});
 await server.listen();
 const port=server.httpServer.address().port;
 browser=await chromium.launch({headless:true});
 for(const width of [320,390,1440]){
  const page=await browser.newPage({viewport:{width,height:844},deviceScaleFactor:width<500?2:1});
  try{
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+port+'/'+basename(dir)+'/index.html');
   const dock=page.locator('.r284-lens-dock'),cards=dock.locator('.r284-lens-card');
   await cards.first().waitFor({state:'attached',timeout:30000});
   assert.equal(await cards.count(),12);
   assert.equal(await dock.evaluate(el=>getComputedStyle(el).contentVisibility),'visible','Interactive dock may not defer layout');
   assert.deepEqual(await cards.evaluateAll(els=>els.map(el=>el.dataset.r794LensId)),ids);
   for(let i=0;i<ids.length;i++){
    const card=cards.nth(i),heading=card.locator('header b'),expected=ids[i].replaceAll('_',' ');
    await heading.scrollIntoViewIfNeeded({timeout:10000});
    const rendered=await heading.evaluate(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {text:el.innerText.trim(),visible:r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&s.visibility==='visible'&&s.display!=='none'}});
    assert.deepEqual(rendered,{text:expected,visible:true},width+' '+ids[i]);
    await card.click();
    assert.equal(await card.getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('.r374-below-canvas-status').getAttribute('data-view-status'),ids[i]);
   }
   // A stable identity is insufficient if the actual title is absent from layout.
   const heading=cards.first().locator('header b');await heading.scrollIntoViewIfNeeded();
   await heading.evaluate(el=>el.style.display='none');
   assert.equal(await heading.isVisible(),false);
   assert.equal(await cards.first().getAttribute('data-r794-lens-id'),'SOURCE');
   await heading.evaluate(el=>el.style.removeProperty('display'));
   assert.equal(await heading.innerText(),'SOURCE');
   assert.deepEqual(errors,[]);
   console.log('R795 real React lens rendering PASS: '+width+'px, 12 visible titles and selections, hidden-label negative control');
  }finally{await page.close()}
 }
}finally{try{await browser?.close()}finally{try{await server?.close()}finally{rmSync(dir,{recursive:true,force:true})}}}
