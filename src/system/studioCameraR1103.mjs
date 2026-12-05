/** Shared image-space camera for the source-defined R881 studio.
 * Coordinates are model-space, not measured distances. No Canon mutation.
 */
export const STUDIO_CAMERA_R1103=Object.freeze({focal:1.7,perspective:.35,scale:.76,depth:.45});
export function studioCameraR1103(p,rotation,width=1000,height=660){
 const {focal,perspective,scale}=STUDIO_CAMERA_R1103;
 const a=rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 const x=p.x*c+p.z*s,z=-p.x*s+p.z*c;
 const k=Math.min(width,height)*scale/(focal-z*perspective);
 return {x:width/2+x*k,y:height/2-p.y*k,depth:z};
}
export function studioPickR1103(points,rotation,width,height,px,py,radius=18){
 let bestRow=-1,bestDistance=radius*radius,bestDepth=-Infinity;
 for(const p of points){
  const q=studioCameraR1103(p,rotation,width,height),d=(q.x-px)**2+(q.y-py)**2;
  if(d<bestDistance||(d===bestDistance&&(q.depth>bestDepth||(q.depth===bestDepth&&p.rowId<bestRow)))){
   bestRow=p.rowId;bestDistance=d;bestDepth=q.depth;
  }
 }
 return bestRow;
}
export function studioCameraShaderR1103(){
 const {focal,perspective,scale,depth}=STUDIO_CAMERA_R1103;
 return `#version 300 es
in vec3 position;in vec3 materialColor;out mediump vec3 vTint;uniform float angle;uniform float size;uniform vec2 viewport;
void main(){vTint=materialColor;float c=cos(angle),s=sin(angle);vec3 p=vec3(position.x*c+position.z*s,position.y,-position.x*s+position.z*c);
float k=min(viewport.x,viewport.y)*${2*scale}/(${focal}-p.z*${perspective});gl_Position=vec4(p.xy*k/viewport,-p.z*${depth},1.0);gl_PointSize=size;}`;
}
