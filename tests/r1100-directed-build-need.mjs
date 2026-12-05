import assert from 'node:assert/strict';
import {inspectBuildNeedR1100,inspectCheckoutBuildNeedR1100} from '../scripts/lib/r1100-directed-build-need.mjs';
const markdown='## A. Runtime\n- [ ] One runtime\n- [ ] Renderer\n';
const files=new Map([
 ['src/runtimeIdentity.ts','import {a} from "./dep"; export const b=a;'],
 ['src/operationalCapabilityRuntimeR45.ts','export const state=1;'],
 ['src/dep.ts','export {b} from "./runtimeIdentity"; import "./missing";']
]);
const tree=new Map([...files.keys()].map(x=>[x,'a'.repeat(40)]));
const input={markdown,state:{r388AdvancedItemIds:[],r388Receipts:[],r388CanonicalAdvancements:[]},tree,read:x=>files.get(x),head:'b'.repeat(40),itemId:'R388-A-01'};
const result=inspectBuildNeedR1100(input);
assert.equal(result.graph.nodes.length,3);
assert(result.graph.missing.some(x=>x.specifier==='./missing'));
assert.equal(result.sourceMutationAuthorized,false);
assert.deepEqual(inspectBuildNeedR1100(input),result);
const limited=inspectBuildNeedR1100({...input,maxDepth:0});
assert(limited.graph.unexamined.includes('src/dep.ts'));
assert.throws(()=>inspectBuildNeedR1100({...input,itemId:'unknown'}),/UNKNOWN_BUILD_NEED/);
const actual=inspectCheckoutBuildNeedR1100(process.cwd(),'R388-B-04');
assert(actual.overview.total>0);
assert(actual.graph.nodes.length>0);
assert.equal(actual.need.id,'R388-B-04');
assert(actual.requiredWorkflows.length>0);
assert.equal(actual.productionAdmission,false);
assert.equal(actual.canonicalAdmission,false);
console.log('Directed build need: deterministic bounded dependency closure and actual checkout inspection verified');
