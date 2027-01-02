import {SignalSession, freshId, gathered, validateRequest, verifiedPath} from "./pocket_peer.mjs";
const $=s=>document.querySelector(s),state=s=>$("#state").textContent=s,result=s=>$("#result").textContent=s,buttons=[...document.querySelectorAll("[data-op]")];
const enable=v=>buttons.forEach(b=>b.disabled=!v),checkpoint="gateway-pocket-remote-v1";
let pair=null,peer=null,channel=null,ready=false,pending=null,clock=0,storageOK=true;
const ice={iceServers:[{urls:"stun:stun.cloudflare.com:3478"}],iceTransportPolicy:"all",bundlePolicy:"max-bundle"};
function parseFragment(){
 let txt=location.hash.slice(1);history.replaceState(null,"",location.pathname);
 if(!txt)return null;
 let x=JSON.parse(atob(txt.replaceAll("-","+").replaceAll("_","/")));
 if(!x||Object.keys(x).sort().join(",")!=="key,sid,token"||!/^[a-f0-9]{32}$/.test(x.sid)||!/^[a-f0-9]{64}$/.test(x.token)||typeof x.key!=="string")throw Error("pair");
 let seed=Uint8Array.from(atob(x.key),c=>c.charCodeAt(0));if(seed.length!==32)throw Error("key");return {sid:x.sid,token:x.token,seed};
}
try{pair=parseFragment();let saved=sessionStorage.getItem(checkpoint);if(saved)pending=validateRequest(saved);sessionStorage.setItem("pocket-storage-check","1");sessionStorage.removeItem("pocket-storage-check")}catch{storageOK=false;pair=null}
function stop(msg){clock++;ready=false;peer?.close();peer=null;channel=null;if(pair?.seed)pair.seed.fill(0);pair=null;$("#tools").hidden=$("#disconnect").hidden=$("#connect").hidden=true;state(msg);if(pending)result("Previous request held; reconnect and check its exact receipt.")}
async function rpc(j){
 const r=await fetch("/api/pocket/discovery",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(j),cache:"no-store",referrerPolicy:"no-referrer",credentials:"omit"});
 if(!r.ok)throw Error("discovery-held");return r.json();
}
async function start(){
 if(!pair||!window.isSecureContext||!crypto.subtle)return stop("Private HTTPS pairing required.");
 let {sid,token,seed}=pair;let session=new SignalSession(sid,seed,"phone");seed.fill(0);$("#connect").hidden=true;$("#disconnect").hidden=false;state("Checking direct network path…");let epoch=++clock;
 peer=new RTCPeerConnection(ice);const pc=peer;
 pc.addEventListener("connectionstatechange",()=>{if(epoch===clock&&["failed","closed"].includes(pc.connectionState))stop("Direct route unavailable. No relay was used.")});
 pc.ondatachannel=e=>{if(epoch!==clock||e.channel.label!=="gateway-status"){e.channel.close();return}channel=e.channel;channel.onmessage=async ev=>{
  if(epoch!==clock)return;try{let r=JSON.parse(ev.data);
   if(!ready){if(r.kind!=="PATH_READY"||r.sid!==sid||r.path?.state!=="DIRECT_VERIFIED"||pc.connectionState!=="connected")throw Error("path");let local=await verifiedPath(pc);if(local.state==="RELAY_NOT_APPROVED")throw Error("relay");ready=true;pair=null;state("Direct encrypted path confirmed by your PC.");$("#tools").hidden=false;$("#check").hidden=!pending;enable(!pending&&storageOK);if(pending)result("Previous request preserved. Check its receipt without resubmitting.");return}
   if(!pending||r.id!==pending.id||r.operation!==pending.op||!["COMPLETED","HELD"].includes(r.state)||r.local_only!==true)throw Error("receipt");
   result(r.operation.replaceAll("_"," ")+" · "+r.state+" · "+(r.result_state||"No further status"));
   if(r.state==="COMPLETED"){sessionStorage.removeItem(checkpoint);pending=null;$("#check").hidden=true;enable(storageOK)}else{enable(false);$("#check").hidden=false}
  }catch{result("Unverified response held. No duplicate operation.");enable(false);$("#check").hidden=!pending}
 };channel.onclose=()=>{if(epoch===clock)stop("Direct session closed.")}};
 let o=await rpc({action:"read",sid,role:"phone",token});if(o.state!=="READY")throw Error("offer");
 await pc.setRemoteDescription(await session.open(o.envelope));await pc.setLocalDescription(await pc.createAnswer());await gathered(pc);
 let reply=await rpc({action:"answer",sid,role:"phone",token,answer:await session.seal(pc.localDescription)});if(reply.state!=="ACCEPTED")throw Error("answer");
 if(epoch===clock&&!ready)state("Awaiting verified peer connection. No relay fallback.");
 setTimeout(()=>{if(epoch===clock&&!ready)stop("No direct route confirmed. Reconnect with a fresh owner pairing.")},30000);
}
if(pair&&storageOK){$("#connect").hidden=false;state("Owner pairing received. Connect over your current network.")}
$("#connect").onclick=()=>start().catch(()=>stop("Pairing or direct network connection held. Use a fresh PC pairing."));
$("#disconnect").onclick=()=>stop("Disconnected.");
for(let b of buttons)b.onclick=()=>{if(!ready||pending||!storageOK)return;let q={id:freshId(),op:b.dataset.op};try{sessionStorage.setItem(checkpoint,JSON.stringify(q));pending=q;enable(false);result("Waiting for exact native receipt.");channel.send(JSON.stringify({...q,action:"submit"}))}catch{result("Request held. No automatic resend.")}};
$("#check").onclick=()=>{if(ready&&pending){enable(false);channel.send(JSON.stringify({...pending,action:"poll"}))}};
