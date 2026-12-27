import {studioCameraShaderR1103,studioPickR1103} from '../../src/system/studioCameraR1103.mjs';
import {isLandscapeR1055,landscapeSamplesR1055,landscapeSvgR1055,landscapeAddressR1055,LANDSCAPE_MODES_R1055} from '../../src/system/landscapeRepresentationR1055.mjs';
import {retainCreationZipR1049} from '../../src/creationBundleStoreR1049.mjs';
import {executeCreationWorkflowR1045,verifyCreationBundleR1045,readCreationHandoffR1045,CREATION_HANDOFF_R1045} from '../../src/system/creationWorkflowR1045.mjs';
import {corpusState} from '../../src/corpusRuntime';
import {useEffect,useMemo,useRef,useState} from 'react';
import {zipSync,unzipSync,strToU8} from 'fflate';
import {rowIdR881,coordinatesR881,antipodeR881,byteReceiptR881,PROOF,spiralChromaR976,validateStudioProjectR977,encodeStudioProjectR977,decodeStudioProjectR977,STUDIO_PROJECT_MAX_BYTES_R977,dodecaShellPointR988,dodecaShellObjR988,dodecaShellEdgesR989,listStudioProjectsR1025,readStudioAssetsR1025,LANDSCAPE_EDIT_LIMITS_R1056,defaultLandscapeEditsR1056,validateLandscapeEditsR1056,studioRepresentationR1057} from '../../src/system/creationCanonR881.mjs';

