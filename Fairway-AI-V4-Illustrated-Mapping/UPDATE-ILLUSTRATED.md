# Fairway AI — illustrated hole view build

Deploy the contents of this project folder to the existing GitHub Pages repository (retain folder structure, including vendor/). Do not delete stored app data. Back up via Settings before deploying.

- Default Hole view uses SVG vector shapes drawn from actual saved golf geometry, not photos or road-map tiles. Tee-to-green orientation when coordinates are available, fairway mowing pattern, green shading, bunkers, water, GPS position and accuracy, tap-to-target, zoom and fit controls. No fabricated shapes.
- Satellite is optional and requires a licensed HTTPS raster XYZ source plus attribution configured in Settings. No aerial provider is bundled. Map retains the original online OpenFreeMap view.
- Save offline in Courses confirms geometry is in browser storage and requests persistent storage where supported. The service worker caches the static app shell; offline mode uses saved course geometry and scorecards. Browser storage can be cleared; use Settings export for backup. Satellite and street map tiles are not cached. Service worker requires HTTPS (or localhost).
- Existing GolfCore worker setup remains required as described in the original handover. No keys included. Public sharing of a Worker requires quota management; free limits may restrict access for many golfers.
- Tests: existing `node tests.js` 175/175 passed; `node tests-hole-view.js` passed. Inline Chromium simulation with synthetic geometry checked rendering, distance display, tap target, and unconfigured satellite fallback. Hosted browser service worker and actual GPS/phone tests remain unverified. The local HTTP browser test was blocked by environment policy.
- Kloof real geometry and South African coverage are still unverified. No synthetic data is bundled as real golf data. The conversational caddie and full strategy are not implemented in this build.
