import test from 'node:test';import assert from 'node:assert/strict';
import {mediaReviewScope,MEDIA_STAGING_API,MEDIA_PRODUCTION_API,parseMediaQueueResponse} from '../src/lib/media-moderation-policy.ts';
test('general review explicit, exact origin and independent from pilot',()=>{
 assert.equal(mediaReviewScope(MEDIA_STAGING_API,'https://feature.directrent.pages.dev',undefined,'true'),'staging-general');
 assert.equal(mediaReviewScope(MEDIA_STAGING_API,'https://feature.directrent.pages.dev',undefined),'staging');
 assert.equal(mediaReviewScope(MEDIA_PRODUCTION_API,'https://admin.directrent.app',undefined,'true'),'production-general');
 assert.equal(mediaReviewScope(MEDIA_PRODUCTION_API,'https://admin.directrent.app','true','true'),null);
 assert.equal(mediaReviewScope(MEDIA_PRODUCTION_API,'https://feature.directrent.pages.dev',undefined,'true'),null);
 assert.equal(mediaReviewScope(MEDIA_PRODUCTION_API,'https://admin.directrent.app',undefined,'false'),null);
});
test('general queue preserves explicit pending and no automatic publication',()=>{
 const r=parseMediaQueueResponse({publication_enabled:false,items:[{id:23,listing_id:24,status:'pending',media_type:'video',published:false,reason:'awaiting_worker'}]});
 assert.equal(r.items[0].reason,'awaiting_worker');assert.equal(r.publicationEnabled,false);
});
