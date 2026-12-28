import { API_URL, getAdminToken } from './admin-api';
import { MEDIA_STAGING_API, MEDIA_PRODUCTION_API, mediaModerationAllowed, mediaReviewScope, mediaQueueEndpoint, mediaReviewEndpoint, parsePrivateReviewEvidence, type ReviewItem } from './media-moderation-policy';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export function isStagingMediaEnabled(): boolean {
  return mediaModerationAllowed(API_URL, typeof window==='undefined' ? undefined : window.location.origin);
}
export function getMediaReviewScope(){
  return mediaReviewScope(API_URL,typeof window==='undefined'?undefined:window.location.origin,process.env.NEXT_PUBLIC_DIRECTRENT_MEDIA_PRODUCTION_PILOT);
}
export function isMediaReviewEnabled(){return getMediaReviewScope()!==null}
export function mediaReviewLabel(){return getMediaReviewScope()==='production-pilot'?'Production pilot • synthetic only':'Staging • synthetic only'}

function reviewPath(id:number, action:'preview'|'classify'|'decision'|'release'|'video-review'){
  return mediaReviewEndpoint(getMediaReviewScope(),id,action);
}
async function secureFetch(path:string,init:RequestInit={}):Promise<Response>{
  const scope=getMediaReviewScope();
  if(!scope)throw new Error('Media moderation is not enabled for this workspace.');
  const token=getAdminToken();
  if(!token)throw new Error('Sign in with Super Admin and MFA to review media.');
  const response=await fetch((scope==='production-pilot'?MEDIA_PRODUCTION_API:MEDIA_STAGING_API)+path,{
    ...init,
    headers:{...(init.body&&typeof init.body==='string'?{'Content-Type':'application/json'}:{}),Authorization:'Bearer '+token,Accept:'application/json, image/jpeg, image/png, image/webp, video/mp4, audio/wav, audio/mp4'},
    credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'
  });
  if(!response.ok){
    if(response.status===401||response.status===403)throw new Error('Super Admin or MFA access is missing. Sign in again.');
    if(response.status===404||response.status===409)throw new Error('Media is unavailable or has changed. Refresh the queue.');
    if(response.status===429)throw new Error('Review limit reached. Try later; media remains pending.');
    throw new Error('Media review request failed. Media remains unverified.');
  }
  return response;
}
export async function getMediaQueue(signal:AbortSignal):Promise<unknown>{
  return (await secureFetch(mediaQueueEndpoint(getMediaReviewScope()),{signal})).json();
}
export async function classifyImage(item:ReviewItem,signal:AbortSignal):Promise<unknown>{
  if(item.media_type!=='image'||item.status!=='pending')throw new Error('Only pending images may be classified.');
  return (await secureFetch(reviewPath(item.id,'classify'),{method:'POST',signal})).json();
}
export async function submitMediaDecision(item:ReviewItem,body:FormData,signal:AbortSignal):Promise<unknown>{
  if(item.media_type!=='image'||item.status!=='pending')throw new Error('Only pending images may receive a review decision.');
  return (await secureFetch(reviewPath(item.id,'decision'),{method:'POST',body,signal})).json();
}
/** Verify private bytes against the server's SHA-256 before a reviewer may decide. */
export async function loadVerifiedImage(item:ReviewItem,signal:AbortSignal):Promise<{blob:Blob;digest:string}>{
  if(item.media_type!=='image')throw new Error('Video preview is pending full review support.');
  const response=await secureFetch(reviewPath(item.id,'preview'),{signal});
  const mime=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()||'';
  const digest=response.headers.get('X-Media-Digest')?.trim().toLowerCase()||'';
  if(!ALLOWED_IMAGE_TYPES.has(mime)||!/^[a-f0-9]{64}$/.test(digest)||!response.body||!globalThis.crypto?.subtle)
    {await response.body?.cancel().catch(()=>{});throw new Error('Private image type or integrity evidence could not be verified.');}
  const sizeHeader=response.headers.get('content-length');
  if(sizeHeader!==null&&(!/^\d+$/.test(sizeHeader)||Number(sizeHeader)>MAX_IMAGE_BYTES)){await response.body.cancel().catch(()=>{});throw new Error('Image exceeds the review size limit.');}
  const reader=response.body.getReader();
  const chunks:Uint8Array<ArrayBuffer>[]=[];
  let size=0;
  try {
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      if(signal.aborted)throw new DOMException('Aborted','AbortError');
      size+=value.byteLength;
      if(size>MAX_IMAGE_BYTES)throw new Error('Image exceeds the review size limit.');
      chunks.push(new Uint8Array(value));
    }
  }catch(error){await reader.cancel().catch(()=>{});throw error}
  finally{reader.releaseLock()}
  if(size===0)throw new Error('The private image is empty.');
  const blob=new Blob(chunks,{type:mime});
  const bytes=await blob.arrayBuffer();
  const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
  if(actual!==digest||signal.aborted)throw new Error('Image integrity check failed. Keep media pending.');
  return {blob,digest};
}

