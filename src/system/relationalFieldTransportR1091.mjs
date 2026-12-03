import {hashBytes,hashText} from './portableSha256.mjs';
import {affinePathR1083,pathAddressesR1083} from '../sourceConceptionR1083.mjs';
export const RELATIONAL_FIELD_SIZE_R1091=20736;
export const RELATIONAL_GROUPS_R1091=Object.freeze([12,144,1728]);
const N=RELATIONAL_FIELD_SIZE_R1091,mod=x=>((x%N)+N)%N;
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const address=x=>Number.isSafeInteger(x)&&x>=0&&x<N;
// Immutable source, per-block prefix sums, O(N) build and O(N/B) transport.
// Prefixes are an index over retained source, not a compressed lossless representation.
export function compileRelationalFieldR1091(values,groupSize){
 if(!RELATIONAL_GROUPS_R1091.includes(groupSize)||!values||values.length!==N)throw Error('RELATIONAL_FIELD_SHAPE');
 const source=Float64Array.from(values),B=groupSize,G=N/B,prefix=new Float64Array(G*(B+1)),means=new Float64Array(G),bytes=new Uint8Array(N*8),dv=new DataView(bytes.buffer);
 let scale=1;
 for(let g=0;g<G;g++){
  const p=g*(B+1);
  for(let j=0;j<B;j++){const i=g*B+j,v=source[i];if(!finite(v))throw Error('RELATIONAL_FIELD_NONFINITE');dv.setFloat64(i*8,v,false);scale=Math.max(scale,Math.abs(v));prefix[p+j+1]=prefix[p+j]+v;if(!finite(prefix[p+j+1]))throw Error('RELATIONAL_FIELD_OVERFLOW')}
  means[g]=prefix[p+B]/B;
 }
 const sourceSha256=hashBytes(bytes),tolerance=64*Number.EPSILON*B*scale;
 if(!finite(tolerance))throw Error('RELATIONAL_FIELD_OVERFLOW');
 const head=(g,r)=>prefix[(g%G)*(B+1)+r];
 const shifted=(g,s)=>{if(!Number.isSafeInteger(g)||g<0||g>=G||!Number.isSafeInteger(s))throw Error('RELATIONAL_SHIFT_INVALID');const d=mod(s),q=Math.floor(d/B),r=d%B,h=(g+q)%G,correction=(head(h+1,r)-head(h,r))/B,mean=means[h]+correction;if(!finite(mean))throw Error('RELATIONAL_FIELD_OVERFLOW');return {parent:h,offset:r,parentMean:means[h],correction,mean}};
 const reduce=s=>Float64Array.from({length:G},(_,g)=>shifted(g,s).mean);
 const reference=(g,s)=>{let sum=0;const a=mod(g*B+mod(s));for(let j=0;j<B;j++)sum+=source[(a+j)%N];return sum/B};
 const verify=s=>{const out=reduce(s);let maxAbsError=0;for(let g=0;g<G;g++)maxAbsError=Math.max(maxAbsError,Math.abs(out[g]-reference(g,s)));return {groups:G,maxAbsError,tolerance,passed:finite(maxAbsError)&&maxAbsError<=tolerance}};
 const texture=(g,s)=>{const a=mod(g*B+mod(s));let mean=0,m2=0,min=Infinity,max=-Infinity;for(let j=0;j<B;j++){const v=source[(a+j)%N],delta=v-mean;mean+=delta/(j+1);m2+=delta*(v-mean);min=Math.min(min,v);max=Math.max(max,v)}const variance=m2/B;if(!finite(variance))throw Error('RELATIONAL_VARIANCE_OVERFLOW');return {mean,variance:Math.max(0,variance),min,max}};
 const receipt=({origin,actions,mapping=0,rho=.972,initial=0})=>{
  if(!address(origin)||!Array.isArray(actions)||actions.length>176||!finite(rho)||rho<=0||rho>1||!finite(initial))throw Error('RELATIONAL_PATH_INVALID');
  const addresses=pathAddressesR1083(origin,mapping,actions),g=Math.floor(origin/B),observations=addresses.slice(1).map(a=>source[a]),history=affinePathR1083(observations,rho,initial);
  let recovered=history.final;for(let j=observations.length-1;j>=0;j--)recovered=(recovered-observations[j])/rho;
  const recoveryError=Math.abs(recovered-initial);if(![history.A,history.B,history.final,history.residual,recovered,recoveryError].every(finite))throw Error('RELATIONAL_HISTORY_OVERFLOW');
  const historyTolerance=128*Number.EPSILON*Math.max(1,Math.abs(initial),Math.abs(history.final),scale)*Math.max(1,observations.length)/history.A;
  const shifts=addresses.map(a=>mod(a-origin)),unique=[...new Set(shifts)],audits=unique.map(s=>({shift:s,...verify(s)})),last=shifts.at(-1),frames=addresses.map((a,i)=>({address:a,shift:shifts[i],value:source[a],...shifted(g,shifts[i])}));
  const body={schema:'OMEGA_RELATIONAL_FIELD_TRANSPORT_R1091',sourceSha256,sourceCount:N,groupSize:B,origin,actions:[...actions],mapping,rho,initial,frames,audits,textureBefore:texture(g,0),textureAfter:texture(g,last),history:{...history,recovered,recoveryError,tolerance:historyTolerance,passed:finite(historyTolerance)&&recoveryError<=historyTolerance},addressClosed:addresses.at(-1)===origin,passed:audits.every(a=>a.passed)&&finite(historyTolerance)&&recoveryError<=historyTolerance,canonicalMutation:false,authority:'FORMAL_SOURCE_FIELD_TRANSPORT_NOT_PHYSICAL_OR_CANON_ADMISSION'};
  return {...body,receiptSha256:hashText(JSON.stringify(body))};
 };
 const replay=raw=>{const expected=receipt(raw??{});if(JSON.stringify(expected)!==JSON.stringify(raw))throw Error('RELATIONAL_RECEIPT_MISMATCH');return expected};
 return Object.freeze({sourceSha256,groupSize:B,count:N,groups:G,reduce,verify,receipt,replay});
}
