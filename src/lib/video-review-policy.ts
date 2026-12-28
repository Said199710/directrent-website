/** Staging-only advisory review of exact private track artifacts. No publication authority. */
export const MAX_ARTIFACT_BYTES=50*1024*1024;
export const MAX_TRACKS=32;
export const MAX_SEGMENTS=256;
export const MAX_DURATION_MS=120000;
export type TrackKind='video'|'audio';
export type Dimension='safety'|'property'|'contact';
export type Verdict='pass'|'fail'|'unknown';
export type Artifact={track_id:string;kind:TrackKind;digest:string;size_bytes:number;duration_ms:number;content_type:'video/mp4'|'audio/wav'|'audio/mp4'};
export type Segment={track_id:string;kind:TrackKind;start_ms:number;end_ms:number;dimensions:Dimension[];artifact_digest:string};
export type VideoAdvice={contact_flag:boolean;safety_flag:boolean;relevance_flag:boolean;advisory_only:true};
export type DeliverySpec={digest:string;size_bytes:number;duration_ms:number;content_type:'video/mp4'};
export type VideoReview={delivery?:DeliverySpec;state:string;reason:string;job_id:number|null;original_digest:string;plan_digest:string|null;artifacts:Artifact[];segments:Segment[];may_publish:false;advisory:VideoAdvice|null;attestations:Attestation[]};
export type Attestation={track_id:string;start_ms:number;end_ms:number;artifact_digest:string;verdicts:Partial<Record<Dimension,Verdict>>};
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const digest=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const integer=(x:unknown,min:number,max:number):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=min&&x<=max;
const trackId=(x:unknown):x is string=>typeof x==='string'&&/^\d{1,6}$/.test(x);
const kind=(x:unknown):x is TrackKind=>x==='video'||x==='audio';
const dimensions=(k:TrackKind):Dimension[]=>k==='video'?['safety','property','contact']:['safety','contact'];
const sameDims=(raw:unknown,expected:Dimension[]):raw is Dimension[]=>Array.isArray(raw)&&raw.length===expected.length&&new Set(raw).size===expected.length&&expected.every(d=>raw.includes(d));
const verdict=(x:unknown):x is Verdict=>x==='pass'||x==='fail'||x==='unknown';
export const segmentKey=(s:Pick<Segment,'track_id'|'start_ms'|'end_ms'>)=>`${s.track_id}:${s.start_ms}:${s.end_ms}`;
function invalid():never {throw new Error('Video review plan or evidence is invalid. Video remains pending.');}
export function parseVideoReview(value:unknown):VideoReview{
  if(!obj(value)||value.may_publish!==false||!digest(value.original_digest)||!['not_requested','queued','leased','ready','failed'].includes(String(value.state))||typeof value.reason!=='string'||value.reason.length>300||!Array.isArray(value.artifacts)||value.artifacts.length>MAX_TRACKS||!Array.isArray(value.segments)||value.segments.length>MAX_SEGMENTS)invalid();
  if(value.job_id!==null&&!integer(value.job_id,1,Number.MAX_SAFE_INTEGER))invalid();
  if(value.plan_digest!==null&&!digest(value.plan_digest))invalid();
  const artifacts:Artifact[]=[];const seen=new Set<string>();let duration=0;
  for(const a of value.artifacts){
    if(!obj(a)||!trackId(a.track_id)||seen.has(a.track_id)||!kind(a.kind)||!digest(a.digest)||!integer(a.size_bytes,1,MAX_ARTIFACT_BYTES)||!integer(a.duration_ms,1,MAX_DURATION_MS)||!(a.kind==='video'?a.content_type==='video/mp4':(a.content_type==='audio/wav'||a.content_type==='audio/mp4'))||(duration!==0&&duration!==a.duration_ms))invalid();
    duration=a.duration_ms;seen.add(a.track_id);artifacts.push({track_id:a.track_id,kind:a.kind,digest:a.digest,size_bytes:a.size_bytes,duration_ms:a.duration_ms,content_type:a.content_type as Artifact['content_type']});
  }
  const segments:Segment[]=[];const keys=new Set<string>();
  for(const s of value.segments){
    if(!obj(s)||!trackId(s.track_id)||!kind(s.kind)||!integer(s.start_ms,0,MAX_DURATION_MS)||!integer(s.end_ms,s.start_ms+1,MAX_DURATION_MS)||s.end_ms-s.start_ms>15000||!sameDims(s.dimensions,dimensions(s.kind))||!digest(s.artifact_digest))invalid();
    const a=artifacts.find(a=>a.track_id===s.track_id);if(!a||a.kind!==s.kind||a.digest!==s.artifact_digest||s.end_ms>a.duration_ms)invalid();
    const segment:Segment={track_id:s.track_id,kind:s.kind,start_ms:s.start_ms,end_ms:s.end_ms,dimensions:[...s.dimensions],artifact_digest:s.artifact_digest};
    if(keys.has(segmentKey(segment)))invalid();keys.add(segmentKey(segment));segments.push(segment);
  }
  if(artifacts.length||segments.length){
    if(value.state!=='ready'||!value.plan_digest||!value.job_id||!artifacts.some(a=>a.kind==='video'))invalid();
    for(const a of artifacts){const spans=segments.filter(s=>s.track_id===a.track_id).sort((a,b)=>a.start_ms-b.start_ms);let end=0;for(const s of spans){if(s.start_ms!==end)invalid();end=s.end_ms}if(end!==a.duration_ms)invalid()}
  }else if(value.plan_digest!==null||value.state==='ready')invalid();
  const attestations:Attestation[]=[];const attested=new Set<string>();
  if(value.attestations!==undefined){
    if(!Array.isArray(value.attestations)||value.attestations.length>segments.length)invalid();
    for(const raw of value.attestations){
      if(!obj(raw)||raw.client_claim_only!==true||raw.may_publish!==false||raw.plan_digest!==value.plan_digest||!trackId(raw.track_id)||!integer(raw.start_ms,0,MAX_DURATION_MS)||!integer(raw.end_ms,raw.start_ms+1,MAX_DURATION_MS)||!digest(raw.artifact_digest)||!obj(raw.verdicts))invalid();
      const attKey=segmentKey(raw as unknown as Segment),s=segments.find(s=>segmentKey(s)===attKey);
      if(!s||s.artifact_digest!==raw.artifact_digest||attested.has(attKey)||!sameDims(Object.keys(raw.verdicts),s.dimensions)||!s.dimensions.every(d=>verdict((raw.verdicts as Record<string,unknown>)[d])))invalid();
      attestations.push({track_id:s.track_id,start_ms:s.start_ms,end_ms:s.end_ms,artifact_digest:s.artifact_digest,verdicts:raw.verdicts as Partial<Record<Dimension,Verdict>>});attested.add(attKey);
    }
  }
  let advisory:VideoAdvice|null=null;
  if(value.advisory!==undefined&&value.advisory!==null){
    const a=value.advisory;if(!obj(a)||a.advisory_only!==true||typeof a.contact_flag!=='boolean'||typeof a.safety_flag!=='boolean'||typeof a.relevance_flag!=='boolean')invalid();
    advisory={contact_flag:a.contact_flag,safety_flag:a.safety_flag,relevance_flag:a.relevance_flag,advisory_only:true};
  }
  let delivery:DeliverySpec|undefined;
  if(value.delivery!==undefined){
    const d=value.delivery;
    if(value.state!=='ready'||!obj(d)||!digest(d.digest)||!integer(d.size_bytes,1,8*1024*1024)||d.content_type!=='video/mp4'||d.duration_ms!==duration||
       artifacts.reduce((n,a)=>n+a.size_bytes,0)+d.size_bytes>8*1024*1024)invalid();
    delivery={digest:d.digest,size_bytes:d.size_bytes,duration_ms:duration,content_type:'video/mp4'};
  }
  // No provider data or URLs. A delivery candidate is not approval.
  return {state:String(value.state),reason:value.reason,job_id:value.job_id as number|null,original_digest:value.original_digest,plan_digest:value.plan_digest as string|null,artifacts,segments,may_publish:false,advisory,attestations,...(delivery?{delivery}:{})};
}
export type PlaybackSample={mediaMs:number;wallMs:number;playing:boolean;visible:boolean;rate:number;audible:boolean;ready:boolean;videoFrames:number;droppedFrames:number};
/** Browser-side UX evidence only; this is not a trusted playback proof. */
export class ContinuousPlayback {
  private initial:PlaybackSample|null=null;private previous:PlaybackSample|null=null;private invalid=false;
  private segment:Segment;constructor(segment:Segment){this.segment=segment}
  cancel(){this.invalid=true}
  observe(sample:PlaybackSample):boolean{
    if(this.invalid)return false;
    const fail=()=>{this.invalid=true;return false};
    if(!Number.isFinite(sample.mediaMs)||!Number.isFinite(sample.wallMs)||sample.rate!==1||!sample.visible||!sample.audible||!sample.ready||!sample.playing||!integer(sample.videoFrames,0,Number.MAX_SAFE_INTEGER)||!integer(sample.droppedFrames,0,Number.MAX_SAFE_INTEGER))return fail();
    if(!this.initial){if(Math.abs(sample.mediaMs-this.segment.start_ms)>60)return fail();this.initial=sample;this.previous=sample;return true}
    const prev=this.previous!,first=this.initial;const dt=sample.wallMs-prev.wallMs,dm=sample.mediaMs-prev.mediaMs;
    if(dt<0||dt>500||dm< -2||dm>dt+125||Math.abs((sample.mediaMs-first.mediaMs)-(sample.wallMs-first.wallMs))>250||sample.droppedFrames!==first.droppedFrames||sample.videoFrames<prev.videoFrames)return fail();
    this.previous=sample;return true;
  }
  complete(played:readonly [number,number][],observedFrame:boolean):boolean{
    const first=this.initial,last=this.previous;
    if(this.invalid||!first||!last||last.mediaMs+1<this.segment.end_ms||last.wallMs-first.wallMs<this.segment.end_ms-this.segment.start_ms-100||!played.some(([start,end])=>start<=this.segment.start_ms+1&&end>=this.segment.end_ms-1))return false;
    return this.segment.kind==='audio'||(observedFrame&&last.videoFrames>first.videoFrames&&last.droppedFrames===first.droppedFrames);
  }
}


export function canStartManualVideoDelivery(plan:VideoReview):boolean{
  return plan.state==='ready'&&!!plan.delivery&&plan.may_publish===false&&!!plan.advisory&&
    !plan.advisory.contact_flag&&!plan.advisory.safety_flag&&!plan.advisory.relevance_flag&&
    plan.segments.length>0&&plan.attestations.length===plan.segments.length&&
    plan.segments.every(s=>plan.attestations.some(a=>segmentKey(a)===segmentKey(s)&&a.artifact_digest===s.artifact_digest&&s.dimensions.every(d=>a.verdicts[d]==='pass')));
}