export async function releaseMedia(item:ReviewItem,publicationEnabled:boolean,body:FormData,signal:AbortSignal):Promise<unknown>{
  if(publicationEnabled!==true||item.media_type!=='image'||item.status!=='approved'||item.published!==false)
    throw new Error('Release is unavailable.');
  return (await secureFetch(reviewPath(item.id,'release'),{method:'POST',body,signal})).json();
}

import {MAX_ARTIFACT_BYTES, canStartManualVideoDelivery, type Artifact, type VideoReview, type Segment, type Dimension, type Verdict} from './video-review-policy';
function videoPath(item:ReviewItem){
  if(item.media_type!=='video'||item.status!=='pending'||item.published!==false)throw new Error('Only private pending videos may be reviewed.');
  return reviewPath(item.id,'video-review');
}
export async function getVideoReview(item:ReviewItem,signal:AbortSignal):Promise<unknown>{return (await secureFetch(videoPath(item),{signal})).json()}
export async function requestVideoReview(item:ReviewItem,expectedDigest:string,signal:AbortSignal):Promise<unknown>{
  if(!/^[a-f0-9]{64}$/.test(expectedDigest))throw new Error('The original digest is invalid.');
  const body=new FormData();body.set('expected_digest',expectedDigest);body.set('synthetic_confirmed','true');
  return (await secureFetch(videoPath(item)+'/request',{method:'POST',body,signal})).json();
}
export async function loadVerifiedTrack(item:ReviewItem,artifact:Artifact,signal:AbortSignal):Promise<Blob>{
  if(!/^\d{1,6}$/.test(artifact.track_id)||artifact.size_bytes>MAX_ARTIFACT_BYTES)throw new Error('Unsupported private track.');
  const response=await secureFetch(videoPath(item)+'/artifacts/'+encodeURIComponent(artifact.track_id),{signal});
  const mime=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  const digest=response.headers.get('X-Media-Digest')?.trim().toLowerCase();
  const sizeHeader=response.headers.get('content-length');
  if(mime!==artifact.content_type||digest!==artifact.digest||!response.headers.get('cache-control')?.toLowerCase().split(',').some(v=>v.trim()==='no-store')||!response.body||!globalThis.crypto?.subtle||(sizeHeader!==null&&(!/^\d+$/.test(sizeHeader)||Number(sizeHeader)!==artifact.size_bytes))){await response.body?.cancel().catch(()=>{});throw new Error('Private track metadata or integrity could not be verified.');}
  const reader=response.body.getReader();let size=0;const chunks:Uint8Array<ArrayBuffer>[]=[];
  try{while(true){const {done,value}=await reader.read();if(done)break;if(signal.aborted)throw new DOMException('Aborted','AbortError');size+=value.byteLength;if(size>artifact.size_bytes)throw new Error('Track exceeds its verified size.');chunks.push(new Uint8Array(value))}}
  catch(error){await reader.cancel().catch(()=>{});throw error}finally{reader.releaseLock()}
  const blob=new Blob(chunks,{type:mime});if(size!==artifact.size_bytes)throw new Error('Private track is incomplete.');
  const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join('');
  if(actual!==digest||signal.aborted)throw new Error('Track integrity check failed. Video remains pending.');
  return blob;
}
export async function recordVideoReview(item:ReviewItem,plan:VideoReview,segment:Segment,verdicts:Partial<Record<Dimension,Verdict>>,signal:AbortSignal):Promise<unknown>{
  if(!plan.plan_digest||!plan.segments.includes(segment)||!segment.dimensions.every(d=>['pass','fail','unknown'].includes(verdicts[d]||'')))throw new Error('Review evidence is invalid.');
  const body=JSON.stringify({plan_digest:plan.plan_digest,track_id:segment.track_id,start_ms:segment.start_ms,end_ms:segment.end_ms,artifact_digest:segment.artifact_digest,verdicts,complete_human_review:true});
  return (await secureFetch(videoPath(item)+'/attest',{method:'POST',body,signal})).json();
}


