"use client";
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {adminApi} from '@/lib/admin-api';

type Agent={id:string;name:string;status:string};
type Visit={id:string;listingId:number;property:string;unit:string;area:string;agentId:string;scheduledAt:string;status:string;progress?:string;signals?:string[];editable?:boolean;fee:number;paid:boolean;revision:number;notes?:string;reviewNotes?:string;propertyResult?:string;identityResult?:string;authorityResult?:string};
type State={role:string;agents:Agent[];visits:Visit[]};
const stamp=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Dar_es_Salaam',dateStyle:'medium',timeStyle:'short'});
const money=(x:number)=>'TZS '+x.toLocaleString('en-GB');
const local=(x:string)=>new Date(Date.parse(x)+10800000).toISOString().slice(0,16);
const statusOf=(v:Visit)=>v.progress??v.status;
const field='min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white';
const button=field+' hover:border-blue-400 disabled:opacity-50';
const submit='rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50';
const panel='rounded-xl border border-slate-800 bg-slate-950 p-4';
function title(v:Visit){
 return v.property.trim().toLowerCase()===v.unit.trim().toLowerCase()?v.property:v.property+' · '+v.unit;
}
function tone(v:Visit){
 switch(statusOf(v)){
 case 'missed':case 'rejected':return 'bg-red-500/10 text-red-300';
 case 'overdue':case 'report overdue':case 'changes requested':return 'bg-amber-500/10 text-amber-300';
 case 'completed':return 'bg-emerald-500/10 text-emerald-300';
 case 'cancelled':return 'bg-slate-800 text-slate-400';
 default:return 'bg-blue-500/10 text-blue-300';
 }
}
type PropertyRow={id:number;title:string;unit:string;area:string;lat:number|null;lng:number|null;verification:string;multi:boolean};
function PropertyPicker({select}:{select:(row:PropertyRow|null)=>void}){
 const [q,setQ]=useState('');
 const [rows,setRows]=useState<PropertyRow[]>([]);
 const [hint,setHint]=useState('');
 const sequence=useRef(0);
 async function search(){
   const id=++sequence.current;
   select(null);setRows([]);setHint('Searching…');
   try{
     const results=await adminApi<PropertyRow[]>('/uwakala/properties/search',{method:'POST',body:JSON.stringify({query:q.trim()})});
     if(id!==sequence.current)return;
     setRows(results);setHint(results.length?'Select a property. Up to 12 matches shown.':'No matching property.');
   }catch{if(id===sequence.current)setHint('Search failed. Check access and try again.')}
 }
 useEffect(()=>()=>{sequence.current++},[]);
 const valid=q.trim().length>=2||/^\d+$/.test(q.trim());
 return <div className="sm:col-span-2 space-y-2">
  <label className="grid gap-1">Property name or Listing ID
   <input type="search" className={field} maxLength={80} value={q} onChange={e=>{sequence.current++;select(null);setRows([]);setHint('');setQ(e.target.value)}}
    onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(valid)void search()}}}/>
  </label>
  <button type="button" className={button} disabled={!valid} onClick={()=>void search()}>Find property</button>
  <p role="status">{hint}</p>
  {rows.map(r=><button type="button" key={r.id} className={button+' block w-full text-left'} onClick={()=>{select(r);setRows([]);setHint('')}}>
    #{r.id} · {r.title} · {r.area} · {r.verification}</button>)}
 </div>
}
function VisitSlot({agents,visits,visit}:{agents:Agent[];visits:Visit[];visit?:Visit}){
 const [time,setTime]=useState(visit?local(visit.scheduledAt):'');
 const start=Date.parse(time+':00+03:00');
 const loads=agents.map(a=>{
   const jobs=visits.filter(v=>v.agentId===a.id&&v.id!==visit?.id&&v.status==='assigned');
   const count=jobs.filter(v=>local(v.scheduledAt).slice(0,10)===time.slice(0,10)).length;
   const conflict=jobs.some(v=>Math.abs(Date.parse(v.scheduledAt)-start)<3600000);
   return {a,count,conflict};
 }).sort((x,y)=>Number(x.conflict)-Number(y.conflict)||x.count-y.count);
 return <>
  <label className="grid gap-1">Scheduled time · EAT<input required className={field} type="datetime-local" name="scheduledAt" value={time} onChange={e=>setTime(e.target.value)}/></label>
  <label className="grid gap-1">Active agent · 60 min spacing<select key={time} className={field} required name="agentId" defaultValue="">
   <option value="">{time?'Choose agent':'Choose time first'}</option>
   {time&&loads.map(({a,count,conflict})=><option key={a.id} disabled={conflict} value={a.id}>{a.name} · {a.id.slice(0,8)} · {count} assigned that day · {conflict?'Busy':'Free'}</option>)}
  </select></label>
 </>
}
const periods=['Today','This week','This month','All time'] as const;
type Period=typeof periods[number];

function inPeriod(rows:Visit[],period:Period,now:Date){
 const today=local(now.toISOString()).slice(0,10);
 const monday=new Date(today+'T00:00:00Z');
 monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
 const start=period==='Today'?today:period==='This week'?monday.toISOString().slice(0,10):today.slice(0,7)+'-01';
 return rows.filter(v=>{
   const day=local(v.scheduledAt).slice(0,10);
   return v.status!=='cancelled' && Date.parse(v.scheduledAt)<=now.getTime() && (period==='All time'||day>=start);
 });
}

function totals(rows:Visit[]){
 const approved=rows.filter(v=>v.status==='approved');
 const count=(status:string)=>rows.filter(v=>v.status===status).length;
 const amount=(paid:boolean)=>approved.filter(v=>v.paid===paid).reduce((sum,v)=>sum+v.fee,0);
 return {
   approved:approved.length, rejected:count('rejected'), pending:count('submitted'), changes:count('changes'),
   rate:rows.length?(100*approved.length/rows.length).toFixed(1)+'%':'—',
   overdue:rows.filter(v=>['overdue','report overdue'].includes(statusOf(v))).length,
   missed:rows.filter(v=>v.progress==='missed').length,
   paid:amount(true), unpaid:amount(false)
 };
}

function downloadFees(rows:Visit[]){
 const header='Scheduled date EAT,Scheduled time EAT,Review status,Approved fee TZS,Payment record';
 const lines=rows.map(v=>{
   const approved=v.status==='approved';
   const state=['approved','rejected','changes','submitted','assigned'].includes(v.status)?v.status:'other';
   return [local(v.scheduledAt).replace('T',','),state,approved?v.fee:'',approved?(v.paid?'Recorded paid':'Unpaid'):''].join(',');
 });
 const url=URL.createObjectURL(new Blob([[header,...lines].join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const link=document.createElement('a');
 link.href=url;
 link.download='DirectRent-visit-fees.csv';
 link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function Performance({agents,visits}:{agents:Agent[];visits:Visit[]}){
 const [period,setPeriod]=useState<Period>('All time');
 const [agent,setAgent]=useState('');
 const rows=inPeriod(visits.filter(v=>!agent||v.agentId===agent),period,new Date());
 const summary=totals(rows);
 const grouped=new Map<string,Visit[]>();
 for(const row of rows){
   if(!grouped.has(row.agentId))grouped.set(row.agentId,[]);
   grouped.get(row.agentId)!.push(row);
 }
 return <section className="space-y-4">
  <h2 className="text-lg font-semibold">Performance & earnings</h2>
  <div className="flex flex-wrap gap-3">
   <select aria-label="Period" className={field} value={period} onChange={e=>setPeriod(e.target.value as Period)}>
    {periods.map(p=><option key={p}>{p}</option>)}
   </select>
   <select aria-label="Agent" className={field+' max-w-full'} value={agent} onChange={e=>setAgent(e.target.value)}>
    <option value="">All agents</option>
    {agents.map(a=><option key={a.id} value={a.id}>{a.name} · {a.id.slice(0,8)}</option>)}
   </select>
  </div>
  <p className="text-slate-400">By scheduled visit time in EAT through now. Weeks start Monday. Cancelled visits are excluded. Completion is approved visits divided by visits due.</p>
  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
   {Object.entries({'Visits due':rows.length,'Completion':summary.rate,'Approved unpaid':money(summary.unpaid),'Recorded paid':money(summary.paid)}).map(([label,value])=>
    <div className={panel} key={label}>{label}<strong className="block text-lg">{value}</strong></div>)}
  </div>
  <p className="text-slate-400">Fees use the current payment record for approved visits, grouped by visit date. Payment dates are unavailable. No transfers are made here.</p>
  {!rows.length&&<p>No visits due in this period.</p>}
  {agents.filter(a=>!agent||a.id===agent).map(a=>{
   const list=grouped.get(a.id)??[];
   const t=totals(list);
   return <article className={panel+' space-y-3'} key={a.id}>
    <div className="flex flex-wrap items-center justify-between gap-2">
     <strong>{a.name} · {a.id.slice(0,8)}</strong>
     <button className={button} disabled={!list.length} onClick={()=>downloadFees(list)}>Download fee CSV</button>
    </div>
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
     <span>Approved · {t.approved}/{list.length} ({t.rate})</span>
     <span>Rejected · {t.rejected}</span><span>Changes requested · {t.changes}</span>
     <span>Awaiting review · {t.pending}</span><span>Currently overdue · {t.overdue}</span>
     <span>No arrival recorded · {t.missed}</span>
     <span>Approved unpaid · {money(t.unpaid)}</span><span>Recorded paid · {money(t.paid)}</span>
    </div>
    <p className="text-xs text-slate-400">Missing arrival records require follow-up before concluding absence.</p>
    {!!list.length&&<details>
     <summary className="cursor-pointer text-blue-300">Visit and fee history</summary>
     <ul className="mt-2 max-h-80 divide-y divide-slate-800 overflow-auto">
      {list.map(v=><li key={v.id} className="flex flex-wrap justify-between gap-2 py-2">
       <span>{stamp.format(new Date(v.scheduledAt))} EAT · {title(v)}</span>
       <span>{statusOf(v)} {v.status==='approved'&&(' · '+money(v.fee)+(v.paid?' recorded paid':' unpaid'))}</span>
      </li>)}
     </ul>
    </details>}
   </article>;
  })}
 </section>
}

export default function AgentVisits(){
 const [row,select]=useState<PropertyRow|null>(null);
 const ready=row&&row.area&&row.lat!=null&&row.lng!=null&&Math.abs(row.lat)<=90&&Math.abs(row.lng)<=180;
 const [data,setData]=useState<State|null>(null);
 const [message,notify]=useState('');
 const [error,fail]=useState('');
 const [busy,setBusy]=useState(false);
 const [revision,reload]=useState(0);
 const [tab,choose]=useState('Visits');
 const [status,setStatus]=useState('');
 const [query,setQuery]=useState('');
 const [limit,setLimit]=useState(25);
 const [expanded,expand]=useState('');
 const epoch=useRef(0);
 useEffect(()=>{
   const c=new AbortController();
   async function load(){
    const id=++epoch.current;
    try{
      const next=await adminApi<State>('/uwakala/state',{signal:c.signal});
      if(next.role!=='owner')throw Error();
      if(id===epoch.current){setData(next);fail('')}
    }catch{if(id===epoch.current&&!c.signal.aborted){setData(null);fail('Unable to load visits. Check your access and refresh.')}}
   }
   if(!busy){
    void load();
    const timer=window.setInterval(()=>{if(!document.hidden&&!expanded&&tab==='Visits')void load()},60000);
    return ()=>{c.abort();window.clearInterval(timer);epoch.current++};
   }
 },[revision,busy,expanded,tab]);
 async function act(payload:Record<string,unknown>,question:string){
   if(busy||!window.confirm(question))return;
   epoch.current++;setBusy(true);fail('');notify('');
   try{
     const next=await adminApi<State>('/uwakala/action',{method:'POST',body:JSON.stringify(payload)});
     if(next.role!=='owner')throw Error('Check access.');
     setData(next);select(null);notify('Saved.');expand('');choose('Visits');setStatus('');setQuery('');
   }catch(e){fail((e as Error).message+' Check the current state before retrying.')}
   finally{setBusy(false)}
 }
 const visits=data?.visits??[],agents=data?.agents??[];
 const names=new Map(agents.map(a=>[a.id,a.name]));
 const active=agents.filter(a=>a.status==='active');
 const matches=visits.filter(v=>(tab!=='Reports'||v.notes||v.status==='submitted')&&(!status||statusOf(v)===status)&&[v.property,v.unit,v.id,names.get(v.agentId)].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 const pending=visits.filter(v=>v.status==='submitted').length;
 const attention=visits.filter(v=>['overdue','report overdue','missed'].includes(statusOf(v))).length;
 function schedule(e:FormEvent<HTMLFormElement>,v?:Visit){
   e.preventDefault();
   if(!v&&!ready)return;
   const f=new FormData(e.currentTarget);
   const scheduledAt=String(f.get('scheduledAt'))+':00+03:00';
   if(Date.parse(scheduledAt)<=Date.now()||scheduledAt.slice(11,16)>='17:00'){fail('Choose a future time before 17:00 EAT.');return}
   const agentId=String(f.get('agentId'));
   const details=v?{action:'move',visitId:v.id,revision:v.revision}:{action:'assign',listingId:Number(f.get('listingId')),unit:f.get('unit'),area:f.get('area'),fee:Number(f.get('fee')),lat:Number(f.get('lat')),lng:Number(f.get('lng')),referrerId:f.get('referrerId')||null};
   void act({...details,scheduledAt,agentId,consent:true},'Confirm '+(v?title(v):'listing #'+f.get('listingId'))+' for '+names.get(agentId)+' on '+stamp.format(new Date(scheduledAt))+' EAT? The landlord and affected agents will be notified.');
 }
 function form(v?:Visit){
   return <form key={v?.id??'new'} onSubmit={e=>schedule(e,v)} className="mt-4 grid gap-3 sm:grid-cols-2">
    {!v&&<PropertyPicker select={select}/>}
    {!v&&row&&<div key={row.id} className="sm:col-span-2 grid gap-2 rounded-lg bg-slate-900 p-3">
      <strong>#{row.id} · {row.title} · {row.verification}</strong>
      <input type="hidden" name="listingId" value={row.id}/>
      <label>Unit <input className={field} required name="unit" defaultValue={row.unit} placeholder={row.multi?'Enter agreed unit':''} maxLength={70}/></label>
      <label>Area <input className={field} readOnly name="area" value={row.area}/></label>
      {ready?<><input type="hidden" name="lat" value={String(row.lat)}/><input type="hidden" name="lng" value={String(row.lng)}/>
      <span>{row.lat}, {row.lng} · <a className="text-blue-300 underline" target="_blank" rel="noopener noreferrer" href={'https://www.google.com/maps/search/?api=1&query='+row.lat+','+row.lng}>Open in Google Maps</a></span></>:<p role="alert">Correct the listing area or coordinates before scheduling.</p>}
    </div>}
    <VisitSlot agents={active} visits={visits} visit={v}/>
    {!v&&<>
     <label className="grid gap-1">Visit fee · TZS<input className={field} required name="fee" type="number" min="0" max="10000000"/></label>
     <label className="grid gap-1">Referring agent, if any<select name="referrerId" className={field}><option value="">None</option>{agents.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
    </>}
    <label className="sm:col-span-2"><input key={row?.id} type="checkbox" required/> The landlord agreed to this assignment and visit time.</label>
    <button className={submit} disabled={busy||!active.length||(!v&&!ready)}>{v?'Save new assignment':'Assign visit'}</button>
   </form>;
 }
 return <section className="space-y-4 text-sm text-slate-200">
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[['Visits',visits.length],['Active agents',active.length],['Reports to review',pending],['Late or missed',attention]].map(([k,n])=><div className={panel} key={k}><span className="text-slate-400">{k}</span><strong className="mt-1 block text-2xl">{data?n:'—'}</strong></div>)}</div>
  <div className="flex flex-wrap gap-2">{['Visits','New assignment','Reports','Agents & fees','Performance'].map(t=><button key={t} disabled={busy} aria-pressed={tab===t} className={tab===t?submit:button} onClick={()=>{select(null);choose(t);expand('');setStatus('');setQuery('');setLimit(25);notify('')}}>{t}</button>)}
   <button className={button+' ml-auto'} disabled={busy} onClick={()=>{expand('');select(null);reload(x=>x+1)}}>Refresh</button>
  </div>
  {message&&<p role="status" className="text-emerald-300">{message}</p>}
  {error&&<p role="alert" className="text-amber-300">{error}</p>}
  {!data?(!error&&<p>Loading visits…</p>):tab==='New assignment'?<div className={panel}>
   <h2 className="text-lg font-semibold">Schedule a visit</h2><p className="text-slate-400">Use the agreed property location. Visits must start before 17:00 EAT.</p>
   {!active.length&&<p>No active agents available.</p>}{form()}
  </div>:tab==='Performance'?<Performance agents={agents} visits={visits}/>:tab==='Agents & fees'?<>
   <p className="text-slate-400">All assignments · Fees reflect recorded visit amounts only. No transfers are initiated here.</p>
   {!agents.length&&<p>No agents found.</p>}
   {agents.map(a=>{
     const list=visits.filter(v=>v.agentId===a.id);
     const fees=(paid:boolean)=>money(list.filter(v=>v.paid===paid&&(paid||v.status==='approved')).reduce((s,v)=>s+v.fee,0));
     const paused=a.status==='suspended';
     return <article key={a.id} className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2"><strong>{a.name} · {a.status}</strong>
       <button className={button} disabled={busy} onClick={()=>void act({action:paused?'reactivate':'suspend',agentId:a.id},(paused?'Reactivate ':'Suspend ')+a.name+'? Existing visits will not be reassigned automatically.')}>{paused?'Reactivate':'Suspend'}</button>
      </div>
      <div className="mt-3 grid gap-2 text-slate-300 sm:grid-cols-3">
       <span>Assigned overall · {list.length}</span><span>Approved · {list.filter(v=>v.status==='approved').length}</span>
       <span>Missed · {list.filter(v=>v.progress==='missed').length}</span>
       <span>Awaiting review · {list.filter(v=>v.status==='submitted').length}</span>
       <span>Approved unpaid · {fees(false)}</span><span>Recorded paid · {fees(true)}</span>
      </div>
     </article>;
   })}
  </>:<>
   <div className="flex flex-wrap gap-2">
    <input type="search" className={field+' flex-1'} placeholder="Agent, property, unit or assignment ID" aria-label="Search visits" value={query} onChange={e=>{setQuery(e.target.value);setLimit(25)}}/>
    <select aria-label="Visit status" className={field} value={status} onChange={e=>{setStatus(e.target.value);setLimit(25)}}><option value="">All statuses</option>{Array.from(new Set(visits.map(statusOf))).sort().map(s=><option key={s}>{s}</option>)}</select>
   </div>
   <p className="text-xs text-slate-400">{matches.length} matching visits · EAT · Missed means no recorded check-in or arrival by 17:00. Confirm attendance before taking action.</p>
   {matches.slice(0,limit).map(v=><article key={v.id} className={panel}>
    <button type="button" className="flex w-full flex-wrap items-center justify-between gap-3 text-left" aria-expanded={expanded===v.id} onClick={()=>expand(expanded===v.id?'':v.id)}>
     <span className="min-w-0 break-words"><strong>{title(v)}</strong><span className="mt-1 block text-xs text-slate-400">{names.get(v.agentId)??'Unknown agent'} · {v.area}</span></span>
     <span>{stamp.format(new Date(v.scheduledAt))} EAT</span>
     <span className={'rounded-md px-3 py-1 capitalize '+tone(v)}>{statusOf(v)}</span>
     <span className="text-blue-300">{expanded===v.id?'Hide':'Details'}</span>
    </button>
    {expanded===v.id&&<div className="mt-4 space-y-3 border-t border-slate-700 pt-4">
     <p className="break-all">Listing #{v.listingId} · {v.id}</p>
     <p>{money(v.fee)} · {v.paid?'Paid':'Not marked paid'} · Events · {v.signals?.join(', ')||'None'}</p>
     {v.notes&&<div className="space-y-2 break-words"><p>Property · {v.propertyResult} / Identity · {v.identityResult} / Authority · {v.authorityResult}</p><p>Report · {v.notes}</p>{v.reviewNotes&&<p>Review · {v.reviewNotes}</p>}</div>}
     {v.status==='submitted'&&<form className="grid gap-3" onSubmit={e=>{
      e.preventDefault();const f=new FormData(e.currentTarget);
      void act({action:'decide',decision:f.get('decision'),notes:f.get('notes'),visitId:v.id,revision:v.revision},'Save decision for '+title(v)+' · '+f.get('decision')+'?');
     }}>
      <select required className={field} aria-label="Decision" name="decision"><option value="">Choose decision</option><option value="changes">Request changes</option><option value="rejected">Reject</option><option value="approved" disabled={![v.propertyResult,v.identityResult,v.authorityResult].every(x=>x==='confirmed')}>Approve</option></select>
      <textarea className={field} placeholder="Review notes" aria-label="Review notes" name="notes" required minLength={5} maxLength={1200}/>
      <button className={submit} disabled={busy}>Save review</button>
     </form>}
     {v.editable&&<><details><summary className="cursor-pointer text-blue-300">Reschedule or change agent</summary>{form(v)}</details>
     <button className={button+' text-red-300'} disabled={busy} onClick={()=>void act({action:'cancel',visitId:v.id,revision:v.revision},'Cancel '+title(v)+' and notify the landlord and agent?')}>Cancel visit</button></>}
    </div>}
   </article>)}
   {limit<matches.length&&<button className={button} onClick={()=>setLimit(n=>n+25)}>Show more</button>}
  </>}
 </section>;
}
