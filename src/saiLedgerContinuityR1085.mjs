import {hashText} from './system/portableSha256.mjs';
export const SAI_LEDGER_KEY_R1085='omega.sai.b059.scarLedger.v1';
export const SAI_LEDGER_LIMIT_R1085=2*1024*1024;
const zero='0'.repeat(64),hex=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
// Preserve legacy canonical encoding for every JSON-representable receipt.
function canonical(value){if(value===null||typeof value!=='object')return JSON.stringify(value);if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}'}
export function verifyLedgerR1085(rows){return verifyLedgerSuffixR1096(rows,zero,0)}
// A suffix is admitted only by the caller after proving its retained prefix.
function verifyLedgerSuffixR1096(rows,previous,count){
 const fail=reason=>({passed:false,entries:count,failure_at:count+1,head:previous,reason});
 if(!Array.isArray(rows))return fail('INVALID_LEDGER');
 for(const row of rows){
  if(!row||typeof row.event!=='string'||typeof row.timestamp_utc!=='string'||!hex(row.previous_hash)||!hex(row.entry_hash)||!Object.hasOwn(row,'payload'))return fail('INVALID_ROW');
  const body={timestamp_utc:row.timestamp_utc,event:row.event,previous_hash:row.previous_hash,payload:row.payload};
  if(row.previous_hash!==previous)return fail(count===0?'MISSING_OR_ALTERED_PREFIX':'CHAIN_DISCONTINUITY');
  if(row.entry_hash!==hashText(previous+canonical(body)))return fail('HASH_MISMATCH');
  previous=row.entry_hash;count++;
 }
 return {passed:true,entries:count,head:previous};
}
export function decodeLedgerR1085(raw){if(raw===null)return [];const rows=JSON.parse(raw);if(!Array.isArray(rows))throw Error('SAI_LEDGER_INVALID');return rows}
export function appendLedgerR1085(storage,event,payload,timestamp=new Date().toISOString(),limit=SAI_LEDGER_LIMIT_R1085){
 if(typeof event!=='string'||!event.trim()||event.length>128)throw Error('SAI_LEDGER_EVENT_INVALID');
 const prior=storage.getItem(SAI_LEDGER_KEY_R1085),rows=decodeLedgerR1085(prior),proof=verifyLedgerR1085(rows);
 if(!proof.passed)throw Error('SAI_LEDGER_'+proof.reason);
 // Normalize to the stored JSON representation before hashing.
 const json=JSON.stringify(payload);if(json===undefined)throw Error('SAI_LEDGER_PAYLOAD_INVALID');
 const body={timestamp_utc:timestamp,event,previous_hash:proof.head,payload:JSON.parse(json)};
 const row={...body,entry_hash:hashText(proof.head+canonical(body))};
 const next=JSON.stringify([...rows,row]);
 if(new TextEncoder().encode(next).byteLength>limit)throw Error('SAI_LEDGER_CAPACITY_EXPORT_REQUIRED');
 if(storage.getItem(SAI_LEDGER_KEY_R1085)!==prior)throw Error('SAI_LEDGER_CONCURRENT_CHANGE');
 storage.setItem(SAI_LEDGER_KEY_R1085,next);
 if(storage.getItem(SAI_LEDGER_KEY_R1085)!==next)throw Error('SAI_LEDGER_WRITE_NOT_CONFIRMED');
 return row;
}

