import {useMemo,useRef,useState} from 'react';
import {evaluateMode188DriveRuntimeR311} from './mode188DriveRuntimeR311';
import {readMode188LensPackage,reconcileMode188Lenses,type LensObservation} from './mode188LensReconciliation';

type Props={address:number;record:any};
const control=(scale:number):LensObservation[]=>[
 {identity:'CONTROL_CIRCLE',epoch:'CONTROL',rootShell:'whole',shellPath:['whole'],lens:'whole',source:'SYNTHETIC_CONTROL',frame:{matrix:[1,0,0,1],offset:[0,0],stationary:true},center:[0,0],tensor:[1,0,0,1],motion:[1,-1]},
 {identity:'CONTROL_CIRCLE',epoch:'CONTROL',rootShell:'whole',shellPath:['whole','view'],lens:'oval',source:'SYNTHETIC_CONTROL',frame:{matrix:[1,0,0,scale],offset:[1,0],stationary:true},center:[1,0],tensor:[1,0,0,scale*scale],motion:[1,-scale]}
];
export default function Mode188LensContextPanel({address,record}:Props){
 const [scale,setScale]=useState(.5),[imported,setImported]=useState<unknown[]|null>(null),[filename,setFilename]=useState(''),[error,setError]=useState('');
 const request=useRef(0);
 const selected=useMemo(()=>evaluateMode188DriveRuntimeR311(record,imported??undefined),[record,imported]);
 const test=useMemo(()=>reconcileMode188Lenses(control(scale)),[scale]);
 const result=selected.geometricReconciliation;
 const load=async(file:File|undefined)=>{const id=++request.current;setImported(null);setFilename('');setError('');if(!file)return;try{
  if(file.size>262144)throw new Error('Observation JSON must be 256 KB or smaller.');
  const observations=readMode188LensPackage(JSON.parse(await file.text()),address);
  if(id!==request.current)return;
  setImported(observations);setFilename(file.name);
 }catch(e){if(id===request.current)setError(String(e))}};
 return <details className='sbm21-catalog' data-mode188-lens-context='true'>
   <summary>Mode 188 · whole / lens / shell reconciliation</summary>
   <div className='sbm21-donor-body'>
     <p><b>Selected Atlas address {address+1}</b> · Workbook decision: {selected.decision}. This decision is separate from geometric evidence.</p>
     <label>Load local lens-observation JSON <input type='file' accept='.json,application/json' aria-label='Load lens observations JSON' onChange={e=>void load(e.target.files?.[0])}/></label>
     <button type='button' onClick={()=>{request.current++;setImported(null);setFilename('');setError('')}}>Clear imported observations</button>
     <p><small>Expected schema: GATEWAY_MODE188_LENS_OBSERVATIONS_V1; zero-based address {address}; observations include identity, epoch, shellPath, source and affine frame. Files are processed locally, not sent or treated as authenticated Canon data.</small></p>
     {error&&<p role='alert'>{error}</p>}
     <p role='status'><b>{filename?'Imported observations: '+filename:'Current source packet'}</b> · {result.status} · signed motion {result.motionStatus}. {result.reason}</p>
     {result.maxResidual!==null&&<p>Maximum relative discrepancy: {result.maxResidual.toExponential(3)}</p>}
     {result.normalized.map((x,i)=><p key={i}><b>{x.lens}</b> · {x.shellPath.join(' / ')} · {x.source} · canonical center [{x.center.join(', ')}] · signed motion {x.motion?'['+x.motion.join(', ')+']':'not resolved'}</p>)}
     <details><summary>Explore the circle → oval mathematical control (not source data)</summary>
       <label>Relative lens scale <input type='range' aria-label='Relative lens scale' min='.15' max='1' step='.01' value={scale} onChange={e=>setScale(Number(e.target.value))}/> {scale.toFixed(2)}</label>
       <svg viewBox='0 0 240 104' role='img' aria-label='Independent circle and projected ellipse of the same declared object' style={{width:'100%',maxWidth:480}}>
         <circle cx='52' cy='52' r='39' fill='none' stroke='#d8e8ff' strokeWidth='2'/>
         <ellipse cx='183' cy='52' rx='39' ry={39*scale} fill='none' stroke='#73dec6' strokeWidth='2'/>
         <path d='M95 52 H140' stroke='#d3af67' strokeWidth='2'/>
       </svg>
       <p role='status'>Synthetic control: {test.status} · recovered signed motion [{test.normalized[1]?.motion?.join(', ')??'unresolved'}]</p>
     </details>
     <p><small>Only declared, invertible 2-D affine observations are reconciled here. A pass is not physical proof or full Canon closure. Moving frames and missing evidence remain unresolved.</small></p>
   </div>
 </details>
}
