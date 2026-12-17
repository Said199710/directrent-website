"use client";
import {useEffect,useRef,useState} from 'react';
import {adminApi} from '@/lib/admin-api';

type Credential={number:string;name:string;title:string;photo:string;qr:string;expires:string};
export default function Wallet(){
  const generation=useRef(0);
  const [item,setItem]=useState<Credential|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [seconds,setSeconds]=useState(0);
  const timer=useRef<number|undefined>(undefined);
  function hide(){
    generation.current++;
    window.clearInterval(timer.current);
    setItem(null);
    setBusy(false);
    setMessage('');
  }
  useEffect(()=>{
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('pagehide',hide);
    return ()=>{
      generation.current++;
      window.clearInterval(timer.current);
      document.removeEventListener('visibilitychange',hide);
      window.removeEventListener('pagehide',hide);
    };
  },[]);
  async function show(){
    hide();
    const id=generation.current;
    const start=performance.now();
    setBusy(true);
    try{
      const data=await adminApi<{cards:Credential[];ttl:number}>('/credentials/wallet');
      if(id!==generation.current)return;
      setBusy(false);
      const card=data.cards.find(c=>c.photo);
      if(!card){setMessage('No active staff card.');return}
      function tick(){
        if(id!==generation.current)return;
        const remaining=Math.ceil(data.ttl-(performance.now()-start)/1000);
        if(!(remaining>0)){hide();setMessage('QR expired. Request a new code.');return}
        setSeconds(remaining);
      }
      setItem(card);
      timer.current=window.setInterval(tick,250);
      tick();
    }catch{
      if(id===generation.current){hide();setMessage('Could not load your ID. Please try again.')}
    }
  }
  return <section className="rounded-xl border border-slate-800 bg-slate-950 p-5 text-white">
    <h2 className="font-semibold">Digital ID</h2>
    <p className="my-2 text-sm text-slate-400">Your QR is valid for up to 60 seconds. It cannot authorize a visit.</p>
    {item&&<div className="my-4 flex flex-col items-center gap-2 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={'data:image/jpeg;base64,'+item.photo} width={80} alt="Your portrait"/>
      <strong>{item.name}</strong><span>{item.title} · {item.number}</span>
      <span>Expires {item.expires}</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={'data:image/png;base64,'+item.qr} width={300} alt="Temporary verification QR"/>
      <span>{seconds}s</span>
    </div>}
    <p role="status">{message}</p>
    <button className="mt-2 rounded-lg bg-blue-600 px-4 py-2" type="button" disabled={busy} onClick={item?hide:show}>{busy?'Loading…':item?'Hide ID':'Show digital ID'}</button>
  </section>
}
