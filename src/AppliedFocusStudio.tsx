import SourceSceneInstrument from './SourceSceneInstrument';
import {appendSaiLedger,readSaiLedgerRaw} from './saiB059Runtime';
import {useEffect,useRef,useState} from 'react';
import {APPLIED_FOCUS,executeAppliedFocus,replayAppliedFocus,resolveDirectedFocus,replayDirectedFocus,discoverDirectedPaths,resolveAffineNeed,replayAffineNeed,prepareAffineNeedRecipe,recoverAffineNeedLedger,AFFINE_NEED_EVENT_R1101,type AppliedFocus} from './appliedFocusRuntime';
import {parseRelationalActionsR1092} from './relationalFieldRuntimeR1091';
export default function AppliedFocusStudio({entity}:{entity:number}){
 const [focus,setFocus]=useState<AppliedFocus>('explore'),[path,setPath]=useState('1,2,-1,-2'),[result,setResult]=useState<any>(null),[frame,setFrame]=useState(0),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 const [target,setTarget]=useState(''),[alternatives,setAlternatives]=useState('2,1,-2,-1'),[minMemory,setMinMemory]=useState(''),[minValue,setMinValue]=useState(''),[maxQ,setMaxQ]=useState(''),[stay,setStay]=useState(false),[resolution,setResolution]=useState<any>(null),[inspect,setInspect]=useState(0);
 const [depth,setDepth]=useState(8),[census,setCensus]=useState<any>(null),[affine,setAffine]=useState<any>(null),[retained,setRetained]=useState<any>(null);
 const epoch=useRef(0);
 useEffect(()=>{setRetained(null)},[entity,focus]);
 const needEpoch=useRef(0);
 useEffect(()=>{needEpoch.current++;setResolution(null);setCensus(null);setAffine(null);setBusy(false);return()=>{needEpoch.current++}},[entity,focus,path,target,alternatives,minMemory,minValue,maxQ,stay,depth]);
 const resolve=async(auto=false)=>{const token=++needEpoch.current;setBusy(true);setResolution(null);setAffine(null);setCensus(null);setStatus('');try{
  const address=target.trim()===''?entity:Number(target);
  const found=auto?await discoverDirectedPaths(entity,address,0,depth):null;
  if(token!==needEpoch.current)return;
  setCensus(found);
  if(found&&found.total===0){setStatus('No signed path reaches target within declared depth');return}
  const result=await resolveDirectedFocus({origin:entity,focus,mapping:0,rho:.972,initial:0,candidates:found?found.candidates:[parseRelationalActionsR1092(path),...alternatives.split(';').filter(a=>a.trim()).map(parseRelationalActionsR1092)],target:{address,...(minMemory.trim()?{minimumMemory:Number(minMemory)}:{}),...(minValue.trim()?{minimumValue:Number(minValue)}:{}),...(maxQ.trim()?{maximumContradiction:Number(maxQ)}:{}),requireStay:stay}});
  if(token===needEpoch.current){setResolution(result);setInspect(0);setStatus(result.resolution.status)}
 }catch(e){if(token===needEpoch.current)setStatus(String(e))}finally{if(token===needEpoch.current)setBusy(false)}};
 const solveAll=async()=>{const token=++needEpoch.current;setBusy(true);setResolution(null);setCensus(null);setAffine(null);setStatus('');try{
  const address=target.trim()===''?entity:Number(target);
  const r=await resolveAffineNeed({origin:entity,focus,mapping:0,rho:.972,initial:0,depth,target:{address,...(minMemory.trim()?{minimumMemory:Number(minMemory)}:{}),...(minValue.trim()?{minimumValue:Number(minValue)}:{}),...(maxQ.trim()?{maximumContradiction:Number(maxQ)}:{}),requireStay:stay}});
  if(token===needEpoch.current){setAffine(r);setResolution(r.witness);setInspect(0);setStatus(r.status)}
 }catch(e){if(token===needEpoch.current)setStatus(String(e))}finally{if(token===needEpoch.current)setBusy(false)}};
 const exportAffine=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(affine)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='omega-affine-need.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 const exportDirected=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(resolution)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='omega-directed-focus.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 useEffect(()=>{epoch.current++;setResult(null);setBusy(false);return()=>{epoch.current++}},[entity,focus,path]);
 const run=async()=>{const token=++epoch.current;setBusy(true);setStatus('');setResult(null);try{const r=await executeAppliedFocus({origin:entity,focus,actions:parseRelationalActionsR1092(path),mapping:0,rho:.972,initial:0});if(token===epoch.current){setResult(r);setFrame(0);setStatus('Source transport verified')}}catch(e){if(token===epoch.current)setStatus(String(e))}finally{if(token===epoch.current)setBusy(false)}};
 const current=result?.frames[frame];

 const download=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(result)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='omega-applied-focus.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 return <section aria-label="Applied focus studio" style={{background:'#0b1724',color:'#d9e8ee',border:'1px solid #365869',borderRadius:18,padding:16,margin:'16px 0',minWidth:0}}>
 <h3>Applied focus · source instruments</h3><p>Shared origin {entity} · independent ordered path · derived release geometry</p>
 <div style={{display:'flex',flexWrap:'wrap',gap:8}}>{Object.keys(APPLIED_FOCUS).map(k=><button key={k} aria-pressed={focus===k} onClick={()=>setFocus(k as AppliedFocus)}>{k}</button>)}</div>
 <label>Ordered actions <input value={path} onChange={e=>setPath(e.target.value)} maxLength={2048}/></label> <button disabled={busy} onClick={()=>void run()}>{busy?'Computing':'Execute focus'}</button>
 <p role="status">{status}</p>
 {current&&<><SourceSceneInstrument address={current.address} path={result.frames.map((f:any)=>f.address)} initialChannel={APPLIED_FOCUS[focus].channel}/>
 <label>Ordered frame <input type="range" min="0" max={result.frames.length-1} value={frame} onChange={e=>setFrame(Number(e.target.value))}/></label>
 <p>Address {current.address} · phase {current.phase.toFixed(5)} · projected value {current.value.toPrecision(6)} · source successor {current.successor}</p>
 <p>Endpoint tessellation · {result.tile.cells.length} source cells</p>
 <svg viewBox={`0 0 ${APPLIED_FOCUS[focus].tile} ${APPLIED_FOCUS[focus].tile}`} style={{width:'100%',maxWidth:400}} aria-label="Source endpoint tessellation">{result.tile.cells.flatMap((c:any)=>c.triangles.map((t:any,i:number)=><polygon key={c.address+':'+i} points={t.points} fill={t.fill}/>))}</svg>
 <p>Source field: {result.receipt.provenance.field.name} · receipt {result.sha256.slice(0,16)}</p>
 <button onClick={download}>Export receipt</button> <button disabled={busy} onClick={async()=>{const token=epoch.current;setBusy(true);try{await replayAppliedFocus(result);if(token===epoch.current)setStatus('Complete focus receipt replay matched')}catch(e){if(token===epoch.current)setStatus(String(e))}finally{if(token===epoch.current)setBusy(false)}}}>Replay complete receipt</button></>}
 <section style={{marginTop:20,borderTop:'1px solid #365869',paddingTop:16}} aria-label="Directed result resolution">
 <h4>Directed result · qualify competing histories</h4>
 <p>Resolve only the stated need. Retain alternatives that satisfy it; inspect unresolved mode contracts without treating them as independent evidence.</p>
 <div style={{display:'flex',flexWrap:'wrap',gap:12}}>
 <label>Target address <input type="number" min="0" max="20735" placeholder={String(entity)} value={target} onChange={e=>setTarget(e.target.value)}/></label>
 <label>Minimum source value <input type="number" step="any" value={minValue} onChange={e=>setMinValue(e.target.value)}/></label>
 <label>Minimum modeled memory <input type="number" step="any" value={minMemory} onChange={e=>setMinMemory(e.target.value)}/></label>
 <label>Maximum contradiction <input type="number" step="any" value={maxQ} onChange={e=>setMaxQ(e.target.value)}/></label>
 <label><input type="checkbox" checked={stay} onChange={e=>setStay(e.target.checked)}/> Require both source gates STAY</label></div>
 <label>Alternative paths (semicolon separated) <input maxLength={2048} value={alternatives} onChange={e=>setAlternatives(e.target.value)}/></label> <button disabled={busy} onClick={()=>void resolve()}>Resolve stated need</button> <label>Discovery depth <input type="number" min="0" max="12" value={depth} onChange={e=>setDepth(Number(e.target.value))}/></label> <button disabled={busy} onClick={()=>void resolve(true)}>Discover and evaluate paths</button> <button disabled={busy} onClick={()=>void solveAll()}>Resolve all paths in depth</button> <button disabled={busy} onClick={async()=>{const token=++needEpoch.current;setBusy(true);setRetained(null);try{const raw=readSaiLedgerRaw();const r=await recoverAffineNeedLedger(raw,entity,focus);if(readSaiLedgerRaw()!==raw)throw Error('AFFINE_LEDGER_CHANGED');if(token===needEpoch.current){setRetained(r);setStatus('Saved search independently recovered')}}catch(e){if(token===needEpoch.current)setStatus(String(e))}finally{if(token===needEpoch.current)setBusy(false)}}}>Recover saved search</button>
 {census&&<p>{census.total.toLocaleString()} ordered endpoint paths within depth {census.depth}; {census.candidates.length} evaluated candidates. {census.complete?'All paths in scope evaluated.':'Bounded prefix only; other histories remain unresolved.'}</p>}
 {retained&&<div><strong>Recovered result · {retained.result.status}</strong><p>Target {retained.result.request.target.address} · depth {retained.result.request.depth} · {retained.result.extrema.total.toLocaleString()} endpoint histories · ledger {retained.entryHash.slice(0,12)}</p>{retained.result.extrema.max&&<button onClick={()=>setPath(retained.result.extrema.max.actions.join(','))}>Use recovered maximum-memory path</button>}</div>}
 {affine&&<div data-affine-need-status={affine.status}><strong>{affine.status}</strong><p>{affine.extrema.total.toLocaleString()} endpoint histories · {affine.extrema.transitions.toLocaleString()} compressed transitions. {affine.extrema.min?'Memory interval '+affine.extrema.min.memory.toPrecision(8)+' … '+affine.extrema.max.memory.toPrecision(8):'No endpoint within depth'}</p><small>All ordered paths within the chosen depth are covered by monotone affine extrema. Witnesses below are not an enumeration of all qualifying histories.</small><div><button onClick={exportAffine}>Export complete search evidence</button> <button disabled={busy} onClick={async()=>{const token=needEpoch.current;setBusy(true);try{await replayAffineNeed(affine);if(token===needEpoch.current)setStatus('Complete affine search replay matched')}catch(e){if(token===needEpoch.current)setStatus(String(e))}finally{if(token===needEpoch.current)setBusy(false)}}}>Replay complete search</button> <button disabled={busy} onClick={async()=>{const token=needEpoch.current;setBusy(true);try{const recipe=await prepareAffineNeedRecipe(affine);if(token!==needEpoch.current)return;await appendSaiLedger(AFFINE_NEED_EVENT_R1101,recipe);if(token===needEpoch.current)setStatus('Verified search retained in SAI')}catch(e){if(token===needEpoch.current)setStatus(String(e))}finally{if(token===needEpoch.current)setBusy(false)}}}>Retain verified search</button></div></div>}
 {resolution&&<><p>{resolution.resolution.status} · {resolution.resolution.qualifying.length}/{resolution.candidates.length} candidates · {resolution.modeContexts.length} distinct source addresses</p>
 <div style={{display:'grid',gap:8,gridTemplateColumns:'repeat(auto-fit,minmax(min(220px,100%),1fr))'}}>{resolution.candidates.map((c:any)=><div key={c.index} style={{border:'1px solid '+(c.qualifies?'#73b9a3':'#665657'),padding:10,borderRadius:10}}><strong>Path {c.index+1} · {c.qualifies?'qualifies':'excluded'}</strong><p>{c.actions.join(', ')||'Identity'} → {c.endpoint}</p><p>Memory {c.memory.toPrecision(6)} · value {c.sourceValue.toPrecision(6)}</p><small>{Object.entries(c.conditions).map(([k,v])=>k+': '+(v?'pass':'fail')).join(' · ')}</small><div><button disabled={busy} onClick={()=>{setPath(c.actions.join(','));}}>Inspect path in studio</button></div></div>)}</div>
 <label>Mode context <select value={inspect} onChange={e=>setInspect(Number(e.target.value))}>{resolution.modeContexts.map((m:any,i:number)=><option value={i} key={m.address}>Address {m.address}</option>)}</select></label>
 <p>{resolution.modeContexts[inspect].audit.sourceRecords} source records · {resolution.modeContexts[inspect].audit.canonLenses} Canon lenses · {resolution.modeContexts[inspect].audit.gatedFormulas} gated formulas</p>
 <details><summary>Inspect formula contracts and all mode readings</summary><div style={{maxHeight:300,overflow:'auto'}}>{resolution.modeContexts[inspect].formulaContracts.map((f:any)=><p key={f.id}>{f.id} · {f.state} · {f.formula} {f.missing.join(', ')}</p>)}{resolution.modeContexts[inspect].readings.map((m:any)=><p key={m.id}>{m.id} · {m.provenance} · {m.gate}</p>)}</div></details>
 <button onClick={exportDirected}>Export directed evidence</button> <button disabled={busy} onClick={async()=>{const token=needEpoch.current;setBusy(true);try{await replayDirectedFocus(resolution);if(token===needEpoch.current)setStatus('Directed evidence replay matched')}catch(e){if(token===needEpoch.current)setStatus(String(e))}finally{if(token===needEpoch.current)setBusy(false)}}}>Verify directed evidence</button></>}
 </section>
 <small>Source-derived projection, not measured physical space. No canonical mutation or empirical admission.</small></section>;
}
