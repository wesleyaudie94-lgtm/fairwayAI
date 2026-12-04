// Copperleaf routes stay on the golfer's device. The public build contains only the importer.
function parseCopperleafRoutes(xml, boundary) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw Error('The file contains invalid KML.');
  const routes = {};
  for (const mark of doc.getElementsByTagNameNS('*', 'Placemark')) {
    const name = mark.getElementsByTagNameNS('*','name')[0]?.textContent.trim();
    const match = /^Hole\s+(\d+)\s+Cent(?:er|re) Line$/i.exec(name || '');
    if (!match) continue;
    const number = Number(match[1]);
    const line = mark.getElementsByTagNameNS('*','LineString')[0];
    const coords = line?.getElementsByTagNameNS('*','coordinates')[0]?.textContent.trim();
    if (!coords || number < 1 || number > 18 || routes[number]) throw Error('Invalid or duplicate numbered route.');
    const points = coords.split(/\s+/).map(pair => {
      const [lng,lat] = pair.split(',');
      if (!lng || !lat) throw Error('Missing route coordinates.');
      return [Number(lat),Number(lng)];
    });
    if (points.length < 2 || points.length > 500 || !points.every(p=>FairwayView.valid(p) && pip(p,boundary)) ||
        hav(points[0],points.at(-1)) < 40) throw Error('Check the coordinates for hole '+number+'.');
    routes[number] = points;
  }
  if (Object.keys(routes).length !== 18) throw Error('This file must contain all 18 numbered Copperleaf centre lines.');
  return routes;
}
async function importCopperleafKml(input) {
  try {
    const file=input.files[0];
    if (!file) return;
    if (file.size>4000000) throw Error('Choose the Copperleaf course KML file.');
    const routes=parseCopperleafRoutes(await file.text(),copperleafReviewMap.boundary);
    localStorage.setItem('fairway-copperleaf-personal-routes-v1', JSON.stringify(routes));
    copperleafRoutes=routes;
    draw();
  } catch(error) {alert(error.message);}
}
let copperleafRoutes={};
try {copperleafRoutes=JSON.parse(localStorage.getItem('fairway-copperleaf-personal-routes-v1'))||{};} catch {}
function copperleafGuess(kind,number) {
  const route=copperleafRoutes[number];
  if(route) return kind==='tee'?route[0]:route.at(-1);
  return (kind==='tee'?copperleafReviewMap.teeGuesses:copperleafReviewMap.guesses)[number];
}
function copperleafImportPanel() {
  if(S.cid!=='copperleaf-the-els-club') return '';
  const count=Object.keys(copperleafRoutes).length;
  return '<details class="c" '+(count?'':'open')+'><summary>Personal Copperleaf map'+(count?' · '+count+' holes':'')+'</summary><p>Choose Copperleaf.kml once on this device. Tee and green suggestions can be confirmed or moved during play. Existing confirmed pins take priority.</p><input type="file" accept=".kml" aria-label="Import Copperleaf KML" onchange="importCopperleafKml(this)"></details>';
}
