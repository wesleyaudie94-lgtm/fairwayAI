#!/usr/bin/env node
// Builds the South African coverage report from files you downloaded: mapping/data/gc-courses.json, osm-courses.json and osm/*.json.
// It only reports what is in those files. Courses without downloaded OSM features are reported as "OSM features not downloaded", never as unmapped or mapped.
const fs = require('fs'), path = require('path');
const { C, DATA, readJSON, slug } = require('./lib.js');
const out = process.argv[2] || path.join(__dirname, '..', 'reports');
function build() {
  const gc = readJSON(path.join(DATA, 'gc-courses.json'), { courses: [] }).courses, osm = Object.values(readJSON(path.join(DATA, 'osm-courses.json'), { courses: {} }).courses);
  const rows = [], used = new Set();
  const feat = c => { const f = path.join(DATA, 'osm', c.id.replace('/', '-') + '.json'); const j = readJSON(f, null); return j ? C.buildGeo(j.elements, c) : null; };
  osm.filter(c => c.name).forEach(o => {
    const g = gc.find(x => C.sameCourse({ name: o.name, lat: o.lat, lng: o.lng }, { name: x.name, lat: x.lat, lng: x.lng }));
    if (g) used.add(g.slug);
    const r = feat(o), geo = r ? r.geo : null, holes = (g && g.hole_count) || (o.tags.holes ? +o.tags.holes : null);
    rows.push(mk(o.name, g, o, geo, !!r, holes));
  });
  gc.filter(g => !used.has(g.slug)).forEach(g => rows.push(mk(g.name, g, null, null, false, g.hole_count)));
  return rows;
}
function mk(name, g, o, geo, fetched, holes) {
  const prov = C.normProv(g && g.region) || C.normProv(o && o.tags['addr:state']) || (o && o.boxes.length === 1 ? o.boxes[0] + ' (approx., from search box)' : null) || 'Unassigned (province not in data)';
  const hasCard = !!(g && g.coverage && g.coverage.scorecard);
  const tier = fetched ? C.coverageTier({ holes: holes || 18, hasCard, geo }) : (hasCard ? 'scorecard_only' : 'none');
  const hs = geo ? Object.values(geo.holes) : [];
  return { name, province: prov, source: [o ? 'OSM' : null, g ? 'GolfCore' : null].filter(Boolean).join('+'), holes, hasCard, osmFeaturesDownloaded: fetched, tier, holesWithLine: hs.filter(h => h.line).length, holesWithGreen: hs.filter(h => h.green).length, boundary: !!(geo && geo.hasBoundary), hazards: geo ? geo.hazards.length : 0, fairways: geo ? geo.fairways.length : 0, golfcoreMapAdvertised: !!(g && g.coverage && g.coverage.traced) };
}
function report(rows) {
  const T = ['complete', 'partial', 'boundary_only', 'scorecard_only', 'none'], L = { complete: 'Complete geometry', partial: 'Partial geometry', boundary_only: 'Boundary only', scorecard_only: 'Scorecard, no geometry', none: 'No usable mapping information' };
  const provs = [...new Set(rows.map(r => r.province))].sort(), cnt = f => rows.filter(f).length;
  const dl = cnt(r => r.osmFeaturesDownloaded);
  let md = `# South African course coverage report\n\nGenerated ${new Date().toISOString().slice(0, 10)} from your downloaded data only.\n\n`;
  md += `* Courses found (OSM + GolfCore, merged): **${rows.length}**\n* OSM golf features downloaded for: **${dl}** courses. For the other ${rows.length - dl} the tier below reflects the scorecard only and says nothing about OSM mapping.\n* "Complete" means every scorecard hole has a mapped line and a reliably attached green plus a boundary. It is NOT human-verified. Verified coverage is counted separately by the review tool.\n* GolfCore advertises its own course maps for ${cnt(r => r.golfcoreMapAdvertised)} of these courses. Those maps are proprietary, are not used here and are NOT counted as geometry.\n\n`;
  md += `## Totals\n\n| Tier | Courses |\n|---|---|\n` + T.map(t => `| ${L[t]} | ${cnt(r => r.tier === t)} |`).join('\n') + '\n\n## By province\n\n| Province | Courses | ' + T.map(t => L[t]).join(' | ') + ' |\n|---|---|' + T.map(() => '---').join('|') + '|\n';
  provs.forEach(p => { const rs = rows.filter(r => r.province === p); md += `| ${p} | ${rs.length} | ` + T.map(t => rs.filter(r => r.tier === t).length).join(' | ') + ' |\n'; });
  md += '\nProvince comes from GolfCore\'s region field, else OSM addr:state, else the search box (approximate). Province boxes overlap, so border courses may be mislabelled.\n';
  const csv = ['name,province,source,holes,scorecard,osm_downloaded,tier,holes_with_line,holes_with_green,boundary,hazards,fairways'].concat(rows.map(r => [JSON.stringify(r.name), JSON.stringify(r.province), r.source, r.holes || '', r.hasCard, r.osmFeaturesDownloaded, r.tier, r.holesWithLine, r.holesWithGreen, r.boundary, r.hazards, r.fairways].join(','))).join('\n');
  return { md, csv };
}
if (require.main === module) {
  const rows = build(); if (!rows.length) { console.error('No data found. Run fetch-golfcore.js and fetch-osm.js first.'); process.exit(1); }
  const r = report(rows); fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'za-coverage.md'), r.md); fs.writeFileSync(path.join(out, 'za-coverage.csv'), r.csv); fs.writeFileSync(path.join(out, 'za-coverage.json'), JSON.stringify(rows, null, 1));
  console.log(r.md.split('\n').slice(0, 14).join('\n')); console.log('\nWritten to', out);
}
module.exports = { build, report, mk };
