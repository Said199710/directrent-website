"use client";
import {useEffect,useState} from 'react';
import {adminApi} from '@/lib/admin-api';

type Visit={id:string;property:string;unit:string;scheduledAt:string;status:string};
const stamp=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Dar_es_Salaam',dateStyle:'medium',timeStyle:'short'});
export default function AgentVisits(){
 const [visits,setVisits]=useState<Visit[]|null>(null);
 const [error,setError]=useState(false);
 const [revision,reload]=useState(0);
 const [status,setStatus]=useState('');
 const [query,setQuery]=useState('');
 const [limit,setLimit]=useState(25);
 useEffect(()=>{
   const c=new AbortController();
   adminApi<{role:string;visits:Visit[]}>('/uwakala/state',{signal:c.signal}).then(result=>{
     if(c.signal.aborted)return;
     if(result.role!=='owner')throw Error();
     setVisits(result.visits.map(({id,property,unit,scheduledAt,status})=>({id,property,unit,scheduledAt,status})));
   }).catch(()=>{if(!c.signal.aborted)setError(true)});
   return ()=>c.abort();
 },[revision]);
 const matches=(visits??[]).filter(v=>(!status||v.status===status)&&[v.property,v.unit,v.id].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 const field='rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white';
 return <section className="space-y-4 text-slate-200">
  <div className="flex flex-wrap items-center gap-3">
   <input className={field+' min-w-0 flex-1'} type="search" aria-label="Search visits" placeholder="Property, unit or assignment ID" value={query} onChange={e=>{setQuery(e.target.value);setLimit(25)}}/>
   <select aria-label="Visit status" className={field} value={status} onChange={e=>{setStatus(e.target.value);setLimit(25)}}>
    <option value="">All statuses</option>{Array.from(new Set(visits?.map(v=>v.status))).sort().map(s=><option key={s}>{s}</option>)}
   </select>
   <button className={field} type="button" onClick={()=>{setError(false);setVisits(null);reload(x=>x+1)}}>Refresh</button>
  </div>
  {error?<p role="alert">Unable to load visits. Check your access and refresh.</p>:!visits?<p>Loading visits…</p>:<>
   <p className="text-sm text-slate-400">{matches.length} matching visits · Read only · East Africa Time</p>
   <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950">
    {matches.slice(0,limit).map(v=><li key={v.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
     <div className="min-w-0 break-words"><strong>{v.property} · {v.unit}</strong><p className="mt-1 text-xs text-slate-400">{v.id}</p></div>
     <span className="text-sm">{stamp.format(new Date(v.scheduledAt))} EAT</span>
     <span className="rounded-md bg-blue-500/10 px-3 py-1 text-sm capitalize text-blue-300">{v.status}</span>
    </li>)}
   </ul>
   {limit<matches.length&&<button type="button" className={field} onClick={()=>setLimit(n=>n+25)}>Show more</button>}
  </>}
 </section>;
}