export const SAI_LEDGER_ARCHIVE_LIMIT_R1096=16*1024*1024;
const byteLengthR1096=s=>new TextEncoder().encode(s).byteLength;
export function exportLedgerArchiveR1096(raw){
 // Even damaged raw evidence remains exportable for forensic inspection.
 let verification;
 try{verification=verifyLedgerR1085(decodeLedgerR1085(raw))}catch{verification={passed:false,entries:0,head:null,reason:'STORED_LEDGER_UNREADABLE'}}
 return {schema:'OMEGA_SAI_LEDGER_ARCHIVE_R1096',raw,rawSha256:hashText(JSON.stringify(raw)),verification,canonicalMutation:false,authority:'LOCAL_CHAIN_INTEGRITY_NOT_SOURCE_ADMISSION'};
}
function boundedRowsR1096(raw){
 if(raw!==null&&(typeof raw!=='string'||raw.length>SAI_LEDGER_LIMIT_R1085||byteLengthR1096(raw)>SAI_LEDGER_LIMIT_R1085))throw Error('SAI_LEDGER_ARCHIVE_RAW_BUDGET');
 return decodeLedgerR1085(raw);
}
export function previewLedgerArchiveR1096(text,localRaw){
 if(typeof text!=='string'||text.length>SAI_LEDGER_ARCHIVE_LIMIT_R1096||byteLengthR1096(text)>SAI_LEDGER_ARCHIVE_LIMIT_R1096)throw Error('SAI_LEDGER_ARCHIVE_BUDGET');
 const envelope=JSON.parse(text);
 if(!envelope||typeof envelope!=='object'||!Object.hasOwn(envelope,'raw')||envelope.canonicalMutation!==false)throw Error('SAI_LEDGER_ARCHIVE_SCHEMA');
 if(envelope.schema!==undefined&&envelope.schema!=='OMEGA_SAI_LEDGER_ARCHIVE_R1096')throw Error('SAI_LEDGER_ARCHIVE_SCHEMA');
 const incoming=boundedRowsR1096(envelope.raw),local=boundedRowsR1096(localRaw);
 if(envelope.schema&&(envelope.rawSha256!==hashText(JSON.stringify(envelope.raw))||envelope.authority!=='LOCAL_CHAIN_INTEGRITY_NOT_SOURCE_ADMISSION'))throw Error('SAI_LEDGER_ARCHIVE_DIGEST');
 // Intent: extend verified history. Validate the existing authority once,
 // establish exact prefix equality, then hash only the introduced entries.
 const before=verifyLedgerR1085(local);
 if(!before.passed)throw Error('SAI_LEDGER_ARCHIVE_'+before.reason);
 if(incoming.length<local.length)throw Error('SAI_LEDGER_ARCHIVE_ROLLBACK_REFUSED');
 for(let i=0;i<local.length;i++)if(canonical(local[i])!==canonical(incoming[i]))throw Error('SAI_LEDGER_ARCHIVE_DIVERGENT_HISTORY');
 const suffix=incoming.slice(local.length),after=verifyLedgerSuffixR1096(suffix,before.head,before.entries);
 if(!after.passed)throw Error('SAI_LEDGER_ARCHIVE_'+after.reason);
 if(envelope.verification?.passed!==true||envelope.verification.entries!==after.entries||envelope.verification.head!==after.head)throw Error('SAI_LEDGER_ARCHIVE_VERIFICATION_MISMATCH');
 const added=suffix.length;
 const change={intent:'EXTEND_VERIFIED_LEDGER_WITHOUT_REWRITING_PREFIX',transformation:'APPEND_ONLY_SUFFIX',
  before:{entries:before.entries,head:before.head,bytes:localRaw===null?0:byteLengthR1096(localRaw)},
  after:{entries:after.entries,head:after.head,bytes:added?byteLengthR1096(envelope.raw):localRaw===null?0:byteLengthR1096(localRaw)},
  prefixEntriesPreserved:local.length,prefixEntriesHashed:local.length,suffixEntriesHashed:added,duplicatePrefixEntriesHashed:0,
  appendedEntryHashes:suffix.map(row=>row.entry_hash)};
 const measured={...change,entryDelta:change.after.entries-change.before.entries,byteDelta:change.after.bytes-change.before.bytes};
 return {status:added?'VERIFIED_EXTENSION':'ALREADY_CURRENT',localEntries:local.length,incomingEntries:incoming.length,added,head:after.head,localRawSha256:hashText(JSON.stringify(localRaw)),archiveSha256:hashText(text),change:{...measured,changeSha256:hashText(JSON.stringify(measured))},canonicalMutation:false};
}
export function restoreLedgerArchiveR1096(storage,text,preview){
 const prior=storage.getItem(SAI_LEDGER_KEY_R1085);
 const current=previewLedgerArchiveR1096(text,prior);
 if(JSON.stringify(current)!==JSON.stringify(preview))throw Error('SAI_LEDGER_ARCHIVE_PREVIEW_CHANGED');
 if(!current.added)return current;
 const next=JSON.parse(text).raw;
 if(storage.getItem(SAI_LEDGER_KEY_R1085)!==prior)throw Error('SAI_LEDGER_CONCURRENT_CHANGE');
 storage.setItem(SAI_LEDGER_KEY_R1085,next);
 if(storage.getItem(SAI_LEDGER_KEY_R1085)!==next)throw Error('SAI_LEDGER_WRITE_NOT_CONFIRMED');
 return current;
}
