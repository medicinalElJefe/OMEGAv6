// Monotone affine recurrence from R1083/R1091. Endpoints and memory are separate.
import {CONCEPTION_MAPPINGS_R1083} from '../sourceConceptionR1083.mjs';
export function affinePathExtrema(values,{origin,target,mapping,depth,rho,initial}){
 const N=20736,mappings=CONCEPTION_MAPPINGS_R1083;
 if(!values||values.length!==N||!Array.from(values).every(Number.isFinite)||![origin,target].every(a=>Number.isSafeInteger(a)&&a>=0&&a<N)||!Number.isSafeInteger(mapping)||!mappings[mapping]||!Number.isSafeInteger(depth)||depth<0||depth>12||!Number.isFinite(rho)||rho<=0||rho>1||!Number.isFinite(initial))throw Error('AFFINE_RESOLUTION_INPUT');
 const [a,b]=mappings[mapping],steps=[a,-a,b,-b],actions=[1,-1,2,-2],mod=x=>((x%N)+N)%N;
 let layer=new Map([[origin,{count:1,min:initial,max:initial,minPath:[],maxPath:[]}]]);
 let total=0,min=null,max=null,byLength=[],transitions=0;
 for(let n=0;n<=depth;n++){
  const at=layer.get(target);byLength.push(at?at.count:0);
  if(at){total+=at.count;if(min===null||at.min<min.memory)min={memory:at.min,actions:at.minPath};if(max===null||at.max>max.memory)max={memory:at.max,actions:at.maxPath};}
  if(n===depth)break;
  const next=new Map();
  for(const [from,row] of layer)for(let i=0;i<4;i++){
   const to=mod(from+steps[i]),lo=rho*row.min+values[to],hi=rho*row.max+values[to];transitions++;
   if(!Number.isFinite(lo)||!Number.isFinite(hi))throw Error('AFFINE_RESOLUTION_OVERFLOW');
   const old=next.get(to);
   if(!old){next.set(to,{count:row.count,min:lo,max:hi,minPath:[...row.minPath,actions[i]],maxPath:[...row.maxPath,actions[i]]});continue}
   old.count+=row.count;
   if(lo<old.min){old.min=lo;old.minPath=[...row.minPath,actions[i]]}
   if(hi>old.max){old.max=hi;old.maxPath=[...row.maxPath,actions[i]]}
  }
  layer=next;
 }
 return {total,byLength,min,max,transitions,scope:'ALL_ORDERED_PATHS_UP_TO_DECLARED_DEPTH',arithmetic:'BINARY64_MONOTONE_AFFINE_RECURRENCE',canonicalMutation:false};
}
