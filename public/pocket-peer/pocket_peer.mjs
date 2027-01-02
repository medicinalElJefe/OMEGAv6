// Gateway Pocket peer transport candidate; no relay, no router mutation.
const te=new TextEncoder(),td=new TextDecoder();
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const id=x=>typeof x==="string"&&/^[a-f0-9]{32}$/.test(x);
const kinds=new Set(["offer","answer"]);
const MAX=49152, LIFE=300000;
function assert(x,m){if(!x)throw Error(m)}
export function freshId(){return hex(crypto.getRandomValues(new Uint8Array(16)))}
export function keySeed(){return crypto.getRandomValues(new Uint8Array(32))}
export class SignalSession {
 constructor(sid,secret,role,clock=()=>Date.now()){
  assert(id(sid)&&secret instanceof Uint8Array&&secret.length===32&&["pc","phone"].includes(role),"identity");
  this.sid=sid;this.role=role;this.clock=clock;this.sent=false;this.received=false;this.opening=false;
  this.key=crypto.subtle.importKey("raw",secret,"AES-GCM",false,["encrypt","decrypt"]);
 }
 async seal(desc){
  let kind=this.role==="pc"?"offer":"answer";
  assert(!this.sent&&desc.type===kind&&typeof desc.sdp==="string"&&desc.sdp.length<=MAX&&/a=fingerprint:sha-256 /i.test(desc.sdp),"signal-scope");
  this.sent=true; // Reserve one outbound role before awaiting crypto; fail closed on uncertainty.
  let now=this.clock(), header={v:1,sid:this.sid,kind,from:this.role,ts:now};
  let iv=crypto.getRandomValues(new Uint8Array(12));let ct=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:te.encode(JSON.stringify(header))},await this.key,te.encode(desc.sdp));
  return {...header,iv:b64(iv),ct:b64(ct)};
 }
 async open(env){
  assert(!this.received&&!this.opening&&env&&Object.keys(env).sort().join(",")==="ct,from,iv,kind,sid,ts,v","signal-shape");
  let {v,sid,kind,from,ts,iv,ct}=env,other=this.role==="pc"?"phone":"pc";
  assert(v===1&&sid===this.sid&&from===other&&kinds.has(kind)&&kind===(other==="pc"?"offer":"answer")&&Number.isSafeInteger(ts)&&Math.abs(this.clock()-ts)<=LIFE,"signal-context");
  assert(typeof ct==="string"&&ct.length<=70000&&typeof iv==="string"&&iv.length===16,"signal-size");
  this.opening=true;
  try {
  let head={v,sid,kind,from,ts},raw=await crypto.subtle.decrypt({name:"AES-GCM",iv:un64(iv),additionalData:te.encode(JSON.stringify(head))},await this.key,un64(ct)),sdp=td.decode(raw);
  assert(sdp.length<=MAX&&/a=fingerprint:sha-256 /i.test(sdp),"signal-payload");
  this.received=true;return {type:kind,sdp};
  }finally{this.opening=false}
 }
}
export function directPeer(){return new RTCPeerConnection({iceServers:[],iceTransportPolicy:"all",bundlePolicy:"max-bundle"})}
export async function gathered(pc){
 if(pc.iceGatheringState==="complete")return;
 await new Promise((resolve,reject)=>{let timer=setTimeout(()=>{pc.removeEventListener("icegatheringstatechange",change);reject(Error("gather-held"))},15000);
 function change(){if(pc.iceGatheringState==="complete"){clearTimeout(timer);pc.removeEventListener("icegatheringstatechange",change);resolve()}}pc.addEventListener("icegatheringstatechange",change);change()});
}
export async function verifiedPath(pc){
 let stats=await pc.getStats(), t=[...stats.values()].find(x=>x.type==="transport"&&x.selectedCandidatePairId), pair=t&&stats.get(t.selectedCandidatePairId),l=pair&&stats.get(pair.localCandidateId),r=pair&&stats.get(pair.remoteCandidateId);
 if(pc.connectionState!=="connected"||t?.dtlsState!=="connected"||pair?.state!=="succeeded"||!l||!r)return {state:"HELD"};
 if(l.candidateType==="relay"||r.candidateType==="relay")return {state:"RELAY_NOT_APPROVED"};
 if(!["host","srflx","prflx"].includes(l.candidateType)||!["host","srflx","prflx"].includes(r.candidateType))return {state:"HELD"};
 return {state:"DIRECT_VERIFIED",dtls:t.dtlsState,localType:l.candidateType,remoteType:r.candidateType,protocol:l.protocol,bytesSent:pair.bytesSent,bytesReceived:pair.bytesReceived};
}
export function validateRequest(raw){
 assert(typeof raw==="string"&&raw.length<=384,"message-size");
 let j=JSON.parse(raw);assert(j&&Object.keys(j).sort().join(",")==="id,op"&&id(j.id)&&["CAPABILITIES","GATEWAY_LOCAL_STATUS","GATEWAY_STUDIO_STATUS","HUB_STATUS","ENGINEERING_MEMORY_STATUS"].includes(j.op),"operation-held");return j;
}

export function validateWorkspaceRequest(raw){assert(typeof raw==="string"&&raw.length<=384,"message-size");let j=JSON.parse(raw);assert(j&&Object.keys(j).sort().join(",")==="action,id,op"&&["submit","poll"].includes(j.action),"action-held");validateRequest(JSON.stringify({id:j.id,op:j.op}));return j}
