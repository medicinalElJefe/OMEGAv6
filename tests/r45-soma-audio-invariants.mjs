import fs from 'node:fs';
import assert from 'node:assert/strict';
import {packetPhase,packetControls,phaseGainShape,somaWavR1045} from '../src/somaPacketR1045.mjs';
import {coordinatesR881} from '../src/system/creationCanonR881.mjs';
import {compileTempleSomaPresetR784,validateTempleSomaPresetR784,parseTempleSomaPresetR784,TEMPLE_ROOMS_R784} from '../src/templeSomaPresetR784.js';
const audio=fs.readFileSync('src/SomaAudioEngine.tsx','utf8'),atlas=fs.readFileSync('src/systemAtlasRuntime.ts','utf8'),ui=fs.readFileSync('src/SystemAtlasControl.tsx','utf8'),css=fs.readFileSync('src/somaAudio.css','utf8');
const must=(x,m)=>{if(!x)throw new Error(m)};
for(const token of ['Echo-Chamber / SOMA Audio Engine','PHASE_COHERENT_AUDIO','LOCAL_ACTIVE','12 discrete phase lanes','sonification only'])must(atlas.includes(token),`S17 runtime truth missing: ${token}`);
for(const token of ['window.AudioContext','webkitAudioContext','createDynamicsCompressor','threshold.value=-28','ratio.value=12','createOscillator','createGain','createStereoPanner','1+(lane.k-5.5)*.0025','Math.sin(lane.phi)*.72','phaseGainShape','12 lanes → compressor → master','explicit user gesture','not measured frequencies'])must(audio.includes(token),`SOMA donor behavior missing: ${token}`);
for(const token of ["['α','Alpha seed']","['Base','Yellow carrier']","['011','+π/2 construct']","['01-1','−π/2 prune']","['Ω','Integrate']"])must(audio.includes(token),`SOMA phase lane missing: ${token}`);
// The production WebAudio path and offline export share one numerical source.
must(audio.includes("import {packetPhase,packetControls,phaseGainShape} from './somaPacketR1045.mjs'"),'SOMA must use shared packet functions');
must(audio.includes('packetP=useMemo(()=>packetPhase(record),[record])')&&audio.includes('packet=useMemo(()=>packetControls(record),[record])'),'live audio must derive controls from the shared packet');
const offline=fs.readFileSync('src/somaPacketR1045.mjs','utf8');
must(offline.includes('const controls=packetControls(record),phase=packetPhase(record)'),'offline audio must use the same source packet');
const counts=Array(12).fill(0);
for(let address=0;address<20736;address++){
 const phase=packetPhase({address,stateId:address+1});
 assert.equal(phase,coordinatesR881(address).p-1,'canonical phase identity at '+address);
 counts[phase]++;
}
assert.deepEqual(counts,Array(12).fill(1728));
const soundRecord={address:145,stateId:146,metrics:{continuity:.8,plasticity:.6,contradiction:.1,burden:.4,evidence:.6}};
assert.deepEqual(packetControls(soundRecord),{baseFrequency:76,masterGain:.05,contrast:.75,clockSeconds:6.5,C:.8,Phi:.6,q:.1,L:.4,e:.6});
for(let k=0;k<12;k++)assert.ok(phaseGainShape(k,k,.75)>phaseGainShape((k+6)%12,k,.75));
const wav=somaWavR1045(soundRecord),view=new DataView(wav.bytes.buffer,wav.bytes.byteOffset,wav.bytes.byteLength);
assert.equal(new TextDecoder().decode(wav.bytes.subarray(0,4)),'RIFF');
assert.equal(new TextDecoder().decode(wav.bytes.subarray(8,12)),'WAVE');
assert.equal(view.getUint16(22,true),2);
assert.equal(view.getUint32(24,true),22050);
assert.equal(view.getUint32(40,true),132300*4);
assert.equal(wav.metadata.phase,1);
assert.deepEqual(wav.metadata.controls,packetControls(soundRecord));
assert.ok(wav.metadata.peak>0&&wav.metadata.peak<=1);
must(audio.includes('setSyncPacket(false)'),'manual audio controls must explicitly leave packet-follow mode');
must(audio.includes('packet drives audible parameters; audio never changes canon state'),'audio authority boundary missing');
must(ui.includes("cell.family.id==='S17'&&current?.successor==='LOCAL_ACTIVE'"),'System Atlas must mount executable S17 only when the current successor ledger says LOCAL_ACTIVE');
must(ui.includes("const currentExecutable=new Set(['WEB_ACTIVE','SOURCE_ACTIVE','LOCAL_ACTIVE'])"),'System Atlas must preserve the shared current-successor execution whitelist');
must(ui.includes('<SomaAudioEngine record={record}/>'),'S17 engine not mounted in System Atlas');
must(ui.includes('V24 INVENTORY-ALIGNED SOFTWARE UNIVERSE'),'System Atlas must retain V24 lineage markers as predecessor evidence');
must(ui.includes('OMEGA_SYSTEM_ATLAS_V24_TRUTH.json'),'V24 predecessor receipt marker missing');
must(css.includes('@media(max-width:700px)'),'S17 mobile containment missing');
must(!audio.includes('@appdeploy/client')&&!ui.includes('@appdeploy/client'),'AppDeploy runtime dependency regression');

