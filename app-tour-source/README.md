# Public DirectRent app tour
This Flutter presentation-only demo is the approved 12-step web preview
(23 December 2026). The demo accounts, listings, reference numbers and
synthetic property images are fixtures only. It has no authenticated API,
real request submission, payments, OTP or location access. The video scene
is a labelled illustration, not an actual property video.
The tour retains the Tenant and Landlord login/dashboard journey and adds
search, result, listing details, automatic scroll, the viewing dialog,
confirmation and a separate visit to My Viewing Requests.

To reproduce: use Flutter 3.50.4, run flutter pub get and flutter test, then
flutter build web --release --base-href /app-tour-v2/.
The checked-in bundle uses versioned paths and uniquely named bootstrap and
main JS, without service-worker registration, and the pinned Flutter CDN
engine (as v1 did). Keep the old v1 available for rollback. Preserve all
marketplace, AI, legal, authentication and payment paths.
