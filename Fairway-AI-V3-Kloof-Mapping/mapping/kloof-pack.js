#!/usr/bin/env node
// Fetch open OSM geometry only. No GolfCore key or proprietary data required.
const fs=require('fs'),path=require('path');
const {C,overpass}=require('./lib');
(async()=>{
 const c=C.KLOOF_OSM, j=await overpass(C.courseQuery(c));
 const r=C.validateOsmPack(j,c), geo=C.buildGeo(r.elements,c);
 const dir=path.join(__dirname,'..','course-packs');fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(path.join(dir,'kloof.json'),JSON.stringify({elements:r.elements,source:'OpenStreetMap contributors, ODbL',fetched:new Date().toISOString()}));
 const report={course:c.name,osm:c.osm,features:r.elements.length,holes:geo.nh,greens:geo.ng,fairways:geo.geo.fairways.length,hazards:geo.geo.hazards.length,boundary:geo.geo.hasBoundary,excluded:geo.excluded,missing:Array.from({length:18},(_,i)=>i+1).filter(i=>!geo.geo.holes[i]?.green),notes:geo.notes};
 fs.writeFileSync(path.join(dir,'kloof-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error('Kloof download FAILED:',e.message);process.exitCode=1});
