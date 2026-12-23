/**
 * Additive, explicitly scoped Mode 188 geometric reconciliation.
 * Not a replacement for any historical workbook gate or a physical proof.
 * Each observation is a 2-D ellipse (center, positive definite shape tensor)
 * of the SAME declared feature, viewed through a supplied invertible affine
 * frame. The tensor stores squared semi-axis lengths in its declared frame.
 * Shell paths are contextual ancestry, not chronological time or dimensions.
 */
export type Vec2=readonly [number,number];
export type Mat2=readonly [number,number,number,number];
export type LensObservation={
  identity:string; epoch:string; rootShell:string; shellPath:readonly string[];
  lens:string; source:string;
  frame:{matrix:Mat2; offset:Vec2; stationary:boolean};
  center:Vec2; tensor:Mat2; motion?:Vec2;
};
type Normalized={identity:string;epoch:string;rootShell:string;shellPath:string[];lens:string;source:string;frame:LensObservation['frame'];center:Vec2;tensor:Mat2;motion:Vec2|null};
export type LensReconciliation={
  status:'NOT_PROVIDED'|'UNRESOLVED'|'CONTRADICTION'|'CONSISTENT_WITHIN_DECLARED_MODEL';
  reason:string; normalized:Normalized[]; maxResidual:number|null;
  motionStatus:'NOT_OBSERVED'|'UNRESOLVED'|'CONTRADICTION'|'CONSISTENT_WITHIN_DECLARED_MODEL';
  physicalProof:false; fullCanonProof:false;
};
const finite=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x);
const named=(x:unknown):x is string=>typeof x==='string'&&x.trim().length>0;
const vec=(x:unknown):x is Vec2=>Array.isArray(x)&&x.length===2&&x.every(finite);
const mat=(x:unknown):x is Mat2=>Array.isArray(x)&&x.length===4&&x.every(finite);
const mul=(a:Mat2,b:Mat2):Mat2=>[a[0]*b[0]+a[1]*b[2],a[0]*b[1]+a[1]*b[3],a[2]*b[0]+a[3]*b[2],a[2]*b[1]+a[3]*b[3]];
const transpose=(a:Mat2):Mat2=>[a[0],a[2],a[1],a[3]];
const mv=(a:Mat2,v:Vec2):Vec2=>[a[0]*v[0]+a[1]*v[1],a[2]*v[0]+a[3]*v[1]];
function inverse(a:Mat2):Mat2|null{
 const scale=Math.max(...a.map(Math.abs));
 if(!finite(scale)||scale===0)return null;
 const [p,q,r,s]=a.map(x=>x/scale);
 const d=p*s-q*r;
 // Reject severely ill-conditioned frames. Do not invent an inverse.
 if(!finite(d)||Math.abs(d)<1e-10)return null;
 const b:Mat2=[s/d/scale,-q/d/scale,-r/d/scale,p/d/scale];
 return b.every(finite)?b:null;
}
function spd(a:Mat2){
 const scale=Math.max(...a.map(Math.abs));
 if(!finite(scale)||scale===0)return false;
 const [p,q,r,s]=a.map(x=>x/scale);
 return Math.abs(q-r)<=1e-10&&p>0&&s>0&&p*s-q*r>1e-12;
}
const rel=(a:readonly number[],b:readonly number[])=>Math.max(...a.map((x,i)=>Math.abs(x-b[i])/Math.max(1,Math.abs(x),Math.abs(b[i]))));
function normalize(raw:unknown):Normalized|null{
 if(!raw||typeof raw!=='object')return null;
 const x=raw as Partial<LensObservation>;
 if(!named(x.identity)||!named(x.epoch)||!named(x.rootShell)||!named(x.lens)||!named(x.source)||
    !Array.isArray(x.shellPath)||x.shellPath.length<1||!x.shellPath.every(named)||
    x.shellPath[0]!==x.rootShell||new Set(x.shellPath).size!==x.shellPath.length||
    !x.frame||!mat(x.frame.matrix)||!vec(x.frame.offset)||typeof x.frame.stationary!=='boolean'||
    !vec(x.center)||!mat(x.tensor)||!spd(x.tensor)||(x.motion!==undefined&&!vec(x.motion)))return null;
 const inv=inverse(x.frame.matrix);if(!inv)return null;
 const center=mv(inv,[x.center[0]-x.frame.offset[0],x.center[1]-x.frame.offset[1]]);
 const tensor=mul(mul(inv,x.tensor),transpose(inv));
 // A moving observer needs a time-dependent frame derivative; do not treat
 // its velocity as intrinsic velocity. Stationary frames preserve sign.
 const motion=x.motion&&x.frame.stationary?mv(inv,x.motion):null;
 if(!center.every(finite)||!tensor.every(finite)||!spd(tensor)||(motion&&!motion.every(finite)))return null;
 return{identity:x.identity,epoch:x.epoch,rootShell:x.rootShell,shellPath:[...x.shellPath],lens:x.lens,source:x.source,
   frame:{matrix:[...x.frame.matrix],offset:[...x.frame.offset],stationary:x.frame.stationary},center,tensor,motion};
}
export function reconcileMode188Lenses(observations?:unknown,tolerance=1e-8):LensReconciliation{
 const normalized:Normalized[]=[];
 const result=(status:LensReconciliation['status'],reason:string,maxResidual:number|null=null,motionStatus:LensReconciliation['motionStatus']='NOT_OBSERVED'):LensReconciliation=>
   ({status,reason,normalized,maxResidual,motionStatus,physicalProof:false,fullCanonProof:false});
 if(observations===undefined||observations===null)return result('NOT_PROVIDED','No explicit geometric observations supplied.');
 if(!finite(tolerance)||tolerance<=0||tolerance>1e-4||!Array.isArray(observations)||observations.length<2||observations.length>256)
   return result('UNRESOLVED','Need 2–256 observations and a bounded positive tolerance.');
 for(const raw of observations){const n=normalize(raw);if(!n)return result('UNRESOLVED','Malformed, non-invertible, or ill-conditioned observation.');normalized.push(n)}
 const anchor=normalized[0];
 const observedMotion=observations.some(x=>x?.motion!==undefined);
 const motionComplete=normalized.every(x=>x.motion!==null);
 if(normalized.some(x=>x.identity!==anchor.identity||x.epoch!==anchor.epoch||x.rootShell!==anchor.rootShell))
   return result('UNRESOLVED','Different identity, epoch, or containing root; no equivalence assumed.',null,observedMotion?'UNRESOLVED':'NOT_OBSERVED');
 // Same named shell must have the same declared parent throughout the set.
 const parents=new Map<string,string|null>();
 for(const x of normalized)for(let i=0;i<x.shellPath.length;i++){
   const id=x.shellPath[i],parent=i===0?null:x.shellPath[i-1];
   if(parents.has(id)&&parents.get(id)!==parent)return result('CONTRADICTION','Conflicting shell ancestry.');
   parents.set(id,parent);
 }
 if(new Set(normalized.map(x=>x.lens)).size<2||!normalized.some(x=>rel(x.frame.matrix,anchor.frame.matrix)>tolerance||rel(x.frame.offset,anchor.frame.offset)>tolerance))
   return result('UNRESOLVED','Repeated view does not independently reconcile distinct frames.',null,observedMotion?'UNRESOLVED':'NOT_OBSERVED');
 let residual=0,motionResidual=0;
 for(const x of normalized){residual=Math.max(residual,rel(x.center,anchor.center),rel(x.tensor,anchor.tensor));
   if(motionComplete)motionResidual=Math.max(motionResidual,rel(x.motion!,anchor.motion!))}
 const motionStatus=motionComplete?(motionResidual<=tolerance?'CONSISTENT_WITHIN_DECLARED_MODEL':'CONTRADICTION'):observedMotion?'UNRESOLVED':'NOT_OBSERVED';
 if(residual>tolerance||motionStatus==='CONTRADICTION')return result('CONTRADICTION','Declared views disagree after transformation into their common frame.',Math.max(residual,motionResidual),motionStatus);
 if(motionStatus==='UNRESOLVED')return result('UNRESOLVED','Geometry reconciles; signed motion lacks compatible stationary frames.',residual,motionStatus);
 return result('CONSISTENT_WITHIN_DECLARED_MODEL','Declared conic geometry agrees after frame reconciliation; shell contexts and signed motion are retained.',Math.max(residual,motionResidual),motionStatus);
}

/** Read-only workspace import. The selected address is contextual; it does not
 * make imported observations historically authenticated or change Canon state. */
export function readMode188LensPackage(input:unknown,address:number):unknown[]{
 if(!Number.isSafeInteger(address)||address<0||address>=20736||!input||typeof input!=='object')throw new Error('Invalid selected Atlas address or input.');
 const x=input as {schema?:unknown;address?:unknown;observations?:unknown};
 if(x.schema!=='GATEWAY_MODE188_LENS_OBSERVATIONS_V1'||x.address!==address||!Array.isArray(x.observations)||x.observations.length<2||x.observations.length>256)throw new Error('Require matching selected address, schema, and 2–256 lens observations.');
 return x.observations;
}
