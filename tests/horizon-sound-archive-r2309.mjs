import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync('public/horizon-sound-archive.html','utf8');
const data=JSON.parse(html.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1]);
assert.equal(data.complete,false);assert.equal(data.platforms.length,11);assert.ok(data.platforms.every(x=>new URL(x[1]).protocol==='https:'));
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,1);
class Element{
 constructor(){this.children=[];this.handlers={};this.value='';this.files=[];this.textContent='';this.disabled=false}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 addEventListener(name,fn){this.handlers[name]=fn}
}
const ids=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(x=>[x[1],new Element()]));
const get=id=>{assert.ok(ids.has(id),'Missing element '+id);return ids.get(id)};
get('kind').value='all';get('data').textContent=JSON.stringify(data);
const ctx=vm.createContext({document:{getElementById:get,createElement:()=>new Element()}});
vm.runInContext(scripts[0][1],ctx);
assert.equal(get('platforms').children.length,11);
assert.equal(get('catalog').children.length,data.songs.length+data.releases.length);
get('query').value='entropy';get('query').handlers.input();assert.equal(get('catalog').children.length,1);
get('shuffle').handlers.click();const first=get('featured').children[0].children[0].textContent;get('shuffle').handlers.click();assert.notEqual(get('featured').children[0].children[0].textContent,first);
const rows=Array.from({length:10000},(_,i)=>({title:'Recording '+i,folder:'J:/Private',path:'J:/Private/'+i+'.wav',extension:'.wav',bytes:42}));
const receipt={schema:'HORIZON_LOCAL_AUDIO_INVENTORY_V1',count:rows.length,tracks:rows,complete:false,errors:[],reparsePointsSkipped:1};
const load=async value=>{const payload=JSON.stringify(value);get('localFile').files=[{size:payload.length,text:async()=>payload}];await get('localFile').handlers.change()};
await load(receipt);assert.equal(get('localRows').children.length,60);assert.match(get('localStatus').textContent,/10000 matching.*partial/);
get('localNext').handlers.click();assert.match(get('localStatus').textContent,/page 2/);
get('localQuery').value='Recording 9999';get('localQuery').handlers.input();assert.equal(get('localRows').children.length,1);assert.match(get('localStatus').textContent,/partial/);
await load({...receipt,count:1});assert.match(get('localStatus').textContent,/Import failed/);assert.equal(get('localRows').children.length,0);
await load({...receipt,count:1,tracks:[{...rows[0],bytes:-1}]});assert.match(get('localStatus').textContent,/Invalid audio record/);
let finishOld;get('localFile').files=[{size:10,text:()=>new Promise(resolve=>{finishOld=resolve})}];const old=get('localFile').handlers.change();await load({...receipt,count:0,tracks:[]});finishOld(JSON.stringify(receipt));await old;assert.match(get('localStatus').textContent,/0 matching of 0/);
const root=readFileSync('src7/Omega7Root.tsx','utf8');assert.equal((root.match(/className='o7-v6'/g)||[]).length,1);assert.match(root,/className='o7-music-archive'/);
console.log('R2309 archive DOM-contract smoke PASS: 10,000 synthetic records, pagination, search, invalid receipts, stale import fence, rotation, selector isolation. Not real-browser or native PC proof.');
