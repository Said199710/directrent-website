"use client";
import {useState} from 'react';
import {API_URL,getAdminToken} from '@/lib/admin-api';

type Summary={counts:Record<string,number>;due:{number:string;days:number;threshold:number}[]};
type Card = {role:string;kind:string;visible:boolean;id:number;number:string;name:string;status:string;version:number;expires:string;eligible:boolean};
const actions:Record<string,string[]> = {
  ACTIVE:['suspend','lost','renew','revoke'], SUSPENDED:['activate','lost','revoke'],
  LOST:['replace','revoke'], EXPIRED:['renew','revoke']
};
const control='rounded-lg border border-slate-600 bg-slate-900 p-2 text-sm text-white disabled:opacity-40';

async function request(path:string,body?:FormData|null|string,method?:string) {
  const token=getAdminToken();
  if(!token) throw Error('Sign in again');
  const response=await fetch(API_URL+'/credentials/cards'+path,{
    method:method??(body===undefined?'GET':'POST'),body,cache:'no-store',redirect:'error',
    headers:{...(typeof body==='string'?{'Content-Type':'application/json'}:{}),Authorization:'Bearer '+token}
  });
  if(response.status===404)throw Error('Official cards unavailable. Verify service configuration.');
  if(!response.ok){
    const info=await response.json().catch(()=>null);
    throw Error(typeof info?.detail==='string'?info.detail:'Check access and input ('+response.status+')');
  }
  return response;
}

