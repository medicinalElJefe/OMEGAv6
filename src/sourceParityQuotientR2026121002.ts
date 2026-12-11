/** Scoped binary hard-parity projection. No general SAT or physical-law claim. */
export type ParityFactorR2026121002 = Readonly<{scope:readonly number[]; weights:readonly number[]}>;
export type ParityMapR2026121002 = Readonly<{root:number; parity:0|1}>;
const MAX_VARIABLES=248832, MAX_FACTORS=1000000, MAX_ENTRIES=4000000;
export function createSourceParityQuotientR2026121002(n:number,input:readonly ParityFactorR2026121002[]){
 if(!Number.isSafeInteger(n)||n<0||n>MAX_VARIABLES||input.length>MAX_FACTORS)throw new RangeError('source capacity');
 let entries=0;
 function checked(f:ParityFactorR2026121002):ParityFactorR2026121002{
  if(f.scope.length>12||new Set(f.scope).size!==f.scope.length||f.scope.some(v=>!Number.isSafeInteger(v)||v<0||v>=n)||f.weights.length!==2**f.scope.length||f.weights.some(w=>!Number.isSafeInteger(w)||w<0))throw new RangeError('invalid factor');
  return Object.freeze({scope:Object.freeze([...f.scope]),weights:Object.freeze([...f.weights])});
 }
 const source=Object.freeze(input.map(f=>{entries+=f.weights.length;if(entries>MAX_ENTRIES)throw new RangeError('source table capacity');return checked(f)}));
 const parent=Array.from({length:n},(_,i)=>i),size=Array(n).fill(1) as number[],par=Array(n).fill(0) as number[];
 let contradiction=false,parityEdges=0;
 function find(v:number):ParityMapR2026121002{
  if(parent[v]!==v){const p=find(parent[v]);par[v]^=p.parity;parent[v]=p.root;}
  return {root:parent[v],parity:par[v] as 0|1};
 }
 for(const f of source){
  if(f.weights.every(w=>w===0))contradiction=true;
  if(f.scope.length!==2)continue;
  const [a,b,c,d]=f.weights;const eq=a>0&&d>0&&b===0&&c===0,neq=b>0&&c>0&&a===0&&d===0;
  if(!eq&&!neq)continue;
  parityEdges++;const u=find(f.scope[0]),v=find(f.scope[1]),p=u.parity^v.parity^Number(neq);
  if(u.root===v.root){if(p)contradiction=true;continue;}
  let x=u.root,y=v.root;if(size[x]<size[y])[x,y]=[y,x];parent[y]=x;par[y]=p;size[x]+=size[y];
 }
 const mapping=Object.freeze(Array.from({length:n},(_,i)=>Object.freeze(find(i))));
 const roots=Object.freeze([...new Set(mapping.map(m=>m.root))].sort((a,b)=>a-b));
 function projectUnchecked(f:ParityFactorR2026121002):ParityFactorR2026121002{
  const scope=[...new Set(f.scope.map(v=>mapping[v].root))].sort((a,b)=>a-b);
  const pos=f.scope.map(v=>scope.indexOf(mapping[v].root));
  const weights=Array.from({length:2**scope.length},(_,i)=>{let k=0;for(let j=0;j<f.scope.length;j++)k=2*k+(((i>>(scope.length-1-pos[j]))&1)^mapping[f.scope[j]].parity);return f.weights[k]});
  return Object.freeze({scope:Object.freeze(scope),weights:Object.freeze(weights)});
 }
 const residual=contradiction?Object.freeze([] as ParityFactorR2026121002[]):Object.freeze(source.map(projectUnchecked));
 function project(f:ParityFactorR2026121002){if(contradiction)throw new Error('contradictory source');return projectUnchecked(checked(f));}
 function lift(values:ReadonlyMap<number,0|1>){if(contradiction)throw new Error('contradictory source');return Object.freeze(mapping.map(m=>{const b=values.get(m.root);if(b!==0&&b!==1)throw new RangeError('missing root assignment');return (b^m.parity) as 0|1}));}
 return Object.freeze({status:contradiction?'CONTRADICTORY' as const:'PROJECTED' as const,source,residual,mapping,roots,parityEdges,project,lift});
}
