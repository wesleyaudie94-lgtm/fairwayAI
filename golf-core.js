// Fairway AI core: pure functions, no DOM. Network access is injected (gcRequest) so it can be tested.
const rad=x=>x*Math.PI/180;
function hav(a,b){const R=6371000,dl=rad(b[0]-a[0]),dn=rad(b[1]-a[1]),x=Math.sin(dl/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
const cen=p=>[p.reduce((s,a)=>s+a[0],0)/p.length,p.reduce((s,a)=>s+a[1],0)/p.length];
function pcen(p){const q=p.length>1&&p[0][0]==p[p.length-1][0]&&p[0][1]==p[p.length-1][1]?p.slice(0,-1):p,o=cen(q),k=Math.cos(rad(o[0])),L=a=>[(a[1]-o[1])*k*111320,(a[0]-o[0])*110574];let A=0,cx=0,cy=0;for(let i=0;i<q.length;i++){const a=L(q[i]),b=L(q[(i+1)%q.length]),w=a[0]*b[1]-b[0]*a[1];A+=w;cx+=(a[0]+b[0])*w;cy+=(a[1]+b[1])*w}if(!A)return o;A/=2;return[o[0]+cy/(6*A)/110574,o[1]+cx/(6*A)/(k*111320)]}
function pip(p,r){const x=p[1],y=p[0];let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const xi=r[i][1],yi=r[i][0],xj=r[j][1],yj=r[j][0];if((yi>y)!=(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c}
function area(p){const m=cen(p),k=Math.cos(rad(m[0])),L=q=>[(q[1]-m[1])*k*111320,(q[0]-m[0])*110574];let s=0;for(let i=0;i<p.length;i++){const a=L(p[i]),b=L(p[(i+1)%p.length]);s+=a[0]*b[1]-b[0]*a[1]}return Math.abs(s)/2}
function dens(l){const o=[];for(let i=0;i<l.length-1;i++){const n=Math.max(1,Math.ceil(hav(l[i],l[i+1])/10));for(let k=0;k<n;k++)o.push([l[i][0]+(l[i+1][0]-l[i][0])*k/n,l[i][1]+(l[i+1][1]-l[i][1])*k/n])}o.push(l[l.length-1]);return o}
function gEnds(tee,poly){const m=pcen(poly),k=Math.cos(rad(m[0])),L=p=>[(p[1]-m[1])*k*111320,(p[0]-m[0])*110574],t=L(tee),n=Math.hypot(t[0],t[1])||1,pr=poly.map(p=>{const q=L(p);return(-q[0]*t[0]-q[1]*t[1])/n});return{front:poly[pr.indexOf(Math.min(...pr))],mid:m,back:poly[pr.indexOf(Math.max(...pr))]}}

// Kloof OSM directory seed: https://mapcarta.com/W19982362 (OSM way 19982362).
// Centre is for discovery only, never used as a tee or green.
const KLOOF_OSM=Object.freeze({name:'Kloof Country Club',osm:'way/19982362',lat:-29.79818,lng:30.82726});
function courseQuery(c){const m=/^(way|relation|node)\/(\d+)$/.exec(c.osm||'');if(!m||!Number.isFinite(c.lat)||!Number.isFinite(c.lng)||Math.abs(c.lat)>90||Math.abs(c.lng)>180)throw Error('Course has no valid OSM identity');return `[out:json][timeout:90];(${m[1]}(${m[2]});nwr["leisure"="golf_course"](around:3000,${c.lat},${c.lng});nwr["golf"](around:2500,${c.lat},${c.lng}););out geom;`}
function validateOsmPack(j,c){if(!j||!Array.isArray(j.elements)||!j.elements.length)throw Error('Empty or invalid Overpass JSON');if(j.remark)throw Error('Incomplete Overpass response: '+j.remark);if(!j.elements.some(e=>e.type+'/'+e.id===c.osm&&e.tags?.leisure==='golf_course'))throw Error('OSM response does not contain the selected golf course');return j}
// Distance to a polygon edge, rather than only its vertices; also handles endpoints inside a green.
function ringDistance(p,r){if(pip(p,r))return 0;const k=111320*Math.cos(rad(p[0])),q=a=>[(a[1]-p[1])*k,(a[0]-p[0])*110574];let d=Infinity;for(let i=0;i<r.length-1;i++){const a=q(r[i]),b=q(r[i+1]),x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,-(a[0]*x+a[1]*y)/(x*x+y*y||1)));d=Math.min(d,Math.hypot(a[0]+t*x,a[1]+t*y))}return d}
function measuredCarry(shots,club){
 return shots.filter(s=>s.club===club&&Number.isFinite(s.carryMetres)&&s.carryMetres>0&&s.carryMetres<=650)
  .map(s=>s.carryMetres).sort((a,b)=>a-b);
}
function observedClearance(carries,metres){
 if(carries.length<15||!Number.isFinite(metres)||metres<0)return null;
 const cleared=carries.filter(d=>d>metres).length;
 return {cleared,sample:carries.length,percent:Math.round(100*cleared/carries.length)};
}
function hazardAlongTarget(origin,target,ring){
 const dx=target[0]-origin[0],dy=target[1]-origin[1];
 const total=hav(origin,target);
 if(!Number.isFinite(total)||total<1||!Array.isArray(ring)||ring.length<4)return null;
 const cuts=[0,1];
 for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length];
  const ex=b[0]-a[0],ey=b[1]-a[1],det=dx*ey-dy*ex;
  if(Math.abs(det)<1e-16)continue;
  const rx=a[0]-origin[0],ry=a[1]-origin[1];
  const t=(rx*ey-ry*ex)/det,u=(rx*dy-ry*dx)/det;
  if(t>0&&t<1&&u>=0&&u<=1)cuts.push(t);
 }
 cuts.sort((a,b)=>a-b);
 const at=t=>[origin[0]+dx*t,origin[1]+dy*t];
 let first=null,last=null;
 for(let i=1;i<cuts.length;i++){
  const entry=cuts[i-1],exit=cuts[i];
  if(exit-entry<1e-8||!pip(at((entry+exit)/2),ring))continue;
  first??=entry;
  last=exit;
 }
 if(first===null)return null;
 return {enter:hav(origin,at(first)),clear:last===1?null:hav(origin,at(last))};
}
// ---- OSM geometry (conservative) ----
const isClosed=g=>!!g&&g.length>=4&&g[0][0]==g[g.length-1][0]&&g[0][1]==g[g.length-1][1];
function ringOf(e){if(e.type=='way'&&e.geometry&&e.geometry.length>3)return e.geometry.map(p=>[p.lat,p.lon]);
 if(e.type=='relation'){const members=e.members||[];if(members.some(m=>m.role==='inner'))return null;const o=members.filter(m=>m.type==='way'&&m.role==='outer');if(!o.length||o.some(m=>!m.geometry||m.geometry.length<2))return null;const parts=o.map(m=>m.geometry.map(p=>[p.lat,p.lon])),eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];let ring=parts.shift();while(parts.length&&!isClosed(ring)){const end=ring.at(-1),matches=parts.map((p,i)=>eq(p[0],end)||eq(p.at(-1),end)?i:-1).filter(i=>i>=0);if(matches.length!==1)return null;let p=parts.splice(matches[0],1)[0];if(!eq(p[0],end))p.reverse();ring=ring.concat(p.slice(1))}if(!parts.length&&isClosed(ring))return ring}return null}
