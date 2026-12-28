import { resolvePublicApi, isMediaAdminPreviewBranch, productionMediaPilotFlag } from "./tools/public-preview-environment.mjs";
import { buildPublicPreview, needsAdapterBridge } from "./tools/cloudflare-public-preview-build.mjs";

export default async function nextConfig(phase) {
  const api = resolvePublicApi();
  const mediaPreview = isMediaAdminPreviewBranch(process.env.CF_PAGES_BRANCH);
  const previewOnly=mediaPreview ? {
    NEXT_PUBLIC_MEDIA_ADMIN_PREVIEW: "true", NEXT_PUBLIC_AI_PUBLIC_ENABLED: "false",
    NEXT_PUBLIC_AI_INTEGRATION: "false", NEXT_PUBLIC_AI_PREVIEW: "false",
    NEXT_PUBLIC_AI_TURNSTILE_SITEKEY: "", NEXT_PUBLIC_AI_SEMANTIC_ENABLED: "false",
  } : {NEXT_PUBLIC_MEDIA_ADMIN_PREVIEW: "false"};
  // The nested Cloudflare adapter must inherit the preview-only overrides even
  // when .env.production contains production widget settings.
  Object.assign(process.env,previewOnly);
  const env = { PUBLIC_API_URL: api, NEXT_PUBLIC_API_URL: api, ...previewOnly, NEXT_PUBLIC_DIRECTRENT_MEDIA_PRODUCTION_PILOT: productionMediaPilotFlag() };
  const images = { unoptimized: true };
  if (needsAdapterBridge(phase)) {
    await buildPublicPreview();
    process.exit(0);
  }
  return { env, images };
}
