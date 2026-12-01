import {addressCount,translate,partitionAddress,signedResidual,algebraIdentity,cycleProof,coupledCoverage,SDR_SIZE} from './structuralDynamicRelativity.mjs';
import {byteReceiptR881,dodecaShellPointR988} from './creationCanonR881.mjs';
export function structuralDynamicFrame({origin=0,depth=4,step=37,index=0,factors=[2,2,3],count=144,view='SPHERE',channel='TRAVERSAL'}={}){
 if(!Number.isSafeInteger(count)||count<1||count>512||!['SPHERE','DODECAHEDRON','TESSELLATION','SPIRAL','VECTOR'].includes(view)||!['TRAVERSAL','STRUCTURE','PHASE','RESIDUAL'].includes(channel))throw Error('FRAME_OPTIONS_INVALID');
 const n=addressCount(depth);
 if(!Number.isSafeInteger(index)||index<0)throw Error('FRAME_INDEX_INVALID');
 const samples=Array.from({length:count},(_,i)=>{
  const tick=index+i,a=translate(origin,step,tick,depth),b=translate(origin,73,tick,depth),p=partitionAddress(a,depth,factors),residual=signedResidual(a,b,depth);
  const fraction=Number(BigInt(a)*1000000000n/n)/1e9,phase=Number(BigInt(residual)*1000000000n/n)/1e9;
  const shell=(p.digits[1]??p.digits[0])+1,angle=2*Math.PI*fraction,z=2*fraction-1,rad=Math.sqrt(Math.max(0,1-z*z))*shell/12;
  let x,y;
  if(view==='DODECAHEDRON'){const d=dodecaShellPointR988(Number(BigInt(a)*20736n/n));x=d.x+.35*d.z;y=d.y-.2*d.z}
  else if(view==='TESSELLATION'){const d=p.digits,cols=12**Math.min(2,depth),q=Number(BigInt(a)*BigInt(cols*cols)/n);x=(q%cols)/cols*2-1;y=Math.floor(q/cols)/cols*2-1}
  else if(view==='SPIRAL'){const th=angle*12+phase*Math.PI*2+shell*Math.PI/12;const rr=.1+.85*fraction;x=rr*Math.cos(th);y=rr*Math.sin(th)}
  else{x=rad*Math.cos(angle);y=rad*Math.sin(angle)+.3*z*shell/12}
  return {tick,address:a,reference:b,partition:p.digits,subdigits:p.subdigits,shell,phase,residual,x,y,dx:Math.cos(angle+phase*2*Math.PI)*phase,dy:Math.sin(angle+phase*2*Math.PI)*phase};
 });
 return {schema:'OMEGA_SDR_FRAME_PACKET_V1',view,channel,origin:String(origin),depth,step:String(step),index,factors:[...factors],samples,identity:algebraIdentity(origin,depth),cycle:cycleProof(step,depth),coverage:coupledCoverage(37,73,4,depth),authority:'FORMAL_ADDRESS_PROJECTION_NOT_PHYSICAL_SPACE',canonicalMutation:false};
}
export function replayStructuralDynamicFrame(frame){
 if(frame?.schema!=='OMEGA_SDR_FRAME_PACKET_V1'||!Array.isArray(frame.samples)||frame.samples.length<1||frame.samples.length>512)throw Error('FRAME_INVALID');
 const replay=structuralDynamicFrame({origin:frame.origin,depth:frame.depth,step:frame.step,index:frame.index,factors:frame.factors,count:frame.samples.length,view:frame.view,channel:frame.channel});
 if(JSON.stringify(frame)!==JSON.stringify(replay))throw Error('FRAME_REPLAY_MISMATCH');return replay;
}
export async function structuralDynamicFrameReceipt(frame){const replay=replayStructuralDynamicFrame(frame),svg=structuralDynamicSvg(replay);return {schema:'OMEGA_SDR_FRAME_EVIDENCE_V1',frame:replay,frameSha256:(await byteReceiptR881(replay)).sha256,svgSha256:(await byteReceiptR881(svg)).sha256,canonicalMutation:false};}
export function structuralDynamicSvg(frame){
 frame=replayStructuralDynamicFrame(frame);
 const max=Math.max(1,...frame.samples.map(p=>Math.max(Math.abs(p.x),Math.abs(p.y)))),xy=p=>[300+p.x/max*250,300-p.y/max*250];
 const color=p=>frame.channel==='STRUCTURE'?'hsl('+(p.shell*30)+' 65% 64%)':frame.channel==='PHASE'||frame.channel==='RESIDUAL'?(p.phase<0?'#e49c63':'#77d7d0'):'#77d7d0';
 const marks=frame.samples.map((p,i)=>{const [x,y]=xy(p);const next=frame.samples[i+1],to=next?xy(next):null;return (to&&frame.view!=='TESSELLATION'?'<path d="M'+x+' '+y+'L'+to[0]+' '+to[1]+'" stroke="#436776" stroke-width=".65" fill="none"/>':'')+(frame.view==='VECTOR'||frame.channel==='RESIDUAL'?'<path d="M'+x+' '+y+'l'+(p.dx*80)+' '+(-p.dy*80)+'" stroke="'+color(p)+'" stroke-width="1.2" fill="none"/>':'')+'<circle cx="'+x+'" cy="'+y+'" r="2.3" fill="'+color(p)+'" data-address="'+p.address+'"><title>Address '+p.address+'; tick '+p.tick+'; signed phase residual '+p.residual+'</title></circle>'}).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="#101d2a"/>'+marks+'</svg>';
}
