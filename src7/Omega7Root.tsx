import {AdviceContext} from './adviceContext';
import {Fragment,lazy,Suspense,useEffect,useMemo,useRef,useState,startTransition} from 'react';
import {House,BriefcaseBusiness,Orbit,Palette,Code2,ShieldCheck} from 'lucide-react';
import {OMEGA7_CAPABILITIES,OMEGA7_DOMAINS,omega7CapabilitiesForDomain,searchOmega7Capabilities,type Omega7Domain} from './capabilityRegistry';
import {Omega7AppStateProvider,useOmega7AppState} from './appState';
import {Omega7Boundary} from './Omega7Boundary';
import {OMEGA7_NATIVE_ROUTES,isOmega7NativeRoute,Omega7NativeSurface} from './nativeCapabilityRegistry';
import {readNativeWorkspaceRouteR778,nativeWorkspaceHrefR778} from './nativeWorkspaceLinksR778.js';
import {nativeHistoryHrefR779,nativeHistorySelectionR779} from './nativeWorkspaceHistoryR779.js';
import {OMEGA7_PARITY_SUMMARY,parityEvidenceForRoute} from './parityLedgerR451';
import {OMEGA7_ACCEPTED_PARITY_SUMMARY,acceptedParityForRoute} from './parityLedgerR453';
import {OMEGA7_HEIGHTENED_SUMMARY} from './heightenedModeR457';
import {R468_EVENT,developmentalStateBusSnapshotR468,type R468Snapshot} from './developmentalStateBusR468';
import {R486_VISIBLE_CAPABILITIES,R486_VISIBLE_SUMMARY,type VisibleFamilyR486} from './visibleCapabilityConvergenceR486';
import {R512_DOMAIN_MENU,R512_MENU_SUMMARY,menuSectionsR512,quickActionsR512,recoveredForDomainR512,recoveredExecutionCapsuleR512,type RecoveredExecutionCapsuleR512} from './capabilityMenuR512';
import type {R512RecoveredSystemResolution} from '../src/recoveredSoftwareExecutionR512';
import {R519VisualNavigation} from './visualNavigationR519';
import {workAvailabilitySectionsR1102,relatedInstrumentsR1102,capabilityAccessLabelR1102} from './workPresentationR1102';
import {ExperienceContextR1102} from './ExperienceContextR1102';
import './omega7.css';
import {WorkflowSurfaceR538} from './WorkflowSurfaceR538';
import {OmegaUserJourneyR536} from './userJourneyR536';

const ToolAdvice=lazy(()=>import('./ToolAdvice'));
const ObjectiveWorkspace=lazy(()=>import('./ObjectiveWorkspace'));
const CapabilitySurfaceR478=lazy(()=>import('../src/CapabilitySurfaceR478'));
const OmegaHomeR71=lazy(()=>import('../src/OmegaHomeR71'));
const OperationalTruthR495=lazy(()=>import('./OperationalTruthR495'));
const CapabilityRecoveryAuditR705=lazy(()=>import('./CapabilityRecoveryAuditR705').then(m=>({default:m.CapabilityRecoveryAuditR705})));
const CorpusTraversalR623=lazy(()=>import('./CorpusTraversalR623').then(m=>({default:m.CorpusTraversalR623})));
const HistoricalConvergenceWorkbenchR667=lazy(()=>import('./workspaces/HistoricalConvergenceWorkbenchR667').then(m=>({default:m.HistoricalConvergenceWorkbenchR667})));
const R520CapabilityLibrary=lazy(()=>import('./capabilityLibraryR520').then(m=>({default:m.R520CapabilityLibrary})));

type Props={onOpenLegacyRoute:(route:string)=>void;onExitToV6:()=>void};

