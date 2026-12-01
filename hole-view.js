/* Golf-only view: reversible local metric projection. Never creates course shapes. */
(function(root){
 const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180;
 function project(points,tee,green,w=360,h=540,zoom=1){
  const a=points.filter(valid);if(!a.length)return null;const o=a[0],k=111320*Math.max(.01,Math.cos(o[0]*Math.PI/180));
  const raw=p=>[(p[1]-o[1])*k,(p[0]-o[0])*110574];let ux=0,uy=1;
  if(valid(tee)&&valid(green)){const t=raw(tee),g=raw(green),dx=g[0]-t[0],dy=g[1]-t[1],d=Math.hypot(dx,dy);if(d>1){ux=dx/d;uy=dy/d}}
  const rot=p=>{const [x,y]=raw(p);return [x*uy-y*ux,-x*ux-y*uy]};const r=a.map(rot),xs=r.map(p=>p[0]),ys=r.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
  const scale=Math.min((w-72)/Math.max(90,Math.max(...xs)-Math.min(...xs)),(h-104)/Math.max(90,Math.max(...ys)-Math.min(...ys)))*zoom;
  return {scale,point:p=>{const [x,y]=rot(p);return [w/2+(x-cx)*scale,h/2+(y-cy)*scale]},inverse:(x,y)=>{const a=(x-w/2)/scale+cx,b=(y-h/2)/scale+cy;return[o[0]+(-a*ux-b*uy)/110574,o[1]+(a*uy-b*ux)/k]}};
 }
 const api={project,valid};if(typeof module!=='undefined')module.exports=api;else root.FairwayView=api;
})(typeof globalThis!=='undefined'?globalThis:this);
