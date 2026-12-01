const assert=require('node:assert/strict'),C=require('./golf-core');
const P=(x,y)=>[-29.8+y/110574,30.8+x/(111320*Math.cos(-29.8*Math.PI/180))],box=(a,b,c,d)=>[P(a,b),P(c,b),P(c,d),P(a,d),P(a,b)],w=(id,tags,pts)=>({type:'way',id,tags,geometry:pts.map(([lat,lon])=>({lat,lon}))});
const course={osm:'way/1',lat:-29.8,lng:30.8},b=w(1,{leisure:'golf_course'},box(-100,-100,500,100)),l=w(2,{golf:'hole',ref:'1'},[P(0,0),P(250,0)]),g1=w(3,{golf:'green',ref:'1'},box(250,-15,275,15)),g2=w(4,{golf:'green',ref:'2'},box(250,18,275,40));
assert.equal(C.buildGeo([b,l,g1,g2],course).ng,1);
assert.equal(C.buildGeo([b,l,g2],course).ng,0);
assert.equal(C.buildGeo([b,l,{...g1,tags:{golf:'green'}},{...g2,tags:{golf:'green'}}],course).ng,0);
assert.equal(C.buildGeo([b,l,g1,{...g2,tags:{golf:'green',ref:'1'}}],course).ng,0);
console.log('4/4 green association checks passed');
