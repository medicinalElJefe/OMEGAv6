import {useMemo,useState} from 'react';
import matrix from '../docs/OMEGA_MISSING_CAPABILITY_CONVERGENCE_R386.md?raw';
import {parseConvergenceBacklogR388,selectNextConvergenceItemR388,declineHoldDispositionR509} from './system/convergenceBacklogR388.js';
import {contractLaneR509} from './system/capabilityContractsR509.js';
import {hashText} from './system/portableSha256.mjs';
const items=parseConvergenceBacklogR388(matrix);
const sections=[...new Set(items.map((x:any)=>String(x.section)))];
const matrixSha256=hashText(matrix);
export default function ConvergenceBacklogPanelR1086(){
 const [state,setState]=useState<any>(null),[message,setMessage]=useState('Recorded state has not been loaded.'),[busy,setBusy]=useState(false),[section,setSection]=useState('ALL'),[query,setQuery]=useState(''),[filter,setFilter]=useState('OPEN'),[selected,setSelected]=useState('');
 const load=async()=>{setBusy(true);setState(null);setMessage('');try{
 const r=await fetch('/omega-r170-selfbuild-state.json',{cache:'no-store'});if(!r.ok)throw Error('State asset unavailable: '+r.status);
 const raw=await r.text();if(raw.length>4*1024*1024)throw Error('State asset exceeds recovery budget');
 const v=JSON.parse(raw);if(!v||!Array.isArray(v.r388AdvancedItemIds)||!Array.isArray(v.r388Receipts)||!Array.isArray(v.r388CanonicalAdvancements))throw Error('Recorded state shape invalid');
 setState({data:v,sha256:hashText(raw)});setMessage('Recorded state loaded. This is not live deployment or functional acceptance proof.');
 }catch(e){setMessage(String(e))}finally{setBusy(false)}};
 const data=state?.data;
 const advanced=useMemo(()=>new Set<string>(data?[...data.r388AdvancedItemIds,...data.r388CanonicalAdvancements.filter((x:any)=>x.status==='RELEASE_CLEAN').map((x:any)=>x.itemId)]:[]),[data]);
 const held=useMemo(()=>data?(data.r388Receipts as any[]).slice(-8).flatMap(x=>x.declinedItemScars||[]):[],[data]);
 const rows=useMemo(()=>items.map((x:any)=>({item:x,lane:contractLaneR509(x),recorded:x.completed||advanced.has(x.id),hold:declineHoldDispositionR509(x,held)})),[advanced,held]);
 const visible=rows.filter((r:any)=>(section==='ALL'||r.item.section===section)&&(filter==='ALL'||(filter==='OPEN'?!r.recorded:r.recorded))&&(!query.trim()||(r.item.id+' '+r.item.objective).toLowerCase().includes(query.trim().toLowerCase())));
 const active=rows.find((r:any)=>r.item.id===selected);
 const next=useMemo(()=>selectNextConvergenceItemR388({markdown:matrix,advancedItemIds:[...advanced],heldItemEvidence:held}),[advanced,held]);
 const exportRows=()=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify({schema:'OMEGA_CONVERGENCE_INSPECTION_R1086',matrixSha256,stateSha256:state?.sha256??null,recordedStateLoaded:!!state,rows,selection:next,canonicalMutation:false},null,2)],{type:'application/json'}));a.href=url;a.download='omega-convergence-inspection.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 return <section className='panel' aria-label='Full build convergence obligations' data-convergence-r1086='source-matrix'><header className='section-head'><div><p className='overline'>R386 · R388 · R509</p><h2>Full build convergence</h2><p>Inspect the actual source matrix, proof obligations and existing repair targets. No new build authority.</p></div></header>
 <div className='action-row'><button disabled={busy} onClick={()=>void load()}>{busy?'Reading recorded state…':'Load recorded build state'}</button><button onClick={exportRows}>Export inspection</button></div><p role='status'>{message}</p>
 <div className='action-row'><b>{rows.length} objectives</b><span>{next.remaining} open {state?'under recorded state':'in source matrix only'}</span><span>{next.needsAcceptanceContractCount} contract debt</span><span>{next.eligibleCount} mutation eligible</span><span>{next.proofReadyCount} proof eligible</span></div>
 <div className='action-row'><label>Section <select value={section} onChange={e=>setSection(e.target.value)}><option>ALL</option>{sections.map(x=><option key={x}>{x}</option>)}</select></label><label>Status <select value={filter} onChange={e=>setFilter(e.target.value)}><option>OPEN</option><option>RECORDED</option><option>ALL</option></select></label><label>Search <input value={query} onChange={e=>setQuery(e.target.value)} placeholder='Objective or identifier'/></label></div>
 <div style={{maxHeight:360,overflow:'auto'}}>{visible.map((r:any)=><button key={r.item.id} style={{display:'block',width:'100%',textAlign:'left',marginBottom:4,whiteSpace:'normal'}} aria-pressed={selected===r.item.id} onClick={()=>setSelected(r.item.id)}><b>{r.item.id}</b> · {r.item.objective}<small style={{display:'block'}}>{r.recorded?'RECORDED ADVANCEMENT — not functional proof':r.hold.held?'HELD BY DECLINE':r.lane.state}</small></button>)}</div>
 {active&&<article aria-live='polite'><h3>{active.item.id} · {active.item.objective}</h3><p>{active.lane.state} · {active.hold.held?'Held by returned evidence':'No loaded decline hold'}</p><p>Existing target paths: {active.item.affected.join(' · ')||'No authorized source target'}</p><p>Required workflows: {active.item.expectedProofs.join(' · ')}</p>{active.item.acceptanceContract&&<pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(active.item.acceptanceContract,null,2)}</pre>}</article>}
 <small>Matrix SHA-256 {matrixSha256.slice(0,16)}… · State {state?.sha256.slice(0,16)??'not loaded'}</small></section>
}
