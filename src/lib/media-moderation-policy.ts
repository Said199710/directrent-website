/** Staging-only media moderation browser policy. Backend authorization remains authoritative. */
export const MEDIA_STAGING_API = 'https://directrent-backend-staging.onrender.com';
export const MEDIA_PRODUCTION_API = 'https://api.directrent.app';
export const MEDIA_PRODUCTION_ADMIN_ORIGIN = 'https://admin.directrent.app';
const PRODUCTION_HOSTS = new Set(['directrent.app','www.directrent.app','admin.directrent.app','api.directrent.app','directrent.pages.dev']);
export function mediaModerationAllowed(api: string | undefined, origin: string | undefined): boolean {
  if (api?.replace(/\/$/,'') !== MEDIA_STAGING_API || !origin) return false;
  try {
    const url = new URL(origin);
    if (url.username || url.password || url.search || url.hash || url.pathname !== '/') return false;
    const host=url.hostname.toLowerCase();
    if (PRODUCTION_HOSTS.has(host)) return false;
    if (host==='localhost' || host==='127.0.0.1' || host==='[::1]') return url.protocol==='http:' || url.protocol==='https:';
    if (url.protocol!=='https:' || url.port) return false;
    return host.endsWith('.directrent.pages.dev');
  } catch { return false; }
}
/** Production pilot browser capability is explicit and exact-origin only.
 * The backend independently verifies MFA, role, review cohort and all release gates.
 */
export function productionPilotMediaAllowed(api:string|undefined,origin:string|undefined,enabled:string|undefined):boolean {
  return enabled==='true' && api?.replace(/\/$/,'')===MEDIA_PRODUCTION_API && origin===MEDIA_PRODUCTION_ADMIN_ORIGIN;
}
export function mediaReviewScope(api:string|undefined,origin:string|undefined,enabled:string|undefined):'staging'|'production-pilot'|null {
  if(mediaModerationAllowed(api,origin))return 'staging';
  return productionPilotMediaAllowed(api,origin,enabled)?'production-pilot':null;
}
/** Guard credentials/session traffic on previews before any admin API request.
 * Production origins remain on existing production behavior; an isolated Pages
 * preview must never submit administrator credentials to a production API.
 */
export type AdminEnvironment='normal'|'staging'|'blocked';
export function adminEnvironment(api:string|undefined,origin:string|undefined):AdminEnvironment {
  if(!origin)return 'blocked';
  const stageApi=api?.replace(/\/$/,'')===MEDIA_STAGING_API;
  try {
    const url=new URL(origin),host=url.hostname.toLowerCase();
    const pagesPreview=host.endsWith('.directrent.pages.dev');
    if(stageApi||pagesPreview)return mediaModerationAllowed(api,origin)?'staging':'blocked';
    return 'normal';
  } catch {return 'blocked'}
}
export const mediaChecks = [
  {key:'property_related',label:'Rental property relevance'},
  {key:'safe_content',label:'Safe and appropriate content'},
  {key:'no_external_contact',label:'No off-platform contact details'},
] as const;
export type CheckKey = typeof mediaChecks[number]['key'];
export type CheckValue = 'pass'|'fail'|'unknown';
export type ReviewChecks = Record<CheckKey, CheckValue>;
export const emptyChecks = (): ReviewChecks => ({property_related:'unknown',safe_content:'unknown',no_external_contact:'unknown'});
export type ReviewItem = {id:number;listing_id:number;media_type:'image'|'video';status:'pending'|'approved';reason:string;published:false};
type ObjectRecord = Record<string, unknown>;
function object(value:unknown):value is ObjectRecord {return !!value && typeof value==='object' && !Array.isArray(value)}
function positiveId(value:unknown):value is number{return typeof value==='number'&&Number.isSafeInteger(value)&&value>0}
export type MediaQueue={items:ReviewItem[];publicationEnabled:boolean};
export function parseMediaQueueResponse(value:unknown):MediaQueue {
  if(!object(value)||!Array.isArray(value.items)||value.items.length>100) throw new Error('Invalid media review queue.');
  if(value.publication_enabled!==undefined&&typeof value.publication_enabled!=='boolean')throw new Error('Invalid publication gate.');
  const publicationEnabled=value.publication_enabled===true;
  const ids=new Set<number>();
  const items=value.items.map((x:unknown)=>{
    if(!object(x)||!positiveId(x.id)||ids.has(x.id)||!positiveId(x.listing_id)||
      (x.media_type!=='image'&&x.media_type!=='video')||(x.status!=='pending'&&!(publicationEnabled&&x.status==='approved'&&x.media_type==='image'))||
      x.published!==false||typeof x.reason!=='string') throw new Error('Invalid media review record.');
    ids.add(x.id);
    return {id:x.id,listing_id:x.listing_id,media_type:x.media_type,status:x.status,reason:x.reason,published:false} satisfies ReviewItem;
  });
  return {items,publicationEnabled};
}
export function parseMediaQueue(value:unknown):ReviewItem[]{return parseMediaQueueResponse(value).items;}
export type AdvisoryResult={classification_available:boolean;checks:ReviewChecks};
export function parseAdvisory(value:unknown,id:number):AdvisoryResult {
  if(!object(value)||value.id!==id||value.status!=='pending'||value.advisory!==true||
    value.publication_enabled!==false||typeof value.classification_available!=='boolean')throw new Error('Invalid classifier response. No verdict was applied.');
  const checks=emptyChecks();
  for(const {key} of mediaChecks){
    const result=value[key];
    if(result!=='pass'&&result!=='fail'&&result!=='unknown')throw new Error('Invalid classifier check.');
    checks[key]=result;
  }
  if(!value.classification_available && mediaChecks.some(({key})=>checks[key]!=='unknown'))
    throw new Error('Inconsistent classifier response.');
  return {classification_available:value.classification_available,checks};
}
export function canCommitDecision(item:ReviewItem,checks:ReviewChecks,complete:boolean,digest:string|null,viewed:boolean):boolean{
  return item.media_type==='image' && item.status==='pending' && item.published===false &&
    complete && viewed && typeof digest==='string' && /^[a-f0-9]{64}$/.test(digest) &&
    mediaChecks.every(({key})=>checks[key]==='pass'||checks[key]==='fail');
}
export function makeDecisionForm(item:ReviewItem,checks:ReviewChecks,complete:boolean,digest:string|null,viewed:boolean):FormData {
  if(!canCommitDecision(item,checks,complete,digest,viewed))throw new Error('Complete a verified image review first.');
  const body=new FormData();
  body.set('expected_digest',digest!);
  for(const {key} of mediaChecks)body.set(key,String(checks[key]==='pass'));
  body.set('complete_review','true');
  return body;
}
export function parseDecision(value:unknown,id:number,expected:'approved'|'rejected') {
  if(!object(value)||value.id!==id||value.status!==expected||value.decision!==expected||
    value.published!==false||value.publication_enabled!==false)throw new Error('Could not verify the recorded decision. Refresh the queue before retrying.');
  return expected;
}

