# South African course coverage report

**Status: geometry coverage NOT YET MEASURED.** I could not reach OpenStreetMap's servers from my environment, so I cannot give you honest per-province geometry numbers, and I will not guess them.

## What is known (verified)
| Measure | Number | Source |
|---|---|---|
| South African courses on GolfCore's directory | 462 | golfcore.org directory page |
| of which 18-hole | 350 | same |
| of which have a scorecard | 453 | same |
| GolfCore "course maps" advertised | 414 | same (proprietary, **not usable**, not counted as geometry) |
| GolfCore "green maps" advertised | 26 | same (proprietary, **not usable**) |

## What is not known
Courses with complete, partial, boundary-only or no OpenStreetMap geometry; holes mapped per course; any province split of geometry.

## How to produce the real report (about an hour, on your own computer, free)
1. Install Node.js (version 18 or newer) from nodejs.org.
2. In the project folder: `node mapping/fetch-golfcore.js` (about 3 GolfCore requests; set `GOLFCORE_KEY` in your terminal first if GolfCore requires a key).
3. `node mapping/fetch-osm.js` (9 requests, one per province box).
4. `node mapping/fetch-osm.js --features` (one request per named course, about 6 seconds apart, roughly 45 minutes; safe to stop and restart).
5. `node mapping/coverage.js`: writes `reports/za-coverage.md`, `.csv` and `.json` with totals, a per-province table, and holes mapped per course.
6. `node mapping/sample-run.js` for the four sample courses; it writes review files into `reports/sample/`.

The report separates five tiers: complete, partial, boundary only, scorecard but no geometry, and nothing. It labels a course "complete" only when every scorecard hole has a mapped line and a reliably attached green plus a boundary, and it never counts GolfCore's own maps. Courses whose OpenStreetMap features you have not downloaded are reported as such, not as "unmapped".

The tools were tested against a local simulated server with synthetic courses (see README), not against the real services.
