"use client";
import {useEffect,useRef,useState} from 'react';
import AdminShell from '@/components/admin/AdminShell';
import PrivateVideoReview from '@/components/admin/PrivateVideoReview';
import {useCapabilities} from '@/lib/staff-access';
import {classifyImage,getMediaQueue,isMediaReviewEnabled,getMediaReviewScope,mediaReviewLabel,loadVerifiedImage,releaseMedia,submitMediaDecision} from '@/lib/media-moderation-api';
import {canCommitDecision,canReleaseMedia,emptyChecks,makeDecisionForm,makeReleaseForm,mediaChecks,parseAdvisory,parseDecision,parseMediaQueueResponse,parseRelease,type AdvisoryResult,type ReviewItem,type ReviewChecks,type CheckValue} from '@/lib/media-moderation-policy';

const panel='rounded-xl border border-white/10 bg-slate-900 text-slate-100 p-5';
const button='rounded-lg px-4 py-2 text-sm font-medium border border-white/20 disabled:opacity-50 disabled:cursor-not-allowed';
const message=(e:unknown)=>e instanceof Error?e.message:'Media review unavailable. It remains pending.';

export default function Page(){
  return <AdminShell title="Media moderation"><StagingGate/></AdminShell>;
}
function StagingGate(){
  const {capabilities,error}=useCapabilities();
  const [staging,setStaging]=useState(false);
  useEffect(()=>setStaging(isMediaReviewEnabled()),[]);
  if(!staging)return <section className={panel}>Media moderation is inactive for this workspace.</section>;
  if(error||capabilities?.super_admin!==true)return <section className={panel}>Super Admin and MFA access are required to review private media.</section>;
  return <ModerationQueue/>;
}
function ModerationQueue(){
  const [items,setItems]=useState<ReviewItem[]>([]);
  const [publicationEnabled,setPublicationEnabled]=useState(false);
  const [selected,setSelected]=useState<number|null>(null);
  const [version,setVersion]=useState(0);
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);setItems([]);setPublicationEnabled(false);setSelected(null);setError('');
    getMediaQueue(controller.signal).then(parseMediaQueueResponse).then(queue=>{
      if(!controller.signal.aborted){setPublicationEnabled(queue.publicationEnabled);setItems(queue.items);}
    }).catch(e=>{if(!controller.signal.aborted)setError(message(e))})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false)});
    return ()=>controller.abort();
  },[version]);
  const item=items.find(x=>x.id===selected);
  const productionPilot=getMediaReviewScope()==="production-pilot";
  return <div className="space-y-4">
    <section className={panel}>
      <div className="flex flex-wrap justify-between items-start gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-wide text-amber-300">{mediaReviewLabel()} • {productionPilot?'Independent release gate':publicationEnabled?'Explicit release enabled':'No publication'}</p>
          <h1 className="text-xl font-semibold mt-1">Private media review queue</h1>
          <p className="text-sm text-slate-400 mt-1">{productionPilot?'Only explicitly allowlisted private synthetic videos appear in this queue. Validation is not approval. A separate server-gated publication decision is required.':<>AI results are advisory. A reviewer must inspect each image and record an independent decision. Videos remain pending. {publicationEnabled?'An approved image requires a separate verified release action.':'Publication remains disabled.'}</>}</p></div>
        <button className={button} disabled={busy||loading} onClick={()=>{setNotice('');setVersion(v=>v+1)}}>Refresh queue</button>
      </div>
      {notice&&<p role="status" className="mt-4 rounded-lg bg-emerald-500/10 p-3 text-emerald-200">{notice}</p>}
      {error&&<p role="alert" className="mt-4 rounded-lg bg-red-500/10 p-3 text-red-200">{error}</p>}
      {loading&&<p role="status" className="mt-3">Loading private queue…</p>}
      {!loading&&!error&&items.length===0&&<p className="mt-3">No media awaiting review or release.</p>}
    </section>
    <div className="grid gap-4 lg:grid-cols-[minmax(230px,1fr)_minmax(0,2fr)]">
      <section className={panel}>
        <h2 className="font-semibold mb-3">Review queue ({items.length})</h2>
        <ul className="space-y-2">{items.map(row=><li key={row.id}><button disabled={busy} aria-pressed={selected===row.id} className={'w-full rounded-lg border p-3 text-left disabled:opacity-50 '+(selected===row.id?'border-blue-600 bg-blue-500/15':'border-white/10')} onClick={()=>{setNotice('');setSelected(row.id)}}><span className="block font-semibold">{row.media_type==='image'?'Image':'Video'} #{row.id}</span><span className="text-sm text-slate-400">Listing #{row.listing_id} • {row.status==='approved'?'Approved / private':'Pending'}</span></button></li>)}</ul>
      </section>
      {item?<ReviewPanel key={item.id+'-'+version} item={item} publicationEnabled={publicationEnabled} setParentBusy={setBusy} onSaved={decision=>{setNotice(decision==='released'?'Approved image released after explicit review.':'Review '+decision+'. No media was published.');setVersion(v=>v+1)}}/>:<section className={panel}>Select a private media item to review.</section>}
    </div>
  </div>
}

function ReviewPanel({item,publicationEnabled,setParentBusy,onSaved}:{item:ReviewItem;publicationEnabled:boolean;setParentBusy:(value:boolean)=>void;onSaved:(decision:string)=>void}){
  const [preview,setPreview]=useState<{url:string;digest:string}|null>(null);
  const [viewed,setViewed]=useState(false);
  const [advisory,setAdvisory]=useState<AdvisoryResult|null>(null);
  const [checks,setChecks]=useState<ReviewChecks>(emptyChecks);
  const [complete,setComplete]=useState(false);
  const [releaseConfirmed,setReleaseConfirmed]=useState(false);
  const [operation,setOperation]=useState('');
  const [error,setError]=useState('');
  const [locked,setLocked]=useState(false);
  const controller=useRef<AbortController|null>(null);
  const urlRef=useRef<string|null>(null);
  const clearPreview=()=>{
    if(urlRef.current)URL.revokeObjectURL(urlRef.current);
    urlRef.current=null;
    setPreview(null);setViewed(false);setChecks(emptyChecks());setComplete(false);setReleaseConfirmed(false);
  };
  useEffect(()=>()=>{controller.current?.abort();if(urlRef.current)URL.revokeObjectURL(urlRef.current);setParentBusy(false)},[setParentBusy]);
  async function run(name:string,work:(signal:AbortSignal)=>Promise<void>,onFailure?:()=>void){
    if(controller.current||locked)return;
    const abort=new AbortController();controller.current=abort;setOperation(name);setParentBusy(true);setError('');
    try{await work(abort.signal)}
    catch(e){if(!abort.signal.aborted){onFailure?.();setError(message(e))}}
    finally{if(!abort.signal.aborted){controller.current=null;setOperation('');setParentBusy(false)}}
  }
  if(item.media_type==='video')return <PrivateVideoReview item={item} setParentBusy={setParentBusy}/>;
  const approved=mediaChecks.every(({key})=>checks[key]==='pass');
  const canSubmit=!operation&&!locked&&canCommitDecision(item,checks,complete,preview?.digest||null,viewed);
  const readyForRelease=!operation&&!locked&&canReleaseMedia(item,publicationEnabled,preview?.digest||null,viewed,releaseConfirmed);
  function saveRelease(){
    if(!readyForRelease||!window.confirm('Release this verified approved image to staging? It may become visible to staging marketplace users.'))return;
    void run('Releasing approved image…',async signal=>{
      const form=makeReleaseForm(item,publicationEnabled,preview?.digest||null,viewed,releaseConfirmed);
      const result=parseRelease(await releaseMedia(item,publicationEnabled,form,signal),item.id);
      if(!signal.aborted){setLocked(true);clearPreview();onSaved(result)}
    },()=>{setLocked(true);clearPreview()});
  }
  function saveDecision(){
    if(!canSubmit||!window.confirm(approved?'Record this image review as approved? This does not publish the image.':'Record this image review as rejected? This does not publish the image.'))return;
    const expected=approved?'approved':'rejected';
    void run('Recording decision…',async signal=>{
      const form=makeDecisionForm(item,checks,complete,preview?.digest||null,viewed);
      const decision=parseDecision(await submitMediaDecision(item,form,signal),item.id,expected);
      if(!signal.aborted){setLocked(true);clearPreview();onSaved(decision)}
    },()=>{setLocked(true);clearPreview()});
  }
  return <section className={panel}>
    <h2 className="font-semibold">Image #{item.id} • Listing #{item.listing_id}</h2>
    <p className="text-sm text-slate-400">Status: {item.status==='approved'?'Approved / private':'Pending'}. No public media links are available here.</p>
    {error&&<p role="alert" className="my-3 rounded-lg bg-red-500/10 p-3 text-red-200">{error}</p>}
    {locked&&<p role="status" className="my-3">Refresh the queue before any further review.</p>}
    <button className={button+' mt-3'} disabled={!!operation||locked} onClick={()=>void run('Verifying private image…',async signal=>{
      clearPreview();setAdvisory(null);
      const result=await loadVerifiedImage(item,signal);
      if(signal.aborted)return;
      const url=URL.createObjectURL(result.blob);urlRef.current=url;setPreview({url,digest:result.digest});
    },clearPreview)}>Load verified private image</button>
    {preview&&<div className="mt-3 rounded-lg border bg-slate-950 p-2">
      {/* The only display URL is a verified in-memory blob; it is revoked after review. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={preview.url} alt="Private image awaiting moderation" className="max-h-[540px] w-full object-contain" onLoad={e=>{if(e.currentTarget.src===urlRef.current)setViewed(true)}} onError={e=>{if(e.currentTarget.src!==urlRef.current)return;clearPreview();setError('The verified image cannot be displayed. Media remains private.')}}/>
      <p className="text-xs text-slate-400">SHA-256 verified: {preview.digest.slice(0,12)}…</p></div>}
    {item.status==='approved'?<fieldset disabled={!viewed||!!operation||locked||!publicationEnabled} className="mt-5 border-t pt-4 space-y-3">
      <legend className="sr-only">Separate staging release</legend><h3 className="font-semibold">Separate staging release</h3>
      <p className="text-sm text-slate-400">Review is already approved. Release is a distinct server-gated action and never follows automatically from an AI result or review decision.</p>
      {publicationEnabled&&<><label className="flex gap-2 text-sm"><input type="checkbox" checked={releaseConfirmed} onChange={e=>setReleaseConfirmed(e.target.checked)}/>I confirm this exact verified approved image should be released to staging.</label>
      <button className={button+' bg-amber-500/10 text-amber-200'} disabled={!readyForRelease} onClick={saveRelease}>Release approved image to staging</button></>}
      {!publicationEnabled&&<p role="status">Publication is disabled. This image remains private.</p>}
    </fieldset>:<>
    <div className="mt-5 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">AI advisory results</h3><button className={button} disabled={!!operation||!viewed||locked} onClick={()=>void run('Checking AI advice…',async signal=>{setAdvisory(null);const result=parseAdvisory(await classifyImage(item,signal),item.id);if(!signal.aborted)setAdvisory(result)},()=>setAdvisory(null))}>Run AI check</button></div>
      <p className="mt-2 text-sm text-slate-400">AI output never records a decision and does not fill the human review below.</p>
      {advisory&&<><p className="mt-2 text-sm">{advisory.classification_available?'Classifier returned advice.':'Classifier unavailable. Media remains pending.'}</p><ul className="mt-2 space-y-1 text-sm">{mediaChecks.map(({key,label})=><li key={key}>{label}: <strong>{advisory.checks[key]}</strong></li>)}</ul></>}
    </div>
    <fieldset disabled={!viewed||!!operation||locked} className="mt-5 border-t pt-4 space-y-3">
      <legend className="sr-only">Independent human review</legend><h3 className="font-semibold">Independent human review</h3>
      {mediaChecks.map(({key,label})=><label key={key} className="flex flex-wrap items-center justify-between gap-2 text-sm">{label}<select className="rounded-lg border border-white/20 bg-slate-950 p-2" value={checks[key]} onChange={e=>{setChecks(c=>({...c,[key]:e.target.value as CheckValue}));setComplete(false)}}><option value="unknown">Not reviewed</option><option value="pass">Pass</option><option value="fail">Fail</option></select></label>)}
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={complete} onChange={e=>setComplete(e.target.checked)}/>I inspected the entire verified image and confirm these independent checks.</label>
      <button className={button+' bg-slate-900 text-white'} disabled={!canSubmit} onClick={saveDecision}>{approved?'Approve review only':'Record review decision'}</button>
      <p className="text-xs text-slate-400">All three checks must be completed. This records a review decision only; release, if enabled, is separate.</p>
    </fieldset></>}
    {operation&&<p role="status" className="mt-3">{operation}</p>}
  </section>
}
