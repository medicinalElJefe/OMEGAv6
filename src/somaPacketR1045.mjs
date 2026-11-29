const cl=x=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
export function packetPhase(record){const a=Math.max(0,Number(record?.stateId||1)-1);return Math.floor((a%1728)/144)%12}
export function packetControls(record){const m=record?.metrics||{},C=cl(Number(m.continuity)||0),Phi=cl(Number(m.plasticity)||0),q=cl(Number(m.contradiction)||0),L=cl(Number(m.burden)||0),e=cl(Number(m.evidence??C)||0);return{baseFrequency:Math.round(48+40*cl(.45*C+.55*Phi)),masterGain:Number((.035+.025*e).toFixed(3)),contrast:Number((.25+.65*cl((C+Phi+1-q)/3)).toFixed(2)),clockSeconds:Number((3.5+7.5*cl(.55*L+.45*(1-Phi))).toFixed(1)),C,Phi,q,L,e}}
export function phaseGainShape(k,active,contrast){const dist=Math.min((k-active+12)%12,(active-k+12)%12),base=.018,peak=.09,halo=Math.max(0,1-dist/3);return base*(1-contrast)+(base+peak*halo)*contrast}

// Shared SOMA controls; bounded original PCM sonification, not a WebAudio
// compressor replay or medical/physical evidence. No playback side effects.
export function somaWavR1045(record){
 const controls=packetControls(record),phase=packetPhase(record),sampleRate=22050,seconds=6,frames=sampleRate*seconds,bytes=new Uint8Array(44+frames*4),v=new DataView(bytes.buffer);
 const text=(offset,s)=>{for(let i=0;i<s.length;i++)bytes[offset+i]=s.charCodeAt(i)};
 text(0,'RIFF');v.setUint32(4,bytes.length-8,true);text(8,'WAVE');text(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,sampleRate,true);v.setUint32(28,sampleRate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);text(36,'data');v.setUint32(40,frames*4,true);
 const lanes=Array.from({length:12},(_,k)=>{const pan=Math.sin(k*Math.PI/6)*.62;return {k,frequency:controls.baseFrequency*(1+(k-5.5)*.0025),gain:phaseGainShape(k,phase,controls.contrast),left:Math.sqrt((1-pan)/2),right:Math.sqrt((1+pan)/2)}});
 let peak=0;
 for(let i=0;i<frames;i++){
  const t=i/sampleRate,envelope=Math.min(1,t/.12,(seconds-t)/.18),gain=controls.masterGain*envelope;let left=0,right=0;
  for(const l of lanes){const angle=2*Math.PI*l.frequency*t,s=l.k%3===1?2/Math.PI*Math.asin(Math.sin(angle)):Math.sin(angle);left+=s*l.gain*l.left;right+=s*l.gain*l.right}
  left*=gain;right*=gain;peak=Math.max(peak,Math.abs(left),Math.abs(right));if(peak>1||!Number.isFinite(peak))throw Error('SOMA_PCM_RANGE_INVALID');
  v.setInt16(44+i*4,Math.round(left*32767),true);v.setInt16(46+i*4,Math.round(right*32767),true);
 }
 return {bytes,metadata:{schema:'OMEGA_SOMA_PCM_R1045',address:record.address,stateId:record.stateId,sampleRate,seconds,frames,channels:2,phase,controls,peak,authority:'ORIGINAL_OFFLINE_SONIFICATION_SHARED_SOMA_CONTROLS_NOT_LIVE_AUDIO_REPLAY'}};
}
