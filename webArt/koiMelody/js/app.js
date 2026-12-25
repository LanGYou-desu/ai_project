'use strict';

(() => {
  const $=id=>document.getElementById(id);
  const pond=Pond.create($('pond'),$('bg'));
  const scenes=['晴昼','晚霞','月夜'],icons=['sun','dusk','moon'];
  const key='koi-melody.v1', buttons=['scene','tone','score'];
  let library=[];
  try { library=Music.read(localStorage.getItem(key)) } catch {}
  let song=Music.demos[0],voice=0,scene=0,muted=false;
  let recording=null,playing=false,started=0,offset=0,cursor=0,sources=[];
  let ctx,out,clips,loading,toastTimer,activeMenu,exporting=false;
  const pad=n=>String(n).padStart(2,'0');
  const clock=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60));
  const icon=(id,name)=>$(id).querySelector('use').setAttribute('href','#'+name);
  const title=(id,name)=>$(id).querySelector('span').textContent=name;
  function toast(msg){
    clearTimeout(toastTimer);
    $('toast').textContent=msg;
    $('toast').hidden=false;
    toastTimer=setTimeout(()=>$('toast').hidden=true,2300);
  }
  function save(){
    try { localStorage.setItem(key,JSON.stringify(library));return true }
    catch { toast('浏览器无法保存，请及时下载');return false }
  }
  function audio(){
    if(!ctx){
      ctx=new AudioContext({latencyHint:'interactive'});
      out=ctx.createGain();
      out.gain.value=muted?0:1;
      out.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
      loading=Music.decode(ctx,Samples).then(data=>{
        clips=data;
        waveform();
      }).catch(()=>toast('声音素材读取失败，请刷新重试'));
    }
    if(ctx.state!=='running' && navigator.userActivation?.isActive!==false)ctx.resume();
    return loading;
  }
  // The first gesture unlocks Web Audio even on browsers that suspend new contexts.
  document.addEventListener('pointerdown',audio,{capture:true,once:true});
  function refresh(){
    icon('play',playing?'pause':'start');
    $('play').title=playing?'暂停 (空格)':'播放 (空格)';
    $('record').classList.toggle('active',!!recording);
    $('record').title=recording?'结束录制 (R)':'录制演奏 (R)';
    title('record',recording?'结束':'录制');
    title('score',recording?'等待落指':song.title);
    for(const id of ['play','score','tone'])$(id).disabled=!!recording;
    $('download').disabled=!!recording||exporting;
    title('tone',Music.tones[voice]);
    title('scene',scenes[scene]);
    icon('scene',icons[scene]);
  }
  function length(){
    return clips?Music.duration(song,clips,voice):song.length;
  }
  function progress(t){
    const bars=$('wave').children;
    const end=t/(recording?Music.limit:length())*bars.length;
    for(let i=0;i<bars.length;i++)bars[i].classList.toggle('lit',i<end);
  }
  function waveform(){
    const bars=Array(28).fill(0);
    if(song.events){
      for(const e of song.events){
        bars[Math.floor(e.t/length()*bars.length)]+=1-e.y*.6;
      }
    }else if(clips){
      const samples=clips[song.clip].getChannelData(0);
      for(let i=0;i<samples.length;i+=16){
        const j=Math.floor(i/samples.length*bars.length);
        bars[j]=Math.max(bars[j],Math.abs(samples[i]));
      }
    }
    const max=Math.max(...bars,.001);
    $('wave').replaceChildren(...bars.map(v=>{
      const b=document.createElement('i');
      b.style.height=4+Math.sqrt(v/max)*25+'px';
      return b;
    }));
    progress(offset);
  }
  function pause(reset=false){
    if(playing){
      offset=ctx.currentTime-started;
      for(const source of sources)source.stop();
    }
    sources=[]; playing=false;
    if(reset)offset=cursor=0;
    refresh();progress(offset);
  }
  async function toggle(){
    if(recording)return;
    if(playing)return pause();
    await audio();
    if(!clips || recording || playing)return;
    if(offset>=length())offset=cursor=0;
    started=ctx.currentTime-offset;
    sources=Music.schedule(ctx,out,clips,song,voice,ctx.currentTime,offset);
    playing=true;
    $('hint').classList.add('gone');
    refresh();
  }
  function select(next){
    const resume=playing;
    pause(true);
    song=next;
    if(next.events)voice=next.voice;
    waveform();refresh();
    if(resume)toggle();
  }
  function record(){
    if(!recording){
      if(library.length>=8)return toast('已存满八首，请先在曲目中删除一首');
      audio();pause(true);
      recording={events:[],voice};
      $('hint').textContent='轻点水面开始录制';
      $('hint').classList.remove('gone');
      refresh();
      return;
    }
    const take=recording;
    recording=null;
    $('hint').classList.add('gone');
    if(take.events.length){
      const now=new Date();
      take.title='拾音 '+pad(now.getHours())+':'+pad(now.getMinutes())+':'+pad(now.getSeconds());
      take.length=Math.min(Music.limit,Math.max(.4,ctx.currentTime-started,
        take.events.at(-1).t+.01));
      library.unshift(take);
      if(save())toast('已存入「我的录音」');
      select(take);
    }else toast('未落指，已取消录制');
    refresh();
  }

  function strike(x,y){
    $('hint').classList.add('gone');
    pond.note(x,y,Music.label(x));
    const take=recording;
    function trigger(){
      if(!clips)return;
      const now=ctx.currentTime;
      Music.playSample(ctx,out,clips,voice,{x,y},now);
      if(!take || take!==recording)return;
      if(!take.events.length)started=now;
      if(now-started<Music.limit)take.events.push({x,y,t:now-started});
      if(take.events.length===600 || now-started>=Music.limit)record();
    }
    if(ctx?.state!=='running')audio();
    if(clips)trigger();else loading.then(trigger);
  }
  const fingers=new Map();
  function touch(e){
    const x=Math.min(1,Math.max(0,e.clientX/innerWidth));
    const y=Math.min(1,Math.max(0,e.clientY/innerHeight));
    if(fingers.get(e.pointerId)===Music.index(x))return;
    fingers.set(e.pointerId,Music.index(x));
    strike(x,y);
  }
  $('pond').onpointerdown=e=>{
    if(e.button || activeMenu)return;
    $('pond').setPointerCapture(e.pointerId);
    touch(e);
  };
  $('pond').onpointermove=e=>{if(fingers.has(e.pointerId))touch(e)};
  $('pond').onlostpointercapture=e=>fingers.delete(e.pointerId);

  function close(){
    if(activeMenu)$(activeMenu).setAttribute('aria-expanded',false);
    $('menu').hidden=true;
    activeMenu=null;
  }
  function open(id){
    if(activeMenu===id)return close();
    close();
    const menu=$('menu');
    menu.replaceChildren();
    activeMenu=id;
    $(id).setAttribute('aria-expanded',true);
    function heading(label){
      const h=document.createElement('h3');
      h.textContent=label;menu.append(h);
    }
    function row(label,selected,action,item){
      const line=document.createElement('div'),btn=document.createElement('button');
      line.className='menuRow';
      const span=document.createElement('span');
      span.textContent=label;
      btn.append(span);
      if(item){
        const time=document.createElement('time');
        time.textContent=clock(item.length);
        btn.append(time);
      }
      if(selected){
        btn.className='selected';
        btn.insertAdjacentHTML('beforeend','<svg><use href="#check"/></svg>');
      }
      btn.onclick=()=>{close();action();$(id).focus({preventScroll:true})};
      line.append(btn);
      if(item?.events){
        const del=document.createElement('button');
        del.title='删除 '+label;
        del.className='remove';
        del.innerHTML='<svg><use href="#close"/></svg>';
        del.onclick=()=>{
          if(!confirm('删除「'+label+'」？'))return;
          library=library.filter(x=>x!==item);
          if(song===item){pause(true);select(Music.demos[0])}
          save();close();open(id);
        };
        line.append(del);
      }
      menu.append(line);
    }
    if(id==='score'){
      heading('池畔小曲');
      for(const s of Music.demos)row(s.title,s===song,()=>select(s),s);
      heading(library.length?'我的录音 · '+library.length+' / 8':'录制后，曲子会出现在这里');
      for(const s of library)row(s.title,s===song,()=>select(s),s);
    }else if(id==='scene'){
      heading('池景');
      scenes.forEach((s,i)=>row(s,scene===i,()=>{
        scene=i;
        $('world').dataset.scene=i;pond.setScene(i);refresh();
      }));
    }else{
      heading('演奏音色');
      Music.tones.forEach((s,i)=>row(s,voice===i,()=>{
        if(song.events)pause(true);
        voice=i;
        waveform();refresh();
        toast(s+' · 轻触水面试听');
      }));
    }
    menu.hidden=false;
    const bounds=$(id).getBoundingClientRect(),width=menu.offsetWidth;
    menu.style.left=Math.max(10,Math.min(innerWidth-width-10,bounds.left+(bounds.width-width)/2))+'px';
    menu.style.bottom=innerHeight-bounds.top+24+'px';
    menu.querySelector('.selected')?.focus({preventScroll:true});
  }
  for(const id of buttons)$(id).onclick=async()=>{
    await audio();
    if(clips)open(id);
  };
  addEventListener('resize',close);
  document.addEventListener('click',e=>{
    if(!e.target.closest('#menu,#score,#scene,#tone'))close();
  });
  $('record').onclick=record;
  $('play').onclick=toggle;
  $('mute').onclick=()=>{
    muted=!muted;
    if(ctx)out.gain.setTargetAtTime(muted?0:1,ctx.currentTime,.01);
    icon('mute',muted?'silent':'sound');
    $('mute').title=muted?'开启声音 (M)':'静音 (M)';
  };
  if(!document.fullscreenEnabled)$('full').remove();
  else{
    $('full').onclick=async()=>{
      try{
        if(document.fullscreenElement)await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      }catch{toast('当前浏览器无法进入全屏')}
    };
    document.onfullscreenchange=()=>{
      icon('full',document.fullscreenElement?'shrink':'expand');
      $('full').title=document.fullscreenElement?'退出全屏':'全屏';
    };
  }
  $('freeze').checked=matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('freeze').onchange=()=>pond.freeze($('freeze').checked);
  $('freeze').onchange();
  $('guide').onclick=()=>$('manual').showModal();
  $('dismiss').onclick=()=>$('manual').close();

  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||$('manual').open||e.repeat)return;
    if(e.key==='Escape'&&activeMenu){$(activeMenu).focus();close();return}
    if(activeMenu)return;
    const k=e.key.toLowerCase();
    if(k===' '){
      if(e.target.closest('button')&&e.target.id!=='play')return;
      e.preventDefault();toggle();
    }else if(k==='r')record();
    else if(k==='m')$('mute').click();
    else if(k.length===1 && 'asdfghjkl'.includes(k))strike(('asdfghjkl'.indexOf(k)+3.5)/15,.5);
  });
  $('download').onclick=async()=>{
    if(exporting||recording)return;
    exporting=true;refresh();
    const item=song,selected=voice;
    try{
      await audio();
      const file=await Music.render(item,clips,selected);
      const url=URL.createObjectURL(new Blob([file],{type:'audio/wav'}));
      const a=document.createElement('a');
      a.href=url;a.download='听鲤-'+item.title.replaceAll(':','-')+'.wav';a.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    }catch{toast('导出失败，请检查浏览器的音频支持')}
    finally{exporting=false;refresh()}
  };

  // Ripple at audible attacks in each pre-recorded track.
  let last=0,lastPeak=-1;
  function frame(now){
    requestAnimationFrame(frame);
    if(now-last<1000/50)return;
    const dt=Math.min((now-last)/1000,.06);
    last=now;
    if(playing){
      const t=ctx.currentTime-started;
      if(song.events){
        while(cursor<song.events.length && song.events[cursor].t<=t){
          const e=song.events[cursor++];
          pond.note(e.x,e.y,Music.label(e.x));
        }
      }else{
        const buf=clips[song.clip],data=buf.getChannelData(0);
        const sample=Math.floor(buf.sampleRate*t);
        if(t-lastPeak>.43 || t<lastPeak){
          for(let i=sample;i<sample+1024;i+=8){
            if(Math.abs(data[i])>.045){
              pond.note(.5+.28*Math.cos(t*1.72),.48+.19*Math.sin(t*2.4),'');
              lastPeak=t;break;
            }
          }
        }
      }
      progress(t);
      if(t>=length())pause(true);
    }else if(recording?.events.length){
      const t=ctx.currentTime-started;
      title('score',clock(t));
      progress(t);
      if(t>=Music.limit)record();
    }
    pond.draw(dt);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      if(playing)pause();
      if(recording)record();
    }
  });
  refresh();
  // Decode locally in advance so the first touch is responsive.
  audio();
  requestAnimationFrame(frame);
})();
