import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {R1084_TARGETS,reconcileSelfBuildRecoveryR1084} from '../../src/system/selfBuildRecoveryR1084.mjs';
export function recoverCheckoutR1084(state,root=process.cwd(),production=null){
 const observations=new Map(),base=path.resolve(root);
 for(const c of state.roadmap||[]){
  if(!Object.hasOwn(R1084_TARGETS,c?.id)||R1084_TARGETS[c.id]!==c.target)continue;
  let current=base;
  try{
   const parts=c.target.split('/');
   for(let i=0;i<parts.length;i++){
    current=path.join(current,parts[i]);const stat=fs.lstatSync(current);
    if(stat.isSymbolicLink()||(i===parts.length-1?!stat.isFile():!stat.isDirectory()))throw Error('not a regular source path');
   }
   const bytes=fs.readFileSync(current),text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
   if(!Buffer.from(text,'utf8').equals(bytes))throw Error('source bytes do not roundtrip');
   observations.set(c.target,{status:'READ',text});
  }catch(e){observations.set(c.target,{status:e?.code==='ENOENT'?'MISSING':'UNAVAILABLE'})}
 }
 return reconcileSelfBuildRecoveryR1084(state,observations,production);
}

export function observeCheckoutProductionR1084(state,root=process.cwd()){
 // No token value is read into a receipt. gh uses the existing workflow credential.
 try{
  const call=(cmd,args)=>execFileSync(cmd,args,{cwd:root,encoding:'utf8',timeout:20000,maxBuffer:2*1024*1024}).trim();
  const repo=String(process.env.GITHUB_REPOSITORY||'');
  if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo))return null;
  const head=call('git',['rev-parse','HEAD']);
  if(!/^[a-f0-9]{40}$/.test(head))return null;
  const main=JSON.parse(call('gh',['api','repos/'+repo+'/branches/main']));
  if(main?.commit?.sha!==head)return null;
  const current=state.roadmap.find(c=>c.id===state.currentCapsuleId);
  if(!current||R1084_TARGETS[current.id]!==current.target)return null;
  const entry=call('git',['ls-tree',head,'--',current.target]);
  if(!/^100644 blob [a-f0-9]{40}\t/.test(entry))return null;
  // Compare tracked commit bytes to working source without trimming either.
  const tracked=execFileSync('git',['show',head+':'+current.target],{cwd:root,timeout:20000,maxBuffer:2*1024*1024});
  if(!tracked.equals(fs.readFileSync(path.join(root,current.target))))return null;
  const runs=JSON.parse(call('gh',['api','repos/'+repo+'/actions/workflows/ci.yml/runs?branch=main&head_sha='+head+'&status=completed&per_page=100']));
  const run=runs.workflow_runs?.find(r=>r.head_sha===head&&r.head_branch==='main'&&r.status==='completed'&&r.conclusion==='success'&&['push','workflow_dispatch'].includes(r.event)&&Number.isSafeInteger(r.id)&&r.id>0);
  return run?{source:'CANONICAL_CI_CURRENT_MAIN',headSha:head,runId:run.id,event:run.event}:null;
 }catch{return null}
}
