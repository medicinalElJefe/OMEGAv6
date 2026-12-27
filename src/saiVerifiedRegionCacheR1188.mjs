// Bounded worker-isolate reuse of already SHA-verified release regions.
// Caller must freshly read and hash the region against the manifest BEFORE
// looking up parsed/validated rows. Reuse parsing, never freshness authority.
// Never cache user observations,
// query outputs, or mutable canonical authority. Clone before each reader's use.
const bindings=new WeakMap();
export const SAI_VERIFIED_REGION_CACHE_LIMIT_R1188=8;
const HEX=/^[a-f0-9]{64}$/;
export async function reuseVerifiedRegionR1188(binding,manifestDigest,region,regionDigest,loader){
 if(!binding||typeof binding!=='object'||!HEX.test(manifestDigest)||!HEX.test(regionDigest)||!Number.isInteger(region)||region<0||region>=144||typeof loader!=='function')throw Error('SAI_VERIFIED_REGION_CACHE_INPUT');
 let bank=bindings.get(binding);
 if(!bank){bank={cache:new Map(),validatedLoads:0,reuseHits:0};bindings.set(binding,bank)}
 const cache=bank.cache;
 const key=manifestDigest+':'+region+':'+regionDigest;
 let promise=cache.get(key);
 if(promise){bank.reuseHits++;cache.delete(key);cache.set(key,promise)}
 else{
   promise=Promise.resolve().then(loader).then(rows=>{
    if(!Array.isArray(rows)||rows.length!==144)throw Error('SAI_VERIFIED_REGION_CACHE_ROW_COUNT');
    bank.validatedLoads++;
    return structuredClone(rows);
   });
   cache.set(key,promise);
   while(cache.size>SAI_VERIFIED_REGION_CACHE_LIMIT_R1188)cache.delete(cache.keys().next().value);
   promise.catch(()=>{if(cache.get(key)===promise)cache.delete(key)});
 }
 return structuredClone(await promise);
}

// Test/diagnostic metadata only; no rows, prompts, or private data.
export function verifiedRegionCacheStatsR1188(binding){
 const bank=bindings.get(binding);return {validatedLoads:bank?.validatedLoads??0,reuseHits:bank?.reuseHits??0,entries:bank?.cache.size??0};
}
