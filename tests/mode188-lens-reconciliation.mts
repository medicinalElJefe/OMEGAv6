import assert from 'node:assert/strict';
import {reconcileMode188Lenses,readMode188LensPackage,type LensObservation,type Mat2,type Vec2} from '../src/mode188LensReconciliation.ts';
import {computeLensScore} from '../src/lensCalculus.ts';
import {evaluateMode188DriveRuntimeR311} from '../src/mode188DriveRuntimeR311.ts';
import {unifiedFromRecord,blendUnified} from '../src/unifiedCalculus.ts';
import {dimensionalRelativityTemporal} from '../src/dimensionalRelativityRuntime.ts';
const make=(lens:string,frame:Mat2,offset:Vec2,center:Vec2,tensor:Mat2,motion?:Vec2,shellPath=['world','region']):LensObservation=>({identity:'feature-1',epoch:'t0',rootShell:'world',shellPath,lens,source:'synthetic-control',frame:{matrix:frame,offset,stationary:true},center,tensor,motion});
const a=make('circle',[1,0,0,1],[0,0],[0,0],[4,0,0,4],[3,-2]);
const b=make('oval',[1,.3,0,.5],[4,6],[4,6],[4.36,.6,.6,1],[2.4,-1],['world','region','local']);
assert.equal(reconcileMode188Lenses([a,b]).status,'CONSISTENT_WITHIN_DECLARED_MODEL');
assert.equal(reconcileMode188Lenses([a,b]).motionStatus,'CONSISTENT_WITHIN_DECLARED_MODEL');
assert.equal(reconcileMode188Lenses([a,{...b,motion:[-2.4,1]}]).status,'CONTRADICTION');
assert.equal(reconcileMode188Lenses([a,{...b,tensor:[4.36,.6,.6,2]}]).status,'CONTRADICTION');
assert.equal(reconcileMode188Lenses([a,{...b,identity:'other'}]).status,'UNRESOLVED');
assert.equal(reconcileMode188Lenses([a,{...b,epoch:'t1'}]).status,'UNRESOLVED');
assert.equal(reconcileMode188Lenses([a,{...b,shellPath:['world','other','region']}]).status,'CONTRADICTION');
assert.equal(reconcileMode188Lenses([a,{...b,frame:{...b.frame,matrix:[1,0,0,0]}}]).status,'UNRESOLVED');
assert.equal(reconcileMode188Lenses([a,{...b,frame:{...b.frame,stationary:false}}]).motionStatus,'UNRESOLVED');
assert.equal(reconcileMode188Lenses([a,a]).status,'UNRESOLVED');
assert.equal(reconcileMode188Lenses().status,'NOT_PROVIDED');
assert.equal(reconcileMode188Lenses(readMode188LensPackage({schema:'GATEWAY_MODE188_LENS_OBSERVATIONS_V1',address:0,observations:[a,b]},0)).status,'CONSISTENT_WITHIN_DECLARED_MODEL');
assert.throws(()=>readMode188LensPackage({schema:'GATEWAY_MODE188_LENS_OBSERVATIONS_V1',address:1,observations:[a,b]},0));
const input={C:1,Phi:1,q:0,Lambda:0,scar:0,evidence:1,rsc:0,geometry:1,motion:1,symmetry:1,forecast:1,route:0,gate:1,drive:1,velocity:1,acceleration:1};
assert.equal(computeLensScore('WATER',input),0);
assert.equal(computeLensScore('PROOF',{...input,rsc:1,gate:0}),0);
assert.equal(computeLensScore('RELATIVITY',input),computeLensScore('RELATIVITY',{...input,velocity:-1,acceleration:-1})); // explicitly unsigned visual salience, never used as motion truth
const r={metrics:{continuity:.9,burden:.1,contradiction:.05},coordinates:{d:0,p:0,r:0}};
assert.equal(evaluateMode188DriveRuntimeR311(r).geometricReconciliation.status,'NOT_PROVIDED');
assert.equal(evaluateMode188DriveRuntimeR311(r,[a,b]).geometricReconciliation.status,'CONSISTENT_WITHIN_DECLARED_MODEL');
assert.equal(evaluateMode188DriveRuntimeR311(r,[a,b]).decision,evaluateMode188DriveRuntimeR311(r).decision);
assert.equal(evaluateMode188DriveRuntimeR311({...r,mode188LensObservations:[a,b]}).geometricReconciliation.status,'CONSISTENT_WITHIN_DECLARED_MODEL');
assert.equal(evaluateMode188DriveRuntimeR311({...r,mode188LensObservations:[a,{...b,motion:[-2.4,1]}]}).geometricReconciliation.status,'CONTRADICTION');
assert.equal(unifiedFromRecord(r).triangulationAuthority,'NOT_EVALUATED_RSC_VISUAL_PROXY');
assert.equal(blendUnified(unifiedFromRecord(r),unifiedFromRecord(r),.5).triangulationAuthority,'NOT_EVALUATED_RSC_VISUAL_PROXY');
assert.equal(dimensionalRelativityTemporal(r).shellIndexAuthority,'HISTORICAL_REGULATION_DERIVED_TEMPORAL_INDEX_NOT_SHELL_ANCESTRY');
let cases=0,contradictions=0,max=0,gateParity=0;
for(let d=0;d<12;d++)for(let p=0;p<12;p++)for(let r0=0;r0<12;r0++)for(let l=0;l<12;l++){
 // Independent analytic projected 2D ellipse: columns of affine scaled rotation.
 const angle=(d*12+p)*Math.PI/72,cs=Math.cos(angle),sn=Math.sin(angle),sx=1+.1*r0,sy=.2+.07*l,shapeRadius=1+.05*(p+d);
 const M:Mat2=[sx*cs,-sy*sn,sx*sn,sy*cs],R=shapeRadius**2;
 const tensor:Mat2=[R*(sx*sx*cs*cs+sy*sy*sn*sn),R*(sx*sx-sy*sy)*cs*sn,R*(sx*sx-sy*sy)*cs*sn,R*(sx*sx*sn*sn+sy*sy*cs*cs)];
 const offset:Vec2=[d-p,l-r0],motion:Vec2=[2*M[0]-M[1],2*M[2]-M[3]];
 const A=make('whole',[1,0,0,1],[0,0],[0,0],[R,0,0,R],[2,-1]);
 const B=make('relative',M,offset,offset,tensor,motion,['world','region','local']);
 const z=reconcileMode188Lenses([A,B]);
 // Truly identical frame is correctly insufficient; ensure independent translation for that case.
 if(z.status==='UNRESOLVED'){const B2={...B,frame:{...B.frame,offset:[offset[0]+1,offset[1]] as Vec2},center:[offset[0]+1,offset[1]] as Vec2};assert.equal(reconcileMode188Lenses([A,B2]).status,'CONSISTENT_WITHIN_DECLARED_MODEL')}
 else assert.equal(z.status,'CONSISTENT_WITHIN_DECLARED_MODEL');
 max=Math.max(max,z.maxResidual??0);cases++;
 const bad={...B,tensor:[tensor[0]*1.1,tensor[1],tensor[2],tensor[3]] as Mat2};
 if(reconcileMode188Lenses([A,bad]).status==='CONTRADICTION')contradictions++;
 const input2={...input,C:(d+1)/12,Phi:(p+1)/12,rsc:r0/11,route:l/11,scar:.11,q:.23,Lambda:.34};
 const expected=input2.C*input2.Phi*input2.rsc*(1-input2.route)/(1+input2.Lambda+input2.q+input2.scar);
 assert.equal(computeLensScore('WATER',input2),expected);
 const C=(p+1)/12,Lambda=(r0+1)/12,q=l/11,ratio=C/(Lambda+q+.35*Lambda*q+.05),domain=d+1;
 const predicted=ratio>=1.05&&domain!==10&&domain!==11?'STAY':ratio<.75||(domain===11&&q>.5)?'ESCALATE':'TURN';
 const checked=evaluateMode188DriveRuntimeR311({metrics:{continuity:C,burden:Lambda,contradiction:q},coordinates:{d}});
 assert.equal(checked.decision,predicted);assert.equal(checked.geometricReconciliation.status,'NOT_PROVIDED');gateParity++;
}
assert.equal(cases,20736);
assert.equal(contradictions,cases);
console.log(JSON.stringify({cases,contradictions,maxResidual:max,waterParity:cases,gateParity,workbookDecisionUnchanged:true,scope:'synthetic declared-frame conics only; no physical or full Canon proof'}));
