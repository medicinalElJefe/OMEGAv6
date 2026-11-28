import assert from 'node:assert/strict';
import {compileOmegaMaximumR126,R126_PROJECTIONS,type R126ScalePolicy,type R126Scope} from '../src/omegaMaximumRuntimeR126';
import {planAutonomicMissionR125} from '../src/swarm/swarmAutonomicR125.js';
const modes:R126ScalePolicy[]=['AUTO','SOLO','FLOCK','TREE','PIPELINE','CONSENSUS','MIRROR','FULL'];
const scopes:R126Scope[]=[{type:'BODY'},{type:'ORGAN',domain:2},{type:'BRANCH',domain:4,phase:9},{type:'CELL',domain:6,phase:3,regulation:5}];
const metrics=[{continuity:.95,burden:.1,contradiction:.1},{continuity:.4,burden:.3,contradiction:.2},{continuity:.05,burden:.9,contradiction:.9}];
let cases=0;
for(const scalePolicy of modes)for(const scope of scopes)for(const m of metrics)for(const allowFullAuto of [false,true]){
 const requestedProjection=R126_PROJECTIONS[cases%12];
 const compiled=compileOmegaMaximumR126({intent:'exact historical maximum compiler parity',scalePolicy,scope,metrics:m,allowFullAuto,requestedProjection,providerBudget:0,genesisBudget:0,opticalBudget:0});
 const actual=planAutonomicMissionR125(compiled.executionPayload);
 assert.equal(actual.totalCells,compiled.execution.cells);
 assert.equal(actual.projection,compiled.projection);assert.equal(actual.decision,compiled.decision);assert.equal(actual.scope.type,scope.type);
 assert.equal(actual.budgets.providerTotal,0);assert.equal(actual.budgets.genesis,0);assert.equal(actual.budgets.optical,0);
 assert.ok(actual.branches.flatMap(b=>b.cells).every(c=>c.executor==='DETERMINISTIC'));
 cases++;
}
const held=compileOmegaMaximumR126({intent:'bounded request',scalePolicy:'AUTO',requestedCells:1728,metrics:metrics[2]});
assert.equal(held.execution.cells,288);assert.equal(planAutonomicMissionR125(held.executionPayload).totalCells,288);
const evidence={id:'source',summary:'lineage',sha256:'a'.repeat(64),type:'SOURCE',authority:'OPERATOR_SUPPLIED_NOT_INDEPENDENTLY_VERIFIED'};
const p=compileOmegaMaximumR126({intent:'source carry',evidence:[evidence],genesisBudget:9,opticalBudget:9});
const returned=planAutonomicMissionR125(p.executionPayload);
assert.equal(returned.evidence[0].sha256,evidence.sha256);assert.equal(returned.evidence[0].type,'SOURCE');assert.equal(returned.budgets.genesis,2);assert.equal(returned.budgets.optical,2);
console.log('R1037 MAXIMUM COMPILER PARITY PASS · '+cases+' scope, topology, decision and opt-in combinations plus explicit AUTO ceiling and evidence conservation');
