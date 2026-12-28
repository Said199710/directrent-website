// Local-only production-build browser rehearsal. The trusted admin origin is
// intercepted to localhost and EVERY API response is a synthetic fixture.
// No real credentials, traffic or publication, even for mock release success.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const bytes=fs.readFileSync(process.env.VIDEO_REVIEW_FIXTURE);
const digest=createHash('sha256').update(bytes).digest('hex');
const origin='https://admin.directrent.app',api='https://api.directrent.app';
const local=process.env.LOCAL_NEXT_ORIGIN||'http://127.0.0.1:3192';
const checkLocal=new URL(local);assert.equal(checkLocal.protocol,'http:');assert.equal(checkLocal.hostname,'127.0.0.1');assert.equal(checkLocal.pathname,'/');assert.equal(checkLocal.username,'');assert.equal(checkLocal.password,'');assert.equal(checkLocal.search,'');assert.equal(checkLocal.hash,'');
const queue='/listings/moderation/video-admin-production-pilot/queue',base=queue+'/2/video-review';
const planDigest='b'.repeat(64),original='a'.repeat(64),nonce='n'.repeat(43);
const artifact={track_id:'0',kind:'video',digest,size_bytes:bytes.length,duration_ms:3000,content_type:'video/mp4'};
const segment={track_id:'0',kind:'video',start_ms:0,end_ms:3000,dimensions:['safety','property','contact'],artifact_digest:digest};
const plan={state:'ready',reason:'synthetic exact fixture',job_id:1,original_digest:original,plan_digest:planDigest,
 artifacts:[artifact],segments:[segment],may_publish:false,advisory:{advisory_only:true,contact_flag:false,safety_flag:false,relevance_flag:false},
 attestations:[{...segment,plan_digest:planDigest,client_claim_only:true,may_publish:false,verdicts:{safety:'pass',property:'pass',contact:'pass'}}],
 delivery:{digest,size_bytes:bytes.length,duration_ms:3000,content_type:'video/mp4'}};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:1000},serviceWorkers:'block'});
  let validateCount=0,publishCount=0,legacyCount=0,unexpected=0,allowed=false;
  await page.addInitScript(()=>sessionStorage.setItem('directrent_admin_token','synthetic-exact-review-token'));
  const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'authorization,content-type',
    'access-control-allow-methods':'GET,POST,OPTIONS','access-control-expose-headers':'X-Media-Digest,X-Video-Review-Nonce,X-Video-Duration-Ms',
    'cache-control':'private, no-store'};
  await page.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(req.url().startsWith('blob:'))return route.continue();
    if(u.origin===origin){
      // Browser sees exact production origin, but all page/assets originate on
      // a local compiled Next server. Never contact the actual domain.
      const response=await route.fetch({url:local+u.pathname+u.search,maxRedirects:0});
      return route.fulfill({response});
    }
    if(u.origin!==api){unexpected++;return route.abort()}
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
    assert.equal(req.headers().authorization,'Bearer synthetic-exact-review-token');
    const json=(value,status=200)=>route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(value)});
    if(u.pathname==='/admin-console/capabilities')return json({super_admin:true,staff_role:'synthetic',user_id:999,workspace_task_manager:false,permissions:[],landing:'/admin/profile'});
    if(u.pathname.startsWith('/listings/moderation/queue')){legacyCount++;return json({detail:'blocked legacy path'},404)}
    if(u.pathname===queue)return json({items:[{id:2,listing_id:7,media_type:'video',status:'pending',reason:'pending',published:false}],publication_enabled:false});
    if(u.pathname===base)return json(plan);
    if(u.pathname===base+'/manual-start'){
      assert.equal(req.method(),'POST');assert.ok(req.postData().includes(digest));
      return route.fulfill({status:200,headers:{...headers,'X-Media-Digest':digest,'X-Video-Review-Nonce':nonce,'X-Video-Duration-Ms':'3000'},contentType:'video/mp4',body:bytes});
    }
    if(u.pathname===base+'/validate-release'){
      validateCount++;const body=req.postData();assert.ok(body.includes(nonce)&&body.includes('explicit_review')&&!body.includes('explicit_publish'));
      return json({state:'review_evidence_valid',approval_recorded:false,may_publish:false,reason:'release_transaction_not_activated'});
    }
    if(u.pathname===base+'/manual-publish'){
      publishCount++;const body=req.postData();assert.ok(body.includes(nonce)&&body.includes('explicit_publish')&&!body.includes('explicit_review'));
      return allowed?json({id:2,status:'approved',published:true,file_url:'https://example.invalid/fixture-only'}):json({detail:'Release not enabled'},404);
    }
    throw new Error('Unexpected synthetic API route: '+u.pathname);
  });
  async function review(){
    await page.goto(origin+'/admin/listings/media-moderation',{timeout:120000});
    await page.getByRole('button',{name:/Video #2/}).click({timeout:30000});
    await page.getByRole('button',{name:'Load video review status'}).click();
    await page.getByRole('button',{name:'Load exact final private video'}).click();
    const play=page.getByRole('button',{name:'Play final video with sound'});
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(b=>b.textContent==='Play final video with sound'&&!b.disabled),{timeout:10000});
    await play.click();
    await page.getByText(/Local full playback verified/).waitFor({timeout:15000});
    await page.getByRole('checkbox',{name:/I personally watched and listened/}).check();
    const publish=page.getByRole('button',{name:'Approve and publish this exact video'});
    assert.ok(await publish.isDisabled());
    await page.getByRole('button',{name:'Validate private review only'}).click();
    await page.getByText(/Private review evidence validated. Video is still pending/).waitFor();
    assert.ok(await publish.isDisabled());
    await page.getByRole('checkbox',{name:/I separately authorize publication/}).check();
    assert.ok(await publish.isEnabled());
    return publish;
  }
  let publish=await review();
  assert.equal(validateCount,1);assert.equal(publishCount,0);
  await publish.click();await page.getByRole('alert').filter({hasText:/Media is unavailable/}).waitFor();
  assert.equal(publishCount,1);
  allowed=true;
  publish=await review();
  assert.equal(validateCount,2);assert.equal(publishCount,1);
  await publish.click();await page.getByText(/Exact reviewed video published for the explicitly enabled pilot/).waitFor();
  assert.equal(publishCount,2);assert.equal(legacyCount,0);
  console.log(JSON.stringify({result:'PASS',source:'local build and fixture API only',validation_only_held_private:true,
    separate_confirmation_required:true,disabled_server_release_rejected:true,explicit_mock_publish_confirmed:true,legacy_calls:legacyCount,blocked_external_requests:unexpected,live_production_changes:false}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
