# Public DirectRent app tour
This Flutter presentation-only demo uses the Tenant and Landlord widgets from
the approved 21 December 2026 UI archives, with synthetic listings, account
addresses and amounts. No editable login inputs, actual API endpoints,
authentication, transactions, location tracking or real customer records.
It auto-advances, allows pause and replay, then shows the two dashboards.

For the next approved release, update the presentation widgets, run
`flutter pub get` and `flutter test` with Flutter 3.50.4, build Flutter Web with
a versioned base path (e.g. `flutter build web --release --base-href /app-tour-v2/`),
and place the resulting demo bundle under the next version in public.
Use the pinned Flutter CanvasKit CDN or locally hosted engine assets. Avoid
installing a service worker on the main website; remove the generated tour
service worker registration. Update TourFrame only after browser QA.
The public Home and Footer components do not import the authenticated app.
