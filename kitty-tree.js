'use strict';

function bindTreeOrbit(canvas,tree){
  const contacts=new Map();
  let tapped=false,startX=0,startY=0;
  const separation=()=>{const [a,b]=contacts.values();return Math.hypot(a.x-b.x,a.y-b.y);};
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);
    tree.setDragging(true);tapped=contacts.size===1;startX=e.clientX;startY=e.clientY;
  });
  canvas.addEventListener('pointermove',e=>{
    const old=contacts.get(e.pointerId);if(!old)return;
    const prior=contacts.size===2?separation():0;
    const dx=e.clientX-old.x,dy=e.clientY-old.y;old.x=e.clientX;old.y=e.clientY;
    if(prior>2){tree.zoomBy(separation()/prior);tapped=false;}
    else if(contacts.size===1){tree.orbitBy(dx,dy);if(Math.hypot(e.clientX-startX,e.clientY-startY)>5)tapped=false;}
  });
  function end(e){
    if(!contacts.delete(e.pointerId))return;
    if(tapped && e.type==='pointerup'){
      const r=canvas.getBoundingClientRect();
      tree.poke((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,e.pointerType!=='mouse');
    }
    tapped=false;tree.setDragging(contacts.size>0);
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(name=>canvas.addEventListener(name,end));
  canvas.addEventListener('wheel',e=>{e.preventDefault();tree.zoomBy(Math.exp(-e.deltaY*.0013));},{passive:false});
  canvas.addEventListener('keydown',e=>{
    const turns={ArrowLeft:[-11,0],ArrowRight:[11,0],ArrowUp:[0,9],ArrowDown:[0,-9]};
    if(turns[e.key]){e.preventDefault();tree.orbitBy(...turns[e.key]);}
    if(e.key==='+' || e.key==='=')tree.zoomBy(1.1);
    if(e.key==='-')tree.zoomBy(1/1.1);
  });
}

function makeKittyTree(canvas) {
  const T=THREE, TAU=Math.PI*2, count=64;
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.outputEncoding=T.sRGBEncoding;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.85;
  const scene=new T.Scene(), world=new T.Group(), camera=new T.PerspectiveCamera(38,1,.1,70);
  scene.add(world);
  scene.add(new T.HemisphereLight(0xfff3e9,0x80798e,.72));
  for(const [x,y,z,color,power] of [[-4,7,6,0xfff1db,1.16],[5,2,3,0xffd0de,.29],[-1,4,-5,0xc5fff0,.84]]){
    const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);scene.add(light);
  }
  let seed=127636;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const kittyMesh=new T.InstancedMesh(makeKittyGeometry(T),new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.045}),count);
  kittyMesh.name='Hello Kitty ornaments';kittyMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);kittyMesh.frustumCulled=false;world.add(kittyMesh);
  const unit=new T.Object3D(), slots=[], base=-2.72, height=5.96;
  const tiers=[16,13,11,9,7,5,3];
  const treeRadius=u=>2.47*Math.pow(Math.max(.005,1-u),.88);
  const photos=typeof makePhotoOrnaments==='function'?makePhotoOrnaments(T,world,treeRadius,base,height):null;
  tiers.forEach((n,row)=>{
    for(let j=0;j<n;j++){
      const u=.06+row*.136+(j/n-.5)*.056;
      const a=TAU*j/n+row*2.25,r=treeRadius(u);
      const i=slots.length,dir=(i+.5)/count*2-1,rad=Math.sqrt(1-dir*dir),theta=i*2.39996;
      slots.push({a,u,s:.438-.065*u,kick:0,
        tree:new T.Vector3(r*Math.sin(a),base+height*u,r*Math.cos(a)),
        scatter:new T.Vector3(Math.cos(theta)*rad*3.56,dir*3.35+.04,Math.sin(theta)*rad*2.75),
        ring:new T.Vector3(2.84*Math.cos(theta),1.23*Math.sin(theta)+.28*Math.cos(theta*4),2.25*Math.sin(theta))});
    }
  });
  const decorations=new T.Group();world.add(decorations);
  const wireMats=[];
  const mastMat=new T.MeshStandardMaterial({color:0xcf9e61,metalness:.36,roughness:.43,transparent:true,opacity:.88});
  const mast=new T.Mesh(new T.CylinderGeometry(.028,.12,height+.40,16),mastMat);
  mast.position.y=base+height*.5-.14;decorations.add(mast);wireMats.push([mastMat,.88]);
  function line(points,color,opacity=1,parent=decorations){
    const mat=new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false});
    const obj=new T.Line(new T.BufferGeometry().setFromPoints(points),mat);parent.add(obj);
    if(parent===decorations)wireMats.push([mat,opacity]);return obj;
  }
  function helix(u,phase){
    const a=TAU*4.4*u+phase,r=treeRadius(u)*1.025;
    return new T.Vector3(Math.sin(a)*r,base+height*u,Math.cos(a)*r);
  }
  for(const [phase,color] of [[0,0xffdf98],[.10,0xc7a574],[Math.PI,0xffc5cf]]){
    line(Array.from({length:320},(_,i)=>helix(i/319,phase)),color,.92);
  }
  // Golden strings for the 64 hanging ornaments.
  const stringEnds=[];
  slots.forEach(slot=>{let p=slot.tree.clone();p.y+=slot.s*.94;stringEnds.push(p.x,p.y,p.z,p.x,p.y+.18,p.z);});
  const strings=new T.BufferGeometry();strings.setAttribute('position',new T.Float32BufferAttribute(stringEnds,3));
  const threadMat=new T.LineBasicMaterial({color:0xe8ce99,transparent:true,opacity:.7});
  decorations.add(new T.LineSegments(strings,threadMat));wireMats.push([threadMat,.7]);

  const pearlMat=new T.MeshStandardMaterial({roughness:.22,metalness:.24,transparent:true});
  const pearls=new T.InstancedMesh(new T.SphereGeometry(1,10,8),pearlMat,192);
  const pearlColors=[0xfcd2c2,0xffe4a6,0x9ae2cf,0xfffded,0xc4aaca];
  for(let i=0;i<192;i++){
    unit.position.copy(helix((i+.4)/192,i%2*Math.PI));
    unit.scale.setScalar(i%4===0?.106:.034);unit.updateMatrix();pearls.setMatrixAt(i,unit.matrix);
    pearls.setColorAt(i,new T.Color(pearlColors[i%5]).convertSRGBToLinear());
  }
  decorations.add(pearls);wireMats.push([pearlMat,1]);
  // Thousands of tiny lights fill the conical canopy; the same vertices fly out with the ornaments.
  const positions=[],outer=[],colors=[],sizes=[],phases=[];
  for(let i=0;i<5200;i++){
    const u=1-Math.sqrt(rand()),a=rand()*TAU,r=treeRadius(u)*Math.sqrt(.15+.85*rand());
    positions.push(Math.cos(a)*r,base+height*u,Math.sin(a)*r);
    const d=rand()*2-1,rr=2.3+rand()*1.15,plane=Math.sqrt(1-d*d);
    outer.push(Math.cos(a)*rr*plane,d*rr,Math.sin(a)*rr*plane);
    const color=new T.Color([0x6ebda6,0xc5e9bf,0xe6ce99,0xeab1c5,0x488e7b][i%5]);
    colors.push(color.r,color.g,color.b);sizes.push(rand()**3*3.5+.7);phases.push(rand()*TAU);
  }
  const geo=new T.BufferGeometry();
  for(const [key,data,n] of [['position',positions,3],['outside',outer,3],['color',colors,3],['size',sizes,1],['phase',phases,1]])
    geo.setAttribute(key,new T.Float32BufferAttribute(data,n));
  const uniforms={amount:{value:0},time:{value:0},pixels:{value:1}};
  const glow=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,
    vertexShader:'attribute vec3 outside;attribute float size,phase;uniform float amount,time,pixels;varying vec3 tint;void main(){vec3 p=mix(position,outside,amount);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*pixels*10./(-mv.z),.65,9.);tint=color*(.5+.32*sin(time*1.8+phase)+.27*amount);}',
    fragmentShader:'varying vec3 tint;void main(){float v=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(tint,v*v);}'});
  const canopy=new T.Points(geo,glow);canopy.frustumCulled=false;world.add(canopy);
  // Short luminous trails grow from the same points as the expanding canopy.
  const trailStart=[],trailEnd=[],trailColor=[];
  for(let i=0;i<180;i++){
    const j=i*27*3;
    for(const k of [.79,1]){
      trailStart.push(positions[j],positions[j+1],positions[j+2]);
      trailEnd.push(outer[j]*k,outer[j+1]*k,outer[j+2]*k);
      trailColor.push(...(i%3?[1,.68,.78]:[1,.85,.51]));
    }
  }
  const trailGeo=new T.BufferGeometry();
  for(const [key,data] of [['position',trailStart],['outside',trailEnd],['color',trailColor]])
    trailGeo.setAttribute(key,new T.Float32BufferAttribute(data,3));
  const trailAmount={value:0};
  const trailMaterial=new T.ShaderMaterial({uniforms:{amount:trailAmount},vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'attribute vec3 outside;uniform float amount;varying vec3 tint;void main(){tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(mix(position,outside,amount),1.);}',
    fragmentShader:'uniform float amount;varying vec3 tint;void main(){gl_FragColor=vec4(tint,.45*amount*amount);}'});
  const trails=new T.LineSegments(trailGeo,trailMaterial);trails.frustumCulled=false;world.add(trails);

  const topper=new T.Group();topper.position.y=base+height+.30;world.add(topper);
  const starShape=new T.Shape();
  for(let i=0;i<10;i++){
    const a=Math.PI/2+i*Math.PI/5,r=i%2?.17:.39;
    if(i)starShape.lineTo(Math.cos(a)*r,Math.sin(a)*r);else starShape.moveTo(Math.cos(a)*r,Math.sin(a)*r);
  }
  starShape.closePath();
  const star=new T.Mesh(new T.ExtrudeGeometry(starShape,{depth:.07,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.023,bevelThickness:.024}),new T.MeshStandardMaterial({color:0xffdb93,emissive:0xffcc90,emissiveIntensity:.46,metalness:.25,roughness:.25}));
  topper.add(star);
  const orbit=new T.Mesh(new T.TorusGeometry(.46,.009,5,60),new T.MeshBasicMaterial({color:0xffe9b4}));
  orbit.rotation.x=.95;orbit.rotation.y=.48;topper.add(orbit);
  const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=128;
  const hc=haloCanvas.getContext('2d'),hgrad=hc.createRadialGradient(64,64,0,64,64,64);
  hgrad.addColorStop(0,'#fff2b4');hgrad.addColorStop(.14,'#f6ce8277');hgrad.addColorStop(1,'#c58a6400');hc.fillStyle=hgrad;hc.fillRect(0,0,128,128);
  const halo=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(haloCanvas),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  halo.scale.setScalar(2.2);topper.add(halo);
  const plinthY=-3.22;
  const plinth=new T.Mesh(new T.CylinderGeometry(2.68,2.54,.085,72),new T.MeshStandardMaterial({color:new T.Color(0x183437).convertSRGBToLinear(),metalness:.22,roughness:.76}));
  plinth.position.y=plinthY;scene.add(plinth);
  for(const [r,opacity] of [[2.68,.82],[2.53,.30],[2.94,.17],[3.18,.09]]){
    line(Array.from({length:97},(_,i)=>new T.Vector3(r*Math.sin(i*TAU/96),plinthY+.06,r*Math.cos(i*TAU/96))),0xd4c7a3,opacity,scene);
  }
  const snow=[];
  for(let i=0;i<340;i++)snow.push((rand()-.5)*19,(rand()-.5)*12,-6+rand()*9);
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(snow,3));
  const flakes=new T.Points(sg,new T.PointsMaterial({color:0xf6e7d5,size:.046,transparent:true,opacity:.72,depthWrite:false,map:new T.CanvasTexture(haloCanvas)}));scene.add(flakes);

  let mode='auto',controlled=false,target=0,opening=0,ring=0,yaw=.22,pitch=.13,zoom=1,last=0,elapsed=0;
  let aimX=.5,aimY=.5, lean=0, baseDist=12,dragging=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function resize(){
    const {width,height:h}=canvas.getBoundingClientRect();if(!width||!h)return;
    const dpr=Math.min(devicePixelRatio||1,width<600?1.45:1.65);
    renderer.setPixelRatio(dpr);renderer.setSize(width,h,false);uniforms.pixels.value=dpr;
    camera.aspect=width/h;
    baseDist=Math.max(11.9, 8.8/camera.aspect);
    camera.updateProjectionMatrix();
  }
  function move(x,y,amount=target,angle=0){aimX=x;aimY=y;target=amount;lean=angle;}
  function effect(next,fromHand=false){mode=next;controlled=fromHand;if(!fromHand)target=next==='burst'?1:0;}
  const ray=new T.Raycaster(),ndc=new T.Vector2();
  function poke(x=aimX,y=aimY,allowNearbyPhoto=false){
    ndc.set(x*2-1,1-y*2);ray.setFromCamera(ndc,camera);
    const photoHit=photos && ray.intersectObjects(photos.meshes,false)[0];
    const hits=ray.intersectObject(kittyMesh,false);
    if(photoHit&&(!hits.length||photoHit.distance<hits[0].distance)){
      canvas.dispatchEvent(new CustomEvent('tree-photo',{detail:photoHit.object.userData.id}));
      return;
    }
    if(hits.length){
      slots[hits[0].instanceId].kick=1;
    }else if(allowNearbyPhoto){
      const nearby=photos?.nearbyHit(ray);
      if(nearby)canvas.dispatchEvent(new CustomEvent('tree-photo',{detail:nearby.object.userData.id}));
    }
  }
  function frame(ms){
    requestAnimationFrame(frame);
    const dt=Math.min(.06,(ms-last)/1000);last=ms;if(document.hidden)return;elapsed+=dt;
    const blend=1-Math.exp(-dt*11);
    opening+=((mode==='ring'?0:target)-opening)*blend;
    ring+=((mode==='ring'?1:0)-ring)*blend;
    if(!dragging&&!reduced)yaw+=dt*.10;
    world.rotation.y=yaw;
    photos?.update(opening,ring,yaw,reduced?0:elapsed,controlled?(aimX-.5)*opening*.9:0,controlled?(.5-aimY)*opening*1.05:0);
    const dist=baseDist/zoom;
    camera.position.set(0,dist*Math.sin(pitch)+.10,dist*Math.cos(pitch));camera.lookAt(0,.10,0);
    slots.forEach((s,i)=>{
      unit.position.copy(s.tree).lerp(s.scatter,opening).lerp(s.ring,ring);
      if(controlled){unit.position.x+=(aimX-.5)*opening*.9;unit.position.y+=(.5-aimY)*opening*1.05;}
      const wave=reduced?0:Math.sin(elapsed*2.1+i*1.77),kick=Math.sin(s.kick*10)*s.kick;
      s.kick=Math.max(0,s.kick-dt*1.3);unit.position.y+=wave*.025+kick*.21;
      // Show front and three-quarter views as the depth-sorted ornaments turn around the tree.
      unit.rotation.set(.045*wave,-yaw+.86*Math.sin(s.a+yaw)+lean*ring*.36,.045*wave+kick*.17);
      const squash=1+wave*.024+kick*.18;
      unit.scale.set(s.s/Math.sqrt(squash),s.s*squash,s.s);unit.updateMatrix();kittyMesh.setMatrixAt(i,unit.matrix);
    });
    kittyMesh.instanceMatrix.needsUpdate=true;
    uniforms.amount.value=opening+.85*ring;uniforms.time.value=reduced?0:elapsed;
    trailAmount.value=opening;
    wireMats.forEach(([material,alpha])=>material.opacity=alpha*(1-Math.max(opening,ring))**2);
    decorations.visible=opening+ring<.985;
    topper.rotation.y=-yaw+.20*Math.sin(elapsed*.7);topper.scale.setScalar(1-.7*Math.max(opening,ring));
    flakes.rotation.y=reduced?0:Math.sin(elapsed*.04)*.15;
    renderer.render(scene,camera);
  }
  function orbitBy(dx,dy){yaw+=dx*.009;pitch=Math.max(-.12,Math.min(.57,pitch+dy*.003));}
  function zoomBy(factor){zoom=Math.max(.65,Math.min(1.85,zoom*factor));}
  resize();new ResizeObserver(resize).observe(canvas);requestAnimationFrame(frame);
  return {move,effect,burst:poke,poke,orbitBy,zoomBy,photos,setDragging:value=>{dragging=value;},center:()=>[aimX,aimY],get mode(){return mode;}};
}
