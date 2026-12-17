"use client";
import {useState} from 'react';
import {API_URL,getAdminToken} from '@/lib/admin-api';

type Card = {id:number;number:string;name:string;status:string;version:number;expires:string;eligible:boolean};
const actions:Record<string,string[]> = {
  ACTIVE:['suspend','lost','renew','revoke'], SUSPENDED:['activate','lost','revoke'],
  LOST:['replace','revoke'], EXPIRED:['renew','revoke']
};
const control='rounded-lg border border-slate-600 bg-slate-900 p-2 text-sm text-white disabled:opacity-40';

async function request(path:string,body?:FormData|null) {
  const token=getAdminToken();
  if(!token) throw Error('Sign in again');
  const response=await fetch(API_URL+'/credentials/cards'+path,{
    method:body===undefined?'GET':'POST',body,cache:'no-store',redirect:'error',
    headers:{Authorization:'Bearer '+token}
  });
  if(response.status===404)throw Error('Official cards unavailable. Verify service configuration.');
  if(!response.ok){
    const info=await response.json().catch(()=>null);
    throw Error(typeof info?.detail==='string'?info.detail:'Check access and input ('+response.status+')');
  }
  return response;
}

export default function OfficialCards(){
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
    setRows(result);setOffset(start);
    if(!result.length)setMessage('No cards on this page.');
  }
  async function change(card:Card,action:string){
    if(!confirm(action+' '+card.number+' for '+card.name+'?'))return;
    const days=['renew','replace'].includes(action)?prompt('Validity in days','180'):'180';
    if(!days)return;
    await request('/'+card.id+'/'+action+'?version='+card.version+'&days='+encodeURIComponent(days),null);
    await refresh(offset);
  }
  async function download(card:Card){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(await (await request('/'+card.id+'/pdf')).blob());
    a.download=card.number+'-official.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  return <details className="mb-6 rounded-xl border border-slate-700 p-4">
    <summary className="cursor-pointer font-semibold">Official identity cards</summary>
    <p className="my-3 text-sm">Permanent records. Use the registered name and user ID. QR shows status, card number, title and expiry. Revocation is final.</p>
    <form className="grid gap-3 md:grid-cols-2" onSubmit={e=>{
      e.preventDefault();const form=e.currentTarget;const data=new FormData(form);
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
      <button className="rounded-lg bg-blue-600 p-3 text-white disabled:opacity-40" disabled={busy}>Issue official card</button>
    </form>
    <p role="status" className="my-3 text-amber-300">{busy?'Working…':message}</p>
    <button className={control} disabled={busy} onClick={()=>void run(()=>refresh(0))}>Load cards</button>
    {offset>0&&<button className={control} disabled={busy} onClick={()=>void run(()=>refresh(offset-50))}>Previous</button>}
    {rows.length===50&&<button className={control} disabled={busy} onClick={()=>void run(()=>refresh(offset+50))}>Next</button>}
    {rows.map(c=><article className="my-3 border-t border-slate-700 py-3" key={c.id}>
      <p>{c.number} · {c.name} · {c.eligible?c.status:'Holder inactive or changed'} · {c.expires}</p>
      {c.eligible&&c.status==='ACTIVE'&&<button disabled={busy} className={control} onClick={()=>void run(()=>download(c))}>PDF</button>}
      <button className={control} disabled={busy} onClick={()=>void run(async()=>{
        setHistory(JSON.stringify(await (await request('/'+c.id+'/history')).json(),null,2))
      })}>History</button>
      {(actions[c.status]||[]).map(action=><button className={control} disabled={busy} key={action}
        onClick={()=>void run(()=>change(c,action))}>{action}</button>)}
    </article>)}
    {history&&<pre className="max-h-64 overflow-auto">{history}</pre>}
  </details>
}
