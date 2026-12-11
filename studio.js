'use strict';
const $=id=>document.getElementById(id);
const scene=$('stage'), video=$('video'), treeScene=$('sky').dataset.scene==='kitty';
function createScene(){
  if(!treeScene)return makeSky($('sky'));
  try{return makeKittyTree($('sky'));}
  catch(error){
    $('tree-error').hidden=false;
    document.querySelectorAll('.tree-controls button').forEach(button=>{button.disabled=true;});
    console.warn('3D rendering unavailable',error);
    return null;
  }
}
const sky=createScene();
if(treeScene && document.getElementById('photoMenu')){
  document.getElementById('photoMenu').disabled=!sky;
  if(sky)void setupTreeAlbum(sky);
}
const names=treeScene?{auto:'圣诞树',burst:'烟花散开',gather:'聚成圣诞树',ring:'指尖星环'}:{auto:'自动演示',burst:'烟花绽放',gather:'星尘漩涡',ring:'指尖光环'};
const buttons=[...document.querySelectorAll('[data-effect]')];
let owner='auto',current='auto',pointer=null,cameraState='off',generation=0,stream,detector;
let quickTracker,precisionJob;
let lastVideoTime=-1,lastDetection=0,lastSeen=0,pending='',pendingSince=0;
function icons(){
  const paths={
    book:'M3 5 Q8 3 12 6 Q17 3 21 5 V19 Q17 17 12 20 Q7 17 3 19 Z M12 6 V20',
    camera:'M3 7 Q3 5 5 5 H14 Q16 5 16 7 V17 Q16 19 14 19 H5 Q3 19 3 17 Z M16 10 L21 7 V17 L16 14',
    expand:'M9 4 H4 V9 M15 4 H20 V9 M20 15 V20 H15 M9 20 H4 V15',
    shrink:'M4 9 H9 V4 M15 4 V9 H20 M20 15 H15 V20 M9 20 V15 H4',
    close:'M6 6 L18 18 M18 6 L6 18',
    palm:'M7.5 12 V6.5 Q7.5 4.6 9.5 5.9 V11 V3.8 Q9.5 1.8 12 3.5 V10.7 V3.3 Q12 1.1 14.4 3.2 V11 V5.3 Q14.4 3.4 16.8 5.1 V12.8 L18.7 9.9 Q20.9 8 21.2 10.8 L19.2 16 Q18 21.5 13.2 21.5 Q10 21.5 8 19 L3.4 12.8 Q2.3 10.4 4.7 10.6 L7.5 13.1 Z',
    fist:'M5 12 V9 Q5 6 8 7 V6.8 Q8 4.5 11 5.6 Q12.3 3.9 14.7 5.6 Q17.6 4.6 18.3 7.7 L18.7 10.7 Q21.5 9.8 21.1 12.2 L19 18.3 Q17.5 21.4 12.8 21.1 Q8 21 6.3 17.6 L3.7 12.9 Q3.1 10.6 5 10.7 L9.2 13.6 Q10.5 11.1 13.8 11.4 L17.6 11.6 M8 7 L8.5 10 M11 5.6 L11.7 9.5 M14.7 5.6 L15.5 9.3',
    pinch:'M5.7 14.2 Q3.2 11.5 5 10.2 Q6 9.6 8 11.6 L10.2 13.3 L12.3 11.1 Q13.6 9.5 11.6 8.2 L7.6 6 Q6 4.3 8.2 3.9 L14.6 6.7 Q17 7.7 18.4 10.2 L20 14 Q21.4 17.8 17.7 20.2 Q14 22.3 10.6 19.4 Z M11.7 8.4 L8.3 8 Q5.5 7.4 5.4 9 M17.2 8.2 L13.1 4.3'
  };
  for(const el of document.querySelectorAll('[data-icon]')){
    el.setAttribute('aria-hidden','true');el.width=el.height=72;const ctx=el.getContext('2d');ctx.scale(3,3);ctx.strokeStyle=getComputedStyle(el).color;
    ctx.lineWidth=el.classList.contains('gesture')?1.25:1.6;ctx.lineJoin=ctx.lineCap='round';ctx.stroke(new Path2D(paths[el.dataset.icon]));
  }
  for(const el of document.querySelectorAll('[data-graphic]')){
    el.setAttribute('aria-hidden','true');el.width=el.height=120;const c=el.getContext('2d');c.scale(2.4,2.4);c.translate(25,25);
    let seed=23;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const type=el.dataset.graphic,h={burst:334,gather:262,ring:191}[type];
    const glow=c.createRadialGradient(0,0,0,0,0,23);glow.addColorStop(0,'hsla('+h+',90%,55%,.34)');glow.addColorStop(1,'transparent');c.fillStyle=glow;c.fillRect(-25,-25,50,50);
    c.rotate(type==='ring'?-.36:-.12);c.lineCap='round';
    for(let i=0;i<105;i++){const n=r(),a=i*2.39996,rad=type==='burst'?5+n*15:type==='gather'?3+Math.sqrt(n)*16:14+n*4;
      const ang=type==='gather'?a+n*3:a, x=Math.cos(ang)*rad,y=Math.sin(ang)*rad*(type==='ring'?.48:type==='gather'?.78:1),hue=h+n*35;
      c.fillStyle='hsla('+hue+',100%,81%,'+(.45+r()*.52)+')';c.fillRect(x,y,.5+r()*.75,.5+r()*.75);
      if(type==='burst'&&i%2===0){c.strokeStyle='hsla('+hue+',95%,65%,.66)';c.lineWidth=.6;c.beginPath();c.moveTo(x*.46,y*.46);c.lineTo(x,y);c.stroke();}
    }
  }
}
icons();
function message(text,retry=false){
  $('feedback').textContent=text;
  $('retryPrecision').hidden=!retry;
  $('cameraNotice').hidden=!text&&!retry;
}
function sync(){
  const waiting=detector?'等待手掌':quickTracker?'轻量模式 · 请先张开手掌':'等待精细识别';
  const live=cameraState==='on',s=owner==='hand'?(detector?'手势 · ':'轻量手势 · ')+names[current]:live&&owner==='auto'?waiting:owner==='manual'?'手动 · '+names[current]:names.auto;
  if($('status').textContent!==s)$('status').textContent=s;
  $('indicator').classList.toggle('live',live);
  const hint=owner==='hand'?(treeScene?'张掌散开 · 握拳聚回树形':'移动手掌，牵引光迹'):live?'将一只手完整放入画面':treeScene?'拖动旋转 · 轻点挂件 · 双指缩放':'拖动夜空，牵引光迹';
  if($('hint').lastChild.textContent!==hint)$('hint').lastChild.textContent=hint;
  const selected=treeScene&&current==='auto'?'gather':current;
  for(const b of buttons)b.setAttribute('aria-pressed',String(selected===b.dataset.effect));
}
function select(mode,source){
  if(current===mode&&owner===source)return;
  current=mode;owner=source;sky.effect(mode,source==='hand');sync();
}
for(const b of buttons)b.addEventListener('click',()=>{
  if(current===b.dataset.effect&&owner==='manual'){select('auto','auto');return;}
  if(owner==='auto')sky.move(.5,.43,.86,0);
  select(b.dataset.effect,'manual');
});
function aim(e){const rect=$('sky').getBoundingClientRect();sky.move((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height,.9,(e.clientX-rect.left)/rect.width*2-1);}
if(treeScene && sky)bindTreeOrbit($('sky'),sky);
if(!treeScene){
$('sky').addEventListener('pointerdown',e=>{
  if(e.button!==0||pointer!==null)return;pointer=e.pointerId;$('sky').setPointerCapture(pointer);aim(e);
  if(owner==='auto'||owner==='hand')select('burst','manual');else if(current==='burst')sky.burst();
});
$('sky').addEventListener('pointermove',e=>{if(e.pointerId===pointer)aim(e);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('sky').addEventListener(event,e=>{if(e.pointerId===pointer)pointer=null;});
$('sky').addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))return;e.preventDefault();
  const [x,y]=sky.center();sky.move(x+(e.key==='ArrowRight'?.05:e.key==='ArrowLeft'?-.05:0),y+(e.key==='ArrowDown'?.05:e.key==='ArrowUp'?-.05:0));
  if(owner!=='manual')select('burst','manual');if(e.key===' ')sky.burst();
});
}
const clamp=n=>Math.max(0,Math.min(1,n));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function poseOf(world,screen){
  const fingers=[5,9,13,17].map(i=>{
    const [m,p,d,t]=world.slice(i,i+4);
    const length=distance(m,p)+distance(p,d)+distance(d,t);
    const straight=clamp((distance(m,t)/Math.max(.00001,length)-.55)/.42);
    const reach=distance(world[0],t)/Math.max(.00001,distance(world[0],m));
    return straight*clamp((reach-1.01)/.60);
  });
  const extension=clamp((fingers.reduce((a,b)=>a+b,0)/4-.04)/.91);
  const palmWidth=Math.max(.00001,distance(world[5],world[17]));
  const fingerFan=clamp((distance(world[8],world[20])/palmWidth-.68)/.9);
  const thumbSpan=clamp((distance(world[4],world[17])/palmWidth-.7)/.9);
  const amount=extension*(.55+.34*fingerFan+.11*thumbSpan);
  const pinch=distance(world[4],world[8])/palmWidth;
  const otherOpen=Math.max(...fingers.slice(1));
  const ring=pinch<(current==='ring'?.44:.36)&&otherOpen>.35;
  const shape=ring?'ring':extension<(current==='gather'?.38:.27)?'gather':'burst';
  const ids=shape==='ring'?[4,8]:[0,5,9,13,17];
  const avg=axis=>ids.reduce((n,i)=>n+screen[i][axis],0)/ids.length;
  let angle=Math.atan2(screen[5].y-screen[17].y,screen[17].x-screen[5].x);
  if(angle>Math.PI/2)angle-=Math.PI;if(angle< -Math.PI/2)angle+=Math.PI;
  return {shape,x:clamp((1-avg('x')-.5)*1.28+.5),y:clamp((avg('y')-.5)*1.28+.5),amount,angle};
}
async function startPrecision(){
  if (cameraState!=='on' || precisionJob || detector) return;
  if (typeof AbortController==='undefined' || typeof WebAssembly==='undefined') {
    message('当前浏览器使用轻量识别，张掌或握拳即可控制烟花。');
    return;
  }
  const job=new AbortController();
  precisionJob=job;
  try {
    const result=await loadPrecisionHands(job.signal,text=>{
      if (precisionJob===job) message((quickTracker?'请先张开手掌。':'')+text);
    });
    if (precisionJob!==job || cameraState!=='on') {result.close();return;}
    detector=result; pending=''; lastVideoTime=-1; sync(); message('');
  } catch (err) {
    if (precisionJob===job && !job.signal.aborted) {
      const reason=/^(识别组件加载超时|当前浏览器未能初始化 WebAssembly|精细识别资源下载未完成|精细识别下载超时|精细识别引擎启动超时)$/.test(err.message)?err.message:'精细识别未能启动';
      message(reason+'。可继续用轻量手势。',true);
    }
  } finally {
    job.abort();
    if (precisionJob===job) precisionJob=null;
  }
}
function stopCamera(note=''){
  precisionJob?.abort();precisionJob=null;
  detector?.close();detector=null;quickTracker=null;
  generation++;stream?.getTracks().forEach(t=>t.stop());stream=null;video.pause();video.srcObject=null;video.hidden=true;
  cameraState='off';$('camtext').textContent='开启摄像头';$('camera').setAttribute('aria-pressed','false');
  lastVideoTime=-1;lastSeen=0;pending='';if(owner==='hand')select('auto','auto');sync();message(note);
}
async function toggleCamera(){
  if(cameraState!=='off'){stopCamera();return;}
  if(!navigator.mediaDevices?.getUserMedia||location.protocol==='file:'){message('摄像头需要在线网页或本机预览。也可以直接拖动夜空体验。');return;}
  const run=++generation;cameraState='starting';$('camtext').textContent='取消开启';message('请允许浏览器使用摄像头。');
  try{
    const acquired=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}}});
    if(run!==generation){acquired.getTracks().forEach(t=>t.stop());return;}
    stream=acquired;
    if(document.hidden){stopCamera();return;}
    video.hidden=false;video.srcObject=stream;
    message('正在打开镜头预览…');
    const videoStartTimer=setTimeout(()=>{if(run===generation && cameraState==='starting')stopCamera('镜头预览启动超时，请重新开启摄像头。');},12000);
    try {await video.play();} finally {clearTimeout(videoStartTimer);}
    if(run!==generation)return;
    quickTracker=makeQuickHandTracker();
    cameraState='on';lastVideoTime=-1;lastSeen=0;
    $('camtext').textContent='关闭摄像头';$('camera').setAttribute('aria-pressed','true');select('auto','auto');sync();message('');
    stream.getVideoTracks()[0].addEventListener('ended',()=>{if(run===generation)stopCamera('镜头已断开，可以拖动夜空继续体验。');},{once:true});
    void startPrecision();
  }catch(e){
    if(run!==generation)return;const errors={NotAllowedError:'摄像头权限未开启。请在浏览器中允许访问，或直接拖动夜空。',NotReadableError:'摄像头正被其他程序占用，关闭占用后可以重试。',NotFoundError:'没有找到摄像头，可以点击下方效果，再拖动夜空。'};
    stopCamera(errors[e.name]||'手势识别启动失败。请重试，或直接拖动夜空。');
  }
}
function read(now){
  if(cameraState==='on'&&video.readyState>=2&&now-lastDetection>(detector?72:110)&&video.currentTime!==lastVideoTime){
    lastDetection=now;lastVideoTime=video.currentTime;
    try{
      let p;
      if(detector){
        const result=detector.detectForVideo(video,now),screen=result.landmarks[0];
        if(screen)p=poseOf(result.worldLandmarks?.[0]||screen,screen);
      }else if(quickTracker){p=quickTracker(video);}
      if(p&&pointer===null){
        lastSeen=now;
        sky.move(p.x,p.y,p.amount,p.angle);
        if(p.shape!==pending){pending=p.shape;pendingSince=now;}
        if(now-pendingSince>=95)select(p.shape,'hand');
      }else if(!p){pending='';if(owner==='hand'&&now-lastSeen>1000)select('auto','auto');}
    }catch{
      if(detector){
        detector.close();detector=null;pending='';sync();
        message('精细识别已中断，已切回轻量手势。',true);
      }else if(quickTracker){
        quickTracker=null;message('当前浏览器无法读取轻量预览。可用触屏操控。',!precisionJob);
      }
    }
  }
  requestAnimationFrame(read);
}
$('camera').addEventListener('click',toggleCamera);requestAnimationFrame(read);
$('retryPrecision').addEventListener('click',startPrecision);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream)stopCamera();});
window.addEventListener('pagehide',()=>stopCamera());
$('guide').addEventListener('click',()=>$('help').showModal());$('close').addEventListener('click',()=>$('help').close());
$('help').addEventListener('click',e=>{const d=$('help'),r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();});
function fullUI(){const on=document.fullscreenElement||scene.classList.contains('expanded');$('full').title=on?'退出全屏':'全屏欣赏';$('full').setAttribute('aria-label',$('full').title);$('full').querySelector('canvas').dataset.icon=on?'shrink':'expand';icons();}
$('full').addEventListener('click',async()=>{if(document.fullscreenElement)await document.exitFullscreen();else if(scene.classList.contains('expanded'))scene.classList.remove('expanded');else{try{await scene.requestFullscreen();}catch{scene.classList.add('expanded');}}fullUI();});
document.addEventListener('fullscreenchange',fullUI);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&scene.classList.contains('expanded')){scene.classList.remove('expanded');fullUI();}});
