const assert=require('node:assert/strict');const {project,valid}=require('./hole-view');
const t=[-29.8,30.8],g=[-29.797,30.801],p=project([t,g],t,g);assert(p);assert(p.point(t)[1]>p.point(g)[1]);assert(Math.abs(p.point(t)[0]-p.point(g)[0])<1e-6);
for(const x of [t,g,[-29.799,30.8005]]){const y=p.inverse(...p.point(x));assert(Math.abs(y[0]-x[0])<1e-9&&Math.abs(y[1]-x[1])<1e-9)}
assert(!valid([91,0]));assert(!valid([0,NaN]));assert.equal(project([],null,null),null);const z=project([t,g],t,g,360,540,2);assert.equal(z.scale,2*p.scale);console.log('Hole projection checks passed (orientation, GPS round-trip, invalid coordinates, empty geometry, zoom).');
