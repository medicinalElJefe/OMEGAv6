import assert from 'node:assert/strict';
import {getMandala20736Field} from '../src/mandala20736Runtime';
import {compileSourceSceneR1101,sourceSceneFrameR1101,pickSourceSceneR1101,recoverVisualDonorR1101,sourceSceneTopologyR1101} from '../src/sourceSceneR1101.mjs';
const source=await getMandala20736Field();
for(const channel of ['C','Phi','q','scar','motion','symmetry','successorDeltaC']){
 const scene=compileSourceSceneR1101(source,channel);
 for(const resolution of [20736,1728,144,12]){
  const f=sourceSceneFrameR1101(scene,{address:20735,resolution,yaw:.63,pitch:.31,zoom:1,width:1000,height:800});
  const topology=sourceSceneTopologyR1101(f);
  assert.equal(topology.edges.length,resolution===12?12:2*resolution);
  assert.equal(topology.triangles.length,resolution===12?0:2*resolution);
  assert(topology.triangles.every(t=>new Set(t).size===3&&t.every(i=>i>=0&&i<resolution)));
  assert.equal(f.count,resolution);assert.equal(f.end,20736);assert.equal(new Set(f.order).size,resolution);
  const values=scene.raster.values.slice(f.start,f.end);
  assert.equal(f.mean,values.reduce((a,b)=>a+b,0)/resolution);
  assert.equal(f.min,Math.min(...values));assert.equal(f.max,Math.max(...values));
  const picked=pickSourceSceneR1101(f,f.x[resolution-1],f.y[resolution-1]);
  assert(picked!==null&&picked>=f.start&&picked<f.end);
  assert.equal(pickSourceSceneR1101(f,-100000,-100000),null);
 }
}
assert.throws(()=>recoverVisualDonorR1101('{}'),/FINGERPRINT/);
console.log('R1101: full coverage, exact group reduction, rotated address picking and donor fingerprint refusal');

const {RESIDENT_LENSES_R1101,compileResidentLensSceneR1101}=await import('../src/residentLensSceneR1101');
const {mandalaLensWeight}=await import('../src/mandala20736Runtime');
for(const lens of RESIDENT_LENSES_R1101){
 const scene=compileResidentLensSceneR1101(source,'LENS:'+lens);
 assert.equal(scene.raster.values.length,20736);
 for(let i=0;i<20736;i++)assert.equal(scene.raster.values[i],Math.fround(mandalaLensWeight(source,i,lens)));
 assert.equal(scene.raster.channel,'LENS:'+lens);
 assert.equal(compileResidentLensSceneR1101(source,'LENS:'+lens),scene);
}
console.log('All eight established calculus lenses projected at every resident address');
