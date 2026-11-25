# Fairway AI (free prototype)

A static website: no server, no paid services, no API keys. Map: MapLibre GL JS (bundled in `vendor/`) with free OpenFreeMap tiles. Course data: OpenStreetMap via the public Overpass API. Location: your phone's GPS.

## Put it online (GitHub Pages, free) — about 10 minutes

1. Create a free account at https://github.com (skip if you have one).
2. Click **+** (top right) → **New repository**. Name it `fairway-ai`. Choose **Public**. Tick nothing else. Click **Create repository**.
3. On the new page click **uploading an existing file**.
4. Unzip this project on your computer. Open the unzipped folder, select **everything inside it** (`index.html`, `golf-core.js`, `README.md`, `tests.js`, the `vendor` folder, and `.nojekyll` if your system shows hidden files) and drag it all into the GitHub page. Wait for the uploads to finish. The `vendor` folder must keep its two files inside (`maplibre-gl.js`, `maplibre-gl.css`).
5. Scroll down, click **Commit changes**.
6. Go to **Settings** → **Pages** (left menu). Under **Build and deployment** set **Source: Deploy from a branch**, **Branch: main**, folder **/ (root)**, click **Save**.
7. Wait 1–3 minutes, refresh. The page shows your link: `https://YOUR-USERNAME.github.io/fairway-ai/`. It is HTTPS, which phone GPS needs.

## Test on your Android phone

1. Open the link in **Chrome**.
2. **Settings → Diagnostics → Test connections.** Note the results.
3. **Courses** → pick your province → **Load**. Search for your course. Tap **Select course**, then **Fetch OSM hole data** and read the message.
4. **Home → Start round** (or **Play**). Allow location when Chrome asks. If you denied it: tap the padlock beside the address → Permissions → Location → Allow, then press **Retry GPS**.
5. Check that the map shows real streets/terrain, a blue dot at your position and accuracy shown in metres.
6. Open **Settings → Diagnostics** again and send me what it says.

## Moving your old data
Browsers store data per web address, so the preview's data will not appear. In the old preview: Settings → Back up → **Export to box**, copy the text. Here: paste it, **Import from box**.

## Limits you should know
- Free public services: Overpass and OpenFreeMap have fair-use limits. The app downloads one province at a time, caches it for 30 days and retries politely. There is no satellite view (OpenFreeMap has none).
- OpenStreetMap golf detail varies by course. A course location or boundary is **not** a hole map. Only `golf=hole` lines with a numeric ref count as hole centrelines. A green is attached to a hole only if exactly one plausible green outline ends within 40 m of the line end; otherwise no front/middle/back is shown. Bunkers and water are shown on the map and as "nearby, not tied to a hole". All of it is marked unverified.
- Province search works from regional downloads (rectangles, so border courses may appear in a neighbour). Town search matches only mapped town tags.
- Scorecard par and distances are real only for Kloof (preliminary seed). Other courses get par from OSM only if all 18 holes are tagged; otherwise a placeholder par 4 with a warning.
- Wind, temperature and elevation are still typed in by hand. Weather integration is not built.

## Tests
`node tests.js` runs the geometry tests (16 checks). Licences: MapLibre GL JS is BSD-3 (`vendor/LICENSE.txt`); map data © OpenStreetMap contributors (ODbL); tiles by OpenFreeMap / OpenMapTiles.
