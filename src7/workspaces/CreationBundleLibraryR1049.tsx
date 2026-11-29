import {useEffect,useRef,useState} from 'react';
import {corpusState} from '../../src/corpusRuntime';
import {CREATION_BUNDLE_CHANGE_R1049,listCreationBundlesR1049,readCreationBundleR1049,removeCreationBundleR1049,reopenCreationBundleR1049} from '../../src/creationBundleStoreR1049.mjs';
export default function CreationBundleLibraryR1049({onNavigate}:{onNavigate:(route:string)=>void}){
 const [rows,setRows]=useState<any[]>([]),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const mounted=useRef(false),epoch=useRef(0),lock=useRef(false);
 const refresh=async()=>{const n=++epoch.current;try{const next=await listCreationBundlesR1049();if(mounted.current&&n===epoch.current)setRows(next)}catch(e){if(mounted.current&&n===epoch.current)setNotice(String(e))}};
 useEffect(()=>{mounted.current=true;void refresh();window.addEventListener('focus',refresh);window.addEventListener(CREATION_BUNDLE_CHANGE_R1049,refresh);return()=>{mounted.current=false;epoch.current++;window.removeEventListener('focus',refresh);window.removeEventListener(CREATION_BUNDLE_CHANGE_R1049,refresh)}},[]);
 const act=async(fn:()=>Promise<void>)=>{if(lock.current)return;lock.current=true;setBusy(true);try{await fn()}catch(e){if(mounted.current)setNotice('Creation artifact refused: '+String(e))}finally{lock.current=false;if(mounted.current)setBusy(false)}};
 const download=(id:string,receipt=false)=>void act(async()=>{const row=await readCreationBundleR1049(id);if(!mounted.current)return;const blob=receipt?new Blob([JSON.stringify(row.receipt,null,2)],{type:'application/json'}):row.blob,url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='omega-creation-'+id+(receipt?'.json':'.zip');a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);setNotice('Verified creation bytes downloaded')});
 const reopen=(id:string)=>void act(async()=>{await reopenCreationBundleR1049(id,localStorage,sessionStorage,corpusState);if(mounted.current)onNavigate('Create')});
 return <section className='o7-native-surface' data-r1049-creation-library aria-label='Retained creation workflows'>
  <h3>Retained creation workflows · {rows.length}</h3><p>Verified local SVG, geometry, audio and editable project bundles. The existing render media database retains actual ZIP bytes; no Canon or native execution claim.</p>
  <button type='button' disabled={busy} onClick={()=>void refresh()}>Refresh creation bundles</button>{notice&&<p role='status'>{notice}</p>}
  {rows.map(row=><article key={row.id} data-r1049-bundle={row.id} style={{borderTop:'1px solid #56718a',padding:'10px 0'}}><strong>{row.objective||'Creation workflow'}</strong><p>State {row.stateId} · {row.artifactCount} artifacts · {row.bytes} bytes</p><div style={{display:'flex',flexWrap:'wrap',gap:8}}>
  <button type='button' disabled={busy} onClick={()=>download(row.id)}>Download verified creation ZIP</button><button type='button' disabled={busy} onClick={()=>download(row.id,true)}>Download creation receipt</button><button type='button' disabled={busy} onClick={()=>reopen(row.id)}>Reopen editable copy</button>
  <button type='button' disabled={busy} onClick={()=>{if(window.confirm('Remove this retained creation bundle?'))void act(async()=>{await removeCreationBundleR1049(row.id);await refresh()})}}>Remove creation bundle</button>
  </div></article>)}
 </section>
}
