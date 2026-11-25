// Fairway AI geometry core: pure functions, no DOM, no network. Reusable in Node and a future Android app.
const rad=x=>x*Math.PI/180;
function hav(a,b){const R=6371000,dl=rad(b[0]-a[0]),dn=rad(b[1]-a[1]),x=Math.sin(dl/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
const cen=p=>[p.reduce((s,a)=>s+a[0],0)/p.length,p.reduce((s,a)=>s+a[1],0)/p.length];
function pip(p,r){const x=p[1],y=p[0];let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const xi=r[i][1],yi=r[i][0],xj=r[j][1],yj=r[j][0];if((yi>y)!=(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c}
function area(p){const m=cen(p),k=Math.cos(rad(m[0])),L=q=>[(q[1]-m[1])*k*111320,(q[0]-m[0])*110574];let s=0;for(let i=0;i<p.length;i++){const a=L(p[i]),b=L(p[(i+1)%p.length]);s+=a[0]*b[1]-b[0]*a[1]}return Math.abs(s)/2}
function dens(l){const o=[];for(let i=0;i<l.length-1;i++){const n=Math.max(1,Math.ceil(hav(l[i],l[i+1])/10));for(let k=0;k<n;k++)o.push([l[i][0]+(l[i+1][0]-l[i][0])*k/n,l[i][1]+(l[i+1][1]-l[i][1])*k/n])}o.push(l[l.length-1]);return o}
// Front/back = outline points nearest/farthest along the tee-to-green line. Only called for unambiguous greens.
function pcen(p){const q=p.length>1&&p[0][0]==p[p.length-1][0]&&p[0][1]==p[p.length-1][1]?p.slice(0,-1):p,o=cen(q),k=Math.cos(rad(o[0])),L=a=>[(a[1]-o[1])*k*111320,(a[0]-o[0])*110574];let A=0,cx=0,cy=0;for(let i=0;i<q.length;i++){const a=L(q[i]),b=L(q[(i+1)%q.length]),w=a[0]*b[1]-b[0]*a[1];A+=w;cx+=(a[0]+b[0])*w;cy+=(a[1]+b[1])*w}if(!A)return o;A/=2;return[o[0]+cy/(6*A)/110574,o[1]+cx/(6*A)/(k*111320)]}
function gEnds(tee,poly){const m=pcen(poly),k=Math.cos(rad(m[0])),L=p=>[(p[1]-m[1])*k*111320,(p[0]-m[0])*110574],t=L(tee),n=Math.hypot(t[0],t[1])||1,pr=poly.map(p=>{const q=L(p);return(-q[0]*t[0]-q[1]*t[1])/n});return{front:poly[pr.indexOf(Math.min(...pr))],mid:m,back:poly[pr.indexOf(Math.max(...pr))]}}
// Build conservative course geometry from raw Overpass elements (out geom).
// Rules: boundary is never a hole map; only golf=hole ways with a numeric ref count as centrelines; duplicate refs are skipped;
// a green is attached to a hole only if exactly one plausible green polygon ends within 40 m of the hole line end;
// hazards and fairways are NOT assigned to holes.
function buildGeo(el,c){
 const ways=el.filter(e=>e.type=='way'&&e.geometry&&e.geometry.length>1).map(e=>({t:e.tags||{},g:e.geometry.map(p=>[p.lat,p.lon]),id:'way/'+e.id}));
 const closed=g=>g.length>=4&&g[0][0]==g[g.length-1][0]&&g[0][1]==g[g.length-1][1];
 const bw=ways.find(w=>w.id==c.osm&&w.t.leisure=='golf_course'&&closed(w.g)),bd=bw?bw.g:null,inP=p=>!bd||pip(p,bd);
 const pg=k=>ways.filter(w=>w.t.golf==k&&closed(w.g)&&inP(cen(w.g)));
 const fairways=pg('fairway').map(w=>w.g),greens=pg('green').map(w=>w.g);
 const hazards=[...pg('bunker').map(w=>({type:'bunker',name:'Bunker (OSM)',coords:w.g})),...['water_hazard','lateral_water_hazard'].flatMap(k=>pg(k).map(w=>({type:'water',name:'Water (OSM)',coords:w.g})))];
 const byRef={};ways.filter(w=>w.t.golf=='hole'&&!closed(w.g)&&/^\d{1,2}$/.test(w.t.ref||'')&&+w.t.ref>=1&&inP(w.g[0])).forEach(w=>(byRef[+w.t.ref]=byRef[+w.t.ref]||[]).push(w));
 const holes={};let amb=0,ng=0;
 Object.keys(byRef).forEach(n=>{const L=byRef[n];if(L.length>1){amb++;return}const w=L[0],end=w.g[w.g.length-1];
  const cand=greens.filter(p=>Math.min(...p.map(q=>hav(q,end)))<=40&&area(p)>=100&&area(p)<=3000);
  const h={line:w.g,tee:w.g[0],par:+w.t.par||null,green:null};if(cand.length==1){h.green=gEnds(h.tee,cand[0]);ng++}holes[n]=h});
 const nh=Object.keys(holes).length;
 const status=nh>=18&&ng>=18&&!!bd?'A':(nh||greens.length||hazards.length||fairways.length)?'B':'D';
 const pars=Array.from({length:18},(_,i)=>holes[i+1]&&holes[i+1].par);
 return{geo:{holes,hazards,fairways,greens,boundary:bd?[bd]:[],hasBoundary:!!bd,src:'OpenStreetMap (ODbL), conservative derivation by Fairway AI',date:new Date().toISOString().slice(0,10),verified:false},status,nh,ng,amb,par:pars.every(Boolean)?pars:null};
}
if(typeof module!=='undefined')module.exports={rad,hav,cen,pcen,pip,area,dens,gEnds,buildGeo};
