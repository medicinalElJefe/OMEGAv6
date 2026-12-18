// Objective-level coordination over existing OMEGA engines. No parallel Canon,
// model runtime, execution ledger or generated implementation claims.
import {byteReceiptR881,validateStudioProjectR977,encodeStudioProjectR977,dodecaShellPointR988,STUDIO_PROJECT_PREFIX_R1025} from '../src/system/creationCanonR881.mjs';
import {executeCreationWorkflowR1045,verifyCreationBundleR1045} from '../src/system/creationWorkflowR1045.mjs';
import {isLandscapeR1055,landscapeSamplesR1055} from '../src/system/landscapeRepresentationR1055.mjs';
import {zipSync,unzipSync} from 'fflate';
import {makeOfficeSource,verifyOfficeSource,sourceLines,sourceTableAnalysis} from './objectiveSourceIntake.mjs';
import {validateCombinedObjective} from './objectiveCombinedWorkflow.mjs';
export const OBJECTIVE_PREFIX='omega7.objective.';
export const OBJECTIVE_EVENT='omega7-objective-changed';
export const INTENTS=['CREATE','INVESTIGATE','UNDERSTAND','AUTOMATE','BUILD'];
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x);
const address=x=>Number.isInteger(x)&&x>=0&&x<20736;
const textBound=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
const limit=600000;
export function interpretObjective(text){
 if(!textBound(text,1200))throw Error('Describe an objective of 1–1,200 characters.');
 const t=text.toLowerCase();
 // Transparent bounded routing. No model inference is implied.
 const kind=/\b(build|compile|debug|repair|deploy|software|installer|repository)\b/.test(t)?'BUILD':
 /\b(automat\w*|schedul\w*|monitor|recurr\w*)\b/.test(t)?'AUTOMATE':
 /\b(create|draw|design|render|artwork|compose|music|image|illustrat\w*|svg)\b/.test(t)?'CREATE':
 /\b(investigat\w*|research|compar\w*|analy[sz]\w*|test|data|science)\b/.test(t)?'INVESTIGATE':'UNDERSTAND';
 const mode=/landscape|water|mountain|mirror/.test(t)?'landscape-microspiral':/tessellat/.test(t)?'tessellation':/pointill/.test(t)?'pointillism':/mandala/.test(t)?'mandala':'dodecahedron';
 return {kind,mode,spiral:/spiral|engraving|tessellat/.test(t),scope:'EXPLICIT_USER_REVIEW_REQUIRED'};
}
export function createObjective(text,kind,at,options={}){
 if(!textBound(text,1200)||!INTENTS.includes(kind)||!address(at))throw Error('Invalid project objective.');
 const plan=interpretObjective(text);
 return {schema:'OMEGA_OBJECTIVE_PROJECT_V1',id:crypto.randomUUID(),objective:text.trim(),kind,address:at,mode:options.mode??plan.mode,spiral:options.spiral??plan.spiral,createdAt:new Date().toISOString(),revision:0,state:'READY',sources:[],outputs:[],error:null,canonicalMutation:false};
}
function shape(p){
 if(p?.schema!=='OMEGA_OBJECTIVE_PROJECT_V1'||!id(p.id)||!textBound(p.objective,1200)||!textBound(p.createdAt,64)||!INTENTS.includes(p.kind)||!address(p.address)||!Number.isSafeInteger(p.revision)||p.revision<0||!['READY','RUNNING','RETURNED','HELD','QUEUED','REVIEW_REQUIRED'].includes(p.state)||p.canonicalMutation!==false||!Array.isArray(p.sources)||p.sources.length>4||!Array.isArray(p.outputs)||p.outputs.length>8)throw Error('Invalid objective project.');
 if(p.sources.some(x=>!textBound(x.name,256)||typeof x.text!=='string'||x.text.length>65536||!hex(x.sha256)))throw Error('Invalid retained source.');
 if(p.outputs.some(x=>!['CREATION','REPORT','LOCAL_JOB','LOCAL_AI','HOST_JOB','SAI_RUN'].includes(x.kind)))throw Error('Invalid objective output.');
 return p;
}
async function validateObjective(p){
 shape(p);
 for(const source of p.sources){if(source.format==='xlsx'||source.format==='docx')await verifyOfficeSource(source);else if((await byteReceiptR881(source.text)).sha256!==source.sha256)throw Error('Retained source bytes changed.');}
 const localOutputs=p.outputs.filter(x=>x.kind==='LOCAL_AI');
 if(new Set(localOutputs.map(x=>x.requestId)).size!==localOutputs.length||localOutputs.filter(x=>['SUBMITTING','QUEUED','RUNNING'].includes(x.state)).length>1)throw Error('Invalid local inference records.');
 for(const output of localOutputs){
  if(!/^[a-f0-9]{32}$/.test(output.requestId)||
   typeof output.model!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_.:/-]{0,127}$/.test(output.model)||
   typeof output.prompt!=='string'||output.prompt.length>4096||!hex(output.promptSha256)||
   !Number.isSafeInteger(output.scheduledMs)||output.scheduledMs<0||
   !['SUBMITTING','QUEUED','RUNNING','COMPLETED','FAILED','HELD','CANCELLED'].includes(output.state)||
   (output.state==='SUBMITTING'?output.jobId!==null:!/^[a-f0-9]{32}$/.test(output.jobId))||
   (output.state==='COMPLETED'?(typeof output.response!=='string'||!output.response.trim()||output.response.length>32768||!hex(output.resultSha256)):(output.response!==undefined||output.resultSha256!==undefined))||
   (output.error!==undefined&&(typeof output.error!=='string'||output.error.length>1000))||
   (output.answerMayBeTruncated!==undefined&&typeof output.answerMayBeTruncated!=='boolean'))throw Error('Invalid local inference record.');
  if((await byteReceiptR881(output.prompt)).sha256!==output.promptSha256)throw Error('Local inference request digest mismatch.');
 }
 if(p.plan)await validateCombinedObjective(p);
 return p;
}
export async function encodeObjective(p){
 const content=JSON.stringify(p);
 if(content.length>limit)throw Error('Project size bound; export existing work first.');
 await validateObjective(JSON.parse(content));
 return JSON.stringify({content,sha256:(await byteReceiptR881(content)).sha256});
}
export async function decodeObjective(raw){
 if(typeof raw!=='string'||raw.length>limit*2)throw Error('Project envelope unavailable.');
 const envelope=JSON.parse(raw);
 if(typeof envelope.content!=='string'||envelope.content.length>limit||!hex(envelope.sha256)||(await byteReceiptR881(envelope.content)).sha256!==envelope.sha256)throw Error('Project integrity check failed.');
 return validateObjective(JSON.parse(envelope.content));
}
export async function saveObjective(storage,p,previous=null){
 const key=OBJECTIVE_PREFIX+p.id,encoded=await encodeObjective(p);
 if(storage.getItem(key)!==previous)throw Error('Project changed in another workspace; reopen it before continuing.');
 storage.setItem(key,encoded);
 if(storage.getItem(key)!==encoded)throw Error('Project persistence not confirmed.');
 return encoded;
}
export async function readObjectives(storage){
 const keys=Array.from({length:storage.length},(_,i)=>storage.key(i)).filter(k=>k?.startsWith(OBJECTIVE_PREFIX));
 const projects=[],issues=[];
 for(const k of keys){try{const p=await decodeObjective(storage.getItem(k));if(k!==OBJECTIVE_PREFIX+p.id)throw Error('Project identity mismatch');projects.push(p)}catch(e){issues.push(k+': '+String(e))}}
 return {projects:projects.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)),issues};
}
export async function addObjectiveSource(project,file){
 if(project.state!=='READY'||project.sources.length>=4||file.size<1||file.size>65536||!/\.(txt|csv|json|md|xlsx|docx)$/i.test(file.name))throw Error('Select up to four text, CSV, JSON, Markdown, XLSX or DOCX files, 64 KiB each.');
 const bytes=new Uint8Array(await file.arrayBuffer());
 const format=file.name.toLowerCase().split('.').at(-1);
 if(format==='xlsx'||format==='docx'){
  const source=await makeOfficeSource(file,bytes,format);
  if(project.sources.some(s=>s.sha256===source.sha256))throw Error('Source already retained.');
  return {...project,revision:project.revision+1,sources:[...project.sources,source]};
 }
 const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
 if(text.includes('\0')||new TextEncoder().encode(text).length!==bytes.length)throw Error('Source must be valid UTF-8 text.');
 const sha256=(await byteReceiptR881(bytes)).sha256;
 if(project.sources.some(s=>s.sha256===sha256))throw Error('Source already retained.');
 return {...project,revision:project.revision+1,sources:[...project.sources,{name:file.name.slice(0,256),text,sha256}]};
}
export function sourceExcerpts(project){
 const terms=[...new Set(project.objective.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu)||[])].filter(x=>!['this','that','with','from','please','create','make','using','analyze','compare','investigate'].includes(x)).slice(0,24);
 return project.sources.map(s=>{
  const lines=sourceLines(s),matches=[];
  for(const line of lines){const lower=line.text.toLowerCase(),hits=terms.filter(t=>lower.includes(t));if(hits.length)matches.push({line:line.line,location:line.location,text:line.text.slice(0,500),matchedTerms:hits});}
  matches.sort((a,b)=>b.matchedTerms.length-a.matchedTerms.length||a.line-b.line);
  return {name:s.name,sha256:s.sha256,lineCount:lines.length,matchingLineCount:matches.length,excerpts:matches.slice(0,8),coverage:s.coverage??null,tables:sourceTableAnalysis(s),authority:'EXACT_LOCAL_TEXT_EXCERPTS_NOT_SEMANTIC_FINDINGS'};
 });
}
export function objectiveScene(project){return validateStudioProjectR977({project:'objective-'+project.id,title:project.objective.slice(0,160),prompt:project.objective,mode:project.mode,rotation:22,color:'#5fcecb',spiral:project.spiral,materialPhase:0,address:project.address,assets:project.sources.map(s=>({name:s.name,sha256:s.sha256,byteSize:s.byteSize??new TextEncoder().encode(s.text).length,source:'USER_SELECTED_FILE',proofTier:'OBS'}))});}
export function objectiveCreationOutput(scene,receipt){return {kind:'CREATION',bundleId:receipt.id,sha256:receipt.sha256,bytes:receipt.bytes,artifactCount:receipt.artifactCount,project:scene.project,authority:'VERIFIED_FORMAL_CREATION_NOT_ARBITRARY_TEXT_TO_IMAGE',sourceUse:'Imported files retained as references, not interpreted as scene geometry.'};}
export async function createObjectiveBundle(project,record,geometry,renderSvg,retain,storage,onStep=()=>{},signal=undefined){
 const scene=objectiveScene(project);
 const points=isLandscapeR1055(scene.mode)?landscapeSamplesR1055(scene.rotation,scene.landscape):Array.from({length:20736},(_,i)=>scene.mode==='dodecahedron'?dodecaShellPointR988(i):geometry(i));
 const result=await executeCreationWorkflowR1045({scene,record,points,renderSvg,onStep,signal,yieldControl:()=>new Promise(r=>setTimeout(r,0))});
 const bytes=zipSync(result.files,{level:1});await verifyCreationBundleR1045(unzipSync(bytes),result.manifest);
 if(signal?.aborted)throw Error('CREATION_WORKFLOW_CANCELLED');
 const packet=await encodeStudioProjectR977(scene),key=STUDIO_PROJECT_PREFIX_R1025+scene.project;
 const prior=storage.getItem(key);
 if(prior!==null&&prior!==packet)throw Error('Existing editable project changed; not overwritten.');
 if(prior===null)storage.setItem(key,packet);
 let receipt;try{receipt=await retain(bytes,signal,{id:project.id})}catch(e){if(prior===null&&storage.getItem(key)===packet)storage.removeItem(key);throw e}
 return objectiveCreationOutput(scene,{...receipt,artifactCount:result.manifest.artifacts.length});
}
export function makeObjectiveReport(project,record,fusion,summary,traversal){
 if(record.address!==project.address||fusion.address!==project.address||fusion.channelCount!==241||summary.rows.length!==20)throw Error('Source report identity held.');
 return {schema:'OMEGA_OBJECTIVE_SOURCE_REPORT_V1',objective:project.objective,address:project.address,sourceState:record.stateId,inputs:sourceExcerpts(project),metrics:record.metrics,sourceContracts:summary.rows,mode188:summary.mode188Drive,modeFusion:{consensus:fusion.consensus,operator:fusion.operator,provenance:fusion.provenance,channels:fusion.channels},traversal,limitations:['Corpus metrics are packaged source projections, not independent empirical observations.','Imported text excerpts use literal keyword matching; descriptive table statistics use the first retained record as header and cached workbook values, not formula recalculation. Imported values are not automatically incorporated into corpus numerical channels.','This is a structured source investigation, not a general-purpose answer to the objective.'],canonicalMutation:false};
}

