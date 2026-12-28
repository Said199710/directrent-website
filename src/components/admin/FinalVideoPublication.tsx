"use client";
import {useEffect,useRef,useState} from 'react';
import {startFinalVideoReview,publishFinalVideo,validateFinalVideoReview,getMediaReviewScope} from '@/lib/media-moderation-api';
import {ContinuousPlayback,canStartManualVideoDelivery,type VideoReview,type Segment} from '@/lib/video-review-policy';
import {parseRelease,type ReviewItem} from '@/lib/media-moderation-policy';

type Phase='idle'|'loaded'|'playing'|'complete'|'failed';
const btn='rounded-lg border border-white/20 px-4 py-2 text-sm font-medium disabled:opacity-50';
const errorMessage=(e:unknown)=>e instanceof Error?e.message:'Final video review unavailable. Video remains pending.';

/** Manual viewer for the exact proposed public H264/AAC MP4. The server
 * owns preview time, nonce, MFA session and immutable digest binding.
 * Browser continuity and explicit human statements are not cryptographic
 * proof of attention. Server-side authorization is always authoritative. */
export default function FinalVideoPublication({item,plan,disabled,onBusy,onPublished}:{item:ReviewItem;plan:VideoReview;disabled:boolean;onBusy:(v:boolean)=>void;onPublished:()=>void}){
  const [url,setUrl]=useState<string|null>(null),[phase,setPhase]=useState<Phase>('idle'),[busy,setBusy]=useState(false);
  const [confirm,setConfirm]=useState(false),[error,setError]=useState('');
  const [validated,setValidated]=useState(false),[publishConfirmed,setPublishConfirmed]=useState(false);
  const productionPilot=getMediaReviewScope()==='production-pilot';
  const media=useRef<HTMLVideoElement|null>(null),objectUrl=useRef<string|null>(null),nonce=useRef<string|null>(null),controller=useRef<AbortController|null>(null);
  const stop=useRef<(()=>void)|null>(null);const mounted=useRef(false);
  const delivery=plan.delivery;
  const reset=()=>{stop.current?.();stop.current=null;controller.current?.abort();controller.current=null;nonce.current=null;media.current?.pause();if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);objectUrl.current=null;setUrl(null);setConfirm(false);setValidated(false);setPublishConfirmed(false);setPhase('idle');setBusy(false);onBusy(false)};
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;stop.current?.();controller.current?.abort();if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);nonce.current=null;onBusy(false)}},[onBusy]);
  async function load(){
    if(disabled||busy||!delivery||!canStartManualVideoDelivery(plan))return;
    reset();setBusy(true);onBusy(true);setError('');
    const c=new AbortController();controller.current=c;
    try{const first=await startFinalVideoReview(item,plan,c.signal);if(c.signal.aborted||!mounted.current)return;const u=URL.createObjectURL(first.blob);objectUrl.current=u;nonce.current=first.nonce;setUrl(u);}
    catch(e){if(!c.signal.aborted&&mounted.current){setError(errorMessage(e));setPhase('failed')}}
    finally{if(!c.signal.aborted&&mounted.current){controller.current=null;setBusy(false);onBusy(false)}}
  }
  function metadata(){
    const el=media.current;if(!el||!delivery||el.src!==objectUrl.current)return;
    if(!Number.isFinite(el.duration)||Math.abs(el.duration*1000-delivery.duration_ms)>50||!el.videoWidth||!el.videoHeight){reset();setError('Browser could not decode the exact final MP4.');setPhase('failed');return}
    setPhase('loaded');
  }
  async function play(){
    const el=media.current;if(!el||!delivery||!nonce.current||phase!=='loaded'||busy||disabled||el.src!==objectUrl.current||document.visibilityState!=='visible')return;
    if(!el.getVideoPlaybackQuality||!el.requestVideoFrameCallback){setError('Browser cannot verify rendered video frames.');return}
    setError('');setConfirm(false);setValidated(false);setPublishConfirmed(false);setPhase('playing');onBusy(true);
    const seg:Segment={track_id:'0',kind:'video',start_ms:0,end_ms:delivery.duration_ms,dimensions:['safety','contact','property'],artifact_digest:delivery.digest};
    const tracker=new ContinuousPlayback(seg);let frame=0,callback=0,seenFrame=false,finished=false,started=false;
    const clear=()=>{cancelAnimationFrame(frame);el.cancelVideoFrameCallback?.(callback);document.removeEventListener('visibilitychange',visibility);el.removeEventListener('ended',end);for(const e of ['seeking','waiting','stalled','error','ratechange','volumechange','pause'])el.removeEventListener(e,interrupted);stop.current=null};
    const fail=()=>{if(finished)return;finished=true;tracker.cancel();clear();el.pause();nonce.current=null;if(mounted.current){setPhase('failed');setError('Playback interrupted or incomplete. Reload and re-review the exact video.');onBusy(false)}};
    const interrupted=(e:Event)=>{if(!started||finished)return;if(e.type==='pause'&&el.ended)return;if(e.type==='ratechange'&&el.playbackRate===1)return;if(e.type==='volumechange'&&!el.muted&&el.volume===1)return;fail()};
    const visibility=()=>{if(document.visibilityState!=='visible')fail()};
    const onFrame=()=>{if(!finished){seenFrame=true;callback=el.requestVideoFrameCallback(onFrame)}};callback=el.requestVideoFrameCallback(onFrame);
    const sample=(ended=false)=>{
      if(finished||!started)return;
      const q=el.getVideoPlaybackQuality();const played:[number,number][]=[];for(let i=0;i<el.played.length;i++)played.push([el.played.start(i)*1000,el.played.end(i)*1000]);
      if(!tracker.observe({mediaMs:el.currentTime*1000,wallMs:performance.now(),playing:(!el.paused||ended)&&!el.seeking,visible:document.visibilityState==='visible',rate:el.playbackRate,audible:!el.muted&&el.volume===1,ready:el.readyState>=2,videoFrames:q.totalVideoFrames,droppedFrames:q.droppedVideoFrames})){fail();return}
      if(ended){if(!tracker.complete(played,seenFrame)){fail();return}finished=true;clear();if(mounted.current){setPhase('complete');onBusy(false)}return}
      frame=requestAnimationFrame(()=>sample());
    };
    const end=()=>sample(true);
    for(const e of ['seeking','waiting','stalled','error','ratechange','volumechange','pause'])el.addEventListener(e,interrupted);
    el.addEventListener('ended',end);document.addEventListener('visibilitychange',visibility);stop.current=fail;
    try{if(Math.abs(el.currentTime)>0.02)throw new Error('Unexpected playback position');el.muted=false;el.volume=1;el.playbackRate=1;await el.play();if(finished)return;started=true;sample();}
    catch{fail()}
  }
  async function validatePrivate(){
    if(!productionPilot||!delivery||!nonce.current||!confirm||phase!=='complete'||busy||disabled||!canStartManualVideoDelivery(plan))return;
    const c=new AbortController();controller.current=c;setBusy(true);onBusy(true);setError('');setValidated(false);setPublishConfirmed(false);
    try{await validateFinalVideoReview(item,plan,nonce.current,true,c.signal);if(!c.signal.aborted&&mounted.current)setValidated(true);}
    catch(e){if(!c.signal.aborted&&mounted.current){setError(errorMessage(e));setValidated(false)}}
    finally{if(!c.signal.aborted&&mounted.current){controller.current=null;setBusy(false);onBusy(false)}}
  }
  async function publish(){
    if(!delivery||!nonce.current||!confirm||phase!=='complete'||busy||disabled||!canStartManualVideoDelivery(plan)||(productionPilot&&(!validated||!publishConfirmed)))return;
    const c=new AbortController();controller.current=c;setBusy(true);onBusy(true);setError('');
    try{parseRelease(await publishFinalVideo(item,plan,nonce.current,true,c.signal),item.id);if(c.signal.aborted||!mounted.current)return;reset();onPublished();}
    catch(e){if(!c.signal.aborted&&mounted.current){setError(errorMessage(e));setConfirm(false);nonce.current=null;setPhase('failed')}}
    finally{if(!c.signal.aborted&&mounted.current){controller.current=null;setBusy(false);onBusy(false)}}
  }
  if(!delivery)return null;
  return <section className="mt-4 rounded-lg border border-blue-500/30 bg-slate-950 p-4 space-y-3">
    <h3 className="font-semibold text-blue-200">Final video • synthetic pilot only</h3>
    <p className="text-sm text-slate-400">Every independent visual and audio segment must have passing human findings before the exact delivery can be reviewed. The final video remains private until explicit Super Admin publication.</p>
    {error&&<p role="alert" className="text-red-200">{error}</p>}
    <button className={btn} disabled={disabled||busy||phase==='playing'||!canStartManualVideoDelivery(plan)} onClick={()=>void load()}>Load exact final private video</button>
    {url&&<><video key={url} ref={media} src={url} preload="metadata" playsInline className="max-h-[440px] w-full object-contain" onLoadedMetadata={metadata} onError={()=>{reset();setPhase('failed');setError('Final video failed playback.')}} aria-label="Exact private final delivery"/>
      <p className="text-xs break-all">SHA-256: {delivery.digest}</p>
      <button className={btn} disabled={phase!=='loaded'||busy||disabled} onClick={()=>void play()}>Play final video with sound</button>
    </>}
    {phase==='complete'&&<p role="status" className="text-emerald-200">Local full playback verified. Confirm your own final human decision.</p>}
    <fieldset disabled={phase!=='complete'||busy||disabled} className="space-y-3">
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={confirm} onChange={e=>{setConfirm(e.target.checked);setValidated(false);setPublishConfirmed(false)}}/>I personally watched and listened to this entire exact final video, confirmed rental relevance, safe content and no external contact information{productionPilot?'.':', and explicitly authorize publication of these exact bytes.'}</label>
      {productionPilot&&<>
        <button className={btn} disabled={!confirm||phase!=='complete'||busy||disabled} onClick={()=>void validatePrivate()}>Validate private review only</button>
        {validated&&<><p role="status" className="text-blue-200">Private review evidence validated. Video is still pending; nothing was approved or published.</p>
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={publishConfirmed} onChange={e=>setPublishConfirmed(e.target.checked)}/>I separately authorize publication of these exact bytes in the controlled production pilot, only if the server release and delivery gates are enabled.</label></>}
      </>}
      <button className={btn+' bg-emerald-600'} disabled={!confirm||phase!=='complete'||busy||disabled||(productionPilot&&(!validated||!publishConfirmed))} onClick={()=>void publish()}>Approve and publish this exact video</button>
    </fieldset>
  </section>
}
