// R1049: upgrade the existing R1029 media database without deleting clips.
// Typed stores are separate because their receipts have different authorities.
export const MEDIA_DB_R1049='omega.render.media.r1029',MEDIA_VERSION_R1049=2,VIDEO_STORE_R1049='clips',CREATION_STORE_R1049='creationBundles';
export function openRenderMediaR1049(){return new Promise((resolve,reject)=>{
 if(!globalThis.indexedDB){reject(Error('Local media storage unavailable'));return}
 const q=indexedDB.open(MEDIA_DB_R1049,MEDIA_VERSION_R1049);let blocked=false;
 q.onupgradeneeded=()=>{const db=q.result;for(const name of [VIDEO_STORE_R1049,CREATION_STORE_R1049])if(!db.objectStoreNames.contains(name))db.createObjectStore(name,{keyPath:'id'})};
 q.onerror=()=>reject(q.error||Error('Unable to open media storage'));q.onblocked=()=>{blocked=true;reject(Error('Media storage upgrade blocked; close older OMEGA tabs and retry'))};
 q.onsuccess=()=>{const db=q.result;db.onversionchange=()=>db.close();if(blocked)db.close();else resolve(db)};
})}
