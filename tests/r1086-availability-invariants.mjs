import assert from 'node:assert/strict';
import {normalizeCapabilityAvailabilityR1086 as normalize,CAPABILITY_AVAILABILITY_STATES_R1086 as states} from '../src/system/capabilityAvailabilityR1086.mjs';
for(const r of ['RUNTIME_ACTIVE','SOURCE_ACTIVE','LOCAL_ACTIVE'])assert.equal(normalize(r).state,'READY');
for(const r of ['EVIDENCE_GATED','DEVICE_GATED','PROVIDER_GATED']){assert.equal(normalize(r).state,'AVAILABLE_NOT_CONFIGURED');assert.equal(normalize(r,{configured:true}).state,'AVAILABLE_NOT_CONFIGURED')}
for(const r of ['RESTORATION_DEBT','DONOR_ONLY'])assert.equal(normalize(r).state,'DEGRADED');
assert.equal(normalize('SOURCE_ACTIVE',{optional:true,installed:false}).state,'OPTIONAL_NOT_INSTALLED');
assert.equal(normalize('SOURCE_ACTIVE',{controlMissing:true}).state,'DEGRADED');
assert.equal(normalize('PROVIDER_GATED',{failed:true}).state,'FAILED');
assert.equal(normalize('SOURCE_ACTIVE',{configured:false}).state,'AVAILABLE_NOT_CONFIGURED');
assert.equal(normalize('SOURCE_ACTIVE',{failed:true,degraded:true}).state,'FAILED');
assert.throws(()=>normalize('UNKNOWN'),/UNKNOWN/);assert.throws(()=>normalize('LOCAL_ACTIVE',{failed:'yes'}),/INVALID/);
for(const r of ['RUNTIME_ACTIVE','SOURCE_ACTIVE','LOCAL_ACTIVE','EVIDENCE_GATED','DEVICE_GATED','PROVIDER_GATED','RESTORATION_DEBT','DONOR_ONLY']){const a=normalize(r);assert(states.includes(a.state));assert.equal(a.executionClaimed,false);assert.equal(a.canonicalMutation,false)}
console.log('R1086 capability availability: exact reality mapping, current control degradation and no authority promotion PASS');

const fs=await import('node:fs');
const pkg1086=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url),'utf8'));
const lock1086=JSON.parse(fs.readFileSync(new URL('../package-lock.json',import.meta.url),'utf8'));
assert.equal(pkg1086.overrides.ws,'8.23.4');
const wsRows1086=Object.entries(lock1086.packages).filter(([p])=>p.endsWith('/ws'));assert(wsRows1086.length>0,'ws lock pin must exist');
for(const [path,row] of wsRows1086){assert.equal(row.version,'8.23.4',path);assert.equal(row.integrity,'sha512-fCvBW950sCPQdxt9hnxMvBNfEuoVX+yoX47AfFV1lrNkH2UVa51ek9M44MbNYqJ8yL6akB3JNdzSYGjeDv3DMw==',path)}
console.log('R1086 locked ws security correction present; npm audit independently required.');

await import('./r1086-renderer-frame-invariants.mjs');
