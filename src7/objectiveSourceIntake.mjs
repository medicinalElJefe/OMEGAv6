// Local source ingestion: no upload, macro execution, formula evaluation or
// external relationship traversal. Retain exact original compressed bytes.
import {unzipSync} from 'fflate';
import {byteReceiptR881} from '../src/system/creationCanonR881.mjs';
const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
const encoder=new TextEncoder();
export const SOURCE_MAX=65536;
export function bytesBase64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
export function fromBase64(s){if(typeof s!=='string'||s.length>Math.ceil(SOURCE_MAX/3)*4||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error('Source byte encoding invalid.');const out=Uint8Array.from(atob(s),c=>c.charCodeAt(0));if(!out.length||out.length>SOURCE_MAX||bytesBase64(out)!==s)throw Error('Source byte bound.');return out}
function safeOfficeArchive(bytes){
 let expanded=0;const seen=new Set();
 const files=unzipSync(bytes,{filter:entry=>{
  const n=entry.name;
  if(seen.size>=256||seen.has(n)||n.startsWith('/')||n.includes('\\')||n.includes('\0')||n.split('/').includes('..')||!Number.isSafeInteger(entry.originalSize)||entry.originalSize<0||entry.originalSize>2*1024*1024)throw Error('Office archive entry refused.');
  seen.add(n);expanded+=entry.originalSize;if(expanded>4*1024*1024)throw Error('Office expanded-byte bound.');
  if(/vbaProject|activeX|embeddings\//i.test(n))throw Error('Embedded executable content refused.');
  return /\.(xml|rels)$/i.test(n);
 }});
 for(const [name,raw] of Object.entries(files)){const s=decoder.decode(raw);if(/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('Office DTD/entity refused: '+name)}
 return files;
}
function parseXml(bytes){if(!bytes)throw Error('Required Office XML missing.');const doc=new DOMParser().parseFromString(decoder.decode(bytes),'application/xml');if(doc.documentElement.localName==='parsererror'||doc.getElementsByTagName('parsererror').length)throw Error('Invalid Office XML.');return doc}
export async function extractOfficeSource(bytes,format){
 const files=safeOfficeArchive(bytes);let content,coverage;
 if(format==='xlsx'){
  const wb=parseXml(files['xl/workbook.xml']),rels=parseXml(files['xl/_rels/workbook.xml.rels']);
  const relationship=new Map(Array.from(rels.getElementsByTagName('*')).filter(e=>e.localName==='Relationship').map(e=>[e.getAttribute('Id'),e]));
  const sheets=Array.from(wb.getElementsByTagName('*')).filter(e=>e.localName==='sheet');
  if(!sheets.length||sheets.length>12)throw Error('Workbook must contain 1–12 sheets within local intake bounds.');
  const {readXlsxLite}=await import('../src/xlsxLiteR153');
  const tables=[];
  for(const sheet of sheets){
   const name=sheet.getAttribute('name'),rid=sheet.getAttribute('r:id')||sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
   const rel=relationship.get(rid),target=rel?.getAttribute('Target')||'';
   if(!name||!rel||rel.getAttribute('TargetMode')==='External'||!/(?:^|\/)worksheet$/.test(rel.getAttribute('Type')||'')||!/^\/?(?:xl\/)?worksheets\/[A-Za-z0-9_.-]+\.xml$/.test(target))throw Error('Unsupported worksheet relationship.');
   const path='xl/'+target.replace(/^\//,'').replace(/^xl\//,'');
   const doc=parseXml(files[path]),rows=Array.from(doc.getElementsByTagName('*')).filter(e=>e.localName==='row');
   const rowNumbers=rows.slice(0,200).map((e,i)=>Number(e.getAttribute('r')||i+1));
   if(rowNumbers.some((n,i)=>!Number.isSafeInteger(n)||n<1||n>1048576||(i>0&&n<=rowNumbers[i-1])))throw Error('Worksheet row identity refused.');
   const data=readXlsxLite(bytes.buffer,200,32,name,files);
   if(data.rows.length!==rowNumbers.length||data.sheetName!==name)throw Error('Workbook extraction identity mismatch.');
   tables.push({name,rowNumbers,rows:data.rows,formulas:data.formulas,truncated:data.truncated});
  }
  content=JSON.stringify({schema:'OMEGA_WORKBOOK_EXTRACT_V1',tables});
  coverage={sheets:tables.length,rows:tables.reduce((n,t)=>n+t.rows.length,0),formulas:tables.reduce((n,t)=>n+t.formulas.length,0),truncated:tables.some(t=>t.truncated),formulaAuthority:'ORIGINAL_FORMULA_TEXT_AND_CACHED_VALUES_ONLY'};
 }else if(format==='docx'){
  const doc=parseXml(files['word/document.xml']);
  const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const body=doc.getElementsByTagNameNS(ns,'body')[0];if(!body)throw Error('Word body missing.');
  const paras=Array.from(body.getElementsByTagNameNS(ns,'p'));
  const paragraphs=paras.map((p,i)=>({paragraph:i+1,text:Array.from(p.getElementsByTagNameNS(ns,'t')).map(t=>t.textContent||'').join('')}));
  content=JSON.stringify({schema:'OMEGA_WORD_BODY_EXTRACT_V1',paragraphs});
  coverage={paragraphs:paragraphs.length,scope:'MAIN_DOCUMENT_BODY_TEXT_ONLY',truncated:false};
 }else throw Error('Unsupported Office format.');
 if(encoder.encode(content).length>SOURCE_MAX)throw Error('Extracted content exceeds 64 KiB; select a smaller document.');
 return {text:content,coverage};
}
export async function makeOfficeSource(file,bytes,format){
 const {text,coverage}=await extractOfficeSource(bytes,format);
 return {name:file.name.slice(0,256),format,text,coverage,byteSize:bytes.length,originalBase64:bytesBase64(bytes),sha256:(await byteReceiptR881(bytes)).sha256,textSha256:(await byteReceiptR881(text)).sha256};
}
export async function verifyOfficeSource(s,{replay=false}={}){
 const bytes=fromBase64(s.originalBase64);
 if(bytes.length!==s.byteSize||(await byteReceiptR881(bytes)).sha256!==s.sha256||(await byteReceiptR881(s.text)).sha256!==s.textSha256)throw Error('Office original or extraction digest mismatch.');
 if(replay){const extracted=await extractOfficeSource(bytes,s.format);if(extracted.text!==s.text||JSON.stringify(extracted.coverage)!==JSON.stringify(s.coverage))throw Error('Office extraction replay mismatch.')}
 return bytes;
}
// Strict CSV parsing with quoted fields and embedded line endings; no
// spreadsheet formula execution. All values remain literal source strings.
export function parseSourceCsv(text){
 const rows=[];let row=[],field='',quoted=false,closed=false;
 const push=()=>{if(row.length>=32)throw Error('CSV exceeds 32-column bound.');row.push(field);field='';closed=false};
 const end=()=>{push();if(rows.length>=1001)throw Error('CSV exceeds 1,001-record bound.');rows.push(row);row=[]};
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=c;continue}
  if(c==='"'&&!field&&!closed){quoted=true;continue}
  if(c===','){push();continue}
  if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;end();continue}
  if(closed||c==='"')throw Error('Invalid CSV quoting.');
  field+=c;
 }
 if(quoted)throw Error('Unclosed CSV field.');
 if(row.length||field.length||closed)end();
 if(!rows.length)throw Error('CSV is empty.');
 return rows;
}
const numeric=v=>typeof v==='number'&&Number.isFinite(v)?v:typeof v==='string'&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(v.trim())&&Number.isFinite(Number(v))?Number(v):null;
export function summarizeTable(name,rows,rowNumbers=null){
 const width=Math.max(0,...rows.map(r=>r.length));if(width>32||rows.length>1001)throw Error('Table exceeds analysis bound.');
 const columns=[];
 for(let c=0;c<width;c++){
  let count=0,blank=0,other=0,min=null,max=null,mean=0,m2=0,overflow=false;
  for(const row of rows.slice(1)){
   const v=row[c];if(v===undefined||v===null||v===''){blank++;continue}
   const n=numeric(v);if(n===null){other++;continue}
   count++;min=min===null?n:Math.min(min,n);max=max===null?n:Math.max(max,n);
   const d=n-mean;mean+=d/count;m2+=d*(n-mean);if(!Number.isFinite(mean)||!Number.isFinite(m2))overflow=true;
  }
  columns.push({column:c+1,label:String(rows[0]?.[c]??'').slice(0,160),numericCount:count,blankCount:blank,nonNumericCount:other,min,max,mean:count&&!overflow?mean:null,sampleStdDev:count>1&&!overflow?Math.sqrt(Math.max(0,m2/(count-1))):null,numericalOverflow:overflow});
 }
 return {name,headerRow:rowNumbers?.[0]??1,dataRows:Math.max(0,rows.length-1),columns,authority:'DESCRIPTIVE_STATISTICS_FIRST_RECORD_AS_HEADER'};
}
export function sourceTableAnalysis(s){
 if(s.format==='xlsx'){
  const x=JSON.parse(s.text);if(x.schema!=='OMEGA_WORKBOOK_EXTRACT_V1'||!Array.isArray(x.tables)||x.tables.length>12)throw Error('Workbook extraction shape invalid.');
  return x.tables.map(t=>({...summarizeTable(t.name,t.rows,t.rowNumbers),formulaCount:t.formulas.length,truncated:t.truncated,formulaAuthority:'CACHED_VALUES_NOT_RECALCULATED'}));
 }
 if(/\.csv$/i.test(s.name))return [summarizeTable(s.name,parseSourceCsv(s.text))];
 return [];
}
export function sourceLines(s){
 if(s.format==='xlsx')return JSON.parse(s.text).tables.flatMap(t=>t.rows.map((r,i)=>({line:t.rowNumbers[i],location:t.name+' / row '+t.rowNumbers[i],text:r.map(v=>String(v??'')).join(' | ')})));
 if(s.format==='docx')return JSON.parse(s.text).paragraphs.map(p=>({line:p.paragraph,location:'Paragraph '+p.paragraph,text:p.text}));
 return s.text.split(/\r?\n/).map((text,i)=>({line:i+1,location:'Line '+(i+1),text}));
}
