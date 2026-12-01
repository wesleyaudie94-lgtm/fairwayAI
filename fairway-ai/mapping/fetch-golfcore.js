#!/usr/bin/env node
// Downloads the South African GolfCore directory (about 3 requests of the free 500 per month) into mapping/data/gc-courses.json.
// Key: set GOLFCORE_KEY in YOUR terminal if GolfCore requires one (after 4 Dec 2026). It is read from the environment only; never written to disk.
// GolfCore terms: use inside your own app, do not redistribute. mapping/data is git-ignored on purpose. Do not commit it.
const { C, DATA, writeJSON } = require('./lib.js'), path = require('path');
(async () => {
  const base = process.env.GOLFCORE_BASE || 'https://api.golfcore.org/v1', key = process.env.GOLFCORE_KEY || '';
  let all = [], o = 0, used = 0;
  for (let p = 0; p < 5; p++) {
    const r = await C.gcRequest(fetch, `${base}/courses?country=za&limit=200&offset=${o}`, key, { onAttempt: () => used++ });
    const a = (r.json && r.json.courses) || []; all = all.concat(a); o += 200;
    if (a.length < 200 || (r.json.total != null && o >= r.json.total)) { if (r.rate.remaining != null) console.log('GolfCore requests left this month:', r.rate.remaining); break; }
  }
  writeJSON(path.join(DATA, 'gc-courses.json'), { fetched: new Date().toISOString(), courses: all });
  console.log(`Saved ${all.length} courses. Requests used: ${used}.`);
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
