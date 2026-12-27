import CreationBundleLibraryR1049 from './CreationBundleLibraryR1049';
import {CREATION_HANDOFF_R1045} from '../../src/system/creationWorkflowR1045.mjs';
import {lazy,Suspense,useEffect,useMemo,useState} from 'react';
import OmegaWorkspaceCockpitR18 from '../../src/OmegaWorkspaceCockpitR18';
import OmegaSpecialistSuite from '../../src/OmegaSpecialistSuite';
import {MemoryRecoveryR722} from './MemoryRecoveryR722';
import {SharedArtifactLibraryR864} from './SharedArtifactLibraryR864';
import {MemoryRecallR723} from './MemoryRecallR723';
import MemoryAnalysisR771 from './MemoryAnalysisR771';
import OmegaIntentWorkbenchR85 from '../../src/OmegaIntentWorkbenchR85';
import {api} from '../../src/platformAdapter';
import {useWorkspaceServiceStatusR1035,WorkspaceServiceNoticeR1035} from './useWorkspaceServiceStatusR1035';
import {corpusState,decodeAddress,evaluateCorpusModes,initCorpusPack} from '../../src/corpusRuntime';
import type {Omega7Depth} from '../capabilityRegistry';

const SomaAudioEngine=lazy(()=>import('../../src/SomaAudioEngine'));
const CreationDesignStudioR881=lazy(()=>import('./CreationDesignStudioR881'));


export type Omega7WorkCreateRoute='Workspace'|'Projects'|'Memory'|'Create'|'Render Queue'|'Assets';
type Props={route:Omega7WorkCreateRoute;onNavigate:(route:string)=>void;depth:Omega7Depth;autoOpen?:boolean};

const clamp=(n:number)=>Math.max(0,Math.min(20735,Number.isFinite(n)?Math.floor(n):11498));
const readAddress=()=>{try{return clamp(Number(localStorage.getItem('omega.v6.address')||11498))}catch{return 11498}};
const writeAddress=(n:number)=>{const next=clamp(n);try{localStorage.setItem('omega.v6.address',String(next));window.dispatchEvent(new CustomEvent('omega7-address-changed',{detail:{address:next}}))}catch{}return next};

