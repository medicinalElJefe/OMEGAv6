// R1188: compact evidence boundary for source-derived SAI assets.
// Never export raw imported observations, identities or motion vectors into a release asset.
const states=['NOT_PROVIDED','UNRESOLVED','CONTRADICTION','CONSISTENT_WITHIN_DECLARED_MODEL'];
const motionStates=['NOT_OBSERVED','UNRESOLVED','CONTRADICTION','CONSISTENT_WITHIN_DECLARED_MODEL'];
const schema='GATEWAY_MODE188_GEOMETRY_SCOPE_R1188';
export function validateMode188EvidenceScopeR1188(x){
 if(!x||x.schema!==schema||!states.includes(x.status)||!motionStates.includes(x.motionStatus)||
    x.physicalProof!==false||x.fullCanonProof!==false||
    !(x.maxResidual===null||(typeof x.maxResidual==='number'&&Number.isFinite(x.maxResidual)&&x.maxResidual>=0))||
    (x.status==='CONSISTENT_WITHIN_DECLARED_MODEL'&&(x.maxResidual===null||x.motionStatus==='UNRESOLVED'||x.motionStatus==='CONTRADICTION'))||
    (x.status==='NOT_PROVIDED'&&(x.motionStatus!=='NOT_OBSERVED'||x.maxResidual!==null))||
    Object.keys(x).length!==6)throw Error('MODE188_GEOMETRY_SCOPE_INVALID');
 return x;
}
export function compactMode188EvidenceScopeR1188(result){
 if(result===undefined||result===null)return {schema,status:'NOT_PROVIDED',motionStatus:'NOT_OBSERVED',maxResidual:null,physicalProof:false,fullCanonProof:false};
 if(result.physicalProof!==false||result.fullCanonProof!==false)throw Error('MODE188_GEOMETRY_SCOPE_INVALID');
 return validateMode188EvidenceScopeR1188({schema,status:result.status,motionStatus:result.motionStatus,maxResidual:result.maxResidual,physicalProof:false,fullCanonProof:false});
}