export default function OfficialCards(){
  const [summary,setSummary]=useState<Summary|null>(null);
  const [selected,setSelected]=useState<number[]>([]);
  const [kind,setKind]=useState('EMP');
  const [portrait,setPortrait]=useState('');
  const [rows,setRows]=useState<Card[]>([]);
  const [offset,setOffset]=useState(0);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [history,setHistory]=useState('');
  async function run(task:()=>Promise<void>){
    if(busy)return;
    setBusy(true);setMessage('');setHistory('');
    try{await task()}catch(e){setMessage((e as Error).message)}finally{setBusy(false)}
  }
  async function refresh(start:number){
    const result:Card[]=await (await request('?offset='+start)).json();
    setRows(result);setSelected([]);setSummary(await (await request("/summary")).json());setOffset(start);
    if(!result.length)setMessage('No cards on this page.');
  }
  async function change(card:Card,action:string){
    if(!confirm(action+' '+card.number+' for '+card.name+'?'))return;
    const days=['renew','replace'].includes(action)?prompt('Validity in days','180'):'180';
    if(!days)return;
    await request('/'+card.id+'/'+action+'?version='+card.version+'&days='+encodeURIComponent(days),null);
    await refresh(offset);
  }
  async function display(response:Promise<Response>){
    const tab=window.open('about:blank','_blank');
    if(tab)tab.opener=null;
    try{
      const url=URL.createObjectURL(await (await response).blob());
      if(tab)tab.location.replace(url);
      else{const a=document.createElement('a');a.href=url;a.download='DirectRent-print.pdf';a.click()}
      setTimeout(()=>URL.revokeObjectURL(url),120000);
    }catch(e){tab?.close();throw e}
  }
  async function download(card:Card){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(await (await request('/'+card.id+'/pdf')).blob());
    a.download=card.number+'-official.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  return <details open onToggle={e=>{if(e.currentTarget.open&&!busy)void run(()=>refresh(0))}} className="mb-6 rounded-xl border border-slate-700 p-4">
    <summary className="cursor-pointer font-semibold">Official identity cards</summary>
    {summary&&<section className="my-4">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">{Object.entries(summary.counts).map(([k,v])=>
        <div key={k} className="rounded-xl border border-slate-700 bg-slate-900 p-3"><span className="text-xs text-slate-300">{k}</span><strong className="block text-xl">{v}</strong></div>)}</div>
      {summary.due.map(item=><p className="mt-2 text-amber-300" key={item.number}>Within {item.threshold} days · {item.number} · {item.days===0?'Expires today':item.days+' days left'}</p>)}
    </section>}
    <p className="my-3 text-sm">Use the registered name and user ID. Anyone with a valid QR link can see the card number, title and expiry. Staff and executive names and photos stay private. Revocation is final.</p>
    <form className="grid gap-3 md:grid-cols-2" onSubmit={e=>{
      e.preventDefault();const form=e.currentTarget;const data=new FormData(form);
      if((e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='preview'){
        void run(()=>display(request('?preview=true',data)));return
      }
      void run(async()=>{if(!confirm('Issue a permanent card for user #'+data.get('holder')+'?'))return;await request('',data);form.reset();setKind("EMP");setPortrait("");await refresh(0)});
    }}>
      <label>User ID<input className={control+' w-full'} name="holder" type="number" required min="1"/></label>
      <label>Registered name<input className={control+' w-full'} name="name" required minLength={2} maxLength={70}/></label>
      <select value={kind} onChange={e=>setKind(e.target.value)} name="kind" className={control} aria-label="Card type">
        <option value="EMP">Staff</option><option value="EX">Executive (super admin)</option><option value="AG">Authorized agent</option>
      </select>
      <label>Title (fixed for agents)<input className={control+' w-full'} key={kind} name="role" defaultValue={kind==="AG"?"Property Verification":""} readOnly={kind==="AG"} required minLength={2} maxLength={50}/></label>
      <label>Days · Executive ≤365 / Staff ≤730 / Agent ≤180<input className={control+' w-full'} name="days" required type="number" min={1} max={730} defaultValue={180}/></label>
      <label>Portrait · JPEG or PNG, max 3 MB<input className="block w-full" type="file" name="photo" onChange={e=>{const file=e.target.files?.[0];setPortrait("");if(!file)return;if(file.size>3000000){e.target.value="";setMessage("Photo exceeds 3 MB");return}const reader=new FileReader();reader.onload=()=>setPortrait(String(reader.result));reader.readAsDataURL(file)}} required accept="image/jpeg,image/png"/></label>
      {portrait&&<div role="img" aria-label="Portrait preview" className="h-36 w-28 rounded-lg bg-cover bg-center" style={{backgroundImage:'url("'+portrait+'")'}}/>}
      {kind==='AG'&&<label className="md:col-span-2"><input type="checkbox" name="share" value="true"/> Agent consents to showing name and photo only to the signed-in owner of the assigned listing during assigned visits, until report submission or 17:00 EAT that day, whichever comes first.</label>}
      <button type="submit" value="preview" className={control} disabled={busy}>Preview both sides</button>
      <button className="rounded-lg bg-blue-600 p-3 text-white disabled:opacity-40" disabled={busy}>Issue official card</button>
    </form>
    <p role="status" className="my-3 text-amber-300">{busy?'Working…':message}</p>
    <button className={control} disabled={busy} onClick={()=>void run(()=>refresh(0))}>Load cards</button>
    <button className={control} disabled={busy||!selected.length} onClick={()=>void run(()=>display(request('/sheet',JSON.stringify(selected))))}>Print A4 ({selected.length}/8)</button>
    <p className="text-xs text-slate-400">A4 · Actual size 100% · Duplex long edge. Test alignment on paper first.</p>
    {offset>0&&<button className={control} disabled={busy} onClick={()=>void run(()=>refresh(offset-50))}>Previous</button>}
    {rows.length===50&&<button className={control} disabled={busy} onClick={()=>void run(()=>refresh(offset+50))}>Next</button>}
    {rows.map(c=><article className="my-3 border-t border-slate-700 py-3" key={c.id}>
      {c.eligible&&c.status==='ACTIVE'&&<label><input type="checkbox" checked={selected.includes(c.id)} disabled={!selected.includes(c.id)&&selected.length>=8} onChange={e=>setSelected(e.target.checked?[...selected,c.id]:selected.filter(id=>id!==c.id))}/> A4</label>}
      <p>{c.number} · {c.name} · {c.eligible?c.status:'Holder inactive or changed'} · {c.expires}</p>
      {c.eligible&&c.status==='ACTIVE'&&<button disabled={busy} className={control} onClick={()=>void run(()=>download(c))}>PDF</button>}
      {c.eligible&&c.status==='ACTIVE'&&<button className={control} disabled={busy} onClick={()=>void run(()=>display(request('/'+c.id+'/pdf')))}>Open & print</button>}
      {['ACTIVE','SUSPENDED'].includes(c.status)&&<details key={c.version} className="my-2">
        <summary className="cursor-pointer">Edit card · Owner-only portrait {c.kind==='AG'&&c.visible?'visit only':'hidden'}</summary>
        <form className="my-3 grid gap-3" onSubmit={e=>{
          e.preventDefault();const data=new FormData(e.currentTarget);
          if(!(data.get('photo') as File)?.size)data.delete('photo');
          if(!confirm('Name, title or portrait changes invalidate the old QR and require reprinting. Save changes?'))return;
          void run(async()=>{
            const result=await (await request('/'+c.id+'?version='+c.version,data,'PUT')).json();
            await refresh(offset);setMessage(result.reprint?'Saved. Print a new PDF. The old QR is invalid.':'Saved. Your QR is unchanged.');
          });
        }}>
          <label>Registered name <input required className={control} name="name" defaultValue={c.name} maxLength={70}/></label>
          <label>Job title <input required className={control} name="role" defaultValue={c.role} readOnly={c.kind==='AG'||c.number==='DR-EX-0001'} maxLength={50}/></label>
          <label>Replace portrait <input name="photo" type="file" accept="image/png,image/jpeg"/></label>
          {c.kind==='AG'&&<label><input type="checkbox" defaultChecked={c.visible} name="share" value="true"/> Agent agrees to show name and photo only to the signed-in owner of the assigned listing from the scheduled visit until report submission or 17:00 EAT that day.</label>}
          <button className={control} disabled={busy}>Save changes</button>
        </form>
      </details>}
      <button className={control} disabled={busy} onClick={()=>void run(async()=>{
        setHistory(JSON.stringify(await (await request('/'+c.id+'/history')).json(),null,2))
      })}>History · includes first daily verification per version</button>
      {(actions[c.status]||[]).map(action=><button className={control} disabled={busy} key={action}
        onClick={()=>void run(()=>change(c,action))}>{action}</button>)}
    </article>)}
    {history&&<pre className="max-h-64 overflow-auto">{history}</pre>}
  </details>
}
