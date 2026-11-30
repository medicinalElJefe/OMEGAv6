// Objective dependency plan. All execution delegates to the established
// source, creation and persistence functions; no independent execution authority.
import {byteReceiptR881} from '../src/system/creationCanonR881.mjs';
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const steps=Object.freeze(['INVESTIGATE','CREATE']);
export async function compileCombinedObjective(project){
 if(!['CREATE','INVESTIGATE','UNDERSTAND'].includes(project.kind)||project.state!=='READY'||project.outputs.length)throw Error('A ready local project is required.');
 const input={projectId:project.id,objective:project.objective,address:project.address,mode:project.mode,spiral:project.spiral,sources:project.sources.map(s=>({name:s.name,sha256:s.sha256,textSha256:s.textSha256??s.sha256}))};
 return {schema:'OMEGA_COMBINED_OBJECTIVE_V1',input,sha256:(await byteReceiptR881(input)).sha256,steps:steps.map((id,i)=>({id,dependsOn:i?[steps[i-1]]:[],state:'READY',outputSha256:null})),canonicalMutation:false};
}
export async function validateCombinedObjective(project){
 const p=project.plan;
 if(p?.schema!=='OMEGA_COMBINED_OBJECTIVE_V1'||p.canonicalMutation!==false||!hex(p.sha256)||!Array.isArray(p.steps)||p.steps.length!==2)throw Error('Combined plan missing or invalid.');
 const expected=await compileCombinedObjective({...project,state:'READY',outputs:[]});
 if(expected.sha256!==p.sha256||JSON.stringify(expected.input)!==JSON.stringify(p.input))throw Error('Combined objective inputs changed.');
 for(let i=0;i<2;i++){
  const s=p.steps[i],template=expected.steps[i];
  if(s.id!==template.id||JSON.stringify(s.dependsOn)!==JSON.stringify(template.dependsOn)||!['READY','RUNNING','RETURNED','HELD','CANCELLED'].includes(s.state))throw Error('Plan dependency or state invalid.');
  if(s.state==='RETURNED'){
   const matches=project.outputs.filter(o=>o.kind===(s.id==='CREATE'?'CREATION':'REPORT'));
   if(matches.length!==1||!hex(s.outputSha256)||(await byteReceiptR881(matches[0])).sha256!==s.outputSha256)throw Error('Plan output digest mismatch.');
  }else if(s.outputSha256!==null)throw Error('Unreturned step cannot carry proof.');
  if(i&&s.state!=='READY'&&p.steps[i-1].state!=='RETURNED')throw Error('Plan dependency not returned.');
 }
 return p;
}
export async function executeCombinedObjective(project,{persist,investigate,create,signal,onStep=()=>{},resume=false}){
 if(resume){if(!['RUNNING','REVIEW_REQUIRED'].includes(project.state)||!project.plan)throw Error('No interrupted combined objective to resume.');await validateCombinedObjective(project);}
 else if(project.state!=='READY'||project.outputs.length||project.plan)throw Error('Combined execution requires a fresh ready project.');
 if(typeof persist!=='function'||typeof investigate!=='function'||typeof create!=='function')throw Error('Established execution adapters required.');
 let current=await persist({...project,state:'RUNNING',revision:project.revision+1,error:null,plan:resume?project.plan:await compileCombinedObjective(project)});
 const update=(id,state,outputSha256=null)=>({...current.plan,steps:current.plan.steps.map(s=>s.id===id?{...s,state,outputSha256}:s)});
 for(const id of steps){
  if(current.plan.steps.find(s=>s.id===id).state==='RETURNED')continue;
  try{
   if(signal?.aborted)throw Error('OBJECTIVE_CANCELLED');
   await validateCombinedObjective(current);
   current=await persist({...current,revision:current.revision+1,plan:update(id,'RUNNING')});
   onStep(id);
   const output=await (id==='INVESTIGATE'?investigate(current,signal):create(current,signal));
   // A completed side effect is retained even if cancellation arrives
   // just after the existing engine returns. No automatic replay.
   if(output?.kind!==(id==='INVESTIGATE'?'REPORT':'CREATION'))throw Error('Objective executor returned wrong artifact kind.');
   current=await persist({...current,revision:current.revision+1,outputs:[...current.outputs,output],plan:update(id,'RETURNED',(await byteReceiptR881(output)).sha256)});
  }catch(e){
   const s=current.plan.steps.find(x=>x.id===id);
   if(s.state==='RETURNED')throw e;
   return persist({...current,revision:current.revision+1,state:'REVIEW_REQUIRED',error:String(e?.message||e),plan:update(id,signal?.aborted?'CANCELLED':'HELD')});
  }
 }
 await validateCombinedObjective(current);
 return persist({...current,state:'RETURNED',revision:current.revision+1,error:null});
}
// Descriptive visualization from the ACTUAL imported table stats, not a
// projection of numbers into a claimed physical/canonical dimension.
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function sourceStatisticsSvg(report){
 if(report?.schema!=='OMEGA_OBJECTIVE_SOURCE_REPORT_V1')throw Error('Source investigation required.');
 const all=(report.inputs??[]).flatMap(f=>(f.tables??[]).flatMap(t=>t.columns.filter(c=>c.numericCount>0&&!c.numericalOverflow&&Number.isFinite(c.mean)).map(c=>({file:f.name,sha:f.sha256,table:t.name,label:c.label||'Column '+c.column,min:c.min,max:c.max,mean:c.mean,n:c.numericCount}))));
 const rows=all.slice(0,40);
 if(!rows.length)throw Error('No finite numerical columns.');
 // Each row has its own labelled scale to avoid comparing unlike units.
 const height=110+rows.length*82;
 const body=rows.map((c,i)=>{
  const y=96+i*82,span=c.max-c.min;
  const ratio=span===0?.5:Number.isFinite(span)?Math.max(0,Math.min(1,(c.mean-c.min)/span)):.5;
  const format=x=>Number(x.toPrecision(6)).toString();
  return '<g><title>'+esc(c.file+' / '+c.table+' / '+c.label+' / '+c.sha)+'</title><text x="32" y="'+y+'" fill="#d7e7ef" font-size="14">'+esc((c.table+' / '+c.label).slice(0,90))+'</text><text x="32" y="'+(y+20)+'" fill="#a3bec9" font-size="11">n='+c.n+' | mean '+esc(format(c.mean))+'</text><path d="M420 '+(y+18)+'H920" stroke="#41636d" stroke-width="5" stroke-linecap="round"/><circle cx="'+(420+500*ratio)+'" cy="'+(y+18)+'" r="6" fill="#81d4c7"/><text x="420" y="'+(y+40)+'" fill="#adc2d1" font-size="12">'+esc(format(c.min))+'</text><text x="920" text-anchor="end" y="'+(y+40)+'" fill="#adc2d1" font-size="12">'+esc(format(c.max))+'</text></g>';
 }).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="'+height+'" viewBox="0 0 960 '+height+'"><rect width="960" height="'+height+'" fill="#10202c"/><g font-family="Arial,sans-serif"><text x="32" y="35" fill="#eaf5f8" font-size="23">Source measurement ranges</text><text x="32" y="57" fill="#a3bec9" font-size="12">Independent column scales • mean within observed min–max • '+rows.length+' of '+all.length+' finite columns</text>'+body+'</g></svg>';
}
