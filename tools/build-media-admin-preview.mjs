/** Build (never deploy) the exact isolated admin preview artifact. */
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {resolvePublicApi,isMediaAdminPreviewBranch,MEDIA_ADMIN_STAGING_API} from './public-preview-environment.mjs';
import {pathToFileURL} from 'node:url';
export const STAGING_API=MEDIA_ADMIN_STAGING_API;
export function checkedPreviewEnvironment(environment=process.env){
  const branch=environment.CF_PAGES_BRANCH;
  if(!isMediaAdminPreviewBranch(branch))throw new Error('Media preview build refused: choose an approved non-production media admin preview branch.');
  if(environment.STAGING_PUBLIC_API_URL!==STAGING_API)throw new Error('Media preview build refused: exact isolated staging API required.');
  if(resolvePublicApi(environment)!==STAGING_API)throw new Error('Media preview build refused: staging origin did not resolve exactly.');
  if(environment.DIRECTRENT_ADAPTER_INNER_BUILD==='1')throw new Error('Media preview build refused: start outside the nested adapter build.');
  return {...environment,CF_PAGES:'1',PUBLIC_API_URL:STAGING_API,NEXT_PUBLIC_API_URL:STAGING_API,DIRECTRENT_REQUIRE_STAGING_API:'1',NEXT_PUBLIC_DIRECTRENT_MEDIA_PRODUCTION_PILOT:'false'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const env=checkedPreviewEnvironment();
  // Intentionally no "wrangler deploy" or remote service action here.
  const run=spawnSync(process.execPath,['node_modules/next/dist/bin/next','build'],{env,stdio:'inherit'});
  if(run.status!==0)throw new Error('Isolated Next/Cloudflare preview build failed. Nothing deployed.');
  if(!existsSync('out/_worker.js/index.js'))throw new Error('Required Cloudflare SSR worker output missing. Nothing deployed.');
  const audit=spawnSync(process.execPath,['tools/audit-public-preview-output.mjs','out'],{env,stdio:'inherit'});
  if(audit.status!==0)throw new Error('Preview artifact isolation audit failed. Do not deploy.');
  console.log('Media admin preview build complete. Output only; no hosted deployment performed.');
}
