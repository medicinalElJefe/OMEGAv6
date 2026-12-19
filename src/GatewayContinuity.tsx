import {useEffect,useMemo,useState} from 'react';
import {dataset,goals,key,limit,readRatings,fitRatings} from './gatewayContinuity.mjs';
type Props={address:number;busy:boolean;load:(data:ReturnType<typeof dataset>)=>void};
export default function GatewayContinuity(props:Props){
 const [goal,setGoal]=useState('Explore');
 return <section id="gateway-continuity" tabIndex={-1} aria-label="Learn from Atlas results" style={{padding:14,border:'1px solid #60758c',borderRadius:12,marginBottom:12,overflowWrap:'anywhere'}}>
  <h3>Learn from Atlas results</h3>
  <label>Goal <select value={goal} onChange={e=>setGoal(e.target.value)}>{goals.map(g=><option key={g}>{g}</option>)}</select></label>
  <Ratings key={goal} goal={goal} {...props}/>
 </section>
}
function Ratings({goal,address,busy,load}:Props & {goal:string}){
 const name=key(goal);
 const [rows,setRows]=useState<[number,boolean][]>([]);
 const [snapshot,setSnapshot]=useState<string|null>(null);
 const [ready,setReady]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{
  function refresh(){
   try{
    const raw=localStorage.getItem(name);
    setRows(readRatings(raw));setSnapshot(raw);setReady(true);setMessage('');
   }catch{setReady(false);setMessage('Local ratings unavailable or invalid. No data overwritten.')}
  }
  refresh();
  const sync=(e:StorageEvent)=>{if(e.key===name||e.key===null)refresh()};
  window.addEventListener('storage',sync);
  return ()=>window.removeEventListener('storage',sync);
 },[name]);
 function save(next:[number,boolean][]){
  try{
   if(localStorage.getItem(name)!==snapshot)throw Error();
   const raw=JSON.stringify(next);
   if(next.length)localStorage.setItem(name,raw);else localStorage.removeItem(name);
   setSnapshot(next.length?raw:null);setRows(next);setMessage('Local ratings updated.');
  }catch{setMessage('Could not save. Reload and check browser storage.')}
 }
 const predict=useMemo(()=>fitRatings(rows),[rows]);
 const s=predict(address);
 return <>
  <p>Was the result at address {address} useful for this goal? Only your ratings are saved here, in this browser. The last {limit} ratings per goal are kept.</p>
  <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
   <button disabled={!ready} onClick={()=>save([...rows.slice(1-limit),[address,true]])}>Helpful</button>
   <button disabled={!ready} onClick={()=>save([...rows.slice(1-limit),[address,false]])}>Unhelpful</button>
   <button disabled={!ready||!rows.length} onClick={()=>save(rows.slice(0,-1))}>Undo last rating</button>
   <button disabled={!ready||!rows.length} onClick={()=>{if(window.confirm('Clear '+goal+' ratings? Existing training snapshots are separate.'))save([])}}>Clear goal ratings</button>
  </div>
  {ready&&<><p>{rows.length} ratings · {s.unique} distinct addresses · {s.support} rated neighbors · {s.own} ratings here</p>
  {!!rows.length&&<p>Estimated usefulness {Math.round(100*s.estimate)}% · {s.method} · {s.methodSamples} earlier comparisons · Recent outcome adjustment {s.calibration.toFixed(3)} (shown separately)</p>}
  <details><summary>How the estimate is tested</summary>
   <p>Address across four resolutions, from 12 to 20,736 cells — {s.levels.join(' → ')}. Each axis wraps from 11 to 0. Predictions use earlier ratings only. Gateway compares neighbors, groups, individual axes, differences between axes and recent ratings. New patterns must outperform the earlier rule over at least 12 comparisons and retain a recent advantage. The earlier rule includes neighbors only after 12 comparisons with lower total error than the baseline.</p>
   {!!rows.length&&<p>All {rows.length} predictions before feedback · Mean squared error · Baseline {s.referenceMse?.toFixed(4)} · Earlier neighbor rule {s.previousMse?.toFixed(4)} · Adaptive {s.onlineMse?.toFixed(4)}</p>}
   <p>{s.comparisons} neighbor comparisons · Mean squared error, lower is better · Baseline {s.baseMse?.toFixed(4)??'—'} · With neighbors {s.geometryMse?.toFixed(4)??'—'}</p>
   <ol>{rows.slice(-5).map(([a,v],i)=><li key={i}>{a} · {v?'Helpful':'Unhelpful'}</li>)}</ol>
  </details></>}
  <p>Rate 30 distinct addresses to prepare a local training set. Each address gets one average rating. Loading a snapshot leaves training off. Clearing ratings leaves loaded and saved snapshots intact.</p>
  <button disabled={!ready||busy||s.unique<30} onClick={()=>load(dataset(rows,goal))}>Load ratings into trainer below</button>
  <p role="status">{message}</p>
 </>
}
