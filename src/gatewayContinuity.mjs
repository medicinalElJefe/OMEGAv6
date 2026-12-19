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
// Refit only when ratings change. Every forecast is scored before its answer is counted.
const axes=['Domain','Phase','Regulation','Layer'];
const pairs=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
const labels=['Baseline','Neighbors','Last 12 ratings','144 regions','1,728 groups',
 ...axes,...pairs.map(([i,j])=>axes[i]+' − '+axes[j])];
function groups(a){
 const d=phases(a);
 return [Math.floor(a/144),Math.floor(a/12),...d,...pairs.map(([i,j])=>(d[i]-d[j]+12)%12)];
}
export function fitRatings(rows){
 if(!Array.isArray(rows)||rows.length>limit)throw Error('Invalid rating history');
 const counts=new Map(),bins=labels.slice(3).map(()=>new Map());
 let yes=0,n=0,recent=0,comparisons=0,plain=0,relative=0;
 const gain=new Float64Array(labels.length),margin=new Float64Array(labels.length);
 const supportCount=new Uint16Array(labels.length);
 let error=0,reference=0,previous=0;
 function predict(a){
  const mean=(yes+1)/(n+2);
  let support=0,sum=0;
  for(const b of neighbors(a)){
   const r=counts.get(b);
   if(r){support++;sum+=r.y/r.n}
  }
  const own=counts.get(a);
  const base=own?(own.y+2*mean)/(own.n+2):mean;
  const fitted=(2*base+sum)/(2+support);
  const ids=groups(a);
  const scores=[base,support?fitted:null,n>=12?(recent+1)/14:null];
  ids.forEach((id,i)=>{
   const r=bins[i].get(id);
   scores.push(r?(r.y+2*base)/(r.n+2):null);
  });
  // Require an advantage across history and in recent outcomes. Missing evidence abstains.
  const incumbent=support&&comparisons>=12&&relative<plain?1:0;
  let best=incumbent;
  for(let i=2;i<scores.length;i++){
   if(scores[i]===null||supportCount[i]<12||gain[i]<=1||margin[i]<=.1)continue;
   if(best===incumbent||gain[i]>gain[best])best=i;
  }
  return {base,fitted,support,own:own?.n??0,ids,scores,incumbent,estimate:scores[best],
   method:labels[best],methodSamples:supportCount[best]};
 }
 function add(map,id,y){
  const r=map.get(id)??{n:0,y:0};
  r.n++;r.y+=y;map.set(id,r);
 }
 for(const row of rows){
  if(!Array.isArray(row)||row.length!==2||typeof row[1]!=='boolean')throw Error('Invalid rating');
  const [a,ok]=row,y=Number(ok),p=predict(a),loss=(p.base-y)**2;
  error+=(p.estimate-y)**2;reference+=loss;
  const oldLoss=(p.scores[p.incumbent]-y)**2;
  previous+=oldLoss;
  p.scores.forEach((v,i)=>{
   margin[i]*=.96;
   if(v===null)return;
   const improvement=oldLoss-(v-y)**2;
   gain[i]+=improvement;margin[i]+=improvement;supportCount[i]++;
  });
  if(p.support){comparisons++;plain+=loss;relative+=(p.fitted-y)**2}
  add(counts,a,y);
  p.ids.forEach((id,i)=>add(bins[i],id,y));
  recent+=y-(n>=12?Number(rows[n-12][1]):0);
  yes+=y;n++;
 }
 const history=rows.map(([,accepted])=>({accepted,provenanceKind:'EXPLICIT_OPERATOR_OUTCOME'}));
 const {adaptation}=compileAdaptiveCoherenceR266({history});
 return address=>{
  const {scores,ids,...p}=predict(address);
  return {...p,unique:counts.size,comparisons,useGeometry:p.incumbent===1,
   baseMse:comparisons?plain/comparisons:null,geometryMse:comparisons?relative/comparisons:null,
   onlineMse:n?error/n:null,referenceMse:n?reference/n:null,previousMse:n?previous/n:null,
   calibration:adaptation.calibrationDelta,levels:[12,144,1728,20736].map(t=>projectAddressR266(address,20736,t))};
 };
}
export function summary(rows,address){return fitRatings(rows)(address)}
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
