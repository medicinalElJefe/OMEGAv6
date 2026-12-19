import {useEffect,useMemo,useState,lazy,Suspense} from 'react';
import SelfBuildTruthR539 from '../SelfBuildTruthR539';
import HybridLinkR32 from '../../src/HybridLinkR32';
import {HybridRuntimeSnapshotProviderR238} from '../../src/HybridRuntimeSnapshotR238';
import UniversalQualityControl from '../../src/UniversalQualityControl';
import WovenBuildOutPanel from '../../src/WovenBuildOutPanel';
import SAISovereignControl from '../../src/SAISovereignControl';
import IntelligenceFabricPanel from '../../src/IntelligenceFabricPanel';
import OmegaIntentWorkbenchR85 from '../../src/OmegaIntentWorkbenchR85';
import {api} from '../../src/platformAdapter';
import {useWorkspaceServiceStatusR1035,WorkspaceServiceNoticeR1035} from './useWorkspaceServiceStatusR1035';
import {corpusState,decodeAddress,initCorpusPack} from '../../src/corpusRuntime';
import {sourceBackedModeSummary} from '../../src/sourceBackedModeRuntimeR21';
import type {Omega7Depth} from '../capabilityRegistry';
const OmegaLocalHubPanelR884=lazy(()=>import('./OmegaLocalHubPanelR884'));
const OwnerComputeContinuityR1=lazy(()=>import('./OwnerComputeContinuityR1'));
const OmegaSwarmR121=lazy(()=>import('../../src/OmegaSwarmR121'));
const OmegaOrganismR123=lazy(()=>import('../../src/OmegaOrganismR123'));
const OmegaAutonomicR125=lazy(()=>import('../../src/OmegaAutonomicR125'));

export type Omega7DevelopmentRoute='Hybrid Link'|'Quality Compiler'|'Build Out'|'Development'|'Kernel Intelligence'|'SAI Lab';
type Props={route:Omega7DevelopmentRoute;onNavigate:(route:string)=>void;depth:Omega7Depth};

const clamp=(n:number)=>Math.max(0,Math.min(20735,Number.isFinite(n)?Math.floor(n):11498));
const readAddress=()=>{try{return clamp(Number(localStorage.getItem('omega.v6.address')||11498))}catch{return 11498}};
const writeAddress=(n:number)=>{const next=clamp(n);try{localStorage.setItem('omega.v6.address',String(next));window.dispatchEvent(new CustomEvent('omega7-address-changed',{detail:{address:next}}))}catch{}return next};

