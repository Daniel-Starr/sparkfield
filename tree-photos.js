'use strict';

function makePhotoOrnaments(T,world,treeRadius,base,height){
  const group=new T.Group();
  group.name='Tree photo ornaments';
  world.add(group);
  const plane=new T.PlaneGeometry(1,1);
  let nextSlot=0;

  function add(id,img,publicSlot){
    const ratio=Math.max(.65,Math.min(1.6,img.naturalWidth/img.naturalHeight));
    const tile=document.createElement('canvas');
    tile.width=256;tile.height=Math.round(232/ratio)+40;
    const ctx=tile.getContext('2d');
    ctx.fillStyle='#bfa269';ctx.fillRect(0,19,tile.width,tile.height-19);
    ctx.fillStyle='#fff4dd';ctx.fillRect(2,21,252,tile.height-23);
    const scale=Math.min(234/img.naturalWidth,(tile.height-45)/img.naturalHeight);
    const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
    ctx.drawImage(img,(256-w)/2,28+(tile.height-45-h)/2,w,h);
    ctx.strokeStyle='#e7c58a';ctx.lineWidth=3;ctx.beginPath();
    ctx.moveTo(96,22);ctx.lineTo(128,2);ctx.lineTo(160,22);ctx.stroke();
    const texture=new T.CanvasTexture(tile);texture.encoding=T.sRGBEncoding;
    const mat=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,transparent:true,alphaTest:.12,toneMapped:false});
    const card=new T.Mesh(plane,mat);
    const shared=publicSlot!==undefined;
    const i=shared ? publicSlot : nextSlot++;
    const a=i*2.39996+(shared ? .32 : -world.rotation.y);
    const u=.12+.62*((i*.381966+(shared ? .38 : .5))%1);
    const r=treeRadius(u)+.52;
    const width=shared ? .395 : .495;
    card.scale.set(width,width*tile.height/tile.width,1);
    // Keep the previous touch area around the smaller print.
    const touchTarget=new T.Mesh(plane,mat);
    touchTarget.visible=false;
    touchTarget.scale.set(2,2,1);
    touchTarget.userData.id=id;
    card.add(touchTarget);
    const tree=new T.Vector3(Math.sin(a)*r,base+height*u,Math.cos(a)*r);
    const theta=i*2.39996+(shared ? .32 : 1.48);
    // Cards travel with the three formations while remaining readable from the front.
    card.userData={id,index:i,tree,scatter:new T.Vector3(3*Math.sin(theta),2.5*Math.sin(theta*1.74),2.7*Math.cos(theta)),
      ring:new T.Vector3(2.98*Math.cos(theta),1.23*Math.sin(theta),2.55*Math.sin(theta))};
    group.add(card);
  }
  function remove(id){
    const card=group.children.find(item=>item.userData.id===id);
    if(!card)return;
    group.remove(card);card.material.map.dispose();card.material.dispose();
  }
  function update(opening,ring,yaw,time,dx,dy){
    for(const card of group.children){
      const s=card.userData;
      card.position.copy(s.tree).lerp(s.scatter,opening).lerp(s.ring,ring);
      card.position.x+=dx;card.position.y+=dy;
      card.rotation.set(0,-yaw,Math.sin(time*1.3+s.index)*.046);
    }
  }
  function nearbyHit(ray){
    return ray.intersectObjects(group.children.map(card=>card.children[0]),false)[0];
  }
  return {add,remove,update,nearbyHit,meshes:group.children};
}

function openTreeAlbum(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('sparkfield-tree-photos',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('photos',{keyPath:'id'});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(new Error('照片存储正被占用'));
  });
}

function albumTransaction(db,mode,operation){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('photos',mode);
    const request=operation(tx.objectStore('photos'));
    tx.oncomplete=()=>resolve(request.result);
    tx.onabort=tx.onerror=()=>reject(tx.error);
  });
}

function loadAlbumImage(url){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('无法读取图片'));img.src=url;
  });
}

async function prepareTreePhoto(file){
  const url=URL.createObjectURL(file);
  try{
    const img=await loadAlbumImage(url);
    const scale=Math.min(1,1440/Math.max(img.naturalWidth,img.naturalHeight));
    const cv=document.createElement('canvas');
    cv.width=Math.max(1,Math.round(img.naturalWidth*scale));
    cv.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
    ctx.drawImage(img,0,0,cv.width,cv.height);
    return await new Promise((resolve,reject)=>cv.toBlob(b=>b?resolve(b):reject(new Error('照片处理失败')),'image/jpeg',.88));
  }finally{URL.revokeObjectURL(url);}
}