export async function deriveObjective(project,kind,objective){
 shape(project);
 if(project.state!=='RETURNED'||!INTENTS.includes(kind))throw Error('Completed source project required.');
 const parentSha256=(await byteReceiptR881(JSON.stringify(project))).sha256;
 return {...createObjective(objective,kind,project.address),sources:structuredClone(project.sources),parent:{id:project.id,sha256:parentSha256,revision:project.revision}};
}

export async function resolveObjectiveParent(storage,project){
 const ref=project?.parent;
 if(!ref)return {state:'NO_PARENT'};
 if(!id(ref.id)||!hex(ref.sha256)||!Number.isSafeInteger(ref.revision)||ref.revision<0||ref.id===project.id)return {state:'INVALID_REFERENCE'};
 const raw=storage.getItem(OBJECTIVE_PREFIX+ref.id);
 if(raw===null)return {state:'MISSING'};
 let parent;
 try{parent=await decodeObjective(raw)}catch{return {state:'INVALID_RECORD'}}
 if(parent.id!==ref.id)return {state:'INVALID_RECORD'};
 if(parent.revision!==ref.revision||(await byteReceiptR881(JSON.stringify(parent))).sha256!==ref.sha256)return {state:'CHANGED'};
 return {state:'MATCHED',project:parent,raw};
}

export function investigationWorkbookRows(report){
 if(report?.schema!=='OMEGA_OBJECTIVE_SOURCE_REPORT_V1'||!Array.isArray(report.inputs))throw Error('Source investigation required.');
 const rows=[['Original file','SHA-256','Sheet / table','Rows analyzed','Partial extraction','Column','Header','Numeric count','Blank count','Non-numeric count','Minimum','Maximum','Mean','Sample standard deviation','Overflow','Authority']];
 for(const file of report.inputs)for(const table of file.tables??[])for(const col of table.columns)rows.push([file.name,file.sha256,table.name,table.dataRows,Boolean(table.truncated),col.column,col.label,col.numericCount,col.blankCount,col.nonNumericCount,col.min??'',col.max??'',col.mean??'',col.sampleStdDev??'',col.numericalOverflow,table.authority]);
 return rows;
}
