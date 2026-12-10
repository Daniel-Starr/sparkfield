'use strict';
function makeSky(canvas) {
  const c=canvas.getContext('2d',{alpha:false}), back=document.createElement('canvas');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const TAU=Math.PI*2, clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
  const rand=(a,b)=>a+Math.random()*(b-a);
  let width=1,height=1,dpr=1,unit=1,clock=0,last=0,lastEmit=0,lastAuto=0,index=0,seeded=false;
  let mode='auto',px=.53,py=.42,tx=px,ty=py,spread=.9,tilt=0,energy=0,motion=0;
  let clouds=[],comets=[],rings=[],pointerTrail=[],bolts=[];
  let orbStrength=0,ringBlend=0,starHue=275;
  let palmCloud=null, palmOpening=0;
  const formations=Array.from({length:200},(_,i)=>({a:i*2.399963,r:Math.sqrt((i+.4)/200),z:rand(-1,1),s:rand(.4,1.45),j:Math.random()}));
  const skyColors=[332,43,271,201,18,164,300];
  const drawChristmas=makeChristmasScene();
  const glowCache=new Map();
  function glowSprite(hue){
    const bin=(Math.round((hue+3600)%360/6)*6)%360;
    if(glowCache.has(bin))return glowCache.get(bin);
    const el=document.createElement('canvas');el.width=el.height=64;
    const g=el.getContext('2d'),v=g.createRadialGradient(32,32,0,32,32,32);
    v.addColorStop(0,'hsla('+bin+',100%,87%,.98)');v.addColorStop(.09,'hsla('+bin+',100%,69%,.82)');
    v.addColorStop(.28,'hsla('+bin+',98%,59%,.28)');v.addColorStop(.65,'hsla('+bin+',95%,55%,.055)');v.addColorStop(1,'transparent');
    g.fillStyle=v;g.fillRect(0,0,64,64);glowCache.set(bin,el);return el;
  }
  function glow(x,y,r,h,a){if(a<=.001||r<.15)return;c.globalAlpha=clamp(a);c.drawImage(glowSprite(h),x-r,y-r,r*2,r*2);c.globalAlpha=1;}
  function background(){
    back.width=Math.round(width*dpr);back.height=Math.round(height*dpr);
    const g=back.getContext('2d');g.scale(dpr,dpr);let seed=197357;
    const pick=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    function haze(x,y,r,col){
      const v=g.createRadialGradient(x,y,0,x,y,r);v.addColorStop(0,col);v.addColorStop(1,'transparent');g.fillStyle=v;g.fillRect(x-r,y-r,r*2,r*2);
    }
    const v=g.createLinearGradient(0,0,0,height);v.addColorStop(0,'#090b1b');v.addColorStop(.50,'#15152e');v.addColorStop(.85,'#29203a');v.addColorStop(1,'#141424');
    g.fillStyle=v;g.fillRect(0,0,width,height);
    haze(width*.60,height*.55,width*.46,'rgba(80,34,90,.27)');haze(width*.22,height*.43,width*.32,'rgba(24,42,88,.27)');
    for(let i=0;i<Math.round(width*height/1650);i++){
      const x=pick()*width,y=pick()*height*.87,r=pick();
      g.fillStyle='rgba(213,217,255,'+(r*.48+.12)+')';g.beginPath();g.arc(x,y,.30+r*.55,0,TAU);g.fill();
      if(r>.983){g.strokeStyle='#b7c4f961';g.lineWidth=.6;g.beginPath();g.moveTo(x-2.5,y);g.lineTo(x+2.5,y);g.moveTo(x,y-2.5);g.lineTo(x,y+2.5);g.stroke();}
    }
    function ridge(base,amp,phase,color){
      g.fillStyle=color;g.beginPath();g.moveTo(0,height);
      for(let x=0;x<=width+3;x+=3){const s=x/width;
        const y=height*(base+amp*(Math.sin(10*s+phase)*.53+Math.sin(s*24+phase*2)*.28+Math.sin(s*59-phase)*.1+Math.sin(s*123)*.032));
        g.lineTo(x,y);}
      g.lineTo(width,height);g.closePath();g.fill();
    }
    ridge(.807,.068,1.7,'#242036');ridge(.851,.058,.1,'#191a2a');ridge(.883,.045,2.6,'#111421');
    const horizon=height*.907;
    for(let i=0;i<width/4;i++){
      const x=pick()*width,bw=1+pick()*5,bh=.8+pick()**4*height*.048;
      g.fillStyle='#101321';g.fillRect(x,horizon-bh,bw,bh);
      if(pick()>.74){g.fillStyle='rgba(239,186,159,'+(.15+pick()*.49)+')';g.fillRect(x+.6,horizon-bh+2,1.2,.9);}
    }
    const lake=g.createLinearGradient(0,horizon,0,height);lake.addColorStop(0,'#1a1929');lake.addColorStop(1,'#0c101b');
    g.fillStyle=lake;g.fillRect(0,horizon,width,height-horizon);
    for(let i=0;i<width*.72;i++){
      const t=pick(),x=pick()*width,y=horizon+t*(height-horizon);
      g.fillStyle='rgba(160,130,171,'+(.035+pick()*.09)+')';g.fillRect(x,y,1+t*pick()*11,.45+pick()*.45);
    }
  }
  function resize(){
    const rect=canvas.getBoundingClientRect();if(rect.width<2)return;
    width=rect.width;height=rect.height;dpr=Math.min(devicePixelRatio||1,1.8);unit=Math.min(height,width*.79);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    c.setTransform(dpr,0,0,dpr,0,0);background();
    if(!seeded){seeded=true;initialShow();}render(0);
  }
  function createCloud(x,y,hue,size,age,kind){
    const narrow=width/height<1.1;
    const count=Math.round((narrow?164:256)*(.70+.28*size));
    const group={x,y,hue,size,age,life:2.85,stars:[]};
    for(let i=0;i<count;i++){
      let a=i*2.39996+rand(-.065,.065),z=rand(-1,1),projection=Math.sqrt(1-z*z);
      const core=i%5===0, speed=size*(core?rand(.22,.55):rand(.73,1.12));
      if(kind===1&&!core){a=TAU*i/count;projection=rand(.87,1.02);}
      const sh=core?(hue>285&&hue<355?rand(22,50):hue+rand(26,63)):hue+rand(-16,16);
      const s={vx:Math.cos(a)*speed*projection,vy:Math.sin(a)*speed*projection*(kind===2?.80:.98),drag:rand(1.06,1.42),
        gravity:rand(.055,.11)*(kind===2?1.65:1),life:rand(1.45,2.75),w:rand(.6,1.48),hue:sh,seed:Math.random(),core,
        color:'hsl('+Math.round(sh)+',99%,'+(core?77:66)+'%)',hot:'hsl('+Math.round(sh)+',100%,88%)'};
      group.stars.push(s);
    }
    return group;
  }
  function blossom(x,y,hue,size=1,age=0,kind=0){
    clouds.push(createCloud(x,y,hue,size,age,kind));
    if(clouds.length>10)clouds.shift();
  }
  function initialShow(){
    const portrait=width/height<1;
    blossom(portrait?.58:.58,.38,328,portrait?1.05:1.40,.69);
    blossom(portrait?.18:.24,.50,218,.68,.93,1);
    blossom(portrait?.81:.82,.53,40,.63,.58,2);
    blossom(.39,.64,278,.37,1.01);
    bolts.push({x:.58,y:.38,age:.74,hue:330},{x:.24,y:.50,age:.94,hue:218},{x:.82,y:.53,age:.62,hue:40});
  }
  function launch(x,y,hue,size,kind=0){
    bolts.push({x,y,hue,age:0});
    blossom(x,y,hue,size,0,kind);
  }
  function move(x,y,openness=spread,angle=tilt){
    const nx=clamp(x,.02,.98),ny=clamp(y,.025,.90);
    motion=Math.min(1,motion+Math.hypot(nx-tx,ny-ty)*4);
    tx=nx;ty=ny;spread=clamp(openness);tilt=angle;
  }
  function effect(next,fromHand=false){
    const usePalm=fromHand && (next==='gather' || next==='burst');
    if(next===mode && usePalm===Boolean(palmCloud))return;
    if(usePalm){
      // The same sparks survive the gather/burst threshold while the hand opens and closes.
      if(!palmCloud){
        palmCloud=createCloud(tx,ty,327,1,1,0);
        palmOpening=0;
        clouds.length=0;
        bolts.length=0;
      }
    }else{
      palmCloud=null;
      if(next==='burst'){
        const size=mode==='gather'?1.07+energy*.65:.83+spread*.37;
        launch(tx,ty,starHue,size,0);lastEmit=clock;
      }
    }
    mode=next;if(next!=='gather')energy=0;
    if(next==='auto')lastAuto=clock-.40;
  }
  function burst(){launch(tx,ty,(starHue+30)%360,.94+energy*.53,Math.floor(Math.random()*3));}
  function drawBolt(b){
    const f=Math.max(0,1-b.age/1.35),x=b.x*width,y=b.y*height,base=height*.9;
    if(!f)return;
    const g=c.createLinearGradient(x,y,x,base);g.addColorStop(0,'hsla('+b.hue+',98%,78%,'+f*.61+')');g.addColorStop(1,'transparent');
    c.strokeStyle=g;c.lineWidth=.9;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+5,y+(base-y)*.3,x-4,base-20,x-4,base);c.stroke();
    for(let i=0;i<13;i++){
      const p=(i+.5)/13;
      const yy=y+(base-y)*p+b.age*6,xx=x+Math.sin(i*37.1)*2.2*p;
      glow(xx,yy,1.3+(1-p)*1.4,b.hue,f*(1-p)*.68);
    }
  }
  function drawCloud(b,scale=unit*.45){
    const t=b.age,x=b.x*width,y=b.y*height;
    const fog=Math.sin(Math.min(t/.9,1)*Math.PI*.5)*Math.exp(-t*.93);
    glow(x,y,scale*1.04*b.size,b.hue,.35*fog);
    glow(x,y,scale*.19*b.size,b.hue,.85*Math.exp(-t*2.1));
    const reflection=clamp(1-t/2);
    c.globalAlpha=reflection*.21;c.fillStyle='hsl('+b.hue+',80%,64%)';
    for(let n=0;n<14;n++){
      const offset=Math.sin(n*51+b.x*40)*(.016+n*.001)*width,yy=(.907+n*.0057)*height;
      c.fillRect(x+offset,yy,2+n*.6,.65);
    }
    c.globalAlpha=1;
    const shimmer=b===palmCloud?clock:t;
    for(const s of b.stars){
      if(t>s.life)continue;
      const fade=clamp(1-(t-.18)/(s.life-.12)),u=Math.max(0,t-(.32+.29*s.seed)*Math.min(1,t*6));
      const travel=(1-Math.exp(-s.drag*t))/s.drag,old=(1-Math.exp(-s.drag*u))/s.drag,mid=(t+u)/2,mt=(1-Math.exp(-s.drag*mid))/s.drag;
      const dx=x+s.vx*travel*scale,dy=y+s.vy*travel*scale+s.gravity*t*t*scale;
      const ox=x+s.vx*old*scale,oy=y+s.vy*old*scale+s.gravity*u*u*scale;
      const mx=x+s.vx*mt*scale,my=y+s.vy*mt*scale+s.gravity*mid*mid*scale;
      const twinkle=t<.8?1:.72+.28*Math.sin(shimmer*14+s.seed*70)**2;
      c.strokeStyle=s.color;c.lineWidth=Math.max(.55,s.w*(1+fade*.37));c.globalAlpha=Math.sqrt(fade)*twinkle*.98;
      c.beginPath();c.moveTo(ox,oy);c.quadraticCurveTo(mx,my,dx,dy);c.stroke();
      c.globalAlpha=Math.sqrt(fade)*twinkle;c.fillStyle=s.hot;c.fillRect(dx-.65,dy-.65,s.w*1.25,s.w*1.25);
      if(s.seed>.28)glow(dx,dy,(3.6+s.w*2.7)*Math.min(1.3,width/650+.30),s.hue,Math.sqrt(fade)*twinkle*.91);
      if(s.seed>.42&&t>.24){
        c.fillStyle=s.hot;
        for(let j=1;j<=4;j++){
          const f=j*.19+.07*s.seed,st=Math.max(0,t-f*(t-u)*1.5),travelAt=(1-Math.exp(-s.drag*st))/s.drag;
          const xx=x+s.vx*travelAt*scale+Math.sin(j*48+s.seed*98)*1.45,yy=y+s.vy*travelAt*scale+s.gravity*st*st*scale+f*2.1;
          c.globalAlpha=fade*(.82-.52*f)*twinkle;c.fillRect(xx,yy,.8+s.seed*.5,.8+s.seed*.5);
        }
      }
      if(s.seed>.55&&t>.29){
        const e=Math.max(0,u-.09),et=(1-Math.exp(-s.drag*e))/s.drag;
        c.fillStyle=s.hot;c.globalAlpha=Math.sqrt(fade)*.75;c.fillRect(x+s.vx*et*scale,y+s.vy*et*scale+s.gravity*e*e*scale+1.5,.88,.88);
      }
    }
    c.globalAlpha=1;
  }
  function drawOrb(){
    if(orbStrength<.008)return;
    const x=px*width,y=py*height,ring=ringBlend;
    const base=palmCloud?(.032+.065*palmOpening)*unit:(.13+spread*.046)*unit;
    const rotation=clock*(.82+energy*.16),lean=tilt*.63+.16*Math.sin(clock*.65);
    const cs=Math.cos(lean),sn=Math.sin(lean);
    glow(x,y,base*(ring?2.55:2.08),starHue,.27*orbStrength);
    for(const p of formations){
      const a=p.a+rotation*(1.12-p.r*.48),wobble=Math.sin(a*3+clock*.8+p.z);
      const radius=base*((1-ring)*p.r*(1+.11*wobble)+ring*(.93+.095*p.z+.04*wobble));
      const ang=a+(1-ring)*p.r*3.8;
      const lx=Math.cos(ang)*radius,ly=Math.sin(ang)*radius*(.56+ring*.07)+(1-ring)*p.z*base*.2;
      const dx=x+lx*cs-ly*sn,dy=y+lx*sn+ly*cs;
      const hue=starHue+p.z*52+p.r*32,alpha=orbStrength*(.37+.63*p.s/1.45);
      glow(dx,dy,(1.2+p.s*2.5)*Math.min(1.25,width/720+.5),hue,alpha*.83);
      c.globalAlpha=alpha;c.fillStyle='hsl('+Math.round(hue)+',100%,84%)';c.fillRect(dx,dy,p.s+0.45,p.s+.45);
      if(p.j>.55){c.strokeStyle='hsl('+Math.round(hue)+',95%,63%)';c.globalAlpha=alpha*.47;c.lineWidth=p.s*.8;c.beginPath();c.moveTo(dx,dy);c.lineTo(dx+(Math.sin(ang)*cs+Math.cos(ang)*sn*.6)*base*.072,dy+(Math.sin(ang)*sn-Math.cos(ang)*cs*.6)*base*.072);c.stroke();}
    }
    c.globalAlpha=1;if(ring<.7)glow(x,y,base*.35,starHue,.8*orbStrength*(1-ring));
  }
  function render(dt){
    c.globalCompositeOperation='source-over';c.globalAlpha=1;c.drawImage(back,0,0,width,height);
    c.globalCompositeOperation='lighter';c.lineCap='round';
    for(const b of bolts){b.age+=dt;drawBolt(b);}bolts=bolts.filter(b=>b.age<1.4);
    for(const b of clouds){b.age+=dt;drawCloud(b);}clouds=clouds.filter(b=>b.age<b.life);
    if(palmCloud){
      palmCloud.x=px;
      palmCloud.y=py;
      drawCloud(palmCloud,Math.min(width,height)*(.025+.63*palmOpening));
    }
    drawOrb();
    for(let i=0;i<pointerTrail.length;i++){
      const p=pointerTrail[i];p.age+=dt;
      const brightness=clamp(1-p.age/.7);
      if(i>0){const q=pointerTrail[i-1];c.strokeStyle='hsl('+p.hue+',96%,73%)';c.globalAlpha=brightness*.65;c.lineWidth=.9+brightness*1.5;c.beginPath();c.moveTo(q.x*width,q.y*height);c.lineTo(p.x*width,p.y*height);c.stroke();}
      glow(p.x*width,p.y*height,4.5,p.hue,brightness*.40);
    }
    pointerTrail=pointerTrail.filter(p=>p.age<.7);
    for(const s of comets){s.age+=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=dt*.075;glow(s.x*width,s.y*height,s.r,s.hue,clamp(1-s.age/s.life)*.85);}
    comets=comets.filter(s=>s.age<s.life);
    if(mode!=='auto')glow(px*width,py*height,9+spread*3,starHue,.95);
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
    drawChristmas(c,width,height,palmCloud?palmOpening:.45,reduced.matches?0:clock);
  }
  function frame(ms){
    const dt=Math.min(.05,last?(ms-last)/1000:.016);last=ms;
    if(!document.hidden){
      clock+=dt;
      if(mode==='auto'){
        if(clock-lastAuto>(reduced.matches?2.4:1.06)){
          const places=[[.49,.34],[.74,.41],[.27,.43],[.61,.29],[.37,.55],[.82,.46],[.50,.51]];
          const pair=places[index%places.length];launch(pair[0]+rand(-.035,.035),pair[1]+rand(-.065,.045),skyColors[index%skyColors.length],rand(.64,1.23),index%3);index++;lastAuto=clock;
        }
      }else{
        const follow=1-Math.exp(-dt*12),oldX=px,oldY=py;px+=(tx-px)*follow;py+=(ty-py)*follow;
        const dist=Math.hypot(px-oldX,py-oldY);motion*=Math.exp(-dt*4.0);
        starHue=(250+tx*120+clock*10+tilt*28)%360;
        if(dist>.00035){pointerTrail.push({x:px,y:py,hue:starHue,age:0});for(let i=0;i<Math.min(6,Math.ceil(dist*600));i++)comets.push({x:px,y:py,vx:rand(-.04,.04),vy:rand(-.065,.04),age:0,life:rand(.26,.70),r:rand(2,5),hue:starHue+rand(-22,26)});}
        if(palmCloud){
          palmOpening+=(spread-palmOpening)*(1-Math.exp(-dt*16));
        }else if(mode==='burst'&&clock-lastEmit>Math.max(.35,1.14-spread*.45-motion*.26)){
          const h=(starHue+index++*27)%360;
          blossom(px+rand(-.027,.027),py+rand(-.022,.022),h,.47+spread*.76,0,index%3);lastEmit=clock;
        }
        if(mode==='gather')energy=clamp(energy+dt*.49);
      }
      const orbTarget=palmCloud?clamp(1-palmOpening/.32):Number(mode==='gather'||mode==='ring');
      orbStrength+=(orbTarget-orbStrength)*(1-Math.exp(-dt*5));
      ringBlend+=((mode==='ring'?1:0)-ringBlend)*(1-Math.exp(-dt*4));
      render(dt);
    }
    requestAnimationFrame(frame);
  }
  resize();new ResizeObserver(resize).observe(canvas);requestAnimationFrame(frame);
  return {move,effect,burst,center:()=>[tx,ty],get mode(){return mode;}};
}

