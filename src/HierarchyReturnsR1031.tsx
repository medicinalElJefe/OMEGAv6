import {useState} from 'react';
import {api} from './platformAdapter';
export default function HierarchyReturnsR1031({mission,fabric}:{mission:any,fabric:'organism'|'autonomic'}){
 const [notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const rows=Array.isArray(mission.recentCellReturns)?mission.recentCellReturns:[];
 const branches=Array.isArray(mission.branchReceipts)?mission.branchReceipts:[];
 const exportReceipt=async()=>{if(busy)return;setBusy(true);try{
  const archive:any[]=[],target=Number(mission.laneArchiveCount||0);
  if(!Number.isInteger(target)||target<0||target>1728)throw Error('Invalid archive count');
  for(let offset=0;offset<target;){
   const response=await api.get<any>('/api/swarm/'+fabric+'/missions/'+encodeURIComponent(mission.id)+'/lane-returns?offset='+offset+'&limit='+Math.min(144,target-offset));
   const page=response.data;
   if(page?.schema!=='OMEGA_HIERARCHY_LANE_RETURNS_R1033'||page.missionId!==mission.id||page.offset!==offset||!Array.isArray(page.rows)||!page.rows.length||page.rows.length>Math.min(144,target-offset))throw Error('Invalid lane archive response');
   archive.push(...page.rows);offset+=page.rows.length;
  }
  const data={schema:'OMEGA_HIERARCHY_RETURN_EXPORT_R1031',missionId:mission.id,status:mission.status,laneSlot:mission.laneSlot??null,receipt:mission.receipt||null,branchReceipts:branches,recentCellReturns:rows,laneReturns:archive,completedCells:mission.completedCells,failedCells:mission.failedCells,cancelledCells:mission.cancelledCells||0,timedOutCells:mission.timedOutCells||0,interruptedCells:mission.interruptedCells||0,authority:'COORDINATOR_REPORTED_NOT_INDEPENDENTLY_VERIFIED',canonicalMutation:false};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='omega-hierarchy-'+mission.id+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setNotice('Receipt download initiated')
 }catch(e){setNotice(String(e))}finally{setBusy(false)}};
 return <section data-r1031-hierarchy-returns aria-label='Hierarchy execution returns'><h3>Execution returns</h3><p>Lane plane: {mission.laneSlot??'seeded'} · {branches.length} branch receipts · {mission.laneArchiveCount||0} archived dispatch returns · {rows.length} recent cell returns (bounded preview) · {mission.interruptedCells||0} interrupted · {mission.cancelledCells||0} cancelled · {mission.timedOutCells||0} timed out. Coordinator-reported results, not Canon admission.</p><button type='button' disabled={busy} onClick={()=>void exportReceipt()}>{busy?'Reading receipts…':'Export hierarchy receipts'}</button>{notice&&<p role='status'>{notice}</p>}{rows.map((row:any)=><article key={row.cellId} style={{borderTop:'1px solid #53606a',padding:'8px 0'}}><strong>{row.cellId} · lane {row.lane??'unknown'} · {row.ok?'Returned':'Failed'}</strong><p>{row.summary}</p><small style={{overflowWrap:'anywhere'}}>{row.executor} · {row.receiptSha||'No accepted digest'}</small></article>)}<details><summary>Branch receipts ({branches.length})</summary><pre style={{maxHeight:320,overflow:'auto'}}>{JSON.stringify(branches,null,2)}</pre></details></section>
}
