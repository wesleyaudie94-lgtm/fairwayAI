# Fairway AI V3 — Kloof mapping reliability build

## What is and is not complete

This build preserves the V2 GPS, scorecard, club bag and offline shell. It moves the illustrated interface toward the approved reference: dark controls, compact hole selection, large hole canvas, front/centre/back distances and a strategy button. The reference was an aspirational illustration, not an actual course. Only mapped shapes are drawn. It is not yet a photorealistic renderer, a completed Kloof map, or a conversational AI service.

Kloof is seeded using the public OSM way 19982362 and approximate centre (-29.79818, 30.82726) as listed at https://mapcarta.com/W19982362. That centre is used for searching, never as a green or tee. Live OSM data could not be downloaded in the development environment; coverage remains unknown. No synthetic course coordinates are shipped in course-packs/.

## Deploy to GitHub Pages

1. Before updating, open your existing app's Settings and export a backup of your existing saved profile/rounds. Do not clear site data.
2. Extract the V3 ZIP. Open https://github.com/wesleyaudie94-lgtm/fairwayAI and choose Add file > Upload files. Upload the contents of the extracted folder (not the ZIP itself), replacing matching files. The index.html must remain at the same level as the existing index.html. Keep directory paths intact. Make sure `.nojekyll` remains present. The optional `.github/workflows` file is addressed below.
3. Commit changes on the existing Pages deployment branch. In Settings > Pages, check the existing deployment configuration. Once the deployment succeeds, visit https://wesleyaudie94-lgtm.github.io/fairwayAI/ and reload online. If the old UI persists, close the tab and reopen; avoid erasing storage. Back up before any cache/storage troubleshooting.
4. Open Courses, find Kloof Country Club and select it. Click **Load hole map**. No province download or GolfCore key is needed for this test. The app tries a hosted Kloof pack, then public Overpass endpoints.
5. Copy the resulting status text: numbered hole lines, greens, fairways, hazards and excluded features. Go to Play, start a round, and inspect the illustrated view. If only some features exist, the app shows a course overview with no invented green distances for missing holes.
6. Once geometry is stored, use Courses > Save offline. Check the illustrated view in airplane mode; satellite and new map downloads need internet. Device storage can be cleared by the browser.

## If the live browser download fails

### Option A — GitHub Actions (no Node installation on your computer)

The optional workflow file is `.github/workflows/kloof-mapping.yml`. If GitHub's upload interface didn't include the hidden folder, create that exact path via Add file > Create new file and paste the YAML from the extracted ZIP. Commit it. Under Actions, select **Fetch Kloof golf geometry** > Run workflow. GitHub-hosted runner availability and external Overpass service availability are not guaranteed. The workflow has read-only repository permission and does not modify the website.

When the run succeeds, open it and download the `kloof-course-pack` artifact. Extract its `kloof.json` and `kloof-report.json`. Upload them to the `course-packs/` folder in your repository, replacing old files if present. After Pages redeploys, use Load hole map again. Send the report file to the developer. If the workflow fails, send the error log. No GolfCore key required.

### Option B — desktop import

In Courses, select Kloof. Expand **Course geometry import / fallback**, click Download OSM query, then open Overpass Turbo. Paste the text query, run it, and export raw data (JSON), not GeoJSON. Import that JSON using the file picker. The app rejects a response without the selected course's OSM identifier or a timeout remark. The status then reports which features were linked. Alternatively, on a computer with Node 18+, run `node mapping/kloof-pack.js` from the project root. Copy the two output files to the repository's course-packs directory.

## Other changes

- Use distance to polygon edges for proximity checks and hazard distances.
- Join split relation outer-ring ways when they form exactly one closed ring; reject disjoint/ambiguous rings and relations with inner rings (conservative). Single-ring relation golf polygons are recognised.
- Preserve the last saved geometry when a fetch fails or returns no usable playing features.
- Keep green-to-hole association in review exports where it is unambiguous.
- Preserve existing verified/survey rules. No automatic acceptance of machine proposals.
- Course switching clears the previous target. Unidentified holes can show mapped course overview rather than an empty green canvas.
- Actual tree locations, elevation, and other course features not present in the source are not invented.

## Tests run in development environment

- `node tests.js` — 175/175 passed.
- `node tests-mapping-v3.js` — 9/9 passed (synthetic fixtures).
- `node tests-hole-view.js` — passed.
- JS syntax checks — passed.
- Chromium inline test — passed using synthetic geometry, in-memory storage and no external map library: course seed, raw import, GPS distance, polygon rendering, target selection, missing-hole overview, caddie navigation. Not a real phone, live network, service worker, or satellite test.

OpenStreetMap data © OpenStreetMap contributors (ODbL): https://www.openstreetmap.org/copyright. GolfCore integration remains separate; follow README section 2 to keep the key secret. Live GolfCore access is not necessary for the mapping pilot.
