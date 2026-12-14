import { resolvePublicApi } from "./tools/public-preview-environment.mjs";
import { buildPublicPreview, needsAdapterBridge } from "./tools/cloudflare-public-preview-build.mjs";

export default async function nextConfig(phase) {
  const api = resolvePublicApi();
  const env = { PUBLIC_API_URL: api, NEXT_PUBLIC_API_URL: api };
  const images = { unoptimized: true };
  if (needsAdapterBridge(phase)) {
    await buildPublicPreview();
    process.exit(0);
  }
  return { env, images };
}
