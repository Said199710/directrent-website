"use client";
import {useState} from 'react';
import {adminApi} from '@/lib/admin-api';

type Bucket={at:number;checks:number;rejected:number};
type Incident={at:number;count:number;stage:'open'|'review'|'closed';changes:{at:number;stage:string}[]};
export type Activity={asOf:number;trend:Bucket[];incidents:{new:number;pending:number;items:Incident[]}};
const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Dar_es_Salaam',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hour12:false});
const stamp=(at:number)=>fmt.format(at*1000);

export default function IncidentPanel({data,reload}:{data:Activity;reload:()=>void}){
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [selected,setSelected]=useState<number|null>(null);
 const {trend,incidents}=data;
 const max=Math.max(1,...trend.map(b=>b.checks));
 const active=trend.find(b=>b.at===selected)??trend[trend.length-1];
 async function update(item:Incident){
   const stage=item.stage==='open'?'review':'closed';
   if(stage==='closed'&&!window.confirm('Close the incident for '+stamp(item.at)+' EAT?'))return;
   setBusy(true);setError('');
   try{
     await adminApi('/credentials/cards/security/'+item.at+'/'+stage,{method:'POST'});
     reload();
   }catch{setError('Could not update incident. Refresh to check its current status.')}
   finally{setBusy(false)}
 }
 return <div className="space-y-4">
  <div className="rounded-xl border border-slate-700 p-4">
   <h3 className="font-semibold">QR activity · {trend.length===24?'hourly':'daily'}</h3>
   <p className="text-xs text-slate-400">Rolling intervals in EAT · Select a bar for details. Throttled retries are excluded.</p>
   <div className="mt-4 flex h-28 items-end gap-1 border-b border-slate-600">
    {trend.map(b=><button key={b.at} type="button" aria-label={stamp(b.at)+' EAT, '+b.checks+' checks, '+b.rejected+' rejected'} aria-pressed={b===active}
      onClick={()=>setSelected(b.at)} className={'flex h-full min-w-0 flex-1 items-end rounded-t '+(b===active?'bg-slate-700':'bg-slate-900')}>
     <span className="flex w-full items-end rounded-t bg-blue-400" style={{height:(100*b.checks/max)+'%'}}>
      <span className="w-full bg-amber-400" style={{height:(100*b.rejected/Math.max(1,b.checks))+'%'}}/>
     </span></button>)}
   </div>
   <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs"><span>From {stamp(active.at)} EAT</span><span className="text-blue-300">{active.checks} total</span><span className="text-amber-300">{active.rejected} rejected</span></div>
  </div>
  <div role="status" className={incidents.pending?'text-amber-300':'text-slate-300'}>{incidents.new} new · {incidents.pending} unresolved incidents in this period</div>
  {error&&<p role="alert" className="text-red-300">{error}</p>}
  {incidents.items.length>0&&<details open><summary className="cursor-pointer">Incident queue · up to 30, unresolved first</summary>
   {incidents.items.map(i=><div key={i.at} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 py-3 text-sm">
    <div>{stamp(i.at)} EAT · {i.count} rejected · {i.stage==='review'?'Under review':i.stage}
    {i.changes.map(c=><p key={c.stage} className="text-xs text-slate-400">{c.stage==='review'?'Review started':'Closed'} · {stamp(c.at)} EAT</p>)}</div>
    {i.stage!=='closed'&&<button type="button" disabled={busy||(i.stage==='review'&&data.asOf<i.at+60)} onClick={()=>update(i)} className="rounded-lg border border-blue-400 px-3 py-2 disabled:opacity-50">{i.stage==='open'?'Start review':data.asOf<i.at+60?'Minute still active':'Close incident'}</button>}
   </div>)}
  </details>}
 </div>;
}
