# Fairway AI: free golf caddie prototype

A website that runs in your phone's browser. No server, no subscription, no credit card.
It uses: MapLibre (map engine, included in `vendor/`), OpenFreeMap (free map pictures), OpenStreetMap (free course data), GolfCore (free course directory and scorecards) and your phone's GPS.

---

## 1. Put it on the internet with GitHub Pages (about 10 minutes)

**First time**

1. Make a free account at https://github.com.
2. Click the **+** at the top right, then **New repository**. Name it `fairway-ai`. Choose **Public**. Click **Create repository**.
3. Click **uploading an existing file**.
4. On your computer, unzip the project. Open the folder and select **everything inside** (`index.html`, `golf-core.js`, `README.md`, `tests.js`, and the `vendor` folder). Drag it all onto the GitHub page. Wait until every file shows as uploaded. The `vendor` folder must keep its 3 files.
5. Scroll down and click **Commit changes**.
6. Click **Settings**, then **Pages** (left menu). Under "Build and deployment" choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
7. Wait 1 to 3 minutes and refresh. Your address appears: `https://YOUR-NAME.github.io/fairway-ai/`. Open it on your phone in **Chrome**.

**Updating later (you already have the repository)**

1. Open your repository on github.com, click **Add file**, then **Upload files**.
2. Drag in the new files. Files with the same name replace the old ones.
3. Click **Commit changes**, wait 1 to 3 minutes, then on your phone reload the page. If you still see the old version, close the tab and reopen it, or clear the site's data in Chrome settings only as a last resort (see Troubleshooting).

**Never upload your GolfCore API key or any file containing it.** The key only ever goes into Cloudflare (section 2). The `worker` folder in this project contains no key and is safe to upload.

---

## 2. GolfCore access and the free Cloudflare Worker (keeps your key safe)

GolfCore gives free course names, locations and scorecards.

* **Until 4 December 2026** the app can talk to GolfCore directly with no key. You do not need to do anything yet.
* **From 4 December 2026** GolfCore requires an API key, and GolfCore says a key must stay on a server, never in a website or phone app. So **this app never asks for, stores or sends a key.** Instead you create a tiny free "Worker" on Cloudflare that holds the key as a secret, and the app talks to your Worker.

**What you need:** a free Cloudflare account and a free GolfCore key. Use only free plans. Do not click any "Upgrade" or "Paid plan" button, and if anything asks for a card, stop.

**Step A: get a free GolfCore key**
1. Go to https://platform.golfcore.app and sign in.
2. Create an API key (the Free plan is set up automatically: 500 requests a month, then it simply stops; it cannot bill you). Copy it somewhere private for the next few minutes. **Never** paste it into GitHub or into Fairway AI.

**Step B: create the Worker (no tools to install)**
1. Sign up or sign in at https://dash.cloudflare.com.
2. Left menu: **Workers & Pages**, then **Create**. Choose the **Hello world** template, name it `fairway-golfcore-proxy`, click **Deploy**.
3. On the Worker page click **Edit code**. Delete everything in the editor. Open the file `worker/worker.js` from this project, copy all of it, paste it in, then click **Deploy**.
4. Open the Worker's **Settings**, then **Variables and Secrets**, then **Add**:
   * Type **Secret**, name `GOLFCORE_KEY`, value: your GolfCore key.
   * Type **Text**, name `ALLOWED_ORIGIN`, value: your website address **without the folder part**. If your app is at `https://yourname.github.io/fairway-ai/` then enter `https://yourname.github.io`.
   * Click **Deploy**.
5. Copy your Worker's address from the Worker page. It ends in `.workers.dev`.
6. Check it is alive: open that address followed by `/v1/status` in a browser tab. Seeing `{"error":"origin_not_allowed"}` is **correct** (it means the Worker is running and is refusing strangers).

**Step C: tell the app**
1. In Fairway AI open **Settings**, find **GolfCore access**, paste the Worker address, tap **Save Worker address**.
2. Tap **Test connections** in Diagnostics. "GolfCore status reachable through your Worker" means it works. (I could not test the real Worker or GolfCore myself, so this first test matters.)

