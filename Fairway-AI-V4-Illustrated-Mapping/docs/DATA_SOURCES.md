# Course geometry sources: what each one can really provide

Written 1 December 2026. "Verified" means I read the source's own page in this session. "Not verified" means I could not, and you should check before relying on it.

| Source | Directory | Boundaries | Hole lines | Greens, tees, fairways, bunkers, water | Licence | Access and limits | Status of my knowledge |
|---|---|---|---|---|---|---|---|
| **OpenStreetMap** | Yes (`leisure=golf_course`) | Where a volunteer mapped it | `golf=hole` lines with `ref` (hole number) where mapped | `golf=green, tee, fairway, bunker, water_hazard, lateral_water_hazard` where mapped | ODbL: free, credit "© OpenStreetMap contributors", share-alike for databases you publish | Public Overpass servers: free, fair use, can return 429. Your own copy of data (planet extract) is also allowed | The tags and licence are standard and well documented. **I could not measure South African completeness**: my environment cannot reach Overpass. Run `mapping/fetch-osm.js` to measure it |
| **GolfCore** (free API) | Yes, 462 SA courses on its directory page | No | No | No. Green coordinates and shapes are a paid product | Free plan: use inside your own app, cache for it, do not redistribute, credit and link | 500 requests a month, 10 a minute; key mandatory from 4 Dec 2026 | Verified from its docs, terms and directory page. The 414 "course maps" and 26 "green maps" it advertises are its own proprietary drawings. They are **not** geometry you can use |
| **OpenGC** (opengc.net) | Its home page describes an open golf course database with free scorecards | Not advertised | Not advertised | Not advertised | Not verified | Not verified | I read the home page only. Its API and licence pages could not be fetched by my tools. **Nothing I saw shows hole geometry, so I treat it as a scorecard source until you confirm otherwise** (open its API documentation and licence page yourself) |
| **OpenGolfAPI** (opengolfapi.org, a different project) | Search results describe a US-focused dataset | Unknown | Unknown | Unknown | Not verified | Not verified | Not relevant to South Africa as far as I could see. Not verified |
| **Esri / NGI / others** | Imagery, not vector data | See `IMAGERY_AND_LICENCES.md` | | | | | |

**Bottom line:** no free database I could verify supplies ready-made South African hole geometry. The only open vector source is OpenStreetMap, and it is only as complete as volunteers have made it. A scalable plan therefore has to **add** geometry to OpenStreetMap (where everyone, including Fairway AI, benefits) rather than hope another database has it.

## What I did and did not find about coverage
* Real, verified numbers: GolfCore lists **462** South African courses: 350 with 18 holes, 453 with scorecards. Its directory page groups courses by town, not province.
* Not measured: how many of those have OpenStreetMap boundaries, hole lines, greens or hazards. That is the number that matters, and it needs the tools in `mapping/` run on a computer with internet access.
* The four sample courses (Kloof Country Club, Randpark Golf Club, and Royal Johannesburg's East and West) all appear in GolfCore's directory. Royal Johannesburg is listed as separate "West Course" and "East Championship Course" records; the East record's website link looked unrelated to the club, so check that record by hand before trusting it. I did **not** test whether OpenStreetMap has geometry for any of them.
