import {YEAR_CORPUS_CAPABILITY_GRAPH_R474} from '../src/yearCorpusCapabilityGraphR474';
import {UX20736_PILLARS,UX20736_STAGES,UX20736_INTERACTIONS,UX20736_EVIDENCE,encodeUX20736,inspectUX20736} from '../src/uxAddressAtlasR550';
import {OMEGA_EXPERIENCES_R257} from '../src/omegaExperienceShellR257';
import {R534_EXECUTABLE_BINDING_IDS} from '../src/accumulativeCapabilityExecutionR534';
import {OMEGA7_CAPABILITIES} from './capabilityRegistry';
export const EXPERIENCE_CONTEXTS_R1102=OMEGA_EXPERIENCES_R257;
export function contextForRouteR1102(route:string){
 return YEAR_CORPUS_CAPABILITY_GRAPH_R474.filter(n=>n.presentationSurface.route===route);
}
export function contextAddressR1102(id:string,activity:'INSPECT'|'SELECT'|'EXECUTE'|'OBSERVE',returned=false){
 const n=YEAR_CORPUS_CAPABILITY_GRAPH_R474.find(n=>n.identity.id===id);
 if(!n)throw Error('UNKNOWN_CONTEXT_ID');
 const stage=UX20736_STAGES.indexOf(activity),interaction=UX20736_INTERACTIONS.indexOf(activity==='INSPECT'?'DETAIL':activity==='SELECT'?'NAVIGATE':activity==='EXECUTE'?'CONTROL':'RESULT');
 const evidence=UX20736_EVIDENCE.indexOf(returned&&activity==='OBSERVE'?'RETURNED':R534_EXECUTABLE_BINDING_IDS.includes(id)?'EXECUTOR_BOUND':n.currentExecutor.routable?'ROUTE_LISTED':'SOURCE_LISTED');
 return inspectUX20736(encodeUX20736({pillar:UX20736_PILLARS.indexOf(n.pillar),stage,interaction,evidence}));
}
export function experienceRoutesR1102(id:string){
 const e=EXPERIENCE_CONTEXTS_R1102.find(x=>x.id===id);
 if(!e)return [];
 return e.routes.flatMap(r=>OMEGA7_CAPABILITIES.filter(c=>c.legacyRoute===r));
}
