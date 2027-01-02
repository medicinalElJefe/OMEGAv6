import {createDiscoveryHandler} from "./gateway_discovery.mjs";
const PATH="/api/pocket/discovery",STORE_KEY="gateway-pocket-discovery-r7-v1",INSTANCE="gateway-pocket-discovery-r7-owner";
const deny=()=>new Response('{"state":"NOT_AVAILABLE"}',{status:404,headers:{"content-type":"application/json","cache-control":"private, no-store"}});
const configured=env=>env?.POCKET_DISCOVERY_ENABLED==="1"&&typeof env.POCKET_DISCOVERY_HOST==="string"&&typeof env.POCKET_DISCOVERY_OWNER_PUBLIC_SPKI==="string"&&env.POCKET_DISCOVERY_OWNER_PUBLIC_SPKI.length>40;
export async function pocketDiscoveryWorkerRoute(request,env){
 const u=new URL(request.url);if(u.pathname!==PATH)return null;
 if(!configured(env)||u.protocol!=="https:"||u.host!==env.POCKET_DISCOVERY_HOST||u.search||request.method!=="POST"||request.headers.get("origin")!==u.origin||request.headers.get("content-type")!=="application/json"||!env.OMEGA_RUNTIME)return deny();
 // One isolated existing-runtime instance; never a user-selected DO or executor ID.
 const stub=env.OMEGA_RUNTIME.get(env.OMEGA_RUNTIME.idFromName(INSTANCE));
 return stub.fetch(request);
}
export async function pocketDiscoveryRuntimeRoute(runtime,request){
 const u=new URL(request.url);if(u.pathname!==PATH)return null;
 const env=runtime.env,storage=runtime.ctx?.storage;
 if(!configured(env)||!storage||typeof storage.transaction!=="function")return deny();
 return createDiscoveryHandler({enabled:true,expectedHost:env.POCKET_DISCOVERY_HOST,ownerPublicSpki:env.POCKET_DISCOVERY_OWNER_PUBLIC_SPKI,
 transact:fn=>storage.transaction(async tr=>{
  const records=(await tr.get(STORE_KEY))||{};
  const before=JSON.stringify(records),response=await fn(records);
  if(JSON.stringify(records)!==before)await tr.put(STORE_KEY,records);
  return response;
 })})(request);
}
