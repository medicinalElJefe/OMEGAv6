import {renderAtlasFieldRasterR734} from './atlasFieldRasterR734.mjs';
import {hashText} from './system/portableSha256.mjs';
const N=20736;
const addr=a=>Number.isSafeInteger(a)&&a>=0&&a<N;
export const RESOLUTIONS_R1101=Object.freeze([20736,1728,144,12]);
export function compileSourceSceneR1101(field,channel){
 const raster=renderAtlasFieldRasterR734(field,channel);
 if(!['x','y','z','phase'].every(k=>field[k] instanceof Float32Array&&field[k].length===N&&field[k].every(Number.isFinite)))throw Error('SOURCE_SCENE_COORDINATES');
 const colors=Array.from({length:N},(_,i)=>'rgb('+Array.from(raster.rgba.subarray(i*4,i*4+3)).join(',')+')');
 return {field,raster,colors,authority:'RELEASE_MANDALA_PROJECTION_NOT_PHYSICAL_SPACE'};
}
export function sourceSceneFrameR1101(scene,{address,resolution=20736,yaw=0,pitch=0,zoom=1,width,height}){
 if(!addr(address)||!RESOLUTIONS_R1101.includes(resolution)||![yaw,pitch,zoom,width,height].every(Number.isFinite)||zoom<=0||zoom>8||width<1||height<1||width>8192||height>8192)throw Error('SOURCE_SCENE_FRAME');
 const {field,raster}=scene,start=Math.floor(address/resolution)*resolution,end=start+resolution;
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),scale=Math.min(width,height)*.43*zoom;
 const x=new Float32Array(resolution),y=new Float32Array(resolution),z=new Float32Array(resolution),buckets=Array.from({length:48},()=>[]);
 const cx=resolution===N?0:field.x[address],cY=resolution===N?0:field.y[address],cz=resolution===N?0:field.z[address];
 let sum=0,min=Infinity,max=-Infinity;
 for(let a=start;a<end;a++){
  const i=a-start,xx=field.x[a]-cx,yy=field.y[a]-cY,zz=field.z[a]-cz;
  const u=xx*cy-zz*sy,v=xx*sy+zz*cy,vert=yy*cp-v*sp,depth=yy*sp+v*cp;
  x[i]=width/2+u*scale;y[i]=height/2-vert*scale;z[i]=depth;
  buckets[Math.max(0,Math.min(47,Math.floor((depth+2)*12)))].push(i);
  const value=raster.values[a];sum+=value;min=Math.min(min,value);max=Math.max(max,value);
 }
 return {start,end,count:resolution,x,y,z,order:buckets.flat(),mean:sum/resolution,min,max,address,channel:raster.channel};
}
export function pickSourceSceneR1101(frame,x,y,radius=12){
 if(![x,y,radius].every(Number.isFinite)||radius<=0)return null;
 let best=null,dist=radius*radius;
 for(let i=0;i<frame.count;i++){const d=(frame.x[i]-x)**2+(frame.y[i]-y)**2;if(d<dist||(d===dist&&best!==null&&frame.z[i]>frame.z[best])){best=i;dist=d}}
 return best===null?null:frame.start+best;
}
// Original recovered package fingerprints, not new canon admission.
export const DONOR_R1101=Object.freeze({
 glyph:{sha256:'937c5d24144fa5a08ca04ccedfae78fb38d41bdc454cebf045e94b71b1cdd8e3',sourceSha256:'112addf286dc66242a9d418b6c4b34ca1c0785bf599b5eeb6ae1ccfc93918653'},
 temporal:{sha256:'8461532711b9a12c1fa30c2c4e981dda6afeb5262c566c07157c8985dc19824b',sourceSha256:'7389b29d3f3b8bb48a9f68bd3ea6d4e7d38d9e2c6448aac1f7ba4d5a8ad978a7'}
});
export function recoverVisualDonorR1101(raw){
 if(typeof raw!=='string'||raw.length>1000000)throw Error('DONOR_BUDGET');
 const sha256=hashText(raw),kind=Object.keys(DONOR_R1101).find(k=>DONOR_R1101[k].sha256===sha256);
 if(!kind)throw Error('DONOR_FINGERPRINT_MISMATCH');
 const parsed=JSON.parse(raw),d=parsed.data;
 if(parsed.source.sha256!==DONOR_R1101[kind].sourceSha256)throw Error('DONOR_SOURCE_MISMATCH');
 if(kind==='glyph'){
  if(d.STATES.length!==1728||d.SHELL.length!==200||d.STATES.some((s,i)=>s.id!==i||144*s.d+12*s.p+s.r!==i||![s.x,s.y,s.cong].every(Number.isFinite)))throw Error('DONOR_GLYPH_INVALID');
  for(let i=0;i<1728;i++){const links=d.EDGES[i];if(!Array.isArray(links)||links.length!==6||links.some(n=>!Number.isInteger(n)||n<0||n>=1728||!d.EDGES[n].includes(i)))throw Error('DONOR_GRAPH_INVALID')}
 }else if(d.data.length!==1034||d.phaseNames.length!==12||d.data.some((r,i)=>!Number.isFinite(r.t)||i>0&&r.t<=d.data[i-1].t||d.phaseNames[r.phase_idx-1]!==r.phase_name))throw Error('DONOR_TEMPORAL_INVALID');
 return {kind,sha256,source:parsed.source,data:d,audit:parsed.audit,authority:'HISTORICAL_DONOR_NOT_CANON_ADMISSION'};
}

/** Explicit chart topology: regulation/layer coordinate faces, not measured surfaces or donor TIT equivalence.
 * The base-12 chart already supplies these structural neighbors. Retain boundary relations without drawing a face outside the selected region. */
export function sourceSceneTopologyR1101(frame){
 const {start,end,count}=frame;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end-start!==count||start<0||end>20736)throw Error('SOURCE_SCENE_TOPOLOGY');
 const edges=[],triangles=[];
 for(let a=start;a<end;a++){
  const r=Math.floor(a/12)%12,l=a%12,base=a-r*12-l;
  const nr=base+((r+1)%12)*12+l,nl=base+r*12+(l+1)%12,diagonal=base+((r+1)%12)*12+(l+1)%12;
  const i=a-start;
  if(nr>=start&&nr<end)edges.push([i,nr-start]);
  if(nl>=start&&nl<end)edges.push([i,nl-start]);
  if([nr,nl,diagonal].every(x=>x>=start&&x<end)){
   triangles.push([i,nr-start,diagonal-start],[i,diagonal-start,nl-start]);
  }
 }
 return {edges,triangles,authority:'DECLARED_REGULATION_LAYER_CHART_TOPOLOGY'};
}
