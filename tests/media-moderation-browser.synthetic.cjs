// Optional browser integration test. Run the staged build on 127.0.0.1:3189.
// Requires Playwright and a locally installed Chromium; CHROMIUM_EXECUTABLE may point to it.
// All remote requests are stubbed or blocked, and all records/tokens are synthetic.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const path=require('node:path');
const os=require('node:os');
const artifacts=process.env.TEST_ARTIFACT_DIR||os.tmpdir();
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
(async()=>{
const browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
const page=await browser.newPage({viewport:{width:1280,height:900}});
await page.addInitScript(()=>sessionStorage.setItem('directrent_admin_token','synthetic-test-token'));
const api='https://directrent-backend-staging.onrender.com';
const local='http://127.0.0.1:3189';
let role=true, approved=false, released=false, gate=false, releases=0, decisions=0, classification=0, requests=0, blocked=0;
const img=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRywAAAAASUVORK5CYII=','base64');
const hash=crypto.createHash('sha256').update(img).digest('hex');
const rows=[{id:1,listing_id:7,media_type:'image',status:'pending',reason:'pending',published:false},{id:2,listing_id:7,media_type:'video',status:'pending',reason:'pending',published:false},{id:3,listing_id:8,media_type:'image',status:'pending',reason:'pending',published:false}];
const headers={'access-control-allow-origin':local,'access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,OPTIONS','access-control-expose-headers':'X-Media-Digest','cache-control':'no-store'};
await page.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.origin===local || req.url().startsWith('blob:'))return route.continue();
  if(url.origin!==api){blocked++;return route.abort()}
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  requests++;assert.equal(req.headers()['authorization'],'Bearer synthetic-test-token');
  const json=body=>route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(body)});
  if(url.pathname==='/admin-console/capabilities')return json({super_admin:role,staff_role:'synthetic',user_id:999,workspace_task_manager:false,permissions:[],landing:'/admin/profile'});
  if(url.pathname==='/listings/moderation/queue'){ const items=approved?rows.slice(1):rows; return json({items:gate&&!released?[...items,{...rows[0],id:4,status:'approved'}]:items,publication_enabled:gate}) }
  if(url.pathname==='/listings/moderation/queue/1/preview'||url.pathname==='/listings/moderation/queue/3/preview'||url.pathname==='/listings/moderation/queue/4/preview')return route.fulfill({status:200,headers:{...headers,'X-Media-Digest':url.pathname.includes('/3/')?'0'.repeat(64):hash},contentType:'image/png',body:img});
  if(url.pathname==='/listings/moderation/queue/1/classify'){classification++;return json({id:1,status:'pending',advisory:true,publication_enabled:false,classification_available:true,property_related:'pass',safe_content:'pass',no_external_contact:'pass'})}
  if(url.pathname==='/listings/moderation/queue/1/decision'){decisions++;const body=req.postData()||'';for(const field of ['expected_digest',hash,'complete_review','property_related','safe_content','no_external_contact','true'])assert.ok(body.includes(field));approved=true;return json({id:1,status:'approved',decision:'approved',published:false,publication_enabled:false})}
  if(url.pathname==='/listings/moderation/queue/4/release'){assert.equal(gate,true);assert.equal(req.method(),'POST');releases++;assert.ok(req.postData().includes(hash));assert.ok(req.postData().includes('expected_digest'));released=true;return json({id:4,status:'approved',published:true,file_url:'https://example.invalid/unused'})}
  return route.fulfill({status:404,headers,body:'unknown synthetic route'});
});
const routePath=local+'/admin/listings/media-moderation';
await page.goto(routePath);
await page.getByRole('button',{name:/Image #1/}).click();
assert.equal(await page.getByRole('button',{name:'Release approved image to staging'}).count(),0);
assert.equal(await page.getByRole('button',{name:'Run AI check'}).isDisabled(),true);
assert.equal(await page.getByRole('button',{name:'Record review decision'}).isDisabled(),true);
await page.getByRole('button',{name:'Load verified private image'}).click();
await page.getByRole('img',{name:'Private image awaiting moderation'}).waitFor();
await page.waitForFunction(()=>!Array.from(document.querySelectorAll('button')).find(x=>x.textContent==='Run AI check')?.disabled);
assert.ok((await page.getByRole('img',{name:'Private image awaiting moderation'}).getAttribute('src')).startsWith('blob:'));
await page.getByRole('button',{name:'Run AI check'}).click();
await page.getByText('Classifier returned advice.').waitFor();
assert.equal(classification,1);
assert.equal(await page.getByLabel('Rental property relevance').inputValue(),'unknown');
assert.equal(await page.getByRole('button',{name:'Record review decision'}).isDisabled(),true);
await page.getByLabel('Rental property relevance').selectOption('pass');
await page.getByLabel('Safe and appropriate content').selectOption('pass');
await page.getByLabel('No off-platform contact details').selectOption('pass');
assert.equal(await page.getByRole('button',{name:'Approve review only'}).isDisabled(),true);
await page.getByRole('checkbox',{name:/I inspected/}).check();
assert.equal(await page.getByRole('button',{name:'Approve review only'}).isEnabled(),true);
await page.screenshot({path:path.join(artifacts,'directrent-admin-media-synthetic-desktop.png'),fullPage:true});
page.once('dialog',dialog=>dialog.accept());
await page.getByRole('button',{name:'Approve review only'}).click();
await page.getByText('Review approved. No media was published.').waitFor();
assert.equal(decisions,1);
await page.getByRole('button',{name:/Video #2/}).click();
await page.getByText(/Video remains pending/).waitFor();
assert.equal(await page.getByRole('button',{name:'Approve review only'}).count(),0);
assert.equal(await page.getByRole('button',{name:'Run AI check'}).count(),0);
await page.setViewportSize({width:390,height:844});
await page.screenshot({path:path.join(artifacts,'directrent-admin-media-synthetic-mobile.png'),fullPage:true});
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
await page.getByRole('button',{name:/Image #3/}).click();
await page.getByRole('button',{name:'Load verified private image'}).click();
await page.getByText('Image integrity check failed. Keep media pending.').waitFor();
assert.equal(await page.getByRole('button',{name:'Run AI check'}).isDisabled(),true);
assert.equal(await page.getByRole('img',{name:'Private image awaiting moderation'}).count(),0);
assert.equal(releases,0);
gate=true;await page.reload();await page.getByRole('button',{name:/Image #4/}).click();
let release=page.getByRole('button',{name:'Release approved image to staging'});
assert.equal(await release.isDisabled(),true);assert.equal(await page.getByRole('button',{name:'Run AI check'}).count(),0);
await page.getByRole('button',{name:'Load verified private image'}).click();
await page.getByRole('img',{name:'Private image awaiting moderation'}).waitFor();
await page.waitForFunction(()=>!document.querySelector('fieldset')?.disabled);
assert.equal(await release.isDisabled(),true);assert.equal(releases,0);
await page.getByRole('checkbox',{name:/I confirm this exact/}).check();
assert.equal(await release.isEnabled(),true);
await page.evaluate(()=>window.scrollTo(0,0));
await page.screenshot({path:path.join(artifacts,'directrent-admin-media-release-synthetic.png'),fullPage:true});
page.once('dialog',d=>d.dismiss());await release.click();assert.equal(releases,0);
page.once('dialog',d=>d.accept());await release.click();
await page.getByText('Approved image released to staging.').waitFor();assert.equal(releases,1);
assert.equal(await page.locator('a[href*="example.invalid"]').count(),0);
assert.equal(await page.getByRole('button',{name:/Image #4/}).count(),0);
role=false;await page.reload();await page.getByText('Access denied for this role').waitFor();
assert.equal(await page.getByRole('button',{name:/Image #3/}).count(),0);
assert.equal(decisions,1);
console.log(JSON.stringify({result:'PASS',checks:['staging auth mock','private queue','digest-verified blob preview','AI advice remains separate','explicit reviewer confirmation','approval nonpublication','video pending with actions absent','390px mobile overflow check','bad digest blocked','disabled release absent','approved-only gated release','verified preview + checkbox + explicit confirmation','dismissed release has no request','successful release without exposing file_url','non-super-admin denied'],requests,blocked,classification,decisions,releases}));
}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exit(1)});
