// Discovery only: opaque owner-signed connection envelopes, no data relay or executor.
const MAX=75000,TTL=300000,SID=/^[a-f0-9]{32}$/,HEX=/^[a-f0-9]{64}$/;
const enc=new TextEncoder(),dec=new TextDecoder("utf-8",{fatal:true});
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
const hash=async s=>hex(await crypto.subtle.digest("SHA-256",enc.encode(s)));
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const eq=(a,b)=>{if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0};
const shape=(x,keys)=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).sort().join(",")===keys;
const reply=(state,more={},status=200)=>new Response(JSON.stringify({state,...more}),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"private, no-store, max-age=0","referrer-policy":"no-referrer","x-content-type-options":"nosniff","x-robots-tag":"noindex, nofollow, noarchive"}});
const deny=()=>reply("NOT_AVAILABLE",{},404);
const validSignal=(e,sid,kind,role,now)=>shape(e,"ct,from,iv,kind,sid,ts,v")&&e.v===1&&e.sid===sid&&e.kind===kind&&e.from===role&&Number.isSafeInteger(e.ts)&&e.ts<=now+30000&&now-e.ts<TTL&&typeof e.iv==="string"&&/^[A-Za-z0-9+/]{16}$/.test(e.iv)&&typeof e.ct==="string"&&e.ct.length>=24&&e.ct.length<=70000&&/^[A-Za-z0-9+/]+={0,2}$/.test(e.ct);
const envelope=e=>({v:e.v,sid:e.sid,kind:e.kind,from:e.from,ts:e.ts,iv:e.iv,ct:e.ct});
export const registrationBytes=j=>enc.encode(JSON.stringify({v:1,action:"register",sid:j.sid,expires:j.expires,pcHash:j.pcHash,phoneHash:j.phoneHash,offer:envelope(j.offer)}));
async function bounded(request){
 const reader=request.body?.getReader();if(!reader)throw Error("body");let n=0,blocks=[];
 for(;;){let {done,value}=await reader.read();if(done)break;n+=value.length;if(n>MAX){await reader.cancel();throw Error("bound")}blocks.push(value)}
 let b=new Uint8Array(n),at=0;for(let x of blocks){b.set(x,at);at+=x.length}return JSON.parse(dec.decode(b))
}
// transaction() must be the existing durable runtime's atomic, owner-isolated store adapter.
// No fallback in-memory state is permitted in production.
export function createDiscoveryHandler({expectedHost,ownerPublicSpki,enabled,transact,clock=()=>Date.now()}){
 return async request=>{
  let u=new URL(request.url),now=clock();
  if(enabled!==true||!expectedHost||!ownerPublicSpki||typeof transact!=="function"||u.protocol!=="https:"||u.host!==expectedHost||u.pathname!=="/api/pocket/discovery"||u.search||request.method!=="POST"||request.headers.get("content-type")!=="application/json"||request.headers.get("origin")!==u.origin)return deny();
  let j;try{j=await bounded(request)}catch{return deny()}
  if(!j||!SID.test(j.sid))return deny();
  if(j.action==="register"){
   if(!shape(j,"action,expires,offer,pcHash,phoneHash,sid,signature")||!HEX.test(j.pcHash)||!HEX.test(j.phoneHash)||j.pcHash===j.phoneHash||!Number.isSafeInteger(j.expires)||j.expires<=now||j.expires>now+TTL||!validSignal(j.offer,j.sid,"offer","pc",now)||j.expires>j.offer.ts+TTL||typeof j.signature!=="string"||j.signature.length>128)return deny();
   try{
    const pk=await crypto.subtle.importKey("spki",b64(ownerPublicSpki),{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
    if(!await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},pk,b64(j.signature),registrationBytes(j)))return deny();
   }catch{return deny()}
   return transact(async records=>{
    for(let [k,v] of Object.entries(records))if(now>=v.expires)delete records[k];
    if(records[j.sid]||Object.keys(records).length>=4)return deny();
    records[j.sid]={expires:j.expires,pcHash:j.pcHash,phoneHash:j.phoneHash,offer:envelope(j.offer),answer:null,revoked:false};return reply("REGISTERED")
   })
  }
  if(!["read","answer","revoke"].includes(j.action)||!shape(j,j.action==="answer"?"action,answer,role,sid,token":"action,role,sid,token")||!["pc","phone"].includes(j.role)||typeof j.token!=="string"||!HEX.test(j.token))return deny();
  const tokenHash=await hash(j.token);
  return transact(async records=>{
   for(let [k,v] of Object.entries(records))if(now>=v.expires)delete records[k];
   const r=records[j.sid];if(!r||r.revoked||!eq(j.role==="pc"?r.pcHash:r.phoneHash,tokenHash))return deny();
   if(j.action==="revoke"){if(j.role!=="pc")return deny();r.revoked=true;r.offer=null;r.answer=null;return reply("REVOKED")}
   if(j.action==="answer"){if(j.role!=="phone"||r.answer||!validSignal(j.answer,j.sid,"answer","phone",now))return deny();r.answer=envelope(j.answer);return reply("ACCEPTED")}
   const e=j.role==="phone"?r.offer:r.answer;return e?reply("READY",{envelope:e}):reply("PENDING")
  })
 }
}