**Limits and safety**
* Cloudflare's free Worker allows **100,000 requests a day** (resets at 00:00 UTC). If that is reached Cloudflare blocks the Worker and GolfCore loading fails until the reset. The app tells you. It does not switch to anything paid.
* GolfCore's free key stops at **500 requests a month**. The app saves everything for 30 days to save requests.
* Your Worker address is not secret. Someone who learns it could use up your free GolfCore allowance, but could not see your key. If that happens, create a new key at GolfCore and update the secret in Cloudflare.
* The key is only in Cloudflare. It is not in GitHub, not in the app, not in your phone's storage and not in exports. If an earlier version saved a key on your phone, this version deletes it on first load.
* To remove everything: delete the Worker in Cloudflare and revoke the key at GolfCore.

## 3. Load the South African course list

1. Tap **Courses**.
2. Tap **Load South Africa** under "GolfCore directory". It uses about 3 of your 500 monthly requests and is saved on your phone for 30 days. **Refresh** downloads it again.
3. Optional but recommended: under "OpenStreetMap province" pick your province and tap **Load**. This finds courses and their map locations. The map data is what makes hole maps possible.
4. Type part of a course name or town in the search box. Use the province and type filters to narrow it down.

Each course card shows tags: ✓ means it exists, ✗ means it does not. **A course location or a GolfCore "course map" is not a GPS hole map.** Only the tags "Hole lines", "Greens", "Hazards" and "Own survey" describe real map data in this app.

---

## 4. Choose a course, layout and tee

1. On the course card tap **Select**.
2. If it has a GolfCore card, tap **Scorecard** (1 request). Choose the **Layout** (for example East or West) and your **Tee**. Distances show in metres.
3. Missing information stays empty or is clearly flagged. If par is missing for a hole you will see a warning, a `?` in place of the par, and that hole is not counted toward score to par or Stableford points.
4. Optional: tap **OSM hole data** to load map features from OpenStreetMap for that course.

Royal Johannesburg East and West are kept as separate courses or layouts.

---

## 5. Using GPS and the map

1. Start a round (**Home**, then **Start round**) or open **Play**.
2. Tap **Start GPS** and choose **Allow** when Chrome asks. The map shows a dot at your position and a circle for the accuracy.
3. Distances to the front, middle and back of the green appear only when reliable green points exist for that hole. Mapped bunkers and water within 250 m are listed, but they are not tied to a hole.
4. Tap the map to set a target and see its distance. **Centre on me** follows you; **Fit hole** zooms to the hole.
5. GPS stops when you finish the round or tap **Stop**.

Poor GPS (accuracy worse than 50 m) is flagged: distances may be that far off. Stand in the open and wait.

---

## 6. Record your own GPS course survey

This gives real green and tee positions for your own course, for free.

1. Go to **Play**, select the hole, and **Start GPS**. Wait until accuracy is **15 m or better** (the smaller the better).
2. Stand on the spot and tap **Tee**, **Green front**, **Green middle** or **Green back**.
3. The app uses your best GPS reading from the last 10 seconds. If it is worse than 15 m it asks you to confirm and marks the point "poor accuracy". Above 50 m it refuses.
4. The table under the buttons shows each point with its accuracy and date. Tap ✕ to delete one and record it again.
5. Surveyed points are stored separately. Refreshing GolfCore or OpenStreetMap data never overwrites them. If you survey any green point on a hole, only your surveyed points are used for that hole's green (they are not mixed with map-derived ones).

---

## 7. Building course maps remotely (desktop tools, optional)

You cannot visit every course, so Fairway AI now has a pipeline that finds missing geometry from data and from your computer. **It never labels anything verified by itself.** Read `docs/IMAGERY_AND_LICENCES.md` first.

