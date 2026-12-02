// One renderer: the view selection selects existing source lenses and spine
// reductions. A profile is a representational inspection, not a physical claim.
export const OMEGA_RENDERER_CONTRACT=Object.freeze(Object.fromEntries([
 ['FIELD','UNIFIED','FIELD','Continuity and future plasticity'],
 ['SURFACE','TOPOLOGY','OCCUPANCY','Geometry and occupied structure'],
 ['SKIN','SCAR','XRAY','Retained scar and structural constraints'],
 ['GRAPH','RELATIVITY','FIELD','Relational field'],
 ['ASSEMBLY','TOPOLOGY','XRAY','Structural relations'],
 ['MATERIAL','LIGHT','OCCUPANCY','Light and occupancy projection; not measured material'],
 ['EVIDENCE','PROOF','FIELD','Evidence and proof projection'],
 ['CANON','UNIFIED','XRAY','Canonical field and constraint inspection'],
 ['TRAVERSAL','FORECAST','PREDICTION','Predicted route field; not physical time']
].map(([id,lens,spine,meaning])=>[id,Object.freeze({id,lens,spine,meaning,renderer:'EXISTING_VISUAL_INSTRUMENT_CANVAS',canonicalMutation:false,empirical:false})])));
export function rendererProfileR1086(lens,spine){
 return Object.values(OMEGA_RENDERER_CONTRACT).find(p=>p.lens===lens&&p.spine===spine)?.id??'CUSTOM';
}
export function frameAddressIndicesR1086(count,width,active){
 if(!Number.isSafeInteger(count)||count<1||count>20736||!Number.isFinite(width)||width<=0||!Number.isSafeInteger(active)||active<0||active>=count)throw Error('INVALID_RENDER_FRAME');
 const stride=width<720?2:1,result=[];
 for(let i=0;i<count;i+=stride)result.push(i);
 // A selected odd address must never disappear when a mobile viewport samples.
 if(active%stride!==0)result.push(active);
 return result;
}
export function framePointR1086(x,y,z,{width,height,yaw,pitch,zoom}){
 const cs=Math.cos(yaw),sn=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),scale=Math.min(width,height)*.68*zoom;
 const xr=x*cs-z*sn,zr=x*sn+z*cs,yr=y*cp-zr*sp,depth=zr*cp+y*sp;
 return {px:width/2+xr*scale/(1.72-depth*.48),py:height/2-yr*scale/(1.72-depth*.48),depth};
}
export function pickFramePointR1086(points,x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||!Array.isArray(points))return null;
 let chosen=null,best=Infinity;
 for(const p of points){if(!p||!Number.isFinite(p.px)||!Number.isFinite(p.py))continue;const distance=(p.px-x)**2+(p.py-y)**2;if(distance<best){best=distance;chosen=p}}
 return chosen;
}