const DOMAIN_LABEL:Record<Omega7Domain,string>={
 HOME:'Home',WORK:'Work',EXPLORE:'Explore',CREATE:'Create',DEVELOP:'Develop',SYSTEM:'System'
};
const R519_NAV_ICONS={HOME:House,WORK:BriefcaseBusiness,EXPLORE:Orbit,CREATE:Palette,DEVELOP:Code2,SYSTEM:ShieldCheck} as const;
function Omega7Shell({onOpenLegacyRoute,onExitToV6}:Props){
 const{state,dispatch}=useOmega7AppState();
 const inputRef=useRef<HTMLInputElement|null>(null);
 const returnDomainRef=useRef<Omega7Domain|null>(null);
 const [development,setDevelopment]=useState<R468Snapshot|null>(null);
 const activePanel=useRef<HTMLElement>(null);
 const adviceAnchor=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  if(state.selectedRoute&&activePanel.current){
   activePanel.current.scrollIntoView({block:'start'});
  }
 },[state.selectedRoute]);
 const [adviceOpen,setAdviceOpen]=useState(false);
 const [matches,setMatches]=useState<string[]|null>(null);
 const [recoveredOpen,setRecoveredOpen]=useState(false);
 const [libraryOpen,setLibraryOpen]=useState(false);
 const isLocalWorkstation=typeof window!=='undefined'&&window.location.origin==='http://127.0.0.1:4177';
 const [overviewOpen,setOverviewOpen]=useState(()=>{if(!isLocalWorkstation)return true;try{return localStorage.getItem('omega7.home.overview.r798')==='true'}catch{return false}});
 const toggleOverview=()=>setOverviewOpen(current=>{const next=!current;try{localStorage.setItem('omega7.home.overview.r798',String(next))}catch{}return next});
 // R520: keep the interactive Home shell on the urgent route commit.
 // A warm visual overview may perform expensive synchronous corpus work.
 // Mount it after the shell has had two paint opportunities, without changing
 // the saved/default overview choice or replacing any historical instrument.
 const homeActive=state.domain==='HOME'&&state.selectedRoute===null;
 const [homeVisualReady,setHomeVisualReady]=useState(false);
 useEffect(()=>{
  if(!homeActive){setHomeVisualReady(false);return}
  let live=true,first=0,second=0,settle=0,fallback=0;
  const admit=()=>{if(!live)return;live=false;window.clearTimeout(settle);window.clearTimeout(fallback);window.cancelAnimationFrame(first);window.cancelAnimationFrame(second);startTransition(()=>setHomeVisualReady(true))};
  first=window.requestAnimationFrame(()=>{second=window.requestAnimationFrame(()=>{settle=window.setTimeout(admit,160)})});
  fallback=window.setTimeout(admit,1000);
  return()=>{live=false;window.clearTimeout(settle);window.clearTimeout(fallback);window.cancelAnimationFrame(first);window.cancelAnimationFrame(second)};
 },[homeActive]);
 const [uxAtlasOpen,setUxAtlasOpen]=useState(false);
 const [accessFilter,setAccessFilter]=useState<'ALL'|'READY'|'GATED'>('ALL');
 const [recoveredFamily,setRecoveredFamily]=useState<VisibleFamilyR486|'ALL'>('ALL');
 const [previousSoftwareQuery,setPreviousSoftwareQuery]=useState('');
 const [previousSoftwareResults,setPreviousSoftwareResults]=useState<readonly R512RecoveredSystemResolution[]>([]);
 const [commandPreviousSoftware,setCommandPreviousSoftware]=useState<readonly R512RecoveredSystemResolution[]>([]);
 const [activeRecovered,setActiveRecovered]=useState<RecoveredExecutionCapsuleR512|null>(null);
 const recoveredFocusEpoch=useRef(0);
 const clearRecoveredExecution=()=>{
  recoveredFocusEpoch.current++;
  setActiveRecovered(null);
  try{sessionStorage.removeItem('omega.r512.executionCapsule')}catch{}
 };
 useEffect(()=>{let live=true;const epoch=recoveredFocusEpoch.current;try{const raw=sessionStorage.getItem('omega.r512.executionCapsule');if(raw)void import('./recoveredSystemSearchR512').then(m=>{if(!live||epoch!==recoveredFocusEpoch.current)return;const focus=m.restoreRecoveredFocusR969(JSON.parse(raw));setActiveRecovered(focus);if(!focus)sessionStorage.removeItem('omega.r512.executionCapsule')}).catch(()=>{if(live&&epoch===recoveredFocusEpoch.current)clearRecoveredExecution()});}catch{}return()=>{live=false;recoveredFocusEpoch.current++}},[]);
 const domainCaps=useMemo(()=>state.domain==='HOME'?OMEGA7_CAPABILITIES:omega7CapabilitiesForDomain(state.domain),[state.domain]);
 const results=useMemo(()=>state.query?searchOmega7Capabilities(state.query):domainCaps,[state.query,domainCaps]);
 const workSections=useMemo(()=>workAvailabilitySectionsR1102(results,accessFilter),[results,accessFilter]);
 const related=state.selectedRoute?relatedInstrumentsR1102(state.selectedRoute):null;
 useEffect(()=>setAccessFilter('ALL'),[state.domain]);
 const healthRows=Object.entries(state.health);
 const selectedParity=state.selectedRoute?acceptedParityForRoute(state.selectedRoute):null;
 const historicalParity=state.selectedRoute?parityEvidenceForRoute(state.selectedRoute):null;
 const ready=healthRows.filter(([,v])=>v==='READY').length;
 const held=healthRows.filter(([,v])=>v==='HELD'||v==='DEGRADED'||v==='UNKNOWN').length;
 const failed=healthRows.filter(([,v])=>v==='FAILED').length;
 const recovered=useMemo(()=>R486_VISIBLE_CAPABILITIES.filter(x=>recoveredFamily==='ALL'||x.family===recoveredFamily),[recoveredFamily]);
 const menuSections=useMemo(()=>menuSectionsR512(state.domain),[state.domain]);
 const quickActions=useMemo(()=>quickActionsR512(state.domain),[state.domain]);
 const domainRecovered=useMemo(()=>recoveredForDomainR512(state.domain),[state.domain]);
 const domainMenu=R512_DOMAIN_MENU.find(x=>x.id===state.domain)||R512_DOMAIN_MENU[0];
 useEffect(()=>{let live=true;const q=previousSoftwareQuery.trim();if(!q){setPreviousSoftwareResults([]);return()=>{live=false}};void import('./recoveredSystemSearchR512').then(m=>{if(live)setPreviousSoftwareResults(m.searchRecoveredSystemsR512(q).slice(0,12))});return()=>{live=false}},[previousSoftwareQuery]);
 useEffect(()=>{let live=true;const raw=state.query.trim();const match=raw.match(/^(?:previous|old)\s*:\s*(.+)$/i);if(!match){setCommandPreviousSoftware([]);return()=>{live=false}};const q=match[1].trim();if(!q){setCommandPreviousSoftware([]);return()=>{live=false}};void import('./recoveredSystemSearchR512').then(m=>{if(live)setCommandPreviousSoftware(m.searchRecoveredSystemsR512(q).slice(0,8))});return()=>{live=false}},[state.query]);

 useEffect(()=>{
  const key=(event:KeyboardEvent)=>{
   if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();dispatch({type:'COMMAND',open:true});queueMicrotask(()=>inputRef.current?.focus())}
   if(event.key==='Escape'){dispatch({type:'COMMAND',open:false});dispatch({type:'STATUS',open:false});setLibraryOpen(false)}
  };
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 },[dispatch]);
 useEffect(()=>{
  let live=true;
  const refresh=()=>void developmentalStateBusSnapshotR468().then(x=>{if(live)setDevelopment(x)});
  refresh();
  window.addEventListener(R468_EVENT,refresh as EventListener);
  return()=>{live=false;window.removeEventListener(R468_EVENT,refresh as EventListener)};
 },[]);

 // R779: keep the visible instrument and browser URL in lockstep. History holds
 // only a public registered route name; Canon addresses/private source state stay local.
 useEffect(()=>{
  const restore=(event?:PopStateEvent)=>{
   if(event)clearRecoveredExecution();
   const selection=nativeHistorySelectionR779(window.location.search,OMEGA7_NATIVE_ROUTES);
   if(!selection.managed)return;
   const requested=readNativeWorkspaceRouteR778(window.location.search,OMEGA7_NATIVE_ROUTES);
   if(!requested){dispatch({type:'SELECT_ROUTE',route:null});return}
   const cap=OMEGA7_CAPABILITIES.find(x=>x.legacyRoute===requested);
   if(!cap||!isOmega7NativeRoute(cap.legacyRoute)){dispatch({type:'SELECT_ROUTE',route:null});return}
   dispatch({type:'DOMAIN',domain:cap.domain});
   dispatch({type:'SELECT_ROUTE',route:cap.legacyRoute});
  };
  restore();
  window.addEventListener('popstate',restore);
  return()=>window.removeEventListener('popstate',restore);
 },[dispatch]);

 const switchDomain=(domain:Omega7Domain)=>{
  clearRecoveredExecution();
  returnDomainRef.current=null;
  const href=nativeHistoryHrefR779(null,OMEGA7_NATIVE_ROUTES);
  if(new URLSearchParams(window.location.search).has('omega7route'))window.history.pushState({omega7Route:null},'',href);
  dispatch({type:'DOMAIN',domain});
  dispatch({type:'SELECT_ROUTE',route:null});
 };
 const backToDomain=()=>{
  clearRecoveredExecution();
  const destination=returnDomainRef.current||state.domain;
  returnDomainRef.current=null;
  const href=nativeHistoryHrefR779(null,OMEGA7_NATIVE_ROUTES);
  if(window.location.search!==href)window.history.pushState({omega7Route:null},'',href);
  dispatch({type:'DOMAIN',domain:destination});
  dispatch({type:'SELECT_ROUTE',route:null});
 };
 const open=(route:string,preserveRecoveredFocus=false)=>{
  const cap=OMEGA7_CAPABILITIES.find(x=>x.legacyRoute===route);
  if(!cap)return;
  if(!preserveRecoveredFocus)clearRecoveredExecution();
  if(!state.selectedRoute&&returnDomainRef.current===null)returnDomainRef.current=state.domain;
  setLibraryOpen(false);
  if(isOmega7NativeRoute(cap.legacyRoute)){
   const href=nativeHistoryHrefR779(cap.legacyRoute,OMEGA7_NATIVE_ROUTES);
   if(window.location.search!==href)window.history.pushState({omega7Route:cap.legacyRoute},'',href);
  }
  // A global search or recovered launcher may target a different domain.
  // Keep the owning menu, back navigation, and selected workspace coherent.
  dispatch({type:'DOMAIN',domain:cap.domain});
  dispatch({type:'SELECT_ROUTE',route:cap.legacyRoute});
  dispatch({type:'COMMAND',open:false});
  if(!isOmega7NativeRoute(cap.legacyRoute))onOpenLegacyRoute(cap.legacyRoute);
 };

 const launchCapsule=(capsule:RecoveredExecutionCapsuleR512)=>{
  recoveredFocusEpoch.current++;
  setActiveRecovered(capsule);
  try{sessionStorage.setItem('omega.r512.executionCapsule',JSON.stringify(capsule))}catch{}
  window.dispatchEvent(new CustomEvent('omega-r512-execute-capability',{detail:capsule}));
  open(capsule.route,true);
 };
 const launchRecovered=(entry:(typeof R486_VISIBLE_CAPABILITIES)[number])=>launchCapsule(recoveredExecutionCapsuleR512(entry));
 const launchRecoveredSystem=(entry:R512RecoveredSystemResolution)=>{
  clearRecoveredExecution();
  const requestedEpoch=recoveredFocusEpoch.current;
  void import('./recoveredSystemSearchR512').then(m=>{
   if(requestedEpoch!==recoveredFocusEpoch.current)return;
   launchCapsule(m.recoveredSystemExecutionCapsuleR512(entry));
  }).catch(()=>{if(requestedEpoch===recoveredFocusEpoch.current)clearRecoveredExecution()});
 };

 return <div className='o7-app' data-omega7='true' data-r1019-shell='WORKSTATION' data-r1102-workspace='purpose-navigation' data-depth={state.depth.toLowerCase()}>
  <header className='o7-topbar'>
   <button className='o7-brand' aria-label='A Gateway to Horizons — Home' title='A Gateway to Horizons — Home' onClick={()=>switchDomain('HOME')}><img src='/gateway-horizons-mark.svg' width={28} height={28} alt=''/><b>A Gateway to Horizons</b><span aria-hidden='true'>7</span></button>
   <button className='o7-search-trigger' onClick={()=>{dispatch({type:'COMMAND',open:true});queueMicrotask(()=>inputRef.current?.focus())}}>Search or ask Gateway <kbd>Ctrl K</kbd></button>
   <div className='o7-top-actions'>
    <button type='button' className='o7-r520-toggle' data-r520-full-library='open' aria-label='All A Gateway to Horizons functions' onClick={()=>setLibraryOpen(true)}><span aria-hidden='true'>◈</span><strong>All Functions</strong></button>
    <select aria-label='Interface depth' value={state.depth} onChange={e=>dispatch({type:'DEPTH',depth:e.target.value as any})}>
     <option value='STANDARD'>Standard</option><option value='ADVANCED'>Advanced</option><option value='CANON'>Canon</option>
    </select>
    <button className='o7-health-button' data-state={failed?'failed':held?'degraded':'ready'} onClick={()=>dispatch({type:'STATUS',open:!state.statusOpen})}>
     {failed?'Needs attention':held?'Partially available':'System ready'}
    </button>
    <button className='o7-v6' onClick={onExitToV6}>Classic workspace</button>
   </div>
  </header>

  <aside className='o7-nav o7-nav-r512 o7-nav-r519' aria-label='A Gateway to Horizons 7 capability-first navigation' data-navigation-revision='R512' data-design-revision='R519' data-canonical-domain-count={OMEGA7_DOMAINS.length}>
   <div className='o7-r519-nav-identity' aria-hidden='true'><span><img src='/gateway-horizons-mark.svg' width={26} height={26} alt=''/></span><div><strong>A GATEWAY TO HORIZONS</strong><small>EXPLORE · CREATE · PROVE</small></div></div>
   {R512_DOMAIN_MENU.map(menu=>{const Icon=R519_NAV_ICONS[menu.id],{ready,gated}=menuSectionsR512(menu.id),total=ready.length+gated.length,summary=`${total} tools · ${ready.length} ready · ${gated.length} held or limited`;return <button key={menu.id} type='button' className={state.domain===menu.id?'active':''} onClick={()=>switchDomain(menu.id)} title={menu.purpose+' · '+summary} aria-label={DOMAIN_LABEL[menu.id]} aria-description={summary}><span className='o7-r519-nav-icon'><Icon size={20} strokeWidth={1.55} aria-hidden='true'/></span><span className='o7-r519-nav-text'><strong>{menu.shortLabel}</strong><small>{menu.id==='HOME'?'Field overview':menu.id==='EXPLORE'?'Atlas · traversal · Earth':menu.id==='CREATE'?'Create · render · compose':menu.id==='SYSTEM'?'Proof · Canon · recovery':menu.id==='DEVELOP'?'Intelligence · build · repair':'Projects · memory · spaces'}</small></span><span className='o7-r519-nav-count'>{total}</span></button>})}
   <div className='o7-r519-nav-foot'><span>CANONICAL ACCESS</span><strong>{OMEGA7_CAPABILITIES.length} inherited routes</strong><small>Tools remain beneath their live source authority.</small></div>
  </aside>

  <main className='o7-main' data-native-route={state.selectedRoute&&isOmega7NativeRoute(state.selectedRoute)?state.selectedRoute:''}>
  <nav aria-label="Gateway workspaces" style={{display:'flex',flexWrap:'wrap',gap:6,alignItems:'center',padding:'6px 0'}}>
   {(['Command Center','Create','SAI Lab','Hybrid Link','Atlas','Visual Instrument','Evidence & Proof','Development']).map(route=>{
    const item=OMEGA7_CAPABILITIES.find(c=>c.legacyRoute===route);
    if(!item)return null;
    return <button key={route} type="button" aria-pressed={state.selectedRoute===route} onClick={()=>open(route)}
     style={{padding:'9px 12px',minHeight:42,border:'1px solid #44626d',borderRadius:9,background:state.selectedRoute===route?'#97ebdd':'#11212d',color:state.selectedRoute===route?'#081516':'#f5fcff'}}>{route==='Command Center'?'Ask Gateway':route==='Create'||route==='Visual Instrument'?item.label:route}</button>
   })}
   <button type="button" onClick={()=>setLibraryOpen(true)} style={{minHeight:42,padding:'8px 12px',borderRadius:9}}>Browse all tools</button>
   <button ref={adviceAnchor} type="button" aria-expanded={adviceOpen} style={{minHeight:42,borderRadius:9,padding:'8px 12px'}} onClick={()=>{setMatches(null);setAdviceOpen(v=>!v)}}>Suggest tools</button>
  </nav>
  {adviceOpen&&<Omega7Boundary label="Suggested tools"><Suspense fallback={<p role="status">Loading tools…</p>}><ToolAdvice route={state.selectedRoute??null} matches={matches} reset={()=>setMatches(null)} open={open} close={()=>{setAdviceOpen(false);setMatches(null);adviceAnchor.current?.focus()}}/></Suspense></Omega7Boundary>}
  <section aria-label='All menu destinations' className='o7-route-directory-host' style={{margin:'8px 0',border:'1px solid rgba(180,205,240,.22)',borderRadius:10}}> 
   <div className='o7-route-directory o7-route-directory-r913' aria-label='All tools in selected menu' style={{overflowY:'auto',maxHeight:'min(46vh,480px)',padding:'8px 10px',borderTop:'1px solid rgba(180,205,240,.22)'}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,padding:'4px 8px'}}><strong style={{fontSize:12}}>All {DOMAIN_LABEL[state.domain]} tools</strong><small>Open any panel. Held means execution needs evidence or a connection.</small><small>{domainCaps.length}</small></div>
    {domainCaps.map(cap=><button key={cap.id} type='button' data-r912-menu-route={cap.legacyRoute} aria-current={state.selectedRoute===cap.legacyRoute?'page':undefined} onClick={()=>open(cap.legacyRoute)} style={{display:'flex',width:'100%',textAlign:'left',alignItems:'center',justifyContent:'space-between',gap:8,padding:'7px 9px',borderRadius:7,border:'none',background:state.selectedRoute===cap.legacyRoute?'rgba(80,180,190,.24)':'transparent',color:'inherit',cursor:'pointer'}}><span style={{fontSize:12,overflowWrap:'anywhere'}}>{cap.label}</span><small title={cap.availability==='READY'?'Source/runtime classified ready':'Capability requires additional proof'} style={{opacity:.72,fontSize:10}}>{cap.availability==='READY'?'Open':cap.availability==='HELD'?'Held':'Limited'}</small></button>)}
   </div>
  </section>
   <div className='o7-r1020-context' data-r1020-workbench='UNIFIED_CONTEXT' aria-label='Workspace controls'><WorkflowSurfaceR538 onNavigate={open}/><OmegaUserJourneyR536 route={state.selectedRoute} onOpen={open}/></div>
   <ExperienceContextR1102 route={state.selectedRoute} onOpen={open}/>
   {state.selectedRoute&&isOmega7NativeRoute(state.selectedRoute)?
    <section className='o7-native-host' data-native-host-route={state.selectedRoute} ref={activePanel}>
     <div className='o7-native-toolbar'><button onClick={backToDomain}>← {DOMAIN_LABEL[state.domain]}</button><span>{OMEGA7_CAPABILITIES.find(cap=>cap.legacyRoute===state.selectedRoute)?.label||state.selectedRoute}</span><a data-r778-native-link href={nativeWorkspaceHrefR778(state.selectedRoute,OMEGA7_NATIVE_ROUTES)} aria-label={'Direct link to '+state.selectedRoute+' workspace'} title='Bookmark or copy this link to reopen this exact instrument'>Direct instrument link</a>{related&&related.capabilities.length>0&&<label className='o7-related-instruments'><span>{related.label}</span><select aria-label='Switch to related instrument' value='' onChange={e=>{if(e.target.value)open(e.target.value)}}><option value=''>Related instruments…</option>{related.capabilities.map(c=><option key={c.id} value={c.legacyRoute}>{c.label} · {capabilityAccessLabelR1102(c)}</option>)}</select></label>}</div>
     <button type="button" style={{minHeight:40,padding:'8px 12px',marginBottom:8}} onClick={()=>{
      if(!adviceOpen){setAdviceOpen(true);return}
      const target=document.getElementById('gateway-tool-advice');
      target?.focus();target?.scrollIntoView({block:'start'});
     }}>Rate this panel or find another</button>
     {activeRecovered&&activeRecovered.route===state.selectedRoute&&<aside className='o7-executor-capsule' data-r512-executor={activeRecovered.recoveredId} data-state={activeRecovered.state.toLowerCase()}>
      <div><span>Resolved historical software</span><b>{activeRecovered.recoveredName}</b><small>{activeRecovered.operation} → {activeRecovered.route}</small></div>
      <dl><div><dt>Executor</dt><dd>{activeRecovered.capabilityId}</dd></div><div><dt>Domain</dt><dd>{activeRecovered.executionDomain}</dd></div><div><dt>State</dt><dd>{activeRecovered.state.replaceAll('_',' ')}</dd></div><div><dt>Action</dt><dd>{(activeRecovered.launchKind||'EXECUTE').replaceAll('_',' ')}</dd></div><div><dt>Source</dt><dd>{(activeRecovered.sourceKind||'CAPABILITY_LINEAGE').replaceAll('_',' ')}</dd></div><div><dt>Proof</dt><dd>{activeRecovered.receiptAuthority} / {activeRecovered.admissionAuthority}</dd></div></dl>
      <button onClick={clearRecoveredExecution}>Clear focus</button>
     </aside>}
     <AdviceContext.Provider value={routes=>{setMatches(routes);setAdviceOpen(true)}}><Omega7NativeSurface route={state.selectedRoute} onNavigate={open} onLaunchRecoveredSystem={launchRecoveredSystem} depth={state.depth} softwareLaunch={activeRecovered}/></AdviceContext.Provider>
    </section>:
    <>
     {state.domain!=='HOME'&&<section className='o7-intro o7-intro-r512 o7-intro-r519'>
      <p>GATEWAY · {domainMenu.label}</p>
      <h1>{domainMenu.label}</h1>
      <span>{domainMenu.purpose}</span>
      <R519VisualNavigation domain={state.domain} onNavigate={open}/>
      <div className='o7-quick-menu' aria-label={domainMenu.label+' quick actions'}>
       {quickActions.map(cap=><button key={cap.id} type='button' onClick={()=>open(cap.legacyRoute)} data-r512-quick-route={cap.legacyRoute} data-health={cap.availability.toLowerCase()}><b>{cap.label}</b><small>{cap.primaryAction} · {cap.availability==='READY'?'Ready':cap.availability==='HELD'?'Needs evidence / connection':cap.availability}</small></button>)}
       {quickActions.length===0&&<em>No qualified tools in this area.</em>}
      </div>
     </section>}

     {(state.domain==='HOME'||state.domain==='CREATE')&&<section className='o7-intro o7-music-archive-entry' aria-label='Music and creative archive'><p>CREATIVE LIBRARY</p><h2>Horizon Sound Archive</h2><span>Explore Jeffrey Dewey’s recordings, releases and private workstation inventory.</span><p><a className='o7-music-archive' href='./horizon-sound-archive.html' target='_blank' rel='noopener noreferrer' aria-label='Open Horizon Sound Archive'>Open Music Archive ↗</a></p></section>}
     {state.domain==='HOME'&&<Suspense fallback={<p role='status'>Opening your projects…</p>}><ObjectiveWorkspace onNavigate={open}/></Suspense>}
     {state.domain==='HOME'&&<nav className='o7-r1018-launch-actions o7-r1019-launch-strip' data-r1017-execution-entry='SAI_LAB' aria-label='Quick launch workspace'><button type='button' onClick={()=>setLibraryOpen(true)}><b>All tools</b><span>{OMEGA7_CAPABILITIES.length}</span></button><button type='button' onClick={()=>open('SAI Lab')}><b>Open SAI Lab</b><span>Cloud execution</span></button><button type='button' onClick={()=>open('Atlas')}><b>State Atlas</b><span>Explore</span></button><button type='button' onClick={()=>open('Hybrid Link')}><b>Hybrid Link</b><span>Device</span></button><button type='button' onClick={()=>open('Evidence & Proof')}><b>Evidence</b><span>Proof</span></button></nav>}
     {state.domain==='HOME'&&<Suspense fallback={<p role='status'>Loading live operational evidence…</p>}><OperationalTruthR495 depth={state.depth} onNavigate={open}/></Suspense>}
     {state.domain==='HOME'&&<section className='o7-r798-reference-control' aria-label='Full system overview'><div><strong>Explore the complete system</strong><small>Original visual instruments, capability geometry and recovered research remain available.</small></div><button type='button' data-r798-overview-toggle aria-expanded={overviewOpen} onClick={toggleOverview}>{overviewOpen?'Focus on work':'Show full system overview'}</button></section>}
     {state.domain==='HOME'&&overviewOpen&&<section aria-busy={!homeVisualReady} className='o7-home-visual o7-home-established' data-r510-visual-restoration='CURRENT_R71_CANONICAL_HOME'>
      {homeVisualReady?<Suspense fallback={<div className='o7-home-stage-loading'>Loading current Gateway visual system…</div>}>
       <OmegaHomeR71
        embedded
        onEnter={open}
        onOpenAllTools={()=>{dispatch({type:'COMMAND',open:true});queueMicrotask(()=>inputRef.current?.focus())}}
        onOpenSystemMap={()=>open('System Atlas')}
       />
      </Suspense>:<div className='o7-home-stage-loading' role='status'>Opening full visual overview…</div>}
     </section>}
     {state.domain==='HOME'&&overviewOpen&&homeVisualReady&&<R519VisualNavigation domain='HOME' onNavigate={open}/>}


     {state.domain==='HOME'&&overviewOpen&&homeVisualReady&&<section className='o7-recovered' data-r486-visible-convergence='true'>
      <header><div><span>Recovered capability fabric</span><h2>Your recovered work is connected to the product</h2><p>{R486_VISIBLE_SUMMARY.total} recovered capability lineages now resolve through their current platform executors. Open the function you need; lineage, gate and authority stay attached underneath.</p></div><button onClick={()=>setRecoveredOpen(x=>!x)}>{recoveredOpen?'Hide recovered capabilities':'Browse recovered capabilities'}</button></header>
      <div className='o7-recovered-summary'><article><b>{R486_VISIBLE_SUMMARY.executesNow}</b><span>execute now</span></article><article><b>{R486_VISIBLE_SUMMARY.adapters}</b><span>active adapters</span></article><article><b>{R486_VISIBLE_SUMMARY.truthGated}</b><span>truth/device gated</span></article><article><b>{R486_VISIBLE_SUMMARY.routable}/{R486_VISIBLE_SUMMARY.total}</b><span>bound to current routes</span></article></div>
      {recoveredOpen&&<>
       <section className='o7-previous-software-search' aria-label='Previous software search'>
        <header><div><span>Previous software</span><b>Find an old system by the name you remember</b><small>{R512_MENU_SUMMARY.reviewedSystems} reviewed systems · working successors launch current executors · donors stay archive-only</small></div></header>
        <input value={previousSoftwareQuery} onChange={e=>setPreviousSoftwareQuery(e.target.value)} placeholder='Search old software names, packages, families or roles…' aria-label='Search previous software'/>
        {previousSoftwareQuery.trim()&&<div>{previousSoftwareResults.map(row=><button key={row.systemId} onClick={()=>launchRecoveredSystem(row)} data-r512-system-launch={row.systemId} data-state={row.state.toLowerCase()}><span><b>{row.artifact}</b><small>{row.family} · {row.capability}</small></span><em>{row.state==='WORKING_SUCCESSOR'?'Run current successor':row.state==='GATED_SUCCESSOR'?'Open evidence gate':row.state==='ARCHIVE_ONLY'?'Inspect lineage':'Open restoration status'}</em></button>)}</div>}
       </section>
       <nav aria-label='Recovered capability groups'>{(['ALL','UNDERSTAND','EXPLORE','CREATE','BUILD','WORK','RECOVER'] as const).map(x=><button key={x} className={recoveredFamily===x?'active':''} onClick={()=>setRecoveredFamily(x)}>{x==='ALL'?'All':x[0]+x.slice(1).toLowerCase()}</button>)}</nav>
       <div className='o7-recovered-grid'>{recovered.map(x=><article key={x.id} data-state={x.state.toLowerCase()}><header><span>{x.family} · {x.state==='EXECUTES_NOW'?'LIVE':x.state==='EXECUTES_AS_ADAPTER'?'ADAPTER':'GATED'}</span><b>{x.name}</b></header><p>{x.contribution}</p><footer><small>{x.operation}</small><button onClick={()=>launchRecovered(x)} data-r512-recovered-launch={x.id} data-r512-recovered-route={x.route}>{x.state==='TRUTH_GATED'?'Open evidence gate':x.state==='EXECUTES_AS_ADAPTER'?'Run current adapter':'Run recovered software'}</button></footer>{state.depth!=='STANDARD'&&<details><summary>Lineage & proof</summary><p>{x.aliases.join(' · ')}</p><dl><div><dt>Reality</dt><dd>{x.capabilityReality}</dd></div><div><dt>Receipt</dt><dd>{x.receiptAuthority}</dd></div><div><dt>Admission</dt><dd>{x.admissionAuthority}</dd></div><div><dt>Boundary</dt><dd>{x.truth}</dd></div></dl></details>}</article>)}</div>
      </>}
     </section>}

     {state.domain==='SYSTEM'&&<Suspense fallback={<p role='status'>Loading recovered state workbench…</p>}><HistoricalConvergenceWorkbenchR667/></Suspense>}
     {state.domain==='SYSTEM'&&<Suspense fallback={<p role='status'>Loading historical address traversal…</p>}><CorpusTraversalR623/></Suspense>}
     {state.domain==='SYSTEM'&&<Suspense fallback={<p role='status'>Loading capability recovery audit…</p>}><CapabilityRecoveryAuditR705 onNavigate={open}/></Suspense>}
     {state.domain==='SYSTEM'&&<section className='o7-r554-ux-entry' data-r554-ux-entry='true' style={{margin:'16px 0',padding:'16px',border:'1px solid rgba(180,205,240,.25)',borderRadius:12}}>
      <header style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}><div><b>20,736D Capability Experience</b><p>Inspect lineage, navigate conserved operations, run bounded source models and review device-local results.</p></div><button type='button' aria-expanded={uxAtlasOpen} onClick={()=>setUxAtlasOpen(x=>!x)}>{uxAtlasOpen?'Close capability workbench':'Open capability workbench'}</button></header>
      {uxAtlasOpen&&<Suspense fallback={<p role='status'>Loading capability workbench…</p>}><CapabilitySurfaceR478 currentRoute='System Atlas' onNavigate={open}/></Suspense>}
     </section>}
     {state.domain!=='HOME'&&domainRecovered.length>0&&<section className='o7-domain-recovered' data-r512-domain-recovered={state.domain}>
      <header><div><span>Recovered software</span><b>Previous software, resolved to current executors</b><small>These are historical identities with a specific current operation—not menu aliases.</small></div><strong>{domainRecovered.filter(x=>x.state!=='TRUTH_GATED').length} runnable · {domainRecovered.filter(x=>x.state==='TRUTH_GATED').length} gated</strong></header>
      <div>{domainRecovered.map(x=><button key={x.id} onClick={()=>launchRecovered(x)} data-state={x.state.toLowerCase()} data-r512-recovered-launch={x.id} data-r512-recovered-route={x.route}><span><b>{x.name}</b><small>{x.operation}</small></span><em>{x.state==='TRUTH_GATED'?'Evidence gate':x.state==='EXECUTES_AS_ADAPTER'?'Adapter':'Run now'}</em></button>)}</div>
     </section>}

     {(state.domain!=='HOME'||(overviewOpen&&homeVisualReady))&&<section className='o7-capability-section'>
      <header><div><b>{state.domain==='HOME'?'Capabilities':'Available tools'}</b><span>{workSections.reduce((n,s)=>n+s.count,0)} shown · {OMEGA7_CAPABILITIES.length} inherited from OMEGAv6</span></div>{state.domain!=='HOME'&&<button onClick={()=>dispatch({type:'COMMAND',open:true})}>Find anything</button>}</header>
      <div role='group' className='o7-purpose-filter' aria-label='Capability availability filter'>{([{id:'ALL',label:'All instruments'},{id:'READY',label:'Ready now'},{id:'GATED',label:'Needs evidence / connection'}] as const).map(x=><button type='button' key={x.id} aria-pressed={accessFilter===x.id} onClick={()=>setAccessFilter(x.id)}>{x.label} · {results.filter(c=>x.id==='ALL'||(x.id==='READY'?c.availability==='READY':c.availability!=='READY')).length}</button>)}</div>
      {!workSections.length&&<p role='status'>No instruments match this filter. Choose All instruments to restore the list.</p>}
      <div className='o7-capability-grid o7-capability-grid-r512'>
       {workSections.map(section=><Fragment key={section.id}><h3 className='o7-capability-group-title' data-work-availability={section.id}>{section.label} <span>{section.count}</span></h3>{section.groups.map(group=><Fragment key={group.id}><h4 className='o7-purpose-subheading' data-work-group={group.id}><span>{group.label}<small>{group.description}</small></span><span>{group.capabilities.length}</span></h4>{group.capabilities.map(cap=><article key={cap.id} data-health={cap.availability.toLowerCase()} data-native={isOmega7NativeRoute(cap.legacyRoute)?'true':'false'} data-capability-route={cap.legacyRoute}>
        <div><small>{cap.domain}{isOmega7NativeRoute(cap.legacyRoute)?' · NATIVE · VERSION 7':''}</small><b>{cap.label}</b><p>{cap.description}</p></div>
        <footer><span>{cap.availability==='READY'?'Ready':cap.availability==='HELD'?'Requires evidence or connection':cap.availability}</span><button onClick={()=>open(cap.legacyRoute)}>{cap.primaryAction}</button></footer>
        {state.depth!=='STANDARD'&&<details><summary>Technical details</summary><dl><div><dt>Route</dt><dd>{cap.legacyRoute}</dd></div><div><dt>Family</dt><dd>{cap.family}</dd></div><div><dt>Authority</dt><dd>{cap.authority}</dd></div><div><dt>Boundary</dt><dd>{cap.sourceBoundary}</dd></div><div><dt>Reality</dt><dd>{cap.reality}</dd></div></dl></details>}
       </article>)}</Fragment>)}</Fragment>)}
      </div>
     </section>}
    </>}
  </main>

  {libraryOpen&&<Suspense fallback={<div className='o7-r520-backdrop'><section className='o7-native-loading' role='status'>Loading complete Gateway function library…</section></div>}><R520CapabilityLibrary onClose={()=>setLibraryOpen(false)} onRoute={open} onRecovered={launchRecovered} onHistorical={launchRecoveredSystem}/></Suspense>}
  {state.statusOpen&&<section className='o7-status' role='dialog' aria-label='System status'>
   <header><div><b>System status</b><span>{ready} ready · {held} limited · {failed} failed</span></div><button onClick={()=>dispatch({type:'STATUS',open:false})}>Close</button></header>
   <div>{healthRows.map(([key,value])=><article key={key} data-health={String(value).toLowerCase()}><span>{key.replaceAll(/([A-Z])/g,' $1')}</span><b>{value}</b></article>)}</div>
   <div className='o7-parity-summary' data-r451-parity='historical' data-r451-total={OMEGA7_PARITY_SUMMARY.total} data-r451-selected={historicalParity?.parityLevel||''} data-r453-parity='accepted'><article><span>Routes browser-proved</span><b>{OMEGA7_ACCEPTED_PARITY_SUMMARY.functionalDesktopMobile}/{OMEGA7_ACCEPTED_PARITY_SUMMARY.total}</b></article><article><span>Failure/recovery proved · family isolation</span><b>{OMEGA7_ACCEPTED_PARITY_SUMMARY.familyFailureIsolation}/{OMEGA7_ACCEPTED_PARITY_SUMMARY.total}</b></article><article><span>Performance proved</span><b>{OMEGA7_ACCEPTED_PARITY_SUMMARY.performance}/{OMEGA7_ACCEPTED_PARITY_SUMMARY.total}</b></article><article><span>Rollback proved</span><b>{OMEGA7_ACCEPTED_PARITY_SUMMARY.rollback}/{OMEGA7_ACCEPTED_PARITY_SUMMARY.total}</b></article><article><span>Legacy retired</span><b>{OMEGA7_ACCEPTED_PARITY_SUMMARY.legacyRetired}</b></article><article><span>Architecture</span><b>{OMEGA7_HEIGHTENED_SUMMARY.capabilityCount} capabilities · {OMEGA7_HEIGHTENED_SUMMARY.familyCount} compositions</b></article>{development&&<article data-r468-developmental-state={development.status.toLowerCase()}><span>Developmental ledger</span><b>{development.status} · {development.recordCount} records{development.headDecision?` · ${development.headDecision}`:''}</b></article>}{selectedParity&&<article><span>Selected route proof</span><b>{selectedParity.parityLevel.replaceAll('_',' ')}</b></article>}</div>
   <p>Availability, execution, parity proof, and Canon authority remain separate. Full product parity is accepted across the 44 inherited routes, while route-specific provider/device failure modes remain scoped to the evidence actually exercised. OMEGAv6 is still retained as rollback.</p>
  </section>}

  {state.commandOpen&&<div className='o7-command-backdrop' onMouseDown={e=>{if(e.currentTarget===e.target)dispatch({type:'COMMAND',open:false})}}>
   <section className='o7-command' role='dialog' aria-modal='true' aria-label='Search A Gateway to Horizons'>
    <input ref={inputRef} value={state.query} onChange={e=>dispatch({type:'QUERY',query:e.target.value})} placeholder='Search capabilities or type what you want to do…'/>
    <div>
     {(state.query?searchOmega7Capabilities(state.query):OMEGA7_CAPABILITIES.slice(0,12)).slice(0,16).map(cap=><button key={cap.id} data-command-route={cap.legacyRoute} onClick={()=>open(cap.legacyRoute)}><span><b>{cap.label}</b><small>{cap.description}</small></span><em>{cap.availability}</em></button>)}
     {state.query.trim()&&R486_VISIBLE_CAPABILITIES.filter(x=>{const haystack=[x.id,x.name,x.operation,x.contribution,x.route,...x.aliases].join(' ').toLowerCase();return state.query.trim().toLowerCase().split(/\s+/).every(term=>haystack.includes(term))}).slice(0,16).map(x=><button key={'recovered-'+x.id} data-command-recovered={x.id} onClick={()=>launchRecovered(x)}><span><b>{x.name}</b><small>{x.operation} · {x.route}</small></span><em>{x.state==='TRUTH_GATED'?'GATED':x.state==='EXECUTES_AS_ADAPTER'?'ADAPTER':'EXECUTOR'}</em></button>)}
     {state.query&&commandPreviousSoftware.length>0&&<div className='o7-command-divider'>Previous software → current successor</div>}
     {state.query&&commandPreviousSoftware.map(row=><button key={'system-'+row.systemId} data-command-system={row.systemId} onClick={()=>launchRecoveredSystem(row)}><span><b>{row.artifact}</b><small>{row.family} · {row.route}</small></span><em>{row.state==='WORKING_SUCCESSOR'?'LIVE':row.state==='GATED_SUCCESSOR'?'GATED':row.state==='ARCHIVE_ONLY'?'ARCHIVE':'RESTORE'}</em></button>)}
    </div>
   </section>
  </div>}
 </div>;
}

export default function Omega7Root(props:Props){
 return <Omega7Boundary label='Gateway workstation'><Omega7AppStateProvider><Omega7Shell {...props}/></Omega7AppStateProvider></Omega7Boundary>;
}
