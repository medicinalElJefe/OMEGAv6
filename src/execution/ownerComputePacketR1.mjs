// Portable owner portal proof. No network, canonical admission, or execution authority.
// Independently derive R902 by multinomial expansion rather than repeated transitions.
export const OWNER_COMPUTE_PACKET = 'OMEGA_OWNER_COMPUTE_PACKET_R1';
export const OWNER_COMPUTE_MAX_BYTES = 65536;
const D=20736, MAX_MASS=10**15;
const H64=/^[0-9a-f]{64}$/, H32=/^[0-9a-f]{32}$/;
const encoder=new TextEncoder();
const fail=(reason)=>{throw Error(reason)};
const check=(condition,reason)=>{if(!condition)fail(reason)};
const object=(v)=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const keys=(v,k)=>object(v)&&Object.keys(v).sort().join('|')===k.slice().sort().join('|');
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
export function canonicalOwnerJSON(v){
 if(Array.isArray(v))return '['+v.map(canonicalOwnerJSON).join(',')+']';
 if(object(v))return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonicalOwnerJSON(v[k])).join(',')+'}';
 return JSON.stringify(v);
}
export async function ownerSha256(text){
 check(globalThis.crypto?.subtle,'SHA-256 unavailable in this browser context');
 const bytes=await globalThis.crypto.subtle.digest('SHA-256',encoder.encode(text));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
const fact=[1n,1n,2n,6n,24n,120n,720n,5040n,40320n];
const move=(v,axis,n)=>{const p=12**axis,d=Math.floor(v/p)%12;return v+(((d+n)%12)-d)*p};
export function validateOwnerTensor(input){
 check(keys(input,['seeds','steps','cell_axis','lane_axis']),'Tensor argument schema invalid');
 check(integer(input.steps,0,8)&&integer(input.cell_axis,0,3)&&integer(input.lane_axis,0,3),'Tensor step or axis bound invalid');
 check(Array.isArray(input.seeds)&&input.seeds.length>=1&&input.seeds.length<=128,'Tensor seed count invalid');
 let total=0;
 for(const s of input.seeds){
  check(keys(s,['cell','lane','mass'])&&integer(s.cell,0,D-1)&&integer(s.lane,0,D-1)&&integer(s.mass,1,MAX_MASS)&&s.mass%(4**input.steps)===0,'Tensor seed address or mass invalid');
  total+=s.mass;check(total<=MAX_MASS,'Tensor total mass exceeds bound');
 }
 return total;
}
function expand(input,steps){
 const state=new Map();
 for(const {cell,lane,mass} of input.seeds){
  for(let x=0;x<=steps;x++)for(let y=0;y<=steps-x;y++){
   const z=steps-x-y;
   const m=(BigInt(mass)/4n**BigInt(steps))*(fact[steps]/(fact[x]*fact[y]*fact[z]))*2n**BigInt(z);
   const c=move(cell,input.cell_axis,x),l=move(lane,input.lane_axis,y),key=c*D+l;
   state.set(key,(state.get(key)||0n)+m);
  }
 }
 return [...state].sort((a,b)=>a[0]-b[0]).map(([key,mass])=>({cell:Math.floor(key/D),lane:key%D,mass:Number(mass)}));
}
export async function deriveOwnerTensor(input){
 const total=validateOwnerTensor(input),rows=expand(input,input.steps);
 const audit=Array.from({length:input.steps},(_,i)=>({step:i+1,activeComponents:expand(input,i+1).length,totalMass:total}));
 const actual=rows.reduce((n,r)=>n+r.mass,0);
 check(actual===total,'Independent reference failed conservation');
 return {schema:'OMEGA_IMPLICIT_CELL_LANE_TENSOR_R902',state:'DETERMINISTIC_SPARSE_TENSOR_EXECUTED',cellCount:D,lanesPerCell:D,implicitComponents:D*D,denseTensorAllocated:false,independentAiModelsTrained:false,steps:input.steps,cellAxis:input.cell_axis,laneAxis:input.lane_axis,seedCount:input.seeds.length,activeComponents:rows.length,activeCells:new Set(rows.map(r=>r.cell)).size,totalMassBefore:total,totalMassAfter:actual,conservationExact:true,fullStateSha256:await ownerSha256(rows.map(r=>r.cell+':'+r.lane+':'+r.mass+'\n').join('')),preview:rows.slice(0,32),previewTruncated:rows.length>32,audit,physicalPcAccepted:false,gpuComputeProven:false,empiricalTruthProven:false};
}
export function makeOwnerTensorRequest(input,id){
 validateOwnerTensor(input);check(typeof id==='string'&&H32.test(id),'Invalid request ID');
 const raw=JSON.stringify({schema:'OMEGA_OWNER_PORTAL_R1',id,operation:'HUB_TENSOR_STEP',input});
 check(encoder.encode(raw).length<=16000,'Request exceeds portal limit');
 return raw;
}
export async function verifyOwnerComputePacket(text){
 check(typeof text==='string'&&encoder.encode(text).length<=OWNER_COMPUTE_MAX_BYTES,'Portable packet exceeds limit');
 const p=JSON.parse(text);
 check(keys(p,['schema','requestText','receiptText'])&&p.schema===OWNER_COMPUTE_PACKET&&typeof p.requestText==='string'&&typeof p.receiptText==='string','Portable packet schema invalid');
 check(encoder.encode(p.requestText).length<=16000&&encoder.encode(p.receiptText).length<=16000,'Raw request or return exceeds limit');
 const q=JSON.parse(p.requestText),r=JSON.parse(p.receiptText);
 check(keys(q,['schema','id','operation','input'])&&q.schema==='OMEGA_OWNER_PORTAL_R1'&&typeof q.id==='string'&&H32.test(q.id)&&q.operation==='HUB_TENSOR_STEP','Request identity invalid');
 check(keys(r,['schema','id','request_sha256','operation','state','elapsed_ns','result','canonical_mutation','external_action'])&&r.schema==='OMEGA_OWNER_PORTAL_RETURN_R1'&&r.id===q.id&&r.operation===q.operation&&r.state==='COMPLETED'&&r.canonical_mutation===false&&r.external_action===false&&integer(r.elapsed_ns,0,Number.MAX_SAFE_INTEGER),'Return identity or scope invalid');
 check(typeof r.request_sha256==='string'&&H64.test(r.request_sha256)&&await ownerSha256(p.requestText)===r.request_sha256,'Exact request byte digest mismatch');
 const h=r.result;
 check(keys(h,['state','hubJobId','hubResultSha256','result','replay','canonicalMutation','physicalPcAccepted','gpuComputeProven'])&&h.state==='HUB_TENSOR_REPLAY_MATCH'&&typeof h.hubJobId==='string'&&H32.test(h.hubJobId)&&typeof h.hubResultSha256==='string'&&H64.test(h.hubResultSha256)&&h.canonicalMutation===false&&h.physicalPcAccepted===false&&h.gpuComputeProven===false,'Hub return scope invalid');
 check(keys(h.replay,['expected','observed'])&&h.replay.expected===h.hubResultSha256&&h.replay.observed===h.hubResultSha256,'Reported native replay mismatch');
 const expected=await deriveOwnerTensor(q.input);
 check(canonicalOwnerJSON(h.result)===canonicalOwnerJSON(expected),'Independent full computational replay mismatch');
 check(await ownerSha256(canonicalOwnerJSON(h.result))===h.hubResultSha256,'Hub result digest mismatch');
 return {state:'INDEPENDENT_COMPUTATIONAL_REPLAY_MATCH',requestId:q.id,hubJobId:h.hubJobId,requestSha256:r.request_sha256,resultSha256:h.hubResultSha256,elapsedNs:r.elapsed_ns,input:q.input,tensor:expected,authenticatedOrigin:false,canonicalMutation:false,gpuComputeProven:false};
}

/** Evidence-bound successor proposal. The parent remains exact, immutable bytes.
 * No authorization, dispatch, receipt or authenticated origin is conferred.
 */
export const OWNER_SUCCESSOR_PLAN='OMEGA_OWNER_COMPUTE_SUCCESSOR_R1';
export const OWNER_SUCCESSOR_MAX_BYTES=131072;
export async function prepareOwnerSuccessor(parentPacketText,input,id){
 const parent=await verifyOwnerComputePacket(parentPacketText);
 const requestText=makeOwnerTensorRequest(input,id);
 check(id!==parent.requestId,'Successor must have a new request identity');
 const expected=await deriveOwnerTensor(input);
 const plan={schema:OWNER_SUCCESSOR_PLAN,parentPacketText,parentPacketSha256:await ownerSha256(parentPacketText),
  parentRequestId:parent.requestId,parentResultSha256:parent.resultSha256,
  requestText,requestSha256:await ownerSha256(requestText),
  expectedResultSha256:await ownerSha256(canonicalOwnerJSON(expected)),
  expectedFullStateSha256:expected.fullStateSha256,
  state:'PROPOSED_NOT_DISPATCHED',authenticatedOrigin:false,canonicalMutation:false};
 const text=JSON.stringify(plan);
 check(encoder.encode(text).length<=OWNER_SUCCESSOR_MAX_BYTES,'Successor plan exceeds limit');
 return text;
}
export async function verifyOwnerSuccessor(text){
 check(typeof text==='string'&&encoder.encode(text).length<=OWNER_SUCCESSOR_MAX_BYTES,'Successor plan exceeds limit');
 const p=JSON.parse(text);
 check(object(p)&&p.schema===OWNER_SUCCESSOR_PLAN&&typeof p.parentPacketText==='string'&&typeof p.requestText==='string','Successor schema invalid');
 const q=JSON.parse(p.requestText);
 check(object(q)&&q.operation==='HUB_TENSOR_STEP','Successor operation invalid');
 const expected=JSON.parse(await prepareOwnerSuccessor(p.parentPacketText,q.input,q.id));
 check(canonicalOwnerJSON(p)===canonicalOwnerJSON(expected),'Successor evidence or prediction mismatch');
 return {state:'SUCCESSOR_PROPOSAL_VERIFIED_NOT_DISPATCHED',parentRequestId:p.parentRequestId,
  requestId:q.id,requestText:p.requestText,expectedResultSha256:p.expectedResultSha256,
  expectedFullStateSha256:p.expectedFullStateSha256,authenticatedOrigin:false,canonicalMutation:false};
}
/** Verify a separate completed return against the precommitted successor. */
export async function closeOwnerSuccessor(planText,childPacketText){
 const plan=await verifyOwnerSuccessor(planText),child=await verifyOwnerComputePacket(childPacketText);
 const packet=JSON.parse(childPacketText);
 check(packet.requestText===plan.requestText&&child.requestId===plan.requestId,'Successor request bytes mismatch');
 check(child.resultSha256===plan.expectedResultSha256&&child.tensor.fullStateSha256===plan.expectedFullStateSha256,'Successor predicted result mismatch');
 return {state:'SUCCESSOR_COMPUTATIONAL_CONTINUITY_MATCH',parentRequestId:plan.parentRequestId,
  requestId:child.requestId,childResultSha256:child.resultSha256,
  authenticatedOrigin:false,canonicalMutation:false};
}