type Mode='atlas3d'|'mandala'|'tessellation'|'pointillism'|'dodecahedron'|'landscape-engraving'|'landscape-spiral'|'landscape-microspiral'|'landscape-tessellation'|'landscape-pointillism';
type Pos={rowId:number;d:number;p:number;r:number;l:number;x:number;y:number;z:number};
type Receipt={name:string;sha256:string;byteSize:number;proofTier:string;source:string};
const phi=(1+Math.sqrt(5))/2;
const normals:number[][]=[
 [0,1,phi],[0,-1,phi],[0,1,-phi],[0,-1,-phi],
 [1,phi,0],[-1,phi,0],[1,-phi,0],[-1,-phi,0],
 [phi,0,1],[-phi,0,1],[phi,0,-1],[-phi,0,-1]
].map(v=>{const n=Math.hypot(...v);return v.map(q=>q/n)});
const dot=(a:number[],b:number[])=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:number[],b:number[])=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const normalized=(a:number[])=>{const m=Math.hypot(...a);return a.map(v=>v/m)};
export function pointFromAddress(rowId:number):Pos{
 const {d,p,r,l}=coordinatesR881(rowId);
 const n=normals[d-1],pivot=Math.abs(n[2])<.85?[0,0,1]:[0,1,0],u=normalized(cross(n,pivot)),v=cross(n,u);
 const ox=(r-6.5)/12*.43,oy=(l-6.5)/12*.43,dir=normalized(n.map((a,i)=>a+ox*u[i]+oy*v[i]));
 const radius=Math.cbrt((p-.5)/12);
 return{rowId,d,p,r,l,x:dir[0]*radius,y:dir[1]*radius,z:dir[2]*radius};
}
const svgEsc=(x:unknown)=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]||c));
function visualPositionR884(p:Pos,mode:Mode):Pos{
 if(mode==='mandala'){
  const a=2*Math.PI*((p.d-1)/12+(p.r-1)/144),rad=.12+.78*(p.p-.5)/12;
  return{...p,x:Math.cos(a)*rad,y:Math.sin(a)*rad,z:.12*Math.sin(2*Math.PI*(p.l-1)/12)};
 }
 if(mode==='pointillism'){
  const phase=2*Math.PI*((p.r*37+p.l*73+p.p*11)%188)/188;
  return{...p,x:p.x+.007*Math.cos(phase),y:p.y+.007*Math.sin(phase),z:p.z};
 }
 return p;
}
function sourceEdgesR884(points:readonly Pos[]):number[]{
 const edges:number[]=[];
 for(const p of points){
  if(p.l<12){edges.push(p.rowId,p.rowId+1)}
  if(p.r<12){edges.push(p.rowId,p.rowId+12)}
  if(p.p<12){edges.push(p.rowId,p.rowId+144)}
 }
 return edges;
}
// Preserve the R965 logical viewport projection. Depth is a separate ordering
// coordinate; resizing the presentation must not redefine source geometry.
function project(p:Pick<Pos,'x'|'y'|'z'>,rotation:number):[number,number]{
 const a=rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a),x=p.x*c+p.z*s,z=-p.x*s+p.z*c;
 const scale=1/(1.7-z*.35);
 return[500+x*scale*500,330-p.y*scale*330];
}
function cameraDepthR1103(p:Pick<Pos,'x'|'y'|'z'>,rotation:number){
 const a=rotation*Math.PI/180;return -p.x*Math.sin(a)+p.z*Math.cos(a);
}
export function studioCameraR1103(p:Pick<Pos,'x'|'y'|'z'>,rotation:number,width=1000,height=660){
 const [x,y]=project(p,rotation);
 return {x:x*width/1000,y:y*height/660,depth:cameraDepthR1103(p,rotation)};
}
function cameraOrderedR1103(points:readonly Pos[],mode:Mode,rotation:number){
 return points.map(p=>{
  const [x,y]=project(visualPositionR884(p,mode),rotation);
  return {p,q:{x,y,depth:cameraDepthR1103(visualPositionR884(p,mode),rotation)}};
 }).sort((a,b)=>a.q.depth-b.q.depth||a.p.rowId-b.p.rowId);
}
const studioGraphicsR1103=new WeakMap<HTMLCanvasElement,HTMLCanvasElement>();
function releaseStudioGraphicsR1103(target:HTMLCanvasElement){
 disposeStudioGpuR1103(target);
 const scratch=studioGraphicsR1103.get(target);
 if(scratch){scratch.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();studioGraphicsR1103.delete(target)}
}
const materialColorR976=(color:string,p:Pick<Pos,'x'|'y'|'z'>,spiral:boolean,phase:number)=>spiral?spiralChromaR976(color,p.x,p.y,phase):color;
export function svgSource(points:readonly Pos[],mode:Mode,rotation:number,color:string,title:string,spiral=false,phase=0){
 if(isLandscapeR1055(mode))return landscapeSvgR1055(points,mode,rotation,color,spiral,phase);
 let contents='';
 if(mode==='tessellation'){
  const edges=sourceEdgesR884(points);
  for(let i=0;i<edges.length;i+=2){
   const [ax,ay]=project(points[edges[i]],rotation),[bx,by]=project(points[edges[i+1]],rotation);
   contents+='<path d="M'+ax.toFixed(3)+' '+ay.toFixed(3)+' L'+bx.toFixed(3)+' '+by.toFixed(3)+'" fill="none" stroke="'+materialColorR976(color,points[edges[i]],spiral,phase)+'" stroke-opacity=".4" stroke-width=".45" data-src="'+edges[i]+'" data-dst="'+edges[i+1]+'"/>';
  }
 }else{
  contents=cameraOrderedR1103(points,mode,rotation).map(({p,q})=>{
   const {x,y}=q,radius=mode==='pointillism'?.58:mode==='atlas3d'?1.25:.95;
   return '<circle cx="'+x.toFixed(3)+'" cy="'+y.toFixed(3)+'" r="'+radius+'" fill="'+materialColorR976(color,p,spiral,phase)+'" fill-opacity=".75" data-row="'+p.rowId+'"/>';
  }).join('');
 }
 if(mode==='dodecahedron')for(const edge of dodecaShellEdgesR989()){
  const [ax,ay]=project(edge.from,rotation),[bx,by]=project(edge.to,rotation);
  contents+='<path d="M'+ax.toFixed(3)+' '+ay.toFixed(3)+' L'+bx.toFixed(3)+' '+by.toFixed(3)+'" fill="none" stroke="'+materialColorR976(color,edge.from,spiral,phase)+'" stroke-width=".7" data-shell="'+edge.shell+'" data-edge="'+edge.edge+'"/>';
 }
 const metadata={schema:'OMEGA_STUDIO_SVG_R884',title,mode,rotation,color,material:{spiral,phase,geometryInvariant:true},source:'CF-D0001/2/3',proofTier:'DER',provenance:'DER',nodeCount:20736,physicalMeasurement:false,fontAuthority:'BROWSER_SYSTEM_UI',renderer:'SVG',topology:mode==='dodecahedron'?'R988_REGULAR_DODECAHEDRON_SHELLS':'SOURCE_DEFINITIONAL_PRESENTATION',meshEdgeCount:mode==='dodecahedron'?360:0};
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 660"><metadata>'+svgEsc(JSON.stringify(metadata))+'</metadata><rect width="1000" height="660" fill="#07111e"/><g data-proof-tier="DER" data-source="CF-D0001/2/3" data-no-physical-measurement="true">'+contents+'</g></svg>';
}
const saveBlob=(name:string,blob:Blob)=>{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
const xmlEsc=svgEsc;
function makeXlsx(points:readonly Pos[],geometrySource='CF-D0001/2/3'){
 const rows=['<row r="1">'+['RowID','D','P','R','L','X','Y','Z','Proof Tier','Source'].map((h,i)=>'<c r="'+String.fromCharCode(65+i)+'1" t="inlineStr"><is><t>'+h+'</t></is></c>').join('')+'</row>'];
 for(let k=0;k<points.length;k++){const p=points[k],cells=[p.rowId,p.d,p.p,p.r,p.l,p.x,p.y,p.z,'DER',geometrySource];
  rows.push('<row r="'+(k+2)+'">'+cells.map((v,i)=>{const a=String.fromCharCode(65+i)+(k+2);return typeof v==='number'?'<c r="'+a+'"><v>'+v+'</v></c>':'<c r="'+a+'" t="inlineStr"><is><t>'+xmlEsc(v)+'</t></is></c>'}).join('')+'</row>');
 }
 const files:Record<string,Uint8Array>={
  '[Content_Types].xml':strToU8('<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'),
  '_rels/.rels':strToU8('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
  'xl/workbook.xml':strToU8('<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Full Atlas" sheetId="1" r:id="rId1"/></sheets></workbook>'),
  'xl/_rels/workbook.xml.rels':strToU8('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'),
  'xl/worksheets/sheet1.xml':strToU8('<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+rows.join('')+'</sheetData></worksheet>')
 };
 return zipSync(files,{level:0});
}
type StudioGpuBatchR1103={position:WebGLBuffer;color:WebGLBuffer;count:number};
type StudioGpuR1103={gl:WebGL2RenderingContext;program:WebGLProgram;point:StudioGpuBatchR1103;wire:StudioGpuBatchR1103;points:readonly Pos[]|null;mode:Mode|null;material:string};
const studioGpuR1103=new WeakMap<HTMLCanvasElement,StudioGpuR1103>();
function disposeStudioGpuR1103(canvas:HTMLCanvasElement){
 const state=studioGpuR1103.get(canvas);if(!state)return;
 const {gl,program,point,wire}=state;
 for(const b of [point.position,point.color,wire.position,wire.color])gl.deleteBuffer(b);
 gl.deleteProgram(program);studioGpuR1103.delete(canvas);
}
function renderWebGL(canvas:HTMLCanvasElement,points:readonly Pos[],rotation:number,mode:Mode,color:string,spiral=false,phase=0){
 let scratch=studioGraphicsR1103.get(canvas);
 if(!scratch){scratch=document.createElement('canvas');studioGraphicsR1103.set(canvas,scratch)}
 if(scratch.width!==canvas.width)scratch.width=canvas.width;
 if(scratch.height!==canvas.height)scratch.height=canvas.height;
 const gl=scratch.getContext('webgl2',{preserveDrawingBuffer:true,antialias:true,depth:true});
 if(!gl||gl.isContextLost()){disposeStudioGpuR1103(canvas);return false}
 let state=studioGpuR1103.get(canvas);
 if(!state){
  const shaders:WebGLShader[]=[],buffers:WebGLBuffer[]=[];let program:WebGLProgram|null=null,complete=false;
  try{
   const vert=studioCameraShaderR1103();
   const frag='#version 300 es\nprecision mediump float;in mediump vec3 vTint;uniform float isLine;out vec4 outColor;void main(){if(isLine<.5){vec2 xy=gl_PointCoord-vec2(.5);if(dot(xy,xy)>.25)discard;}outColor=vec4(vTint,1.0);}';
   const shader=(type:number,source:string)=>{const v=gl.createShader(type);if(!v)throw Error('STUDIO_SHADER_ALLOC');shaders.push(v);gl.shaderSource(v,source);gl.compileShader(v);if(!gl.getShaderParameter(v,gl.COMPILE_STATUS))throw Error('STUDIO_SHADER_COMPILE');return v};
   const vs=shader(gl.VERTEX_SHADER,vert),fs=shader(gl.FRAGMENT_SHADER,frag);
   program=gl.createProgram();if(!program)throw Error('STUDIO_PROGRAM_ALLOC');
   gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('STUDIO_PROGRAM_LINK');
   const buffer=()=>{const b=gl.createBuffer();if(!b)throw Error('STUDIO_BUFFER_ALLOC');buffers.push(b);return b};
   const batch=()=>({position:buffer(),color:buffer(),count:0});
   state={gl,program,point:batch(),wire:batch(),points:null,mode:null,material:''};studioGpuR1103.set(canvas,state);complete=true;
  }finally{for(const shader of shaders)gl.deleteShader(shader);if(!complete){for(const b of buffers)gl.deleteBuffer(b);if(program)gl.deleteProgram(program)}}
 }
 const {program,point,wire}=state;
 const isLine=mode==='tessellation',material=color+':'+spiral+':'+phase;
 const geometryChanged=state.points!==points||state.mode!==mode;
 const colorChanged=geometryChanged||state.material!==material;
 const upload=(buffer:WebGLBuffer,values:Float32Array)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW)};
 if(geometryChanged||colorChanged){
  const edges=isLine?sourceEdgesR884(points):null,count=edges?edges.length:points.length;
  if(geometryChanged){
   const positions=new Float32Array(count*3);
   for(let i=0;i<count;i++){const p=edges?points[edges[i]]:visualPositionR884(points[i],mode);positions.set([p.x,p.y,p.z],i*3)}
   upload(point.position,positions);point.count=count;
  }
  if(colorChanged){
   const colors=new Float32Array(count*3);
   for(let i=0;i<count;i++){const p=edges?points[edges[i-i%2]]:points[i],tint=materialColorR976(color,p,spiral,phase);for(let j=0;j<3;j++)colors[i*3+j]=parseInt(tint.slice(1+2*j,3+2*j),16)/255}
   upload(point.color,colors);
  }
  if(mode==='dodecahedron'){
   const shellEdges=dodecaShellEdgesR989(),wirePositions=new Float32Array(shellEdges.length*6),wireColors=new Float32Array(shellEdges.length*6);
   shellEdges.forEach((edge,i)=>{
    if(geometryChanged)wirePositions.set([edge.from.x,edge.from.y,edge.from.z,edge.to.x,edge.to.y,edge.to.z],i*6);
    const tint=materialColorR976(color,edge.from,spiral,phase),rgb=[0,1,2].map(j=>parseInt(tint.slice(1+2*j,3+2*j),16)/255);wireColors.set([...rgb,...rgb],i*6);
   });
   if(geometryChanged){upload(wire.position,wirePositions);wire.count=wirePositions.length/3}
   if(colorChanged)upload(wire.color,wireColors);
  }else wire.count=0;
  if(gl.getError()!==gl.NO_ERROR){disposeStudioGpuR1103(canvas);return false}
  state.points=points;state.mode=mode;state.material=material;
 }
 gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.025,.066,.116,1);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
 const loc=gl.getAttribLocation(program,'position'),colorLoc=gl.getAttribLocation(program,'materialColor');
 const bind=(b:StudioGpuBatchR1103)=>{
  gl.bindBuffer(gl.ARRAY_BUFFER,b.position);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,b.color);gl.enableVertexAttribArray(colorLoc);gl.vertexAttribPointer(colorLoc,3,gl.FLOAT,false,0,0);
 };
 gl.uniform1f(gl.getUniformLocation(program,'angle'),rotation*Math.PI/180);gl.uniform1f(gl.getUniformLocation(program,'size'),mode==='pointillism'?2:mode==='mandala'?4:3);
 bind(point);gl.uniform1f(gl.getUniformLocation(program,'isLine'),isLine?1:0);gl.drawArrays(isLine?gl.LINES:gl.POINTS,0,point.count);
 if(mode==='dodecahedron'&&wire.count){bind(wire);gl.uniform1f(gl.getUniformLocation(program,'isLine'),1);gl.drawArrays(gl.LINES,0,wire.count)}
 if(gl.getError()!==gl.NO_ERROR){disposeStudioGpuR1103(canvas);return false}
 const target=canvas.getContext('2d');if(!target)return false;
 target.clearRect(0,0,canvas.width,canvas.height);target.drawImage(scratch,0,0);return true;
}

