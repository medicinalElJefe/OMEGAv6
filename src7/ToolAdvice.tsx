import {useEffect,useMemo,useRef,useState} from 'react';
import {OMEGA7_CAPABILITIES as catalog} from './capabilityRegistry';
import {goals} from '../src/gatewayContinuity.mjs';
import {atlasAddress,rankTools,readVotes,storeVotes,toolKey,toolLimit,type Vote} from './toolRanking';
type Props={route:string|null;matches:string[]|null;reset:()=>void;open:(route:string)=>void;close:()=>void};
const flex={display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'} as const;
const button={borderRadius:9,border:'1px solid #507486',background:'#122936',color:'#f5fcff',minHeight:42,padding:'8px 12px'};
function goalFor(route:string|null){
 const domain=catalog.find(c=>c.legacyRoute===route)?.domain;
 return goals.find(g=>g.toUpperCase()===domain)??'Work';
}
export default function ToolAdvice({route,matches,reset,open,close}:Props){
 const [goal,setGoal]=useState(()=>goalFor(matches?.[0]??route));
 const [useAtlas,setUseAtlas]=useState(false);
 useEffect(()=>{
  if(matches?.length){
   setGoal(goalFor(matches[0]));
  }
 },[matches]);
 const [address,setAddress]=useState<number|null>(null);
 const [votes,setVotes]=useState<Vote[]>([]),[status,setStatus]=useState(''),[ready,setReady]=useState(false);
 const snapshot=useRef<string|null>(null),box=useRef<HTMLElement>(null);
 const current=catalog.find(c=>c.legacyRoute===route);
 useEffect(()=>{box.current?.focus();box.current?.scrollIntoView({block:'start'})},[matches]);
 useEffect(()=>{
  function refresh(){
   try{
    const raw=localStorage.getItem(toolKey);
    setVotes(readVotes(raw));snapshot.current=raw;setReady(true);setStatus('');
   }catch{setVotes([]);setReady(false);setStatus('Ratings unavailable. Existing data preserved.')}
  }
  function sync(e:StorageEvent){if(e.key===null||e.key===toolKey)refresh()}
  refresh();window.addEventListener('storage',sync);
  return ()=>window.removeEventListener('storage',sync);
 },[]);
 useEffect(()=>{
  if(!useAtlas){setAddress(null);return}
  function sync(){try{setAddress(atlasAddress(localStorage.getItem('omega.v6.address')))}catch{setAddress(null)}}
  sync();const id=window.setInterval(sync,850);
  window.addEventListener('omega7-address-changed',sync);
  return ()=>{clearInterval(id);window.removeEventListener('omega7-address-changed',sync)};
 },[useAtlas]);
 function save(next:Vote[],message:string){
  try{snapshot.current=storeVotes(localStorage,snapshot.current,next);setVotes(next);setStatus(message)}
  catch{setStatus('Could not save. Reload and check browser storage.')}
 }
 function rate(ok:boolean){
  if(!current||!ready)return;
  if(useAtlas){
   try{if(address===null||atlasAddress(localStorage.getItem('omega.v6.address'))!==address)throw Error()}
   catch{setStatus('Wait for the current Atlas address or uncheck the address option.');return}
  }
  save([...votes.slice(1-toolLimit),[goal,current.legacyRoute,ok,useAtlas?address:null]],'Saved '+current.label+' for '+goal+'.');
 }
 const ranked=useMemo(()=>rankTools(votes,goal,useAtlas?address:null,matches??[]),[votes,goal,useAtlas,address,matches]);
 const last=votes.at(-1);
 return <section id="gateway-tool-advice" ref={box} tabIndex={-1} aria-label="Suggested tools" style={{padding:14,background:'#0a1924',color:'#f5fcff',borderRadius:14,marginBottom:10,overflowWrap:'anywhere'}}>
  <div style={flex}><strong>Suggested tools</strong>
   <label>Goal <select style={button} value={goal} onChange={e=>setGoal(e.target.value)}>{goals.map(g=><option key={g}>{g}</option>)}</select></label>
   {matches!==null&&<button style={button} onClick={reset}>Clear draft matches</button>}
   <button style={{...button,marginLeft:'auto'}} onClick={close}>Close suggestions</button>
  </div>
  <p>{matches===null?'Based on goal, availability and your ratings.':matches.length?'Matching panels from your draft. Clear matches to see all tools.':'No draft matches. Showing suggestions for your goal.'} Opening a panel does not run a task.</p>
  <div style={flex}>{ranked.filter(x=>x.cap!==current).slice(0,4).map(({cap,total,method})=>
   <button key={cap.id} style={{...button,flex:'1 1 155px',textAlign:'left'}} onClick={()=>open(cap.legacyRoute)}>
    <strong style={{display:'block',color:'#97ebdd'}}>{cap.label}</strong>
    <span style={{display:'block',fontSize:13,margin:'5px 0'}}>{cap.primaryAction}</span>
    <small>{cap.availability==='READY'?'Open panel':cap.availability==='HELD'?'Execution held':'Limited'} · {total} ratings {method?'· '+method:''}</small>
   </button>)}</div>
  {matches?.length===1&&matches[0]===route&&<p>This panel is already open.</p>}
  {current&&<div style={{...flex,marginTop:12}}><strong>Was {current.label} useful for {goal}?</strong>
   <button style={button} disabled={!ready} onClick={()=>rate(true)}>Helpful</button>
   <button style={button} disabled={!ready} onClick={()=>rate(false)}>Unhelpful</button></div>}
  <p><label><input type="checkbox" checked={useAtlas} onChange={e=>setUseAtlas(e.target.checked)}/> Include Atlas address in new ratings and suggestions {useAtlas?'· '+(address??'Unavailable'):''}</label></p>
  <small>Only explicit ratings are saved by this panel. This browser keeps the last {toolLimit} across goals. No draft text is stored here.</small>
  <details><summary>Review or clear panel ratings ({votes.length})</summary>
   <div style={flex}>
    <button style={button} disabled={!ready||!last} onClick={()=>save(votes.slice(0,-1),'Last rating removed.')}>Undo last rating</button>
    <button style={button} disabled={!ready||!last} onClick={()=>{if(window.confirm('Remove all local panel ratings for all goals?'))save([],'Panel ratings removed.')}}>Clear panel ratings</button>
   </div>
   <ol style={{maxHeight:180,overflow:'auto'}}>{votes.map(([g,r,v,a],i)=><li key={i}>{g} · {r} · {v?'Helpful':'Unhelpful'} {a!==null?'· '+a:''}</li>)}</ol>
  </details>
  <span role="status">{status}</span>
 </section>
}