// Segment geometry (planar, fine at course scale). Touching counts as crossing: we prefer to exclude.
function segX(a,b,c,d){const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
 if(Math.max(a[0],b[0])<Math.min(c[0],d[0])||Math.max(c[0],d[0])<Math.min(a[0],b[0])||Math.max(a[1],b[1])<Math.min(c[1],d[1])||Math.max(c[1],d[1])<Math.min(a[1],b[1]))return false;
 return o(a,b,c)*o(a,b,d)<=0&&o(c,d,a)*o(c,d,b)<=0}
function crosses(pts,ring,closed){const n=pts.length,m=ring.length-1;for(let i=0;i<(closed?n:n-1);i++){const a=pts[i],b=pts[(i+1)%n];for(let j=0;j<m;j++)if(segX(a,b,ring[j],ring[j+1]))return true}return false}
const within=(pts,ring,closed)=>pts.every(p=>pip(p,ring))&&!crosses(pts,ring,closed);
// Any overlap with a foreign boundary: a vertex inside it, an edge crossing it, or the feature enclosing it.
const touches=(pts,ring,closed)=>pts.some(p=>pip(p,ring))||crosses(pts,ring,closed)||(closed&&pip(ring[0],pts));
// Rules (correctness over coverage):
//  * Every vertex and edge of a feature (full geometry, not its centre) must lie inside THIS course's boundary and must not touch any other course's boundary.
//  * With no usable own boundary, every point (densified) must be within `radius` m of the course centre and must not touch any other boundary.
//  * Only golf=hole ways with a numeric ref are centrelines; duplicate refs are skipped as ambiguous.
//  * Direction is inferred from nearby green/tee outlines. Only 'confirmed' or 'reversed' lines yield a tee or a green; 'assumed' and 'uncertain' lines are kept for display only, flagged unverified.
//  * A green is attached only if exactly one plausible green outline ends within 40 m of the oriented line end.
//  * Bunkers, water and fairways are NOT assigned to holes. Everything stays unverified.
function buildGeo(el,c,opt){const R=(opt&&opt.radius)||900,notes=[];
 const courses=el.filter(e=>e.tags&&e.tags.leisure=='golf_course').map(e=>({id:e.type+'/'+e.id,ring:ringOf(e)})).filter(x=>isClosed(x.ring));
 const own=courses.find(x=>x.id==c.osm)||null,others=courses.filter(x=>x!==own),hasC=c.lat!=null&&c.lng!=null;
 const ownRings=opt?.boundaryRings?.length?opt.boundaryRings:own?[own.ring]:[];
 if(!own&&c.osm&&el.some(e=>e.type+'/'+e.id==c.osm))notes.push('own boundary is a multi-part relation and was not used');
 if(!own&&!others.length)notes.push('no boundaries available: only features near the course centre were considered');
 let excluded=0;
 const okF=(pts,closed,allowBoundaryCrossing)=>{if(others.some(o=>touches(pts,o.ring,closed)))return false;
  if(ownRings.length)return ownRings.some(ring=>within(pts,ring,closed))||allowBoundaryCrossing===true;if(!hasC)return false;const d=closed?dens(pts.concat([pts[0]])):dens(pts);return d.every(p=>hav(p,[c.lat,c.lng])<=R)};
 const acc=(pts,closed,allowBoundaryCrossing)=>{const k=okF(pts,closed,allowBoundaryCrossing);if(!k)excluded++;return k};
 const ways=el.filter(e=>e.type=='way'&&e.geometry&&e.geometry.length>1&&e.tags).map(e=>({id:e.id,t:e.tags,g:e.geometry.map(p=>[p.lat,p.lon])}));
 const relationPolys=el.filter(e=>e.type==='relation'&&e.tags?.golf).map(e=>({t:e.tags,g:ringOf(e)})).filter(w=>isClosed(w.g));
 const poly=k=>[...ways,...relationPolys].filter(w=>w.t.golf==k&&isClosed(w.g)&&acc(w.g.slice(0,-1),true)).map(w=>w.g);
 const fairways=poly('fairway'),greens=poly('green'),tees=poly('tee');
 const hazards=[...poly('bunker').map(g=>({type:'bunker',name:'Bunker (OSM)',coords:g})),...['water_hazard','lateral_water_hazard'].flatMap(k=>poly(k).map(g=>({type:'water',name:'Water (OSM)',coords:g})))];
 const holeWays=ways.filter(w=>w.t.golf=='hole'&&!isClosed(w.g)&&acc(w.g,false,opt?.reviewedBoundaryLines?.has(w.id))),byRef={},looseLines=[];
 holeWays.forEach(w=>{if(/^\d{1,2}$/.test(w.t.ref||'')&&+w.t.ref>=1)(byRef[+w.t.ref]=byRef[+w.t.ref]||[]).push(w);else looseLines.push(w.g)});
 Object.keys(byRef).forEach(n=>{if(byRef[n].length>1)byRef[n].forEach(w=>looseLines.push(w.g))});
 const gOK=greens.filter(p=>{const a=area(p);return a>=100&&a<=3000}),greenRef=new Map();for(const w of [...ways,...relationPolys])if(w.t.golf==='green'&&isClosed(w.g)&&/^\d{1,2}$/.test(w.t.ref||'')){const match=gOK.find(p=>JSON.stringify(p)===JSON.stringify(w.g));if(match)greenRef.set(match,+w.t.ref)}const nearA=(p,arr,m)=>arr.filter(q=>ringDistance(p,q)<=m);
 const holes={};let amb=0,ng=0,rev=0,unc=0,ass=0;
 Object.keys(byRef).forEach(n=>{const L=byRef[n];if(L.length>1){amb++;return}const w=L[0];let line=w.g;const s=line[0],e=line[line.length-1];
  const candidates=p=>nearA(p,gOK,40).filter(q=>!greenRef.has(q)||greenRef.get(q)===+n);const fwd=(candidates(e).length?1:0)+(nearA(s,tees,25).length?1:0),rv=(candidates(s).length?1:0)+(nearA(e,tees,25).length?1:0);
  let dir='assumed';if(rv>fwd){line=line.slice().reverse();dir='reversed';rev++}else if(fwd>rv)dir='confirmed';else if(fwd>0){dir='uncertain';unc++}else ass++;
  const ok=dir=='confirmed'||dir=='reversed';
  const h={line,tee:ok?line[0]:null,par:+w.t.par||null,green:null,dir,lineUnverified:!ok,scope:ownRings.length?'boundary':'proximity'};
  if(ok){const cand=candidates(line[line.length-1]),tagged=cand.filter(q=>greenRef.get(q)===+n);const chosen=tagged.length===1?tagged[0]:cand.length===1?cand[0]:null;if(chosen){h.green=gEnds(line[0],chosen);h.greenEvidence=tagged.length===1?'numbered green ref + endpoint proximity':'unique endpoint proximity';ng++}else h.greenEvidence=cand.length?'multiple candidate greens':'no plausible green within 40 m'}else h.greenEvidence='line direction unresolved';
  holes[n]=h});
 // Resolve a proximity tie only when a single compatible polygon contains the
 // oriented endpoint, and neither another endpoint nor an existing green claims it.
 const endpoints=Object.values(holes).map(h=>h.line.at(-1));
 for(const [number,h] of Object.entries(holes)){
  if(h.green||!h.tee||h.greenEvidence!=='multiple candidate greens')continue;
  const end=h.line.at(-1);
  if(gOK.filter(poly=>greenRef.get(poly)===+number&&ringDistance(end,poly)<=40).length>1)continue;
  const inside=poly=>[[-1e-6,0],[1e-6,0],[0,-1e-6],[0,1e-6]]
   .every(([lat,lon])=>pip([end[0]+lat,end[1]+lon],poly));
  const matching=gOK.filter(poly=>(!greenRef.has(poly)||greenRef.get(poly)===+number)&&inside(poly));
  if(matching.length!==1)continue;
  const polygon=matching[0];
  if(endpoints.filter(point=>pip(point,polygon)).length!==1||
     Object.values(holes).some(other=>other.green?.mid&&pip(other.green.mid,polygon)))continue;
  const green=gEnds(h.tee,polygon);
  if(!pip(green.mid,polygon))continue;
  h.green=green;
  h.greenEvidence='unique unclaimed endpoint containment';
  ng++;
 }
 const nh=Object.keys(holes).length,status=nh>=18&&ng>=18&&ownRings.length&&!unc&&!ass?'A':(nh||greens.length||hazards.length||fairways.length)?'B':'D';
 const pars=Array.from({length:18},(_,i)=>holes[i+1]&&holes[i+1].par);
 return{geo:{holes,hazards,fairways,greens,tees,looseLines,boundary:ownRings,hasBoundary:ownRings.length>0,stats:{scope:ownRings.length?'boundary':'proximity',excluded,amb,rev,unc,ass,notes},src:'OpenStreetMap (ODbL), conservative derivation by Fairway AI',date:new Date().toISOString().slice(0,10),verified:false},status,nh,ng,amb,rev,unc,ass,excluded,notes,par:pars.every(Boolean)?pars:null};
}

