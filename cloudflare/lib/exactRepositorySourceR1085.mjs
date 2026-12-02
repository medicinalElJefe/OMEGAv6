// Reuse the R1084 immutable-tree recovery path for product proof and repair.
export function exactRepositorySourceR1085({head,readCommit,readTree,readFile,blobSha}){
 const hex=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
 if(!hex(head))throw Error('R1085_INVALID_HEAD');
 const trees=new Map(),files=new Map();
 let commit;
 async function tree(sha){
  if(!hex(sha))throw Error('R1085_INVALID_TREE');
  if(!trees.has(sha))trees.set(sha,Promise.resolve().then(()=>readTree(sha)));
  const t=await trees.get(sha);
  if(t?.truncated||!Array.isArray(t?.tree))throw Error('R1085_INCOMPLETE_TREE');
  return t.tree;
 }
 async function inspect(path){
  const parts=typeof path==='string'?path.split('/'):[];
  if(!parts.length||parts.length>20||parts.some(p=>!p||p==='.'||p==='..'||!/^[A-Za-z0-9_.-]+$/.test(p)))throw Error('R1085_INVALID_PATH');
  if(!commit)commit=Promise.resolve().then(()=>readCommit(head));
  const c=await commit;
  if(c?.sha!==head||!hex(c?.tree?.sha))throw Error('R1085_COMMIT_IDENTITY');
  let sha=c.tree.sha,entry;
  for(let i=0;i<parts.length;i++){
   const matches=(await tree(sha)).filter(x=>x.path===parts[i]);
   if(matches.length===0)return null;
   if(matches.length!==1)throw Error('R1085_AMBIGUOUS_TREE_ENTRY');
   entry=matches[0];
   if(!hex(entry.sha))throw Error('R1085_INVALID_ENTRY_SHA');
   if(i<parts.length-1){if(entry.type!=='tree'||entry.mode!=='040000')throw Error('R1085_NON_DIRECTORY');sha=entry.sha}
   else if(entry.type!=='blob'||entry.mode!=='100644')throw Error('R1085_NON_REGULAR_SOURCE');
  }
  const file=await readFile(path,head);
  if(file?.path!==path||file.sha!==entry.sha||typeof file.text!=='string'||await blobSha(file.text)!==entry.sha)throw Error('R1085_SOURCE_BYTE_IDENTITY');
  return Object.freeze({path,sha:file.sha,text:file.text,sourceHead:head});
 }
 return {read(path){if(!files.has(path))files.set(path,inspect(path));return files.get(path)}};
}
