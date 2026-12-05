import {useEffect,useRef,useState} from 'react';
import {APPLIED_FOCUS,executeAppliedFocus,replayAppliedFocus,type AppliedFocus} from './appliedFocusRuntime';
import {parseRelationalActionsR1092} from './relationalFieldRuntimeR1091';
export default function AppliedFocusStudio({entity}:{entity:number}){
 const [focus,setFocus]=useState<AppliedFocus>('explore'),[path,setPath]=useState('1,2,-1,-2'),[result,setResult]=useState<any>(null),[frame,setFrame]=useState(0),[angle,setAngle]=useState(0),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 const epoch=useRef(0);
 useEffect(()=>{epoch.current++;setResult(null);setBusy(false);return()=>{epoch.current++}},[entity,focus,path]);
 const run=async()=>{const token=++epoch.current;setBusy(true);setStatus('');setResult(null);try{const r=await executeAppliedFocus({origin:entity,focus,actions:parseRelationalActionsR1092(path),mapping:0,rho:.972,initial:0});if(token===epoch.current){setResult(r);setFrame(0);setStatus('Source transport verified')}}catch(e){if(token===epoch.current)setStatus(String(e))}finally{if(token===epoch.current)setBusy(false)}};
 const current=result?.frames[frame];
 const project=(f:any)=>[240+170*(f.x*Math.cos(angle)-f.z*Math.sin(angle)),155-170*f.y];
 const download=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(result)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='omega-applied-focus.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 return <section aria-label="Applied focus studio" style={{background:'#0b1724',color:'#d9e8ee',border:'1px solid #365869',borderRadius:18,padding:16,margin:'16px 0',minWidth:0}}>
 <h3>Applied focus · source instruments</h3><p>Shared origin {entity} · independent ordered path · derived release geometry</p>
 <div style={{display:'flex',flexWrap:'wrap',gap:8}}>{Object.keys(APPLIED_FOCUS).map(k=><button key={k} aria-pressed={focus===k} onClick={()=>setFocus(k as AppliedFocus)}>{k}</button>)}</div>
 <label>Ordered actions <input value={path} onChange={e=>setPath(e.target.value)} maxLength={2048}/></label> <button disabled={busy} onClick={()=>void run()}>{busy?'Computing':'Execute focus'}</button>
 <p role="status">{status}</p>
 {current&&<><svg viewBox="0 0 480 310" style={{width:'100%',maxHeight:360,background:'#07121c',borderRadius:12}} aria-label="Derived source trajectory"><polyline points={result.frames.map((f:any)=>project(f).join(',')).join(' ')} stroke="#63bfc4" strokeWidth="2" fill="none"/>{result.frames.map((f:any,i:number)=><circle key={i} cx={project(f)[0]} cy={project(f)[1]} r={i===frame?6:3} fill={i===frame?'#ffe0a0':'#70c9ca'}/>)}</svg>
 <label>Rotate <input type="range" min="0" max="6.283" step=".01" value={angle} onChange={e=>setAngle(Number(e.target.value))}/></label>
 <label>Ordered frame <input type="range" min="0" max={result.frames.length-1} value={frame} onChange={e=>setFrame(Number(e.target.value))}/></label>
 <p>Address {current.address} · phase {current.phase.toFixed(5)} · projected value {current.value.toPrecision(6)} · source successor {current.successor}</p>
 <p>Endpoint tessellation · {result.tile.cells.length} source cells</p>
 <svg viewBox={`0 0 ${APPLIED_FOCUS[focus].tile} ${APPLIED_FOCUS[focus].tile}`} style={{width:'100%',maxWidth:400}} aria-label="Source endpoint tessellation">{result.tile.cells.flatMap((c:any)=>c.triangles.map((t:any,i:number)=><polygon key={c.address+':'+i} points={t.points} fill={t.fill}/>))}</svg>
 <p>Source field: {result.receipt.provenance.field.name} · receipt {result.sha256.slice(0,16)}</p>
 <button onClick={download}>Export receipt</button> <button disabled={busy} onClick={async()=>{const token=epoch.current;setBusy(true);try{await replayAppliedFocus(result);if(token===epoch.current)setStatus('Complete focus receipt replay matched')}catch(e){if(token===epoch.current)setStatus(String(e))}finally{if(token===epoch.current)setBusy(false)}}}>Replay complete receipt</button></>}
 <small>Source-derived projection, not measured physical space. No canonical mutation or empirical admission.</small></section>;
}