/** Release is independent of review, never inferred from advisory or approval. */
export function canReleaseMedia(item:ReviewItem,publicationEnabled:boolean,digest:string|null,viewed:boolean,confirmed:boolean):boolean{
  return publicationEnabled===true && item.media_type==='image' && item.status==='approved' && item.published===false &&
    viewed && confirmed && typeof digest==='string' && /^[a-f0-9]{64}$/.test(digest);
}
export function makeReleaseForm(item:ReviewItem,publicationEnabled:boolean,digest:string|null,viewed:boolean,confirmed:boolean):FormData{
  if(!canReleaseMedia(item,publicationEnabled,digest,viewed,confirmed))throw new Error('A verified approved image and explicit release confirmation are required.');
  const body=new FormData();
  body.set('expected_digest',digest!);
  return body;
}
export function parseRelease(value:unknown,id:number):'released'{
  if(!object(value)||value.id!==id||value.status!=='approved'||value.published!==true)
    throw new Error('Could not verify the release outcome. Refresh the queue before retrying.');
  // file_url is deliberately discarded; the Admin preview always uses verified private bytes.
  return 'released';
}

/** Never use the legacy primary-database moderation paths in production pilot. */
export type MediaReviewScope='staging'|'production-pilot';
export function mediaQueueEndpoint(scope:MediaReviewScope|null):string{
  if(scope==='staging')return '/listings/moderation/queue';
  if(scope==='production-pilot')return '/listings/moderation/video-admin-production-pilot/queue';
  throw new Error('Media moderation is inactive for this workspace.');
}
export function mediaReviewEndpoint(scope:MediaReviewScope|null,id:number,action:'preview'|'classify'|'decision'|'release'|'video-review'):string{
  if(!Number.isSafeInteger(id)||id<=0)throw new Error('Invalid media review ID.');
  if(scope==='production-pilot'&&action!=='video-review')throw new Error('Only exact pilot video reviews are available.');
  return mediaQueueEndpoint(scope)+'/'+id+'/'+action;
}
export function parsePrivateReviewEvidence(value:unknown):'validated-private'{
  if(!object(value)||value.state!=='review_evidence_valid'||value.approval_recorded!==false||value.may_publish!==false||value.reason!=='release_transaction_not_activated')
    throw new Error('Private review validation was not verified. Video remains pending.');
  return 'validated-private';
}
