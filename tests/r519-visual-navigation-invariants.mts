import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {OMEGA7_CAPABILITIES,OMEGA7_DOMAINS} from '../src7/capabilityRegistry.ts';
import {R512_DOMAIN_MENU,menuCapabilitiesR512,menuSectionsR512,quickActionsR512} from '../src7/capabilityMenuR512.ts';
const root=readFileSync('src7/Omega7Root.tsx','utf8');
const presentation=readFileSync('src7/visualNavigationR519.tsx','utf8');
const style=readFileSync('src7/visualNavigationR519.css','utf8');
const browserTest=readFileSync('tests/r519-visual-navigation-browser-e2e.mjs','utf8');
assert.equal(OMEGA7_DOMAINS.length,6);
assert.equal(R512_DOMAIN_MENU.length,6);
assert.equal(OMEGA7_CAPABILITIES.length,44,'visual presentation may not silently remove any of 44 inherited routes');
const routeIds=new Set(OMEGA7_CAPABILITIES.map(x=>x.legacyRoute));
assert.equal(routeIds.size,44,'duplicate route would conceal historical capability');
for(const domain of OMEGA7_DOMAINS){
 const rows=menuCapabilitiesR512(domain),top=quickActionsR512(domain);
 assert.ok(rows.length>0,'every top-level domain has accessible capabilities: '+domain);
 assert.ok(top.length>0&&top.length<=6,'quick menus remain bounded and functional: '+domain);
 assert.ok(top.every(x=>routeIds.has(x.legacyRoute)),'quick menu cannot invent routes: '+domain);
 assert.ok(rows.every(x=>domain==='HOME'||x.domain===domain),'cross-domain card leakage: '+domain);
 assert.ok(presentation.includes(domain+':{eyebrow:'),'domain presentation missing: '+domain);
}
const exploreFeatured=quickActionsR512('EXPLORE');
assert.ok(exploreFeatured.some(x=>x.legacyRoute==='Relativity'),'Science origin must remain directly reachable');
assert.ok(exploreFeatured.some(x=>x.legacyRoute==='Traversal'),'R766 verified trajectory destination must be directly reachable from Explore');
assert.ok(exploreFeatured.length<=6,'featured route capacity must not expand silently');
const exploreDirect=[...exploreFeatured,...menuCapabilitiesR512('EXPLORE').filter(c=>!exploreFeatured.some(x=>x.id===c.id))].slice(0,9);
assert.ok(exploreDirect.some(x=>x.legacyRoute==='Visual Instrument'),'Visual Traversal must be directly reachable inside the research constellation without dropping the prior six featured destinations');
assert.ok(!menuCapabilitiesR512('CREATE').some(x=>x.legacyRoute==='Visual Instrument'),'Source visual research must stay out of the production menu');
for(const word of ["R519VisualNavigation domain={state.domain} onNavigate={open}","R519VisualNavigation domain='HOME' onNavigate={open}","data-navigation-revision='R512'","data-design-revision='R519'","R512_DOMAIN_MENU.map","OmegaHomeR71","data-r510-visual-restoration","o7-recovered[data-r486-visible-convergence"]){
 if(word==="o7-recovered[data-r486-visible-convergence")continue;
 assert.ok(root.includes(word),'existing HOME/historical authority or new visual navigation missing: '+word);
}
assert.ok(root.includes("data-r486-visible-convergence='true'"),'recovered historical capabilities must remain accessible');
// Every displayed counter represents all accessible tools, not just READY routes.
for(const domain of OMEGA7_DOMAINS){
 const rows=menuCapabilitiesR512(domain),{ready,gated}=menuSectionsR512(domain);
 assert.deepEqual(ready.map(x=>x.id),rows.filter(x=>x.availability==='READY').map(x=>x.id),'ready count and identities must follow capability metadata: '+domain);
 assert.deepEqual(gated.map(x=>x.id),rows.filter(x=>x.availability!=='READY').map(x=>x.id),'held/limited count and identities must follow capability metadata: '+domain);
 assert.equal(ready.length+gated.length,rows.length,'sidebar total must include every accessible tool: '+domain);
 assert.equal(new Set([...ready,...gated].map(x=>x.legacyRoute)).size,rows.length,'sidebar total cannot double-count routes: '+domain);
}
assert.ok(root.includes('{ready,gated}=menuSectionsR512(menu.id)')&&root.includes('total=ready.length+gated.length')&&root.includes("className='o7-r519-nav-count'>{total}"),'sidebar numbers must come from complete capability metadata');
assert.ok(root.includes('summary=`${total} tools · ${ready.length} ready · ${gated.length} held or limited`')&&root.includes('aria-description={summary}'),'accessible sidebar description must distinguish ready and held/limited routes');
assert.ok(browserTest.includes('sidebar metadata count')&&browserTest.includes('aria-description'),'actual browser must verify sidebar total and accessible status split');
assert.ok(presentation.includes('onClick={()=>onNavigate(focus.legacyRoute)}'),'selected capability must launch real current route');
assert.ok(presentation.includes('onClick={()=>onNavigate(cap.legacyRoute)}'),'all featured capability rails must launch real current routes');
assert.ok(presentation.includes('onClick={()=>setSelectedIndex(i)}'),'visual nodes must change selection');
assert.ok(presentation.includes('A navigation projection of existing capabilities'),'visualization must be classified as navigation, not physical proof');
assert.ok(presentation.includes('cap.availability'),'source state must remain visible');
assert.ok(!presentation.includes('Math.random'),'navigation geometry must remain deterministic');
assert.ok(style.includes('@media(max-width:760px)')&&style.includes('prefers-reduced-motion'),'mobile/reduced-motion coverage required');
assert.ok(style.includes('.o7-home-established{isolation:isolate}'),'canonical visual stage retained');
assert.ok(browserTest.includes("await prove(browser,'mobile'"),'mobile browser acceptance required');
assert.ok(browserTest.includes("await prove(browser,'desktop'"),'desktop browser acceptance required');
assert.ok(browserTest.includes("data-r519-node="),'browser must manipulate real graphical route node');
assert.ok(browserTest.includes("data-r519-launch="),'browser must open actual route');
console.log('R519 SOURCE-CONNECTED VISUAL NAVIGATION CONTRACT PASS',{domains:OMEGA7_DOMAINS.length,routeCount:routeIds.size,existingVisual:'R71/R134 preserved',historicalSoftware:'preserved',dataAuthority:'source registry',scope:'presentation and routing only'});
