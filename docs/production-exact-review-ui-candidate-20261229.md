# Exact video review production pilot UI candidate (not deployed)

The explicitly enabled production pilot is limited to the exact admin origin;
it uses the separate synthetic video queue / review API namespace. A production
pilot cannot silently call legacy image or worker endpoints. The staging route
contract remains unchanged. Preview builds force the exact staging API and
production pilot flag OFF.

The UI distinguishes private review evidence validation (no approval or
publication) from a second, explicit release confirmation. Only the actual
server release response reporting the matching approved and published item can
complete the publication state. No public/provider URL is used to review video;
exact private bytes and playback still require integrity checks.

Local evidence: 29 policy tests passed, TypeScript passed, Next production-like
build (exact staging environment) 45/45 static pages, local explicit-main pilot
build 45/45 static pages. No Cloudflare or live service deployment. A synthetic
browser scenario is provided; it could not run in this environment because
the installed Chromium wrapper lacks its executable and the browser dependency
download was refused. Do not claim browser or hosted workflow acceptance until
that scenario is run with a working approved local test browser and fixture.
The backend must independently enforce role, MFA, exact content and publication
gates. This public UI code contains no credentials or private customer data.

Compact audio extension: the private AAC audio-only MP4 format is accepted
for audio tracks only; the UI still requires the exact declared MIME, length
and SHA-256 on download. WAV remains the default. Local 31 policy tests and
TypeScript passed. Browser playback has not been confirmed. This does not
enable a production flag or deploy anything.