const workspaceServicesR1036={status:()=>api.get<any>('/api/status'),restoration:()=>api.get<any>('/api/restoration')};
export default function DevelopmentComputeWorkspaceR444({route,onNavigate,depth}:Props){
 const[ready,setReady]=useState(false),[error,setError]=useState(''),[address,setAddress]=useState(readAddress),[instrumentOpen,setInstrumentOpen]=useState(depth!=='STANDARD'||route==='SAI Lab');
 const {status,restore,errors,retry}=useWorkspaceServiceStatusR1035(workspaceServicesR1036);
 const[swarmOpen,setSwarmOpen]=useState(false);
 const[organismOpen,setOrganismOpen]=useState(false),[autonomicOpen,setAutonomicOpen]=useState(false);
 const[selfbuild,setSelfbuild]=useState<any>(null),[selfbuildError,setSelfbuildError]=useState('');
 useEffect(()=>{let live=true;fetch('/omega-r170-selfbuild-state.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(data=>{if(live)setSelfbuild(data)}).catch(e=>{if(live)setSelfbuildError(String(e))});return()=>{live=false}},[]);
 useEffect(()=>setInstrumentOpen(depth!=='STANDARD'||route==='SAI Lab'),[depth,route]);
 useEffect(()=>{let live=true;initCorpusPack().then(()=>{if(live){setReady(true);setError('')}}).catch(e=>{if(live)setError(e instanceof Error?e.message:String(e))});return()=>{live=false}},[]);

 useEffect(()=>{const sync=()=>setAddress(current=>{const next=readAddress();return current===next?current:next});const id=window.setInterval(sync,850);window.addEventListener('storage',sync);window.addEventListener('omega7-address-changed',sync as EventListener);return()=>{window.clearInterval(id);window.removeEventListener('storage',sync);window.removeEventListener('omega7-address-changed',sync as EventListener)}},[]);
 const commit=(next:number)=>setAddress(writeAddress(next));
 const record=useMemo(()=>ready?corpusState(address):null,[ready,address]);
 const coords=useMemo(()=>decodeAddress(address),[address]);
 const modeSummary=useMemo(()=>record?sourceBackedModeSummary(record):null,[record]);

 if(error)return <section className='o7-native-failure' role='alert'><b>Development runtime is unavailable.</b><p>{error}</p><button onClick={()=>location.reload()}>Retry runtime</button></section>;
 if(!ready||!record||!modeSummary)return <section className='o7-native-loading' role='status' aria-live='polite'>Preparing development and compute state…</section>;

 const deviceState=String(status?.hybridLink?.state||'DEVICE_PROOF_REQUIRED');
 const selfbuildExhausted=!!selfbuild&&Number(selfbuild.generation)>=Number(selfbuild.maxAutonomousGenerations);
 const plain=route==='Hybrid Link'
  ?'Connect an authorized PC and distinguish browser pairing, authentication, heartbeat proof, and real device execution.'
  :route==='Quality Compiler'
   ?'Verify source, runtime, proof, and interaction contracts without turning catalog presence or a green-looking screen into execution proof.'
   :route==='Build Out'||route==='Development'
    ?'Restore, repair, build, test, and package through governed tools while keeping source promotion, deployment, and Canon admission separate.'
    :'Use source-grounded intelligence to inspect, reason, and propose bounded improvements without hidden browser mutation of source or production.';

 return <section className='o7-native-workspace o7-development-workspace' data-omega7-native='development.compute' data-route={route} data-address={address}>
  {route==='SAI Lab'&&<button type='button' onClick={()=>{
   setInstrumentOpen(true);
   requestAnimationFrame(()=>{const panel=document.getElementById('gateway-continuity');panel?.focus();panel?.scrollIntoView({block:'center'})});
  }}>Learn from Atlas results</button>}
  <section data-r559-selfbuild-truth='true' aria-label='Autonomous development status' style={{border:'1px solid #60758c',borderRadius:10,padding:12,marginBottom:14}}>
   <b>Autonomous development · verified scope</b>
   <p>{selfbuildError?'Self-build state unavailable: '+selfbuildError:selfbuild?'R170 admitted generation '+selfbuild.generation+' / '+selfbuild.maxAutonomousGenerations+(selfbuildExhausted?' · bounded generation limit reached':' · capacity remaining'):'Loading published self-build state…'}</p>
   <p>Published capsules: {Array.isArray(selfbuild?.admittedSourceCapsules)?selfbuild.admittedSourceCapsules.join(', '):'not verified'}. These are source generation records, not evidence of a running autonomous developer or a deployed capability.</p>
   <a href='https://github.com/medicinalElJefe/OMEGAv6/actions/workflows/r170-governed-selfbuild.yml' target='_blank' rel='noreferrer'>Inspect governed self-build workflow and actual run results</a>
  </section>
  <WorkspaceServiceNoticeR1035 errors={errors} retry={retry}/>
  <header className='o7-native-head'>
   <div><span>Develop · Governed Compute</span><h1>{route}</h1><p>{plain}</p></div>
   <aside><b>{route==='Hybrid Link'?deviceState:`State ${record.stateId.toLocaleString()}`}</b><small>{modeSummary.appliedCount} source-backed modes applied · {modeSummary.gatedCount} gated</small></aside>
  </header>

  {!instrumentOpen&&<section className='o7-science-intro'>
   <span>Current execution boundary</span><h2>{route}</h2><p>{plain}</p>
   <div className='o7-science-plain-grid'>
    <div><span>Canonical state</span><b>{record.stateId.toLocaleString()}</b><small>D{coords.d} · P{coords.p} · R{coords.r} · L{coords.l}</small></div>
    <div><span>{route==='Hybrid Link'?'PC proof':'Source-backed modes'}</span><b>{route==='Hybrid Link'?deviceState:modeSummary.appliedCount}</b><small>{route==='Hybrid Link'?'pairing alone is not PC execution':`${modeSummary.gatedCount} gated · catalog presence is not execution`}</small></div>
    <div><span>Authority</span><b>Governed</b><small>browser tools cannot silently promote source, deploy production, or admit CanonState</small></div>
   </div>
   <button className='o7-open-instrument' onClick={()=>setInstrumentOpen(true)}>Open full {route} workspace</button>
  </section>}

  {(route==='Hybrid Link'||route==='Development'||route==='Build Out')&&<Suspense fallback={<section role='status'>Loading authenticated local execution controls…</section>}><OmegaLocalHubPanelR884 initialOperation={route==='Hybrid Link'?'HASH_TREE':'SPHERE_TENSOR_STEP'}/></Suspense>}

  {(route==='Hybrid Link'||route==='Development'||route==='Build Out'||route==='SAI Lab'||route==='Kernel Intelligence')&&<Suspense fallback={<p role='status'>Loading portable owner compute…</p>}><OwnerComputeContinuityR1/></Suspense>}

  {route==='SAI Lab'&&<section className='o7-science-intro' data-r1017-cloud-swarm='EXISTING_R121_EXECUTOR' aria-label='Cloud swarm execution'>
   <span>Cloud execution · R121</span><h2>Mission execution and recovery</h2><p>Open the existing 1,728-cell cloud runtime to run bounded missions, recover previous mission IDs, inspect historical results and download retained archives. Opening the console does not launch a mission.</p>
   <button type='button' aria-expanded={swarmOpen} onClick={()=>setSwarmOpen(value=>!value)}>{swarmOpen?'Close cloud swarm console':'Open cloud swarm console'}</button>
   {swarmOpen&&<Suspense fallback={<p role='status'>Loading cloud swarm console…</p>}><OmegaSwarmR121 record={record} state={status} address={address} onAddress={commit} onNavigate={onNavigate}/></Suspense>}
  </section>}
  {route==='SAI Lab'&&<section className='o7-native-surface' data-r1027-orchestration='R123_R125' aria-label='Hierarchical and autonomic execution'><nav aria-label='Execution engines' style={{display:'flex',gap:8,flexWrap:'wrap'}}><button type='button' aria-expanded={organismOpen} onClick={()=>setOrganismOpen(v=>!v)}>{organismOpen?'Close organism console':'Open organism console'}</button><button type='button' aria-expanded={autonomicOpen} onClick={()=>setAutonomicOpen(v=>!v)}>{autonomicOpen?'Close autonomic console':'Open autonomic console'}</button></nav>
   {organismOpen&&<Suspense fallback={<p role='status'>Loading organism execution…</p>}><OmegaOrganismR123/></Suspense>}
   {autonomicOpen&&<Suspense fallback={<p role='status'>Loading autonomic execution…</p>}><OmegaAutonomicR125/></Suspense>}
  </section>}
  {instrumentOpen&&<div className='o7-native-surface'>
   {route==='Hybrid Link'?<HybridRuntimeSnapshotProviderR238><HybridLinkR32 status={status} record={record} showOperationalWorkspace={false}/></HybridRuntimeSnapshotProviderR238>:
    route==='Quality Compiler'?<UniversalQualityControl record={record} status={status} restore={restore} modeCount={modeSummary.appliedCount} catalogCount={modeSummary.catalogCount}/>:
    route==='Build Out'?<WovenBuildOutPanel address={address} onNavigate={onNavigate}/>:
    route==='Development'?<section className='o7-development-combined'><SelfBuildTruthR539/><WovenBuildOutPanel address={address} onNavigate={onNavigate}/><OmegaIntentWorkbenchR85 record={record} address={address} currentPanel='Development' onAddress={commit} onNavigate={onNavigate}/></section>:
    route==='Kernel Intelligence'?<SAISovereignControl record={record} modeCount={modeSummary.appliedCount} onNavigate={onNavigate}/>:
    <section className='o7-sai-combined'><IntelligenceFabricPanel address={address} onAddress={commit} onNavigate={onNavigate}/></section>}
  </div>}
 </section>;
}
