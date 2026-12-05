import {execFileSync} from 'node:child_process';
import path from 'node:path';
import ts from 'typescript';
import {hashText} from '../../src/system/portableSha256.mjs';
import {parseConvergenceBacklogR388,selectNextConvergenceItemR388,evaluateCurrentConvergenceSourceR507,declineHoldDispositionR509} from '../../src/system/convergenceBacklogR388.js';
import {contractLaneR509} from '../../src/system/capabilityContractsR509.js';
const matrixPath='docs/OMEGA_MISSING_CAPABILITY_CONVERGENCE_R386.md';
const statePath='public/omega-r170-selfbuild-state.json';
const p=path.posix;
const code=/\.(?:[cm]?[jt]s|[jt]sx)$/;
const ext=['','.ts','.tsx','.js','.jsx','.mjs','.mts','.cjs','.cts','.json','.css'];
const validPath=x=>typeof x==='string'&&x.length<=512&&!x.startsWith('/')&&!x.includes('\\')&&p.normalize(x)===x&&!x.startsWith('../');
function imports(file,text){
 if(!code.test(file))return [];
 const tree=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true);
 const found=new Set();
 const walk=n=>{
  if((ts.isImportDeclaration(n)||ts.isExportDeclaration(n))&&n.moduleSpecifier&&ts.isStringLiteralLike(n.moduleSpecifier))found.add(n.moduleSpecifier.text);
  if(ts.isCallExpression(n)&&(n.expression.kind===ts.SyntaxKind.ImportKeyword||(ts.isIdentifier(n.expression)&&n.expression.text==='require'))&&n.arguments.length===1&&ts.isStringLiteralLike(n.arguments[0]))found.add(n.arguments[0].text);
  ts.forEachChild(n,walk);
 };walk(tree);return [...found].sort();
}
function resolveRelative(from,spec,tree){
 const clean=spec.split('?')[0].split('#')[0],base=p.normalize(p.join(p.dirname(from),clean));
 if(!validPath(base))return null;
 const candidates=[...ext.map(e=>base+e),...ext.slice(1).map(e=>p.join(base,'index'+e))];
 if(/\.[cm]?js$/.test(base))candidates.push(base.replace(/\.js$/,'.ts'),base.replace(/\.js$/,'.tsx'),base.replace(/\.mjs$/,'.mts'),base.replace(/\.cjs$/,'.cts'));
 return candidates.find(x=>tree.has(x))??null;
}
/** A deterministic read-only source dependency closure, not a build or provider proof. */
export function inspectBuildNeedR1100({markdown,state,tree,read,head,itemId,maxFiles=128,maxDepth=4}){
 if(typeof markdown!=='string'||!state||!(tree instanceof Map)||typeof read!=='function'||!/^[a-f0-9]{40}$/.test(head)||!Number.isSafeInteger(maxFiles)||maxFiles<1||maxFiles>512||!Number.isSafeInteger(maxDepth)||maxDepth<0||maxDepth>12)throw Error('BUILD_NEED_INPUT');
 const items=parseConvergenceBacklogR388(markdown);
 const advanced=[...new Set([...(state.r388AdvancedItemIds||[]),...(state.r388CanonicalAdvancements||[]).filter(x=>x.status==='RELEASE_CLEAN').map(x=>x.itemId)])];
 const held=(state.r388Receipts||[]).slice(-8).flatMap(x=>x.declinedItemScars||[]);
 const selection=selectNextConvergenceItemR388({markdown,advancedItemIds:advanced,heldItemEvidence:held});
 const item=itemId?items.find(x=>x.id===itemId):selection.selected||selection.selectedProof;
 if(itemId&&!item)throw Error('UNKNOWN_BUILD_NEED');
 const overview={total:selection.total,remaining:selection.remaining,potential:selection.potential,contractDebt:selection.heldNeedsAcceptanceContract,governanceDebt:selection.heldGovernance,externalEvidenceDebt:selection.externalEvidenceDebt,browserProofDebt:selection.liveBrowserProofDebt};
 const lane=item?contractLaneR509(item):null,hold=item?declineHoldDispositionR509(item,held):null;
 const contract=item?.acceptanceContract;
 const roots=[...new Set([...(item?.affected||[]),...(contract?.sourcePaths||[]),...(contract?.sourcePredicates||[]).map(x=>x.path),...(contract?.currentSourceProof?.requiredPathTokens||[]).map(x=>x.path)])].sort();
 const queue=roots.map(file=>({file,depth:0})),seen=new Set(),nodes=[],edges=[],missing=[],unexamined=[],sourceFiles=[];
 while(queue.length){
  const {file,depth}=queue.shift();if(seen.has(file))continue;seen.add(file);
  if(nodes.length>=maxFiles||depth>maxDepth){unexamined.push(file);continue}
  const sha=validPath(file)?tree.get(file):null;
  if(!sha||!/^[a-f0-9]{40}$/.test(sha)){missing.push({file,reason:'NOT_IN_EXACT_TREE'});continue}
  let text;try{text=read(file)}catch{missing.push({file,reason:'SOURCE_UNAVAILABLE'});continue}
  if(typeof text!=='string'){missing.push({file,reason:'SOURCE_UNAVAILABLE'});continue}
  nodes.push({file,sha,depth,sha256:hashText(text)});sourceFiles.push({path:file,sha,text});
  for(const specifier of imports(file,text)){
   if(!specifier.startsWith('.')){edges.push({from:file,specifier,to:null,kind:'EXTERNAL_OR_ALIAS_UNRESOLVED'});continue}
   const to=resolveRelative(file,specifier,tree);edges.push({from:file,specifier,to,kind:to?'RELATIVE_SOURCE':'UNRESOLVED_RELATIVE'});
   if(to&&!seen.has(to))queue.push({file:to,depth:depth+1});
   else if(!to)missing.push({file,specifier,reason:'RELATIVE_DEPENDENCY_UNRESOLVED'});
  }
 }
 const proof=item?evaluateCurrentConvergenceSourceR507({item,sourceFiles}):null;
 const predicates=(contract?.sourcePredicates||[]).map(q=>{const source=sourceFiles.find(f=>f.path===q.path);return {path:q.path,read:!!source,missingTokens:(q.allOf||[]).filter(t=>!source?.text.includes(t))}});
 const recorded=!!item&&(item.completed||advanced.includes(item.id));
 const disposition=!item?'NO_CURRENT_ELIGIBLE_TARGET':recorded?'RECORDED_REQUIRES_ACCEPTANCE_AUDIT':hold.held?'HELD_BY_EXISTING_DECLINE':!contract?'ACCEPTANCE_CONTRACT_REQUIRED':lane.state==='INVALID_CAPABILITY_CONTRACT'?'INVALID_CONTRACT':missing.length||unexamined.length?'DEPENDENCY_RECOVERY_REQUIRED':proof?.satisfied?'CURRENT_SOURCE_PROOF_CANDIDATE':lane.mutationReady?'GOVERNED_REPAIR_CANDIDATE':lane.liveBrowserProofReady?'BROWSER_PROOF_REQUIRED':lane.externalEvidenceReady?'EXTERNAL_EVIDENCE_REQUIRED':'PROOF_OR_GOVERNANCE_REQUIRED';
 const body={schema:'OMEGA_DIRECTED_BUILD_NEED_R1100',head,matrixSha256:hashText(markdown),stateSha256:hashText(JSON.stringify(state)),overview,need:item||null,lane,hold,recorded,roots,graph:{nodes,edges,missing,unexamined,maxFiles,maxDepth,staticRelativeClosureOnly:true},predicates,proof,disposition,requiredWorkflows:item?.expectedProofs||[],sourceMutationAuthorized:false,canonicalAdmission:false,productionAdmission:false};
 return {...body,sha256:hashText(JSON.stringify(body))};
}
export function inspectCheckoutBuildNeedR1100(root=process.cwd(),itemId){
 const git=args=>execFileSync('git',args,{cwd:root,encoding:'utf8',timeout:15000,maxBuffer:32*1024*1024});
 const head=git(['rev-parse','HEAD']).trim();
 const tree=new Map(git(['ls-tree','-r','-z',head]).split('\0').filter(Boolean).flatMap(row=>{const m=row.match(/^100(?:644|755) blob ([0-9a-f]{40})\t([\s\S]+)$/);return m?[[m[2],m[1]]]:[]}));
 const read=file=>{if(!validPath(file)||!tree.has(file))throw Error('UNTRACKED_SOURCE');return git(['show',head+':'+file])};
 return inspectBuildNeedR1100({markdown:read(matrixPath),state:JSON.parse(read(statePath)),tree,read,head,itemId});
}
