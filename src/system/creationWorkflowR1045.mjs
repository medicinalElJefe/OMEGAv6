import {isLandscapeR1055,landscapeSamplesR1055,landscapeSvgR1055} from './landscapeRepresentationR1055.mjs';
import {validateStudioProjectR977,encodeStudioProjectR977,decodeStudioProjectR977,coordinatesR881,rowIdR881,coordinateRouteR884,antipodeR881,byteReceiptR881,dodecaShellObjR988,dodecaShellPointR988,STUDIO_PROJECT_PREFIX_R1025} from './creationCanonR881.mjs';
import {somaWavR1045} from '../somaPacketR1045.mjs';
export const CREATION_HANDOFF_R1045='omega.r881.sai-handoff';
const sourceKeys=['continuity','plasticity','contradiction','burden','evidence','scar','rsc','geometry','stability'];
function sourceRecord(record,address){
 if(!record||!Number.isInteger(address)||address<0||address>=20736||record.address!==address||record.stateId!==address+1||!record.metrics||!sourceKeys.every(k=>typeof record.metrics[k]==='number'&&Number.isFinite(record.metrics[k])))throw Error('SOURCE_PACKET_IDENTITY_OR_METRICS_INVALID');
 return {address,stateId:record.stateId,metrics:Object.fromEntries(sourceKeys.map(k=>[k,record.metrics[k]])),authority:'CURRENT_PACKAGED_PROJECTED_SOURCE_NOT_EMPIRICAL'};
}
export async function prepareCreationProjectR1045(storage,session,record,options){
 const source=sourceRecord(record,record?.address),objective=String(options?.objective??'').trim();
 if(!objective||objective.length>1200)throw Error('EXPLICIT_CREATIVE_OBJECTIVE_REQUIRED');
 const project='sai-'+crypto.randomUUID(),scene=validateStudioProjectR977({project,title:objective.slice(0,160),prompt:objective,mode:options.mode,rotation:22,color:'#5fcecb',spiral:options.spiral===true,materialPhase:0,address:source.address,assets:[],...(options.landscape===undefined?{}:{landscape:options.landscape})}),packet=await encodeStudioProjectR977(scene);
 await decodeStudioProjectR977(packet);
 return persistCreationHandoffR1049(storage,session,scene,packet,source);
}
async function persistCreationHandoffR1049(storage,session,scene,packet,source){
 const project=scene.project,key=STUDIO_PROJECT_PREFIX_R1025+project;if(storage.getItem(key)!==null)throw Error('PROJECT_ID_COLLISION');
 const handoff={project,address:source.address,packetSha256:(await byteReceiptR881(packet)).sha256,sourceSha256:(await byteReceiptR881(source)).sha256};
 storage.setItem(key,packet);
 try{session.setItem(CREATION_HANDOFF_R1045,JSON.stringify(handoff))}catch(e){storage.removeItem(key);throw e}
 return handoff;
}
export async function restoreCreationProjectR1049(storage,session,files,manifest,readRecord){
 await verifyCreationBundleR1045(files,manifest);
 const original=await decodeStudioProjectR977(new TextDecoder().decode(files['project.json'])),source=sourceRecord(readRecord(original.address),original.address);
 if((await byteReceiptR881(source)).sha256!==manifest.sourceSha256)throw Error('CREATION_REOPEN_SOURCE_CHANGED');
 const scene=validateStudioProjectR977({...original,project:'sai-'+crypto.randomUUID()}),packet=await encodeStudioProjectR977(scene);
 return persistCreationHandoffR1049(storage,session,scene,packet,source);
}
export async function readCreationHandoffR1045(storage,session,readRecord,{consume=true}={}){
 const raw=session.getItem(CREATION_HANDOFF_R1045);if(!raw)return null;
 if(raw.length>1024)throw Error('CREATION_HANDOFF_BOUND');
 const h=JSON.parse(raw);
 if(!/^sai-[a-f0-9-]{36}$/.test(h?.project)||!Number.isInteger(h.address)||h.address<0||h.address>=20736)throw Error('CREATION_HANDOFF_INVALID');
 const packet=storage.getItem(STUDIO_PROJECT_PREFIX_R1025+h.project);
 if(!packet||(await byteReceiptR881(packet)).sha256!==h.packetSha256)throw Error('CREATION_HANDOFF_PROJECT_DIGEST_MISMATCH');
 const scene=await decodeStudioProjectR977(packet);
 if(scene.project!==h.project||scene.address!==h.address||(await byteReceiptR881(sourceRecord(readRecord(h.address),h.address))).sha256!==h.sourceSha256)throw Error('CREATION_HANDOFF_SOURCE_MISMATCH');
 if(session.getItem(CREATION_HANDOFF_R1045)!==raw)throw Error('CREATION_HANDOFF_CHANGED_DURING_VERIFICATION');
 if(consume)session.removeItem(CREATION_HANDOFF_R1045);return scene;
}
const bytes=x=>typeof x==='string'?new TextEncoder().encode(x):x;
const steps=[['SOURCE',[]],['GEOMETRY',['SOURCE']],['RENDER',['GEOMETRY']],['SOMA',['SOURCE']],['PROJECT',['SOURCE','RENDER']],['RETURN',['RENDER','SOMA','PROJECT']]];
const stripMaterial=svg=>svg.replace(/<metadata>[\s\S]*?<\/metadata>/,'').replace(/\b(fill|stroke)="#[0-9a-f]{6}"/gi,'$1="#material"');
export async function executeCreationWorkflowR1045({scene:raw,record,points,renderSvg,signal,onStep=()=>{},yieldControl=async()=>{}}){
 const scene=validateStudioProjectR977(raw),source=sourceRecord(record,scene.address),receipts=[],files={},stages=[];
 const checkpoint=()=>{if(signal?.aborted)throw Error('CREATION_WORKFLOW_CANCELLED')};
 const stage=async(id,fn)=>{checkpoint();const entry=steps.find(x=>x[0]===id);if(!entry||entry[1].some(dep=>!stages.some(s=>s.id===dep)))throw Error('CREATION_DEPENDENCY_MISSING');onStep(id);const result=await fn();checkpoint();stages.push({id,dependsOn:entry[1],state:'RETURNED',receipt:(await byteReceiptR881(result)).sha256});await yieldControl();checkpoint();return result};
 const add=async(name,content,origin)=>{const data=bytes(content);if(!(data instanceof Uint8Array)||!data.length||data.length>32*1024*1024)throw Error('CREATION_ARTIFACT_BOUNDS');const r=await byteReceiptR881(data,{source:origin,proofTier:'DER'});files[name]=data;receipts.push({name,sha256:r.sha256,byteSize:r.byteSize,proofTier:'DER',source:origin});return r.sha256};
 await stage('SOURCE',async()=>{await add('source.json',JSON.stringify(source),'PACKAGED_SOURCE_PROJECTION');return source});
 const route=await stage('GEOMETRY',async()=>{
  if(!Array.isArray(points)||points.length!==20736)throw Error('GEOMETRY_CENSUS_MISMATCH');
  if(isLandscapeR1055(scene.mode)&&JSON.stringify(points)!==JSON.stringify(landscapeSamplesR1055(scene.rotation,scene.landscape)))throw Error('LANDSCAPE_RAY_REPLAY_MISMATCH');
  for(let i=0;i<points.length;i++){const p=points[i],q=coordinatesR881(i);if(p?.rowId!==i||rowIdR881(p)!==i||!['x','y','z'].every(k=>Number.isFinite(p[k]))||['d','p','r','l'].some(k=>p[k]!==q[k]))throw Error('GEOMETRY_ADDRESS_MISMATCH');if(scene.mode==='dodecahedron'){const e=dodecaShellPointR988(i);if(['x','y','z'].some(k=>p[k]!==e[k]))throw Error('SHELL_REPLAY_MISMATCH')}}
  const route=coordinateRouteR884(scene.address,antipodeR881(scene.address));
  await add('coordinates.csv','rowId,d,p,r,l,x,y,z\n'+points.map(p=>[p.rowId,p.d,p.p,p.r,p.l,p.x,p.y,p.z].join(',')).join('\n')+'\n',isLandscapeR1055(scene.mode)?'R1055_AUTHORED_SCENE_RAY_SAMPLES':'CF-D0001/2/3');
  if(scene.mode==='dodecahedron')await add('shells.obj',dodecaShellObjR988(),'R988_FORMAL_SHELL_PROJECTION');
  return route;
 });
 await stage('RENDER',async()=>{
  if(typeof renderSvg!=='function')throw Error('EXISTING_STUDIO_RENDERER_REQUIRED');
  const plain=renderSvg(points,scene.mode,scene.rotation,scene.color,scene.title,false,0),svg=scene.spiral?renderSvg(points,scene.mode,scene.rotation,scene.color,scene.title,true,scene.materialPhase):plain;
  if(typeof svg!=='string'||!svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')||stripMaterial(svg)!==stripMaterial(plain)||/<script\b|<foreignObject\b|\bon\w+\s*=|\bhref\s*=/i.test(svg))throw Error('STUDIO_RENDER_OR_MATERIAL_INVARIANT_FAILED');
  const count=(svg.match(/data-row="/g)||[]).length,edges=(svg.match(/data-src="/g)||[]).length;
  if(scene.mode==='landscape-spiral'?svg!==landscapeSvgR1055(points,scene.mode,scene.rotation,scene.color,scene.spiral,scene.materialPhase):scene.mode==='tessellation'?edges!==57024:count!==20736)throw Error('RENDER_ADDRESS_CENSUS_MISMATCH');
  return {sha256:await add('composition.svg',svg,'R881_EXISTING_STUDIO_RENDERER'),count,edges,materialGeometryPreserved:true};
 });
 const audio=await stage('SOMA',async()=>{const wav=somaWavR1045(source);await add('sonification.wav',wav.bytes,'R784_SOMA_SHARED_PACKET_CONTROLS');await add('audio.json',JSON.stringify(wav.metadata),'R1045_PCM_EXPORT');return wav.metadata});
 await stage('PROJECT',async()=>{const packet=await encodeStudioProjectR977(scene);await decodeStudioProjectR977(packet);return {sha256:await add('project.json',packet,'R977_EXISTING_PROJECT_PACKET')}});
 await stage('RETURN',async()=>{for(const row of receipts){const proof=await byteReceiptR881(files[row.name]);if(proof.sha256!==row.sha256||proof.byteSize!==row.byteSize)throw Error('CREATION_ARTIFACT_REPLAY_FAILED')}return receipts});
 const manifest={schema:'OMEGA_SAI_CREATION_RETURN_R1045',address:scene.address,stateId:source.stateId,objective:scene.prompt,sourceSha256:(await byteReceiptR881(source)).sha256,stages,route,artifacts:receipts,audio,authority:'DETERMINISTIC_EXISTING_STUDIO_AND_SOMA_PROCEDURE_NOT_NEURAL_OR_EMPIRICAL',canonicalMutation:false};
 files['manifest.json']=bytes(JSON.stringify(manifest,null,2));return {files,manifest};
}
export async function verifyCreationBundleR1045(files,manifest){
 if(manifest?.schema!=='OMEGA_SAI_CREATION_RETURN_R1045'||manifest.canonicalMutation!==false||!Array.isArray(manifest.artifacts)||manifest.artifacts.length<6||manifest.artifacts.length>7||!Array.isArray(manifest.stages)||manifest.stages.length!==steps.length||manifest.stages.some((s,i)=>s?.id!==steps[i][0]||s.state!=='RETURNED'||JSON.stringify(s.dependsOn)!==JSON.stringify(steps[i][1])||!(/^[a-f0-9]{64}$/.test(s.receipt||''))))throw Error('CREATION_MANIFEST_INVALID');
 const expected=new Set(['source.json','coordinates.csv','composition.svg','sonification.wav','audio.json','project.json']);
 const scene=await decodeStudioProjectR977(new TextDecoder().decode(files['project.json']));
 const source=JSON.parse(new TextDecoder().decode(files['source.json'])),normalized=sourceRecord(source,scene.address);
 if(scene.address!==manifest.address||source.stateId!==manifest.stateId||scene.prompt!==manifest.objective||(await byteReceiptR881(normalized)).sha256!==manifest.sourceSha256||JSON.stringify(source)!==JSON.stringify(normalized))throw Error('CREATION_BUNDLE_SOURCE_IDENTITY_MISMATCH');
 if(scene.mode==='dodecahedron')expected.add('shells.obj');
 if(Object.keys(files).length!==expected.size+1||manifest.artifacts.length!==expected.size||!files['manifest.json']||JSON.stringify(JSON.parse(new TextDecoder().decode(files['manifest.json'])))!==JSON.stringify(manifest))throw Error('CREATION_BUNDLE_CENSUS_INVALID');
 for(const row of manifest.artifacts){if(!expected.delete(row.name)||!(files[row.name] instanceof Uint8Array))throw Error('CREATION_BUNDLE_ARTIFACT_INVALID');const p=await byteReceiptR881(files[row.name]);if(p.sha256!==row.sha256||p.byteSize!==row.byteSize)throw Error('CREATION_BUNDLE_DIGEST_MISMATCH')}
 if(expected.size!==0)throw Error('CREATION_BUNDLE_ARTIFACT_MISSING');
 if(isLandscapeR1055(scene.mode)){const points=landscapeSamplesR1055(scene.rotation,scene.landscape),csv='rowId,d,p,r,l,x,y,z\n'+points.map(p=>[p.rowId,p.d,p.p,p.r,p.l,p.x,p.y,p.z].join(',')).join('\n')+'\n';if(new TextDecoder().decode(files['coordinates.csv'])!==csv||new TextDecoder().decode(files['composition.svg'])!==landscapeSvgR1055(points,scene.mode,scene.rotation,scene.color,scene.spiral,scene.materialPhase))throw Error('LANDSCAPE_BUNDLE_REPLAY_MISMATCH')}
 const replay=somaWavR1045(normalized),audio=JSON.parse(new TextDecoder().decode(files['audio.json']));
 if(JSON.stringify(audio)!==JSON.stringify(replay.metadata)||JSON.stringify(manifest.audio)!==JSON.stringify(replay.metadata)||(await byteReceiptR881(replay.bytes)).sha256!==(await byteReceiptR881(files['sonification.wav'])).sha256)throw Error('CREATION_BUNDLE_AUDIO_REPLAY_MISMATCH');
 const route=coordinateRouteR884(scene.address,antipodeR881(scene.address));
 if(JSON.stringify(route)!==JSON.stringify(manifest.route))throw Error('CREATION_ROUTE_REPLAY_MISMATCH');
 const svg=new TextDecoder().decode(files['composition.svg']),count=(svg.match(/data-row="/g)||[]).length,edges=(svg.match(/data-src="/g)||[]).length;
 const renderSha=(await byteReceiptR881(files['composition.svg'])).sha256,projectSha=(await byteReceiptR881(files['project.json'])).sha256;
 const values=[normalized,route,{sha256:renderSha,count,edges,materialGeometryPreserved:true},replay.metadata,{sha256:projectSha},manifest.artifacts];
 for(let i=0;i<steps.length;i++)if((await byteReceiptR881(values[i])).sha256!==manifest.stages[i].receipt)throw Error('CREATION_STAGE_RECEIPT_MISMATCH '+steps[i][0]);
 return true;
}
