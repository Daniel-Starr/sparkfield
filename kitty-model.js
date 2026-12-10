'use strict';

// Bake the small sculpted parts into one coloured mesh shared by every ornament.
function makeKittyGeometry(T) {
  const positions=[], normals=[], colors=[], indices=[];
  const white=0xfffaf4, red=0xd82648, navy=0x316588, yellow=0xf5b943, black=0x261d29;
  function add(geometry,color,x,y,z,sx=1,sy=1,sz=1,rz=0,ry=0) {
    geometry.scale(sx,sy,sz);
    geometry.rotateZ(rz);geometry.rotateY(ry);geometry.translate(x,y,z);
    const p=geometry.attributes.position,n=geometry.attributes.normal;
    const tint=new T.Color(color).convertSRGBToLinear(),base=positions.length/3;
    for(let i=0;i<p.count;i++){
      positions.push(p.getX(i),p.getY(i),p.getZ(i));
      normals.push(n.getX(i),n.getY(i),n.getZ(i));
      colors.push(tint.r,tint.g,tint.b);
    }
    const faces=geometry.index;
    for(let i=0;i<(faces?faces.count:p.count);i++)indices.push(base+(faces?faces.getX(i):i));
    geometry.dispose();
  }
  function oval(color,x,y,z,sx,sy,sz,rz=0,ry=0){
    add(new T.SphereGeometry(1,16,12),color,x,y,z,sx,sy,sz,rz,ry);
  }
  function ear(side) {
    const geo=new T.SphereGeometry(1,18,14),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=(p.getY(i)+1)*.5;
      p.setXYZ(i,p.getX(i)*(.38-.29*u)+side*.13*u,p.getY(i)*.36,p.getZ(i)*(.22-.12*u));
    }
    geo.computeVertexNormals();add(geo,white,side*.46,.66,-.025);
  }
  // Broad white cheeks, triangular ears, six whiskers and a mouthless face.
  oval(white,0,.32,0,.77,.545,.49);ear(-1);ear(1);
  for(const side of [-1,1]){
    oval(black,side*.302,.314,.449,.055,.081,.031,0,side*.29);
    for(let j=0;j<3;j++){
      const y=.31-j*.105;
      const points=[new T.Vector3(side*.55,y,.335),new T.Vector3(side*.69,y+.012-j*.012,.30),new T.Vector3(side*(.836-.018*j),y+.057-j*.053,.245)];
      add(new T.TubeGeometry(new T.CatmullRomCurve3(points),5,.013,5,false),black,0,0,0);
    }
  }
  oval(yellow,0,.204,.485,.083,.054,.039);
  // Bow sits on Kitty's own left ear and stays there when the sculpture turns.
  oval(red,.343,.70,.36,.178,.139,.078,.48);
  oval(red,.636,.765,.245,.18,.146,.090,-.22,.18);
  oval(0xab1638,.405,.70,.427,.06,.034,.014,.48);
  oval(0xab1638,.566,.745,.338,.061,.035,.016,-.24);
  oval(0xe73855,.487,.735,.379,.097,.103,.088);
  // Blue overalls, warm yellow sleeves, little white paws and feet.
  oval(yellow,0,-.295,-.025,.425,.436,.303);
  oval(navy,0,-.475,0,.437,.34,.323);
  oval(navy,0,-.345,.239,.276,.22,.105);
  for(const side of [-1,1]){
    oval(navy,side*.184,-.244,.212,.057,.174,.052,-side*.18);
    oval(0xffce70,side*.174,-.300,.313,.034,.034,.019);
    oval(yellow,side*.367,-.282,.018,.164,.198,.163,side*.48);
    oval(white,side*.447,-.398,.139,.142,.151,.142);
    oval(white,side*.235,-.784,.065,.202,.144,.234);
  }
  oval(white,0,-.54,-.322,.118,.105,.114);
  add(new T.TorusGeometry(.082,.017,6,18),0xe6bd70,0,.898,0);
  const merged=new T.BufferGeometry();
  merged.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  merged.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  merged.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  merged.setIndex(indices);
  return merged;
}
