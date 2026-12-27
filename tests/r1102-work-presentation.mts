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
const research=OMEGA7_CAPABILITIES.find(c=>c.legacyRoute==='Visual Instrument')!,creation=OMEGA7_CAPABILITIES.find(c=>c.legacyRoute==='Create')!;
assert.equal(research.domain,'EXPLORE');assert.equal(research.label,'Visual Traversal');assert.equal(research.sourceBoundary,'SOURCE_PACKET');
assert.equal(creation.domain,'CREATE');assert.equal(creation.label,'Creation Studio');
assert.equal(groups.find(g=>g.capabilities.includes(research))?.id,'investigate');assert.equal(groups.find(g=>g.capabilities.includes(creation))?.id,'create');
assert(!relatedInstrumentsR1102('Visual Instrument')!.capabilities.includes(creation));
assert(!relatedInstrumentsR1102('Create')!.capabilities.includes(research));
console.log('R1102: all 44 original routes, exact source objects and domain membership conserved across purpose groups');

const {contextForRouteR1102,contextAddressR1102,experienceRoutesR1102,EXPERIENCE_CONTEXTS_R1102}=await import('../src7/experienceContextR1102');
const {YEAR_CORPUS_CAPABILITY_GRAPH_R474}=await import('../src/yearCorpusCapabilityGraphR474');
const {decodeUX20736}=await import('../src/uxAddressAtlasR550');
for(const n of YEAR_CORPUS_CAPABILITY_GRAPH_R474){
 assert(contextForRouteR1102(n.presentationSurface.route).includes(n));
 const i=contextAddressR1102(n.identity.id,'INSPECT'),r=contextAddressR1102(n.identity.id,'OBSERVE',true);
 assert.equal(i.pillar,n.pillar);assert.equal(r.pillar,n.pillar);assert.equal(r.evidence,'RETURNED');
 assert.equal(r.executionProven,false);assert.equal(r.canonicalMutation,false);
 assert.equal(decodeUX20736(i.address).pillar,decodeUX20736(r.address).pillar);
}
for(const e of EXPERIENCE_CONTEXTS_R1102)assert.deepEqual(experienceRoutesR1102(e.id).map(c=>c.legacyRoute),[...e.routes]);
assert.throws(()=>contextAddressR1102('UNREGISTERED','INSPECT'),/UNKNOWN_CONTEXT_ID/);

const {workAvailabilitySectionsR1102}=await import('../src7/workPresentationR1102');
for(const domain of ['ALL',...OMEGA7_DOMAINS]){
 const caps=OMEGA7_CAPABILITIES.filter(c=>domain==='ALL'||c.domain===domain);
 for(const filter of ['ALL','READY','GATED'] as const){
  const sections=workAvailabilitySectionsR1102(caps,filter);
  const expected=caps.filter(c=>filter==='ALL'||(filter==='READY'?c.availability==='READY':c.availability!=='READY'));
  const actual=sections.flatMap(s=>s.groups.flatMap(g=>g.capabilities));
  assert.deepEqual(actual.map(c=>c.legacyRoute).sort(),expected.map(c=>c.legacyRoute).sort());
  assert.equal(new Set(actual.map(c=>c.id)).size,actual.length);
  for(const section of sections){
   const rows=section.groups.flatMap(g=>g.capabilities);
   assert.equal(section.count,rows.length);
   assert(rows.every(c=>section.id==='READY'?c.availability==='READY':c.availability!=='READY'));
  }
 }
}

const altered={...OMEGA7_CAPABILITIES[0],description:'candidate description'};
assert.equal(workGroupsR1102([altered]).flatMap(g=>g.capabilities)[0],altered);
console.log('R1102: availability partitions, all registered routes, and input identity conserved');
