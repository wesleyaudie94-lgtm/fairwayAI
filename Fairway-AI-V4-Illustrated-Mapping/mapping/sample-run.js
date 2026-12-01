#!/usr/bin/env node
// Runs the proposal pipeline on sample courses (default: Kloof, Randpark, Royal Johannesburg East and West) and writes review GeoJSON files.
// Needs: node mapping/fetch-osm.js and node mapping/fetch-osm.js --features --only "Kloof,Randpark,Royal Johannesburg" first, and mapping/data/gc-courses.json.
// Scorecards are fetched live from GolfCore (1 request per course, from your free allowance) and used only to check yardages.
const fs = require('fs'), path = require('path');
const { C, DATA, readJSON, slug, yardsByHole, toGeoJSON } = require('./lib.js');
const SAMPLE = [['Kloof Country Club', 'kloof-country-club'], ['Randpark Golf Club', 'randpark-golf-club'], ['Royal Johannesburg East', 'east-championship-course'], ['Royal Johannesburg West', 'west-course']];
(async () => {
  const gc = readJSON(path.join(DATA, 'gc-courses.json'), { courses: [] }).courses, osm = Object.values(readJSON(path.join(DATA, 'osm-courses.json'), { courses: {} }).courses);
  const outDir = path.join(__dirname, '..', 'reports', 'sample'); fs.mkdirSync(outDir, { recursive: true });
  const base = process.env.GOLFCORE_BASE || 'https://api.golfcore.org/v1', key = process.env.GOLFCORE_KEY || '';
  let md = '# Sample run\n\nStatuses other than human_verified are NOT verified.\n\n| Course | OSM record | GolfCore record | Boundary | Hole lines | Greens attached | Hazards | AI proposals | Numbered | Missing |\n|---|---|---|---|---|---|---|---|---|---|\n';
  for (const [label, gslug] of SAMPLE) {
    const g = gc.find(x => x.slug === gslug), toks = C.normName(label).split(' ');
    const o = osm.find(c => c.name && toks.every(t => C.normName(c.name).includes(t)) ) || osm.find(c => g && c.name && C.sameCourse({ name: c.name, lat: c.lat, lng: c.lng }, g));
    const f = o && path.join(DATA, 'osm', o.id.replace('/', '-') + '.json'), j = f && readJSON(f, null);
    let layout = null;
    if (g) { try { const r = await C.gcRequest(fetch, `${base}/courses/${g.slug}`, key, {}); layout = (r.json.layouts || [])[0] || null; } catch (e) { console.log(`${label}: scorecard not fetched (${e.message})`); } }
    const yb = layout ? yardsByHole(layout) : null;
    if (!j) { md += `| ${label} | ${o ? 'found, features NOT downloaded' : 'not found in downloaded list'} | ${g ? 'yes' : 'no'} | - | - | - | - | - | - | - |\n`; continue; }
    const r = C.buildGeo(j.elements, o), pr = C.proposeHoles(r.geo), asg = yb ? C.assignHoles(pr.map(p => p.line), yb, { skip: Object.keys(r.geo.holes).map(Number) }) : null;
    const gj = toGeoJSON({ id: o.id, name: label }, r.geo, { proposals: pr, assign: asg, yardsByHole: yb, holes: (g && g.hole_count) || 18 });
    fs.writeFileSync(path.join(outDir, slug(label) + '.geojson'), JSON.stringify(gj));
    md += `| ${label} | ${o.id} | ${g ? g.slug : 'no'} | ${r.geo.hasBoundary ? 'yes' : 'no'} | ${r.nh} | ${r.ng} | ${r.geo.hazards.length} | ${pr.length} | ${asg ? asg.filter(a => a.hole).length : 'no card'} | ${gj.features.filter(x => x.properties.status === 'missing').length} |\n`;
  }
  fs.writeFileSync(path.join(outDir, 'sample-run.md'), md); console.log(md);
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