const workspaceServicesR1036={status:()=>api.get<any>('/api/status'),restoration:()=>api.get<any>('/api/restoration')};
export default function WorkCreateWorkspaceR443({route,onNavigate,depth,autoOpen=false}:Props){
 const[ready,setReady]=useState(false),[error,setError]=useState(''),[address,setAddress]=useState(readAddress),[instrumentOpen,setInstrumentOpen]=useState(depth!=='STANDARD'||autoOpen||route==='Render Queue'||route==='Assets');
 const {status,restore,errors,retry}=useWorkspaceServiceStatusR1035(workspaceServicesR1036);const[uiMode,setUiMode]=useState('AUTO');
 const[soundOpen,setSoundOpen]=useState(false);
 const[studioOpen,setStudioOpen]=useState(false);
 useEffect(()=>{if(route==='Create'){try{if(sessionStorage.getItem(CREATION_HANDOFF_R1045))setStudioOpen(true)}catch{/* Local storage unavailable: manual studio remains reachable. */}}},[route]);
 useEffect(()=>{if(route!=='Create')setSoundOpen(false)},[route]);
 useEffect(()=>{setInstrumentOpen(depth!=='STANDARD'||autoOpen||route==='Render Queue'||route==='Assets')},[depth,route,autoOpen]);
 useEffect(()=>{let live=true;initCorpusPack().then(()=>{if(live){setReady(true);setError('')}}).catch(e=>{if(live)setError(e instanceof Error?e.message:String(e))});return()=>{live=false}},[]);

 useEffect(()=>{const sync=()=>setAddress(current=>{const next=readAddress();return current===next?current:next});const id=window.setInterval(sync,850);window.addEventListener('storage',sync);window.addEventListener('omega7-address-changed',sync as EventListener);return()=>{window.clearInterval(id);window.removeEventListener('storage',sync);window.removeEventListener('omega7-address-changed',sync as EventListener)}},[]);
 const commit=(next:number)=>setAddress(writeAddress(next));
 const record=useMemo(()=>ready?corpusState(address):null,[ready,address]);
 const coords=useMemo(()=>decodeAddress(address),[address]);
 const modeCount=useMemo(()=>record?evaluateCorpusModes(record).count:0,[record]);
 const state=useMemo(()=>({atlas:{address},modePolicy:'CONTEXTUAL',frozen:false,d:coords.d,p:coords.p,r:coords.r,l:coords.l,workflow:'LAW',preset:'SOVEREIGN',timeAuthority:'NOW',viewportMode:'CANON_FIELD',instrumentView:'LIVE',workspace:'LAW',embodimentIndex:4}),[address,coords]);

 if(error)return <section className='o7-native-failure' role='alert'><b>Work continuity runtime is unavailable.</b><p>{error}</p><button onClick={()=>location.reload()}>Retry runtime</button></section>;
 if(!ready||!record)return <section className='o7-native-loading' role='status' aria-live='polite'>Preparing work and continuity state…</section>;

 const plain=route==='Workspace'
  ?'Continue from the current OMEGA state, capture replay points, and reopen prior work without creating a second canonical state.'
  :route==='Projects'
   ?'Organize ongoing work around explicit project continuity while keeping browser, Hybrid, GitHub, Drive, and Canon authority separate.'
   :route==='Memory'
    ?'Carry notes, evidence, workflow history, and scars forward without pretending local continuity is model training or CanonState.'
    :route==='Create'
     ?'Create and export source-bound artwork in this browser. Visual Traversal is a separate research instrument, and the desktop Studio handles local music, photo and video production.'
     :route==='Render Queue'
      ?'Generate and byte-hash declared local artifacts while keeping rendered output distinct from physical or native-execution proof.'
      :'Inspect and hash actual selected file bytes without silently promoting them into the corpus, CanonState, Drive, or GitHub authority.';

 return <section className='o7-native-workspace o7-work-create-workspace' data-omega7-native='work.create' data-route={route} data-address={address}>
  <WorkspaceServiceNoticeR1035 errors={errors} retry={retry}/>
  <header className='o7-native-head'>
   <div><span>{route==='Create'||route==='Render Queue'||route==='Assets'?'Create':'Work'} · Continuity</span><h1>{route}</h1><p>{plain}</p></div>
   <aside><b>State {record.stateId.toLocaleString()}</b><small>{record.metrics.decision} · {modeCount} source mode evaluations</small></aside>
  </header>

  {route==='Create'&&<section className='o7-native-surface' data-r881-create-studio='GOVERNED_CANON_EDITOR' data-gateway-creation-paths='true' aria-label='Browser artwork and desktop media handoff'>
   <h2>Browser Creation &amp; Design Studio · full 20,736-state atlas</h2><p>WebGL2 geometry, local project registry, five export formats and source-bound SHA-256 receipts. Create artwork and export image bytes here; full photo layering, music timelines and local motion production belong to the separate desktop Studio. This is definitional rendering, not empirical measurement or native-device acceptance.</p>
   <button type='button' aria-expanded={studioOpen} onClick={()=>setStudioOpen(v=>!v)}>{studioOpen?'Close Creation Studio':'Open Creation Studio'}</button>
   {' '}<button type='button' onClick={()=>onNavigate('Visual Instrument')}>Explore Visual Traversal</button>
   <details><summary>Continue artwork on my computer</summary><p>Export a PNG from the browser artwork editor, then open Gateway Home → Create → Studio on your computer. Import that PNG as an image layer alongside your own media; the original exported image remains unchanged. Browser and desktop project formats are separate. This page does not read your workstation files or establish an authenticated desktop session.</p><button type='button' onClick={()=>onNavigate('Hybrid Link')}>Inspect Computer &amp; Device Link</button></details>
   {studioOpen&&<Suspense fallback={<p role='status'>Loading indexed creation studio…</p>}><CreationDesignStudioR881 address={address} onAddress={commit}/></Suspense>}
  </section>}

  {!instrumentOpen&&<section className='o7-science-intro'>
   <span>Current context</span><h2>{route}</h2><p>{plain}</p>
   <div className='o7-science-plain-grid'>
    <div><span>Current state</span><b>{record.stateId.toLocaleString()}</b><small>shared OMEGA address lineage</small></div>
    <div><span>Continuity</span><b>{Number(record.metrics.continuity).toFixed(3)}</b><small>model continuity metric, not external persistence proof</small></div>
    <div><span>Authority boundary</span><b>Preserved</b><small>local work does not silently become CanonState or external execution</small></div>
   </div>
   <button className='o7-open-instrument' onClick={()=>setInstrumentOpen(true)}>Open full {route} workspace</button>
  </section>}

  {(route==='Projects'||route==='Assets')&&<SharedArtifactLibraryR864 onNavigate={onNavigate}/>}
  {(route==='Projects'||route==='Assets'||route==='Render Queue')&&<CreationBundleLibraryR1049 onNavigate={onNavigate}/>}

  {route==='Create'&&<section data-r805-create-sound-temple='true' aria-label='Sound Temple' className='o7-native-surface'>
   <h2>Sound Temple · SOMA</h2>
   <p>12-phase local Atlas sonification. Audio is off until explicitly started in the instrument. These tones represent model states, not measured physical frequencies.</p>
   <button type='button' aria-expanded={soundOpen} onClick={()=>setSoundOpen(open=>!open)}>{soundOpen?'Close Sound Temple':'Open Sound Temple'}</button>
   {soundOpen&&<Suspense fallback={<p role='status'>Loading local sound instrument…</p>}><SomaAudioEngine record={record}/></Suspense>}
  </section>}

  {instrumentOpen&&<div className='o7-native-surface'>
   {route==='Workspace'?<OmegaWorkspaceCockpitR18 variant='Workspace' record={record} state={state} address={address} onAddress={commit} onNavigate={onNavigate} status={status} restore={restore} modeCount={modeCount}/>:
    route==='Create'?<OmegaIntentWorkbenchR85 record={record} address={address} currentPanel='Create' onAddress={commit} onNavigate={onNavigate}/>:
    <OmegaSpecialistSuite panel={route} record={record} state={state} address={address} onAddress={commit} onNavigate={onNavigate} status={status} restore={restore} uiMode={uiMode} onUiMode={setUiMode}/>}
   {route==='Memory'&&<MemoryRecallR723 onAddress={commit}/>}
   {route==='Memory'&&<MemoryAnalysisR771 onAddress={commit}/>}
   {route==='Memory'&&<MemoryRecoveryR722/>}
  </div>}
 </section>;
}