**What it does (all free, no aerial imagery needed)**
1. Downloads South African golf data from OpenStreetMap and GolfCore (`mapping/fetch-golfcore.js`, `mapping/fetch-osm.js`).
2. Keeps only features that lie wholly inside the right course boundary and touch no neighbouring course.
3. Where fairways, tees and greens are mapped but hole lines are not, it **proposes** hole lines, tees and greens (status `ai_proposed`), and lists the evidence for each.
4. Checks every proposed or existing line against the scorecard using the length of the **playing line**, not the straight-line distance (a dogleg is longer than the straight line). Holes whose yardages are too alike to tell apart are left **unnumbered** for a person.
5. Writes review files and a coverage report by province (`mapping/coverage.js`, `mapping/sample-run.js`; see `docs/COVERAGE_REPORT.md` for the exact commands).

**The four labels** (shown in the review tool and the app)
* **Human verified geometry**: a person clicked Accept. Only this is imported into the app.
* **Existing verified geometry**: OpenStreetMap geometry that passed every automatic check (boundary, direction, scorecard yardage). It is **not** human reviewed.
* **AI proposed geometry**: machine-generated, unreviewed. Never used for distances.
* **Missing geometry**: nothing found or proposed. (I also use "Existing geometry, not cross-checked" for OpenStreetMap data that failed or lacked a check, so it is never overstated.)

