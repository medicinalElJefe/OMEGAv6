// R788: lossless reduction of coverage, extrema, ranking and address occupancy. No authority promotion.
export function summarizeFieldR788(values, expected, mask) {
 if(!Number.isSafeInteger(expected)||expected<0)throw new Error('INVALID_FIELD_SIZE');
 const shape=!!values&&values.length===expected&&(!mask||mask.length===expected);
 let actual=0,lo=Infinity,hi=-Infinity,masked=0,nonfinite=0;
 if(shape)for(let i=0;i<expected;i++){if(mask&&!(mask[i]>0)){masked++;continue}const v=values[i];if(!Number.isFinite(v)){nonfinite++;continue}actual++;lo=Math.min(lo,v);hi=Math.max(hi,v)}
 return {expected,actual,masked,nonfinite,shape,bound:actual>0,complete:shape&&actual===expected&&expected>0,range:actual?[lo,hi]:null};
}

export function atlasHierarchyR788(items, total=20736) {
 if(!Array.isArray(items)||!Number.isSafeInteger(total)||total!==20736||items.length>total)throw new Error('INVALID_ATLAS_PAGE');
 const seen=new Set(),levels=[{size:1728,groups:new Map()},{size:144,groups:new Map()},{size:12,groups:new Map()}];
 const better=(a,b)=>!b||a.scalar_focus>b.scalar_focus||(a.scalar_focus===b.scalar_focus&&(a.continuity>b.continuity||(a.continuity===b.continuity&&a.address<b.address)));
 let best=null;
 for(const x of items){if(!Number.isInteger(x.address)||x.address<0||x.address>=total||seen.has(x.address)||!Number.isFinite(x.scalar_focus)||!Number.isFinite(x.continuity)||!['STAY','TURN','HOLD'].includes(x.gate)||x.evidence_class!=='REDUCED_ORDER_SCREEN')throw new Error('INVALID_ATLAS_CANDIDATE');seen.add(x.address);if(better(x,best))best=x;
 for(const level of levels){const offset=Math.floor(x.address/level.size)*level.size;let g=level.groups.get(offset);if(!g){g={offset,capacity:level.size,observed:0,STAY:0,TURN:0,HOLD:0,minFocus:Infinity,maxFocus:-Infinity,best:null};level.groups.set(offset,g)}g.observed++;g[x.gate]++;g.minFocus=Math.min(g.minFocus,x.scalar_focus);g.maxFocus=Math.max(g.maxFocus,x.scalar_focus);if(better(x,g.best))g.best=x}}
 return {schema:'OMEGA_ATLAS_COLLECTIVE_R788',scope:'RETURNED_ADDRESSES_ONLY',authority:'SCREEN_ONLY',observed:seen.size,total,bestAddress:best?.address??null,levels:levels.map(l=>({blockSize:l.size,groups:[...l.groups.values()].sort((a,b)=>a.offset-b.offset).map(({best,...g})=>({...g,complete:g.observed===g.capacity,bestAddress:best.address}))}))};
}
