'use strict';
(()=>{
  const $=id=>document.getElementById(id),canvas=$('world'),sky=$('sky'),modal=document.querySelector('dialog');
  const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
  let timeout,previousPose,app;
  function message(text){
    clearTimeout(timeout);
    $('message').textContent=text;
    timeout=setTimeout(()=>$('message').textContent='',3200);
  }
  try {app=createView(canvas);}
  catch(error){
    console.error(error);
    $('message').textContent='无法打开三维场景，请启用浏览器硬件加速并确认支持 WebGL 2。';
    return;
  }
  const {state}=app;
  const saveKey=i=>'pocketIsles.v1.'+i;
  const saves=Isles.themes.map((_,i)=>{
    let items=[];
    try {items=Blocks.read(localStorage.getItem(saveKey(i)));} catch {}
    return Blocks.history(items);
  });
  const current=()=>saves[state.index];
  let editing=false,paint=Blocks.colors[0],tap=null;
  const paints=Blocks.colors.map((color,i)=>{
    const b=document.createElement('button');
    b.style.setProperty('--paint',color);
    b.title=Blocks.names[i];
    b.onclick=()=>{paint=color;syncEditor();};
    $('paints').append(b);
    return b;
  });
  function syncEditor(){
    $('tools').hidden=!editing;
    document.body.classList.toggle('editing',editing);
    $('edit').setAttribute('aria-pressed',editing);
    $('edit').querySelector('span').textContent=editing?'退出':'搭建';
    $('edit').title=editing?'退出搭建':'搭建方块';
    $('erase').setAttribute('aria-pressed',paint===null);
    paints.forEach((b,i)=>b.setAttribute('aria-pressed',paint===Blocks.colors[i]));
    $('undo').disabled=!current().canUndo;
    $('redo').disabled=!current().canRedo;
    $('clear').disabled=current().items.length===0;
    app.hideMarker();
  }
  function updateBlocks(){
    const items=current().items;
    try {localStorage.setItem(saveKey(state.index),JSON.stringify(items));}
    catch {message('当前浏览器无法保存，修改仅在本页有效');}
    app.build(state.index,items);
    syncEditor();
  }
  function toggleEditor(enabled){
    editing=enabled;
    if(enabled){
      if(hands.active)hands.stop();
      app.prepareEdit();
      if(paint===null)paint=Blocks.colors[0];
      message('选好颜色，轻点岛面搭建，拖动旋转');
    }else $('message').textContent='';
    syncEditor();refresh();
  }
  function editAt(x,y){
    const hit=app.target(x,y,paint),history=current();
    if(!hit){message(paint===null?'只能擦除自己添加的方块':'请点选有空位的方块表面');return;}
    if(hit.add){
      if(history.items.length>=Blocks.limit){message('已经达到每座岛的搭建上限');return;}
      history.change(history.items.concat(hit.add));
    }else history.change(history.items.filter((_,i)=>i!==hit.remove));
    updateBlocks();
  }
  $('edit').onclick=()=>toggleEditor(!editing);
  $('done').onclick=()=>toggleEditor(false);
  $('erase').onclick=()=>{paint=paint===null?Blocks.colors[0]:null;syncEditor();};
  $('undo').onclick=()=>{current().undo();updateBlocks();};
  $('redo').onclick=()=>{current().redo();updateBlocks();};
  $('clear').onclick=()=>{current().change([]);updateBlocks();message('已清空新增方块，点撤销可恢复');};
  const tabs=app.thumbnails().map((src,i)=>{
    const button=document.createElement('button');
    const image=new Image(); image.src=src;image.alt='';
    button.append(image,Isles.themes[i].name);
    button.onclick=()=>select(i);
    document.querySelector('nav').append(button);
    return button;
  });
  function refresh(){
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',i===state.index));
    $('spin').setAttribute('aria-pressed',state.spin);
    $('explode').setAttribute('aria-pressed',!!state.scatter);
    $('explode').querySelector('span').textContent=state.scatter?'重组':'拆散';
    $('time').querySelector('use').setAttribute('href',state.night?'#sun':'#moon');
    $('time').title=state.night?'切换至白昼':'切换至夜晚';
    document.body.classList.toggle('night',state.night);
  }
  function redrawSky(){drawSky(sky,state.index,state.night);}
  function resize(){
    const scale=Math.min(devicePixelRatio,2,2560/Math.max(innerWidth,innerHeight));
    app.resize(innerWidth,innerHeight,scale);
    sky.width=canvas.width;sky.height=canvas.height;
    redrawSky();
  }
  function select(i){
    app.reset();app.build(i,saves[i].items);redrawSky();refresh();syncEditor();
  }
  function zoom(factor){state.zoom=clamp(state.zoom*factor,.55,2.35);}
  function rotate(dx,dy){
    state.angle-=dx;
    state.pitch=clamp(state.pitch+dy,.07,1.38);
    if(state.spin){state.spin=false;refresh();}
  }
  function scatter(amount){
    if(amount===state.scatter)return;
    state.scatter=amount;refresh();
  }
  function onPose(pose){
    if(pose?.mode==='scatter')scatter(1);
    if(pose?.mode==='gather')scatter(0);
    if(pose?.mode==='rotate' && previousPose?.mode==='rotate'){
      rotate((pose.x-previousPose.x)*4.8,(pose.y-previousPose.y)*2.7);
    }
    previousPose=pose;
  }
  const hands=Hands.controller($('camera'),(mode,text)=>{
    $('preview').hidden=mode==='off'||mode==='error';
    if(mode==='error')message(text);
    $('pose').textContent=text||'';
    $('hand').querySelector('span').textContent=hands.active?'关闭手势':'AI 手势';
  },onPose);
  $('hand').onclick=()=>{
    if(hands.active)hands.stop();
    else { $('enable').hidden=false;modal.showModal(); }
  };
  $('enable').onclick=()=>{modal.close();if(editing)toggleEditor(false);hands.start();};
  $('stop').onclick=hands.stop;
  $('guide').onclick=()=>{$('enable').hidden=hands.active;modal.showModal();};
  $('dismiss').onclick=()=>modal.close();
  modal.onclick=e=>{
    const r=modal.getBoundingClientRect();
    if(e.target===modal && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close();
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden && hands.active)hands.stop();});
  window.addEventListener('pagehide',hands.stop);
  $('time').onclick=()=>{app.lighting(!state.night);redrawSky();refresh();};
  $('zoomIn').onclick=()=>zoom(1.16);
  $('zoomOut').onclick=()=>zoom(1/1.16);
  $('reset').onclick=()=>{app.reset();refresh();};
  $('spin').onclick=()=>{state.spin=!state.spin;refresh();};
  $('explode').onclick=()=>scatter(1-state.scatter);
  $('full').hidden=!document.fullscreenEnabled;
  $('full').onclick=async()=>{
    try {
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {message('当前浏览器未允许全屏');}
  };
  document.addEventListener('fullscreenchange',()=>$('full').title=document.fullscreenElement?'退出全屏':'全屏欣赏');
  $('snapshot').onclick=()=>{
    app.hideMarker();
    app.render(performance.now());
    const photo=document.createElement('canvas');
    photo.width=canvas.width;photo.height=canvas.height;
    const c=photo.getContext('2d');
    c.drawImage(sky,0,0);c.drawImage(canvas,0,0);
    const name=Isles.themes[state.index].name;
    photo.toBlob(blob=>{
      if(!blob){message('照片生成失败');return;}
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);
      link.download='掌心屿-'+name+'.png';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      message('已生成「'+name+'」照片');
    });
  };
  const pointers=new Map();
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,e);
    tap=editing && pointers.size===1 && e.button===0 ? e : null;
    app.hideMarker();
  };
  canvas.onpointerup=e=>{
    if(tap?.pointerId===e.pointerId && editing && Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)<6)
      editAt(e.clientX,e.clientY);
    tap=null;
  };
  canvas.onpointerleave=app.hideMarker;
  canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
  canvas.onpointermove=e=>{
    const old=pointers.get(e.pointerId);
    if(!old){
      if(editing && !pointers.size && e.pointerType==='mouse')app.target(e.clientX,e.clientY,paint);
      return;
    }
    if(tap && Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)<6)return;
    tap=null;
    if(pointers.size===2){
      const other=Array.from(pointers.values()).find(p=>p.pointerId!==e.pointerId);
      const distance=p=>Math.max(4,Math.hypot(other.clientX-p.clientX,other.clientY-p.clientY));
      zoom(distance(e)/distance(old));
    }else rotate((e.clientX-old.clientX)*.008,(e.clientY-old.clientY)*.006);
    pointers.set(e.pointerId,e);
  };
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-180,180)*.0014));};
  window.addEventListener('keydown',e=>{
    if(modal.open)return;
    if(editing && (e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='z'){
      e.preventDefault();$(e.shiftKey?'redo':'undo').click();return;
    }
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    if(e.key==='Escape' && editing){toggleEditor(false);return;}
    if(e.key.toLowerCase()==='b')toggleEditor(!editing);
    if(['1','2','3'].includes(e.key))select(Number(e.key)-1);
    if(e.key.toLowerCase()==='r')$('reset').click();
    if(e.code==='Space'&&!editing&&!e.repeat&&!e.target.closest('button')){e.preventDefault();$('explode').click();}
    if(e.key==='Escape' && hands.active)hands.stop();
  });
  resize();select(0);
  window.addEventListener('resize',resize);
  function tick(now){app.render(now);requestAnimationFrame(tick);}
  requestAnimationFrame(tick);
})();