**Review it from your desk**
1. Open `review/index.html` on your website (for example `https://yourname.github.io/fairway-ai/review/`). Click **Load synthetic demo** to learn the tool; the demo is a made-up course in the Atlantic Ocean, clearly marked.
2. Load a file from `reports/sample/`, type your name, and click a hole. Use **Accept**, **Reject** or **Reset**. Changing a hole number cancels an acceptance. To fix a shape, use **Correct in iD** (OpenStreetMap's editor, which has Esri imagery built in) or JOSM, trace, and upload to OpenStreetMap; the pipeline picks it up on the next run.
3. Click **Accepted only (for the app)**. In Fairway AI open **Settings, Reviewed geometry** and import that file. Priority for a hole: your GPS survey, then human-verified geometry, then unverified OpenStreetMap data.
4. The review page can show aerial imagery only if you paste a tile address **you are licensed to use**; it is off by default.

**Automatic image segmentation** (`mapping/cv`, optional SAM 2 scaffold) is included but **must not be run on Esri or unconfirmed NGI imagery** until you have written permission. Draft emails are in `docs/drafts`. The colour-rule step is tested only on a synthetic image; the SAM 2 script is untested.

## 8. Troubleshooting

| Problem | What to do |
|---|---|
| Map is grey or blank | Settings, Diagnostics, **Test connections**. If the basemap test fails, check mobile data or Wi-Fi and reload. |
| "Location permission denied" | Chrome: tap the padlock beside the address, Permissions, Location, **Allow**, then **Retry GPS**. Also check Android location is on. |
| GPS accuracy is poor | Go outside, away from buildings and trees, wait 30 seconds. |
| "GolfCore now requires an API key" | The 4 December 2026 cut-off has passed. Set up the Worker (section 2). |
| "GolfCore rejected the key stored in your Worker" | The key in Cloudflare is wrong or revoked. Edit the `GOLFCORE_KEY` secret in the Worker's Settings. |
| "Your Worker refused this website address" | The `ALLOWED_ORIGIN` text in the Worker must be exactly your site, for example `https://yourname.github.io`, no path and no spaces. |
| "Your Worker is missing its GOLFCORE_KEY secret or ALLOWED_ORIGIN" | Add both in the Worker's Settings, Variables and Secrets, then Deploy. |
| "Blocked with no details ... Cloudflare free daily limit" | The free Worker limit may be reached. Try again after 00:00 UTC. |
| "Free monthly allowance is used up" | Wait until the 1st of the month (UTC). The app stops asking so you do not waste it. |
| "Too many requests per minute" | Wait a minute and try again. |
| "Could not reach GolfCore" | You are offline, or the browser blocked the request. Try mobile data. If it keeps failing with a key set, tell me what Diagnostics says. |
| OpenStreetMap province will not load | The free server is busy. The app retries by itself; wait a few minutes and tap Load again. |
| "No golf features could be safely linked" | OpenStreetMap has no usable hole data for that course. Use the GPS survey, or add the course to openstreetmap.org. |
| Many features left out | Normal near other courses. The app excludes anything that might belong to a neighbouring course. |
| Page does not show the new version | Close the tab and reopen it. As a last resort clear the site data, but first use Settings, **Export to box**, copy the text somewhere safe. |
| My data disappeared | Data lives per web address and per browser. The same address and browser keep it. Use Export and Import to move it. |
| GitHub says "404" | Wait a few minutes after enabling Pages, and check the address ends with `/fairway-ai/`. |

---

## 9. Limits and honesty

* **No real South African geometry coverage figures exist yet.** I could not reach OpenStreetMap from my environment, so the pipeline has been tested only on synthetic courses and a local simulated server. Run the steps in `docs/COVERAGE_REPORT.md` to get the real numbers.
* Proposals come from existing OpenStreetMap features, not from imagery. Where fairways, tees or greens are not mapped, nothing is proposed; par 3s without a fairway are not proposed at all.
* Holes of similar length cannot be told apart by yardage alone and are left unnumbered.
* Machine reading of aerial imagery is not cleared legally (see `docs/IMAGERY_AND_LICENCES.md`).

* Everything is free. GolfCore's free plan has a hard stop at 500 requests a month. OpenStreetMap and OpenFreeMap are free public services with fair-use limits.
* OpenStreetMap golf data is volunteer-made and may be missing, partial or wrong. All of it is shown as **unverified**. The app never invents positions.
* GolfCore data is fetched live and kept only in your browser. Do not copy it into the repository.
* GolfCore's own course maps are proprietary and are not used.
* Wind and elevation are still typed in by hand. There is no weather service connection.
* Settings, Diagnostics shows what is working right now. A "FAILED" line means a real failure; the app does not show success messages for failed requests.
* Survey points recorded with the previous version are not carried into the new survey store.
* Hole lines whose direction cannot be confirmed (no nearby green or tee outline to prove which end is which) are drawn dashed grey and give **no tee and no green**. Use the GPS survey for those holes.
* A feature is used only if its whole outline lies inside the right course boundary and touches no neighbouring course. This leaves some real features out on purpose.
* GolfCore par, stroke index and yardage are used exactly as recorded for the chosen tee. Missing values stay empty. A hole with **unknown par** shows `?` and is **left out of score to par, Stableford points, par totals and birdie, par and bogey counts** (its strokes, putts and penalties still count, and the scorecard says how many holes were left out). No placeholder par is ever used. The reference card is used only if you choose "Layout reference card" in the tee list. The Kloof starter scorecard uses its genuine par values (par 70) and is unaffected.

## 10. Tests

`node tests.js` (needs Node.js) runs 175 automated checks: neighbouring courses, boundary crossings, missing boundaries, hole direction, wrongly associated greens, tee-specific scorecards, scoring with unknown par, layouts, hole proposals, playing-line checks, coverage tiers, the review import, the pipeline scripts against a local simulated server, GPS accuracy rules, survey persistence, GolfCore error and rate-limit handling, and the Cloudflare Worker's logic, all against simulated servers. They do not contact the real GolfCore, OpenStreetMap, Cloudflare or any phone.

## 11. Files

* `index.html`: the app.
* `golf-core.js`: geometry, merging, survey and GolfCore request logic (no screen code).
* `tests.js`: automated tests.
* `mapping/`: command-line tools that run on your computer (downloaders, coverage report, hole proposals, optional imagery scripts). `mapping/data/` is git-ignored: **never commit GolfCore data**.
* `review/index.html`: desktop review tool. `review/sample/` holds a synthetic demo.
* `docs/`: data sources, imagery licences, coverage report and draft permission emails. `reports/` is where generated reports go.
* `worker/worker.js`: the Cloudflare Worker code to paste into Cloudflare (no key inside). `worker/wrangler.toml` and `worker/package.json` are only for the optional command-line route.
* `vendor/`: MapLibre GL JS 4.7.1 (BSD-3 licence) kept locally.
* `.nojekyll`: tells GitHub Pages to serve files as they are.

Credits: map data © OpenStreetMap contributors (ODbL); tiles by OpenFreeMap / OpenMapTiles; course directory and scorecards from GolfCore (www.golfcore.org), each linked from its course card.
