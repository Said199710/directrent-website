import test from 'node:test';
import assert from 'node:assert/strict';
import {adminEnvironment,MEDIA_STAGING_API,mediaModerationAllowed,parseMediaQueue,parseMediaQueueResponse,canReleaseMedia,makeReleaseForm,parseRelease,parseAdvisory,parseDecision,emptyChecks,canCommitDecision,makeDecisionForm} from '../src/lib/media-moderation-policy.ts';
const row={id:1,listing_id:7,media_type:'image',status:'pending',reason:'pending',published:false};
const checks={property_related:'pass',safe_content:'pass',no_external_contact:'pass'};
const advisory={id:1,status:'pending',advisory:true,publication_enabled:false,classification_available:true,...checks};
const digest='a'.repeat(64);
test('strict staging allowlist',()=>{
  assert.equal(mediaModerationAllowed(MEDIA_STAGING_API,'https://feature.directrent.pages.dev'),true);
  assert.equal(mediaModerationAllowed(MEDIA_STAGING_API,'http://localhost:3000'),true);
  for(const origin of ['https://directrent.app','https://admin.directrent.app','https://directrent.pages.dev','https://feature.directrent.pages.dev.evil.test','https://evil.test','http://feature.directrent.pages.dev','https://someone@feature.directrent.pages.dev','https://feature.directrent.pages.dev:8080'])assert.equal(mediaModerationAllowed(MEDIA_STAGING_API,origin),false);
  for(const api of ['https://api.directrent.app',MEDIA_STAGING_API+'/evil',undefined])assert.equal(mediaModerationAllowed(api,'https://feature.directrent.pages.dev'),false);
});
test('queue validates pending/unpublished records and strips extra fields',()=>{
  assert.deepEqual(parseMediaQueue({items:[{...row,file_url:'https://unused.test'}]}),[row]);
  for(const item of [{...row,published:true},{...row,status:'approved'},{...row,media_type:'application/pdf'},{...row,id:0}])assert.throws(()=>parseMediaQueue({items:[item]}));
  assert.throws(()=>parseMediaQueue({items:[row,row]}));
});
test('classifier is advisory only, pending and bound to selected review',()=>{
  assert.deepEqual(parseAdvisory(advisory,1),{classification_available:true,checks});
  for(const item of [{...advisory,id:2},{...advisory,advisory:false},{...advisory,publication_enabled:true},{...advisory,classification_available:false},{...advisory,safe_content:true}])assert.throws(()=>parseAdvisory(item,1));
  assert.deepEqual(parseAdvisory({...advisory,...emptyChecks(),classification_available:false},1),{classification_available:false,checks:emptyChecks()});
});
test('independent completed review + exact verified digest gates decisions',()=>{
  assert.equal(canCommitDecision(row,checks,true,digest,true),true);
  assert.equal(canCommitDecision(row,checks,false,digest,true),false);
  assert.equal(canCommitDecision(row,checks,true,digest,false),false);
  assert.equal(canCommitDecision(row,checks,true,'bad',true),false);
  assert.equal(canCommitDecision(row,emptyChecks(),true,digest,true),false);
  assert.equal(canCommitDecision({...row,media_type:'video'},checks,true,digest,true),false);
  assert.throws(()=>makeDecisionForm({...row,media_type:'video'},checks,true,digest,true));
  assert.deepEqual(Object.fromEntries(makeDecisionForm(row,{...checks,safe_content:'fail'},true,digest,true)),{expected_digest:digest,property_related:'true',safe_content:'false',no_external_contact:'true',complete_review:'true'});
});
test('only a matching decision that does not publish is accepted',()=>{
  const value={id:1,status:'approved',decision:'approved',publication_enabled:false,published:false};
  assert.equal(parseDecision(value,1,'approved'),'approved');
  for(const item of [{...value,id:2},{...value,published:true},{...value,publication_enabled:true},{...value,status:'pending'}])assert.throws(()=>parseDecision(item,1,'approved'));
});

