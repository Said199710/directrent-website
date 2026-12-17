"use client";
import IncidentPanel,{type Activity} from './IncidentPanel';
import {useEffect,useState} from 'react';
import {adminApi} from '@/lib/admin-api';

type Counts=Record<string,number>;
type Summary=Activity&{
  asOf:number;since:number;threshold:number;alertCount:number;
  totals:{digital:Counts;printed:Counts};inventory:Counts;
  alerts:{at:number;count:number}[];history:{at:string;action:string}[];
};
const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Dar_es_Salaam',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const time=(s:number)=>fmt.format(new Date(s*1000));
const sum=(counts:Counts)=>Object.values(counts).reduce((a,b)=>a+b,0);
const actions:Record<string,string>={lost:'Reported lost',replace:'Replaced',revoke:'Revoked',suspend:'Suspended',activate:'Reactivated',renew:'Renewed',issue:'Issued',privacy:'Privacy changed',edit_reprint:'Updated and reprinted'};
const rows=[['ACTIVE','Active card'],['VERIFIED','Verified account'],['UNVERIFIED','Unverified account'],['INVALID','Invalid'],['EXPIRED','Expired'],['SUSPENDED','Suspended'],['LOST','Lost'],['REVOKED','Revoked']];
const control='rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-white';

type View="overview"|"history"|"incidents";
function Report({data:d,reload,view}:{view:View;data:Summary;reload:()=>void}){
 const {digital,printed}=d.totals;
 const total=(key:string)=>(digital[key]??0)+(printed[key]??0);
 const metrics:[string,number][]=[['QR checks',sum(digital)+sum(printed)],['Invalid',total('INVALID')],['Expired',total('EXPIRED')],['Alerts',d.alertCount]];
 return <>
  <p className="text-xs text-slate-400">{time(d.since)} – {time(d.asOf)} EAT · Counts start at deployment. Repeat requests count separately.</p>
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{metrics.map(([label,n])=>
   <div key={label} className="rounded-xl border border-slate-700 bg-slate-900 p-4">
    <div className="text-sm text-slate-300">{label}</div>
    <div className={label==='Alerts'&&n?'text-2xl font-semibold text-amber-300':'text-2xl font-semibold text-white'}>{n.toLocaleString('en-GB')}</div>
   </div>)}</div>
  {view!=='history'&&d.trend?.length>0&&d.incidents&&<IncidentPanel data={d} reload={reload} queue={view==='incidents'}/>}
  {view==='overview'&&<div className="flex flex-wrap gap-4 text-sm text-blue-300"><a href="/admin/security/incidents">Review incidents →</a><a href="/admin/security/history">Verification history →</a></div>}
  {view==='history'&&<div className="max-h-80 overflow-auto rounded-xl border border-slate-700 p-3">
   <h3 className="font-semibold">Verification intervals · EAT</h3>
   <p className="my-2 text-xs text-slate-400">Aggregated checks by interval start. No individual scan identifiers.</p>
   <table className="w-full text-right text-sm tabular-nums"><thead><tr><th className="text-left">From</th><th>Checks</th><th>Rejected</th></tr></thead>
    <tbody>{d.trend?.slice().reverse().map(b=><tr key={b.at} className="border-t border-slate-800"><td className="py-2 text-left">{time(b.at)}</td><td>{b.checks}</td><td>{b.rejected}</td></tr>)}</tbody>
   </table></div>}
  <div className="grid gap-6 lg:grid-cols-2">
   <div><h3 className="font-semibold">Verification results</h3>
    <table className="mt-2 w-full text-right text-sm tabular-nums"><thead className="text-slate-400"><tr><th className="text-left">Result</th><th>Digital</th><th>Printed</th></tr></thead>
    <tbody>{rows.map(([key,label])=><tr key={key} className="border-b border-slate-800"><th scope="row" className="py-2 text-left font-normal">{label}</th><td>{digital[key]??0}</td><td>{printed[key]??0}</td></tr>)}</tbody></table>
    <p className="mt-2 text-xs text-slate-400">Expired counts checks submitted after expiry. An on-screen countdown ending adds no check.</p>
   </div>
   <div><h3 className="font-semibold">Security alerts</h3>
    <p className="mt-2 text-xs text-slate-400">Latest 12 minutes with at least {d.threshold} invalid, suspended, lost or revoked results each. Review these signals before taking action.</p>
    {!d.alerts.length&&<p className="mt-3 text-sm text-slate-300">No minutes reached the threshold.</p>}
    {d.alerts.map(a=><p className="mt-2 flex justify-between gap-2 rounded-lg bg-amber-500/10 p-2 text-sm text-amber-200" key={a.at}><span>{time(a.at)} EAT</span><strong>{a.count} rejected</strong></p>)}
   </div>
  </div>
  <div className="border-t border-slate-700 pt-4"><h3 className="font-semibold">Current card status</h3>
   <p className="mt-1 text-sm text-slate-300">Lost {d.inventory.LOST??0} · Revoked {d.inventory.REVOKED??0} · Suspended {d.inventory.SUSPENDED??0}</p>
   <details open={view==='history'} className="mt-4 text-sm"><summary className="cursor-pointer">Audit history · latest 12 card changes across all dates</summary>
    {!d.history.length&&<p>No card changes recorded.</p>}
    {d.history.map((h,i)=><div className="flex flex-wrap justify-between gap-2 border-b border-slate-800 py-2" key={i}><span>{actions[h.action]??h.action}</span><span className="text-slate-400">{fmt.format(new Date(h.at))} EAT</span></div>)}
   </details>
  </div>
 </>;
}

function Panel({view}:{view:View}){
 const [days,setDays]=useState(1);
 const [revision,refresh]=useState(0);
 const [data,setData]=useState<Summary|null>(null);
 const [error,setError]=useState(false);
 useEffect(()=>{
   const controller=new AbortController();
   let timer:number|undefined;
   async function load(){
     try{
       const next=await adminApi<Summary>('/credentials/cards/security?days='+days,{signal:controller.signal});
       if(!controller.signal.aborted){setData(next);setError(false)}
     }catch{
       if(!controller.signal.aborted){setData(null);setError(true)}
     }
     if(!controller.signal.aborted)timer=window.setTimeout(load,15000);
   }
   void load();
   return ()=>{controller.abort();window.clearTimeout(timer)};
 },[days,revision]);
 return <div className="mt-4 space-y-4">
  <div className="flex flex-wrap items-center gap-2">
   <select aria-label="Monitoring period" className={control} value={days} onChange={e=>{setData(null);setError(false);setDays(Number(e.target.value))}}>
    <option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option>
   </select>
   <button type="button" className={control} onClick={()=>{setData(null);setError(false);refresh(x=>x+1)}}>Refresh</button>
   <span className="text-xs text-slate-400">Checks for alerts every 15 seconds while open</span>
  </div>
  {error?<p role="alert" className="text-amber-300">Monitoring unavailable. Check your super admin session and retry.</p>:data?<Report view={view} data={data} reload={()=>refresh(x=>x+1)}/>:<p role="status">Loading QR activity…</p>}
 </div>;
}

export default function SecurityMonitor({view}:{view:View}){
 return <section className="rounded-xl border border-slate-700 bg-slate-950 p-4 text-slate-100">
  <Panel view={view}/>
 </section>;
}
