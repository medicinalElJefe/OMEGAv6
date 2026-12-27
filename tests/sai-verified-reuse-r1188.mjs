import assert from 'node:assert/strict';
import {reuseVerifiedRegionR1188,SAI_VERIFIED_REGION_CACHE_LIMIT_R1188,verifiedRegionCacheStatsR1188} from '../src/saiVerifiedRegionCacheR1188.mjs';
import {compactMode188EvidenceScopeR1188,validateMode188EvidenceScopeR1188} from '../src/mode188EvidenceScopeR1188.mjs';
const a={},b={},M='a'.repeat(64),N='b'.repeat(64),D='c'.repeat(64);
const rows=n=>Array.from({length:144},(_,i)=>({i,source:n,nested:{flag:true}}));
let calls=0;const load=async()=>{calls++;return rows(1)};
const [x,y]=await Promise.all([reuseVerifiedRegionR1188(a,M,0,D,load),reuseVerifiedRegionR1188(a,M,0,D,load)]);
assert.equal(calls,1);assert.deepEqual(x,y);x[0].nested.flag=false;assert.equal(y[0].nested.flag,true);
for(let i=0;i<100;i++){let z=await reuseVerifiedRegionR1188(a,M,0,D,load);assert.deepEqual(z,rows(1))}
assert.equal(calls,1);
await reuseVerifiedRegionR1188(a,N,0,D,load);assert.equal(calls,2);
await reuseVerifiedRegionR1188(a,M,0,'d'.repeat(64),load);assert.equal(calls,3);
await reuseVerifiedRegionR1188(b,M,0,D,load);assert.equal(calls,4);
let attempts=0;let bad=()=>{attempts++;throw Error('DIGEST_MISMATCH')};
await assert.rejects(reuseVerifiedRegionR1188(a,M,1,D,bad),/DIGEST_MISMATCH/);
await reuseVerifiedRegionR1188(a,M,1,D,async()=>{attempts++;return rows(2)});assert.equal(attempts,2);
await assert.rejects(reuseVerifiedRegionR1188(a,M,2,D,async()=>[]),/ROW_COUNT/);
let old=calls;
for(let i=10;i<10+SAI_VERIFIED_REGION_CACHE_LIMIT_R1188;i++)await reuseVerifiedRegionR1188(a,M,i,D,load);
await reuseVerifiedRegionR1188(a,M,0,D,load);
assert.equal(calls,old+SAI_VERIFIED_REGION_CACHE_LIMIT_R1188+1);
await assert.rejects(reuseVerifiedRegionR1188(a,'bad',0,D,load),/INPUT/);
const missing=compactMode188EvidenceScopeR1188();assert.equal(missing.status,'NOT_PROVIDED');
const compact=compactMode188EvidenceScopeR1188({status:'CONSISTENT_WITHIN_DECLARED_MODEL',motionStatus:'CONSISTENT_WITHIN_DECLARED_MODEL',maxResidual:0,normalized:[{private:'not exported'}],physicalProof:false,fullCanonProof:false});
assert.equal(Object.hasOwn(compact,'normalized'),false);assert.equal(compact.fullCanonProof,false);
assert.throws(()=>validateMode188EvidenceScopeR1188({...compact,physicalProof:true}),/INVALID/);
assert.throws(()=>validateMode188EvidenceScopeR1188({...missing,maxResidual:0}),/INVALID/);
assert.throws(()=>validateMode188EvidenceScopeR1188({...compact,raw:[1]}),/INVALID/);
console.log(JSON.stringify({sameIdentityRequests:102,verifiedLoads:1,avoidedRepeatedValidations:101,changedManifestMiss:true,changedDigestMiss:true,bindingIsolation:true,failedLoadRetried:true,mutationIsolation:true,eviction:true,evidenceBoundary:true,scope:'mocked loader contract, not deployed timing'}));

