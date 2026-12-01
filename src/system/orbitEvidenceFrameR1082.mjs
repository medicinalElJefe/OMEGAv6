// R1082: derive inspectable integer pixel-space geometry from replayed returns.
import {verifyOrbitChunk} from './orbitExecutionR1080.mjs';
import {orbitIndex} from './phaseOrbitR1080.mjs';
import {dodecaShellPointR988} from './creationCanonR881.mjs';
const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).map(x=>x.toString(16).padStart(2,'0')).join('');
const views=['SPHERE','DODECAHEDRON','TESSELLATION','SPIRAL','VECTOR'];
const pixel=(x)=>Math.round(300+240*x);
export async function orbitEvidenceFrameR1082(evidence,view='SPHERE'){
 if(!views.includes(view)||evidence?.schema!=='OMEGA_ORBIT_EVIDENCE_R1082'||evidence.canonicalMutation!==false)throw Error('ORBIT_FRAME_INPUT');
 const receipt=await verifyOrbitChunk(evidence.receipt,evidence.previous);
 const points=receipt.events.map((e,i)=>{
  const p=e.point,outer=Number(p.outer),inner=Number(p.inner);
  if(p.depth!==4||!Number.isSafeInteger(outer)||!Number.isSafeInteger(inner))throw Error('CANONICAL_FRAME_REQUIRED');
  const a=2*Math.PI*outer/20736,b=2*Math.PI*p.relativePhase/110,z=2*inner/20735-1,r=Math.sqrt(Math.max(0,1-z*z));
  let x,y;
  if(view==='TESSELLATION'){x=(inner%144)/143*2-1;y=Math.floor(inner/144)/143*2-1}
  else if(view==='DODECAHEDRON'){const q=dodecaShellPointR988(inner);x=(q.x+.35*q.z)/1.5;y=(q.y-.2*q.z)/1.5}
  else if(view==='SPIRAL'){const rad=.1+.85*inner/20735;x=rad*Math.cos(a*12+b);y=rad*Math.sin(a*12+b)}
  else if(view==='VECTOR'){x=.8*Math.cos(a);y=.8*Math.sin(b)}
  else{x=r*Math.cos(a);y=.8*r*Math.sin(a)+.2*z}
  return {index:i,outer:p.outer,inner:p.inner,orbit:p.orbit,phaseClass:p.phaseClass,tick:p.tick,phase:p.relativePhase,activation:e.activation,eventSha256:e.sha256,x:pixel(x),y:pixel(-y)};
 });
 const body={schema:'OMEGA_ORBIT_FRAME_R1082',view,width:600,height:600,receiptSha256:receipt.sha256,points,authority:'REPLAYED_FORMAL_EXECUTION_PROJECTION',canonicalMutation:false};
 return {...body,frameSha256:await sha(JSON.stringify(body))};
}
export async function inspectOrbitPixelR1082(evidence,view,x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=600||y<0||y>=600)throw Error('PIXEL_RANGE');
 const frame=await orbitEvidenceFrameR1082(evidence,view);
 // Exact hit test for rendered radius-4 marks. Return all overlapping sources.
 const hits=frame.points.filter(p=>(p.x-x)**2+(p.y-y)**2<=16).map(p=>({...p,inverse:orbitIndex({outer:p.outer,inner:p.inner,relativePhase:p.phase})}));
 return {schema:'OMEGA_ORBIT_PIXEL_R1082',frameSha256:frame.frameSha256,receiptSha256:frame.receiptSha256,x,y,hits,canonicalMutation:false};
}
