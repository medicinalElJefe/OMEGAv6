import {MASTER_MENUS} from './systemAtlasRuntime';

export type OmegaNavGroup='STUDIO'|'OPERATIONS'|'WORK'|'INTELLIGENCE'|'GOVERNANCE'|'SYSTEM';
export type OmegaNavItem={id:string;group:OmegaNavGroup;name:string;hint:string;effect:'READ'|'COMPUTE'|'GOVERN'|'BUILD'|'EXTERNAL_GATE';authority:'CANONICAL'|'DERIVED'|'EVIDENCE_GATED'|'HOST_GATED'|'GOVERNANCE'};

export const OMEGA_NAVIGATION=[
{id:'01',group:'STUDIO',name:'Command Center',hint:'Ask Gateway, route intent, inspect the current packet and continue governed work.',effect:'COMPUTE',authority:'CANONICAL'},
{id:'02',group:'STUDIO',name:'Hybrid Link',hint:'Prepare and inspect proof-gated PC/device missions without faking native execution.',effect:'EXTERNAL_GATE',authority:'HOST_GATED'},
{id:'03',group:'STUDIO',name:'Workspace',hint:'General sovereign workspace for active Gateway work and source-bound context.',effect:'READ',authority:'CANONICAL'},
{id:'04',group:'STUDIO',name:'Cockpit',hint:'Operational overview of runtime state, continuity, readiness and active authority.',effect:'READ',authority:'CANONICAL'},
{id:'05',group:'STUDIO',name:'Immersive Traversal',hint:'Continuous embodied traversal of admitted state-space motion.',effect:'COMPUTE',authority:'DERIVED'},
{id:'06',group:'STUDIO',name:'Matter Traversal',hint:'Matter, Water conductance, scar carry, motion and scale-context traversal.',effect:'COMPUTE',authority:'DERIVED'},
{id:'07',group:'STUDIO',name:'Extreme Traversal',hint:'Deep microstructure traversal with motion, proof and relational topology.',effect:'COMPUTE',authority:'DERIVED'},
{id:'08',group:'STUDIO',name:'Visual Instrument',hint:'Source-bound renderer for phase, continuity, burden, contradiction, proof and route.',effect:'COMPUTE',authority:'DERIVED'},
{id:'09',group:'STUDIO',name:'Relativity',hint:'Observer frame, motion relativity, phase, carry and reference-context analysis.',effect:'COMPUTE',authority:'DERIVED'},
{id:'10',group:'STUDIO',name:'Earth Now',hint:'Real returned-source Earth evidence kept separate from canonical OMEGA state.',effect:'EXTERNAL_GATE',authority:'EVIDENCE_GATED'},
{id:'11',group:'STUDIO',name:'Forecast',hint:'Frozen-prior, bounded future-state corridors with uncertainty and no future leakage.',effect:'COMPUTE',authority:'DERIVED'},
{id:'12',group:'STUDIO',name:'Atlas',hint:'Executable 20,736-state atlas and address-space inspection.',effect:'READ',authority:'CANONICAL'},
{id:'13',group:'STUDIO',name:'Traversal',hint:'General state-space traversal across the same canonical packet authority.',effect:'COMPUTE',authority:'DERIVED'},
{id:'14',group:'STUDIO',name:'Create',hint:'Seed → translate → build → render → forecast → prove from one governed entry.',effect:'BUILD',authority:'GOVERNANCE'},
{id:'15',group:'OPERATIONS',name:'Field',hint:'Read-only canonical packet inspection: CΩ, Φ, q, Λ, scar, evidence and calculus.',effect:'READ',authority:'CANONICAL'},
{id:'16',group:'OPERATIONS',name:'Data Motion',hint:'Transport, transition and motion-state operations over admitted source edges.',effect:'COMPUTE',authority:'DERIVED'},
{id:'17',group:'OPERATIONS',name:'Reality Lab',hint:'Observation-to-model computation, validation, back-test and guarded commit.',effect:'COMPUTE',authority:'EVIDENCE_GATED'},
{id:'18',group:'OPERATIONS',name:'Atlas Calculator',hint:'Canonical address, scale, state and atlas calculations.',effect:'COMPUTE',authority:'CANONICAL'},
{id:'19',group:'OPERATIONS',name:'Infinity',hint:'Recursive bounded exploration without silently inventing new physical dimensions.',effect:'COMPUTE',authority:'DERIVED'},
{id:'20',group:'OPERATIONS',name:'Convergence',hint:'Basin, contradiction, continuity and convergence analysis.',effect:'COMPUTE',authority:'DERIVED'},
{id:'21',group:'OPERATIONS',name:'Quality Compiler',hint:'B020 semantic quality gates, repair checks and regression truth tests.',effect:'GOVERN',authority:'GOVERNANCE'},
{id:'22',group:'OPERATIONS',name:'Build Out',hint:'Restore, inherit, reconcile, build and surpass while preserving rollback evidence.',effect:'BUILD',authority:'GOVERNANCE'},
{id:'23',group:'WORK',name:'Projects',hint:'Organize active projects against the same Gateway runtime authority.',effect:'READ',authority:'CANONICAL'},
{id:'24',group:'WORK',name:'Render Queue',hint:'Manage declared render work and evidence-linked output tasks.',effect:'BUILD',authority:'GOVERNANCE'},
{id:'25',group:'WORK',name:'Assets',hint:'Inspect runtime assets, donor material and bounded available resources.',effect:'READ',authority:'CANONICAL'},
{id:'26',group:'INTELLIGENCE',name:'Modes',hint:'Inspect Mode188 and the full executed mode registry without disabling computation.',effect:'COMPUTE',authority:'CANONICAL'},
{id:'27',group:'INTELLIGENCE',name:'Kernel Intelligence',hint:'Sovereign SAI kernel authority, orchestration and evidence-linked reasoning controls.',effect:'COMPUTE',authority:'GOVERNANCE'},
{id:'28',group:'INTELLIGENCE',name:'Evidence & Proof',hint:'Proof ledger, evidence state, admissibility and truth-boundary inspection.',effect:'GOVERN',authority:'GOVERNANCE'},
{id:'29',group:'INTELLIGENCE',name:'Memory',hint:'Continuity, retained working context and bounded runtime memory.',effect:'READ',authority:'CANONICAL'},
{id:'30',group:'INTELLIGENCE',name:'Archive Census',hint:'Forensic donor census across historical software and restoration evidence.',effect:'READ',authority:'GOVERNANCE'},
{id:'31',group:'INTELLIGENCE',name:'Archive Operators',hint:'Classify donor material as keep, donor, quarantine, merge or expand.',effect:'GOVERN',authority:'GOVERNANCE'},
{id:'32',group:'INTELLIGENCE',name:'Development',hint:'Restore-and-surpass software development with continuity and proof.',effect:'BUILD',authority:'GOVERNANCE'},
{id:'33',group:'INTELLIGENCE',name:'Canon Evolution',hint:'Review canonical revision, inheritance and controlled evolution.',effect:'GOVERN',authority:'GOVERNANCE'},
{id:'34',group:'INTELLIGENCE',name:'SAI Lab',hint:'Sovereign intelligence laboratory with SAI control plus contributor fabric.',effect:'COMPUTE',authority:'GOVERNANCE'},
{id:'35',group:'GOVERNANCE',name:'Governance',hint:'Canonical admission, authority, release and proof policy.',effect:'GOVERN',authority:'GOVERNANCE'},
{id:'36',group:'GOVERNANCE',name:'Consolidation',hint:'Enforce one-system invariants and eliminate overlapping shadow authorities.',effect:'GOVERN',authority:'GOVERNANCE'},
{id:'37',group:'GOVERNANCE',name:'Instructions',hint:'Executable operating map and truth-bound usage guidance.',effect:'READ',authority:'GOVERNANCE'},
{id:'38',group:'SYSTEM',name:'Plugins',hint:'Bounded integration registry and adapter-facing capabilities.',effect:'EXTERNAL_GATE',authority:'HOST_GATED'},
{id:'39',group:'SYSTEM',name:'Settings',hint:'Runtime presentation and bounded configuration without rewriting canonical evidence.',effect:'GOVERN',authority:'GOVERNANCE'},
{id:'40',group:'SYSTEM',name:'System',hint:'Hosted runtime state, checks, diagnostics, provider and restoration status.',effect:'READ',authority:'GOVERNANCE'},
{id:'41',group:'SYSTEM',name:'Validation',hint:'Universal validation, semantic gates and release-readiness evidence.',effect:'GOVERN',authority:'GOVERNANCE'},
{id:'42',group:'SYSTEM',name:'System Atlas',hint:'24-family software atlas and subsystem relationship map.',effect:'READ',authority:'GOVERNANCE'},
{id:'43',group:'SYSTEM',name:'Scale Compiler',hint:'Recursive-scale compiler and representational hierarchy inspection.',effect:'COMPUTE',authority:'DERIVED'},
{id:'44',group:'SYSTEM',name:'Control Matrix',hint:'System Atlas control matrix for routing, family relationships and system control.',effect:'GOVERN',authority:'GOVERNANCE'}
] as const satisfies readonly OmegaNavItem[];
export type OmegaRouteName=(typeof OMEGA_NAVIGATION)[number]['name'];

