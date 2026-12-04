/* Recaps edits local footage and exports a vertical montage in the browser. */
const FairwayRecaps = (() => {
 const clips = [];
 const audioOptions = {original:true,strike:true};
 let current = 0, busy = false, output, editStyle = "edited";
 const fields = ['impact','carry','total'];
 const labels = {impact:'Impact time (seconds)',carry:'Carry (m)',total:'Total (m)'};
 const by = id => document.getElementById('recap-'+id);
 const active = () => clips[current];
 const mode = () => by('mode').value;
 const say = message => { if(by('status'))by('status').textContent=message; };
 function view(){
  return `<h1>Recaps</h1><div class="c" id="recap-studio">
   <label for="recap-files">Add swing videos</label><input id="recap-files" type="file" accept="video/*" multiple onchange="FairwayRecaps.add(this)">
   <label for="recap-clip">Clip</label><select id="recap-clip" onchange="FairwayRecaps.select(+this.value)">${clips.map((_,i)=>`<option value="${i}" ${i===current?'selected':''}>Clip ${i+1}</option>`).join('')}</select>
   <div style="position:relative;aspect-ratio:9/16;max-width:380px;margin:12px auto;background:#091410;overflow:hidden">
    <video id="recap-video" playsinline controls style="width:100%;height:100%;object-fit:cover"></video>
    <canvas id="recap-mark" width="540" height="960" aria-label="Video overlay annotation" style="position:absolute;inset:0;width:100%;height:100%;touch-action:manipulation;pointer-events:none" onclick="FairwayRecaps.mark(event)"></canvas>
   </div>
   <div class="r"><button class="b o s" onclick="FairwayRecaps.impact()">Set impact at playhead</button>
   <label for="recap-mode">Overlay</label><select id="recap-mode" onchange="FairwayRecaps.overlay()"><option value="">Playback</option><option value="flight">Ball flight</option><option value="swing">Swing path</option></select>
   <button class="b o s" onclick="FairwayRecaps.clear()">Clear selected overlay</button></div>
   <p class="mu">Pause at impact. Pick an overlay and tap its points in order. For ball flight, mark launch, flight and landing from a steady camera angle. For swing path, mark the visible arc. Carry and total are entered separately.</p>
   <p class="mu">${active()?.gps?(active().total==null?'GPS shot linked. Total appears after the next shot or when you finish this shot.':'Total is filled from GPS. Carry requires a landing measurement.'):''}</p>
   <div class="g">${fields.map(key=>`<div><label for="recap-${key}">${labels[key]}</label><input id="recap-${key}" type="number" min="0" step="any" onchange="FairwayRecaps.update('${key}',this.value)"></div>`).join('')}</div>
   <label for="recap-style">Export style</label>
   <select id="recap-style" onchange="FairwayRecaps.setStyle(this.value)">
    <option value="edited" ${editStyle==='edited'?'selected':''}>AI edited highlight</option>
    <option value="yardage" ${editStyle==='yardage'?'selected':''}>Yardage only</option>
   </select>
   <p class="mu">The highlight applies replay effects to your marked impact and overlays. Yardage only keeps each clip at its original speed and length, with its original audio.</p>
   <fieldset id="recap-audio" ${editStyle==='yardage'?'hidden':''}><legend>Export audio</legend>
    <label><input type="checkbox" ${audioOptions.original?'checked':''} onchange="FairwayRecaps.setSound('original',this.checked)"> Keep original clip audio</label>
    <label><input type="checkbox" ${audioOptions.strike?'checked':''} onchange="FairwayRecaps.setSound('strike',this.checked)"> Add impact sound effect</label>
   </fieldset>
   <div class="r"><button class="b" onclick="FairwayRecaps.exportReel(false)">Export this clip</button><button class="b" onclick="FairwayRecaps.exportReel(true)">Export montage</button></div>
   <p id="recap-status" role="status" class="mu"></p>
   <video id="recap-result" controls playsinline style="width:100%;max-width:380px" ${output?'':'hidden'} ${output?`src="${output.url}"`:''}></video>
   <p><a id="recap-download" class="b o s" ${output?`href="${output.url}" download="${output.name}"`:'hidden'}>Download video</a></p>
   <p class="mu">Clips stay in this browser session. Download the finished edit before closing the app.</p>
  </div>`;
 }
 function mount(){
  const clip=active(),video=by('video');
  if(!video||!clip)return;
  video.src=clip.url;
  fields.forEach(key=>by(key).value=clip[key]??'');
  overlay();
 }
 function add(input){
  if(busy)return;
  for(const file of input.files){
   clips.push({url:URL.createObjectURL(file),impact:0,carry:null,total:null,flight:[],swing:[]});
  }
  if(clips.length){current=clips.length-input.files.length;draw();}
 }
 function addGpsClip(file){
  const id=crypto.randomUUID();
  current=clips.push({id,url:URL.createObjectURL(file),impact:0,carry:null,total:null,flight:[],swing:[],gps:true})-1;
  return id;
 }
 function setGpsTotal(id,total){
  const clip=clips.find(item=>item.id===id);
  if(clip)clip.total=total;
 }
 function select(index){if(!busy&&clips[index]){current=index;mount();}}
 function update(key,value){
  if(!active()||busy)return;
  const parsed=Number(value);
  active()[key]=value!==''&&Number.isFinite(parsed)&&parsed>=0?parsed:null;
 }
 function impact(){
  if(!active()||busy)return;
  active().impact=by('video').currentTime;
  by('impact').value=active().impact.toFixed(2);
  say('Impact marked.');
 }
 function setStyle(value){
  editStyle=value==='yardage'?'yardage':'edited';
  by('audio').hidden=editStyle==='yardage';
 }
 function sampleStroke(points,w,h){
  const coords=points.map(([x,y])=>[x*w,y*h]);
  const samples=[coords[0]];
  for(let i=0;i<coords.length-1;i++){
   const previous=coords[Math.max(0,i-1)],start=coords[i],end=coords[i+1],next=coords[Math.min(coords.length-1,i+2)];
   const tangent=(a,b,c)=>{
    const d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
    const scale=Math.min(1,c/d)/6;
    return [(b[0]-a[0])*scale,(b[1]-a[1])*scale];
   };
   const distance=Math.hypot(end[0]-start[0],end[1]-start[1]);
   if(distance<.1)continue;
   const first=tangent(previous,end,distance*2),last=tangent(start,next,distance*2);
   const count=Math.max(4,Math.ceil(distance/7));
   for(let step=1;step<=count;step++){
    const t=step/count,u=1-t;
    samples.push(start.map((value,axis)=>u*u*u*value+3*u*u*t*(value+first[axis])+3*u*t*t*(end[axis]-last[axis])+t*t*t*end[axis]));
   }
  }
  return samples;
 }
 function flightArc(points,w,h){
  const pixels=points.map(([x,y])=>[x*w,y*h]);
  const start=pixels[0],end=pixels.at(-1);
  const dx=end[0]-start[0],dy=end[1]-start[1],span=Math.hypot(dx,dy);
  if(span<1)return pixels;
  const control=[(start[0]+end[0])/2,(start[1]+end[1])/2];
  let length=0;const distances=[0];
  for(let i=1;i<pixels.length;i++){
   length+=Math.hypot(pixels[i][0]-pixels[i-1][0],pixels[i][1]-pixels[i-1][1]);
   distances.push(length);
  }
  let weight=0,offset=0;
  const normal=[-dy/span,dx/span];
  for(let i=1;i<pixels.length-1;i++){
   const t=distances[i]/length,u=1-t;
   const residual=(pixels[i][0]-start[0]-dx*t)*normal[0]+(pixels[i][1]-start[1]-dy*t)*normal[1];
   const influence=2*t*u;
   offset+=influence*residual;weight+=influence*influence;
  }
  const bend=weight?Math.max(-span*.9,Math.min(span*.9,offset/weight)):-span*.34*Math.sign(normal[1]||1);
  control[0]+=normal[0]*bend;control[1]+=normal[1]*bend;
  return Array.from({length:97},(_,i)=>{
   const t=i/96,u=1-t;
   return start.map((value,axis)=>u*u*value+2*u*t*control[axis]+t*t*end[axis]);
  });
 }
 function stroke(g,points,color,w,h,progress=1,isFlight=false){
  if(points.length<2||progress<=0)return;
  const samples=isFlight?flightArc(points,w,h):sampleStroke(points,w,h);
  const last=Math.ceil((samples.length-1)*Math.min(progress,1));
  if(last<1)return;
  function ribbon(width){
   const sides=[[],[]];
   for(let i=0;i<=last;i++){
    const [x,y]=samples[i],a=samples[Math.max(0,i-1)],b=samples[Math.min(last,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
    const half=width*(.32+.68*Math.sin(Math.PI*i/last)**.65)/2;
    sides[0].push([x-dy/length*half,y+dx/length*half]);
    sides[1].push([x+dy/length*half,y-dx/length*half]);
   }
   g.beginPath();
   sides[0].concat(sides[1].reverse()).forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
   g.closePath();g.fill();
  }
  g.save();
  g.globalAlpha=.24;g.fillStyle=color;g.shadowBlur=12;g.shadowColor=color;ribbon(9);
  g.shadowBlur=0;g.globalAlpha=.92;ribbon(3.9);
  g.fillStyle='#f4fbff';g.globalAlpha=.88;ribbon(1.45);
  g.restore();
 }

 function overlay(){
  const canvas=by('mark'),video=by('video');
  if(!canvas||!video)return;
  canvas.style.pointerEvents=mode()?'auto':'none';
  if(mode())video.pause();
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,540,960);
  if(!active())return;
  stroke(ctx,active().flight,'#43c9ff',540,960,1,true);
  stroke(ctx,active().swing,'#f3f7ff',540,960);
  for(const [x,y] of active()[mode()]||[]){
   ctx.fillStyle='#fff';ctx.fillRect(x*540-3,y*960-3,6,6);
  }
 }
 function mark(event){
  if(!active()||!mode()||busy)return;
  const r=by('mark').getBoundingClientRect();
  active()[mode()].push([(event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height]);
  overlay();
 }
 function clear(){if(active()&&mode()&&!busy){active()[mode()]=[];overlay();}}
 function drawYardage(ctx,clip){
  const {width,height}=ctx.canvas;
  const stats=[['CARRY',clip.carry],['TOTAL',clip.total]].filter(([,value])=>value!=null);
  if(!stats.length)return;
  const scale=Math.min(width/540,height/340);
  const boxWidth=(stats.length===1?154:304)*scale;
  const x=width-boxWidth-24*scale,y=height-108*scale;
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  ctx.fillStyle='#081714df';ctx.beginPath();ctx.roundRect(0,0,boxWidth/scale,78,9);ctx.fill();
  stats.forEach(([label,value],i)=>{
   const left=16+150*i;
   ctx.fillStyle='#dfff79';ctx.font='bold 13px sans-serif';ctx.fillText(label,left,23);
   ctx.fillStyle='white';ctx.font='bold 28px sans-serif';ctx.fillText(value+' m',left,58);
  });
  ctx.restore();
 }
 function render(ctx,video,clip,zoom,replay,time){
  if(clip.yardageOnly){
   const {width,height}=ctx.canvas;
   const fit=Math.min(width/video.videoWidth,height/video.videoHeight);
   const w=video.videoWidth*fit,h=video.videoHeight*fit;
   ctx.fillStyle='#080e0c';ctx.fillRect(0,0,width,height);
   ctx.drawImage(video,(width-w)/2,(height-h)/2,w,h);
   drawYardage(ctx,clip);
   return;
  }
  const scale=Math.max(540/video.videoWidth,960/video.videoHeight)*zoom;
  const width=video.videoWidth*scale,height=video.videoHeight*scale;
  ctx.drawImage(video,(540-width)/2,(960-height)/2,width,height);
  ctx.save();ctx.translate(270,480);ctx.scale(zoom,zoom);ctx.translate(-270,-480);
  stroke(ctx,clip.swing,'#f3f7ff',540,960);
  stroke(ctx,clip.flight,'#43c9ff',540,960,(time-clip.impact)/.95,true);
  ctx.restore();
  const fade=ctx.createLinearGradient(0,0,0,230);
  fade.addColorStop(0,'#05100de8');fade.addColorStop(1,'#05100d00');
  ctx.fillStyle=fade;ctx.fillRect(0,0,540,230);
  ctx.fillStyle='#dfff79';ctx.font='bold 18px sans-serif';ctx.fillText('FAIRWAY AI  /  RECAPS',30,48);
  if(replay){ctx.fillStyle='#fff';ctx.font='bold 32px sans-serif';ctx.fillText('IMPACT REPLAY',30,96);}
  if(time>=clip.impact+.3)drawYardage(ctx,clip);
 }
 function waitFor(video,event){
  return new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>finish(Error('Video took too long to load.')),10000);
   const ok=()=>finish(),fail=()=>finish(Error('This clip could not be decoded.'));
   function finish(error){clearTimeout(timeout);video.removeEventListener(event,ok);video.removeEventListener('error',fail);error?reject(error):resolve();}
   video.addEventListener(event,ok,{once:true});video.addEventListener('error',fail,{once:true});
  });
 }
 function setSound(key,enabled){audioOptions[key]=enabled;}
 function strikeSound(audio){
  const {context,mix}=audio;
  const sample=context.createBuffer(1,Math.round(context.sampleRate*.13),context.sampleRate);
  const data=sample.getChannelData(0);
  let previous=0;
  for(let i=0;i<data.length;i++){
   const t=i/context.sampleRate;
   const noise=Math.random()*2-1;
   const crack=(noise-previous)*.3*Math.exp(-t*95);
   const body=Math.sin(2*Math.PI*(190*t-480*t*t))*.7*Math.exp(-t*40);
   data[i]=(crack+body)*Math.min(1,t*800);
   previous=noise;
  }
  const hit=context.createBufferSource();
  hit.buffer=sample;hit.connect(mix);hit.start();
 }
 async function segment(video,ctx,clip,start,end,rate,zoom,replay,audio,requestFrame){
  if(end-start<.04)return;
  if(Math.abs(video.currentTime-start)>.01){const ready=waitFor(video,'seeked');video.currentTime=start;await ready;}
  video.playbackRate=rate;await video.play();
  let struck=!audio?.strike||clip.impact<start||clip.impact>end;
  await new Promise((resolve,reject)=>{
   const usesDecodedFrames=typeof video.requestVideoFrameCallback==='function';
   let callback,timer;
   function finish(error){
    clearTimeout(timer);
    if(usesDecodedFrames)video.cancelVideoFrameCallback(callback);else cancelAnimationFrame(callback);
    video.removeEventListener('ended',ended);
    video.pause();
    error?reject(error):resolve();
   }
   const ended=()=>finish();
   function frame(now,metadata){
    clearTimeout(timer);
    const time=metadata?.mediaTime??video.currentTime;
    if(!struck&&time>=clip.impact){strikeSound(audio);struck=true;}
    render(ctx,video,clip,zoom,replay,time);
    requestFrame();
    if(time>=end||video.ended)finish();
    else schedule();
   }
   function schedule(){
    timer=setTimeout(()=>finish(Error('Video frames stopped during export. Keep the tab visible and try again.')),3500);
    callback=usesDecodedFrames?video.requestVideoFrameCallback(frame):requestAnimationFrame(frame);
   }
   video.addEventListener('ended',ended,{once:true});
   schedule();
  });
 }
 async function exportReel(montage){
  if(busy||!active())return;
  if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){say('Video export is unavailable in this browser. Try desktop Chrome.');return;}
  busy=true;by('video').pause();say('Rendering. Keep this tab visible until the video is ready.');
  let stream,recorder,video,audio;
  const yardageOnly=editStyle==='yardage';
  const sound=yardageOnly?{original:true,strike:false}:{...audioOptions};
  try{
   if(sound.original||sound.strike){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)throw Error('Export audio is unavailable in this browser. Turn both audio options off for a silent edit.');
    const context=new Audio();
    const destination=context.createMediaStreamDestination();
    const mix=context.createDynamicsCompressor();
    mix.connect(destination);
    audio={context,destination,mix,...sound};
    await context.resume();
   }
   const selected=(montage?clips:[active()]).map(clip=>({...structuredClone(clip),yardageOnly}));
   const lead=selected.reduce((best,clip)=>(clip.total??-1)>(best.total??-1)?clip:best);
   const canvas=document.createElement('canvas');canvas.width=540;canvas.height=960;
   if(yardageOnly){
    const probe=document.createElement('video');probe.preload='metadata';
    const loaded=waitFor(probe,'loadedmetadata');probe.src=selected[0].url;await loaded;
    const fit=Math.min(1,1920/Math.max(probe.videoWidth,probe.videoHeight));
    canvas.width=Math.max(2,Math.round(probe.videoWidth*fit/2)*2);
    canvas.height=Math.max(2,Math.round(probe.videoHeight*fit/2)*2);
    probe.removeAttribute('src');probe.load();
   }
   const ctx=canvas.getContext('2d');ctx.fillStyle='#10221b';ctx.fillRect(0,0,540,960);
   const mime=['video/mp4','video/webm;codecs=vp9','video/webm'].find(type=>MediaRecorder.isTypeSupported(type));
   stream=canvas.captureStream(0);
   const track=stream.getVideoTracks()[0];
   const requestFrame=track.requestFrame?()=>track.requestFrame():()=>{};
   if(!track.requestFrame){track.stop();stream=canvas.captureStream(30);}
   audio?.destination.stream.getAudioTracks().forEach(track=>stream.addTrack(track));
   recorder=new MediaRecorder(stream,mime?{mimeType:mime,videoBitsPerSecond:4000000}:undefined);
   const parts=[];recorder.ondataavailable=event=>{if(event.data.size)parts.push(event.data);};
   const done=new Promise((resolve,reject)=>{recorder.onstop=resolve;recorder.onerror=()=>reject(Error('Video encoding failed.'));});
   recorder.start();
   for(const clip of selected){
    video=document.createElement('video');video.muted=!sound.original;video.playsInline=true;
    video.style.cssText='position:fixed;right:0;bottom:0;width:110px;height:150px;object-fit:contain;z-index:1000;background:#080e0c;pointer-events:none';
    video.setAttribute('aria-label','Rendering source clip');document.body.append(video);
    const source=sound.original?audio.context.createMediaElementSource(video):null;
    if(source){
     const level=audio.context.createGain();level.gain.value=.75;
     source.connect(level).connect(audio.mix);
    }
    const ready=waitFor(video,'loadeddata');video.src=clip.url;await ready;
    if(!Number.isFinite(video.duration))throw Error('The clip has no readable duration.');
    const hit=Math.max(0,Math.min(clip.impact??0,video.duration-.1));
    clip.impact=hit;
    if(yardageOnly){
     await segment(video,ctx,clip,0,video.duration,1,1,false,audio,requestFrame);
    }else{
    await segment(video,ctx,clip,Math.max(0,hit-1.35),Math.min(video.duration,hit+.45),1,1,false,audio,requestFrame);
    if(clip===lead){
     for(const zoom of [1.25,1.45]){
      await segment(video,ctx,clip,Math.max(0,hit-.24),Math.min(video.duration,hit+.30),.45,zoom,true,audio,requestFrame);
     }
    }
    await segment(video,ctx,clip,Math.min(video.duration,hit+.05),Math.min(video.duration,hit+3.3),1.12,1,false,audio,requestFrame);
    }
    source?.disconnect();
    video.removeAttribute('src');video.load();video.remove();
   }
   recorder.stop();await done;
   const type=recorder.mimeType||mime||'video/webm';
   if(output)URL.revokeObjectURL(output.url);
   output={url:URL.createObjectURL(new Blob(parts,{type})),name:'Fairway-AI-'+(yardageOnly?'yardage-':'')+(montage?'montage':'clip')+(type.includes('mp4')?'.mp4':'.webm')};
   if(by('result')){
    by('result').src=output.url;by('result').hidden=false;
    by('download').href=output.url;by('download').download=output.name;by('download').hidden=false;
   }
   say('Your video is ready.');
  }catch(error){say(error.message);}
  finally{video?.pause();video?.remove();if(recorder?.state==='recording')recorder.stop();stream?.getTracks().forEach(track=>track.stop());audio?.context.close().catch(()=>{});busy=false;}
 }
 return {view,mount,add,addGpsClip,setGpsTotal,select,update,impact,overlay,mark,clear,setStyle,setSound,exportReel};
})();