// ---- GPS survey (stored separately from OSM/GolfCore data so refreshes can never overwrite it) ----
const POOR=15,REFUSE=50;
const svCheck=a=>a>REFUSE?'refuse':a>POOR?'poor':'ok';
function bestFix(buf,now,win){win=win||10000;const r=(buf||[]).filter(f=>now-f.t<=win);return r.length?r.reduce((a,b)=>b.acc<a.acc?b:a):null}
function svSet(SV,cid,hole,key,pos,acc,now){const d=(SV[cid]=SV[cid]||{}),h=(d[hole]=d[hole]||{});return h[key]={p:[pos[0],pos[1]],acc:Math.round(acc),t:now,date:new Date(now).toISOString().slice(0,10),cid,hole,poor:acc>POOR}}
function svApply(g,sv){const o={...(g||{})};if(!sv)return g;if(sv.tee){o.tee=sv.tee.p;o.teeSrc='surveyed'}const gp=['front','mid','back'].filter(k=>sv[k]);if(gp.length){o.green={};gp.forEach(k=>o.green[k]=sv[k].p);o.greenSrc='surveyed'}return(sv.tee||gp.length)?o:g}

// ---- Directory merging ----
const STOP=/\b(the|golf|club|country|course|courses|estate|resort|gc|cc|and|at|of|links|eco)\b/g;
const LAYTOK=new Set(['east','west','north','south','old','new','short','championship','nine','first','second','a','b','c','i','ii','iii','1','2','3']);
const normName=n=>String(n||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(STOP,' ').replace(/\s+/g,' ').trim();
function sameCourse(a,b,strict){const x=normName(a.name),y=normName(b.name);if(a.lat==null||b.lat==null)return x!==''&&x==y;
 const d=hav([a.lat,a.lng],[b.lat,b.lng]);if(d>2000||!x||!y)return false;if(x==y)return true;if(strict)return false;
 const A=new Set(x.split(' ')),B=new Set(y.split(' ')),diff=[...A].filter(t=>!B.has(t)).concat([...B].filter(t=>!A.has(t)));if(diff.some(t=>LAYTOK.has(t)))return false;
 const i=[...A].filter(t=>B.has(t)).length;return d<800&&i/Math.min(A.size,B.size)>=0.75}
function classify(c){const n=(c.name||'').toLowerCase(),h=c.holes,p=c.par;
 if(/abandon|disused|closed|defunct/.test(n))return'closed';if(/driving range|\brange\b|academy|practice (facility|ground|area)/.test(n))return'range';
 if(h!=null&&h>0&&h<9)return'practice';if(h===0)return'range';if(/short course|par ?3|mashie|executive|pitch/.test(n)||(p&&h&&p/h<3.6))return'short';if(h==9)return'nine';if(h>=18)return'full';return'unknown'}
// Records that sit within 300 m of another GolfCore record (e.g. East and West layouts) are never auto-linked to a generic OSM record.
function mergeGC(list,gc){let added=0,linked=0;gc.forEach(g=>{const rec={slug:g.slug,url:g.url,coverage:g.coverage||{},hole_count:g.hole_count,par_total:g.par_total,region:g.region||null,city:g.city||null};
 const strict=gc.some(o=>o!==g&&o.lat!=null&&g.lat!=null&&hav([o.lat,o.lng],[g.lat,g.lng])<300);
 const m=list.find(c=>(c.gc&&c.gc.slug==g.slug)||(!c.gc&&sameCourse(c,{name:g.name,lat:g.lat,lng:g.lng},strict)));
 if(m){if(!m.gc)linked++;m.gc=rec;m.holes=g.hole_count;m.town=m.town||g.city||'';if(m.lat==null&&g.lat!=null){m.lat=g.lat;m.lng=g.lng}m.sources=[...new Set([...(m.sources||[]),'GolfCore'])];m.kind=classify(m);return}
 const c={id:'gc-'+g.slug,name:g.name,town:g.city||'',lat:g.lat,lng:g.lng,src:'GolfCore directory',status:'D',gc:rec,holes:g.hole_count,sources:['GolfCore'],regions:[]};c.kind=classify(c);list.push(c);added++});return{added,linked}}
const yd2m=y=>y==null?null:Math.round(y*0.9144);

// ---- Scorecard resolution. GolfCore: tee-specific par, stroke index and yardage are recorded independently, with no layout fallback. ----
// Tee mode uses ONLY that tee's own hole data. Reference mode (explicit user choice, or when a layout has no tees) uses the layout's reference card.
function cardFor(L,ti){const tees=L.tees||[],ref=ti>=tees.length,T=ref?null:tees[ti],src=ref?(L.holes||[]):((T&&T.holes)||[]);
 const g=(f,i)=>{const h=src.find(x=>x.position==i+1);return h&&h[f]!=null?h[f]:null};
 const pos=[...(L.holes||[]),...(T&&T.holes||[])].map(h=>h.position).filter(Boolean),nHoles=pos.length?Math.max(...pos):18;
 return{label:ref?'Reference card':T.name+(T.gender?' ('+T.gender+')':''),source:ref?'reference':'tee',gender:T?T.gender||null:null,
  par:Array.from({length:18},(_,i)=>g('par',i)),si:Array.from({length:18},(_,i)=>g('stroke_index',i)),yards:Array.from({length:18},(_,i)=>g('metres',i)??yd2m(g('yards',i))),nHoles:Math.min(18,nHoles)}}

// ---- Scoring. A hole whose par is unknown (null) never contributes to score-to-par, Stableford points, par totals or birdie/par/bogey counts. ----
const relLabel=d=>d<=-3?'Albatross':d==-2?'Eagle':d==-1?'Birdie':d==0?'Par':d==1?'Bogey':d==2?'Double bogey':'Triple+';
function allocateStablefordStrokes(handicap,indexes){
 if(!Number.isInteger(handicap)||![9,18].includes(indexes.length)||
    indexes.some(i=>!Number.isInteger(i)||i<1||i>18)||
    new Set(indexes).size!==indexes.length)return null;
 const count=indexes.length, magnitude=Math.abs(handicap);
 const order=[...indexes].sort((a,b)=>handicap<0?b-a:a-b);
 return indexes.map(i=>Math.sign(handicap)*(Math.floor(magnitude/count)+(order.indexOf(i)<magnitude%count?1:0)));
}
function holeResult(s,par,allowance=0){if(!s)return null;if(par==null)return{known:false,rel:null,label:null,pts:null};const rel=s-par;return{known:true,rel,label:relLabel(rel),pts:Math.max(0,2+par-s+allowance)}}
function scoreRound(h,par,allowances=[]){let st=0,pt=0,pe=0,n=0,nk=0,unk=0,pa=0,stk=0,pts=0,fh=0,fn=0,gi=0;const cnt={eagle:0,birdie:0,par:0,bogey:0,dbl:0};
 h.forEach((x,i)=>{if(!x||!x.s)return;n++;st+=x.s;pt+=x.p||0;pe+=x.pen||0;if(x.g)gi++;const pr=par[i];if(pr==null){unk++;return}
  nk++;pa+=pr;stk+=x.s;pts+=holeResult(x.s,pr,allowances[i]||0).pts;if(pr>3){fn++;if(x.f)fh++}const d=x.s-pr;d<=-2?cnt.eagle++:d==-1?cnt.birdie++:d==0?cnt.par++:d==1?cnt.bogey++:cnt.dbl++});
 return{st,pa,pt,pe,pts,n,nk,unk,fh,fn,gi,cnt,rel:stk-pa}}

// ---- Remote mapping engine: proposals, validation, coverage (no imagery, no network) ----
const pathLen=l=>{let s=0;for(let i=0;i<l.length-1;i++)s+=hav(l[i],l[i+1]);return s};
// The straight tee-to-green distance is NOT the playing distance. The drawn playing line (through any dogleg) is compared with the recorded tee yardages (metres).
function validateHole(line,yardsM,opt){const tolM=(opt&&opt.tolM)||15,tolP=(opt&&opt.tolPct)||0.06,L=pathLen(line),S=hav(line[0],line[line.length-1]),ys=(yardsM||[]).filter(y=>y!=null&&y>0);
 const o={playing:Math.round(L),straight:Math.round(S),dogleg:L>0&&S/L<0.92};if(!ys.length)return{...o,status:'no_card'};
 const lo=Math.min(...ys),hi=Math.max(...ys),tol=Math.max(tolM,tolP*hi);return{...o,status:(L>=lo-tol&&L<=hi+tol)?'match':'mismatch',range:[Math.round(lo),Math.round(hi)],tol:Math.round(tol)}}
function hungarian(cost){const n=cost.length,m=cost[0].length,INF=1e18,u=Array(n+1).fill(0),v=Array(m+1).fill(0),p=Array(m+1).fill(0),way=Array(m+1).fill(0);
 for(let i=1;i<=n;i++){p[0]=i;let j0=0;const minv=Array(m+1).fill(INF),used=Array(m+1).fill(false);
  do{used[j0]=true;const i0=p[j0];let d=INF,j1=0;for(let j=1;j<=m;j++)if(!used[j]){const cur=cost[i0-1][j-1]-u[i0]-v[j];if(cur<minv[j]){minv[j]=cur;way[j]=j0}if(minv[j]<d){d=minv[j];j1=j}}
   for(let j=0;j<=m;j++){if(used[j]){u[p[j]]+=d;v[j]-=d}else minv[j]-=d}j0=j1}while(p[j0]!=0);
  do{const j1=way[j0];p[j0]=p[j1];j0=j1}while(j0)}
 const a=Array(n).fill(-1);for(let j=1;j<=m;j++)if(p[j])a[p[j]-1]=j-1;return a}
// Give unnumbered candidate lines a hole number using the recorded yardages. Candidates whose fit is not clearly better than another hole's are left UNNUMBERED for a human.
function assignHoles(lines,yardsByHole,opt){const gap=(opt&&opt.gap)||0.03,poor=(opt&&opt.poor)||0.12;if(!lines.length)return[];if(lines.length>yardsByHole.length)return lines.map(()=>({hole:null,ambiguous:true,reason:'more candidates than holes'}));
 const skip=new Set((opt&&opt.skip)||[]),rng=h=>{const ys=(yardsByHole[h]||[]).filter(y=>y>0);return ys.length?[Math.min(...ys),Math.max(...ys)]:null};
 const cost=lines.map(l=>{const L=pathLen(l);return yardsByHole.map((_,h)=>{if(skip.has(h+1))return 9;const r=rng(h);if(!r)return 5;const out=L<r[0]?r[0]-L:L>r[1]?L-r[1]:0,mid=(r[0]+r[1])/2;return out/mid+0.1*Math.abs(L-mid)/mid})});
 const a=hungarian(cost);return a.map((j,i)=>{const alt=Math.min(...cost[i].filter((_,k)=>k!=j)),r=rng(j),c=cost[i][j];
  const amb=!r||(alt-c)<gap,bad=c>poor;return{hole:(amb||bad)?null:j+1,suggested:j+1,cost:+c.toFixed(3),ambiguous:amb,poorFit:bad,reason:!r?'no yardage for suggested hole':amb?'another hole fits almost as well':bad?'poor fit to recorded yardage':'unique fit'}})}
// Is hole n's green close to hole n+1's tee? (Walking continuity; a weak sanity check only.)
function continuity(holes,maxGap){maxGap=maxGap||350;const bad=[];for(let n=1;n<18;n++){const a=holes[n],b=holes[n+1];if(a&&b&&a.line&&b.line&&hav(a.line[a.line.length-1],b.line[0])>maxGap)bad.push(n)}return bad}
const axisEnds=poly=>{const q=poly.length>1&&poly[0][0]==poly[poly.length-1][0]&&poly[0][1]==poly[poly.length-1][1]?poly.slice(0,-1):poly,o=cen(q),k=Math.cos(rad(o[0])),L=a=>[(a[1]-o[1])*k*111320,(a[0]-o[0])*110574];
 let sxx=0,syy=0,sxy=0;q.forEach(p=>{const t=L(p);sxx+=t[0]*t[0];syy+=t[1]*t[1];sxy+=t[0]*t[1]});const th=0.5*Math.atan2(2*sxy,sxx-syy),ux=Math.cos(th),uy=Math.sin(th);
 let mn=1e18,mx=-1e18,a=q[0],b=q[0];q.forEach(p=>{const t=L(p),s=t[0]*ux+t[1]*uy;if(s<mn){mn=s;a=p}if(s>mx){mx=s;b=p}});return[a,b,o]};
// Machine-generated candidate hole lines from EXISTING OSM features only (fairway whose two ends sit at a tee outline and a green outline) plus loose OSM hole lines.
// Everything returned is status 'ai_proposed' with its evidence listed. Nothing is verified, and nothing is drawn where the evidence is missing.
function proposeHoles(geo,opt){const R=(opt&&opt.reach)||60,out=[],have=Object.values(geo.holes||{}).filter(h=>h.line).map(h=>dens(h.line));
 const gOK=geo.greens.filter(p=>{const a=area(p);return a>=100&&a<=3000}),tees=geo.tees||[];
 const near=(pt,arr,m)=>{let b=null,bd=m;arr.forEach((p,i)=>{const d=Math.min(...p.map(v=>hav(v,pt)));if(d<=bd){bd=d;b={p,i,d}}});return b};
 (geo.looseLines||[]).forEach(l=>{const s=l[0],e=l[l.length-1],ge=near(e,gOK,40),gs=near(s,gOK,40),ts=near(s,tees,25),te=near(e,tees,25),fwd=(ge?1:0)+(ts?1:0),rv=(gs?1:0)+(te?1:0);
  let line=l,dir='assumed',ev=['OSM hole line without a usable hole number'];if(rv>fwd){line=l.slice().reverse();dir='reversed';ev.push('direction reversed using green/tee outlines')}else if(fwd>rv){dir='confirmed';ev.push('direction supported by green/tee outline')}else if(fwd>0){dir='uncertain'}
  out.push({line,dir,evidence:ev,source:'osm_loose_line'})});
 geo.fairways.forEach(fw=>{const[a,b,c]=axisEnds(fw),ta=near(a,tees,R),tb=near(b,tees,R),ga=near(a,gOK,R),gb=near(b,gOK,R);let t=null,g=null,tp,gp;
  if(ta&&gb&&!(tb&&ga)){t=ta;g=gb;tp=a;gp=b}else if(tb&&ga&&!(ta&&gb)){t=tb;g=ga;tp=b;gp=a}else return;
  if(have.some(d=>d.some(q=>hav(q,c)<25)))return;const tc=pcen(t.p),gc=pcen(g.p);out.push({line:[tc,c,gc],dir:'confirmed',evidence:['fairway outline with a tee outline at one end and a green outline at the other','line passes through the fairway centre: approximate'],source:'osm_fairway_tee_green',greenPoly:g.p})});
 return out}
// Coverage tiers (never claims more than the data shows).
function coverageTier(c){const g=c.geo,holesN=c.holes||18,nh=g?Object.values(g.holes).filter(h=>h.line).length:0,ng=g?Object.values(g.holes).filter(h=>h.green).length:0,feat=g?(g.hazards.length+g.fairways.length+g.greens.length):0;
 if(g&&nh>=holesN&&ng>=holesN&&g.hasBoundary)return'complete';if(nh>0||ng>0||feat>0)return'partial';if(g&&g.hasBoundary)return'boundary_only';if(c.hasCard)return'scorecard_only';return'none'}
const PROVS={'western cape':'Western Cape','eastern cape':'Eastern Cape','northern cape':'Northern Cape','free state':'Free State','kwazulu-natal':'KwaZulu-Natal','kwazulu natal':'KwaZulu-Natal','kzn':'KwaZulu-Natal','gauteng':'Gauteng','mpumalanga':'Mpumalanga','limpopo':'Limpopo','north west':'North West','north-west':'North West','noordwes':'North West','vrystaat':'Free State'};
const normProv=s=>s?(PROVS[String(s).trim().toLowerCase()]||null):null;
// Reviewed geometry (human decisions from the desktop review tool) -> app structure. Only status "human_verified" features are used. AI proposals never reach distances.
function buildReviewed(fc){const holes={},hazards=[],fairways=[],greens=[];let boundary=[],n=0,skipped=0;
 (fc.features||[]).forEach(f=>{const p=f.properties||{};if(p.status!='human_verified'){skipped++;return}const g=f.geometry;if(!g)return;
  const ll=a=>a.map(q=>[q[1],q[0]]);n++;
  if(p.kind=='hole_line'&&g.type=='LineString'&&p.hole){const h=holes[p.hole]=holes[p.hole]||{par:null,green:null,tee:null};h.line=ll(g.coordinates);h.dir='confirmed';h.lineUnverified=false;h.par=p.par||h.par;h.status='human_verified';h.tee=h.tee||h.line[0]}
  else if(p.kind=='tee'&&g.type=='Point'&&p.hole){const h=holes[p.hole]=holes[p.hole]||{par:null,green:null};h.tee=[g.coordinates[1],g.coordinates[0]];h.status='human_verified'}
  else if(g.type=='Polygon'){const r=ll(g.coordinates[0]);if(p.kind=='green'){greens.push(r);if(p.hole){const h=holes[p.hole]=holes[p.hole]||{par:null,tee:null};h.greenPoly=r;h.status='human_verified'}}else if(p.kind=='fairway')fairways.push(r);else if(p.kind=='bunker')hazards.push({type:'bunker',name:'Bunker (human verified)',coords:r});else if(p.kind=='water')hazards.push({type:'water',name:'Water (human verified)',coords:r});else if(p.kind=='boundary')boundary=[r]}});
 Object.keys(holes).forEach(k=>{const h=holes[k];if(h.greenPoly){h.green=gEnds(h.tee||(h.line&&h.line[0])||h.greenPoly[0],h.greenPoly)}delete h.greenPoly});
 return{geo:{holes,hazards,fairways,greens,tees:[],looseLines:[],boundary,hasBoundary:boundary.length>0,stats:{scope:'human review',excluded:0,amb:0,rev:0,unc:0,ass:0,notes:[]},src:'Human-reviewed geometry (desktop review tool)',date:new Date().toISOString().slice(0,10),verified:'human'},used:n,skipped}}

// ---- GolfCore request wrapper (fetch injected). Spec: https://www.golfcore.org/openapi.json ----
class GcErr extends Error{constructor(kind,msg){super(msg);this.kind=kind}}
const num=v=>v==null||v===''||isNaN(+v)?null:+v;
async function gcRequest(f,url,key,o){o=o||{};const sleep=o.sleep||(ms=>new Promise(r=>setTimeout(r,ms))),max=o.max||3;let last;
 for(let i=0;i<max;i++){o.onAttempt&&o.onAttempt();let r;
  try{r=await f(url,{headers:key?{Accept:'application/json',Authorization:'Bearer '+key}:{Accept:'application/json'}})}
  catch(e){last=new GcErr('network','Could not reach GolfCore (offline, or the browser blocked the request).');if(i<max-1){await sleep(1000*2**i);continue}throw last}
  const hd=n=>r.headers&&r.headers.get?r.headers.get(n):null;
  if(r.ok){let j;try{j=await r.json()}catch(e){throw new GcErr('parse','GolfCore returned something that is not JSON.')}return{json:j,rate:{limit:num(hd('X-RateLimit-Limit')),remaining:num(hd('X-RateLimit-Remaining')),reset:num(hd('X-RateLimit-Reset'))},keyless:!!hd('Sunset'),attempts:i+1}}
  let b={};try{b=await r.json()}catch(e){}
  if(b.error=='origin_not_allowed')throw new GcErr('origin','Your Worker refused this website address. Check its ALLOWED_ORIGIN setting.');
  if(b.error=='worker_not_configured')throw new GcErr('worker','Your Worker is missing its GOLFCORE_KEY secret or ALLOWED_ORIGIN setting.');
  if(b.error=='path_not_allowed')throw new GcErr('worker','Your Worker does not allow that request.');
  if(r.status==401)throw new GcErr('auth',o.worker?'GolfCore rejected the key stored in your Worker (unknown, revoked or wrong environment).':key?'GolfCore rejected the API key.':'GolfCore now requires an API key. Set up the free Worker (README) and paste its address in Settings.');
  if(r.status==404)throw new GcErr('notfound','Not found at GolfCore (404).');
  if(r.status==429){if(!b.error)throw new GcErr('limit','Blocked with no details. If you use a Cloudflare Worker, its free daily limit (100,000 requests, resets 00:00 UTC) may be reached. Try again later.');if(b.error=='quota_exceeded')throw new GcErr('quota','The free monthly allowance is used up. It resets on the 1st of the month (UTC).');
   last=new GcErr('rate','GolfCore says too many requests per minute.');if(i<max-1){await sleep(Math.min(num(hd('Retry-After'))||2,60)*1000);continue}throw last}
  if(r.status>=500){last=new GcErr('server','GolfCore server error ('+r.status+').');if(i<max-1){await sleep(1000*2**i);continue}throw last}
  throw new GcErr('http','GolfCore error '+r.status+(b.detail?': '+b.detail:''))}
 throw last}
function nextTeeCandidate(geometry,current,position,accuracy){
 if(!Number.isFinite(accuracy)||accuracy<0||accuracy>15)return null;
 const tee=geometry?.holes?.[current+1]?.tee;
 if(!tee||hav(position,tee)+accuracy>25)return null;
 for(const [number,hole] of Object.entries(geometry.holes)){
  if(+number!==current+1&&hole.tee&&hav(position,hole.tee)-accuracy<35)return null;
 }
 return current+1;
}
if(typeof module!=='undefined')module.exports={measuredCarry,observedClearance,hazardAlongTarget,allocateStablefordStrokes,nextTeeCandidate,KLOOF_OSM,courseQuery,validateOsmPack,ringDistance,pathLen,validateHole,hungarian,assignHoles,continuity,axisEnds,proposeHoles,coverageTier,normProv,buildReviewed,relLabel,holeResult,scoreRound,cardFor,segX,crosses,within,touches,rad,hav,cen,pcen,pip,area,dens,gEnds,buildGeo,normName,sameCourse,classify,mergeGC,yd2m,POOR,REFUSE,svCheck,bestFix,svSet,svApply,gcRequest,GcErr};
