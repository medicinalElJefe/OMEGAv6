// R1080 additive exact phase-aware orbit coordinates; no Canon mutation.
import {addressCount,inverseStep,translate} from './structuralDynamicRelativity.mjs';
const mod=(a,n)=>((a%n)+n)%n;
const integer=v=>{if(typeof v==='bigint')return v;if(typeof v==='number'&&Number.isSafeInteger(v))return BigInt(v);if(typeof v==='string'&&v.length<=180&&/^(0|-?[1-9]\d*)$/.test(v))return BigInt(v);throw Error('INTEGER_REQUIRED')};
const bound=(v,n)=>{const a=integer(v);if(a<0n||a>=n)throw Error('ORBIT_RANGE');return a};
function inverse(a,n){a=mod(a,n);let b=n,u=1n,v=0n;while(b){const q=a/b;[a,b]=[b,a-q*b];[u,v]=[v,u-q*v]}if(a!==1n)throw Error('NOT_INVERTIBLE');return mod(u,n)}
export function orbitCapacity(depth=4){const n=addressCount(depth);return Object.freeze({orbits:String(2n*n),period:String(55n*n),total:String(110n*n*n)})}
export function orbitAt({depth=4,orbit=0,phaseClass=0,tick=0}={}){const n=addressCount(depth),k=bound(orbit,n),c=bound(phaseClass,2n),t=bound(tick,55n*n);return Object.freeze({schema:'OMEGA_PHASE_ORBIT_R1080',depth,orbit:String(k),phaseClass:Number(c),tick:String(t),outer:translate(0,37,t,depth),inner:translate(k,73,t,depth),relativePhase:Number(mod(7n*t+c,110n)),phaseDenominator:110,canonicalMutation:false})}
export function orbitIndex({depth=4,outer,inner,relativePhase}){const n=addressCount(depth),x=bound(outer,n),y=bound(inner,n),r=bound(relativePhase,110n),p=mod(x*BigInt(inverseStep(37,depth)),n),k=mod(y-73n*p,n),c=mod(r-7n*p,2n),q=mod((r-c)*inverse(7n,110n),110n),j=mod(((q-p)/2n)*inverse(n/2n,55n),55n);return orbitAt({depth,orbit:k,phaseClass:c,tick:p+n*j})}
export function laneOrbit(lane){const x=bound(lane,20736n);return orbitIndex({outer:x,inner:translate(x,73,x,4),relativePhase:mod(7n*x,110n)})}
export function replayLaneOrbit(packet,lane){const p=laneOrbit(lane);if(JSON.stringify(p)!==JSON.stringify(packet))throw Error('ORBIT_REPLAY_MISMATCH');return p}
export function orbitShard({depth=4,orbit=0,phaseClass=0,start=0,count=1}={}){const p=orbitAt({depth,orbit,phaseClass,tick:start}),s=BigInt(p.tick),m=integer(count);if(m<=0n||s+m>55n*addressCount(depth))throw Error('SHARD_RANGE');return Object.freeze({depth,orbit:p.orbit,phaseClass:p.phaseClass,start:p.tick,endExclusive:String(s+m),count:String(m),canonicalMutation:false})}
export function memoryStep(previous,{retention=972000,deposit=0}={}){for(const v of [previous,retention,deposit])if(!Number.isSafeInteger(v)||v<0||v>1000000)throw Error('WEIGHT_RANGE');return Math.min(1000000,Math.floor(previous*retention/1000000)+deposit)}

// Independent atomic context coordinates for the archived 36-element model.
// Address availability is not evidence of physical admissibility or computed responses.
export function atomicContextR1082(element,context){
 const z=bound(integer(element)-1n,36n),r=bound(context,20736n),j=mod(r-z,36n);
 return Object.freeze({schema:'OMEGA_ATOMIC_CONTEXT_R1082',element:Number(z+1n),context:Number(r),address:Number(z*20736n+r),domain:Number(r/1728n)+1,shell:Number(r/144n%12n)+1,phase:Number(r/12n%12n)+1,lens:Number(r%12n)+1,orbitClass:Number(j),recordAvailability:j===0n?'ARCHIVED_MODEL_ADDRESS':'UNCOMPUTED',canonicalMutation:false,physicalValidation:false});
}
export function atomicContextInverseR1082(address){const a=bound(address,746496n);return atomicContextR1082(a/20736n+1n,a%20736n)}
export function atomicContextMoveR1082(element,context,step){const p=atomicContextR1082(element,context);return atomicContextR1082(p.element,mod(BigInt(p.context)+integer(step),20736n))}
export function atomicContextAxisR1082(element,context,axis,step){
 const p=atomicContextR1082(element,context),weights=[1728n,144n,12n,1n];
 if(!Number.isInteger(axis)||axis<0||axis>3)throw Error('ATOMIC_AXIS_RANGE');
 const w=weights[axis],r=BigInt(p.context),old=r/w%12n;
 return atomicContextR1082(element,r+(mod(old+integer(step),12n)-old)*w)
}
export function atomicAdditiveInvestigationR1082(){
 const reference=atomicContextR1082(1,0);
 return [12,24,...Array.from({length:11},(_,i)=>i+1)].map((r,i)=>({reference,proposed:atomicContextR1082(1,r),coordinate:i<2?'phase':'lens',responseStatus:'UNCOMPUTED',scope:'ARCHIVED_ADDITIVE_DESIGN_ONLY'}));
}
