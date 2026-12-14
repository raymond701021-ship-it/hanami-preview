"use strict";
const $=id=>document.getElementById(id),canvas=$('scene'),modes=$('options'),atlas=$('atlas');
const icons={
 map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15 M15 6v15',
 camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 tour:'M4 16C1 8 7 7 11 8s9 2 8-4 M18 14l-7 5V9z M3 20h2',
 volume:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q6 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
 menu:'M3 6h6m4 0h8M3 12h12m4 0h2M3 18h3m4 0h11 M13 6a2 2 0 1 0-4 0 2 2 0 1 0 4 0 M19 12a2 2 0 1 0-4 0 2 2 0 1 0 4 0 M10 18a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
 close:'M5 5l14 14M19 5L5 19',sun:'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z',hand:'M7 12V6q1-3 3 0v5-7q1.5-2 3 0v7-6q2-2 3 0v7-4q2-2 3 0v7c0 8-10 9-13 3l-3-5q0-3 4 0z',
 jump:'M6 11l6-7 6 7M12 4v13M4 20h16',lower:'M6 13l6 7 6-7M12 20V7M4 4h16'
};
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[n]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(o=>o.innerHTML=icon(o.dataset.icon));
let messageTimer,silent=false,stats=false,ready=false,outputFrame,lastCam,lastTime=0,seconds=0,capture=false;
const coarse=matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints>0 && matchMedia('(any-pointer: coarse)').matches);
const touchActive=()=>document.documentElement.classList.contains('touch-on');
let mobileScale=1,samplingStart=0,frameSamples=0;
function tuneMobile(now){
 if(!touchActive()||shot4K||!ready){mobileScale=1;frameSamples=0;return}
 if(!frameSamples)samplingStart=now;
 if(++frameSamples<24||now-samplingStart<950)return;
 let ms=(now-samplingStart)/Math.max(1,frameSamples-1);frameSamples=0;
 if(ms>41)mobileScale=Math.max(.85,mobileScale-.08);
 else if(ms<24)mobileScale=Math.min(1,mobileScale+.08)
}
quality=coarse?1:(innerWidth*devicePixelRatio>=3100?3:2);
const startupTier=['low','medium','high','ultra'].indexOf(new URLSearchParams(location.search).get('quality'));
if(startupTier>=0)quality=startupTier;
function toast(t){clearTimeout(messageTimer);$('message').textContent=t;$('message').hidden=false;messageTimer=setTimeout(()=>$('message').hidden=true,2950)}
function exitLock(){if(document.pointerLockElement)document.exitPointerLock()}
function hourText(h){let a=Math.floor(h*60);return [Math.floor(a/60)%24,a%60].map(v=>('0'+v).slice(-2)).join(':')}
function mapDraw(){
 const t=rng(27),pal=['#974639','#886449','#376864','#9a4862','#ad6334','#74624b','#406454'];
 let svg='<path fill="#c6cdab" d="M-100 -106H100V-45L69 -22 39 -42 -7 -38 -45 -46 -77 -21 -100 0Z"/>';
 for(let j=0;j<350;j++){let x=t()*197-99,z=t()*240-100;if(z< -42||abs(x)>74||abs(x)>35&&z>10)svg+='<circle fill="#768d6a" opacity=".2" r="'+(t()*4+1)+'" cx="'+x+'" cy="'+z+'"/>'}
 for(let [x,z,col] of beds)svg+='<rect x="'+(x-14)+'" y="'+(z-13)+'" rx="6" width="28" height="26" opacity=".51" fill="#'+col.toString(16).padStart(6,'0')+'"/>';
 svg+='<ellipse cx="0" cy="37" rx="27" ry="14" fill="#94bdb7"/>';
 for(let l of lines)svg+='<polyline points="'+l.points.map(p=>p.join(',')).join(' ')+'" stroke="#fffcf2" stroke-width="'+l.width*.77+'" fill="none"/>';
 svg+='<path d="M0 21V55" stroke="#c3835a" stroke-width="4"/><path d="M-26 39h15" stroke="#965b3b" stroke-width="2"/>';
 let list='';
 for(let i=0;i<7;i++){
  list+='<h3>'+groups[i]+'</h3>';
  for(let o of Object.values(poi).filter(p=>p.i===i)){
   let x=o.x,z=o.z;
   if(i===4&&x)x=12*Math.sign(x);if(i===1||i===0&&x!==-12&&z<20)z-=5;
   if(o.id==='A13'){x=-20;z=-4}
   if(o.id==='C2')x=-12;if(o.id==='E1')z=120;
   svg+='<g transform="translate('+x+' '+z+')" data-place="'+o.id+'"><rect rx="2.4" x="-6" y="-4" width="12" height="8" fill="'+pal[i]+'"/><text text-anchor="middle" fill="#fff9e7" font-family="serif" font-size="5.2" y="1.75">'+o.id+'</text></g>';
   list+='<button data-place="'+o.id+'"><b>'+o.id+'</b>'+o.name+'</button>'
  }
 }
 svg+='<text x="86" y="-91" font-size="7" fill="#625238">北</text><path fill="#773926" d="M89 -89l-3 12 3-2 3 2z"/><g id="pin"><circle r="4" fill="#fff" stroke="#393724" stroke-width=".55"/><path fill="#c84f30" d="M0 -3L-2 2 0 1 2 2Z"/></g>';
 $('chart').innerHTML=svg;$('places').innerHTML=list
}
function mapToggle(){
 exitLock();modes.hidden=true;atlas.hidden=!atlas.hidden;keys.clear();joyX=joyY=0;
 if(!atlas.hidden){
  let cam=lastCam||{p:[player.x,0,player.z],yaw:player.yaw};$('pin').setAttribute('transform','translate('+cam.p[0]+' '+cam.p[2]+') rotate('+(-cam.yaw*180/pi)+')')
 }
}
atlas.onclick=e=>{let a=e.target.closest('[data-place]');if(a){
 let o=poi[a.dataset.place];setMode('walk');resetTo(o);atlas.hidden=true;toast(o.id+'　'+o.name)
 }else if(e.target===atlas)mapToggle()
};
function setMode(mode){
 exitLock();let was=lastCam||{p:[player.x,viewHeight,player.z],yaw:player.yaw,pitch:player.pitch};
 auto=mode==='tour';photo=mode==='photo';keys.clear();joyX=joyY=0;
 if(auto)tourTime=0;
 if(photo)fly={x:was.p[0],y:was.p[1],z:was.p[2],yaw:was.yaw,pitch:was.pitch};
 else{fov=58;aperture=0;$('blur').value=0;$('lensMM').value=28;window.hanamiFilm?.setLens(28);syncSliders()}
 $('camera').classList.toggle('active',photo);$('tour').classList.toggle('active',auto);
 $('photoBar').hidden=$('down').hidden=$('lens').hidden=!photo;
 $('interact').hidden=photo;$('touch').hidden=auto;
 $('sight').hidden=$('tips').hidden=auto||photo;
 $('tourNote').hidden=!auto;$('modeTitle').textContent=photo?'攝影模式':'光影與設定';
 modes.hidden=!photo||touchActive();atlas.hidden=true;$('hud').hidden=false
}
function hideUI(){modes.hidden=true;atlas.hidden=true;$('hud').hidden=!$('hud').hidden;$('stats').hidden=$('hud').hidden||!stats;$('message').hidden=true}
function panel(){exitLock();atlas.hidden=true;modes.hidden=!modes.hidden}
function interact(){if(!photo&&!auto){let a=nearest();if(a){a.fn();if(!a.label.includes('紙門'))chime(588)}else toast('走近人物、門扇或池畔即可互動')}}
function presentHour(v){hour=+v;$('hour').value=v;syncSliders()}
const sliderDefs={lensMM:[v=>{window.hanamiFilm?.setLens(v);fov=2*Math.atan(18/v)*180/pi},' mm'],focus:[v=>focus=v,' m'],blur:[v=>aperture=v,''],hour:[v=>hour=v,''],exposure:[v=>exposure=v,'×'],solar:[v=>power=v,'×']};
function syncSliders(){for(let k in sliderDefs){let a=$(k);a.previousElementSibling.textContent=k==='hour'?hourText(+a.value):a.value+sliderDefs[k][1]}}
for(let k in sliderDefs)$(k).oninput=()=>{sliderDefs[k][0](+$(k).value);syncSliders()};
document.querySelectorAll('#lensPresets button').forEach(b=>b.onclick=()=>{
 $('lensMM').value=b.dataset.mm;
 $('lensMM').oninput();
 document.querySelectorAll('#lensPresets button').forEach(x=>x.classList.toggle('active',x===b))
});
document.querySelectorAll('#grades button').forEach(b=>b.onclick=()=>{
 window.hanamiFilm?.setPreset(b.dataset.grade);
 document.querySelectorAll('#grades button').forEach(x=>x.classList.toggle('active',x===b));
 toast('已套用 '+b.dataset.grade);
});
$('handheld').onchange=e=>{if(window.hanamiFilm)window.hanamiFilm.state.handheld=e.target.checked};
function pickQ(j){frameSamples=0;mobileScale=1;quality=j;[...$('qualities').children].forEach((b,i)=>b.classList.toggle('active',i===quality))}
[...$('qualities').children].forEach((b,j)=>b.onclick=()=>pickQ(j));
[...$('hours').children].forEach(b=>b.onclick=()=>presentHour(+b.value));
pickQ(quality);syncSliders();
$('perf').onchange=e=>{stats=e.target.checked;$('stats').hidden=!stats};
$('cycle').onchange=e=>cycle=e.target.checked;
$('menu').onclick=$('timeBtn').onclick=$('photoPanel').onclick=$('closeOptions').onclick=panel;
$('camera').onclick=()=>setMode(photo?'walk':'photo');
$('map').onclick=$('exitMap').onclick=mapToggle;
$('tour').onclick=()=>setMode(auto?'walk':'tour');
$('stop').onclick=()=>setMode('walk');$('hide').onclick=hideUI;
$('volume').onclick=()=>{silent=!silent;audioSet(!silent);$('volume').innerHTML=icon(silent?'mute':'volume');toast(silent?'環境音已關閉':'環境音已開啟')};
$('return').onclick=()=>{setMode('walk');resetTo({x:.24,z:86.7,yaw:.012});player.pitch=.16};
$('pan').onclick=async()=>{modes.hidden=true;try{await canvas.requestPointerLock()}catch{toast('此瀏覽器僅支援拖曳轉向')}};
$('hint').onclick=$('interact').onclick=interact;
for(let [id,key] of [['jump','Space'],['down','KeyQ']]){
 let o=$(id);o.onpointerdown=e=>{o.setPointerCapture(e.pointerId);keys.add(key);if(key==='Space')jump()};
 o.onlostpointercapture=()=>keys.delete(key)
}
$('shutter').onclick=()=>{capture=true};
document.addEventListener('pointerdown',audioStart,{once:true});
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||!ready)return;
 audioStart();let k=e.code;
 if(k==='Escape'){exitLock();modes.hidden=true;atlas.hidden=true;if($('hud').hidden)hideUI();else if(auto||photo)setMode('walk');return}
 if(k==='KeyM'&&!e.repeat){mapToggle();return}
 if(!atlas.hidden)return;
 if(['Space','KeyW','KeyA','KeyS','KeyD'].includes(k))e.preventDefault();
 keys.add(k);if(e.repeat)return;
 if(k==='KeyC')$('camera').click();
 if(k==='KeyE')interact();if(k==='KeyR')$('tour').click();if(k==='KeyH')hideUI();
 if(k==='Space')jump();if(k==='KeyP'&&photo)capture=true
});
document.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();joyX=joyY=0});
let dragging=null;
function look(dx,dy,gain){
 if(auto||!atlas.hidden)return;let p=photo?fly:player;p.yaw-=dx*gain;p.pitch=clamp(p.pitch-dy*gain,-1.49,1.49)
}
canvas.onpointerdown=e=>{
 if($('hud').hidden&&e.pointerType==='touch'){hideUI();return}
 if(!modes.hidden&&e.pointerType==='touch'){modes.hidden=true}
 dragging=[e.pointerId,e.clientX,e.clientY];
 if(!locked)canvas.setPointerCapture(e.pointerId)
};
canvas.onpointermove=e=>{if(!locked&&dragging&&e.pointerId===dragging[0]){
 look(e.clientX-dragging[1],e.clientY-dragging[2],e.pointerType==='touch'?.005:.0036);
 dragging=[e.pointerId,e.clientX,e.clientY]
}};
canvas.onlostpointercapture=()=>dragging=null;
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===canvas;dragging=null});
document.addEventListener('mousemove',e=>{if(locked)look(e.movementX,e.movementY,.0022)});
canvas.onwheel=e=>{if(photo){$('lensMM').value=+ $('lensMM').value-Math.sign(e.deltaY)*3;$('lensMM').oninput()}};
let pad=$('pad');
function stick(e){let b=pad.getBoundingClientRect(),x=(e.clientX-b.left-b.width/2)/36,z=(e.clientY-b.top-b.height/2)/36,n=Math.max(hyp(x,z),1);
 joyX=x/n;joyY=z/n;pad.firstElementChild.style.transform='translate('+joyX*32+'px,'+joyY*32+'px)'}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);stick(e)};
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))stick(e)};
pad.onlostpointercapture=()=>{joyX=joyY=0;pad.firstElementChild.style.transform='none'};
function saveShot(){
 let w=canvas.width,h=canvas.height;
 canvas.toBlob(blob=>{
  if(!blob){toast('此裝置無法儲存相片');return}
  let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Hanami-'+w+'x'+h+'-'+Date.now()+'.png';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);toast('已輸出相片　'+w+' × '+h)
 },'image/png')
}
let count=0,nextUI=0,nextFPS=0,started=0;
function refresh(cam,t,info){
 let best=Infinity,near;
 for(let o of Object.values(poi)){let d=hyp(o.x-cam.p[0],o.z-cam.p[2]);if(d<best){best=d;near=o}}
 let [px,,pz]=cam.p;
 if(abs(px)<3.5&&pz>14&&pz<=20.5)near=poi.A3;
 // Shop entrances lie three metres either side of the street centre.
 else if(abs(px)<1.8&&pz>78&&pz<115)near=poi.E1;
 else if(abs(px)<5.2&&pz>64&&pz<=78)near=poi.A1;
 else if(abs(px)<2.75&&pz>=25&&pz<50)near=poi.C1;
 $('location').textContent=near.name;$('clock').textContent=hourText(hour);$('dial').innerHTML=icon(hour<6||hour>18.2?'moon':'sun');
 $('orient').style.transform='rotate('+cam.yaw+'rad)';
 active=auto||photo?null:nearest();$('hint').hidden=!active;
 if(active)$('hint').textContent=(touchActive()?'輕觸　':'E　')+active.label;
 if(cycle&&!modes.hidden)presentHour(hour);
 if(t>=nextFPS){$('stats').textContent=Math.round(count/Math.max(.001,t-started))+' FPS · '+canvas.width+' × '+canvas.height+' · '+info.draws+' calls · '+(info.tris/1e6).toFixed(2)+'M △';count=0;started=t;nextFPS=t+1}
}
function problem(e){
 console.error(e)
 $('boot').hidden=false
 const detail=String(e.message||e).slice(0,500)
 const heading=/載入材質|dynamically imported module|module script|Load failed|network error|fetch/i.test(detail)
  ?'無法完成下載，請確認網路連線後重新整理。'
  :detail==='WebGL 2'?'無法完成繪圖。請確認已啟用 WebGL 2 及硬體加速。':'無法完成繪圖。'
 $('status').textContent=heading+'\n'+detail
}
// Do not let a slow GPU serialize every pointer event behind a long WebGL frame.
let gpu,frameFence,frameInfo={draws:0,tris:0},lastDraw=0;
function canSubmit(){
 if(!frameFence)return true;
 const result=gpu.clientWaitSync(frameFence,0,0);
 if(result===gpu.TIMEOUT_EXPIRED)return false;
 gpu.deleteSync(frameFence);frameFence=null;
 return true
}
function tick(now){
 try{
 let dt=lastTime?clamp((now-lastTime)*.001,0,.068):.016;lastTime=now;
 if(!atlas.hidden||document.hidden){requestAnimationFrame(tick);return}
 seconds+=dt;if(cycle)hour=(hour+dt/31)%24;
 let cam=lastCam=festival.advance(dt,seconds);
 const handheldShift=window.hanamiFilm?.handheldOffset(seconds)||[0,0];
 cam.yaw+=handheldShift[0];cam.pitch+=handheldShift[1];
 if(!photo&&!hanamiChat.id&&innerHeight>innerWidth){
   let ratio=innerWidth/innerHeight;
   cam.fov=Math.min(89,Math.max(cam.fov,2*Math.atan(.42/ratio)*180/pi));
 }
 worldEye=cam.p;
 audioUpdate(cam.p[0],cam.p[2],hour,seconds);
 for(const door of doors)advanceDoor(door,dt);
 if(canSubmit()){
 tuneMobile(now);
 if(!capture)frameInfo=outputFrame(cam,seconds,Math.min(.25,seconds-lastDraw));
 count++;lastDraw=seconds;
 if(capture){capture=false;let q=quality;try{quality=3;shot4K=true;outputFrame(cam,seconds,0);saveShot()}
 catch(e){quality=q;shot4K=false;outputFrame(cam,seconds,0);saveShot()}finally{quality=q;shot4K=false}}
 frameFence=gpu.fenceSync(gpu.SYNC_GPU_COMMANDS_COMPLETE,0);
 gpu.flush()
 }
 if(seconds>nextUI){refresh(cam,now*.001,frameInfo);nextUI=seconds+.105}
 if(!ready){ready=true;$('boot').hidden=true;started=now*.001;count=0;nextFPS=started+1}
 requestAnimationFrame(tick)
 }catch(e){problem(e)}
}
// The fragment names a curated camera or any of the 46 numbered places.
const viewpoints={
 gate:[.82,86.4,.062,.149,54],shrine:[-1.41,20.35,-.019,.107,47],
 pond:[1.1,43,1.14,.012,52],tea:[1.64,51,1.12,-.018,51],
 blossom:[-56,40,.1,.076,57],blue:[-55,62,1.1,-.24,58],
 wisteria:[59,131,0,.102,58],maple:[4,-61,.12,.05,61],bamboo:[-22,-61,.12,.095,60]
};
// Fixed review views keep the normal player, collision and camera controls.
// name, X, Z, yaw, pitch, vertical field of view, hour
const reviewViews=Object.freeze([
 ["神社正面",-1.41,20.35,-0.019,0.107,47,8.25],
 ["參道鳥居",0.82,86.4,0.062,0.149,54,8.25],
 ["拜殿室內",0.38,-0.71,0.036,-0.087,68,9.2],
 ["櫻花林",-56,40,0.1,0.076,57,9.5],
 ["觀魚池",1.1,43,1.14,0.012,52,9],
 ["瀑布",11,25,-1.2,0.165,56,10.5],
 ["薰衣草",-54.5,94,0.68,-0.21,53,8.25],
 ["商店街",0.3,112,0.03,0.035,61,15.5],
 ["竹林",-22,-61,0.12,0.095,60,9],
 ["夜景神社",-1.41,20.35,-0.019,0.107,47,20.25]
]);
function reviewNumber(){
 if(!location.search)return 0;
 const params=new URLSearchParams(location.search);
 const number=params.get('shot')||'';
 return /^(?:[1-9]|10)$/.test(number)&&!location.hash?Number(number):0
}
function setView(x,z,yaw,pitch,angle){
 setMode('walk');resetTo({x,z,yaw});
 player.pitch=pitch;fov=angle;
 $('lensMM').value=Math.round(18/Math.tan(angle*pi/360));syncSliders()
}
function arrive(){
 const params=new URLSearchParams(location.search)
 if(params.get('visit')==='stage'&&!params.has('shot')&&!location.hash){
   const portrait=innerWidth<innerHeight
   setView(0,portrait?119.11:117.78,0,portrait?-.11:-.154,portrait?83:38)
   presentHour(params.get('time')==='night'?20.25:15)
   return
 }
 const link=location.hash.match(/^#visit-([a-z][0-9]{1,2})$/)
 const guest=hanamiCrowd.people.find(p=>p.id===(link?.[1]||params.get('visit')))
 for(const p of hanamiCrowd.people)p.awaiting=false
 if(guest&&(link||(!params.has('shot')&&!location.hash))){
   // Arrival links position the walker at ground level; the ordinary E / hand
   // control and line-of-sight checks are still required to begin chatting.
   const [x,z]=hanamiChat.approach(guest)
   setView(x,z,guest.yaw,guest.role==='kid'?-.368:guest.role==='vendor'?-.26:-.217,52)
   player.yaw=Math.atan2(player.x-guest.x,player.z-guest.z)
   presentHour(params.get('time')==='night'?20.25:8.25)
   guest.awaiting=true
   nextUI=0
   return
 }
 const shot=reviewNumber();
 if(shot){
  const [,x,z,yaw,pitch,angle,h]=reviewViews[shot-1];
  presentHour(h);
  setView(x,z,yaw,pitch,angle);
  return
 }
 const key=(typeof location==='object'?location.hash.slice(1):'').toLowerCase();
 if(key==='tour'){setMode('tour');return}
 const dest=poi[key.toUpperCase()];
 if(dest){setMode('walk');resetTo(dest);return}
 const frame=Object.prototype.hasOwnProperty.call(viewpoints,key)?viewpoints[key]:viewpoints.shrine;
 setView(...frame)
}
window.addEventListener('hashchange',arrive);
// The atlas is generated once, then read locally. Runtime files are selected
// before decoding so a phone never needs the desktop set in memory.
function selectArtwork(all,handheld){
 const core=all.slice(0,24)
 if(all.length===24)return core
 if(all.length!==83)throw Error('材質清單不一致')
 const start=handheld?24:45
 const extra=all.slice(start,start+21)
 // 12 material layers, three skies two landscape strips, blossom, grass, petals and orchard turf.
 return core.concat(extra,all.slice(66))
}
function loadArtwork(url){
 return new Promise((resolve,reject)=>{
  const img=new Image()
  let retry=0
  img.onload=()=>resolve(img)
  img.onerror=()=>{
   if(!url.startsWith('data:')&&retry++<2){
    setTimeout(()=>{img.src=url+(url.includes('?')?'&':'?')+'retry='+retry},retry*550)
    return
   }
   reject(Error('無法載入材質 '+url.slice(0,96)))
  }
  img.src=url
 })
}
async function init(){
 try{
 const T=await import('./vendor/three.module.js?v=4341a86c5d');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
 gpu=gl;
 if(!gl)throw Error('WebGL 2');
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();problem(Error('繪圖記憶體不足，請重新整理並降低畫質'))});
 const step=msg=>new Promise(r=>{$('status').textContent=msg;requestAnimationFrame(()=>r())});
 const artwork=Promise.all(selectArtwork(textureData,touchActive()||coarse).map(loadArtwork));
 roads();await step('正在鋪設石階與參道');terrain();await step('正在架設迴廊與木造殿堂');temples();garden();
 await step('正在栽植花木');botany();nature();craft();brocade();patina();wild();backdrops();indexWorld();festival.init();mapDraw();arrive();
 await step('正在調整光影');outputFrame=renderer(canvas,gl,await artwork,T);requestAnimationFrame(tick)
 }catch(e){problem(e)}
}
