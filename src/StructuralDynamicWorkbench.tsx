import RelationalTransportR1091 from './RelationalTransportR1091';
import {useMemo,useState} from 'react';
import {structuralDynamicFrame,structuralDynamicSvg,structuralDynamicFrameReceipt} from './system/structuralDynamicFrame.mjs';
import {executeStructuralDynamic,verifyStructuralDynamic,cartesianAt,nestedAt,independentIndexFor,rankVisitation} from './system/structuralDynamicRelativity.mjs';
const key='omega.structural.dynamic.';
const download=(name:string,text:string,type:string)=>{const u=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
export default function StructuralDynamicWorkbench({entity}:{entity:number}){
 const [step,setStep]=useState(37),[index,setIndex]=useState(0),[depth,setDepth]=useState(4),[view,setView]=useState('SPHERE'),[channel,setChannel]=useState('TRAVERSAL'),[factors,setFactors]=useState('2,2,3'),[selected,setSelected]=useState(0),[receipt,setReceipt]=useState<any>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[weight,setWeight]=useState(1000000),[attenuation,setAttenuation]=useState(1000000),[carry,setCarry]=useState(900000),[observed,setObserved]=useState(''),[outerIndex,setOuterIndex]=useState(0),[innerIndex,setInnerIndex]=useState(0);
 const pair=useMemo(()=>nestedAt({outerOrigin:entity,outerIndex,innerIndex,innerDepth:depth}),[entity,outerIndex,innerIndex,depth]);
 const storageKey=key+entity+'.'+depth+'.'+factors;
 const frame=useMemo(()=>structuralDynamicFrame({origin:entity%(12**depth),depth,step,index,factors:factors.split(',').map(Number),view,channel}),[entity,depth,step,index,factors,view,channel]);
 const p=frame.samples[selected]??frame.samples[0],max=Math.max(1,...frame.samples.map((s:any)=>Math.max(Math.abs(s.x),Math.abs(s.y)))),xy=(s:any)=>[300+s.x/max*250,300-s.y/max*250];
 const execute=async(command:string)=>{
  if(busy)return;setBusy(true);setError('');
  try{
   const config={entity,innerDepth:depth,origin:String(entity%(12**depth)),factors:factors.split(',').map(Number)},raw=localStorage.getItem(storageKey),prior=raw?await verifyStructuralDynamic(JSON.parse(raw)):null;
   if(prior&&JSON.stringify(prior.config)!==JSON.stringify(config))throw Error('Saved entity uses a different structural partition. Export its history before changing resolution.');
   const commands=prior?prior.journal.map((e:any)=>({entity:e.entity,pressure:e.pressure})):[];
   commands.push({entity,pressure:{command,weight,attenuation,carry,observed:observed.trim()===''?null:observed.trim()}});
   const next=await executeStructuralDynamic(commands,config);
   if(localStorage.getItem(storageKey)!==raw)throw Error('Saved entity changed in another workspace.');
   localStorage.setItem(storageKey,JSON.stringify(next));setReceipt(next);
  }catch(e){setError(String(e))}finally{setBusy(false)}
 };
 const load=async()=>{setError('');try{const raw=localStorage.getItem(storageKey);if(!raw)throw Error('No saved entity history');setReceipt(await verifyStructuralDynamic(JSON.parse(raw)))}catch(e){setError(String(e))}};
 const state=receipt?.config?.entity===entity&&receipt.config.innerDepth===depth&&receipt.config.factors.join(',')===factors?receipt.states[0]:null;
 const priorities=state&&state.structure.innerDepth===4?rankVisitation(frame.samples.slice(0,12).map((s:any)=>({address:Number(s.address),score:1})),state.memory.visits,{gain:500000}):[];
 return <section aria-label='Structural dynamic relativity' style={{padding:18,border:'1px solid #47636f',borderRadius:12,margin:'16px 0',overflowWrap:'anywhere'}}>
  <h2>Structural–Dynamic Relativity</h2><p>Independent partitions, exact traversal, phase and evidence. Formal address space, not physical motion.</p>
  <div style={{display:'flex',flexWrap:'wrap',gap:12,alignItems:'center'}}>
   <label>Resolution <select value={depth} onChange={e=>{setDepth(Number(e.target.value));setIndex(0);setInnerIndex(0)}}>{[1,2,3,4,5,6,7,8].map(d=><option key={d} value={d}>12^{d}</option>)}</select></label>
   <label>Subdivision <select value={factors} onChange={e=>setFactors(e.target.value)}>{['2,2,3','2,3,2','3,2,2'].map(f=><option key={f}>{f}</option>)}</select></label>
   <label>Traversal <select value={step} onChange={e=>setStep(Number(e.target.value))}>{[1,37,73,-37,-73,12].map(s=><option key={s} value={s}>{s}</option>)}</select></label>
   <label>View <select value={view} onChange={e=>setView(e.target.value)}>{['SPHERE','DODECAHEDRON','TESSELLATION','SPIRAL','VECTOR'].map(s=><option key={s}>{s}</option>)}</select></label>
   <label>Channel <select value={channel} onChange={e=>setChannel(e.target.value)}>{['TRAVERSAL','STRUCTURE','PHASE','RESIDUAL'].map(s=><option key={s}>{s}</option>)}</select></label>
   <label>Traversal index <input type='range' min={0} max={20735} value={index} onChange={e=>setIndex(Number(e.target.value))}/>{index}</label>
  </div>
  <svg viewBox='0 0 600 600' width='100%' style={{maxHeight:540,background:'#101d2a',borderRadius:10}} aria-label='Addressable structural traversal projection'>
   {frame.samples.map((s:any,i:number)=>{const [x,y]=xy(s),next=frame.samples[i+1],to=next?xy(next):null,col=channel==='STRUCTURE'?'hsl('+s.shell*30+' 65% 64%)':s.phase<0?'#e49c63':'#77d7d0';return <g key={i}>{to&&view!=='TESSELLATION'&&<path d={'M'+x+' '+y+'L'+to[0]+' '+to[1]} stroke='#436776' fill='none' strokeWidth='.8'/>}{(view==='VECTOR'||channel==='RESIDUAL')&&<path d={'M'+x+' '+y+'l'+s.dx*80+' '+(-s.dy*80)} stroke={col}/>}<circle cx={x} cy={y} r={i===selected?6:2.8} fill={i===selected?'#ffffff':col} onClick={()=>setSelected(i)}><title>{'Address '+s.address+' / index '+s.tick}</title></circle></g>})}
  </svg>
  <label>Inspect sample <input type='range' min={0} max={frame.samples.length-1} value={selected} onChange={e=>setSelected(Number(e.target.value))}/></label>
  <p>Address {p.address} · base-12 [{p.partition.join(', ')}] · subdivision [{p.subdigits.join(', ')}] · signed phase slip {p.residual}/{frame.cycle.modulus}</p>
  <p>Period {frame.cycle.period} / {frame.cycle.modulus} · {frame.cycle.fullCycle?'Full cycle':'Partial cycle'} · independent nested coverage {frame.coverage.independent} / {frame.coverage.total} · synchronous coverage {frame.coverage.synchronous}</p>
  <p>Exact U37²U73⁻¹ = U1: {frame.identity.verified?'verified':'held'}</p>
  <div style={{display:'flex',flexWrap:'wrap',gap:8}}><button onClick={()=>download('structural-dynamic-frame.svg',structuralDynamicSvg(frame),'image/svg+xml')}>Export frame SVG</button><button onClick={()=>void structuralDynamicFrameReceipt(frame).then(p=>download('structural-dynamic-frame.json',JSON.stringify(p,null,2),'application/json')).catch(e=>setError(String(e)))}>Export frame packet</button></div>
  <h3>Independent nested address</h3><div style={{display:'flex',flexWrap:'wrap',gap:12}}><label>Outer traversal index <input type='range' min={0} max={20735} value={outerIndex} onChange={e=>setOuterIndex(Number(e.target.value))}/>{outerIndex}</label><label>Inner traversal index <input type='number' min={0} max={12**depth-1} value={innerIndex} onChange={e=>setInnerIndex(Math.max(0,Math.min(12**depth-1,Math.floor(Number(e.target.value)||0))))}/></label></div><p>Outer address {pair.outer} · inner address {pair.inner} · nested linear address {pair.linear} · recoverable Cartesian index {independentIndexFor(pair.outer,pair.inner,depth,entity,0)}</p><button onClick={()=>download('structural-dynamic-nested-address.json',JSON.stringify(pair,null,2),'application/json')}>Export nested address</button>
  <h3>Entity {entity} — independent nested execution</h3>
  <div style={{display:'flex',flexWrap:'wrap',gap:10}}>{[{name:'Visitation weight',v:weight,set:setWeight},{name:'Attenuation',v:attenuation,set:setAttenuation},{name:'Historical carry',v:carry,set:setCarry}].map(c=><label key={c.name}>{c.name}<input type='range' min={0} max={1000000} step={10000} value={c.v} onChange={e=>c.set(Number(e.target.value))}/>{(c.v/1000000).toFixed(2)}</label>)}<label>Optional observed address<input value={observed} onChange={e=>setObserved(e.target.value)} placeholder='No observation'/></label></div>
  <div style={{display:'flex',flexWrap:'wrap',gap:8}}>{['U37','U73','U37_INVERSE','U73_INVERSE','UNIT','UNIT_INVERSE'].map(c=><button key={c} disabled={busy} onClick={()=>void execute(c)}>{c}</button>)}<button disabled={busy} onClick={()=>void load()}>Recover verified entity history</button></div>
  {state&&<><p>Position {state.traversal.position} · phase slip {state.phase.slip} · observed residual {state.phase.residual} · attenuation {state.attenuation.value/1000000} · memory {state.memory.carry/1000000} · contradictions {state.evidence.contradictions}/{state.evidence.observations}</p><div style={{display:'grid',gap:6}}>{[{label:'Attenuation',value:state.attenuation.value/1000000},{label:'Historical carry',value:state.memory.carry/1000000},{label:'Contradiction fraction',value:state.evidence.observations?state.evidence.contradictions/state.evidence.observations:0}].map(x=><label key={x.label}>{x.label} <meter min={0} max={1} value={x.value}/></label>)}</div><p>{state.memory.visits.length} sparse visited addresses · {receipt.journal.length} verified journal events</p><button onClick={()=>download('structural-dynamic-evidence.json',JSON.stringify(receipt,null,2),'application/json')}>Export verified evidence ledger</button>{priorities.length>0&&<p>Experimental priority order: {priorities.slice(0,4).map((c:any)=>c.address).join(', ')} (not an intelligence law)</p>}</>}
  <RelationalTransportR1091 entity={entity}/>
  {error&&<p role='alert'>{error}</p>}
 </section>
}
