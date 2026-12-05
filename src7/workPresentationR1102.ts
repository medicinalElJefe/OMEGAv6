import {OMEGA7_CAPABILITIES,type Omega7Capability,type Omega7Domain} from './capabilityRegistry';
export const WORK_FLOWS_R1102=[
  {
    "id": "orient",
    "label": "Orient & coordinate",
    "description": "Start an objective, inspect the active workspace and coordinate work.",
    "routes": [
      "Command Center",
      "Workspace",
      "Projects",
      "Memory"
    ]
  },
  {
    "id": "investigate",
    "label": "Investigate & compare",
    "description": "Study matter, Earth, motion, forecasts and model relationships.",
    "routes": [
      "Earth Now",
      "Matter Traversal",
      "Immersive Traversal",
      "Extreme Traversal",
      "Traversal",
      "Relativity",
      "Forecast",
      "Reality Lab",
      "Data Motion",
      "Convergence"
    ]
  },
  {
    "id": "structure",
    "label": "Explore structure & scale",
    "description": "Navigate the resident atlas, fields, recursive levels and exact calculations.",
    "routes": [
      "Atlas",
      "Atlas Calculator",
      "Scale Compiler",
      "Infinity",
      "Field"
    ]
  },
  {
    "id": "create",
    "label": "Create & render",
    "description": "Construct visual outputs, manage rendering and retain assets.",
    "routes": [
      "Visual Instrument",
      "Create",
      "Render Queue",
      "Assets"
    ]
  },
  {
    "id": "execute",
    "label": "Build & execute",
    "description": "Use software development, AI and connected compute instruments.",
    "routes": [
      "Development",
      "Build Out",
      "Quality Compiler",
      "Kernel Intelligence",
      "SAI Lab",
      "Hybrid Link"
    ]
  },
  {
    "id": "validate",
    "label": "Verify & preserve",
    "description": "Inspect evidence, modes, source history and governance.",
    "routes": [
      "Evidence & Proof",
      "Modes",
      "Validation",
      "Archive Census",
      "Archive Operators",
      "Canon Evolution",
      "Governance",
      "Consolidation"
    ]
  },
  {
    "id": "operate",
    "label": "Operate & configure",
    "description": "Inspect the system, control surfaces, instructions and connections.",
    "routes": [
      "Cockpit",
      "System",
      "System Atlas",
      "Control Matrix",
      "Instructions",
      "Plugins",
      "Settings"
    ]
  }
] as const;
const byRoute=new Map<string,Omega7Capability>(OMEGA7_CAPABILITIES.map(c=>[c.legacyRoute,c]));
export function workGroupsR1102(capabilities:readonly Omega7Capability[]){
 const allowed=new Set(capabilities.map(c=>c.legacyRoute));
 const groups=WORK_FLOWS_R1102.map(g=>({...g,capabilities:g.routes.flatMap(route=>{const c=byRoute.get(route);return c&&allowed.has(c.legacyRoute)?[c]:[]})})).filter(g=>g.capabilities.length);
 const known=new Set(groups.flatMap(g=>g.capabilities.map(c=>c.legacyRoute)));
 const remaining=capabilities.filter(c=>!known.has(c.legacyRoute));
 return [...groups,...(remaining.length?[{id:'other',label:'Additional instruments',description:'Registered capabilities outside the current presentation grouping.',routes:remaining.map(c=>c.legacyRoute),capabilities:remaining}]:[])];
}
export function relatedInstrumentsR1102(route:string){
 const group=WORK_FLOWS_R1102.find(g=>(g.routes as readonly string[]).includes(route));
 return group?{label:group.label,capabilities:group.routes.flatMap(r=>{const c=byRoute.get(r);return c&&r!==route?[c]:[]})}:null;
}
export function capabilityAccessLabelR1102(c:Omega7Capability){
 switch(c.reality){
 case 'RUNTIME_ACTIVE':return 'Runtime available';
 case 'SOURCE_ACTIVE':return 'Source available';
 case 'LOCAL_ACTIVE':return 'Local capability';
 case 'EVIDENCE_GATED':return 'Evidence required';
 case 'DEVICE_GATED':return 'Device required';
 case 'PROVIDER_GATED':return 'Provider required';
 case 'RESTORATION_DEBT':return 'Recovery required';
 case 'DONOR_ONLY':return 'Archive only';
 default:return c.availability;
 }
}

/** Availability is an independent axis: a purpose can contain both available and held instruments.
 * Partition first by the existing R512 authority, then organize within each partition. */
export function workAvailabilitySectionsR1102(capabilities:readonly Omega7Capability[],filter:'ALL'|'READY'|'GATED'='ALL'){
 return (['READY','GATED'] as const).filter(id=>filter==='ALL'||id===filter).map(id=>{
  const rows=capabilities.filter(c=>id==='READY'?c.availability==='READY':c.availability!=='READY');
  return {id,label:id==='READY'?'Ready now':'Needs evidence / connection',count:rows.length,groups:workGroupsR1102(rows)};
 }).filter(s=>s.count>0);
}