export const OMEGA_NAV_GROUPS:OmegaNavGroup[]=['STUDIO','OPERATIONS','WORK','INTELLIGENCE','GOVERNANCE','SYSTEM'];
export const OMEGA_NAV_NAMES=OMEGA_NAVIGATION.map(x=>x.name);
export function omegaNavItem(name:string){return OMEGA_NAVIGATION.find(x=>x.name===name)||null}

export type OmegaMasterMenuId=(typeof MASTER_MENUS)[number][0];
export const OMEGA_MASTER_MENU_ROUTE_MAP_R289:Record<string,OmegaMasterMenuId>={
 'Command Center':'06','Hybrid Link':'11','Workspace':'01','Cockpit':'05','Immersive Traversal':'03','Matter Traversal':'09','Extreme Traversal':'03','Visual Instrument':'04','Relativity':'03','Earth Now':'09','Forecast':'09','Atlas':'07','Traversal':'03','Create':'04',
 'Field':'07','Data Motion':'07','Reality Lab':'09','Atlas Calculator':'07','Infinity':'03','Convergence':'09','Quality Compiler':'02','Build Out':'10','Projects':'12','Render Queue':'04','Assets':'11','Modes':'06','Kernel Intelligence':'06','Evidence & Proof':'02','Memory':'01','Archive Census':'11','Archive Operators':'11','Development':'10','Canon Evolution':'02','SAI Lab':'06','Governance':'02','Consolidation':'11','Instructions':'06','Plugins':'05','Settings':'10','System':'01','Validation':'02','System Atlas':'08','Scale Compiler':'07','Control Matrix':'12'
};

