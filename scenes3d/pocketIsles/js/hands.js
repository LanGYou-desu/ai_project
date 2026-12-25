'use strict';
const Hands = (() => {
  let loading;
  function script(name) {
    return new Promise((resolve,reject)=>{
      const tag=document.createElement('script');
      tag.src='vendor/'+name+'.js';
      tag.onload=resolve;
      tag.onerror=()=>reject(new Error('无法加载本地识别组件'));
      document.head.append(tag);
    });
  }
  function bytes(base64){
    const raw=atob(base64),data=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i);
    return data;
  }
  async function initialize(){
    await script('vision');
    await Promise.all([script('wasm'),script('model'),script('vision_wasm_internal')]);
    const v=window.IslandVision;
    const url=URL.createObjectURL(new Blob([bytes(v.wasm)],{type:'application/wasm'}));
    const loader=URL.createObjectURL(new Blob([v.loader],{type:'text/javascript'}));
    const modelAssetBuffer=bytes(v.model);
    delete v.wasm;delete v.model;
    try {
      return await v.HandLandmarker.createFromOptions({
        wasmLoaderPath:loader,wasmBinaryPath:url
      },{baseOptions:{modelAssetBuffer,delegate:'CPU'},runningMode:'VIDEO',numHands:1});
    } finally {URL.revokeObjectURL(url);URL.revokeObjectURL(loader);}
  }
  function load(){
    if(!loading)loading=initialize().catch(e=>{loading=null;throw e;});
    return loading;
  }
  function controller(video,status,onGesture){
    let serial=0,stream,frame,active=false;
    function stop(){
      serial++;active=false;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach(track=>track.stop());
      video.srcObject=null;
      stream=null;
      onGesture(null);status('off');
    }
    async function start(){
      if(active)return;
      const id=++serial;
      active=true;
      status('pending','等待摄像头授权');
      try{
        if(!navigator.mediaDevices?.getUserMedia)throw new Error('请用新版浏览器在本机或 HTTPS 下打开');
        const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:640},height:{ideal:480},facingMode:'user'}});
        if(id!==serial){media.getTracks().forEach(t=>t.stop());return;}
        stream=media;
        stream.getVideoTracks()[0].onended=()=>{if(id===serial)stop();};
        video.srcObject=media;
        status('pending','正在加载手部模型');
        const [model]=await Promise.all([load(),video.play()]);
        if(id!==serial)return;
        let last=0,prev=-1,streak=0,mode='';
        function detect(now){
          if(id!==serial)return;
          if(now-last>62 && video.readyState>=2 && video.currentTime!==prev){
            last=now;prev=video.currentTime;
            try {
              const pose=Isles.gesture(model.detectForVideo(video,performance.now()).landmarks[0]);
              const next=pose?.mode||'';
              streak=mode===next?streak+1:1;mode=next;
              if(streak>=3){
                status('on',({rotate:'捏合 · 移动手掌旋转',scatter:'张手 · 岛屿散开',gather:'握拳 · 岛屿重组',wait:'已识别手掌'})[mode]||'请将手掌放入画面');
                onGesture(pose);
              }
            }catch(error){console.error(error);stop();status('error','识别中断，请重新开启');return;}
          }
          frame=requestAnimationFrame(detect);
        }
        frame=requestAnimationFrame(detect);
      }catch(e){
        if(id!==serial)return;
        stop();
        status('error',({NotAllowedError:'摄像头未获授权，仍可拖动和缩放',NotFoundError:'未检测到摄像头，仍可使用鼠标或触屏',NotReadableError:'摄像头正被占用，请关闭其他相机应用'})[e.name]||'手势启动失败，请检查本地模型和浏览器支持');
      }
    }
    return {start,stop,get active(){return active;}};
  }
  return {load,controller};
})();
