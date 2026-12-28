export const MEDIA_ADMIN_STAGING_API='https://directrent-backend-staging.onrender.com';
const mediaAdminBranches=new Set(['security/media-video-admin-review-20261225','security/media-admin-preview-ready-20261225','security/video-manual-admin-pilot-20261227','security/production-video-admin-pilot-candidate-20261228','security/production-exact-review-ui-candidate-20261229','security/production-compact-audio-ui-candidate-20261229']);
export const isMediaAdminPreviewBranch=branch=>mediaAdminBranches.has(branch);
const productionHosts = new Set(["directrent.app", "www.directrent.app", "admin.directrent.app", "api.directrent.app", "directrent.pages.dev"]);

export function resolvePublicApi(environment = process.env) {
  const branch = environment.CF_PAGES_BRANCH || "";
  if (branch === "main") return "https://api.directrent.app";
  if(isMediaAdminPreviewBranch(branch)&&environment.STAGING_PUBLIC_API_URL!==MEDIA_ADMIN_STAGING_API)throw new Error("Media admin preview blocked: exact isolated staging API required.");
  const staging = Boolean(branch) || environment.DIRECTRENT_REQUIRE_STAGING_API === "1";
  if (!staging) return environment.PUBLIC_API_URL || environment.NEXT_PUBLIC_API_URL || "https://api.directrent.app";
  const value = environment.STAGING_PUBLIC_API_URL;
  if (!value) throw new Error("Public preview blocked: STAGING_PUBLIC_API_URL must name the confirmed isolated staging API; production/local fallback is disabled.");
  let url;
  try { url = new URL(value); } catch { throw new Error("Public preview blocked: invalid staging API origin."); }
  const host = url.hostname.toLowerCase();
  const local = host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".test") || host.endsWith(".invalid") || host.includes(":") || host.includes("[") || /^\d+(?:\.\d+){3}$/.test(host);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.pathname !== "/" || url.port || local || productionHosts.has(host)) {
    throw new Error("Public preview blocked: use a credential-free, non-production HTTPS staging API origin without a path, query or port.");
  }
  return url.origin;
}


/** Main build + exact opt-in only; previews cannot enable production UI. */
export function productionMediaPilotFlag(environment=process.env){
  return environment.CF_PAGES_BRANCH==="main" && environment.NEXT_PUBLIC_DIRECTRENT_MEDIA_PRODUCTION_PILOT==="true" ? "true" : "false";
}
