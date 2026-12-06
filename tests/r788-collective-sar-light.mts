import assert from 'node:assert/strict';
import {summarizeFieldR788,atlasHierarchyR788} from '../src/system/collectiveFieldR788.js';
import {prepareSarRasterDisplayR788,rasterVisualValueR283,rasterCoverageR283,type SarRasterFieldR283} from '../src/sarRasterR283';
import worker,{addressCandidateR152} from '../services/opticalMachineR152.js';
import {OPTICAL_UI_R152} from '../services/opticalUiR152.js';

assert.deepEqual(summarizeFieldR788([0,999,NaN,4],4,[1,0,1,1]),{expected:4,actual:2,masked:1,nonfinite:1,shape:true,bound:true,complete:false,range:[0,4]});
const r:SarRasterFieldR283={width:2,height:2,sourceId:'synthetic-test',native:true,validMask:[1,0,1,1],nativeIntensity:[1,999,NaN,3],amplitudeDb:[-10,-10,-10,-10],phaseRad:[0,1,NaN,Math.PI],sigma0:[1,1,0,4]};
const p=prepareSarRasterDisplayR788(r)!;
assert.equal(rasterCoverageR283(p,'SOURCE').actual,2);
assert.deepEqual(rasterCoverageR283(p,'SOURCE').range,[1,3]);
assert.equal(rasterVisualValueR283(p,'SOURCE',1,0),null);
assert.equal(rasterVisualValueR283(p,'SOURCE',0,1),null); // no per-pixel fallback to another field
assert.equal(rasterVisualValueR283(p,'PHASE',1,0),null);
assert.equal(rasterVisualValueR283(p,'AMPLITUDE',0,1),null); // zero power is not a finite dB display value
assert.equal(rasterCoverageR283(p,'AMPLITUDE').actual,2);
assert.equal(rasterCoverageR283({...r,validMask:[1]},'SOURCE').bound,false);
assert.equal(rasterCoverageR283({...r,nativeIntensity:[1,2,3,4,5]},'SOURCE').bound,false);
assert.equal(rasterVisualValueR283({...r,validMask:[1]},'SOURCE',0,0),null);
assert.equal(r.nativeIntensity![1],999); // source unchanged
const better=(a:any,b:any)=>b.scalar_focus-a.scalar_focus||b.continuity-a.continuity||a.address-b.address;
let best:any=null,seen=0,counts={STAY:0,TURN:0,HOLD:0};
const all=Array.from({length:20736},(_,i)=>addressCandidateR152(i,532)).sort(better);
for(let offset=0;offset<20736;offset+=288){
 const res=await worker.fetch(new Request('https://unit.test/api/optical/atlas-chunk?offset='+offset+'&wavelength_nm=532'));
 assert.equal(res.status,200);const d=await res.json();
 assert.equal(d.authority,'SCREEN_ONLY');assert.equal(d.offset,offset);assert.equal(d.count,288);assert.equal(d.total,20736);assert.equal(d.nextOffset,offset+288<20736?offset+288:null);assert.equal(d.collective.observed,288);
 const expected=all.filter(x=>x.address>=offset&&x.address<offset+288);
 assert.equal(d.best.address,expected[0].address);
 for(const level of d.collective.levels){assert.equal(level.groups.reduce((s:number,g:any)=>s+g.observed,0),288);for(const g of level.groups){const members=expected.filter(x=>x.address>=g.offset&&x.address<g.offset+g.capacity);assert.equal(g.bestAddress,members[0].address);assert.equal(g.observed,members.length);assert.equal(g.complete,members.length===g.capacity)}}
 seen+=d.count;for(const k of ['STAY','TURN','HOLD'] as const)counts[k]+=d.counts[k];
 if(!best||better(d.best,best)<0)best=d.best;
}
assert.equal(seen,20736);assert.equal(best.address,all[0].address);
for(const k of ['STAY','TURN','HOLD'] as const)assert.equal(counts[k],all.filter(x=>x.gate===k).length);
assert.equal((await worker.fetch(new Request('https://unit.test/api/optical/atlas-chunk?offset=1&wavelength_nm=532'))).status,400);
assert.equal((await worker.fetch(new Request('https://unit.test/api/optical/atlas-chunk?offset=0&wavelength_nm=900'))).status,400);
assert.throws(()=>atlasHierarchyR788([all[0],all[0]]));
assert.deepEqual(atlasHierarchyR788(all.slice(0,288)),atlasHierarchyR788(all.slice(0,288).reverse()));
const scripts=[...OPTICAL_UI_R152.matchAll(/<script>([\s\S]*?)<\/script>/g)];assert.equal(scripts.length,1);new Function(scripts[0][1]);
for(const id of ['scanAtlasR788','cancelAtlasR788','openAtlasBestR788','scanStatusR788'])assert.ok(OPTICAL_UI_R152.includes('id="'+id+'"'));
console.log(JSON.stringify({result:'PASS',scope:'synthetic SAR and reduced-order optical kernel, not live measurement or browser acceptance',seen,best:best.address,counts}));
