import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {fitRatings,summary,neighbors,dataset,readRatings,key} from '../src/gatewayContinuity.mjs';
import {correlateFieldR999,startUserTrainingR995,advanceUserTrainingR995,verifyUserTrainingR995,evaluateUserTrainingR995} from '../src/saiRelationalLearningR992.mjs';
assert.notEqual(key('Create'),key('Work'));
assert.throws(()=>key('Custom'));
for(const raw of ['{}','[[0,0]]','[[-1,true]]','[[20736,false]]',JSON.stringify(Array(769).fill([1,true]))])assert.throws(()=>readRatings(raw));
assert.equal(summary([],0).estimate,.5);
for(let i=0;i<20736;i++){
 const ns=neighbors(i);
 assert.equal(new Set(ns).size,8);
 for(const n of ns)assert.ok(neighbors(n).includes(i));
}
const impulse=Array(20736).fill(0);impulse[0]=1;
assert.deepEqual(correlateFieldR999(impulse).values.flatMap((v,i)=>v?[i]:[]),neighbors(0).sort((a,b)=>a-b));
const smooth=Array.from({length:144},(_,a)=>[a,a%12<6]);
const opposite=smooth.map(([a])=>[a,(a%12+Math.floor(a/12))%2===0]);
for(const rows of [smooth,opposite]){
 const s=summary(rows,11);
 assert.equal(s.useGeometry,rows===smooth);
 assert.deepEqual(s,summary(readRatings(JSON.stringify(rows)),11));
 assert.ok(Math.abs(s.calibration)<=.08);
 assert.equal(summary(rows.slice(0,12),0).useGeometry,false);
 console.log('Synthetic',s.comparisons,s.baseMse,s.geometryMse,s.useGeometry);
}
assert.throws(()=>dataset(smooth.slice(0,29),'Explore'));
const data=dataset([...smooth,[0,false]],'Explore');
assert.equal(data.rows.length,144);assert.equal(data.rows[0].target,.5);
assert.throws(()=>startUserTrainingR995(data));
const first=advanceUserTrainingR995(startUserTrainingR995(data,{authorized:true}),10);
const resumed=verifyUserTrainingR995(JSON.parse(JSON.stringify(first)));
const trained=advanceUserTrainingR995(resumed,70);
assert.deepEqual(trained,advanceUserTrainingR995(startUserTrainingR995(data,{authorized:true}),80));
const result=evaluateUserTrainingR995(trained);
assert.equal(new Set(result.predictions.map(p=>p.address)).size,144);
assert.ok(result.partitions.test.mse<result.partitions.test.initialMse);
console.log('Synthetic neural test',result.partitions.test.initialMse,result.partitions.test.mse);
const server=await createServer({configFile:false,server:{middlewareMode:true},appType:'custom',esbuild:{jsx:'automatic'},optimizeDeps:{noDiscovery:true}});
try{
 const UI=(await server.ssrLoadModule('/src/SaiRelationalLearningR992.tsx')).default;
 const html=renderToStaticMarkup(createElement(UI,{address:20735}));
 assert.match(html,/gateway-continuity/);assert.match(html,/20735/);assert.match(html,/disabled="">Load ratings into trainer/);
}finally{await server.close()}

// Relative phase is stable while the absolute positions vary.
const phaseRows=Array.from({length:768},(_,i)=>{
 const a=i*181%20736;
 return [a,(Math.floor(a/12)-a+20736)%12<6];
});
const predict=fitRatings(phaseRows);
const stats=predict(181);
assert.equal(stats.method,'Regulation − Layer');
assert.ok(stats.onlineMse<stats.previousMse);
assert.deepEqual(stats,summary(readRatings(JSON.stringify(phaseRows)),181));
assert.throws(()=>predict(20736));
assert.throws(()=>fitRatings([...phaseRows,[0,true]]));
for(let i=0;i<20736;i++){
 const p=predict(i);
 assert.ok(p.estimate>=0&&p.estimate<=1);
}
let loss=0,oldLoss=0;
const sample=phaseRows.slice(0,100);
for(const [i,[a,y]] of sample.entries()){
 const p=summary(sample.slice(0,i),a);
 loss+=(p.estimate-Number(y))**2;
 oldLoss+=((p.useGeometry?p.fitted:p.base)-Number(y))**2;
}
const replay=summary(sample,0);
assert.equal(replay.onlineMse,loss/sample.length);
assert.equal(replay.previousMse,oldLoss/sample.length);
const changed=phaseRows.slice(0,384).concat(phaseRows.slice(384).map(([a,y])=>[a,!y]));
assert.notEqual(summary(changed,181).method,'Regulation − Layer');
