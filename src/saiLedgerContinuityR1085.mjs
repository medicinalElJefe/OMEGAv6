import {hashText} from './system/portableSha256.mjs';
export const SAI_LEDGER_KEY_R1085='omega.sai.b059.scarLedger.v1';
export const SAI_LEDGER_LIMIT_R1085=2*1024*1024;
const zero='0'.repeat(64),hex=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
// Preserve legacy canonical encoding for every JSON-representable receipt.
function canonical(value){if(value===null||typeof value!=='object')return JSON.stringify(value);if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}'}
export function verifyLedgerR1085(rows){
 let previous=zero,count=0;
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
