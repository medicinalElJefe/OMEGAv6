import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawn} from 'node:child_process';
const script=resolve('scripts/verify_promoted_asset_convergence_r497.mjs');
const cwd=mkdtempSync(join(tmpdir(),'omega-r1072-assets-'));
const files=new Map([
 ['/assets/index-entry.js','import("./OmegaWorkstationFullV2-deferred.js");'],
 ['/assets/index-entry.css','body{color:#def}'],
 ['/assets/OmegaWorkstationFullV2-deferred.js','export const hybrid="native";'],
 ['/assets/HybridDeferred-extra.css','.hybrid{display:grid}'],
]);
const html='<script type="module" src="/assets/index-entry.js"></script><link rel="stylesheet" href="/assets/index-entry.css">';
let state='good',seen=new Set();
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;seen.add(path);
 if(path==='/'){res.writeHead(200,{'Content-Type':'text/html'});return res.end(state==='entry-missing'?'<html>old</html>':html);}
 if(!files.has(path)||state==='deferred-missing'&&path.includes('OmegaWorkstation')){res.writeHead(404);return res.end('missing');}
 const content=state==='deferred-drift'&&path.includes('OmegaWorkstation')?'export const corrupted=1;':files.get(path);
 res.writeHead(200,{'Content-Type':state==='deferred-mime'&&path.includes('OmegaWorkstation')?'text/html':path.endsWith('.js')?'application/javascript':'text/css'});
 res.end(content);
});
try{
 mkdirSync(join(cwd,'dist','assets'),{recursive:true});writeFileSync(join(cwd,'dist','index.html'),html);
 for(const [path,bytes] of files)writeFileSync(join(cwd,'dist',path.slice(1)),bytes);
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const base='http://127.0.0.1:'+server.address().port;
 for(const mode of ['good','entry-missing','deferred-missing','deferred-drift','deferred-mime']){
  state=mode;seen=new Set();
  const result=await new Promise((resolve,reject)=>{
   const p=spawn(process.execPath,[script],{cwd,env:{...process.env,OMEGA_PUBLIC_URL:base,OMEGA_PROMOTED_SHA:'a'.repeat(40),OMEGA_R497_ASSET_ATTEMPTS:'1'},stdio:['ignore','pipe','pipe']});
   let output='';p.stdout.on('data',x=>output+=x);p.stderr.on('data',x=>output+=x);p.once('error',reject);
   const timer=setTimeout(()=>{p.kill();reject(Error('R1072 asset fixture timeout'))},20000);
   p.once('close',code=>{clearTimeout(timer);resolve({code,output})});
  });
  if(mode==='good'){
   assert.equal(result.code,0,result.output);assert.ok(result.output.includes('4 entry and deferred assets byte-identical'));
   for(const path of files.keys())assert.ok(seen.has(path),'Deferred byte fetch missing: '+path);
  }else{
   assert.notEqual(result.code,0,'Corrupt or missing asset passed: '+mode);
   const reason={'entry-missing':'missing 2','deferred-missing':'HTTP_404','deferred-drift':'SHA_MISMATCH','deferred-mime':'CONTENT_TYPE_MISMATCH'}[mode];
   assert.ok(result.output.includes(reason),mode+' wrong failure reason: '+result.output);
  }
 }
 console.log('R1072 REAL HTTP PASS: entry-only HTML plus all deferred bytes; missing entry/chunk, byte drift and MIME fallback refused.');
}finally{await new Promise(resolve=>server.close(resolve));rmSync(cwd,{recursive:true,force:true})}
