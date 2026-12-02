import assert from 'node:assert/strict';
import {OMEGA_RENDERER_CONTRACT as profiles,rendererProfileR1086,frameAddressIndicesR1086,framePointR1086,pickFramePointR1086} from '../src/system/rendererFrameR1086.mjs';
assert.deepEqual(Object.keys(profiles),['FIELD','SURFACE','SKIN','GRAPH','ASSEMBLY','MATERIAL','EVIDENCE','CANON','TRAVERSAL']);
assert.equal(new Set(Object.values(profiles).map(p=>p.lens+':'+p.spine)).size,9);
for(const p of Object.values(profiles)){assert.equal(rendererProfileR1086(p.lens,p.spine),p.id);assert.equal(p.canonicalMutation,false)}
for(const width of [220,299,300,719,720,1280])for(const active of [0,1,10367,20735]){
 const addresses=frameAddressIndicesR1086(20736,width,active);assert.equal(new Set(addresses).size,addresses.length);assert(addresses.includes(active));assert.equal(addresses.length,width<720?10368+(active%2):20736);
 const frame={width,height:345,yaw:.4,pitch:.08,zoom:1};
 const points=addresses.map(address=>({...framePointR1086(Math.sin(address*.001),Math.cos(address*.001),Math.sin(address*.0005)*.2,frame),address}));
 const target=points.find(p=>p.address===active);assert.equal(pickFramePointR1086(points,target.px,target.py).address,active);
}
assert.equal(pickFramePointR1086([],0,0),null);
assert.throws(()=>frameAddressIndicesR1086(20736,0,0),/INVALID/);
assert.throws(()=>frameAddressIndicesR1086(20736,720,20736),/INVALID/);
console.log('R1086 nine source profile bindings and exact rendered-frame picking across desktop/mobile widths PASS');

assert.equal(pickFramePointR1086([null,{px:NaN,py:0},{px:Infinity,py:0}],0,0),null);
const validPoint={px:3,py:4,address:37};
assert.equal(pickFramePointR1086([null,{px:NaN,py:0},validPoint],3,4),validPoint);

import {relationalFrameIndices} from '../src/system/rendererFrameR1086.mjs';
for(const width of [220,360,719,720])for(const active of [0,37,20735]){
 const ids=relationalFrameIndices(20736,width,active,i=>i%12);
 assert(ids.includes(active));assert.equal(ids.length,new Set(ids).size);
 const set=new Set(ids);
 for(let i=0;i<20736;i+=12){assert(set.has(i));assert(set.has(i+11))}
 assert(ids.length<=20736);
}
assert.equal(relationalFrameIndices(20736,220,37,i=>i,'FULL').length,20736);
assert.throws(()=>relationalFrameIndices(12,220,0,()=>NaN),/INVALID_FRAME_WEIGHT/);
assert.deepEqual(relationalFrameIndices(1,220,0,()=>0),[0]);
