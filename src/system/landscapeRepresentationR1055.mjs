// One fixed procedural world, one camera, one address raster; representation
// does not change ray intersections. This is authored geometry, not terrain
// measurement or an empirically calibrated optical model.
import {coordinatesR881,spiralChromaR976,validateLandscapeEditsR1056,defaultLandscapeEditsR1056} from './creationCanonR881.mjs';
export const LANDSCAPE_MODES_R1055=['landscape-engraving','landscape-spiral','landscape-microspiral','landscape-tessellation','landscape-pointillism'];
export const isLandscapeR1055=mode=>LANDSCAPE_MODES_R1055.includes(mode);
const W=144,H=144,N=W*H,VW=1000,VH=660,dx=VW/W,dy=VH/H;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),unit=a=>mul(a,1/Math.hypot(...a)),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const sun=unit([-.43,.32,-1]);
const objects=[
 {id:'mirror',center:[.75,.94,.0],radius:[.86,.86,.86],rgb:[.6,.6,.6]},
 {id:'rock',center:[-2.1,.26,.4],radius:[.8,.55,.65],rgb:[.45,.39,.32]},
 {id:'rock',center:[2.5,.16,1.1],radius:[.65,.4,.48],rgb:[.48,.44,.38]},
 {id:'hill',center:[-7,-1.1,-16],radius:[7,5.3,5],rgb:[.32,.42,.47]},
 {id:'hill',center:[5,-1.6,-20],radius:[9,6.4,6],rgb:[.37,.46,.50]}
];
for(const [x,z,height] of [[-3.5,-2.5,1.9],[2.9,-3.2,2.1],[-5.4,-6.5,2.5],[4.6,-8,2.7]]){
 objects.push({id:'vegetation',center:[x,height*.35,z],radius:[.12,height*.35,.14],rgb:[.3,.25,.16]});
 objects.push({id:'vegetation',center:[x,height*.76,z],radius:[height*.38,height*.51,height*.34],rgb:[.19,.40,.24]});
}
function intersect(o,d,shape){
 const p=sub(o,shape.center).map((v,i)=>v/shape.radius[i]),q=d.map((v,i)=>v/shape.radius[i]),a=dot(q,q),b=dot(p,q),disc=b*b-a*(dot(p,p)-1);
 if(disc<0)return null;const t0=(-b-Math.sqrt(disc))/a,t1=(-b+Math.sqrt(disc))/a,t=t0>1e-5?t0:t1>1e-5?t1:null;if(t===null)return null;
 const point=add(o,mul(d,t)),normal=unit(sub(point,shape.center).map((v,i)=>v/(shape.radius[i]**2)));
 return {t,point,normal,id:shape.id,rgb:shape.rgb};
}
function trace(o,d,world,reflection=false){
 let hit=null;
 for(const shape of world.objects){if(reflection&&shape.id==='mirror')continue;const h=intersect(o,d,shape);if(h&&(!hit||h.t<hit.t))hit=h}
 if(d[1]<-1e-6){const t=-o[1]/d[1];if(t>1e-5&&t<65&&(!hit||t<hit.t)){const point=add(o,mul(d,t)),river=Math.abs(point[0]+world.waterOffset+.85*Math.sin(point[2]*.29))<world.waterWidth+.018*Math.abs(point[2]);hit={t,point,normal:[0,1,0],id:river?'water':'ground',rgb:river?[.20,.39,.48]:[.59,.49,.30]}}}
 if(!hit){const solar=dot(d,world.sun)>.9976,t=65,sky=clamp((d[1]+.12)*1.5);return {id:solar?'sun':'sky',point:add(o,mul(d,t)),depth:t,rgb:solar?[1,.93,.68]:[.68-.24*sky,.79-.19*sky,.88-.10*sky],reflected:null}}
 const shade=.48+.52*Math.max(0,dot(hit.normal,world.sun));
 const texture=.90+.10*Math.sin(hit.point[0]*17+hit.point[2]*11)*Math.cos(hit.point[1]*13-hit.point[2]*7);
 let rgb=hit.rgb.map(v=>clamp(v*shade*texture)),reflected=null;
 if(!reflection&&(hit.id==='mirror'||hit.id==='water')){
  const ray=sub(d,mul(hit.normal,2*dot(d,hit.normal))),next=trace(add(hit.point,mul(hit.normal,1e-4)),ray,world,true);
  reflected=next.id;
  if(hit.id==='mirror'){const y=.2126*next.rgb[0]+.7152*next.rgb[1]+.0722*next.rgb[2];rgb=[y,y,y]}
  else if(!reflection)rgb=rgb.map((v,i)=>.55*v+.45*next.rgb[i]);
 }
 return {id:hit.id,point:hit.point,depth:hit.t,rgb,reflected};
}
export function landscapeSamplesR1055(rotation,edits){
 if(!Number.isFinite(rotation)||rotation<0||rotation>360)throw Error('LANDSCAPE_CAMERA_BOUND');
 const v=edits===undefined?defaultLandscapeEditsR1056():validateLandscapeEditsR1056(edits);
 // Preserve exact R1055 default operations; avoid rounding a default
 // center via a different arithmetic expression.
 const world={objects:edits===undefined?objects:objects.map(shape=>{
  if(shape.id==='mirror')return {...shape,center:[v.mirrorX,v.mirrorRadius===.86?.94:v.mirrorRadius+.08,v.mirrorZ],radius:[v.mirrorRadius,v.mirrorRadius,v.mirrorRadius]};
  if(shape.id==='hill')return {...shape,radius:[shape.radius[0],shape.radius[1]*v.hillScale,shape.radius[2]]};
  if(shape.id==='vegetation')return {...shape,center:[shape.center[0],shape.center[1]*v.vegetationScale,shape.center[2]],radius:shape.radius.map(n=>n*v.vegetationScale)};
  return shape;
 }),sun:edits===undefined?sun:unit([v.sunX,v.sunY,-1]),waterOffset:v.waterOffset,waterWidth:v.waterWidth};
 const yaw=.23*Math.sin(rotation*Math.PI/180),origin=[0,v.cameraHeight,v.cameraDistance],forward=unit([Math.sin(yaw),-.10,-Math.cos(yaw)]),right=[Math.cos(yaw),0,Math.sin(yaw)],up=unit([-.10*Math.sin(yaw),1,.10*Math.cos(yaw)]);
 return Array.from({length:N},(_,rowId)=>{
  const col=rowId%W,row=Math.floor(rowId/W),sx=(col+.5)/W*2-1,sy=1-(row+.5)/H*2;
  const d=unit(add(add(forward,mul(right,sx*.84)),mul(up,sy*.56))),h=trace(origin,d,world);
  return {...coordinatesR881(rowId),x:h.point[0],y:h.point[1],z:h.point[2],object:h.id,depth:h.depth,reflected:h.reflected,rgb:h.rgb};
 });
}
const f=n=>Number(n.toFixed(3));
const decode=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
const encode=v=>v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055;
const hex=rgb=>'#'+rgb.map(v=>Math.round(clamp(v)*255).toString(16).padStart(2,'0')).join('');
const luma=rgb=>.2126*decode(rgb[0])+.7152*decode(rgb[1])+.0722*decode(rgb[2]);
function pigment(p,x,y,color,spiral,phase){
 const y0=luma(p.rgb),tint=[1,3,5].map(i=>decode(parseInt(color.slice(i,i+2),16)/255)),ty=.2126*tint[0]+.7152*tint[1]+.0722*tint[2];
 // Preserve scene luminance; bounded tint only changes chroma. Mirror
 // pixels remain grayscale, including the reflected scene.
 const gray=hex([encode(y0),encode(y0),encode(y0)]);
 if(p.object==='mirror'||!spiral)return gray;
 const scale=Math.min(1,...tint.map(v=>v>ty?(1-y0)/(v-ty):v<ty?y0/(ty-v):1));
 const base=hex(tint.map(v=>encode(clamp(y0+(v-ty)*scale*.65))));
 return spiralChromaR976(base,(x-285)/500,(y-185)/500,phase);
}
function spiralOrder(){
 const out=[];let left=0,right=W-1,top=0,bottom=H-1;
 while(left<=right&&top<=bottom){
  for(let x=left;x<=right;x++)out.push(top*W+x);top++;
  for(let y=top;y<=bottom;y++)out.push(y*W+right);right--;
  if(top<=bottom){for(let x=right;x>=left;x--)out.push(bottom*W+x);bottom--}
  if(left<=right){for(let y=bottom;y>=top;y--)out.push(y*W+left);left++}
 }
 return out;
}
/** Image-space construction from the existing ray field, not an alternative world. */
export function landscapeGeometryR1103(samples){
 if(!Array.isArray(samples)||samples.length!==N)throw Error('LANDSCAPE_GEOMETRY_BOUND');
 const luminance=Float64Array.from(samples,p=>luma(p.rgb));
 if(!luminance.every(Number.isFinite))throw Error('LANDSCAPE_GEOMETRY_NONFINITE');
 const neighbor=(i,x,y)=>{
  const col=i%W+x,row=Math.floor(i/W)+y;
  if(col<0||col>=W||row<0||row>=H)return i;
  const j=row*W+col;
  return samples[i].object===samples[j].object?j:i;
 };
 return samples.map((p,i)=>{
  const col=i%W,row=Math.floor(i/W),x=(col+.5)*dx,y=(row+.5)*dy;
  const left=neighbor(i,-1,0),right=neighbor(i,1,0),up=neighbor(i,0,-1),down=neighbor(i,0,1);
  const gx=(luminance[right]-luminance[left])/(2*dx),gy=(luminance[down]-luminance[up])/(2*dy);
  const strength=Math.hypot(gx,gy);
  const tx=strength>1e-7?-gy/strength:Math.SQRT1_2,ty=strength>1e-7?gx/strength:-Math.SQRT1_2;
  const half=.47*Math.min(dx/Math.max(Math.abs(tx),1e-9),dy/Math.max(Math.abs(ty),1e-9));
  const nw=[col*dx,row*dy],ne=[(col+1)*dx,row*dy],sw=[col*dx,(row+1)*dy],se=[(col+1)*dx,(row+1)*dy];
  const rising=Math.abs(luminance[left]-luminance[up])+Math.abs(luminance[right]-luminance[down])>
   Math.abs(luminance[left]-luminance[down])+Math.abs(luminance[right]-luminance[up]);
  const triangles=rising?[[nw,ne,sw],[ne,se,sw]]:[[nw,ne,se],[nw,se,sw]];
  return {rowId:i,x,y,tone:luminance[i],tx,ty,half,triangles,neighborTone:[luminance[up],luminance[down]],object:p.object};
 });
}
export function landscapeSvgR1055(samples,mode,rotation,color,spiral=false,phase=0){
 if(!isLandscapeR1055(mode)||!Array.isArray(samples)||samples.length!==N||!/^#[0-9a-f]{6}$/i.test(color))throw Error('LANDSCAPE_RENDER_BOUND');
 let content='';
 const geometry=mode==='landscape-engraving'||mode==='landscape-tessellation'?landscapeGeometryR1103(samples):null;
 if(mode==='landscape-spiral'){
  // A single uninterrupted path traverses every sample exactly once.
  // Local deflection follows the same scene luminance. No discontinuities
  // or separate decorative spirals are inserted.
  const order=spiralOrder(),path=order.map((i,j)=>{const p=samples[i],x=(i%W+.5)*dx,y=(Math.floor(i/W)+.5)*dy,offset=(1-luma(p.rgb))*.34*dy*(j%2?1:-1);return (j?'L':'M')+f(x)+' '+f(y+offset)}).join(' ');
  content='<path d="'+path+'" fill="none" stroke="#29353b" stroke-width=".78" data-sample-count="'+N+'"/>';
 }else{
  content=samples.map((p,i)=>{
   const x=(i%W+.5)*dx,y=(Math.floor(i/W)+.5)*dy,k=clamp(1-luma(p.rgb)),ink=pigment(p,x,y,color,spiral,phase),attr=' data-row="'+i+'" data-object="'+p.object+'"';
   if(mode==='landscape-pointillism')return '<circle cx="'+f(x)+'" cy="'+f(y)+'" r="'+f(.32+1.75*k)+'" fill="'+ink+'"'+attr+'/>';
   if(mode==='landscape-engraving'){
    const g=geometry[i],h=g.half;
    return '<path d="M'+f(x-g.tx*h)+' '+f(y-g.ty*h)+' L'+f(x+g.tx*h)+' '+f(y+g.ty*h)+'" stroke="'+ink+'" stroke-linecap="round" stroke-width="'+f(.12+Math.min(dx,dy)*.72*k)+'"'+attr+'/>';
   }
   if(mode==='landscape-tessellation'){
    const g=geometry[i];
    const fill=(j)=>{
     const tone=clamp(.80*g.tone+.20*g.neighborTone[j]);
     return !spiral||p.object==='mirror'?hex([encode(tone),encode(tone),encode(tone)]):ink;
    };
    return '<g'+attr+'>'+g.triangles.map((t,j)=>'<path d="'+t.map((v,n)=>(n?'L':'M')+f(v[0])+' '+f(v[1])).join(' ')+' Z" fill="'+fill(j)+'" stroke="'+fill(j)+'" stroke-width=".035"/>').join('')+'</g>';
   }
   const path=Array.from({length:17},(_,j)=>{const t=j/16,a=t*Math.PI*4;return(j?'L':'M')+f(x+Math.cos(a)*t*dx*.45)+' '+f(y+Math.sin(a)*t*dy*.45)}).join(' ');
   return '<path d="'+path+'" fill="none" stroke="'+ink+'" stroke-width="'+f(.25+.85*k)+'"'+attr+'/>';
  }).join('');
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 660"><metadata>R1055 authored scene; 20736 address samples; camera '+rotation+'; '+mode+'; not physical measurement</metadata><rect width="1000" height="660" fill="#f4efe3"/>'+content+'</svg>';
}
export function landscapeAddressR1055(x,y,width,height){
 if(![x,y,width,height].every(Number.isFinite)||width<=0||height<=0||x<0||x>=width||y<0||y>=height)throw Error('LANDSCAPE_PICK_BOUND');
 return Math.floor(y/height*H)*W+Math.floor(x/width*W);
}