// Exercise the actual SAI sourceReader, context compiler and replay path,
// not only the shared-cache helper. Fixture assets are source-shaped only.
const {sourceReader,compileSaiCloudSource,validateSaiCloudPacket}=await import('../src/execution/saiCloudCorpus.js');
const {sourceModeContextR1075,modeContextReturnR1075,replayModeContextR1075}=await import('../src/sourceModeMissionR1075.mjs');
const {createHash}=await import('node:crypto');
const hashText=s=>createHash('sha256').update(s).digest('hex');
const bytes=s=>Buffer.byteLength(s,'utf8');
const f=(i)=>({schema:'OMEGA_RELEASE_MODE_FUSION_R1075',address:i,sourceCount:179,canonCount:62,provenance:{trusted:20,catalog:159,canon:62,gatedContracts:0},consensus:{trusted:.5,catalog:.5,canon:.5,fused:.5,dispersion:.5,agreement:.5,confidence:.5},operator:{canonical:'CARRY',advisory:'CARRY',pressure:{CARRY:1,CONSTRUCT:0,PRUNE:0,TURN:0,ESCALATE:0}},fingerprint:'a1b2c3d4'});
const modes=Array.from({length:20},(_,i)=>['M'+String(i+1).padStart(3,'0'),'EXECUTED_EXACT',.5,[]]);
const metrics={continuity:.5,plasticity:.5,contradiction:.5,burden:.5,scar:.5,evidence:.5,rsc:.5,geometry:.5,stability:.5,decision:'STAY',mode188:'STAY'};
const body=JSON.stringify({schema:'OMEGA_SAI_PROJECTED_REGION_V1',region:0,rows:Array.from({length:144},(_,i)=>({address:i,stateId:i+1,coordinates:[0,0,Math.floor(i/12),i%12],metrics,autoPing:{dataNext:0,previous:0,hourglassMirror:0,mode188Plus:0},motion:.5,modes,modeFusion:f(i),mode188:{sratio:1,decision:'STAY',packetGate:'STAY'},mode188GeometryEvidence:i===0?missing:compact}))});
const manifest={schema:'OMEGA_SAI_PROJECTED_SOURCE_V1',stateCount:20736,regionCount:144,lanesPerRegion:144,catalogCount:179,modeContracts:modes.map((x)=>({id:x[0]})),modeFusionSchema:'OMEGA_RELEASE_MODE_FUSION_R1075',regions:Array.from({length:144},(_,i)=>({region:i,file:'region-'+String(i).padStart(3,'0')+'.json',sha256:hashText(body),bytes:bytes(body)})),sources:{fixture:true},coreR2Min:0,medianR2:0,boundary:'TEST_FIXTURE_NOT_REAL_SOURCE'};
let manifestReads=0,regionReads=0,regionBody=body;
const asset={async fetch(req){const name=new URL(req.url).pathname.split('/').at(-1);if(name==='manifest.json'){manifestReads++;return new Response(JSON.stringify(manifest))}if(name==='region-000.json'){regionReads++;return new Response(regionBody)}return new Response('',{status:404})}};
const first=await sourceReader(asset),second=await sourceReader(asset);const firstRow=await first.row(0),secondRow=await second.row(0);assert.deepEqual(firstRow,secondRow);
firstRow.metrics.continuity=999;assert.equal(secondRow.metrics.continuity,.5);assert.equal(regionReads,2);
const context=await sourceModeContextR1075(second,0);assert.equal(context.mode188GeometryEvidence.status,'NOT_PROVIDED');const output=modeContextReturnR1075(context,0);assert.deepEqual(replayModeContextR1075(output,0),output);
const next=await sourceModeContextR1075(second,1);assert.equal(next.mode188GeometryEvidence.status,'CONSISTENT_WITHIN_DECLARED_MODEL');assert.equal(next.mode188GeometryEvidence.fullCanonProof,false);
assert.throws(()=>modeContextReturnR1075({...next,mode188GeometryEvidence:{...next.mode188GeometryEvidence,physicalProof:true}},1),/INVALID/);
const packet=await compileSaiCloudSource(asset,{kind:'SYNTHESIS',address:0,query:'Compare lens and workbook authority'});assert.equal(packet.center.mode188GeometryEvidence.status,'NOT_PROVIDED');assert(packet.prompt.includes('Mode 188 workbook gate is not geometry reconciliation'));assert.equal(await validateSaiCloudPacket(packet),true);
for(let i=0;i<100;i++){const reader=await sourceReader(asset);assert.equal((await reader.row(i%144)).address,i%144)}
assert.equal(regionReads,103);assert.equal(manifestReads,103);assert.deepEqual(verifiedRegionCacheStatsR1188(asset),{validatedLoads:1,reuseHits:102,entries:1});
// A change in bytes with the SAME manifest must fail, even after warm cache.
regionBody=body+' ';await assert.rejects(compileSaiCloudSource(asset,{kind:'SYNTHESIS',address:0,query:'Inspect stale source'}),/DIGEST_MISMATCH/);regionBody=body;
manifest.boundary='NEW_RELEASE_FIXTURE';
const nextRelease=await sourceReader(asset);await nextRelease.row(0);assert.equal(regionReads,105);
manifest.boundary='CORRUPTED_RELEASE_FIXTURE';regionBody=body.replace('\"continuity\":0.5','\"continuity\":0.6');
const corrupt=await sourceReader(asset);await assert.rejects(corrupt.row(0),/DIGEST_MISMATCH/);
regionBody=body;await corrupt.row(0);assert.equal(regionReads,107);
console.log(JSON.stringify({actualSourceReader:true,repeatedReaderRequests:103,freshRegionReads:103,unchangedReleaseParsedValidations:1,sameManifestTamperRejected:true,actualModeContext:true,actualSaiPromptValidation:true,releaseChangeMiss:true,corruptRegionRejectedAndRetried:true,manifestReads,regionReads,privateRawObservationsExported:false}));
