import {Component,type ErrorInfo,type ReactNode} from 'react';

type Props={children:ReactNode;label:string;onRecover?:()=>void};
type State={error:string};

// React.lazy retains a rejected module promise for the lifetime of this document.
// Ordinary component errors can be retried in place, but artifact-load failures
// require an explicit document reload to obtain a fresh module graph.
export function requiresWorkspaceReload(message:string):boolean{
 return /^(?:Unable to preload CSS for(?:\s|$)|Failed to fetch dynamically imported module(?:\s|:|$)|Importing a module script failed(?:\s|[.:]|$)|Error loading dynamically imported module(?:\s|:|$)|Loading (?:CSS )?chunk [^\s]+ failed(?:\s|[.:]|$)|ChunkLoadError(?:\s|:|$))/i.test(message);
}

export class Omega7Boundary extends Component<Props,State>{
 state:State={error:''};
 static getDerivedStateFromError(error:unknown){
  return{error:error instanceof Error?error.message:String(error)};
 }
 componentDidCatch(error:unknown,info:ErrorInfo){
  console.error('OMEGA7_BOUNDARY',this.props.label,error,info.componentStack);
 }
 reset=()=>{
  this.setState({error:''});
  this.props.onRecover?.();
 };
 render(){
  if(this.state.error){const reload=requiresWorkspaceReload(this.state.error);return <section className='o7-failure' role='alert' aria-live='assertive' data-omega7-failure={this.props.label}>
   <strong>{this.props.label} could not finish loading.</strong>
   <span>Your OMEGA state was not discarded.</span>
   <code>{this.state.error}</code>
   {reload?<><span>This workspace could not load its application files. Reloading reopens this exact page and retains saved projects; unsaved, in-memory edits may be lost. No reload happens automatically.</span><button type='button' onClick={()=>window.location.reload()}>Reload this workspace</button></>:<button type='button' onClick={this.reset}>Retry</button>}
  </section>;}
  return this.props.children;
 }
}
