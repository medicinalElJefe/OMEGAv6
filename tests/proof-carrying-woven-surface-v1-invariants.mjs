import assert from'node:assert/strict';
import fs from'node:fs';

const surface=fs.readFileSync('src/OmegaProofCarryingWovenDynamics.tsx','utf8');
const suite=fs.readFileSync('src/OmegaSpecialistSuite.tsx','utf8');
const convergence=fs.readFileSync('src/OmegaConvergenceSurfaceR416.tsx','utf8');
const css=fs.readFileSync('src/proofCarryingWovenDynamics.css','utf8');
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));

for(const token of[
 'OMEGA_PROOF_CARRYING_WOVEN_DYNAMICS_v1',
 'executeProofCarryingWovenStepV1',
 'compileRscLoopReceiptV1',
 'runQubitThroughUnifiedKernelV1',
 'runR349PacketThroughUnifiedKernelV1',
 'UNIFIED KERNEL',
 'Equivalence → transport → residual → recovery → proof',
 'Eight promotion gates',
 'Relational Skin Calculus receipt',
 'Standard quantum mechanics specialization only',
 'no score can override a failed proof gate',
])assert.ok(surface.includes(token),`PCWD surface missing ${token}`);

assert.ok(suite.includes("import OmegaProofCarryingWovenDynamics from './OmegaProofCarryingWovenDynamics';"));
assert.ok(convergence.includes('<OmegaProofCarryingWovenDynamics address={address}/>'),'Convergence must expose the full PCWD proof surface');
assert.ok(suite.includes('<OmegaProofCarryingWovenDynamics address={address} compact/>'),'Evidence & Proof must expose compact PCWD receipt status');

for(const token of['.pcwd-pipeline','.pcwd-gates','.pcwd-rsc','@media(max-width:560px)'])assert.ok(css.includes(token),`PCWD responsive presentation missing ${token}`);
assert.equal(/physical law established|new physics proved|physical dimensions claimed/i.test(surface),false);
assert.ok(String(pkg.scripts?.check||'').includes('npm run test:pcwd'),'canonical check must include PCWD proof suite');
assert.ok(String(pkg.scripts?.['test:pcwd']||'').includes('proof-carrying-convergence-bridge-v1-invariants.mts'),'PCWD suite must include R356 bridge proof');

// R313: a route can be mounted before its asynchronously compiled proof disclosure.
for(const token of ["compiled?.requestedAddress===address?compiled:null","failure?.address===address?failure.message:''","setState(null)","requestedAddress:address,packet:step.packet","if(!disposed)setState","if(!disposed)setError","data-pcwd-compile-state={compileState}","aria-busy={compileState==='COMPILING'}"])assert.ok(surface.includes(token),'PCWD current-address readiness missing '+token);
const disclosure=fs.readFileSync('tests/r313-panel-disclosure-browser-e2e.mjs','utf8');
const start=disclosure.indexOf("const pcwd=[...surface.querySelectorAll('[data-pcwd-compile-state]')];"),end=disclosure.indexOf('\n  },route,{timeout:30000})',start);
assert.ok(start>=0&&end>start);
const ready=new Function('surface','name',disclosure.slice(start,end));
const fixture=(state,busy,hasDisclosure)=>({getAttribute:key=>key==='data-pcwd-compile-state'?state:key==='aria-busy'?busy:null,querySelector:()=>hasDisclosure?{}:null});
const route=(nodes,name='Convergence')=>Boolean(ready({querySelectorAll:()=>nodes},name));
assert.equal(route([]),false,'missing expected panel cannot authorize census');
assert.equal(route([fixture('COMPILING','true',false)]),false);
assert.equal(route([fixture('ERROR','false',false)]),false);
assert.equal(route([fixture('READY','false',false)]),false,'ready marker without actual disclosure cannot authorize census');
assert.equal(route([fixture('READY','true',true)]),false);
assert.equal(route([fixture('READY','false',true),fixture('READY','false',true)]),false);
assert.equal(route([fixture('READY','false',true)]),true);
assert.equal(route([],'Workspace'),true);
assert.equal(route([fixture('COMPILING','true',false)],'Workspace'),false);
console.log('PCWD ASYNC DISCLOSURE READINESS PASS · source-bound current address · missing, compiling, error, absent disclosure and duplicate refusal');

console.log('PCWD SURFACE PASS · Convergence + Evidence & Proof mounts · seven-stage pipeline · eight gates · RSC receipt · bounded quantum specialization disclosure · responsive containment');