async function setupTreeAlbum(tree){
  const el=id=>document.getElementById(id);
  const album=el('photoAlbum'),viewer=el('photoViewer'),pick=el('photoFiles'),list=el('albumList');
  const add=el('choosePhotos'),feedback=el('albumStatus'),items=new Map();
  let db,viewId=null,pending=false;
  function view(id){
    const item=items.get(id);if(!item)return;
    el('removePhoto').hidden=item.shared;
    viewId=id;el('viewerStatus').textContent='';el('photoLarge').src=item.url;el('photoLarge').alt=item.label;
    viewer.showModal();
  }
  function mountImage(id,label,img,url,publicSlot){
      const shared=publicSlot!==undefined;
      tree?.photos?.add(id,img,publicSlot);
      const button=document.createElement('button');
      button.type='button';button.className='album-thumb';
      img.alt=label;button.append(img);button.onclick=()=>view(id);
      (shared?el('sharedPhotoList'):list).append(button);
      items.set(id,{url,button,label,shared});
  }
  async function mount(record){
    const url=URL.createObjectURL(record.blob);
    try{
      mountImage(record.id,record.label,await loadAlbumImage(url),url);
    }catch(error){URL.revokeObjectURL(url);throw error;}
  }
  async function mountShared(){
    const tasks=Array.from({length:11},async(_,i)=>{
      const name=String(i+1).padStart(2,'0')+'.jpg';
      const image=await loadAlbumImage('shared-photos/thumbs/'+name);
      return {name,image};
    });
    const photos=await Promise.allSettled(tasks);
    photos.forEach((result,i)=>{
      if(result.status!=='fulfilled')return;
      const {name,image}=result.value;
      mountImage('shared-'+name,'共享照片 '+(i+1),image,'shared-photos/'+name,i);
    });
    if(photos.some(result=>result.status==='rejected'))el('sharedPhotoStatus').textContent='有共享照片加载失败，请刷新重试。';
  }
  void mountShared();
  el('photoLarge').addEventListener('error',()=>{if(viewId)el('viewerStatus').textContent='大图加载失败，请关闭后重试。';});
  el('photoMenu').onclick=()=>album.showModal();
  el('albumClose').onclick=()=>album.close();
  el('photoClose').onclick=()=>viewer.close();
  viewer.addEventListener('close',()=>{el('photoLarge').removeAttribute('src');viewId=null;});
  el('sky').addEventListener('tree-photo',event=>view(event.detail));
  add.onclick=()=>pick.click();
  add.disabled=true;
  try{
    db=await openTreeAlbum();
    const stored=await albumTransaction(db,'readonly',store=>store.getAll());
    for(const record of stored)await mount(record);
  }catch{feedback.textContent='本机照片存储暂不可用，本次仍可选图。';}
  finally{add.disabled=false;}
  pick.onchange=async()=>{
    const files=Array.from(pick.files);pick.value='';
    if(!files.length||pending)return;
    pending=true;add.disabled=true;
    let added=0,failed=0,unsaved=0;
    try{
      for(const file of files){
        feedback.textContent='正在挂照片 '+(added+failed+1)+' / '+files.length;
        try{
          const blob=await prepareTreePhoto(file);
          const id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
          const record={id,blob,label:file.name||'树上的照片'};
          await mount(record);added++;
          try{await albumTransaction(db,'readwrite',store=>store.put(record));}catch{unsaved++;}
        }catch{failed++;}
      }
      feedback.textContent='已挂上 '+added+' 张照片。'+(failed?failed+' 张无法读取，可换用 JPG 或 PNG。':'')+(unsaved?'其中 '+unsaved+' 张仅在本次打开时可见。':'');
      if(added&&!failed&&!unsaved&&album.open)album.close();
    }finally{pending=false;add.disabled=false;}
  };
  el('removePhoto').onclick=async()=>{
    const id=viewId,item=items.get(id);
    if(!item||item.shared)return;
    const remove=el('removePhoto');remove.disabled=true;
    try{
      if(db)await albumTransaction(db,'readwrite',store=>store.delete(id));
      tree?.photos?.remove(id);item.button.remove();items.delete(id);URL.revokeObjectURL(item.url);
      viewer.close();feedback.textContent='已从树上取下照片。';
    }catch{el('viewerStatus').textContent='暂时无法移除，请重试。';}
    finally{remove.disabled=false;}
  };
}
