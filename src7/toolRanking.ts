import {OMEGA7_CAPABILITIES as catalog,searchOmega7Capabilities} from './capabilityRegistry';
import {fitRatings,goals} from '../src/gatewayContinuity.mjs';

export const toolKey='gateway.panel.feedback.v1';
export const toolLimit=384;
export type Vote=[string,string,boolean,number|null];
const byRoute=new Map<string,typeof catalog[number]>(catalog.map(c=>[c.legacyRoute,c]));
export function readVotes(raw:string|null):Vote[]{
 if(raw===null)return [];
 if(raw.length>50000)throw Error('Too many bytes');
 const list=JSON.parse(raw);
 if(!Array.isArray(list)||list.length>toolLimit)throw Error('Invalid feedback');
 for(const row of list){
  if(!Array.isArray(row)||row.length!==4||!goals.includes(row[0])||!byRoute.has(row[1])||typeof row[2]!=='boolean'||
   (row[3]!==null&&(!Number.isInteger(row[3])||row[3]<0||row[3]>=20736)))throw Error('Invalid feedback');
 }
 return list;
}
export function storeVotes(store:Storage,previous:string|null,next:Vote[]){
 const raw=next.length?JSON.stringify(next):null;
 readVotes(raw);
 if(store.getItem(toolKey)!==previous)throw Error('Reload to see updated ratings.');
 if(raw===null)store.removeItem(toolKey);else store.setItem(toolKey,raw);
 return raw;
}
// Only registered panel names leave the matcher. No prompts, URLs or action parameters.
const intents:[RegExp,string[]][]=[
 [/\b(phones?|iphone|ipad|pair|pairing|devices?|portal|runner|hybrid link|connect my pc)\b/,['Hybrid Link']],
 [/\b(code|programming|debug|bugs?|compile|software|apps?|program|github)\b/,['Development','Quality Compiler','Build Out']],
 [/\b(repair|fix|build|install)\b/,['Build Out','Development']],
 [/\b(visual traversal|seven star|historical rh|source lenses|visual instrument)\b/,['Visual Instrument','Atlas','Traversal']],
 [/\b(draw|paint|photos?|pictures?|art|images?|mural|illustration|canvas|design|album cover|production studio|creation studio|visual studio)\b/,['Create','Assets','Render Queue']],
 [/\b(music|songs?|audio|sound|beats?|lyrics?|videos?|movies?|animation)\b/,['Create','Assets','Render Queue']],
 [/\b(notes?|remember|memories|recall|conversations?|chats?|history)\b/,['Memory','Projects']],
 [/\b(learning|training|train|sai|crimson|neural)\b/,['SAI Lab','Kernel Intelligence']],
 [/\b(geometry|atlas|coordinates?|dimensions?|relativity)\b/,['Atlas','Relativity','Atlas Calculator']],
 [/\b(gps|map|weather|earth)\b/,['Earth Now','Forecast']],
 [/\b(proof|verify|verification|evidence)\b/,['Evidence & Proof','Validation']],
];
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function matchDraft(text:string){
 const clean=normalize(text.slice(0,1200));
 // Old visible name is ambiguous; retain the route name itself for historical links.
 if(clean==='visual studio'||clean==='production studio')return ['Create'];
 const exact=catalog.find(c=>[c.label,c.legacyRoute].some(name=>clean===normalize(name)));
 if(exact)return [exact.legacyRoute];
 const strong=intents.filter(([pattern])=>pattern.test(clean)).flatMap(([,routes])=>routes);
 const terms=clean.split(' ').filter(t=>t.length>2&&!/^(the|please|for|and|from|with|how|can|you|help|open|want|make|need|this|that|what|gateway)$/.test(t)).slice(0,16);
 const fallback=terms.length?searchOmega7Capabilities(terms.join(' ')).map(c=>c.legacyRoute):[];
 return [...new Set([...strong,...fallback])].filter(r=>r!=='Command Center'&&byRoute.has(r)).slice(0,8);
}
export function rankTools(votes:Vote[],goal:string,address:number|null,matches:string[]){
 if(!goals.includes(goal))throw Error('Unknown goal');
 return catalog.filter(c=>!matches.length||matches.includes(c.legacyRoute)).map((cap,i)=>{
  const rows=votes.filter(([g,r])=>g===goal&&r===cap.legacyRoute);
  const located=rows.filter(r=>r[3]!==null).map(r=>[r[3],r[2]]);
  const model=address!==null&&located.length>=12?fitRatings(located)(address):null;
  const learned=model&&model.method!=='Baseline'&&model.onlineMse<model.referenceMse;
  const preference=(1+rows.filter(r=>r[2]).length)/(2+rows.length);
  const adjustment=learned ? 0.2*(model.estimate-model.base):0;
  const relevance=matches.length?(matches.length-matches.indexOf(cap.legacyRoute))*.14:
   cap.domain===goal.toUpperCase() ? 0.22:0;
  const score=relevance+preference+adjustment+(cap.availability==='READY' ? 0.12:0);
  return {cap,score,i,total:rows.length,method:learned?model.method:null};
 }).sort((a,b)=>b.score-a.score||a.i-b.i);
}
export function atlasAddress(raw:string|null){
 return raw!==null&&/^(0|[1-9][0-9]{0,4})$/.test(raw)&&Number(raw)<20736?Number(raw):null;
}
