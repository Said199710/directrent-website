import test from 'node:test';
import assert from 'node:assert/strict';
import {parseVideoReview,canStartManualVideoDelivery} from '../src/lib/video-review-policy.ts';
const d='a'.repeat(64),o='b'.repeat(64),p='c'.repeat(64),final='d'.repeat(64);
const video={track_id:'0',kind:'video',digest:d,size_bytes:50,duration_ms:3000,content_type:'video/mp4'};
const seg={track_id:'0',kind:'video',start_ms:0,end_ms:3000,dimensions:['safety','property','contact'],artifact_digest:d};
const claim={track_id:'0',start_ms:0,end_ms:3000,artifact_digest:d,client_claim_only:true,may_publish:false,plan_digest:p,verdicts:{safety:'pass',property:'pass',contact:'pass'}};
const advice={contact_flag:false,safety_flag:false,relevance_flag:false,advisory_only:true};
const base={state:'ready',reason:'awaiting_complete_human_review',job_id:1,original_digest:o,plan_digest:p,artifacts:[video],segments:[seg],may_publish:false,advisory:advice,attestations:[claim]};
const delivery={digest:final,size_bytes:100,duration_ms:3000,content_type:'video/mp4'};
test('old worker never gives final approval controls',()=>assert.equal(canStartManualVideoDelivery(parseVideoReview(base)),false));
test('complete passing human segment evidence allows exact private final preview, not publication authority',()=>{const x=parseVideoReview({...base,delivery});assert.equal(x.may_publish,false);assert.equal(canStartManualVideoDelivery(x),true)});
test('unreviewed, uncertain and flagged all block final review',()=>{
 for(const x of [{...base,delivery,attestations:[]},{...base,delivery,attestations:[{...claim,verdicts:{...claim.verdicts,safety:'unknown'}}]},{...base,delivery,advisory:{...advice,contact_flag:true}}])assert.equal(canStartManualVideoDelivery(parseVideoReview(x)),false)
});
test('invalid delivery digest, size, duration and forged publish flag fail closed',()=>{
 for(const bad of [{...delivery,digest:'bad'},{...delivery,size_bytes:8*1024*1024},{...delivery,duration_ms:2},{...delivery,content_type:'text/html'}])assert.throws(()=>parseVideoReview({...base,delivery:bad}));
 assert.throws(()=>parseVideoReview({...base,delivery,may_publish:true}))
});