test('approved queue entries are private and require an explicit server release gate',()=>{
  const approved={...row,status:'approved'};
  assert.deepEqual(parseMediaQueueResponse({items:[row]}),{items:[row],publicationEnabled:false});
  assert.deepEqual(parseMediaQueueResponse({items:[approved],publication_enabled:true}),{items:[approved],publicationEnabled:true});
  assert.deepEqual(parseMediaQueueResponse({items:[row],publication_enabled:false}),{items:[row],publicationEnabled:false});
  assert.throws(()=>parseMediaQueueResponse({items:[approved]}));
  assert.throws(()=>parseMediaQueueResponse({items:[approved],publication_enabled:false}));
  assert.throws(()=>parseMediaQueueResponse({items:[row],publication_enabled:'true'}));
  assert.throws(()=>parseMediaQueueResponse({items:[{...approved,media_type:'video'}],publication_enabled:true}));
  assert.throws(()=>parseMediaQueueResponse({items:[{...approved,published:true}],publication_enabled:true}));
});
test('release requires approved private image, server gate, verified digest, explicit confirmation',()=>{
  const approved={...row,status:'approved'};
  assert.equal(canReleaseMedia(approved,true,digest,true,true),true);
  for(const [item,gate,hash,viewed,confirmed] of [[approved,false,digest,true,true],[approved,true,digest,false,true],[approved,true,digest,true,false],[approved,true,'bad',true,true],[row,true,digest,true,true],[{...approved,media_type:'video'},true,digest,true,true],[{...approved,published:true},true,digest,true,true]])assert.equal(canReleaseMedia(item,gate,hash,viewed,confirmed),false);
  assert.deepEqual(Object.fromEntries(makeReleaseForm(approved,true,digest,true,true)),{expected_digest:digest});
  assert.throws(()=>makeReleaseForm(approved,false,digest,true,true));
});
test('release response is bound to approved review ID and publication; public URL discarded',()=>{
  assert.equal(parseRelease({id:1,status:'approved',published:true,file_url:'https://example.invalid/never-used'},1),'released');
  assert.throws(()=>parseRelease({id:2,status:'approved',published:true},1));
  assert.throws(()=>parseRelease({id:1,status:'approved',published:false},1));
  assert.throws(()=>parseRelease({id:1,status:'pending',published:true},1));
});

test('Admin credential requests cannot cross staging/production origins',()=>{
  assert.equal(adminEnvironment(MEDIA_STAGING_API,'https://security-media-admin-preview.directrent.pages.dev'),'staging');
  assert.equal(adminEnvironment(MEDIA_STAGING_API,'http://127.0.0.1:3189'),'staging');
  for(const origin of ['https://directrent.app','https://admin.directrent.app','https://directrent.pages.dev','https://evil.test','http://feature.directrent.pages.dev','https://feature.directrent.pages.dev:8080'])assert.equal(adminEnvironment(MEDIA_STAGING_API,origin),'blocked');
  for(const api of ['https://api.directrent.app','https://other-stage.example.test',undefined])assert.equal(adminEnvironment(api,'https://feature.directrent.pages.dev'),'blocked');
  assert.equal(adminEnvironment('https://api.directrent.app','https://admin.directrent.app'),'normal');
  assert.equal(adminEnvironment(MEDIA_STAGING_API,undefined),'blocked');
});

test('production pilot is exact origin and explicit opt-in only',async()=>{
  const {productionPilotMediaAllowed,mediaReviewScope,MEDIA_PRODUCTION_API}=await import('../src/lib/media-moderation-policy.ts');
  assert.equal(productionPilotMediaAllowed(MEDIA_PRODUCTION_API,'https://admin.directrent.app','true'),true);
  assert.equal(mediaReviewScope(MEDIA_PRODUCTION_API,'https://admin.directrent.app','true'),'production-pilot');
  assert.equal(mediaReviewScope(MEDIA_STAGING_API,'https://feature.directrent.pages.dev','true'),'staging');
  for(const origin of ['https://directrent.app','https://feature.directrent.pages.dev','http://admin.directrent.app','https://admin.directrent.app.evil.test','https://admin.directrent.app:4000','https://user@admin.directrent.app','https://admin.directrent.app/other','http://localhost:3000'])assert.equal(productionPilotMediaAllowed(MEDIA_PRODUCTION_API,origin,'true'),false);
  for(const flag of [undefined,'false','1'])assert.equal(productionPilotMediaAllowed(MEDIA_PRODUCTION_API,'https://admin.directrent.app',flag),false);
  assert.equal(productionPilotMediaAllowed(MEDIA_STAGING_API,'https://admin.directrent.app','true'),false);
});

test('production pilot uses only independent queue and video endpoints',async()=>{
  const {mediaQueueEndpoint,mediaReviewEndpoint}=await import('../src/lib/media-moderation-policy.ts');
  assert.equal(mediaQueueEndpoint('production-pilot'),'/listings/moderation/video-admin-production-pilot/queue');
  assert.equal(mediaReviewEndpoint('production-pilot',9,'video-review'),'/listings/moderation/video-admin-production-pilot/queue/9/video-review');
  assert.equal(mediaReviewEndpoint('staging',9,'video-review'),'/listings/moderation/queue/9/video-review');
  for(const action of ['preview','classify','decision','release'])assert.throws(()=>mediaReviewEndpoint('production-pilot',9,action));
  assert.throws(()=>mediaQueueEndpoint(null));
  assert.throws(()=>mediaReviewEndpoint('staging',0,'video-review'));
});
test('private evidence validation cannot be mistaken for approval/publication',async()=>{
  const {parsePrivateReviewEvidence,parseRelease}=await import('../src/lib/media-moderation-policy.ts');
  const v={state:'review_evidence_valid',approval_recorded:false,may_publish:false,reason:'release_transaction_not_activated'};
  assert.equal(parsePrivateReviewEvidence(v),'validated-private');
  assert.throws(()=>parseRelease(v,9));
  for(const x of [{...v,approval_recorded:true},{...v,may_publish:true},{...v,state:'approved'},{...v,reason:'published'}])assert.throws(()=>parsePrivateReviewEvidence(x));
});
