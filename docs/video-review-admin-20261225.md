# Staging-only private video track review

This source branch extends the Admin media page to review synthetic staging video jobs. It is **advisory only** and remains separate from image moderation and release. It does not activate a worker, deploy the Admin site, add customer access, issue a signed trusted playback receipt, make video eligible for approval, or publish any video. Production remains unchanged.

## API contract

All paths use the fixed staging API and the existing super-admin/MFA bearer session, with `credentials: omit`, no redirects, no-store requests and verified response hashes. The worker gate is disabled by default and the server allowlists synthetic fixture hashes only.

- `GET /listings/moderation/queue/{id}/video-review`: state, original SHA-256, optional job and plan digests, exact single-track artifacts and complete contiguous segments, advisory flags and reviewer-bound client claims; `may_publish:false` required.
- `POST .../video-review/request`: FormData `expected_digest` and `synthetic_confirmed=true`. Server rejects nonallowlisted footage; even a UI checkbox cannot override it.
- `GET .../video-review/artifacts/{track_id}`: no-store authenticated exact bytes with `X-Media-Digest`, expected MIME, size and hash. Browser creates an in-memory blob only and revokes it on change, error, cancellation or navigation. No public or provider URL is used.
- `POST .../video-review/attest`: plan digest, track ID, exact interval, artifact digest, independent dimension verdicts and `complete_human_review:true`. Server response must be `client_claim_only:true, may_publish:false`. Refetch verifies persisted matching advisory findings; stale or missing results invalidate local UI state. No signing or trusted release semantics.

The preview accepts only single-track MP4 and WAV files, verified SHA-256 and exact byte count. Each segment starts at its expected position. Browser-side continuity uses monotonic timing, played ranges, visible tab, rate 1, no seeking, no paused/stalled playback, no muted audio, and rendered visual frames with no dropped frames. Audio is connected to a running AudioContext output. All checks are UX safeguards, not adversarial proof of playback or human attention; system/physical sound may be muted and browser claims can be forged. A reviewer explicitly attests independent findings, including an uncertain option. False or absent AI flags are labeled no flag reported / unknown, never clearance. Every video remains pending, irrespective of claim count or verdicts.

## Local verification (synthetic)

The test runs the actual Next page against locally generated media and stubbed HTTP API responses. No live API, provider, or customer footage is contacted. Real headless Chromium 158 decoded the synthetic visual track (72 rendered frames, zero dropped, current time 3.0 seconds) and synthetic stereo signal (both RMS 0.06258, 70 samples). Test also exercised bad digest, seeking, mute, explicit reviewer confirmation, unknown/fail findings, exactly two plan-bound advisory claims, absence of approval/release, mobile viewport and non-super-admin denial. The test verifies decoded stereo audio signal, not physical audibility or reviewer attention. Two claims were sent to the stub, not a hosted database. TypeScript and all sixteen website media/video policy tests passed.

```sh
npm ci
node --experimental-strip-types --test tests/*policy.test.mjs
npx tsc --noEmit
mkdir -p /tmp/dr-review-fixtures
ffmpeg -v error -y -f lavfi -i testsrc2=size=240x160:rate=24:duration=3 -c:v libx264 -crf 0 -pix_fmt yuv420p -an -movflags +faststart /tmp/dr-review-fixtures/video.mp4
ffmpeg -v error -y -f lavfi -i 'sine=frequency=440:sample_rate=48000:duration=3' -c:a pcm_s32le -ac 2 /tmp/dr-review-fixtures/audio.wav
NEXT_PUBLIC_API_URL=https://directrent-backend-staging.onrender.com npm run dev -- --hostname 127.0.0.1 --port 3189
# In a separate terminal on the same local machine:
VIDEO_REVIEW_FIXTURES=/tmp/dr-review-fixtures CHROMIUM_EXECUTABLE=/path/to/chromium PLAYWRIGHT_MODULE=/path/to/playwright node tests/video-review-browser.synthetic.cjs
```

Still required: isolated hosted staging Admin + actual server/MFA browser integration test; durable worker and live staging health verification; audited eligibility/release protocol separately designed and approved. This branch never implies those requirements are satisfied.
