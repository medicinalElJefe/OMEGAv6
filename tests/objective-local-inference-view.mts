import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ProjectLocalInference from '../src7/ProjectLocalInference';

Object.assign(globalThis,{React});
const output={kind:'LOCAL_AI',requestId:'1'.repeat(32),model:'fixture',prompt:'Retained request identity 1111',state:'SUBMITTING',jobId:null};
const props={busy:false,localStudio:true,token:'',setToken:()=>{},localAccess:async()=>{throw Error('not called')},persist:async(p:any)=>p,act:async()=>{}};
for(const state of ['RUNNING','HELD','REVIEW_REQUIRED']){
 const html=renderToStaticMarkup(React.createElement(ProjectLocalInference,{...props,project:{id:'project',revision:1,state,outputs:[output]}}));
 assert.match(html,/Manual local authentication/);
 assert.match(html,/Retained request identity 1111/);
 assert.match(html,/Inspect exact local return/);
 assert.doesNotMatch(html,/Preview local request|Submit this local request/);
}
const ready=renderToStaticMarkup(React.createElement(ProjectLocalInference,{...props,project:{id:'project',revision:1,state:'RETURNED',outputs:[output]}}));
assert.match(ready,/Preview local request/);
assert.match(ready,/Retained request for matching/);
console.log('Local inference recovery controls PASS.');