const panel:React.CSSProperties={background:'#101f32',border:'1px solid #405a72',padding:'14px',borderRadius:12};
const input:React.CSSProperties={background:'#152940',color:'#e9f5ff',border:'1px solid #55738f',padding:'7px',borderRadius:6,width:'100%'};
export default function CreationDesignStudioR881({address,onAddress}:{address:number;onAddress:(n:number)=>void}){
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{const target=canvas.current;return()=>{if(target)releaseStudioGraphicsR1103(target)}},[]);
 const sphericalPoints=useMemo(()=>Array.from({length:20736},(_,i)=>pointFromAddress(i)),[]);
 const [mode,setMode]=useState<Mode>('atlas3d'),[rotation,setRotation]=useState(22),[color,setColor]=useState('#5fcecb');
 const [landscapeEdits,setLandscapeEdits]=useState<ReturnType<typeof validateLandscapeEditsR1056>|undefined>(undefined);
 const landscape=isLandscapeR1055(mode),landscapePoints=useMemo(()=>landscape?landscapeSamplesR1055(rotation,landscapeEdits):null,[landscape,rotation,landscapeEdits]);
 const editLandscape=(key:string,value:number)=>setLandscapeEdits(old=>validateLandscapeEditsR1056({...old??defaultLandscapeEditsR1056(),[key]:value}));
 const points=useMemo(()=>landscapePoints??(mode==='dodecahedron'?Array.from({length:20736},(_,i)=>dodecaShellPointR988(i)):sphericalPoints),[mode,sphericalPoints,landscapePoints]);
 const [spiral,setSpiral]=useState(false),[materialPhase,setMaterialPhase]=useState(0);
 const [renderer,setRenderer]=useState<'BROWSER_WEBGL2_RENDER'|'BROWSER_CANVAS2D_RENDER'|'LANDSCAPE_SVG_RASTER'>('BROWSER_CANVAS2D_RENDER');
 const [title,setTitle]=useState('New Canon composition'),[prompt,setPrompt]=useState(''),[message,setMessage]=useState('');
 const [projectBusy,setProjectBusy]=useState(false);
 const projectBusyRef=useRef(false),workflowAbort=useRef<AbortController|null>(null);
 const [workflowStep,setWorkflowStep]=useState('');
 useEffect(()=>()=>workflowAbort.current?.abort(),[]);
 const [savedProjects,setSavedProjects]=useState<string[]>([]),[exportBusy,setExportBusy]=useState(false);
 const exportBusyRef=useRef(false);
 const refreshProjects=()=>{try{setSavedProjects(listStudioProjectsR1025(localStorage))}catch(e){setMessage('Local project directory unavailable: '+String(e))}};
 useEffect(()=>{refreshProjects();const sync=(event:StorageEvent)=>{if(event.key===null||event.key.startsWith('omega.r881.project.'))refreshProjects()};window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync)},[]);
 const [receipts,setReceipts]=useState<Receipt[]>([]),[project,setProject]=useState('Untitled');
 const [assets,setAssets]=useState<{name:string;sha256:string;byteSize:number;proofTier:'OBS';source:string}[]>([]);
 useEffect(()=>{if(!canvas.current)return;if(landscape){const target=canvas.current,ctx=target.getContext('2d');if(!ctx)return;let active=true;const url=URL.createObjectURL(new Blob([landscapeSvgR1055(points,mode,rotation,color,spiral,materialPhase)],{type:'image/svg+xml'})),img=new Image();rendererIsWebgl.current=false;setRenderer('LANDSCAPE_SVG_RASTER');img.onload=()=>{if(active){ctx.clearRect(0,0,target.width,target.height);ctx.drawImage(img,0,0,target.width,target.height)}};img.onerror=()=>{if(active)setMessage('Landscape raster failed; SVG export remains available')};img.src=url;return()=>{active=false;URL.revokeObjectURL(url)}}let ok=false;try{ok=renderWebGL(canvas.current,points,rotation,mode,color,spiral,materialPhase)}catch{ok=false}rendererIsWebgl.current=ok;setRenderer(ok?'BROWSER_WEBGL2_RENDER':'BROWSER_CANVAS2D_RENDER');
  if(!ok){const ctx=canvas.current.getContext('2d');if(ctx){ctx.fillStyle='#07111e';ctx.fillRect(0,0,canvas.current.width,canvas.current.height);ctx.fillStyle=color;ctx.strokeStyle=color;ctx.lineWidth=.45;ctx.globalAlpha=.75;
   if(mode==='tessellation'){const edges=sourceEdgesR884(points);ctx.beginPath();for(let i=0;i<edges.length;i+=2){const [ax,ay]=project(points[edges[i]],rotation),[bx,by]=project(points[edges[i+1]],rotation);if(spiral){ctx.beginPath();ctx.strokeStyle=materialColorR976(color,points[edges[i]],true,materialPhase)}ctx.moveTo(ax,ay);ctx.lineTo(bx,by);if(spiral)ctx.stroke()}if(!spiral)ctx.stroke()}
   else{const radius=mode==='pointillism'?.58:mode==='atlas3d'?1.25:.95;ctx.globalAlpha=1;for(const {p,q:{x,y}} of cameraOrderedR1103(points,mode,rotation)){ctx.beginPath();if(spiral)ctx.fillStyle=materialColorR976(color,p,true,materialPhase);ctx.arc(x,y,radius,0,2*Math.PI);ctx.fill()}}
   if(mode==='dodecahedron'){ctx.lineWidth=.7;ctx.globalAlpha=1;for(const edge of dodecaShellEdgesR989()){const [ax,ay]=project(edge.from,rotation),[bx,by]=project(edge.to,rotation);ctx.beginPath();ctx.strokeStyle=materialColorR976(color,edge.from,spiral,materialPhase);ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke()}}
   ctx.globalAlpha=1;}}
 },[points,rotation,mode,color,spiral,materialPhase,landscape]);
 const log=async(name:string,bytes:Uint8Array|string,type:string,source='CF-D0001/2/3')=>{
  const data=typeof bytes==='string'?new TextEncoder().encode(bytes):bytes;
  const receipt=await byteReceiptR881(data,{source,proofTier:'DER'});
  const row={name,sha256:receipt.sha256,byteSize:receipt.byteSize,proofTier:'DER',source};
  saveBlob(name,new Blob([data as BlobPart],{type}));setReceipts(old=>[row,...old].slice(0,50));setMessage(name+' exported with byte receipt');return row;
 };
 const rendererIsWebgl=useRef(false);
 const pickPoint=(clientX:number,clientY:number,el:HTMLCanvasElement)=>{
  const rect=el.getBoundingClientRect(),px=(clientX-rect.left)*el.width/rect.width,py=(clientY-rect.top)*el.height/rect.height;
  if(!Number.isFinite(px)||!Number.isFinite(py))return;
  if(landscape){try{const row=landscapeAddressR1055(px,py,el.width,el.height),p=landscapePoints[row];onAddress(row);setMessage('Scene sample '+row+' · '+p.object+' · depth '+p.depth.toFixed(3)+(p.reflected?' · reflection: '+p.reflected:''))}catch{}return}
  const bestRow=studioPickR1103(points.map(p=>visualPositionR884(p,mode)),rotation,el.width,el.height,px,py);
  if(bestRow>=0){onAddress(bestRow);setMessage('Atlas node '+bestRow+' selected from the scene; source-defined coordinates '+JSON.stringify(coordinatesR881(bestRow)))}
 };
 const geometrySource=landscape?'R1055_AUTHORED_SCENE_RAY_SAMPLES':mode==='dodecahedron'?'CF-D0001/2/3 + R988_FORMAL_SHELL_PROJECTION':'CF-D0001/2/3';
 const exportSvg=()=>log('omega-canon-r881.svg',svgSource(points,mode,rotation,color,title,spiral,materialPhase),'image/svg+xml',geometrySource);
 const exportCsv=()=>log('omega-canon-r881.csv','rowId,d,p,r,l,x,y,z,proofTier,source\n'+points.map(p=>[p.rowId,p.d,p.p,p.r,p.l,p.x,p.y,p.z,'DER',geometrySource].join(',')).join('\n')+'\n','text/csv',geometrySource);
 const exportJson=()=>log('omega-canon-r881.json',JSON.stringify({schema:'OMEGA_FULL_ATLAS_R881',title,prompt,project,representation:studioRepresentationR1057(snapshotProject()),proofTier:'DER',source:geometrySource,physicalMeasurement:false,rows:points}), 'application/json',geometrySource);
 const exportXlsx=()=>log('omega-canon-r881.xlsx',makeXlsx(points,geometrySource),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',geometrySource);
 const exportPng=async()=>{if(landscape){const scene=snapshotProject(),svg=landscapeSvgR1055(landscapeSamplesR1055(scene.rotation,scene.landscape),scene.mode,scene.rotation,scene.color,scene.spiral,scene.materialPhase),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));try{const image=new Image();await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(Error('Landscape PNG decode failed'));image.src=url});const out=document.createElement('canvas');out.width=2000;out.height=1320;const ctx=out.getContext('2d');if(!ctx)throw Error('Canvas unavailable');ctx.drawImage(image,0,0,out.width,out.height);const blob=await new Promise<Blob>((resolve,reject)=>out.toBlob(v=>v?resolve(v):reject(Error('PNG encode failed')),'image/png'));return log('omega-landscape-r1055.png',new Uint8Array(await blob.arrayBuffer()),'image/png','R1055_AUTHORED_SCENE')}finally{URL.revokeObjectURL(url)}}const target=canvas.current;if(!target)throw Error('Canvas unavailable');const blob=await new Promise<Blob>((resolve,reject)=>target.toBlob(value=>value?resolve(value):reject(Error('PNG encoding returned no bytes')),'image/png'));return log('omega-canon-r881.png',new Uint8Array(await blob.arrayBuffer()),'image/png',renderer)};
 const exportManifest=()=>log('omega-master-truth-run-manifest.json',JSON.stringify({schema:'OMEGA_MASTER_TRUTH_RUN_MANIFEST_R881',project,title,prompt,renderAuthority:renderer,representation:studioRepresentationR1057(snapshotProject()),fontAuthority:'BROWSER_SYSTEM_UI',source:geometrySource,proofTier:'DER',nodeCount:20736,physicalMeasurement:false,localPcAccepted:false,assets,exports:receipts},null,2),'application/json','BROWSER_EXPORT_LEDGER');
 const runExport=async(action:()=>Promise<unknown>)=>{if(exportBusyRef.current||projectBusyRef.current)return;exportBusyRef.current=true;setExportBusy(true);try{await action()}catch(e){setMessage('Export refused: '+(e instanceof Error?e.message:String(e)))}finally{exportBusyRef.current=false;setExportBusy(false)}};
 const snapshotProject=()=>validateStudioProjectR977({project,title,prompt,mode,rotation,color,spiral,materialPhase,address,assets,...(landscape&&landscapeEdits!==undefined?{landscape:landscapeEdits}:{})});
 const applyProject=(v:ReturnType<typeof validateStudioProjectR977>)=>{setProject(v.project);setTitle(v.title);setPrompt(v.prompt);setMode(v.mode as Mode);setLandscapeEdits(v.landscape);setRotation(v.rotation);setColor(v.color);setSpiral(v.spiral===true);setMaterialPhase(v.materialPhase);onAddress(v.address);setAssets(v.assets.map(a=>({...a,proofTier:'OBS' as const})));setReceipts([])};
 const projectOperation=async(action:()=>Promise<void>)=>{if(projectBusyRef.current||exportBusyRef.current)return;projectBusyRef.current=true;setProjectBusy(true);try{await action()}catch(e){setMessage('Project operation refused: '+(e instanceof Error?e.message:String(e)))}finally{projectBusyRef.current=false;setProjectBusy(false)}};
 useEffect(()=>{let mounted=true;let raw:string|null;try{raw=sessionStorage.getItem(CREATION_HANDOFF_R1045)}catch(e){setMessage('Session storage unavailable: '+String(e));return}if(!raw)return;
  projectBusyRef.current=true;setProjectBusy(true);
  void readCreationHandoffR1045(localStorage,sessionStorage,corpusState,{consume:false}).then(scene=>{if(!mounted||!scene)return;if(sessionStorage.getItem(CREATION_HANDOFF_R1045)!==raw)throw Error('Creation handoff changed');applyProject(scene);sessionStorage.removeItem(CREATION_HANDOFF_R1045);setMessage('SAI source-bound project opened in existing studio. Execute explicitly to produce artifacts.')}).catch(e=>{if(mounted)setMessage('SAI handoff refused: '+String(e))}).finally(()=>{if(mounted){projectBusyRef.current=false;setProjectBusy(false)}});return()=>{mounted=false;projectBusyRef.current=false}},[]);
 const runCreationWorkflow=()=>void runExport(async()=>{const controller=new AbortController();workflowAbort.current=controller;try{const scene=snapshotProject(),result=await executeCreationWorkflowR1045({scene,record:corpusState(scene.address),points,renderSvg:svgSource,signal:controller.signal,onStep:setWorkflowStep,yieldControl:()=>new Promise(resolve=>setTimeout(resolve,0))});const zipped=zipSync(result.files,{level:1});await verifyCreationBundleR1045(unzipSync(zipped),result.manifest);if(controller.signal.aborted)throw Error('CREATION_WORKFLOW_CANCELLED');const retained=await retainCreationZipR1049(zipped,controller.signal);await log('omega-creation-workflow.zip',zipped,'application/zip','R1045_SOURCE_BOUND_CREATION_RETURN');setMessage('Verified creation retained in Projects, Assets and Render Queue · '+retained.id)}finally{workflowAbort.current=null;setWorkflowStep('')}});
 const saveProject=()=>void projectOperation(async()=>{const scene=snapshotProject();const packet=await encodeStudioProjectR977(scene);localStorage.setItem('omega.r881.project.'+scene.project,packet);refreshProjects();setMessage('Saved integrity-checked project locally: '+scene.project)});
 const loadProject=(name=project)=>void projectOperation(async()=>{const raw=localStorage.getItem('omega.r881.project.'+name);if(!raw){setMessage('No local project found: '+name);return}if(raw.length>STUDIO_PROJECT_MAX_BYTES_R977)throw new Error('Project exceeds 2 MiB');const parsed=JSON.parse(raw);const scene=parsed?.schema?await decodeStudioProjectR977(raw):validateStudioProjectR977(parsed);applyProject(scene);setMessage('Loaded browser-local project: '+scene.project+(parsed?.schema?' · SHA-256 checked':' · legacy metadata validated; resave to upgrade'))});
 const exportProject=()=>void projectOperation(async()=>{await log('omega-creation-project-r977.json',await encodeStudioProjectR977(snapshotProject()),'application/json','STUDIO_PROJECT_PACKET')});
 const importProject=(file:File|null)=>{if(!file)return;void projectOperation(async()=>{if(file.size>STUDIO_PROJECT_MAX_BYTES_R977)throw new Error('Project exceeds 2 MiB');const scene=await decodeStudioProjectR977(await file.text());applyProject(scene);setMessage('Imported integrity-checked project: '+scene.project+' · asset references only; save locally to retain')})};
 const pickFiles=(e:React.ChangeEvent<HTMLInputElement>)=>{const list=Array.from(e.currentTarget.files||[]);e.currentTarget.value='';if(!list.length)return;void projectOperation(async()=>{const rows=await readStudioAssetsR1025(list,assets.length);setAssets(old=>[...old,...rows] as typeof old);setMessage('Attached '+rows.length+' local asset checksum references; bytes are not embedded.')})};
 return <section data-r881-creation-studio='REAL_COMPUTED_20736' data-r1103-camera='unified-depth' style={{color:'#e9f5ff',minWidth:0}}>
  <style>{'.r1103-studio-layout{display:grid;grid-template-columns:minmax(230px,290px) minmax(0,1fr);gap:16px;align-items:start}.r1103-studio-layout>div:last-child{grid-column:2;grid-row:1}.r1103-studio-layout>div:first-child{grid-column:1;grid-row:1;max-height:80vh;overflow:auto}@media(max-width:850px){.r1103-studio-layout{grid-template-columns:minmax(0,1fr)}.r1103-studio-layout>div:last-child{grid-column:1;grid-row:1}.r1103-studio-layout>div:first-child{grid-column:1;grid-row:2;max-height:none}}'}</style>
  <header><b>Creation & Design Studio · 20,736-address instrument</b><p>Source-defined directional geometry · all 20,736 points computed · WebGL2 with Canvas fallback · DER, not measured physics. R237 no promotion beyond evidence.</p></header>
  <div className='r1103-studio-layout'>
   <div style={{...panel,display:'grid',gap:8,alignContent:'start'}}>
    <label>Project name<input style={input} maxLength={256} value={project} onChange={e=>setProject(e.target.value)}/></label><label>Saved local projects<select aria-label='Saved local projects' data-r1025-project-directory style={input} disabled={projectBusy||exportBusy} value='' onChange={e=>{if(e.target.value)loadProject(e.target.value)}}><option value=''>{savedProjects.length?savedProjects.length+' saved projects · select to open':'No saved local projects'}</option>{savedProjects.map(name=><option key={name} value={name}>{name}</option>)}</select></label>
    <label>Composition title<input style={input} maxLength={1024} value={title} onChange={e=>setTitle(e.target.value)}/></label>
    <label>Mode<select aria-label='Mode' data-r1058-studio-mode style={input} value={mode} onChange={e=>setMode(e.target.value as Mode)}><option value='atlas3d'>20,736 node sphere (WebGL2)</option><option value='mandala'>Mandala / phase</option><option value='tessellation'>Tessellation field</option><option value='pointillism'>Pointillism field</option><option value='dodecahedron'>12 regular dodecahedron shells</option>{LANDSCAPE_MODES_R1055.map(m=><option key={m} value={m}>{m.replace('landscape-','Landscape · ')}</option>)}</select></label>
    {landscape&&<><small>One authored perspective landscape. Change world objects, lighting and camera here; switching media preserves the same edited world. Mirror reflections are traced through that world.</small><details data-r1056-world-editor><summary>Edit landscape geometry and lighting</summary>{Object.entries(LANDSCAPE_EDIT_LIMITS_R1056).map(([key,range])=><label key={key} style={{display:'block',margin:'8px 0'}}>{key} · {Number((landscapeEdits??defaultLandscapeEditsR1056())[key]).toFixed(2)}<input aria-label={'Landscape '+key} style={input} type='range' min={range[0]} max={range[1]} step={.01} value={(landscapeEdits??defaultLandscapeEditsR1056())[key]} disabled={projectBusy||exportBusy} onChange={e=>editLandscape(key,Number(e.target.value))}/></label>)}<button disabled={projectBusy||exportBusy} onClick={()=>setLandscapeEdits(undefined)}>Restore original landscape</button></details></>}
    {mode==='dodecahedron'&&<small>12 concentric regular polyhedra · 12 pentagonal faces, 20 vertices and 30 edges per shell · D/P/R/L map to face/shell/interior sample. 360 actual mesh edges rendered alongside the addressed samples. OBJ exports all 12 closed meshes; address exports contain 20,736 face samples.</small>}
    <label>Atlas address<input style={input} type='number' min={0} max={20735} value={address} onChange={e=>onAddress(Math.max(0,Math.min(20735,Math.floor(Number(e.target.value)||0))))}/></label>
    <div>Current D/P/R/L: {Object.values(coordinatesR881(address)).slice(1).join(' / ')} · antipode {antipodeR881(address)}</div>
    <label>Rotation {rotation}°<input style={input} type='range' min={0} max={360} value={rotation} onChange={e=>setRotation(Number(e.target.value))}/></label>
    <label>Line/point color<input style={input} type='color' value={color} onChange={e=>setColor(e.target.value)}/></label>
    <label><input type='checkbox' checked={spiral} onChange={e=>setSpiral(e.target.checked)}/> Spiral monochrome / chromatic field</label>
    {spiral&&<label>Material phase {materialPhase}°<input style={input} type='range' min={0} max={360} value={materialPhase} onChange={e=>setMaterialPhase(Number(e.target.value))}/></label>}
    <small>Material phase changes color only, using source coordinates and linear-light luminance. Geometry, addresses and camera remain unchanged.</small>
    <label>Creative prompt<textarea style={input} rows={3} maxLength={65536} value={prompt} onChange={e=>setPrompt(e.target.value)}/></label>
    <div style={{display:'flex',flexWrap:'wrap',gap:8}}><button disabled={projectBusy||exportBusy} onClick={saveProject}>Save project</button><button disabled={projectBusy||exportBusy} onClick={()=>loadProject()}>Open project</button><button disabled={projectBusy||exportBusy} onClick={exportProject}>Export project</button><button data-r1045-execute disabled={projectBusy||exportBusy} onClick={runCreationWorkflow}>Execute and verify creation workflow</button>{workflowStep&&<><span role='status'>{workflowStep}</span><button onClick={()=>workflowAbort.current?.abort()}>Cancel workflow</button></>}</div>
    <label>Import project packet<input style={input} type='file' accept='.json,application/json' disabled={projectBusy||exportBusy} onChange={e=>{const file=e.target.files?.[0]||null;e.target.value='';importProject(file)}}/></label>
    <small>Project packets preserve source address and representation with SHA-256 corruption detection, not authentication. Asset bytes are not embedded.</small>
    <label>Attach local asset for checksum<input style={input} type='file' multiple disabled={projectBusy||exportBusy} onChange={pickFiles}/></label>
    <small>Asset bytes remain with you; only filename, length, and hash are stored as project metadata. Attach up to 64 MiB per selection, 1,024 references per project.</small>
   </div>
   <div style={{minWidth:0}}>
    <canvas ref={canvas} width={1000} height={660} onClick={e=>pickPoint(e.clientX,e.clientY,e.currentTarget)} tabIndex={0} aria-label='Interactive computed 20,736-node definitional atlas' style={{display:'block',width:'100%',height:'auto',aspectRatio:'1000 / 660',background:'#07111e',borderRadius:8,border:0,outline:'1px solid #405a72'}}/>
    <div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:10}}>
     <button disabled={exportBusy||projectBusy} onClick={()=>void runExport(exportSvg)}>SVG</button><button disabled={exportBusy||projectBusy} title='Export an image to use in Gateway desktop Studio' onClick={()=>void runExport(exportPng)}>PNG</button><button disabled={exportBusy||projectBusy} onClick={()=>void runExport(exportCsv)}>CSV</button><button disabled={exportBusy||projectBusy} onClick={()=>void runExport(exportJson)}>JSON</button><button disabled={exportBusy||projectBusy} onClick={()=>void runExport(exportXlsx)}>XLSX</button>{mode==='dodecahedron'&&<button disabled={exportBusy||projectBusy} onClick={()=>void runExport(()=>log('omega-r988-dodecahedron-shells.obj',dodecaShellObjR988(),'text/plain','R988_REGULAR_DODECAHEDRON_SHELLS'))}>OBJ shell mesh</button>}<button disabled={exportBusy||projectBusy} onClick={()=>void runExport(exportManifest)}>Proof manifest</button>
    </div>
    <p role='status'>{message||'Renderer output is an indexed visual projection, not physical or geographic evidence.'}</p>
    <small>For desktop production, export PNG and import the downloaded image in Gateway Studio as an image layer. A raster artwork export does not transfer browser project settings or its source authority.</small>
    <details open><summary>Provenance / verification</summary><p>All generated points: DER · address definition CF-D0001–0003. Font: system-ui browser. Visual geometry: renderer-defined. Raster backend: {renderer}. Browser-dependent pixels; the export receipt applies to the bytes actually exported.</p><p>REC-011 ORION_GATE: HOLD_RULE_SOURCE_NEEDED. R170 policy: POLICY_BLOCKED_BRANCH_HELD. TIT: OPEN_CANDIDATE. No elevation or native-PC acceptance.</p><pre style={{maxHeight:160,overflow:'auto',fontSize:11}}>{JSON.stringify({nodeCount:20736,project,assets,receipts},null,2)}</pre></details>
   </div>
  </div>
 </section>;
}