const templeUi=fs.readFileSync('src/CorpusAdapterWorkbenchR473.tsx','utf8');
const valid=compileTempleSomaPresetR784({room:'Ocean',step:7,breath:6.5,minutes:10});
assert.equal(valid.schema,'OMEGA_TEMPLE_SOMA_PRESET_R473');
assert.equal(valid.journeyStep,7);
assert.equal(valid.activePhase,6);
assert.equal(valid.baseFrequency,188);
assert.equal(valid.clockSeconds,6.5);
assert.equal(valid.autoStopMinutes,10);
assert.equal(valid.canonicalMutation,false);
assert.equal(TEMPLE_ROOMS_R784.length,8);
assert.deepEqual(parseTempleSomaPresetR784(JSON.stringify(valid)),valid);
assert.deepEqual(validateTempleSomaPresetR784(valid),valid);
assert.throws(()=>validateTempleSomaPresetR784({...valid,canonicalMutation:true}),/cannot mutate/);
assert.throws(()=>validateTempleSomaPresetR784({...valid,room:'Unknown'}),/Unknown Temple room/);
assert.throws(()=>validateTempleSomaPresetR784({...valid,journeyStep:8}),/disagree/);
assert.throws(()=>validateTempleSomaPresetR784({...valid,activePhase:6.5}),/contract/);
assert.throws(()=>validateTempleSomaPresetR784({...valid,baseFrequency:Infinity}),/contract/);
assert.throws(()=>validateTempleSomaPresetR784({...valid,baseFrequency:187}),/contract/);
assert.throws(()=>parseTempleSomaPresetR784(JSON.stringify({...valid,baseFrequency:36})),/contract/);
assert.throws(()=>validateTempleSomaPresetR784({...valid,clockSeconds:NaN}),/contract/);
assert.throws(()=>validateTempleSomaPresetR784({...valid,clockSeconds:12.2}),/contract/);
assert.throws(()=>validateTempleSomaPresetR784({...valid,autoStopMinutes:0}),/contract/);
assert.throws(()=>validateTempleSomaPresetR784({...valid,autoStopMinutes:31}),/contract/);
assert.throws(()=>compileTempleSomaPresetR784({room:'Ocean',step:13,breath:6,minutes:10}),/contract/);
assert.throws(()=>parseTempleSomaPresetR784('{'),/Invalid Temple JSON/);
assert.throws(()=>parseTempleSomaPresetR784(' '.repeat(4097)),/Bounded/);
must(templeUi.includes('compileTempleSomaPresetR784({room,step,breath,minutes})'),'Temple UI must validate before storage/event dispatch');
must(audio.includes('validateTempleSomaPresetR784(raw)'),'SOMA must validate all persisted/event preset values');
must(audio.includes('parseTempleSomaPresetR784(raw)'),'SOMA must validate persisted JSON before use');
must(audio.includes('if(!await start())return;const sequenceEpoch=startEpoch.current;if(!audio.current)return;stopTimer();setSequencing(true)'),'failed Web Audio start must not present fake-running sequence');
const epochGuards=audio.match(/if\(sequenceEpoch!==startEpoch\.current\)\{stopTimer\(\);return\}/g)||[];
assert.equal(epochGuards.length,2,'both initial and effect-restarted sequence timers must reject invalidated startup generations');
assert.ok(audio.includes('if(!sequencing||!audio.current)return;const sequenceEpoch=startEpoch.current'),'effect must not create a phase clock without an active audio context');
must(audio.includes('explicit Start still required'),'a preset must never auto-play');
for(const token of ['catch(e){if(epoch!==startEpoch.current)return false;stopTimer();setSequencing(false);setRunning(false);clearSafetySession()','lane.osc.stop()','audio.current=null;master.current=null;compressor.current=null','failedContext.close().catch(()=>{})'])must(audio.includes(token),`failed Web Audio start must release graph and reset false-running state: ${token}`);

