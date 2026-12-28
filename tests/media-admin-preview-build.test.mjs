import test from 'node:test';
import assert from 'node:assert/strict';
import {resolvePublicApi,productionMediaPilotFlag,isMediaAdminPreviewBranch} from '../tools/public-preview-environment.mjs';
import {checkedPreviewEnvironment,STAGING_API} from '../tools/build-media-admin-preview.mjs';
const branch='security/media-admin-preview-ready-20261225';
const env={CF_PAGES_BRANCH:branch,STAGING_PUBLIC_API_URL:STAGING_API};
test('exact staging preview API and branch are mandatory, no production fallback',()=>{
 const out=checkedPreviewEnvironment(env);assert.equal(out.CF_PAGES,'1');assert.equal(out.NEXT_PUBLIC_API_URL,STAGING_API);assert.equal(out.PUBLIC_API_URL,STAGING_API);assert.equal(out.CF_PAGES_BRANCH,branch);
 for(const branch of [undefined,'main','master','production','security/other'])assert.throws(()=>checkedPreviewEnvironment({...env,CF_PAGES_BRANCH:branch}));
 for(const api of [undefined,'https://api.directrent.app','http://localhost:8000',STAGING_API+'/anything',STAGING_API+'?anything=1','https://staging.example.test'])assert.throws(()=>checkedPreviewEnvironment({...env,STAGING_PUBLIC_API_URL:api}));
 assert.throws(()=>checkedPreviewEnvironment({...env,DIRECTRENT_ADAPTER_INNER_BUILD:'1'}));
});

test('existing Cloudflare branch build resolves only the exact staging target and leaves main behavior unchanged',()=>{
 assert.equal(resolvePublicApi(env),STAGING_API);
 for(const api of [undefined,'https://api.directrent.app','https://another-stage.example.com'])assert.throws(()=>resolvePublicApi({...env,STAGING_PUBLIC_API_URL:api}));
 assert.equal(resolvePublicApi({CF_PAGES_BRANCH:'main',STAGING_PUBLIC_API_URL:STAGING_API}),'https://api.directrent.app');
});


test('manual video candidate has the exact synthetic staging boundary',()=>{const candidate={...env,CF_PAGES_BRANCH:'security/video-manual-admin-pilot-20261227'};assert.equal(checkedPreviewEnvironment(candidate).NEXT_PUBLIC_API_URL,STAGING_API);assert.throws(()=>checkedPreviewEnvironment({...candidate,STAGING_PUBLIC_API_URL:'https://api.directrent.app'}));});

test('production pilot cannot be enabled by a staging preview build',()=>{
 const next={CF_PAGES_BRANCH:'security/production-video-admin-pilot-candidate-20261228',STAGING_PUBLIC_API_URL:STAGING_API,NEXT_PUBLIC_DIRECTRENT_MEDIA_PRODUCTION_PILOT:'true'};
 assert.equal(checkedPreviewEnvironment(next).NEXT_PUBLIC_DIRECTRENT_MEDIA_PRODUCTION_PILOT,'false');
 assert.equal(productionMediaPilotFlag(next),'false');
 assert.equal(productionMediaPilotFlag({CF_PAGES_BRANCH:'main'}),'false');
 assert.equal(productionMediaPilotFlag({CF_PAGES_BRANCH:'main',NEXT_PUBLIC_DIRECTRENT_MEDIA_PRODUCTION_PILOT:'true'}),'true');
});

test('new exact-review candidate preview stays on confirmed staging origin',()=>{
 const env={CF_PAGES_BRANCH:'security/production-exact-review-ui-candidate-20261229',STAGING_PUBLIC_API_URL:'https://directrent-backend-staging.onrender.com',NEXT_PUBLIC_DIRECTRENT_MEDIA_PRODUCTION_PILOT:'true'};
 assert.equal(isMediaAdminPreviewBranch(env.CF_PAGES_BRANCH),true);
 assert.equal(productionMediaPilotFlag(env),'false');
 assert.equal(resolvePublicApi(env),'https://directrent-backend-staging.onrender.com');
 assert.throws(()=>resolvePublicApi({...env,STAGING_PUBLIC_API_URL:'https://api.directrent.app'}));
});

test('compact audio preview requires exact staging and disables production pilot',()=>{
 const env={CF_PAGES_BRANCH:'security/production-compact-audio-ui-candidate-20261229',STAGING_PUBLIC_API_URL:STAGING_API,NEXT_PUBLIC_DIRECTRENT_MEDIA_PRODUCTION_PILOT:'true'};
 assert.equal(checkedPreviewEnvironment(env).NEXT_PUBLIC_DIRECTRENT_MEDIA_PRODUCTION_PILOT,'false');
 assert.equal(resolvePublicApi(env),STAGING_API);
 assert.throws(()=>resolvePublicApi({...env,STAGING_PUBLIC_API_URL:'https://another-stage.example.com'}));
});