/** Exact, private, server-timed final MP4 preview. Staging only by secureFetch. */
export async function startFinalVideoReview(item:ReviewItem,plan:VideoReview,signal:AbortSignal):Promise<{blob:Blob;nonce:string}>{
  if(!canStartManualVideoDelivery(plan)||!plan.delivery)throw new Error('Complete every advisory segment before opening final video.');
  const d=plan.delivery;const body=new FormData();body.set('expected_delivery_digest',d.digest);
  const response=await secureFetch(videoPath(item)+'/manual-start',{method:'POST',body,signal});
  const mime=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  const actualHeader=response.headers.get('X-Media-Digest')?.trim().toLowerCase();
  const nonce=response.headers.get('X-Video-Review-Nonce')||'';
  const duration=response.headers.get('X-Video-Duration-Ms');
  const sizeHeader=response.headers.get('content-length');
  if(mime!=='video/mp4'||actualHeader!==d.digest||! /^[A-Za-z0-9_-]{43}$/.test(nonce)||
      duration!==String(d.duration_ms)||!response.headers.get('cache-control')?.toLowerCase().split(',').some(v=>v.trim()==='no-store')||
      !response.body||!globalThis.crypto?.subtle||(sizeHeader!==null&&(!/^\d+$/.test(sizeHeader)||Number(sizeHeader)!==d.size_bytes))){
    await response.body?.cancel().catch(()=>{});throw new Error('Final private video integrity could not be verified.');
  }
  const reader=response.body.getReader();let size=0;const chunks:Uint8Array<ArrayBuffer>[]=[];
  try{while(true){const {done,value}=await reader.read();if(done)break;if(signal.aborted)throw new DOMException('Aborted','AbortError');size+=value.byteLength;if(size>d.size_bytes)throw new Error('Final video exceeds verified size.');chunks.push(new Uint8Array(value))}}
  catch(e){await reader.cancel().catch(()=>{});throw e}finally{reader.releaseLock()}
  const blob=new Blob(chunks,{type:'video/mp4'});if(size!==d.size_bytes)throw new Error('Final video incomplete.');
  const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join('');
  if(actual!==d.digest||signal.aborted)throw new Error('Final video digest mismatch.');
  return {blob,nonce};
}
export async function publishFinalVideo(item:ReviewItem,plan:VideoReview,nonce:string,confirmed:boolean,signal:AbortSignal):Promise<unknown>{
  if(!confirmed||!canStartManualVideoDelivery(plan)||!plan.delivery||!/^[A-Za-z0-9_-]{43}$/.test(nonce))throw new Error('Explicit completed review is required.');
  const body=new FormData();body.set('expected_delivery_digest',plan.delivery.digest);body.set('nonce',nonce);
  for(const k of ['safe_content','property_related','no_external_contact','complete_review','explicit_publish'])body.set(k,'true');
  return (await secureFetch(videoPath(item)+'/manual-publish',{method:'POST',body,signal})).json();
}

/** Validate review evidence without approval or publication, while the
 * production pilot is in its explicitly closed private review phase. */
export async function validateFinalVideoReview(item:ReviewItem,plan:VideoReview,nonce:string,confirmed:boolean,signal:AbortSignal):Promise<'validated-private'>{
  if(getMediaReviewScope()!=='production-pilot'||!confirmed||!canStartManualVideoDelivery(plan)||!plan.delivery||!/^[A-Za-z0-9_-]{43}$/.test(nonce))
    throw new Error('Explicit completed private review is required.');
  const body=new FormData();body.set('expected_delivery_digest',plan.delivery.digest);body.set('nonce',nonce);
  for(const k of ['safe_content','property_related','no_external_contact','complete_review','explicit_review'])body.set(k,'true');
  return parsePrivateReviewEvidence(await (await secureFetch(videoPath(item)+'/validate-release',{method:'POST',body,signal})).json());
}
