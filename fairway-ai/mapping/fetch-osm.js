#!/usr/bin/env node
// Phase 1 (default): list named golf courses per province box into mapping/data/osm-courses.json (9 polite requests).
// Phase 2 (--features [--only "Kloof,Randpark"]): download golf features around each course into mapping/data/osm/<id>.json (1 request per course, throttled, resumable).
const fs = require('fs'), path = require('path');
const { C, DATA, REG, sleep, readJSON, writeJSON, overpass } = require('./lib.js');
const args = process.argv.slice(2), has = f => args.includes(f), val = f => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };
(async () => {
  const listFile = path.join(DATA, 'osm-courses.json');
  if (!has('--features')) {
    const out = readJSON(listFile, { courses: {} });
    for (const [name, b] of Object.entries(REG)) {
      process.stdout.write(`Province box ${name}: `);
      const j = await overpass(`[out:json][timeout:90];nwr["leisure"="golf_course"](${b.join(',')});out center tags;`);
      let n = 0;
      j.elements.forEach(e => {
        const t = e.tags || {}, la = e.lat || (e.center && e.center.lat), ln = e.lon || (e.center && e.center.lon);
        if (la == null) return; const id = e.type + '/' + e.id;
        const c = out.courses[id] = out.courses[id] || { id, osm: id, name: t.name || null, lat: la, lng: ln, tags: { access: t.access, disused: t.disused, abandoned: t['abandoned:leisure'], holes: t.holes, 'addr:state': t['addr:state'], 'addr:city': t['addr:city'] }, boxes: [] };
        if (!c.boxes.includes(name)) c.boxes.push(name); n++;
      });
      console.log(n + ' found'); await sleep(+(process.env.DELAY_MS || 5000));
    }
    out.fetched = new Date().toISOString(); writeJSON(listFile, out);
    console.log('Saved', Object.keys(out.courses).length, 'OSM golf course records (named or not). Boundary boxes overlap, so a border course can appear in two boxes.');
    return;
  }
  const list = readJSON(listFile, null); if (!list) throw new Error('Run without --features first.');
  const only = (val('--only') || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const todo = Object.values(list.courses).filter(c => c.name && (!only.length || only.some(o => c.name.toLowerCase().includes(o))));
  let k = 0;
  for (const c of todo) {
    const f = path.join(DATA, 'osm', c.id.replace('/', '-') + '.json'); k++;
    if (fs.existsSync(f) && !has('--refresh')) { continue; }
    process.stdout.write(`[${k}/${todo.length}] ${c.name}: `);
    try {
      const [ty, id] = c.osm.split('/');
      const j = await overpass(`[out:json][timeout:90];(${ty}(${id});nwr["leisure"="golf_course"](around:3000,${c.lat},${c.lng});nwr["golf"](around:2500,${c.lat},${c.lng}););out geom tags;`);
      writeJSON(f, { fetched: new Date().toISOString(), course: c, elements: j.elements }); console.log(j.elements.length + ' elements');
    } catch (e) { console.log('FAILED ' + e.message + ' (will retry next run)'); }
    await sleep(+(process.env.DELAY_MS || 6000));
  }
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
