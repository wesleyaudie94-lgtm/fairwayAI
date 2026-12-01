# Fairway AI V4.0 — Illustrated play and persistent mapping

## Upload
1. On the existing site, Settings > Export to box: save a private backup. Do not clear browser storage. Existing scores and downloaded course data should be retained by the update.
2. Extract the ZIP and upload its contents to the existing repository at https://github.com/wesleyaudie94-lgtm/fairwayAI (Add file > Upload files). Preserve folders, especially `assets/`, `vendor/`, and `course-packs/`. Keep `.nojekyll` at the repository root. The optional workflow in `.github/workflows/` is unchanged from V3.
3. Commit changes to the Pages deployment branch. Check that the deployment succeeds. Open https://wesleyaudie94-lgtm.github.io/fairwayAI/ online, close and reopen the tab if necessary, and confirm **V4.0** beside the Fairway AI logo. Reload once more if an older service worker still controls the page. Do not clear site data.
4. On the same device/browser where Kloof was already loaded, open Courses > Kloof Country Club > **Export map data**. Send the downloaded `kloof-mapping-diagnostic.json` or `kloof-osm-pack.json` to the developer. This exports course geometry only, not the golfer's profile, rounds or current GPS.
5. If the exported file is the diagnostic, it contains the saved parsed geometry, not original OSM features. To obtain the original source, use **Refresh mapping**, then **Export map data** again. Send the resulting `kloof-osm-pack.json`. If refresh fails, the diagnostic remains useful. No GolfCore API key is needed.
6. Play > Start round: Illustrated is now the default after upgrading. Check the live view and GPS when near the course. Save offline from the course card. Satellite imagery remains optional and needs a permitted source. No aerial imagery is shipped.

## What changed
- Upgrades force the illustrated mode once, rather than retaining a saved street-map setting. The new V4.0 label identifies the deployed version.
- Rich textured turf, layered shaded shapes, distance strip, hole navigation, green zoom, and bottom stroke/strategy bar are generated from real geometry. No fictional trees, water, fairways, or green coordinates are inserted. This is not a photorealistic reproduction of the concept art.
- The live distance display is hidden when the GPS is over 2 km from the selected hole/course anchor or the reading is stale, rather than presenting a 500 km value as a playing distance. GPS measurements still depend on phone accuracy.
- Existing saved geometry is reused without a network fetch; Refresh mapping is explicit. Raw OSM exports and per-hole diagnostics support creation of shared course packs.
- An explicitly numbered nearby green can resolve competing candidates if the number is unique and direction is supported. Conflicting/ambiguous or missing geometry remains unassigned. This has not been validated against the actual two missing Kloof greens.
- App shell updated to include local texture and use a new cache, without clearing browser data. Offline behavior still needs physical-device testing.

## Tests and remaining blocker
175 original tests, 9 V3 mapping tests, 4 new green association tests, projection checks and an inline Chromium interaction test passed. The latter used a synthetic hole, not Kloof. No successful live download from the development environment: DNS/network restrictions prevented accessing OSM. Your screenshot reported 18 hole lines, 16 attached greens, 19 green polygons, 58 hazards and 15 fairways. This is browser-reported unverified geometry, not proof of complete mapping. The raw pack must be obtained before it can be bundled and reviewed for everyone. No synthetic Kloof data is included. A shared pack is not yet shipped. Attribution: © OpenStreetMap contributors, ODbL, https://www.openstreetmap.org/copyright.