for(const token of ['let pendingOsc:OscillatorNode|null=null','pendingOsc=osc','pendingOsc=null','void ctx.close().catch(()=>{});throw error'])must(audio.includes(token),`partial Web Audio initialization must release all started lanes and close context: ${token}`);
// Assert the stop operations independently of adjacent disconnect cleanup.
const partialCleanup=audio.split('const initAudio=async()=>{')[1]?.split('const start=async()=>')[0]?.split('catch(error){')[1];
assert.ok(partialCleanup,'partial initializer failure handler must exist');
for(const pattern of [/if\(pendingOsc\)\s*\{\s*try\s*\{\s*pendingOsc\.stop\(\)/,/for\(const lane of built\)\s*\{\s*try\s*\{\s*lane\.osc\.stop\(\)/])
 assert.match(partialCleanup,pattern,'partial initialization must stop pending and previously started oscillators');

// A partial oscillator-construction failure must disconnect every previously connected lane.
const partialInit=audio.split('const initAudio=async()=>{')[1]?.split('const start=async()=>')[0];
assert.ok(partialInit,'Web Audio initializer must exist');
for(const token of ['pendingOsc.disconnect()','lane.osc.disconnect()','lane.gain.disconnect()','lane.pan.disconnect()'])
 must(partialInit.includes(token),'partial audio initialization must disconnect: '+token);

// Partial initialization must also disconnect the compressor and output, including when lane construction fails after graph connection.
for(const token of ['let comp:DynamicsCompressorNode|null=null,out:GainNode|null=null','try{comp?.disconnect()}catch{}','try{out?.disconnect()}catch{}'])
 must(partialInit.includes(token),'partial initialization must release compressor/output: '+token);

// R785: Stop and safety deadline must release actual oscillator resources, not merely mute them.
const stopBody=audio.split('const stop=()=>{')[1]?.split('const toggleSequence=')[0];
assert.ok(stopBody,'SOMA Stop handler must exist');
for(const token of ['lane.osc.stop()','lane.osc.disconnect()','lane.gain.disconnect()','lane.pan.disconnect()','lanes.current=[]','audio.current=null','ctx.close().catch(()=>{})','setRunning(false)'])
 must(stopBody.includes(token),'Stop must release Web Audio graph: '+token);
assert.ok(audio.includes('if(remaining<=0){stop();'),'safety timeout must use complete Stop cleanup');

// A stale rejected resume must not tear down a newer user-started audio graph.
assert.ok(audio.includes('catch(e){if(epoch!==startEpoch.current)return false;stopTimer()'),'stale rejected resume must not clear the newer session');

// Each Start takes exclusive generation authority: a second Start supersedes a pending resume.\n// A delayed AudioContext.resume() must never revive audio after an explicit Stop.
for(const token of ['startEpoch=useRef(0)','const epoch=++startEpoch.current','if(epoch!==startEpoch.current||audio.current!==ctx)return false','const stop=()=>{startEpoch.current++'])
 must(audio.includes(token),'late Web Audio resume cancellation missing: '+token);

// Unmount must invalidate a pending resume and release the entire graph without a state update.
const unmountBody=audio.split('useEffect(()=>()=>{startEpoch.current++')[1]?.split('},[]);')[0];
assert.ok(unmountBody,'unmount must invalidate in-flight starts');
for(const token of ['stopTimer()','stopSessionTimer()','audio.current=null','lane.osc.stop()','lane.osc.disconnect()','lane.gain.disconnect()','lane.pan.disconnect()','master.current=null','compressor.current=null','ctx.close().catch(()=>{})'])
 must(unmountBody.includes(token),'unmount must release graph: '+token);

console.log('R45/R168 SOMA AUDIO PASS · 12 packet-bound lanes · current LOCAL_ACTIVE successor gate · local WebAudio · compressor/master safety · predecessor evidence retained · no authority mutation');
