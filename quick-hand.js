'use strict';

// A small silhouette tracker keeps the camera interactive while the landmark model loads.
function makeQuickHandTracker() {
  const width = 128, height = 96, pixels = width * height;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  const skin = new Uint8Array(pixels), mask = new Uint8Array(pixels);
  const queue = new Int32Array(pixels), previous = new Uint8Array(pixels);
  const motion = new Uint8Array(pixels);
  let last = null, missed = 0;

  function hullArea(points) {
    points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (a,b,p) => (b[0]-a[0])*(p[1]-a[1]) - (b[1]-a[1])*(p[0]-a[0]);
    function edge(list) {
      const chain = [];
      for (const p of list) {
        while (chain.length > 1 && cross(chain[chain.length-2], chain[chain.length-1], p) <= 0) chain.pop();
        chain.push(p);
      }
      chain.pop();
      return chain;
    }
    const hull = edge(points).concat(edge(points.reverse()));
    let sum = 0;
    for (let i = 0; i < hull.length; i++) {
      const a = hull[i], b = hull[(i+1)%hull.length];
      sum += a[0]*b[1] - a[1]*b[0];
    }
    return Math.abs(sum)/2;
  }

  return function track(video) {
    if (!ctx || !video.videoWidth) return null;
    const scale = Math.min(width/video.videoWidth, height/video.videoHeight);
    const w = video.videoWidth*scale, h = video.videoHeight*scale;
    const left = (width-w)/2, top = (height-h)/2;
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(video,left,top,w,h);
    const rgba = ctx.getImageData(0,0,width,height).data;
    for (let i = 0; i < pixels; i++) {
      const r = rgba[4*i], g = rgba[4*i+1], b = rgba[4*i+2];
      const lum = .299*r + .587*g + .114*b;
      const cb = 128 + (b-lum)*.564, cr = 128 + (r-lum)*.713;
      skin[i] = lum>18 && r>g*1.015 && r>b*1.035 && cb>71 && cb<137 && cr>131 && cr<188 && r-Math.min(b,g)>7;
      motion[i] = Math.abs(lum-previous[i])>14;
      previous[i] = lum;
    }
    mask.fill(0);
    for (let y=1; y<height-1; y++) for (let x=1; x<width-1; x++) {
      const i = y*width+x;
      const n = skin[i-width-1]+skin[i-width]+skin[i-width+1]+skin[i-1]+skin[i]+skin[i+1]+skin[i+width-1]+skin[i+width]+skin[i+width+1];
      mask[i] = n>=4;
    }
    let best = null;
    function enqueue(i, end) {
      if (!mask[i]) return end;
      mask[i] = 0;
      queue[end] = i;
      return end+1;
    }
    for (let start=0; start<pixels; start++) {
      if (!mask[start]) continue;
      let end = enqueue(start,0), minX=width, maxX=0, minY=height, maxY=0, changed=0;
      for (let j=0; j<end; j++) {
        const i = queue[j], x = i%width, y = Math.floor(i/width);
        minX=Math.min(x,minX); maxX=Math.max(x,maxX);
        minY=Math.min(y,minY); maxY=Math.max(y,maxY); changed+=motion[i];
        end=enqueue(i-1,end); end=enqueue(i+1,end);
        end=enqueue(i-width,end); end=enqueue(i+width,end);
      }
      const boxW=maxX-minX+1, boxH=maxY-minY+1;
      if (end<70 || end>w*h*.53 || boxW<8 || boxH<9) continue;
      const x=(minX+boxW*.5-left)/w, y=(minY+Math.min(boxH,boxW*1.22)*.50-top)/h;
      const continuity=last?Math.max(0,1-Math.hypot(x-last.x,y-last.y)*3):0;
      const score=end*(1+1.2*changed/end+3*continuity);
      if (best && score<=best.score) continue;
      // Estimate the palm's solidity above the wrist. Spread fingers leave deep gaps.
      const cutoff=Math.min(maxY,Math.floor(minY+boxW*1.22));
      const lo=new Int16Array(height).fill(width), hi=new Int16Array(height).fill(-1);
      let count=0;
      for (let j=0; j<end; j++) {
        const py=Math.floor(queue[j]/width), px=queue[j]%width;
        if (py>cutoff) continue;
        lo[py]=Math.min(lo[py],px); hi[py]=Math.max(hi[py],px); count++;
      }
      const outline=[];
      for (let row=minY; row<=cutoff; row++) {
        if (hi[row]>=lo[row]) outline.push([lo[row],row],[hi[row],row]);
      }
      if (outline.length<6) continue;
      const solidity=count/Math.max(1,hullArea(outline));
      const amount=Math.max(0,Math.min(1,(.91-solidity)/.17));
      // Acquire a spread hand first. A face or a skin-coloured wall alone must not start a fist gesture.
      if (amount<.45 && (!last || Math.hypot(x-last.x,y-last.y)>.42)) continue;
      best={x,y,score,amount};
    }
    if (!best) {if (++missed>3) last=null;return null;}
    missed=0;last=best;
    return {shape:best.amount>.45?'burst':'gather',x:1-best.x,y:best.y,amount:best.amount,angle:0};
  };
}
