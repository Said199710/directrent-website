import { API_URL, getAdminToken } from './admin-api';
import { MEDIA_STAGING_API, mediaModerationAllowed, type ReviewItem } from './media-moderation-policy';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export function isStagingMediaEnabled(): boolean {
  return mediaModerationAllowed(API_URL, typeof window==='undefined' ? undefined : window.location.origin);
}
export function assertStagingMediaEnabled(){
  if(!isStagingMediaEnabled())throw new Error('Media moderation is available only in the isolated staging workspace.');
}
function reviewPath(id:number, action:'preview'|'classify'|'decision'|'release'){
  if(!Number.isSafeInteger(id)||id<=0)throw new Error('Invalid media review ID.');
  return '/listings/moderation/queue/'+id+'/'+action;
}
async function secureFetch(path:string,init:RequestInit={}):Promise<Response>{
  assertStagingMediaEnabled();
  const token=getAdminToken();
  if(!token)throw new Error('Sign in with Super Admin and MFA to review media.');
  const response=await fetch(MEDIA_STAGING_API+path,{
    ...init,
    headers:{Authorization:'Bearer '+token,Accept:'application/json, image/jpeg, image/png, image/webp'},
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
  return (await secureFetch('/listings/moderation/queue',{signal})).json();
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
