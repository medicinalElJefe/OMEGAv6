import {useState} from 'react';
import {prepareCreationProjectR1045} from './system/creationWorkflowR1045.mjs';
import {useMemo} from 'react';
import {corpusState} from './corpusRuntime';
import {sourceBackedModeSummary} from './sourceBackedModeRuntimeR21';
import SAISovereignControl from './SAISovereignControl';
import IntelligenceBridgeR195 from './IntelligenceBridgeR195';
import SaiHybridHandoffPanelR1961 from './SaiHybridHandoffPanelR1961';
import GroundedIntelligenceR724 from '../src7/workspaces/GroundedIntelligenceR724';
import MemoryContinuityR725 from '../src7/workspaces/MemoryContinuityR725';
import SaiRegionalBankR998 from './SaiRegionalBankR998';
import SaiRelationalLearningR992 from './SaiRelationalLearningR992';
import MemoryTrajectoryR726 from '../src7/workspaces/MemoryTrajectoryR726';

export const INTELLIGENCE_FABRIC_IDENTITY='OMEGA Intelligence Fabric';
export const INTELLIGENCE_FABRIC_TRUTH='No donor is relabeled as a live neural model without compatible weights and runtime evidence. Mode catalog membership is not execution. R195.1 exposes live AI/SAI/Hybrid proof state; R196.1 may translate a grounded SAI proposal into the existing held Hybrid draft/validation contract; R209 may bind that validated held draft to SHA-256 ancestry for explicit operator review. None may silently confirm, queue, dispatch, execute, deploy, promote or admit CanonState.';

export default function IntelligenceFabricPanel({address,onAddress,onNavigate}:{address:number;onAddress:(address:number)=>void;onNavigate?:(route:string)=>void}){
 const record=useMemo(()=>corpusState(address),[address]);
 const modeSummary=useMemo(()=>sourceBackedModeSummary(record),[record]);
 const [goal,setGoal]=useState(''),[creationMode,setCreationMode]=useState('dodecahedron'),[creationSpiral,setCreationSpiral]=useState(true),[creationBusy,setCreationBusy]=useState(false),[creationMessage,setCreationMessage]=useState('');
 const prepare=async()=>{if(!onNavigate||creationBusy)return;setCreationBusy(true);try{await prepareCreationProjectR1045(localStorage,sessionStorage,record,{objective:goal,mode:creationMode,spiral:creationSpiral});onNavigate('Create')}catch(e){setCreationMessage(String(e))}finally{setCreationBusy(false)}};
 return <div data-intelligence-fabric={INTELLIGENCE_FABRIC_IDENTITY} data-truth-boundary={INTELLIGENCE_FABRIC_TRUTH}>{onNavigate&&<section data-r1045-sai-creation aria-label='Source-bound creation mission'><h3>SAI → Creation Studio</h3><label>Creative objective<textarea value={goal} maxLength={1200} onChange={e=>setGoal(e.target.value)}/></label><label>Geometry<select value={creationMode} onChange={e=>setCreationMode(e.target.value)}>{['dodecahedron','atlas3d','mandala','tessellation','pointillism','landscape-engraving','landscape-spiral','landscape-microspiral','landscape-tessellation','landscape-pointillism'].map(mode=><option key={mode}>{mode}</option>)}</select></label><label><input type='checkbox' checked={creationSpiral} onChange={e=>setCreationSpiral(e.target.checked)}/>Source-preserving spiral chroma</label><button disabled={creationBusy||!goal.trim()} onClick={()=>void prepare()}>Prepare verified project and open studio</button><p role='status'>{creationMessage}</p><small>Typed deterministic procedure, current source address {address}; no external model or automatic execution.</small></section>}<SaiRelationalLearningR992 address={address}/><SaiRegionalBankR998 address={address}/><GroundedIntelligenceR724 onAddress={onAddress}/><MemoryContinuityR725 onAddress={onAddress}/><MemoryTrajectoryR726 onAddress={onAddress}/><IntelligenceBridgeR195/><SaiHybridHandoffPanelR1961 record={record} modeSummary={modeSummary}/><SAISovereignControl record={record} modeCount={modeSummary.appliedCount}/></div>;
}
