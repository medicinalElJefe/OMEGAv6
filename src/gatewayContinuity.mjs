import {compileAdaptiveCoherenceR266,projectAddressR266} from './system/adaptiveCoherenceCycleR266.js';
import {validateDatasetR995} from './saiRelationalLearningR992.mjs';

export const goals=['Work','Create','Develop','Explore'];
export const limit=768;
export function key(goal){
 if(!goals.includes(goal))throw Error('Unknown goal');
 return 'gateway.atlas.outcomes.v1.'+goal;
}
export function phases(address){
 if(!Number.isInteger(address)||address<0||address>=20736)throw Error('Invalid address');
 return [1728,144,12,1].map(s=>Math.floor(address/s)%12);
}
// Same eight wraparound edges as the dense R999 field. Unrated points are missing, never negative.
export function neighbors(address){
 return phases(address).flatMap((v,i)=>{
  const stride=[1728,144,12,1][i];
  return [address+(v===11?-11:1)*stride,address+(v===0?11:-1)*stride];
 });
}
export function readRatings(raw){
 if(raw===null)return [];
 if(typeof raw!=='string'||raw.length>20000)throw Error('Invalid local rating store');
 const rows=JSON.parse(raw);
 if(!Array.isArray(rows)||rows.length>limit)throw Error('Invalid rating history');
 for(const row of rows){
  if(!Array.isArray(row)||row.length!==2||typeof row[1]!=='boolean')throw Error('Invalid rating');
  phases(row[0]);
 }
 return rows;
}
export function summary(rows,address){
 const counts=new Map();
 let yes=0,comparisons=0,plain=0,relative=0;
 function estimate(a,n){
  const mean=(yes+1)/(n+2);
  let support=0,sum=0;
  for(const b of neighbors(a)){
   const r=counts.get(b);
   if(r){support++;sum+=r.y/r.n}
  }
  const own=counts.get(a);
  const base=own?(own.y+2*mean)/(own.n+2):mean;
  const fitted=(2*base+sum)/(2+support);
  return {base,fitted,support,own:own?.n??0};
 }
 // Score before observing the answer. Replay exactly the same algorithm after a restart.
 rows.forEach(([a,ok],i)=>{
  const p=estimate(a,i);
  if(p.support){
   comparisons++;
   plain+=(p.base-Number(ok))**2;
   relative+=(p.fitted-Number(ok))**2;
  }
  const r=counts.get(a)??{n:0,y:0};
  r.n++;r.y+=Number(ok);yes+=Number(ok);counts.set(a,r);
 });
 const history=rows.map(([,accepted])=>({accepted,provenanceKind:'EXPLICIT_OPERATOR_OUTCOME'}));
 const {adaptation}=compileAdaptiveCoherenceR266({history});
 const p=estimate(address,rows.length);
 const useGeometry=comparisons>=12&&relative<plain;
 return {...p,unique:counts.size,comparisons,useGeometry,estimate:useGeometry?p.fitted:p.base,
  baseMse:comparisons?plain/comparisons:null,geometryMse:comparisons?relative/comparisons:null,
  calibration:adaptation.calibrationDelta,levels:[12,144,1728,20736].map(t=>projectAddressR266(address,20736,t))};
}
export function dataset(rows,goal){
 key(goal);
 const samples=new Map();
 for(const [address,ok] of rows){
  const x=samples.get(address)??{sum:0,n:0};
  x.sum+=Number(ok);x.n++;samples.set(address,x);
 }
 // One row per address keeps repeated labels on the same side of the train/test split.
 return validateDatasetR995({schema:'OMEGA_SAI_USER_DATASET_R995',source:'Gateway Atlas ratings v1 / '+goal,
  rows:Array.from(samples,([address,x])=>({address,target:x.sum/x.n,
   features:phases(address).flatMap(v=>[Math.sin(v*Math.PI/6),Math.cos(v*Math.PI/6)])}))});
}
