# Safe media admin preview readiness (25 Dec 2026)

## Environment boundary

This branch is for isolated **staging only**, not the public or production admin. The media preview is still synthetic-test-only and advisory video findings cannot approve or publish. It requires the existing super-admin MFA session and the server permissions/feature gates; unauthenticated clients receive no media queue or private track bytes. No real media exports, credentials, customer footage, or new paid Cloudflare products are required.

The hosted preview could not yet be deployed: existing Cloudflare dashboard requires sign-in; unauthenticated branch alias returned 404. No production settings, account credentials, custom domains, billing or deployment were changed. When an authorized existing Cloudflare session is available, verify the `directrent` project's production branch is `main`, existing non-production branch preview support and access policy, then configure the **Preview environment only** with `STAGING_PUBLIC_API_URL=https://directrent-backend-staging.onrender.com`. Do not change production environment values or shared build settings. For Git integration, preview branch `security/media-admin-preview-ready-20261225` is expected to have its own `security-media-admin-preview-ready-20261225.directrent.pages.dev` alias *if* enabled. Cloudflare creates aliases automatically for preview branches; do not add a custom domain.

The existing Next bridge recognizes the two December 25 media-admin preview branches and rejects any other API for those branches. Build overrides prevent the inherited public AI widget and production careers portal from being invoked in the dedicated media-admin preview, and add branch-only `noindex` and `no-store` headers for static Admin routes. The generic Admin API blocks Pages preview/production API mismatch before sending credentials. The staging login and workspace explicitly say TEST ONLY; never use production administrator credentials. Explicit human verdict labels and persisted uncertainty/fail summaries improve operator review without creating an approval path.

## Build locally without publishing

```sh
npm ci
node --experimental-strip-types --test tests/*policy.test.mjs tests/media-admin-preview-build.test.mjs
npx tsc --noEmit
CF_PAGES_BRANCH=security/media-admin-preview-ready-20261225 \
STAGING_PUBLIC_API_URL=https://directrent-backend-staging.onrender.com \
NEXT_TELEMETRY_DISABLED=1 VERCEL_TELEMETRY_DISABLED=1 \
node tools/build-media-admin-preview.mjs
```

That command builds and audits `out/`, not a deployment. It refuses `main`, unknown branches, wrong API values, missing static/SSR output or failed artifact isolation audit. **Never run the repository's default `npm run deploy` for this preview:** it does not specify a non-production branch. If the verified existing project is Direct Upload and an authorized staging operator explicitly approves, Cloudflare official docs describe `wrangler pages deploy out --project-name=directrent --branch=security/media-admin-preview-ready-20261225` as a preview-only branch deployment; first verify production branch/project identity and preview policy. No deployment has been attempted.

Official reference: https://developers.cloudflare.com/pages/configuration/preview-deployments/ and https://developers.cloudflare.com/pages/get-started/direct-upload/#preview-deployments.

## Local browser verification

Run only the locally compiled preview, with `WRANGLER_SEND_METRICS=false npx wrangler pages dev out --ip 127.0.0.1 --port 3189`, or the local Next build if the emulator is unavailable. Browser regression scripts intercept all stage and external requests; they never submit real credentials or review data. Run the stage login, existing image review and video playback tests using a local Chromium binary and synthetic fixtures from `docs/video-review-admin-20261225.md`. For the hosted rollout, first test anonymous access/private media denial, mobile login and exact stage CORS in the isolated alias, then obtain separate authorization for a fresh synthetic MFA account and actual review job. The earlier real stage E2E was verified on predecessor commit `91f7b45f9646eca84df48e8479b4a6dfd21e7095`, not this improved preview branch; the test fixture/account were cleaned afterward. Do not imply a hosted or production release is complete.
