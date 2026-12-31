"use client";
import {useCallback,useEffect,useId,useRef,useState} from 'react';
import FinalVideoPublication from './FinalVideoPublication';
import {getVideoReview,requestVideoReview,loadVerifiedTrack,recordVideoReview,isGeneralVideoReview,startFinalVideoReview} from '@/lib/media-moderation-api';
import {ContinuousPlayback,parseVideoReview,segmentKey,type VideoReview,type Segment,type Artifact,type Dimension,type Verdict} from '@/lib/video-review-policy';
import type {ReviewItem} from '@/lib/media-moderation-policy';
const panel='rounded-xl border border-white/10 bg-slate-900 text-slate-100 p-5';
const button='rounded-lg px-4 py-2 text-sm font-medium border border-white/20 disabled:opacity-50 disabled:cursor-not-allowed';
const dimensionLabels:Record<Dimension,string>={property:'Rental property relevance',safety:'Safe and appropriate content',contact:'No off-platform contact details'};
const errorText=(e:unknown)=>e instanceof Error?e.message:'Video review unavailable. Keep pending.';
const sec=(ms:number)=>(ms/1000).toFixed(ms%1000?2:0)+'s';

type PlaybackSession={element:HTMLMediaElement;phase:'preparing'|'playing'|'done';tracker:ContinuousPlayback;frame:number;callback:number|null;observedFrame:boolean;context:AudioContext|null;source:MediaElementAudioSourceNode|null;cleanup:()=>void};
export default function PrivateVideoReview({item,setParentBusy,publicationEnabled=false}:{item:ReviewItem;setParentBusy:(value:boolean)=>void;publicationEnabled?:boolean}){
  const controlId=useId();
  const general=isGeneralVideoReview();
  const [sessionReview,setSessionReview]=useState<{blob:Blob;nonce:string}|null>(null);
  const [plan,setPlan]=useState<VideoReview|null>(null);
  const [synthetic,setSynthetic]=useState(false);
  const [selectedKey,setSelectedKey]=useState<string|null>(null);
  const [preview,setPreview]=useState<{url:string;artifact:Artifact}|null>(null);
  const [ready,setReady]=useState(false);
  const [phase,setPhase]=useState<'idle'|'playing'|'complete'>('idle');
  const [progress,setProgress]=useState(0);
  const [verdicts,setVerdicts]=useState<Partial<Record<Dimension,Verdict>>>({});
  const [confirm,setConfirm]=useState(false);
  const [busy,setBusy]=useState('');
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [finalBusy,setFinalBusy]=useState(false);
  const [published,setPublished]=useState(false);
  const finalOnBusy=useCallback((value:boolean)=>{setFinalBusy(value);setParentBusy(value)},[setParentBusy]);
  const controller=useRef<AbortController|null>(null);
  const objectUrl=useRef<string|null>(null);
  const media=useRef<HTMLMediaElement|null>(null);
  const active=useRef<PlaybackSession|null>(null);
  const mounted=useRef(false);
  const selected=plan?.segments.find(s=>segmentKey(s)===selectedKey);
  const artifact=selected&&plan?.artifacts.find(a=>a.track_id===selected.track_id);
  const recordedClaim=selected&&plan?.attestations.find(a=>segmentKey(a)===segmentKey(selected));
  const recorded=!!recordedClaim;
  const claimCounts=plan?.attestations.reduce((tot,a)=>{for(const result of Object.values(a.verdicts)){if(result==='unknown')tot.unknown++;if(result==='fail')tot.fail++}return tot;},{unknown:0,fail:0});
  const canRecord=!!plan&&!!selected&&!recorded&&phase==='complete'&&confirm&&selected.dimensions.every(d=>['pass','fail','unknown'].includes(verdicts[d]||''))&&!busy&&(!general||!!sessionReview);
  const clearPlayback=()=>{
    const s=active.current;active.current=null;
    if(s){s.phase='done';s.tracker.cancel();s.cleanup();s.element.pause();}
    setPhase('idle');setProgress(0);setVerdicts({});setConfirm(false);
  };
  const clearPreview=()=>{clearPlayback();setReady(false);if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);objectUrl.current=null;setPreview(null)};
  useEffect(()=>{mounted.current=true;return()=>{
    mounted.current=false;controller.current?.abort();controller.current=null;
    const s=active.current;active.current=null;if(s){s.phase='done';s.tracker.cancel();s.cleanup();s.element.pause()}
    if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);objectUrl.current=null;setParentBusy(false);
  }},[setParentBusy]);
  async function run(label:string,work:(signal:AbortSignal)=>Promise<void>,onFailure?:()=>void){
    if(controller.current||active.current||finalBusy||published||!mounted.current)return;
    const c=new AbortController();controller.current=c;setBusy(label);setParentBusy(true);setError('');setNotice('');
    try{await work(c.signal)}catch(e){if(!c.signal.aborted&&mounted.current){onFailure?.();setError(errorText(e))}}
    finally{if(!c.signal.aborted&&mounted.current){controller.current=null;setBusy('');setParentBusy(false)}}
  }
  function refresh(){void run('Loading private video review…',async signal=>{
    clearPreview();setSelectedKey(null);setPlan(null);setSessionReview(null);
    const result=parseVideoReview(await getVideoReview(item,signal));if(!signal.aborted)setPlan(result);
  },()=>setPlan(null))}
  function startSession(){if(!general||!plan||plan.state!=='ready'||!plan.delivery)return;void run('Opening exact private review session…',async signal=>{
    clearPreview();setSelectedKey(null);setSessionReview(null);const first=await startFinalVideoReview(item,plan,signal);
    const next=parseVideoReview(await getVideoReview(item,signal));
    if(next.original_digest!==plan.original_digest||next.plan_digest!==plan.plan_digest||next.delivery?.digest!==plan.delivery?.digest||next.attestations.length!==0)throw new Error('Exact review session changed. Start again.');
    if(!signal.aborted){setSessionReview(first);setPlan(next);setNotice('Review session started. Review every track and the exact final video before deciding.');}
  },()=>{setSessionReview(null);setPlan(null)})}
  function request(){if(!synthetic||!plan||plan.state!=='not_requested')return;void run('Requesting synthetic-only video analysis…',async signal=>{
    clearPreview();setSelectedKey(null);const before=plan.original_digest;
    await requestVideoReview(item,before,signal);
    const result=parseVideoReview(await getVideoReview(item,signal));
    if(result.original_digest!==before)throw new Error('The video changed. Refresh before review.');if(!signal.aborted){setPlan(result);setSynthetic(false)}
  },()=>setPlan(null))}
  function load(){if(!artifact||!selected||(general&&!sessionReview))return;void run('Verifying private track bytes…',async signal=>{
    clearPreview();const blob=await loadVerifiedTrack(item,artifact,signal);
    if(signal.aborted)return;const url=URL.createObjectURL(blob);objectUrl.current=url;setPreview({artifact,url});
  },clearPreview)}
  function metadata(e:React.SyntheticEvent<HTMLMediaElement>){
    const el=e.currentTarget;if(!preview||el.src!==objectUrl.current)return;
    const ms=el.duration*1000;
    if(!Number.isFinite(ms)||Math.abs(ms-preview.artifact.duration_ms)>50||(preview.artifact.kind==='video'&&(!(el instanceof HTMLVideoElement)||!el.videoWidth||!el.videoHeight))){clearPreview();setError('Browser cannot verify the complete track duration or decode its video. Keep pending.');return}
    setReady(true);
  }
  async function play(){
    if(finalBusy||!selected||!artifact||!preview||!ready||busy||active.current||recorded||phase==='complete'||(general&&!sessionReview))return;
    const el=media.current;if(!el||el.src!==objectUrl.current||document.visibilityState!=='visible')return;
    setError('');setNotice('');setVerdicts({});setConfirm(false);setProgress(0);setPhase('playing');setParentBusy(true);
    let seekTimer=0;let preparationTimer=0;let rejectSeek:(reason:Error)=>void=()=>{};
    const tracker=new ContinuousPlayback(selected);
    const s:PlaybackSession={element:el,phase:'preparing',tracker,frame:0,callback:null,observedFrame:false,context:null,source:null,cleanup:()=>{}};
    active.current=s;
    const cancel=(reason:string)=>{
      if(active.current!==s)return;s.phase='done';active.current=null;s.tracker.cancel();s.cleanup();el.pause();
      if(mounted.current){clearPreview();setParentBusy(false);setError(reason+' Load the verified track and replay the entire segment. Video remains pending.')}
    };
    const unexpected=()=>{if(s.phase==='playing')cancel('Playback was interrupted.')};
    const volume=()=>{if(el.muted||el.volume!==1)cancel('Playback audio was muted or changed.')};
    const rate=()=>{if(el.playbackRate!==1)cancel('Playback speed changed.')};
    const visibility=()=>{if(document.visibilityState!=='visible')cancel('Review tab became hidden.')};
    const contextChange=()=>{if(s.phase==='playing'&&s.context?.state!=='running')cancel('Audio output became unavailable.')};
    const decoderError=()=>cancel('The browser could not decode the entire track.');
    const paused=()=>{if(el.ended)return;unexpected()};
    const events:[string,EventListener][]=[['seeking',unexpected],['pause',paused],['waiting',unexpected],['stalled',unexpected],['volumechange',volume],['ratechange',rate],['error',decoderError]];
    for(const [event,handler] of events)el.addEventListener(event,handler);
    document.addEventListener('visibilitychange',visibility);
    s.cleanup=()=>{
      cancelAnimationFrame(s.frame);clearTimeout(seekTimer);clearTimeout(preparationTimer);rejectSeek(new Error('Playback cancelled.'));
      if(s.callback!==null&&el instanceof HTMLVideoElement)el.cancelVideoFrameCallback?.(s.callback);
      for(const [event,handler] of events)el.removeEventListener(event,handler);
      document.removeEventListener('visibilitychange',visibility);s.context?.removeEventListener('statechange',contextChange);
      // AudioContext and media element cannot be safely reconnected after close. A failed audio playback requires reloading its verified track.
      if(s.source){try{s.source.disconnect()}catch{}}
      if(s.context&&s.context.state!=='closed')void s.context.close().catch(()=>{});
    };
    const evaluate=(ended=false)=>{
      if(active.current!==s||s.phase!=='playing')return;
      const quality=el instanceof HTMLVideoElement?el.getVideoPlaybackQuality():null;
      const now=performance.now();const played: [number,number][]=[];for(let i=0;i<el.played.length;i++)played.push([el.played.start(i)*1000,el.played.end(i)*1000]);
      const valid=tracker.observe({mediaMs:el.currentTime*1000,wallMs:now,playing:(!el.paused||ended)&&!el.seeking,visible:document.visibilityState==='visible',rate:el.playbackRate,audible:!el.muted&&el.volume===1&&(selected.kind==='video'||s.context?.state==='running'),ready:el.readyState>=2,videoFrames:quality?.totalVideoFrames??0,droppedFrames:quality?.droppedVideoFrames??0});
      if(!valid){cancel('Continuous playback could not be verified locally.');return}
      setProgress(Math.min(100,Math.max(0,(el.currentTime*1000-selected.start_ms)/(selected.end_ms-selected.start_ms)*100)));
      if(el.currentTime*1000+1>=selected.end_ms||ended){
        if(!tracker.complete(played,s.observedFrame)){cancel('Full segment playback could not be demonstrated locally.');return}
        active.current=null;s.phase='done';s.cleanup();el.pause();setPhase('complete');setProgress(100);setParentBusy(false);return;
      }
      s.frame=requestAnimationFrame(()=>evaluate());
    };
    const ended=()=>evaluate(true);events.push(['ended',ended]);el.addEventListener('ended',ended);
    preparationTimer=window.setTimeout(()=>cancel('Playback preparation timed out.'),8000);
    try{
      el.pause();el.playbackRate=1;el.volume=1;el.muted=false;
      if(selected.kind==='audio'){
        const context=new AudioContext();s.context=context;s.source=context.createMediaElementSource(el);s.source.connect(context.destination);context.addEventListener('statechange',contextChange);await context.resume();if(context.state!=='running')throw new Error('Audio output is unavailable.');
      }else{
        if(!(el instanceof HTMLVideoElement)||!el.requestVideoFrameCallback||!el.getVideoPlaybackQuality)throw new Error('This browser cannot verify rendered video frames.');
        const onFrame=()=>{if(active.current!==s)return;s.observedFrame=true;s.callback=el.requestVideoFrameCallback(onFrame)};s.callback=el.requestVideoFrameCallback(onFrame);
      }
      if(active.current!==s)return;
      if(Math.abs(el.currentTime*1000-selected.start_ms)>1){
        await new Promise<void>((resolve,reject)=>{const finish=()=>{el.removeEventListener('seeked',finish);clearTimeout(seekTimer);resolve()};rejectSeek=(error)=>{el.removeEventListener('seeked',finish);reject(error)};el.addEventListener('seeked',finish,{once:true});seekTimer=window.setTimeout(()=>rejectSeek(new Error('Segment seek timed out.')),3000);el.currentTime=selected.start_ms/1000;});
      }
      if(active.current!==s)return;
      if(el.seeking||Math.abs(el.currentTime*1000-selected.start_ms)>20)throw new Error('Exact segment start is unavailable.');
      await el.play();if(active.current!==s)return;clearTimeout(preparationTimer);s.phase='playing';evaluate();
    }catch(e){cancel(errorText(e))}
  }
  function save(){
    if(!canRecord||!plan||!selected)return;
    void run('Recording advisory human findings…',async signal=>{
      const before=plan.plan_digest;const response=await recordVideoReview(item,plan,selected,verdicts,signal,sessionReview?.nonce);
      if(!response||typeof response!=='object'||(response as Record<string,unknown>).client_claim_only!==true||(response as Record<string,unknown>).may_publish!==false)throw new Error('Could not confirm the advisory-only record. Refresh before retrying.');
      const next=parseVideoReview(await getVideoReview(item,signal));
      if(next.plan_digest!==before||next.original_digest!==plan.original_digest||!next.attestations.some(a=>segmentKey(a)===segmentKey(selected)&&a.artifact_digest===selected.artifact_digest&&selected.dimensions.every(d=>a.verdicts[d]===verdicts[d])))throw new Error('Could not confirm persisted segment findings. Refresh before retrying.');
      if(!signal.aborted){clearPreview();setPlan(next);setNotice('Advisory findings recorded. Video remains pending and private.');}
    },()=>{clearPreview();setPlan(null);setSelectedKey(null)});
  }
  if(published)return <section className={panel}><p role="status" className="text-emerald-200 font-semibold">Exact video approved. Property verification must remain current before public playback. Refresh the media queue.</p></section>;
  return <section className={panel}>
    <h2 className="font-semibold">Video #{item.id} • Listing #{item.listing_id}</h2>
    <p role="status" className="mt-3 rounded-lg bg-amber-500/10 p-4 text-amber-200">Video remains pending. {general?"Private intake queues video automatically. A new review session binds findings and exact playback to your current MFA session.":"This isolated synthetic pilot records advisory findings."} A separate explicit publication decision is required.</p>
    <p className="text-sm text-slate-400 mt-3">The server validates private track identity. This browser checks local playback continuity, not cryptographic proof of human attention. Every video and audio track must be reviewed independently; segment findings never publish media by themselves.</p>
    {error&&<p role="alert" className="my-3 rounded-lg bg-red-500/10 p-3 text-red-200">{error}</p>}
    {notice&&<p role="status" className="my-3 text-emerald-200">{notice}</p>}
    {general&&item.reason!=='awaiting_admin_review'&&<p className="mt-2 text-sm">Queue: {item.reason.replaceAll('_',' ')}. Refresh the queue when processing finishes.</p>}<button className={button+' mt-3'} disabled={!!busy||finalBusy||phase==='playing'||(general&&item.reason!=='awaiting_admin_review')} onClick={refresh}>{plan?'Refresh video review':'Load video review status'}</button>
    {plan&&<div className="mt-4 space-y-3">
      <p className="text-sm">Review state: <strong>{plan.state}</strong> · Original SHA-256: <span className="font-mono break-all">{plan.original_digest.slice(0,12)}…</span></p>
      {plan.state==='queued'&&<p role="status" className="rounded-lg bg-slate-800 p-3 text-sm">Waiting for an isolated video worker. Refresh status to check whether the tracks are ready.</p>}
      {plan.state==='leased'&&<p role="status" className="rounded-lg bg-slate-800 p-3 text-sm">The isolated worker is processing this video. Keep the media pending; refresh status after processing.</p>}
      {plan.state==='failed'&&<p role="alert" className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-100">The worker could not prepare a complete verified track plan. Keep this video private; an authorized operator must investigate before any retry.</p>}
      {plan.state==='not_requested'&&<><label className="flex gap-2 text-sm"><input type="checkbox" checked={synthetic} disabled={!!busy} onChange={e=>setSynthetic(e.target.checked)}/>I confirm this is synthetic test media, not customer footage.</label><button className={button} disabled={!synthetic||!!busy} onClick={request}>Request synthetic review</button></>}
      {plan.state==='ready'&&<>
        {general&&<button className={button} disabled={!!busy||finalBusy||phase==='playing'} onClick={startSession}>{sessionReview?'Restart review session (clears previous findings)':'Start exact private review session'}</button>}
        <div className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-100"><strong>Automated advice only — not clearance</strong><ul className="mt-2 space-y-1">{([
          ['contact_flag','Possible external contact'],['safety_flag','Possible unsafe content'],['relevance_flag','Possible unrelated property content']
        ] as const).map(([key,label])=><li key={key}>{label}: {plan.advisory?.[key]===true?'flagged for attention':'no flag reported / unknown'}</li>)}</ul><p className="mt-2">No flag does not mean the content passed. Providers may be unavailable or uncertain. Review all visual and audio intervals.</p></div>
        <h3 className="font-semibold">Independent track segments</h3><p className="text-sm text-slate-400">{plan.attestations.length} / {plan.segments.length} segments have advisory findings. {claimCounts?.unknown||0} uncertain and {claimCounts?.fail||0} failed checks recorded. Each segment includes its full interval. All findings remain pending.</p>
        <ul className="space-y-2">{plan.segments.map(s=><li key={segmentKey(s)}><button className={button+' w-full text-left '+(selectedKey===segmentKey(s)?'bg-blue-500/20':'')} aria-pressed={selectedKey===segmentKey(s)} disabled={!!busy||finalBusy||phase==='playing'||(general&&!sessionReview)} onClick={()=>{clearPreview();setError('');setNotice('');setSelectedKey(segmentKey(s))}}>{s.kind==='video'?'Visual':'Audio'} track {s.track_id} • {sec(s.start_ms)}–{sec(s.end_ms)} {plan.attestations.some(a=>segmentKey(a)===segmentKey(s))?' • Findings recorded':''}</button></li>)}</ul>
        {plan.delivery&&(!general||sessionReview)&&<FinalVideoPublication key={plan.delivery.digest+(sessionReview?.nonce||'')} item={item} plan={plan} initialReview={sessionReview||undefined} publicationEnabled={!general||publicationEnabled} disabled={!!busy||phase==='playing'} onBusy={finalOnBusy} onPublished={()=>{clearPreview();setPublished(true);setSessionReview(null)}}/>}
      </>}
    </div>}
    {selected&&artifact&&<div className="mt-5 border-t border-white/10 pt-4 space-y-3">
      <h3 className="font-semibold">Review {selected.kind} track {selected.track_id}: {sec(selected.start_ms)}–{sec(selected.end_ms)}</h3>
      {recorded?<div className="space-y-2"><p role="status">Advisory findings already recorded for this exact segment. Video remains pending.</p><ul className="space-y-1 text-sm">{selected.dimensions.map(d=><li key={d}>{dimensionLabels[d]}: <strong>{recordedClaim?.verdicts[d]==='unknown'?'Uncertain / needs further review':recordedClaim?.verdicts[d]==='fail'?'Fail reported':'Pass reported (advisory)'}</strong></li>)}</ul><p className="text-xs text-slate-400">No claim indicates approval or authorizes publication.</p></div>:<>
        <button className={button} disabled={!!busy||finalBusy||phase==='playing'} onClick={load}>Load verified private track</button>
        {preview&&<div className="rounded-lg bg-slate-950 p-3 space-y-3">
          {artifact.kind==='video'?<video key={preview.url} ref={e=>{media.current=e}} src={preview.url} onLoadedMetadata={metadata} onError={()=>{if(active.current)return;clearPreview();setError('Browser could not display verified track.')}} preload="metadata" playsInline className="max-h-[460px] w-full object-contain" aria-label="Private visual review track"/>:<audio key={preview.url} ref={e=>{media.current=e}} src={preview.url} onLoadedMetadata={metadata} onError={()=>{if(active.current)return;clearPreview();setError('Browser could not decode verified audio.')}} preload="metadata" aria-label="Private audio review track"/>}
          <p className="text-sm">Exact artifact SHA-256 verified: {artifact.digest.slice(0,12)}…</p>
          <p className="text-xs text-slate-400">{artifact.kind==='audio'?'Keep both audio channels and your device sound audible. ':'Watch the complete visual segment. '}Stay on this tab; seeking, dropped frames, muted or interrupted playback invalidates local progress.</p>
          <progress value={progress} max={100} className="w-full" aria-label="Local playback progress"/><p className="text-xs text-slate-400">Played {sec(Math.round((selected.end_ms-selected.start_ms)*progress/100))} of {sec(selected.end_ms-selected.start_ms)} in this interval.</p>
          <div className="flex gap-2 flex-wrap"><button className={button} disabled={!ready||!!busy||finalBusy||phase!=='idle'} onClick={()=>void play()}>Play full segment</button><button className={button} disabled={phase!=='playing'} onClick={()=>{clearPreview();setParentBusy(false);setError('Playback cancelled. Load the verified track and replay the entire segment.')}}>Cancel playback</button></div>
          {phase==='complete'&&<p role="status" className="text-emerald-200">Local continuous playback completed. Record your independent human findings.</p>}
        </div>}
        <fieldset disabled={phase!=='complete'||!!busy} className="space-y-3">
          <legend className="font-semibold">Human advisory findings</legend>
          {selected.dimensions.map(d=><div key={d} className="flex flex-wrap items-center justify-between gap-2 text-sm"><label htmlFor={`${controlId}-${d}`}>{dimensionLabels[d]}</label><select id={`${controlId}-${d}`} aria-label={dimensionLabels[d]} className="rounded-lg bg-slate-950 border border-white/20 p-2" value={verdicts[d]||''} onChange={e=>{setVerdicts(v=>({...v,[d]:e.target.value as Verdict}));setConfirm(false)}}><option value="">Not reviewed</option><option value="pass">Pass</option><option value="fail">Fail</option><option value="unknown">Uncertain / needs further review</option></select></div>)}
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/>I personally {artifact.kind==='audio'?'listened to every part of this audio track, including both channels if present':'watched the entire visual interval'}, and independently assessed the selected checks.</label>
          <button className={button} disabled={!canRecord} onClick={save}>Record advisory findings</button>
          <p className="text-xs text-slate-400">This creates a client claim only. It is not a trusted receipt, does not make approval eligible, and cannot publish video.</p>
        </fieldset>
      </>}
    </div>}
    {busy&&<p role="status" className="mt-3">{busy}</p>}
  </section>
}

