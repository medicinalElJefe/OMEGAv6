import {useEffect,useMemo,useRef,useState} from 'react';
import {contextForRouteR1102,contextAddressR1102,experienceRoutesR1102,EXPERIENCE_CONTEXTS_R1102} from './experienceContextR1102';
import {R534_EXECUTABLE_BINDING_IDS} from '../src/accumulativeCapabilityExecutionR534';
import {R553_HISTORY_KEY,parseSourceHistoryR553,runSourceHistoryR553,type R553Entry} from '../src/sourceModelHistoryR553';
import {initCorpusPack} from '../src/corpusRuntime';
import {OMEGA7_CAPABILITIES} from './capabilityRegistry';
const getAddress=()=>{try{const a=Number(localStorage.getItem('omega.v6.address')||11498);return Number.isInteger(a)&&a>=0&&a<20736?a:null}catch{return null}};
type Props={route:string|null;onOpen:(route:string)=>void};
export function ExperienceContextR1102({route,onOpen}:Props){
 const [expanded,setExpanded]=useState(false),[experience,setExperience]=useState('EXPLORE'),[address,setAddress]=useState(getAddress),[chosen,setChosen]=useState(''),[result,setResult]=useState<R553Entry|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const epoch=useRef(0);
 const nodes=useMemo(()=>route?contextForRouteR1102(route):[],[route]);
 const node=nodes.find(n=>n.identity.id===chosen)||nodes[0];
 const currentResult=result&&result.capabilityId===node?.identity.id&&result.address===address?result:null;
 const context=node?contextAddressR1102(node.identity.id,currentResult?'OBSERVE':'INSPECT',currentResult?.executionClaimed===true):null;
 useEffect(()=>{epoch.current++;setChosen('');setResult(null);setBusy(false);setError('')},[route,address]);
 useEffect(()=>{const sync=()=>setAddress(getAddress());window.addEventListener('omega7-address-changed',sync);window.addEventListener('storage',sync);return()=>{epoch.current++;window.removeEventListener('omega7-address-changed',sync);window.removeEventListener('storage',sync)}},[]);
 const run=async()=>{if(!node||address===null||busy||!R534_EXECUTABLE_BINDING_IDS.includes(node.identity.id))return;const token=++epoch.current,id=node.identity.id,a=address;setBusy(true);setError('');try{
  await initCorpusPack();
  if(token!==epoch.current||getAddress()!==a)return;
  const previous=parseSourceHistoryR553(localStorage.getItem(R553_HISTORY_KEY)),at=new Date().toISOString(),r=runSourceHistoryR553(id,a,previous,at,id+':'+at+':'+crypto.randomUUID());
  if(token!==epoch.current||getAddress()!==a)return;
  setResult(r.entry);try{localStorage.setItem(R553_HISTORY_KEY,JSON.stringify(r.history))}catch{setError('Result computed; local history could not be retained.')}
 }catch(e){if(token===epoch.current)setError(String(e))}finally{if(token===epoch.current)setBusy(false)}};
 const promoted=experienceRoutesR1102(experience);
 return <section className='o7-contextual-field' data-r1102-experience-context aria-label='Source-bound experience context'>
 <div className='o7-context-line'><div><span>ACTIVE EXPERIENCE</span><strong>{route?OMEGA7_CAPABILITIES.find(c=>c.legacyRoute===route)?.label||route:'Choose your purpose'}</strong><small>{address===null?'Shared address unavailable':'Atlas address '+address.toLocaleString()+' · State ID '+(address+1).toLocaleString()} {node?' · '+node.pillar.replaceAll('_',' ').toLowerCase():''}</small></div><button type='button' aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'Close context':'Experience & source context'}</button></div>
 {expanded&&<div className='o7-context-body'>
 <nav aria-label='Existing R257 experience modes' className='o7-context-modes'>{EXPERIENCE_CONTEXTS_R1102.map(e=><button key={e.id} type='button' aria-pressed={experience===e.id} onClick={()=>setExperience(e.id)}>{e.label}</button>)}</nav>
 <div className='o7-context-tools'>{promoted.map(c=><button key={c.id} type='button' onClick={()=>onOpen(c.legacyRoute)}>{c.label}<span>↗</span></button>)}</div>
 {node&&context&&<div className='o7-context-inspector'><div><label>Source lineage <select aria-label='Active source lineage' value={node.identity.id} onChange={e=>{epoch.current++;setChosen(e.target.value);setResult(null);setBusy(false);setError('')}}>{nodes.map(n=><option key={n.identity.id} value={n.identity.id}>{n.identity.name}</option>)}</select></label><p>{node.function}</p><p>{node.evidence.truthClass.replaceAll('_',' ')} · {node.strongestImplementation.state.replaceAll('_',' ')}</p><small>{node.evidence.currentEvidence}</small></div>
 <div className='o7-context-coordinate'><span>R550 WORKSPACE ADDRESS</span><strong>{context.address.toLocaleString()}</strong><small>{context.pillar.replaceAll('_',' ')} / {context.stage} / {context.interaction} / {context.evidence}</small><small>UX coordinate, not the source-state address or an execution proof.</small></div>
 <div><button type='button' disabled={busy||address===null||!R534_EXECUTABLE_BINDING_IDS.includes(node.identity.id)} onClick={()=>void run()}>{busy?'Computing…':R534_EXECUTABLE_BINDING_IDS.includes(node.identity.id)?'Run bound source operation':'No bound read-only operation'}</button>{node.remainingGap&&<p>{node.remainingGap}</p>}<details><summary>Dependencies and evidence requirements</summary><p>{node.dependencies.join(' · ')}</p><p>{node.evidence.requirements.join(' · ')}</p></details></div>
 {currentResult&&<details open><summary>{currentResult.status} · address {currentResult.address} · State ID {currentResult.address+1}</summary><pre>{JSON.stringify(currentResult.result,null,2)}</pre></details>}
 {error&&<p role='alert'>{error}</p>}
 </div>}
 </div>}
 </section>
}
