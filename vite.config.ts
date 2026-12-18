import { defineConfig } from 'vite';
import {saiCorpusAssets} from './scripts/saiCorpusAssets';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { readdirSync,statSync } from 'node:fs';
import { dirname,basename,extname,relative,resolve } from 'node:path';
 
// The Windows portable job checks out the candidate SHA directly instead of
// GitHub's synthetic PR merge. Normalize GITHUB_SHA to that checked-out source
// before emitting the existing canonical receipt; outside portable builds,
// the original GITHUB_SHA contract remains unchanged.
if(process.env.OMEGA_DESKTOP_SOURCE_SHA){
  const exact=process.env.OMEGA_DESKTOP_SOURCE_SHA;
  if(!/^[a-f0-9]{40}$/.test(exact)||process.env.GITHUB_ACTIONS!=='true')throw new Error('R882 portable source must be a GitHub Actions exact SHA');
  process.env.GITHUB_SHA=exact;
}



function governedBuildReceipt(){
  return {
    name:'omega-governed-build-receipt',
    apply:'build' as const,
    async writeBundle(){
      const canonicalUrl=String(process.env.OMEGA_PUBLIC_URL||'https://omegav6.jeffdeweyeljefe.workers.dev').replace(/\/$/,'');
      const candidateSha=String(process.env.OMEGA_CANDIDATE_SHA||'').trim()||null;
      const promotedMergeSha=String(process.env.OMEGA_PROMOTED_SHA||'').trim()||null;
      const rollbackSha=String(process.env.OMEGA_ROLLBACK_SHA||'').trim()||null;
      const declaredLineageMode=String(process.env.OMEGA_RELEASE_LINEAGE_MODE||'').trim();
      const lineageMode=['EXACT_TWO_PARENT_MERGE','EXACT_SQUASH_PR_AND_TREE'].includes(declaredLineageMode)?declaredLineageMode:null;
      const payload={
        schema:'OMEGA_GOVERNED_BUILD_RECEIPT_V1',
        state:process.env.GITHUB_ACTIONS==='true'?'PACKAGE_BUILT_BY_GITHUB_ACTIONS':'LOCAL_BUILD_UNVERIFIED',
        generatedAt:new Date().toISOString(),
        source:{repository:'medicinalElJefe/OMEGAv6',sha:String(process.env.GITHUB_SHA||'UNAVAILABLE'),branch:String(process.env.GITHUB_REF_NAME||'UNKNOWN'),role:'PACKAGED_SOURCE_SHA'},
        promotion:{candidateSha,promotedMergeSha,rollbackSha,authority:candidateSha&&promotedMergeSha&&rollbackSha?'GITHUB_MERGE_PARENTS':'EXTERNAL_RELEASE_LEDGER_REQUIRED',lineageMode},
        qa:{required:'npm install + npm run check + Vite production build + Wrangler dry-run',upstreamGate:process.env.GITHUB_ACTIONS==='true'?'WORKFLOW_VERIFY_REQUIRED':'LOCAL_BUILD_UNVERIFIED'},
        package:{builder:'Vite',output:'dist',portable:true,appDeploy:false,partition:'R109_ROUTE_DEFERRED_SPECIALISTS'},
        deployment:{authority:'GitHub Actions + Cloudflare Wrangler',canonicalUrl,publicWorkerMutationAuthority:false},
        workflow:{runId:String(process.env.GITHUB_RUN_ID||'LOCAL'),runNumber:String(process.env.GITHUB_RUN_NUMBER||'LOCAL'),name:String(process.env.GITHUB_WORKFLOW||'local build')},
        truthBoundary:'R109 uses dynamic imports to defer heavy specialist UI modules until route demand or bounded prefetch. Prefetch means module bytes are prepared; it is not capability execution, external-backend activity, native/cloud ONLINE proof, CanonState mutation or evidence admission. OMEGA_SURFACES + normalizePanel + go remain the single workstation routing authority.'
      };
      const receipt={...payload,receiptSha256:createHash('sha256').update(JSON.stringify(payload)).digest('hex')};
      await writeFile('dist/omega-build-receipt.json',JSON.stringify(receipt,null,2)+'\n','utf8');
    }
  };
}

const R1991_ENTRY_BUDGET_BYTES=500*1024;
function initialEntryBudgetR1991(){
  return {
    name:'omega-r1991-initial-entry-budget',
    apply:'build' as const,
    generateBundle(_options:any,bundle:Record<string,any>){
      const entries=Object.values(bundle).filter((item:any)=>item?.type==='chunk'&&item?.isEntry);
      if(entries.length!==1)throw new Error(`R199.1 expected one application entry chunk, found ${entries.length}`);
      const entry:any=entries[0];
      const bytes=Buffer.byteLength(String(entry.code||''),'utf8');
      if(bytes>R1991_ENTRY_BUDGET_BYTES)throw new Error(`R199.1 initial entry budget exceeded: ${entry.fileName} ${bytes} > ${R1991_ENTRY_BUDGET_BYTES} bytes. Defer specialist/home dependencies instead of raising the budget.`);
      console.log(`R199.1 INITIAL ENTRY BUDGET PASS · ${entry.fileName} · ${bytes}/${R1991_ENTRY_BUDGET_BYTES} bytes`);
    }
  };
}

function vendorChunkR109(id:string){
  const p=id.replace(/\\/g,'/');
  if(p.includes('/node_modules/react/')||p.includes('/node_modules/react-dom/')||p.includes('/node_modules/scheduler/'))return'vendor-react';
  if(p.includes('/node_modules/lucide-react/'))return'vendor-icons';
  if(p.includes('/node_modules/'))return'vendor-runtime';
  return undefined;
}

// R896: on Windows, case-insensitive NTFS can resolve './UpperComponent' to a
// different lower-camel .ts helper before the intended UpperComponent.tsx.
// Resolve extensionless source imports using exact directory-entry spelling,
// preserving normal Vite extension precedence and preserving all historical files.
function exactCaseSourceResolutionR896(){
 const candidates=['.mjs','.js','.mts','.ts','.jsx','.tsx','.json'];
 return {
  name:'omega-r896-exact-case-source-resolution',
  enforce:'pre' as const,
  resolveId(specifier:string,importer?:string){
   if(!importer||!specifier.startsWith('.')||extname(specifier))return null;
   const from=importer.split('?')[0];
   const relativeImporter=relative(process.cwd(),from).replace(/\\/g,'/');
   if(!relativeImporter.startsWith('src/')&&!relativeImporter.startsWith('src7/'))return null;
   const target=resolve(dirname(from),specifier);
   for(const extension of candidates){
    const candidate=target+extension;
    try {
     if(readdirSync(dirname(candidate)).includes(basename(candidate))&&statSync(candidate).isFile())return candidate;
    }catch{}
   }
   return null;
  }
 };
}

export default defineConfig({
  plugins: [react(),governedBuildReceipt(),initialEntryBudgetR1991(),exactCaseSourceResolutionR896(),saiCorpusAssets()],
  build: {
    outDir: 'dist',
    sourcemap: true,
    target: 'es2022',
    rollupOptions:{output:{manualChunks:vendorChunkR109}}
  }
});
