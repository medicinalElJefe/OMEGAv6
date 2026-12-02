export const CAPABILITY_AVAILABILITY_STATES_R1086=Object.freeze(['READY','AVAILABLE_NOT_CONFIGURED','OPTIONAL_NOT_INSTALLED','DEGRADED','FAILED']);
const local=new Set(['RUNTIME_ACTIVE','SOURCE_ACTIVE','LOCAL_ACTIVE']);
const gated=new Set(['EVIDENCE_GATED','DEVICE_GATED','PROVIDER_GATED']);
export function normalizeCapabilityAvailabilityR1086(reality,observation={}){
 if(!local.has(reality)&&!gated.has(reality)&&!['RESTORATION_DEBT','DONOR_ONLY'].includes(reality))throw Error('UNKNOWN_CAPABILITY_REALITY');
 if(!observation||typeof observation!=='object'||Array.isArray(observation))throw Error('INVALID_CAPABILITY_OBSERVATION');
 for(const k of ['failed','degraded','optional','installed','configured','controlMissing'])if(observation[k]!==undefined&&typeof observation[k]!=='boolean')throw Error('INVALID_CAPABILITY_OBSERVATION:'+k);
 // Reachability and operation proof are distinct. Never turn a provider gate
 // into READY based on a generic healthy worker, local control or route label.
 let state,reason;
 if(observation.failed===true){state='FAILED';reason='OBSERVED_OPERATION_FAILURE'}
 else if(observation.controlMissing===true||observation.degraded===true){state='DEGRADED';reason=observation.controlMissing?'OBSERVED_MISSING_CONTROL':'OBSERVED_DEGRADED_OPERATION'}
 else if(observation.optional===true&&observation.installed===false){state='OPTIONAL_NOT_INSTALLED';reason='EXPLICIT_OPTIONAL_DEPENDENCY_ABSENT'}
 else if(reality==='RESTORATION_DEBT'||reality==='DONOR_ONLY'){state='DEGRADED';reason='CURRENT_IMPLEMENTATION_NOT_PRIMARY'}
 else if(observation.configured===false||observation.installed===false||gated.has(reality)){state='AVAILABLE_NOT_CONFIGURED';reason=gated.has(reality)?'REQUIRED_OPERATION_SPECIFIC_EVIDENCE_NOT_ESTABLISHED':'REQUIRED_CONFIGURATION_NOT_ESTABLISHED'}
 else {state='READY';reason='DECLARED_LOCAL_OR_SOURCE_SCOPE_ONLY'}
 return Object.freeze({state,reason,reality,executionClaimed:false,canonicalMutation:false});
}
