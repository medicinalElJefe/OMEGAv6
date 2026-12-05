import assert from 'node:assert/strict';
import {OMEGA7_CAPABILITIES,OMEGA7_DOMAINS} from '../src7/capabilityRegistry';
import {WORK_FLOWS_R1102,workGroupsR1102,relatedInstrumentsR1102,capabilityAccessLabelR1102} from '../src7/workPresentationR1102';
const groups=workGroupsR1102(OMEGA7_CAPABILITIES),routes=groups.flatMap(g=>g.capabilities.map(c=>c.legacyRoute));
assert.equal(routes.length,44);assert.equal(new Set(routes).size,44);
assert.equal(groups.length,WORK_FLOWS_R1102.length);
assert.deepEqual([...routes].sort(),OMEGA7_CAPABILITIES.map(c=>c.legacyRoute).sort());
for(const cap of OMEGA7_CAPABILITIES){
 const related=relatedInstrumentsR1102(cap.legacyRoute);
 assert(related);assert(related.capabilities.every(c=>c!==cap&&OMEGA7_CAPABILITIES.includes(c)));
 assert(capabilityAccessLabelR1102(cap));
 assert(groups.flatMap(g=>g.capabilities).includes(cap));
}
for(const domain of OMEGA7_DOMAINS){
 const caps=OMEGA7_CAPABILITIES.filter(c=>c.domain===domain);
 assert.deepEqual(workGroupsR1102(caps).flatMap(g=>g.capabilities.map(c=>c.legacyRoute)).sort(),caps.map(c=>c.legacyRoute).sort());
}
assert.equal(relatedInstrumentsR1102('UNREGISTERED'),null);
console.log('R1102: all 44 original routes, exact source objects and domain membership conserved across purpose groups');
