'use strict';

// Paint the shoreline illustration once. Only the bulbs and star are lit each frame.
function makeChristmasScene() {
  const w=242, h=174, sprite=document.createElement('canvas');
  sprite.width=w*2; sprite.height=h*2;
  const g=sprite.getContext('2d');
  g.scale(2,2);
  g.lineJoin=g.lineCap='round';
  function path(d,fill,stroke,line=1) {
    const p=new Path2D(d);
    if(fill){g.fillStyle=fill; g.fill(p);}
    if(stroke){g.strokeStyle=stroke; g.lineWidth=line; g.stroke(p);}
  }
  function oval(x,y,rx,ry,color,angle=0) {
    g.fillStyle=color; g.beginPath(); g.ellipse(x,y,rx,ry,angle,0,Math.PI*2); g.fill();
  }
  function gradient(x,y,x2,y2,colors) {
    const result=g.createLinearGradient(x,y,x2,y2);
    colors.forEach((color,i)=>result.addColorStop(i/(colors.length-1),color));
    return result;
  }
  const snow=gradient(0,147,0,172,['#d0ccec','#898cbb','#393956']);
  path('M3 158 Q18 148 47 149 Q75 141 101 149 Q118 138 148 144 Q171 140 196 149 Q224 147 239 158 Q232 166 209 165 Q175 174 139 166 Q87 173 64 165 Q15 170 3 158Z',snow);
  oval(72,156,40,5,'#636786');
  oval(166,158,40,4,'#636786');
  path('M63 126 L81 127 L79 153 Q74 158 65 153Z','#704b42');
  const fir=gradient(28,56,107,126,['#478f78','#236b60','#174a4d','#13383e']);
  const frost='#a3cfc3',shade='#174547';
  path('M72 52 Q55 96 18 140 Q26 144 37 140 Q36 146 32 149 Q48 151 64 143 Q70 150 81 151 L81 145 Q99 152 119 147 L112 139 Q121 140 129 135 Q93 101 72 52Z',fir,shade,1.8);
  path('M72 34 Q61 62 29 105 Q36 108 46 104 L43 111 Q57 113 71 104 Q80 111 89 110 L87 105 Q102 112 117 107 Q92 81 72 34Z',fir,shade,1.8);
  path('M72 18 Q65 39 43 69 Q53 70 59 65 L56 71 Q66 72 73 65 Q84 73 103 71 Q83 47 72 18Z',fir,shade,1.8);
  path('M45 68 Q53 70 60 65 M30 105 Q38 108 46 104 M19 140 Q28 144 37 140 M84 146 Q100 151 117 147',null,frost,.9);
  path('M54 55 Q74 68 95 60 M43 88 Q69 105 104 91 M29 124 Q65 144 113 127',null,'#d4aa72',1.65);
  const bulbs=[[55,56],[68,62],[83,63],[94,60],[44,89],[61,96],[80,98],[102,92],[31,125],[48,132],[68,135],[91,133],[112,127]];
  const colors=['#ffca7d','#fc97ab','#94f6ef','#c2a7ff'];
  bulbs.forEach(([x,y],i)=>{oval(x,y+1,2.8,3.2,'#203c47');oval(x,y,2.2,2.5,colors[i%4]);});
  for(const [x,y,color] of [[66,45,'#f0a1a4'],[83,81,'#f5c781'],[50,118,'#ed909d'],[92,121,'#80cfda']]){
    path('M'+x+' '+(y-6)+'v3',null,'#e2cf93',1);
    oval(x,y,3.7,4.3,color); oval(x-1,y-1.5,1,1.1,'#fff1dc');
  }
  const star='M72 2 L76 13 L88 14 L79 22 L81 33 L72 27 L62 33 L64 22 L55 14 L67 13Z';
  path(star,gradient(61,8,79,33,['#fff5be','#ffce75','#e8a249']),'#efca85',1);
  path('M72 6 L72 22 L60 15 L68 15Z','#fff8d4');

  // 奶龙's rounded silhouette, ivory tummy and tiny back spines.
  const gold=gradient(143,76,191,155,['#ffec8b','#ffdf60','#fac536','#d99927']);
  const ink='#a57328';
  path('M147 131 Q130 135 115 123 Q110 122 115 132 Q126 149 149 149Z',gold,ink,1.7);
  path('M118 128 Q119 120 124 123 L127 132 M130 132 Q131 123 136 126 L138 136','#e5a22e',ink,1.2);
  path('M146 143 Q137 153 142 157 Q151 161 160 155 L162 145 M177 143 Q176 155 182 158 Q197 161 199 154 Q193 148 189 144',gold,ink,1.8);
  path('M137 110 Q132 95 141 82 Q146 74 154 71 Q152 65 156 63 Q162 62 165 69 Q172 67 179 69 Q181 63 185 65 Q188 66 186 72 Q198 77 202 89 Q205 95 207 100 Q218 103 215 112 Q213 119 201 122 Q207 140 196 149 Q184 158 164 156 Q143 157 136 144 Q129 130 137 110Z',gold,ink,1.8);
  path('M156 126 Q167 117 185 121 Q198 124 199 137 Q198 151 180 154 Q163 156 152 146 Q145 137 156 126Z',gradient(157,123,183,154,['#fff6d5','#f4e8ba']));
  path('M136 115 Q135 128 141 132 Q146 135 148 129 L146 115 M202 120 Q211 123 217 114 Q221 111 222 116 Q221 126 212 130 Q207 132 202 129',gold,ink,1.5);
  path('M138 112 Q159 120 199 114 L201 120 Q173 128 141 120Z',gradient(140,111,200,123,['#bc394f','#ec625d','#aa3147']),'#963846',1);
  path('M146 119 Q141 128 142 137 L150 138 Q149 129 154 121Z','#ce4052','#963846',1);
  path('M143 134 L149 135',null,'#f7cc96',2.2);
  oval(169,92,6.2,8.1,'#fff9e6',-.08); oval(191,91,6.3,8,'#fff9e6',-.11);
  for(const [x,y] of [[171,91],[193,90]]){
    oval(x,y,4.2,5.7,'#68753a');oval(x+.6,y-.5,2.7,4,'#302d28');oval(x+1.6,y-2.3,1.3,1.5,'#fffaf1');
  }
  path('M161 82 Q166 78 171 80 M185 80 Q189 77 194 79',null,'#9c701f',1.7);
  oval(199,101,1.1,.9,'#a97e2e');oval(205,100,1,.8,'#a97e2e');
  path('M174 106 Q186 112 202 105 Q195 118 183 115 Q177 113 174 106Z','#713e33');
  path('M181 112 Q186 110 194 112 Q187 117 181 112Z','#f49a92');
  oval(159,104,4.5,2.5,'#f4b661');

  const lights=document.createElement('canvas');
  lights.width=sprite.width;lights.height=sprite.height;
  const lamp=lights.getContext('2d');
  lamp.scale(2,2);
  [[72,18],...bulbs].forEach(([x,y],i)=>{
    const radius=i===0?28:8.5;
    const light=lamp.createRadialGradient(x,y,0,x,y,radius);
    light.addColorStop(0,i===0?'#ffe594':colors[(i-1)%4]);
    light.addColorStop(.32,'rgba(255,213,146,.35)');
    light.addColorStop(1,'transparent');
    lamp.fillStyle=light;lamp.fillRect(x-radius,y-radius,radius*2,radius*2);
  });
  return function draw(ctx,width,height,opening,time) {
    const scale=Math.min(width*.39/w,height*.31/h,1.42);
    ctx.save();
    ctx.translate(width*.018,height*.925-h*scale);
    ctx.scale(scale,scale);
    ctx.drawImage(sprite,0,0,w,h);
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=(.08+.92*opening)*(.96+.04*Math.sin(time*2));
    ctx.drawImage(lights,0,0,w,h);
    ctx.restore();
  };
}
