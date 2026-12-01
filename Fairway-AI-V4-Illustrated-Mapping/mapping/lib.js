// Shared helpers for the remote mapping tools (Node 18+, no dependencies). Runs on YOUR computer.
const fs = require('fs'), path = require('path');
const C = require('../golf-core.js');
const DATA = process.env.MAPPING_DATA || path.join(__dirname, 'data');
const REG = { 'Western Cape': [-34.9, 17.8, -30.0, 24.3], 'Eastern Cape': [-34.2, 22.7, -30.2, 30.2], 'Northern Cape': [-31.5, 16.4, -24.8, 25.0], 'Free State': [-30.7, 24.1, -26.6, 29.9], 'KwaZulu-Natal': [-31.1, 28.9, -26.8, 32.9], 'Gauteng': [-26.5, 27.4, -25.1, 28.9], 'Mpumalanga': [-27.2, 28.4, -24.0, 32.0], 'Limpopo': [-25.4, 26.4, -22.1, 31.6], 'North West': [-28.2, 22.6, -24.6, 28.1] };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const writeJSON = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o)); };
const OVERPASS = () => (process.env.OVERPASS_URL ? [process.env.OVERPASS_URL] : ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter']);
// Polite Overpass client: retries 429/5xx with backoff, rotates servers, honours Retry-After.
async function overpass(q, log) {
  const urls = OVERPASS(), B = +(process.env.RETRY_BASE_MS || 4000); let last;
  for (let i = 0; i < 5; i++) {
    try {
      const r = await fetch(urls[i % urls.length], { method: 'POST', body: 'data=' + encodeURIComponent(q) });
      if (r.ok) {const j=await r.json();if(j.remark||!Array.isArray(j.elements))throw Error(j.remark||'Invalid Overpass response');return j;}
      last = new Error('HTTP ' + r.status);
      if (![429, 502, 503, 504].includes(r.status)) throw last;
      const ra = +r.headers.get('Retry-After');
      (log || console.log)(`  Overpass busy (${r.status}); waiting`);
      await sleep(ra ? ra * 1000 : B * 2 ** i);
    } catch (e) { if (e === last && !/HTTP (429|50[234])/.test(e.message)) throw e; last = e; await sleep(B * 2 ** i); }
  }
  throw last;
}
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Tee yardages (metres) per hole number from a GolfCore layout. Only values GolfCore actually recorded; nulls stay out.
function yardsByHole(layout) {
  const out = Array.from({ length: 18 }, () => []);
  (layout.tees || []).forEach(t => (t.holes || []).forEach(h => { if (h.yards > 0 && h.position >= 1 && h.position <= 18) out[h.position - 1].push(C.yd2m(h.yards)); }));
  return out;
}
const pt = p => ({ type: 'Point', coordinates: [p[1], p[0]] });
const ln = l => ({ type: 'LineString', coordinates: l.map(p => [p[1], p[0]]) });
const pg = r => ({ type: 'Polygon', coordinates: [r.map(p => [p[1], p[0]])] });
// Build the review-tool GeoJSON. Statuses: existing_verified (OSM geometry that passed ALL automatic cross-checks, NOT human reviewed),
// existing_unchecked (OSM geometry not cross-checked), ai_proposed (machine proposal), human_verified (set only by a person), missing (no geometry).
function toGeoJSON(course, geo, opt) {
  opt = opt || {}; const feats = []; let n = 0; const yb = opt.yardsByHole || null;
  const add = (kind, geom, p) => feats.push({ type: 'Feature', id: 'f' + (++n), geometry: geom, properties: { course: course.id, course_name: course.name, kind, hole: null, status: 'existing_unchecked', source: 'osm', evidence: [], ...p } });
  if (geo) {
    geo.boundary.forEach(r => add('boundary', pg(r), {}));
    geo.fairways.forEach(r => add('fairway', pg(r), {}));
    geo.hazards.forEach(z => add(z.type === 'water' ? 'water' : 'bunker', pg(z.coords), {}));
    geo.greens.forEach(r => {const matches=Object.entries(geo.holes).filter(([k,h])=>h.green?.mid&&C.hav(C.pcen(r),h.green.mid)<0.01);add('green',pg(r),matches.length===1?{hole:+matches[0][0]}:{});});
    Object.keys(geo.holes).forEach(k => {
      const h = geo.holes[k], ok = h.dir === 'confirmed' || h.dir === 'reversed', v = yb ? C.validateHole(h.line, yb[k - 1]) : null;
      const pass = ok && v && v.status === 'match' && !h.lineUnverified;
      add('hole_line', ln(h.line), { hole: +k, status: pass ? 'existing_verified' : 'existing_unchecked', validation: v, dir: h.dir, evidence: [`direction: ${h.dir}`, v ? `playing line ${v.playing} m vs card ${v.range ? v.range.join('-') : 'n/a'} m: ${v.status}` : 'no scorecard yardage to check'] });
      if (ok && h.tee) add('tee', pt(h.tee), { hole: +k, status: pass ? 'existing_verified' : 'existing_unchecked' });
    });
  }
  (opt.proposals || []).forEach((p, i) => {
    const a = opt.assign ? opt.assign[i] : null, v = yb && a && a.suggested ? C.validateHole(p.line, yb[a.suggested - 1]) : null;
    add('hole_line', ln(p.line), { hole: a ? a.hole : null, suggested_hole: a ? a.suggested : null, status: 'ai_proposed', source: p.source, dir: p.dir, evidence: [...p.evidence, ...(a ? [`numbering: ${a.reason}`] : [])], validation: v });
    if (p.dir === 'confirmed' || p.dir === 'reversed') add('tee', pt(p.line[0]), { hole: a ? a.hole : null, status: 'ai_proposed', source: p.source, evidence: p.evidence });
    if (p.greenPoly) add('green', pg(p.greenPoly), { hole: a ? a.hole : null, status: 'ai_proposed', source: p.source, evidence: p.evidence });
  });
  if (opt.holes) for (let h = 1; h <= opt.holes; h++) {
    const has = feats.some(f => f.properties.kind === 'hole_line' && (f.properties.hole === h || f.properties.suggested_hole === h));
    if (!has) feats.push({ type: 'Feature', id: 'm' + h, geometry: null, properties: { course: course.id, course_name: course.name, kind: 'hole_line', hole: h, status: 'missing', source: 'none', evidence: ['no geometry found or proposed'] } });
  }
  return { type: 'FeatureCollection', properties: { course: course.id, course_name: course.name, generated: new Date().toISOString().slice(0, 10), note: 'Statuses other than human_verified are NOT verified. AI-proposed geometry must be reviewed by a person.' }, features: feats };
}
module.exports = { C, DATA, REG, sleep, readJSON, writeJSON, overpass, slug, yardsByHole, toGeoJSON };
