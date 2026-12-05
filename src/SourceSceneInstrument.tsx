import {useEffect,useMemo,useRef,useState} from 'react';
import {getMandala20736Field,type Mandala20736Field} from './mandala20736Runtime';
import {ATLAS_FIELD_CHANNELS_R734} from './atlasFieldRasterR734.mjs';
import {compileSourceSceneR1101,sourceSceneFrameR1101,pickSourceSceneR1101,recoverVisualDonorR1101,RESOLUTIONS_R1101} from './sourceSceneR1101.mjs';
type Props={address:number;onAddress?:(a:number)=>void;path?:number[];initialChannel?:string};
export default function SourceSceneInstrument({address,onAddress,path,initialChannel='C'}:Props){
 const [field,setField]=useState<Mandala20736Field|null>(null),[error,setError]=useState(''),[channel,setChannel]=useState(initialChannel),[resolution,setResolution]=useState(20736),[yaw,setYaw]=useState(.35),[pitch,setPitch]=useState(.4),[zoom,setZoom]=useState(1),[selected,setSelected]=useState(address),[playing,setPlaying]=useState(false);
 const canvas=useRef<HTMLCanvasElement>(null),drawn=useRef<any>(null);
 useEffect(()=>{let active=true;getMandala20736Field().then(f=>{if(active)setField(f)}).catch(e=>{if(active)setError(String(e))});return()=>{active=false}},[]);
 useEffect(()=>{setSelected(address);setPlaying(false)},[address]);
 useEffect(()=>{setChannel(initialChannel)},[initialChannel]);
 const scene=useMemo(()=>field?compileSourceSceneR1101(field,channel):null,[field,channel]);
 useEffect(()=>{if(!playing||!field)return;const id=setInterval(()=>setSelected(a=>field.routeNext[a]),250);return()=>clearInterval(id)},[playing,field]);
 useEffect(()=>{const c=canvas.current,ctx=c?.getContext('2d');if(!c||!ctx||!scene)return;
  const render=()=>{
   const rect=c.getBoundingClientRect(),w=Math.max(1,Math.round(rect.width)),h=Math.max(1,Math.round(rect.height)),dpr=Math.min(2,window.devicePixelRatio||1);
   if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#071019';ctx.fillRect(0,0,w,h);
   const f=sourceSceneFrameR1101(scene,{address:selected,resolution,yaw,pitch,zoom,width:w,height:h});drawn.current=f;
   const radius=resolution===20736?1.15:resolution===1728?2:resolution===144?3:5;
   for(const i of f.order){ctx.fillStyle=scene.colors[f.start+i];ctx.globalAlpha=.34+.55*Math.max(0,Math.min(1,(f.z[i]+1)/2));ctx.fillRect(f.x[i]-radius/2,f.y[i]-radius/2,radius,radius)}
   ctx.globalAlpha=1;const trace=path?.length?path:[selected,scene.field.routeNext[selected]];
   ctx.beginPath();let started=false;for(const a of trace){if(a<f.start||a>=f.end){started=false;continue}const i=a-f.start;if(started)ctx.lineTo(f.x[i],f.y[i]);else ctx.moveTo(f.x[i],f.y[i]);started=true}
   ctx.strokeStyle='#eec98a';ctx.lineWidth=1.6;ctx.stroke();
   const i=selected-f.start;ctx.beginPath();ctx.arc(f.x[i],f.y[i],7,0,Math.PI*2);ctx.strokeStyle='#fef2d0';ctx.lineWidth=1.5;ctx.stroke();
   ctx.font='12px monospace';ctx.fillStyle='#d3e3e6';ctx.fillText(f.count.toLocaleString()+' source cells · '+channel,12,22);ctx.fillText('Mean '+f.mean.toPrecision(5)+' · '+f.min.toPrecision(4)+' … '+f.max.toPrecision(4),12,h-12);
  };
  render();const observer=new ResizeObserver(render);observer.observe(c);return()=>observer.disconnect()
 },[scene,selected,resolution,yaw,pitch,zoom,path]);
 const select=(a:number)=>{setPlaying(false);setSelected(a);onAddress?.(a)};
 const [donor,setDonor]=useState<any>(null),[donorError,setDonorError]=useState(''),[donorFrame,setDonorFrame]=useState(0),[donorPlaying,setDonorPlaying]=useState(false);
 const donorEpoch=useRef(0);
 useEffect(()=>()=>{donorEpoch.current++},[]);
 useEffect(()=>{if(!donorPlaying||!donor)return;const count=donor.kind==='glyph'?200:1034;const id=setInterval(()=>setDonorFrame(v=>(v+1)%count),80);return()=>clearInterval(id)},[donor,donorPlaying]);
 const load=async(file:File)=>{const epoch=++donorEpoch.current;setDonorError('');setDonor(null);setDonorPlaying(false);try{if(file.size>1000000)throw Error('Donor file too large');const d=recoverVisualDonorR1101(await file.text());if(epoch===donorEpoch.current){setDonor(d);setDonorFrame(0)}}catch(e){if(epoch===donorEpoch.current)setDonorError(String(e))}};
 const historical=donor?.kind==='glyph'?donor.data.SHELL[donorFrame]:donor?.data.data[donorFrame];
 return <section aria-label="Resident source scene" data-r1101-source-scene={field?'ready':'loading'} data-r1101-count={resolution} data-r1101-address={selected} style={{minWidth:0,background:'#071019',color:'#dce9ed',padding:12,borderRadius:12}}>
 <header><h3>Resident source field</h3><p>One computed 3D projection · exact address picking · source-channel color · ordered traversal</p></header>
 {error&&<p role="alert">{error}</p>}
 <div style={{display:'flex',flexWrap:'wrap',gap:8}}><label>Field <select aria-label="Resident field channel" value={channel} onChange={e=>setChannel(e.target.value)}>{Object.entries(ATLAS_FIELD_CHANNELS_R734).map(([k,v])=><option key={k} value={k}>{String(v)}</option>)}</select></label><label>Resolution <select aria-label="Resident resolution" value={resolution} onChange={e=>{setResolution(Number(e.target.value));setZoom(1)}}>{RESOLUTIONS_R1101.map(n=><option key={n} value={n}>{n.toLocaleString()}</option>)}</select></label></div>
 <canvas ref={canvas} aria-label="All source cells at selected resolution" data-r1101-canvas style={{width:'100%',height:'clamp(280px,54vh,650px)',display:'block',cursor:'crosshair'}} onClick={e=>{const r=e.currentTarget.getBoundingClientRect(),f=drawn.current;if(f){const a=pickSourceSceneR1101(f,e.clientX-r.left,e.clientY-r.top);if(a!==null)select(a)}}}/>
 <div style={{display:'flex',flexWrap:'wrap',gap:12}}><label>Yaw <input aria-label="Resident yaw" type="range" min="-3.14" max="3.14" step=".01" value={yaw} onChange={e=>setYaw(Number(e.target.value))}/></label><label>Pitch <input type="range" min="-1.57" max="1.57" step=".01" value={pitch} onChange={e=>setPitch(Number(e.target.value))}/></label><label>Zoom <input type="range" min=".5" max="8" step=".1" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/></label></div>
 <button disabled={!field} onClick={()=>setPlaying(v=>!v)}>{playing?'Pause':'Follow source successors'}</button> <button onClick={()=>select(address)}>Return to shared address</button> {onAddress&&<button onClick={()=>{setPlaying(false);onAddress(selected)}}>Select current address</button>}
 <p>Selected {selected} · {field?('source successor '+field.routeNext[selected]+' · phase '+field.phase[selected].toFixed(5)):'Loading resident field'}</p>
 <details><summary>Original visual research · local source import</summary><p>Import the extracted mode188-glyph.json or temporal-atlas.json from the recovered package. Historical coordinates and times remain separate from resident identity.</p><input aria-label="Import original visual donor" type="file" accept=".json" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void load(f)}}/>{donorError&&<p role="alert">{donorError}</p>}
 {donor&&<><p>Verified recovered bytes · {donor.kind} · {donor.sha256.slice(0,16)}</p><button onClick={()=>setDonorPlaying(v=>!v)}>{donorPlaying?'Pause donor':'Play donor records'}</button><input aria-label="Historical record" type="range" min="0" max={donor.kind==='glyph'?199:1033} value={donorFrame} onChange={e=>setDonorFrame(Number(e.target.value))}/><p>Record {donorFrame+1} · source time {historical?.t??'undefined'} · {donor.kind==='glyph'?'center '+(historical.center??'undefined — excluded from graph'):'phase '+historical.phase_name}</p>
 {donor.kind==='glyph'&&<svg viewBox="0 0 2800 2200" style={{width:'100%',maxHeight:340}} aria-label="Original historical glyph coordinates">{donor.data.STATES.map((s:any)=><circle key={s.id} cx={s.x} cy={s.y} r={s.id===historical.center?16:3} fill={s.id===historical.center?'#fff3c0':s.fill}/>)}{Number.isInteger(historical.center)&&historical.n.map((n:number,i:number)=>{const a=donor.data.STATES[historical.center],b=donor.data.STATES[n];return b?<line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#f3ca80" strokeWidth="4"/>:null})}</svg>}
 <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:200,overflow:'auto'}}>{JSON.stringify(historical,null,2)}</pre></>}
 </details><small>Derived release geometry is not measured physical space. Historical donor data do not mutate the Canon or establish equivalence between coordinate systems.</small>
 </section>
}
