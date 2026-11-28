import {useEffect,useRef,useState} from 'react';
import {api} from './platformAdapter';
const base='/api/swarm/organism/atlas-sweeps';
export default function AtlasSweepR1034({intent,evidence,onInspect}:{intent:string,evidence:any[],onInspect:(id:string)=>void}){
 const [sweep,setSweep]=useState<any>(null),[id,setId]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const token=useRef(0);
 const accept=(s:any,expected?:string)=>{if(s?.schema!=='OMEGA_ATLAS_SWEEP_R1034'||s.canonicalMutation!==false||s.total!==20736||typeof s.id!=='string'||(expected&&s.id!==expected)||!Array.isArray(s.planes))throw Error('Invalid sweep return');setSweep(s);setId(s.id)};
 const read=async(key:string)=>{const t=++token.current;try{const r=await api.get<any>(base+'/'+encodeURIComponent(key));if(t===token.current)accept(r.data?.sweep,key)}catch(e){if(t===token.current)setMessage(String(e))}};
 useEffect(()=>{if(sweep?.status!=='RUNNING')return;const timer=window.setInterval(()=>void read(sweep.id),5000);return()=>window.clearInterval(timer)},[sweep?.id,sweep?.status]);
 const launch=async()=>{if(busy||!intent.trim())return;const t=++token.current;setBusy(true);setMessage('');try{const r=await api.post<any>(base,{intent,evidence,confirmFullAtlas:true,providerBudget:0,genesisBudget:0,opticalBudget:0});if(t===token.current)accept(r.data?.sweep)}catch(e){setMessage(String(e))}finally{setBusy(false)}};
 const cancel=async()=>{if(busy||!sweep)return;const t=++token.current;setBusy(true);try{const r=await api.post<any>(base+'/'+encodeURIComponent(sweep.id)+'/cancel',{});if(t===token.current)accept(r.data?.sweep,sweep.id)}catch(e){setMessage(String(e))}finally{setBusy(false)}};
 return <section aria-label='Full atlas execution' data-r1034-atlas-sweep className='r123-launch'>
 <h3>Full atlas execution · 20,736 lanes</h3><p>Run twelve complete deterministic lane planes through the existing organism. No model calls, Canon mutation or physical device claim. Maximum sweep deadline 30 minutes.</p>
 <div className='r123-actions'><button type='button' className='prime' disabled={busy||!intent.trim()||sweep?.status==='RUNNING'} onClick={()=>void launch()}>Execute all 20,736 lanes</button><label>Sweep ID <input aria-label='Atlas sweep ID' value={id} onChange={e=>setId(e.target.value)}/></label><button type='button' disabled={busy||!/^atlas_[a-f0-9-]{36}$/.test(id)} onClick={()=>void read(id)}>Recover sweep</button>{['RUNNING','PAUSED'].includes(sweep?.status)&&<button type='button' disabled={busy} onClick={()=>void cancel()}>Cancel sweep</button>}</div>
 {message&&<p role='status'>{message}</p>}{sweep&&<><p><strong>{sweep.status}</strong> · {sweep.completed}/20,736 returned successfully · {sweep.failed} failed · {sweep.cancelled} cancelled · {sweep.timedOut} timed out · {sweep.interrupted} interrupted</p><progress max={20736} value={sweep.settled}/><p>{sweep.coverageVerified?'Complete coordinator-return coverage SHA-256: '+sweep.coverageSha256:'Complete coverage not established'}</p><div className='r123-config'>{sweep.planes.map((p:any)=><button type='button' key={p.slot} onClick={()=>onInspect(p.missionId)}>Plane {p.slot}: {p.completed}/1728 · {p.status}</button>)}</div></>}
 </section>
}
