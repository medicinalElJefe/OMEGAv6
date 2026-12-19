import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {readFileSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {evidenceTermsR724} from '../src/groundedIntelligenceR724.mjs';
const server=await createServer({configFile:false,server:{middlewareMode:true},appType:'custom',esbuild:{jsx:'automatic'},optimizeDeps:{noDiscovery:true}});
async function render(entry){
 const component=(await server.ssrLoadModule('/'+entry)).default;
 return renderToStaticMarkup(createElement(component,{onAddress:()=>{}}));
}
try {
const lab=await render('src7/workspaces/GroundedIntelligenceR724.tsx');
assert.match(lab,/data-r724-run[^>]+disabled/);
assert.match(lab,/Enter one to twelve/);
assert.throws(()=>evidenceTermsR724('What did I record?'));
assert.equal(evidenceTermsR724('What did I record about continuity?'),'continuity');
const hybrid=await render('src/OperationalWorkspaceBridge.tsx');
assert.match(hybrid,/gateway-link-help/);
assert.match(hybrid,/disabled="">Audit workspace/);
assert.match(hybrid,/Portable owner computation/);
const root=readFileSync('src7/Omega7Root.tsx','utf8');
assert.match(root,/aria-label="Gateway workspaces"/);
assert.match(root,/onClick=\{\(\)=>open\(route\)\}/);
console.log('Gateway initial panel rendering, input validation and navigation wiring passed.');

} finally {await server.close()}
