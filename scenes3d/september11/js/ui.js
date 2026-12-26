'use strict';
(()=>{
  const el=id=>document.getElementById(id);
  const paths={
    pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
    camera:'<path d="M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/>',
    book:'<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>',
    eye:'<path d="M2 12q10-15 20 0-10 15-20 0Z"/><circle cx="12" cy="12" r="3"/>',
    left:'<path d="m14.5 6-6 6 6 6"/>',right:'<path d="m9.5 6 6 6-6 6"/>',
    down:'<path d="m6 9 6 6 6-6"/>',close:'<path d="M5 5l14 14M5 19 19 5"/>',
    play:'<path d="M6.8 4.6v14.8L19 12Z" stroke-width="2.4" fill="currentColor"/>',
    pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
    replay:'<path d="M4 9a8.5 8.5 0 1 1 0 6M4 3v6h6"/>',
    expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
    reduce:'<path d="M9 4v5H4m11-5v5h5m0 6h-5v5M4 15h5v5"/>',
    speaker:'<path d="M3 9v6h4l5 4V5L7 9Z"/>'
  };
  paths.mute=paths.speaker+'<path d="m16 10 5 5m-5 0 5-5"/>';
  paths.volume=paths.speaker+'<path d="M16 9q3 3 0 6m3-9q6 6 0 12"/>';
  const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+paths[name]+'</svg>';
  function label(id,name,title){
    const b=el(id);b.innerHTML='<i>'+icon(name)+'</i>';b.title=title;b.setAttribute('aria-label',title);
  }
  document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
  const {frame,chapters,duration,clamp,sites,shot,caption}=Chronicle;
  const scene=el('scene'),world=createWorld(scene),slider=el('seek'),notes=el('notes');
  const speeds=[1,1.5,2,.5];
  let time=0,section=-1,speed=0,playing=false,enabled=false,audio=null;
  let camera=0,dirty=true,previous=0,wasPlaying=false;
  let site=-1,locked=false,cut=-1;
  const markers=chapters.map(({time,title,at},i)=>{
    const button=document.createElement('button');
    button.textContent=time;button.title=time+' · '+title;
    button.setAttribute('aria-label',button.title);
    button.style.left=100*at/duration+'%';
    button.onclick=()=>jump(i);
    el('marks').append(button);
    if(i>0&&i<7){
      const link=document.createElement('button');
      link.innerHTML='<time>'+time+'</time>'+title;
      link.onclick=()=>{wasPlaying=false;notes.close();jump(i)};
      el('chapters').append(link);
    }
    return button;
  });
  function changePlay(value){
    playing=value;previous=performance.now();
    const end=time>=duration;
    label('play',playing?'pause':end?'replay':'play',(playing?'暂停':end?'重新播放':'播放重演')+' (空格)');
    audio?.sync(time,enabled&&playing,site);
  }
  function setTime(value){
    const f=frame(value);
    time=f.t;dirty=true;
    el('clock').textContent=f.clock;
    slider.value=time;
    el('track').style.setProperty('--progress',100*time/duration+'%');
    if(f.index!==section){
      section=f.index;
      el('number').textContent='0'+(section+1);
      el('prev').disabled=section===0;el('next').disabled=section===7;
      markers.forEach((button,i)=>{
        button.className=i===section?'active':i<section?'past':'';
        button.setAttribute('aria-current',i===section?'step':'false');
      });
      if(!playing||time>=duration)changePlay(playing&&time<duration);
    }
    const plan=shot(time);
    if(!locked&&plan.start!==cut){
      cut=plan.start;
      if(plan.site!==site)changeSite(plan.site);
      select(plan.view);
    }
    describe();
    audio?.sync(time,playing&&enabled,site);
  }
  function describe(){
    const {title,text}=caption(time,site,camera);
    slider.setAttribute('aria-valuetext',el('clock').textContent+' '+sites[site].name+' '+title);
    if(el('subject').textContent!==title)el('subject').textContent=title;
    if(el('text').textContent!==text)el('text').textContent=text;
  }
  function follow(t){
    locked=false;cut=-1;menu(false);changeSite(shot(t).site);setTime(t);
  }
  function jump(index){follow(chapters[clamp(index,0,7)].at)}
  function toggle(){
    if(time>=duration)follow(0);
    changePlay(!playing);
  }
  el('play').onclick=toggle;
  el('prev').onclick=()=>jump(section-1);
  el('next').onclick=()=>jump(section+1);
  el('rate').onclick=()=>{
    speed=(speed+1)%speeds.length;
    el('rate').textContent=speeds[speed]+'×';
  };
  function sound(){
    enabled=!enabled;
    if(enabled){audio??=makeAmbience();audio.resume()}
    audio?.sync(time,playing&&enabled,site);
    label('sound',enabled?'volume':'mute',(enabled?'关闭':'开启')+'环境声 (M)');
    el('sound').setAttribute('aria-pressed',String(enabled));
  }
  label('sound','mute','开启环境声 (M)');
  el('sound').onclick=sound;
  slider.oninput=()=>setTime(slider.valueAsNumber);
  slider.onpointermove=e=>{
    if(e.pointerType!=='mouse')return;
    const rect=el('track').getBoundingClientRect(),tip=el('tip');
    const ratio=clamp((e.clientX-rect.left)/rect.width),f=frame(duration*ratio);
    const place=locked?{site,view:camera}:shot(f.t);
    tip.textContent=f.clock+' · '+caption(f.t,place.site,place.view).title;
    tip.style.left=clamp(ratio*rect.width,64,rect.width-70)+'px';tip.hidden=false;
  };
  slider.onpointerleave=()=>el('tip').hidden=true;
  function menu(id){
    for(const [button,panel] of [['cam','angles'],['place','locations']]){
      el(panel).hidden=id!==panel;
      el(button).setAttribute('aria-expanded',String(id===panel));
    }
  }
  function changeSite(id){
    site=id;
    el('place').querySelector('span').textContent=sites[id].name;
    el('place').classList.toggle('locked',locked);
    el('place').title=(locked?'已固定':'跟随时间线')+' · '+sites[id].name+' (L)';
    el('follow').setAttribute('aria-pressed',String(!locked));
    document.querySelectorAll('[data-site]').forEach(b=>b.setAttribute('aria-pressed',String(locked&&+b.dataset.site===id)));
    document.querySelectorAll('[data-angle]').forEach(b=>b.remove());
    sites[id].views.forEach((name,i)=>{
      const button=document.createElement('button');
      button.dataset.angle=i;button.textContent=name;button.onclick=()=>select(i);
      el('angles').insertBefore(button,el('reset'));
    });
  }
  function pin(id){
    locked=true;changeSite(id);select(0);
    audio?.sync(time,playing&&enabled,site);
  }
  function select(i){
    camera=i;world.select(i,site);dirty=true;menu(false);describe();
    document.querySelectorAll('[data-angle]').forEach(button=>{
      const active=Number(button.dataset.angle)===i;
      button.setAttribute('aria-pressed',String(active));
      if(active)el('cam').querySelector('span').textContent=button.textContent;
    });
  }
  document.querySelectorAll('[data-site]').forEach(b=>b.onclick=()=>pin(+b.dataset.site));
  document.querySelectorAll('[data-replay]').forEach(b=>b.onclick=()=>{
    follow(chapters[+b.dataset.replay].at-5);changePlay(true);
  });
  el('follow').onclick=()=>follow(time);
  el('place').onclick=()=>menu(el('locations').hidden?'locations':false);
  el('reset').onclick=()=>select(camera);
  el('cam').onclick=()=>menu(el('angles').hidden?'angles':false);
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.picker'))menu(false)});
  function display(){
    menu(false);el('ui').hidden=!el('ui').hidden;el('show').hidden=!el('ui').hidden;
  }
  el('show').onclick=el('hide').onclick=display;
  el('info').onclick=()=>{
    wasPlaying=playing;changePlay(false);menu(false);
    notes.showModal();notes.scrollTop=0;
  };
  el('close').onclick=()=>notes.close();
  notes.onclose=()=>changePlay(wasPlaying);
  notes.onclick=e=>{
    const b=notes.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)notes.close();
  };
  el('full').hidden=!document.fullscreenEnabled;
  el('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
  document.onfullscreenchange=()=>label('full',document.fullscreenElement?'reduce':'expand',document.fullscreenElement?'退出全屏 (F)':'全屏 (F)');
  const fingers=new Map();
  const span=()=>{
    const [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y);
  };
  scene.onpointerdown=e=>{
    scene.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e);
  };
  scene.onpointermove=e=>{
    const from=fingers.get(e.pointerId);
    if(!from)return;
    const old=fingers.size===2?span():0;
    fingers.set(e.pointerId,e);
    if(old>0)world.scale(old/Math.max(1,span()));
    else world.orbit(e.x-from.x,e.y-from.y);
    dirty=true;
  };
  scene.onlostpointercapture=scene.onpointercancel=scene.onpointerup=e=>fingers.delete(e.pointerId);
  scene.onwheel=e=>{e.preventDefault();world.scale(Math.exp(e.deltaY*.001));dirty=true};
  scene.ondblclick=()=>select(camera);
  addEventListener('keydown',e=>{
    if(notes.open||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.target===slider&&['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
    if(e.key===' '&&e.target.matches('button:focus-visible')&&e.target!==el('play'))return;
    const actions={
      ' ':toggle,arrowleft:()=>jump(section-1),arrowright:()=>jump(section+1),
      c:()=>select((camera+1)%sites[site].views.length),r:()=>select(camera),i:el('info').onclick,h:display,m:sound,
      a:()=>follow(time),l:()=>pin((site+1)%sites.length),
      f:()=>{if(document.fullscreenEnabled)el('full').click()},
      escape:()=>{if(el('ui').hidden)display();menu(false)}
    };
    const act=actions[e.key.toLowerCase()];
    if(act){e.preventDefault();act()}
    else if(/^[1-8]$/.test(e.key))jump(Number(e.key)-1);
  });
  addEventListener('resize',()=>dirty=true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)changePlay(false);dirty=true});
  scene.addEventListener('webglcontextlost',e=>{
    e.preventDefault();changePlay(false);el('loading').hidden=false;
    el('loading').textContent='图形设备连接中断，正在等待恢复…';
  });
  scene.addEventListener('webglcontextrestored',()=>location.reload());
  function animate(now){
    if(playing)setTime(time+clamp((now-previous)/1000,0,.25)*speeds[speed]);
    previous=now;
    if(dirty){world.draw(time);dirty=false}
    requestAnimationFrame(animate);
  }
  setTime(0);animate(performance.now());
  window.sceneReady=true;el('loading').hidden=true;
})();