export const OMEGA_MASTER_MENU_NAVIGATION_R289=MASTER_MENUS.map(([id,label,target,purpose])=>({
 id,
 label,
 target,
 purpose,
 routes:OMEGA_NAVIGATION.filter(item=>OMEGA_MASTER_MENU_ROUTE_MAP_R289[item.name]===id)
}));

export function omegaMasterMenuForRouteR289(name:string){
 const id=OMEGA_MASTER_MENU_ROUTE_MAP_R289[name];
 return OMEGA_MASTER_MENU_NAVIGATION_R289.find(menu=>menu.id===id)||null;
}

export const OMEGA_NAVIGATION_CONTRACT_R289=Object.freeze({
 schema:'OMEGA_RECOVERED_MASTER_MENU_NAVIGATION_R289',
 routeCount:OMEGA_NAVIGATION.length,
 masterMenuCount:OMEGA_MASTER_MENU_NAVIGATION_R289.length,
 orphanRoutes:OMEGA_NAVIGATION.filter(item=>!OMEGA_MASTER_MENU_ROUTE_MAP_R289[item.name]).map(item=>item.name),
 emptyMenus:OMEGA_MASTER_MENU_NAVIGATION_R289.filter(menu=>menu.routes.length===0).map(menu=>menu.id),
 rule:'ONE_44_ROUTE_AUTHORITY_PRESENTED_THROUGH_12_RECOVERED_MASTER_MENUS'
});


export const OMEGA_CONTROL_RECONCILIATION='R466';
const duplicateValuesR466=(values:readonly string[])=>[...new Set(values.filter((value,index)=>values.indexOf(value)!==index))];
const routeIdsR466=OMEGA_NAVIGATION.map(item=>item.id);
const routeNamesR466=OMEGA_NAVIGATION.map(item=>item.name);
const mappedRouteNamesR466=Object.keys(OMEGA_MASTER_MENU_ROUTE_MAP_R289);
const duplicateRouteIdsR466=duplicateValuesR466(routeIdsR466);
const duplicateRouteAuthoritiesR466=duplicateValuesR466(routeNamesR466);
const hiddenUnreachableRoutesR466=OMEGA_NAVIGATION.filter(item=>!omegaMasterMenuForRouteR289(item.name)).map(item=>item.name);
const unknownMappedRoutesR466=mappedRouteNamesR466.filter(name=>!OMEGA_NAV_NAMES.includes(name as OmegaRouteName));

export const OMEGA_CONTROL_RECONCILIATION_R466=Object.freeze({
 schema:'OMEGA_CONTROL_RECONCILIATION_R466',
 revision:'R466',
 recoveredControlCount:OMEGA_NAVIGATION.length,
 recoveredControls:Object.freeze([...OMEGA_NAV_NAMES]),
 duplicateRouteIds:Object.freeze(duplicateRouteIdsR466),
 duplicateRouteAuthorities:Object.freeze(duplicateRouteAuthoritiesR466),
 hiddenUnreachableRoutes:Object.freeze(hiddenUnreachableRoutesR466),
 unknownMappedRoutes:Object.freeze(unknownMappedRoutesR466),
 declaredAuthority:Object.freeze(OMEGA_NAVIGATION.map(item=>Object.freeze({route:item.name,authority:item.authority}))),
 oneMasterMenuOwnerPerRoute:OMEGA_NAVIGATION.every(item=>Boolean(omegaMasterMenuForRouteR289(item.name))),
 pass:duplicateRouteIdsR466.length===0&&duplicateRouteAuthoritiesR466.length===0&&hiddenUnreachableRoutesR466.length===0&&unknownMappedRoutesR466.length===0&&OMEGA_NAVIGATION.length===OMEGA_NAV_NAMES.length,
 canonicalMutation:false,
 rule:'ONE_REGISTERED_ROUTE_IDENTITY_ONE_DECLARED_AUTHORITY_ONE_REACHABLE_MASTER_MENU_OWNER'
});
