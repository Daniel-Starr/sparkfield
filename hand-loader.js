'use strict';

// These are the uncompressed bytes of the vendored MediaPipe release.
const handAssets = {
  'hand_landmarker.task': [7819105, 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1'],
  'wasm/vision_wasm_internal.wasm': [9574032, 'f00ec4731faa23b3e714d00e88d4d10e2df5c0a427d3a2b4ae6e3526fdd14ef7'],
  'wasm/vision_wasm_nosimd_internal.wasm': [9448638, '3821ea9b1f7fb8c549ef2a064ef5c85750bf375c545a49fd6eea0df44a95f1f4']
};
const handMirror = 'https://cdn.jsdelivr.net/gh/Daniel-Starr/sparkfield@46494cceda90d489c7f20f1546f8121499e10b3b/vendor/';

function abortError() { return new DOMException('已取消', 'AbortError'); }

// Some SDK operations cannot be aborted. Dispose a late result and let a new session start.
function waitForStage(work, signal, ms, timeoutText, disposeLate) {
  return new Promise((resolve,reject) => {
    let finished=false;
    const finish=(fn,value) => {
      if (finished) return;
      finished=true;
      clearTimeout(timer);
      signal.removeEventListener('abort',cancel);
      fn(value);
    };
    const cancel=()=>finish(reject,abortError());
    const timer=setTimeout(()=>finish(reject,new Error(timeoutText)),ms);
    signal.addEventListener('abort',cancel,{once:true});
    if (signal.aborted) cancel();
    work.then(value=>{
      if (finished) { if (disposeLate) disposeLate(value); }
      else finish(resolve,value);
    },err=>finish(reject,err));
  });
}

async function readHandAsset(url, asset, parent, progress) {
  if (parent.aborted) throw abortError();
  const request=new AbortController();
  const cancel=()=>request.abort();
  parent.addEventListener('abort',cancel,{once:true});
  let timer;
  const watch=(ms=16000)=>{clearTimeout(timer);timer=setTimeout(cancel,ms);};
  watch();
  try {
    const response=await fetch(url,{signal:request.signal,credentials:'omit'});
    if (!response.ok) throw new Error('HTTP '+response.status);
    const [size,sha]=handAssets[asset];
    let bytes;
    if (response.body && response.body.getReader) {
      const reader=response.body.getReader();
      bytes=new Uint8Array(size);
      let offset=0;
      while (true) {
        const {done,value}=await reader.read();
        if (done) break;
        if (value.length+offset>size) throw new Error('识别资源大小异常');
        bytes.set(value,offset);offset+=value.length;
        progress(offset);watch();
      }
      if (offset!==size) throw new Error('下载不完整');
    } else {
      watch(65000);
      bytes=new Uint8Array(await response.arrayBuffer());
      if (bytes.length!==size) throw new Error('下载不完整');
    }
    if (url.startsWith(handMirror)) {
      const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
      const hex=Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('');
      if (hex!==sha) throw new Error('备用下载校验失败');
    }
    progress(size);
    return bytes;
  } finally {
    clearTimeout(timer);parent.removeEventListener('abort',cancel);request.abort();
  }
}

async function loadPrecisionHands(signal, report) {
  report('正在加载精细识别组件…');
  const mp=await waitForStage(import('./vendor/vision_bundle.mjs'),signal,16000,'识别组件加载超时');
  const root=new URL('vendor/',document.baseURI);
  const files=await waitForStage(mp.FilesetResolver.forVisionTasks(new URL('wasm',root).href),signal,10000,'当前浏览器未能初始化 WebAssembly');
  const binary='wasm/'+new URL(files.wasmBinaryPath).pathname.split('/').pop();
  const assets=['hand_landmarker.task',binary], received=[0,0];
  const total=assets.reduce((sum,name)=>sum+handAssets[name][0],0);
  let backup=false, lastMessage='';
  function update() {
    if (signal.aborted) return;
    const percent=5*Math.floor(20*(received[0]+received[1])/total);
    const text=(backup?'备用线路下载精细识别':'正在下载精细识别')+' '+percent+'%';
    if (text!==lastMessage) {lastMessage=text;report(text);}
  }
  async function download(name,index) {
    const progress=n=>{received[index]=n;update();};
    try {return await readHandAsset(new URL(name,root).href,name,signal,progress);}
    catch (error) {
      if (signal.aborted) throw abortError();
      backup=true;progress(0);
      try {return await readHandAsset(handMirror+name,name,signal,progress);}
      catch {if (signal.aborted) throw abortError();throw new Error('精细识别资源下载未完成');}
    }
  }
  update();
  const [model,wasm]=await waitForStage(Promise.all(assets.map(download)),signal,180000,'精细识别下载超时');
  if (signal.aborted) throw abortError();
  report('下载完成，正在启动精细识别…');
  const wasmUrl=URL.createObjectURL(new Blob([wasm],{type:'application/wasm'}));
  try {
    // An explicit DOM canvas avoids relying on embedded WebViews' OffscreenCanvas WebGL support.
    const work=mp.HandLandmarker.createFromOptions({...files,wasmBinaryPath:wasmUrl},{
      canvas:document.createElement('canvas'),
      baseOptions:{modelAssetBuffer:model,delegate:'CPU'},
      runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.48,minHandPresenceConfidence:.48,minTrackingConfidence:.5
    });
    return await waitForStage(work,signal,30000,'精细识别引擎启动超时',result=>result.close());
  } finally {URL.revokeObjectURL(wasmUrl);}
}
