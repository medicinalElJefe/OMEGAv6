import {createElement,useEffect,useState} from 'react';
type Transport={get<T=unknown>(url:string):Promise<{data:T;status:number;ok:boolean}>};
type ServiceKey='status'|'restoration';
type Errors=Partial<Record<ServiceKey,string>>;
const paths:Record<ServiceKey,string>={status:'/api/status',restoration:'/api/restoration'};
export function useWorkspaceServiceStatusR1035(api:Transport){
 const [status,setStatus]=useState<any>(null),[restore,setRestore]=useState<any>(null),[errors,setErrors]=useState<Errors>({}),[generation,setGeneration]=useState(0);
 useEffect(()=>{let live=true;
  for(const key of ['status','restoration'] as const){
   void api.get<unknown>(paths[key]).then(result=>{
    if(!result.ok||!result.data||typeof result.data!=='object'||Array.isArray(result.data))throw Error('Invalid service response');
    if(!live)return;
    if(key==='status')setStatus(result.data);else setRestore(result.data);
    setErrors(prev=>{const next={...prev};delete next[key];return next});
   }).catch(error=>{if(!live)return;if(key==='status')setStatus(null);else setRestore(null);
    setErrors(prev=>({...prev,[key]:error instanceof Error?error.message:String(error)}));
   });
  }
  return()=>{live=false};
 },[api,generation]);
 return {status,restore,errors,retry:()=>setGeneration(n=>n+1)};
}
export function WorkspaceServiceNoticeR1035({errors,retry}:{errors:Errors;retry:()=>void}){
 const entries=Object.entries(errors);
 if(!entries.length)return null;
 return createElement('section',{'aria-label':'Workspace service availability','data-r1035-service-degraded':true,role:'status',className:'o7-science-intro'},
  createElement('strong',null,'Some services are unavailable'),
  ...entries.map(([name,error])=>createElement('p',{key:name},name+': '+error)),
  createElement('p',null,'Available local instruments remain usable. Missing service data is not proof of device or release status.'),
  createElement('button',{type:'button',onClick:retry},'Retry workspace services'));
}
