import assert from 'node:assert/strict';

// Use the same bounded transport as the full R446 menu traversal.
export async function proveToolAdvice(page,label){
 const nav=page.getByRole('navigation',{name:'Gateway workspaces'});
 const host=page.locator('.o7-native-host');
 const panel=page.locator('#gateway-tool-advice');
 const chat=[];
 const watch=req=>{if(['/api/chat','/api/route-preview'].includes(new URL(req.url()).pathname))chat.push(req.url())};
 page.on('request',watch);
 try{
  await nav.getByRole('button',{name:'Ask Gateway',exact:true}).click();
  const composer=host.locator('.o7-command-compose textarea');
  await composer.waitFor({state:'visible'});
  await host.getByRole('checkbox',{name:'Save my draft in this browser'}).uncheck();
  await composer.fill('Connect my phone');
  await host.getByRole('button',{name:'Find tools for this draft'}).click();
  await panel.getByRole('button',{name:/Computer & Device Link/}).click();
  await page.locator('[data-native-host-route="Hybrid Link"] .o7-native-workspace').waitFor({state:'visible'});
  await host.getByRole('button',{name:'Rate this panel or find another'}).click();
  await panel.getByRole('button',{name:'Helpful',exact:true}).click();
  await panel.getByText('Saved Computer & Device Link for Develop.',{exact:true}).waitFor();
  const saved=await page.evaluate(()=>[localStorage.getItem('omega.b015.chatDraft.v1'),JSON.parse(localStorage.getItem('gateway.panel.feedback.v1'))]);
  assert.deepEqual(saved,[null,[['Develop','Hybrid Link',true,null]]]);
  assert.deepEqual(chat,[]);
  await panel.locator('summary').click();
  await panel.getByRole('button',{name:'Undo last rating'}).click();
  await panel.getByText('Last rating removed.',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('gateway.panel.feedback.v1')),null);
  await panel.getByRole('button',{name:'Close suggestions'}).click();
  await panel.waitFor({state:'detached'});
  console.log('Gateway tool matching, panel navigation, draft opt-out and rating undo passed on '+label);
 }finally{page.off('request',watch)}
}
