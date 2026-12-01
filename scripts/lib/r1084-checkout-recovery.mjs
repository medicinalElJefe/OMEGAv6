import fs from 'node:fs';
import path from 'node:path';
import {R1084_TARGETS,reconcileSelfBuildRecoveryR1084} from '../../src/system/selfBuildRecoveryR1084.mjs';
export function recoverCheckoutR1084(state,root=process.cwd()){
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
 return reconcileSelfBuildRecoveryR1084(state,observations);
}
