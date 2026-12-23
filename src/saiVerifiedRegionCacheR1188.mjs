// Bounded worker-isolate reuse of already SHA-verified release regions.
// The caller still re-reads the manifest, and loader must verify the region
// bytes against its manifest before returning. Never cache user observations,
// query outputs, or mutable canonical authority. Clone before each reader's use.
const bindings=new WeakMap();
export const SAI_VERIFIED_REGION_CACHE_LIMIT_R1188=8;
const HEX=/^[a-f0-9]{64}$/;
export async function reuseVerifiedRegionR1188(binding,manifestDigest,region,regionDigest,loader){
 if(!binding||typeof binding!=='object'||!HEX.test(manifestDigest)||!HEX.test(regionDigest)||!Number.isInteger(region)||region<0||region>=144||typeof loader!=='function')throw Error('SAI_VERIFIED_REGION_CACHE_INPUT');
 let cache=bindings.get(binding);
 if(!cache){cache=new Map();bindings.set(binding,cache)}
 const key=manifestDigest+':'+region+':'+regionDigest;
 let promise=cache.get(key);
 if(promise){cache.delete(key);cache.set(key,promise)}
 else{
   promise=Promise.resolve().then(loader).then(rows=>{
    if(!Array.isArray(rows)||rows.length!==144)throw Error('SAI_VERIFIED_REGION_CACHE_ROW_COUNT');
    return structuredClone(rows);
   });
   cache.set(key,promise);
   while(cache.size>SAI_VERIFIED_REGION_CACHE_LIMIT_R1188)cache.delete(cache.keys().next().value);
   promise.catch(()=>{if(cache.get(key)===promise)cache.delete(key)});
 }
 return structuredClone(await promise);
}
