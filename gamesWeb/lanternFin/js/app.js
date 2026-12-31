'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const {stages,seas,endings}=Chronicle,O=Ocean,R=Renderer($('stage'));
  const icons={
    map:'M2 5L9 2 15 5 22 2V19L15 22 9 19 2 22Z M9 2V19 M15 5V22',
    book:'M12 6Q7 2 2 4V19Q7 17 12 21Q17 17 22 19V4Q17 2 12 6V21',
    sound:'M3 9H7L12 4V20L7 15H3Z M16 8Q20 12 16 16 M19 5Q26 12 19 19',
    mute:'M3 9H7L12 4V20L7 15H3Z M16 9L22 15 M16 15L22 9',
    pause:'M8 5V19H9V5Z M15 5V19H16V5Z',
    screen:'M4 9V4H9 M15 4H20V9 M4 15V20H9 M15 20H20V15',
    pulse:'M12 1Q13 11 22 12Q13 13 12 23Q11 13 2 12Q11 11 12 1Z M5 7A9 9 0 0 1 8 4 M16 4A9 9 0 0 1 20 8 M20 16A9 9 0 0 1 16 20 M8 20A9 9 0 0 1 4 16',
    dash:'M2 13Q10 12 16 5L15 9 22 8Q14 12 11 20L11 15Q6 17 1 17 M4 9L9 7'
  };
  function icon(k){
    return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[k]+'"/></svg>';
  }
  document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
  const key='lanternFin.v1',keys=new Set(),panel=$('panel');
  let s=O.fresh(),g=null,screen='',home=true,ctx,touch=null,action={},last=0,autosave=0,story=0;
  let puzzle,shopReturn,previousMap,gain=0,tab=0,back='',timer,writeError=false,darkMap=false;
  try{s=O.read(localStorage.getItem(key))}catch{}
  function save(){
    try{localStorage.setItem(key,JSON.stringify(s))}catch{
      if(!writeError)toast('浏览器未允许存档，本次进度仅保存在内存中');
      writeError=true;
    }
  }
  function checkpoint(){
    if(g&&!g.result){s.current=g.id;s.run=O.snapshot(g);save()}
  }
  function toast(text){
    $('toast').textContent=text;$('toast').hidden=false;clearTimeout(timer);
    timer=setTimeout(()=>$('toast').hidden=true,2400);
  }
  function sound(kind){
    if(s.mute||!window.AudioContext)return;
    try{
      ctx??=new AudioContext();
      if(ctx.state==='suspended')ctx.resume();
      const t=ctx.currentTime,osc=ctx.createOscillator(),amp=ctx.createGain();
      const [a,b,d]=({dash:[320,48,.22],lit:[370,970,.49],open:[240,550,.24],hurt:[119,31,.34],
        relic:[550,1480,.62],pearl:[760,1300,.13],pulse:[525,89,.56],button:[460,310,.1]})[kind]||[135,83,.12];
      osc.type=kind==='hurt'?'triangle':'sine';
      osc.frequency.setValueAtTime(a,t);osc.frequency.exponentialRampToValueAtTime(b,t+d);
      amp.gain.setValueAtTime(.001,t);amp.gain.exponentialRampToValueAtTime(.085,t+.012);
      amp.gain.exponentialRampToValueAtTime(.0001,t+d);
      osc.connect(amp).connect(ctx.destination);osc.start();osc.stop(t+d);
    }catch{}
  }
  function controls(){
    $('home').hidden=$('cover').hidden=!home;$('hud').hidden=home;
    $('tools').hidden=!!screen;$('overlay').hidden=!screen;
    document.querySelector('[data-act=pause]').hidden=home;
    document.querySelector('[data-act=sound]').innerHTML=icon(s.mute?'mute':'sound');
    document.querySelector('[data-act=screen]').hidden=!document.fullscreenEnabled;
    $('start').textContent=s.run?'继续洄游':s.cleared===36?'重游六海':s.cleared?'继续洄游':'开启洄游';
  }
  function stop(){touch=null;action={};keys.clear()}
  function resume(){stop();screen='';controls();document.activeElement.blur()}
  function title(){checkpoint();home=true;g=null;resume()}
  function start(id=s.current,dark=false,restore=false){
    if(!Number.isInteger(id)||id<0||id>Math.min(s.cleared,35)||dark&&s.cleared!==36)return;
    g=O.create(s,id,dark,restore);home=false;autosave=0;story=restore&&s.run?.time>8?0:8;
    s.current=id;resume();checkpoint();hud();R.frame(g,0,false);
  }
  function button(act,label,primary=false,disabled=false){
    return '<button class="btn '+(primary?'primary':'')+'" data-act="'+act+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
  }
  const row=(...html)=>'<div class="row">'+html.join('')+'</div>';
  function modal(id,heading,content,close='',wide=false,cap=''){
    stop();screen=id;controls();
    panel.className=wide?'wide':'';
    panel.innerHTML=(close?'<button class="close" data-act="'+close+'" aria-label="关闭">×</button>':'')+
      '<small>'+cap+'</small><h2 id="heading">'+heading+'</h2>'+content;
    panel.scrollTop=0;
  }
  function help(){
    modal('help','游玩指南',`<div class="list">
      <div><b>游动</b><span>方向键 / WASD，或按住画面指向目的地。跟随金色箭头，游到目标旁。</span></div>
      <div><b>灯波</b><span>空格 / J 或右下按钮。照亮机关，震晕敌人，消去圈内的红色弹丸。</span></div>
      <div><b>冲刺</b><span>Shift / K 或右下按钮。穿过危险，自动瞄准近处的红茧或已震晕的猎手与首领。</span></div>
      <div><b>海图</b><span>M 或点击左下小图。白点是你，金点是目标，紫菱是遗物。游入开启的潮门过关。</span></div>
      <div><b>灯芯匣</b><span>每收集两件遗物，在图谱里解锁一盘灯路谜题。</span></div>
      <div><b>拾取</b><span>金珠可改装，青色珠回复耐久。每关一件遗物，过关后入藏。无伤过关另奖 4 珠。</span></div>
      <div><b>存档</b><span>自动保存当前关卡与进度。Esc 暂停，可在这里开启舒缓模式，增加耐久与受击保护。</span></div>
    </div>`+row(button(back,'明白了',true)) ,back,true,'灯鳍洄游　·　引路笺');
  }
  function pause(){
    if(!g||g.result)return;
    checkpoint();
    modal('pause','暂歇',`<h3>${g.stage.name} · ${g.stage.title}</h3><p>${g.stage.story}</p><small>${g.stage.hint}</small>`+
      row(button('resume','继续游动',true),button('chart','海图'),button('help','指南'))+
      row(button('shop','鱼身改装'),button('map','洄游图谱'),button('retry','重试本关'))+
      row(button('easy','舒缓模式 · '+(s.easy?'开':'关')),button('title','回到标题')),'resume',false,seas[g.sea].name+'　/　'+num(g.id+1));
  }
  function shop(){
    const back=shopReturn;
    modal('shop','鱼身改装','<div class="list">'+O.gear.map(([k,desc],i)=>{
      const n=s.gear[i],cost=O.price(n);
      return '<div><span><b>'+k+'</b>　<em>'+'◆'.repeat(n)+'◇'.repeat(4-n)+'</em><br><small>'+desc+'</small></span>'+
        button('buy:'+i,cost?'◈ '+cost:'已满',false,!cost||s.pearls<cost)+'</div>';
    }).join('')+'</div>'+ (s.cleared>=6?'<h3>潮印 · 选一枚随行</h3><div class="tabs">'+
      O.charms.map(([name],i)=>'<button data-act="charm:'+i+'" class="'+(i===s.charm?'active':'')+'" '+(s.cleared<(i+1)*6?'disabled':'')+'>'+name+'</button>').join('')+'</div><small>'+(O.charms[s.charm]?.[1]||'每通过一章可解锁新的潮印。')+'</small>':'')+row(button(back,'返回',true)),back,false,'可用金珠　◈ '+s.pearls);
  }
  const num=i=>String(i).padStart(2,'0');
  function map(){
    const dark=darkMap&&s.cleared===36;
    let content='<div class="tabs">'+seas.map((a,i)=>'<button class="'+(i===tab?'active':'')+'" data-act="tab:'+i+'">'+a.name+'</button>').join('')+'</div>';
    content+='<div class="list">'+stages.slice(tab*6,tab*6+6).map(v=>{
      const ok=v.id<=s.cleared,got=s.relics.includes(v.id),done=dark?s.night.includes(v.id):v.id<s.cleared;
      return '<button class="level" data-act="select:'+v.id+'" '+(ok?'':'disabled')+'><strong>'+num(v.id+1)+'　'+v.name+'</strong><small>'+
        (got?'◇ '+v.relic+' · '+v.note:ok?v.title+'　·　遗物待寻':'尚未抵达')+'</small><em>'+
        (!ok?'—':done?(s.perfect.includes(v.id)?'无伤':'完成'):s.run?.id===v.id&&!!s.run.dark===dark?'继续':'启程')+'</em></button>';
    }).join('')+'</div>';
    if(s.choices[tab]!=null)content+='<p>'+seas[tab].after[s.choices[tab]]+'</p>';
    content+=row(button(back,'返回'),button('gear','鱼身改装'),button('puzzles','灯芯匣 '+s.boxes.length+'/18'),s.cleared===36?button('night',dark?'切回白昼':'挑战夜潮',true)+button('endings','结局册'):'');
    modal('map',dark?'夜潮 · '+s.night.length+' / 36':'洄游图谱',content,back,true,
      '航程 '+s.cleared+' / 36　 ·　 遗物 '+s.relics.length+' / 36　 ·　 无伤 '+s.perfect.length);
  }
  function radar(cv,detail=false){
    const c=cv.getContext('2d'),w=cv.width,h=cv.height;
    c.clearRect(0,0,w,h);
    function point(o,r,col){
      c.fillStyle=col;c.beginPath();c.arc(o.x/g.w*w,o.y/g.h*h,r,0,O.tau);c.fill();
    }
    const size=detail?1.45:1;
    for(const r of g.reefs)point(r,r.r*w/g.w,'#466372');
    if(detail){
      for(const f of g.foes)point(f,5,'#fb6d70');
      for(const l of g.loot)if(!l.taken)point(l,3,l.heal?'#70f5cf':'#cca763');
    }
    for(const o of g.targets)if(!o.done)point(o,6*size,'#ffc76e');
    if(g.boss?.hp)point(g.boss,10*size,'#ff624f');
    if(!g.relic.taken)point(g.relic,7*size,'#d989ff');
    point(g.gate,8*size,O.ready(g)?'#8bffdf':'#578479');
    point(O.next(g),10*size,'#ffdd7359');
    point(g.p,8*size,'white');
  }
  function chart(){
    modal('chart',g.stage.name,'<canvas id="chart" width="880" height="450"></canvas><p>白 · 灯鳍　 金 · 目标　 紫 · 遗物　 青 · 潮门　 红 · 敌群</p><small>'+g.stage.hint+'</small>'+row(button('resume','返回水中',true)), 'resume',true,seas[g.sea].name+'　/　海图');
    radar($('chart'),true);
  }
  function settle(choice){
    gain=O.settle(s,g,choice);save();win();
  }
  function result(){
    if(g.result==='lost'){
      s.run=null;s.current=g.id;save();
      modal('lost','灯火暂熄','<p>灯婆把你捞回了巷口。<br>贴近敌人先放灯波，再冲撞发光的核心。</p><small>本关拾取会重置，之前的收藏与改装仍在。</small>'+
        row(button('retry','再试一次',true),button('easy','舒缓模式 · '+(s.easy?'开':'关')),button('title','回到标题')));
    }else if(g.boss){
      const sea=seas[g.sea];
      modal('choice','潮汐的抉择','<p>'+sea.boss+' 已经自由。接下来，你要把灯引向何处？</p><small>选择会改变终章。重游本关可以改写决定。</small>'+
        row(button('vote:0',sea.choices[0],true),button('vote:1',sea.choices[1])),'',false,sea.name+'　·　章末');
    }else settle();
  }
  function win(){
    const v=g.stage,sea=seas[g.sea];
    modal('win',v.name,'<h3>金珠 +'+gain+(g.hit?'':'　·　无伤洄游')+'</h3>'+
      (g.boss?'<p>'+sea.after[s.choices[g.sea]]+'</p><small>潮印 · '+O.charms[g.sea][0]+'　'+O.charms[g.sea][1]+'，可在鱼身改装中切换。</small>':'')+
      (g.relic.taken?'<p><em>◇ '+v.relic+'</em><br>'+v.note+'</p>':'<p>遗物尚未找到，可从图谱重游。</p>')+
      row(button('next',g.id===35?'前往终章':'游向下一关',true),button('shop','鱼身改装'),button('map','洄游图谱'),s.boxes.length<Math.floor(s.relics.length/2)?button('puzzles','灯芯匣 · 待修复'):''),'',false,sea.name+'　/　'+num(g.id+1)+'　·　完成');
  }
  function ending(id){
    if(!s.endings.includes(id))s.endings.push(id);save();
    modal('ending',endings[id][0],'<p>'+endings[id][1]+'</p><small>已解锁夜潮挑战。镜像航路，更多敌群，更密集的弹幕。</small>'+
      row(button('title','回到标题'),button('endings','结局册'),s.relics.length===36&&id!==3?button('hidden','点亮走马灯',true):''),'',false,'终章　/　'+num(id+1));
  }
  function boxes(){
    const available=Math.floor(s.relics.length/2);
    const list=Circuit.names.map((name,i)=>button('box:'+i,(s.boxes.includes(i)?'◆ ':'')+num(i+1)+' · '+name,i<available&&!s.boxes.includes(i),i>=available)).join('');
    modal('boxes','灯芯匣','<p>每收齐两件遗物，解开一只匣子的封条。首次修复奖励 12 金珠。</p><div class="boxes">'+list+'</div>'+row(button(previousMap,'返回',true)),previousMap,true,'修复 '+s.boxes.length+' / 18　 ·　 已开启 '+available+' 匣');
  }
  function board(){
    const {id,n,tiles}=puzzle,on=Circuit.reach(puzzle),done=on.size===tiles.length;
    if(done&&!s.boxes.includes(id)){s.boxes.push(id);s.pearls+=12;toast('修复成功 · 金珠 +12');sound('relic')}
    s.tiles[id]=tiles;save();
    const grid=tiles.map((mask,i)=>{
      const rays=[0,1,2,3].filter(d=>mask&(1<<d)).map(d=>'<path d="M24 24V0" transform="rotate('+90*d+' 24 24)"/>').join('');
      return '<button data-act="turn:'+i+'" aria-label="转动第 '+(i+1)+' 格" class="'+(on.has(i)?'live':'')+'"><svg viewBox="0 0 48 48" stroke="currentColor" stroke-width="4">'+rays+
        '<circle cx="24" cy="24" r="'+(i?5:10)+'" fill="#153248"/>'+(i?'':'<path d="M24 16L28 24L24 32L20 24Z" fill="currentColor" stroke="none"/>')+'</svg></button>';
    }).join('');
    modal('board',Circuit.names[id],'<small>点按旋转，让左上角的灯火传遍所有格子。</small><div class="board" style="--n:'+n+'">'+grid+'</div>'+
      row(button('boxes','匣架'),button('reset','重排'),done?(id+1<Math.floor(s.relics.length/2)?button('box:'+(id+1),'下一匣',true):button('boxes','已修复',true)):button('hint','校准一格',true)),'boxes',false,'灯芯匣 '+num(id+1)+'　 ·　 '+on.size+' / '+tiles.length);
  }
  function book(){
    modal('book','结局册','<div class="list">'+endings.map(([n],i)=>'<div><span>'+num(i+1)+'　'+(s.endings.includes(i)?n:['四次以上选择居民','四次以上选择海洋','两边各选三次','集齐三十六件遗物'][i])+'</span>'+
      (s.endings.includes(i)||i===3&&s.relics.length===36?button('read:'+i,'重温'):'未解锁')+'</div>').join('')+'</div><p>重游章末可更改选择。第一项偏向居民，第二项偏向海洋。</p>'+row(button('title','回到标题'),button('map','洄游图谱',true)));
  }
  function act(cmd){
    const [k,arg]=cmd.split(':'),i=Number(arg);
    if(k==='pulse'||k==='dash'){action[k]=true;return}
    if(k==='sound'){s.mute=!s.mute;save();controls()}
    sound('button');
    switch(k){
      case 'screen':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('当前窗口无法切换全屏'));break;
      case 'start':if(!s.run&&s.cleared===36)act('map');else start(s.current,!!s.run?.dark,true);break;
      case 'resume':resume();break;
      case 'title':title();break;
      case 'pause':pause();break;
      case 'retry':start(g.id,g.dark);break;
      case 'select':
        if(s.run&&(s.run.id!==i||!!s.run.dark!==darkMap)){
          modal('confirm','改道洄游','<p>离开会重置当前关卡内的拾取和目标。已通关的记录会保留。</p>'+row(button('returnMap','留在图谱'),button('change:'+i,'确认改道',true)),'returnMap');break;
        }
        start(i,darkMap,true);break;
      case 'change':start(i,darkMap);break;
      case 'puzzles':previousMap=screen==='win'?'win':'returnMap';boxes();break;
      case 'boxes':boxes();break;
      case 'box':puzzle=Circuit.make(i,s.tiles[i]);board();break;
      case 'reset':puzzle=Circuit.make(puzzle.id);board();break;
      case 'turn':puzzle.tiles[i]=Circuit.turn(puzzle.tiles[i]);board();break;
      case 'hint':Circuit.hint(puzzle);board();break;
      case 'night':darkMap=!darkMap;map();break;
      case 'map':
        back=screen==='book'?'title':screen||'title';tab=Math.floor((g?.id??s.current)/6);darkMap=!!(g?.dark??s.run?.dark);map();break;
      case 'returnMap':map();break;
      case 'tab':tab=i;map();break;
      case 'shop':case 'gear':shopReturn=screen==='map'?'returnMap':screen;shop();break;

      case 'charm':
        if(s.cleared>=(i+1)*6){
          s.charm=i;
          if(g&&!g.result)Object.assign(g.p,O.stats(s));
          save();shop();
        }
        break;
      case 'buy':if(O.buy(s,i)){
        if(g&&!g.result){
          const old=g.p.max;Object.assign(g.p,O.stats(s));g.p.hp+=g.p.max-old;checkpoint();
        }else if(s.run&&i===0)s.run.hp++;
        save();shop();
      }break;
      case 'help':back=screen||'title';help();break;
      case 'easy':s.easy=!s.easy;save();if(screen==='lost')result();else{
        const old=g.p.max;g.easy=s.easy;Object.assign(g.p,O.stats(s));
        g.p.hp=O.clamp(g.p.hp+g.p.max-old,1,g.p.max);pause()
      }break;
      case 'vote':settle(i);break;
      case 'chart':chart();break;
      case 'win':win();break;
      case 'next':if(g.id===35)ending(O.ending(s));else start(g.id+1,g.dark);break;
      case 'endings':case 'book':book();break;
      case 'hidden':ending(3);break;
      case 'read':ending(i);break;
    }
  }
  function html(id,v){if($(id).innerHTML!==v)$(id).innerHTML=v}
  addEventListener('resize',()=>R.frame(g,0,home));
  function hud(){
    const {p,stage,boss,sea}=g,ready=O.ready(g);
    html('health','<i></i>'.repeat(p.hp)+'<i class="off"></i>'.repeat(p.max-p.hp));
    html('wallet','◈ '+(s.pearls+g.loot.filter(l=>l.taken&&!l.heal).length)+(g.relic.taken?'　◇':'')+(p.charm>=0?'　'+O.charms[p.charm][0]+(p.charm===0&&p.blocked?' · 破':''):''));
    html('area',(g.dark?'夜潮 · ':'')+seas[sea].name+'　'+num(g.id+1)+'　'+(boss?seas[sea].boss:stage.name));
    const progress=boss?boss.hp+' / '+boss.max:O.count(g)+' / '+g.targets.length;
    html('goal',ready?'潮门已开 · 游入金色拱门':stage.hint+'　'+progress+(g.chain>0?'　'+Math.ceil(g.chain)+' 秒':''));
    $('bar').hidden=!boss||ready;if(boss)$('bar').firstElementChild.style.width=100*boss.hp/boss.max+'%';
    $('line').hidden=story<=0||ready;
    if(!$('line').hidden)html('line','<small>'+seas[sea].voice+'</small>'+stage.story+(g.id===0?'<small>方向键或按住画面游动　·　靠近后按空格或点灯波</small>':''));
    $('pulse').style.setProperty('--fill',100*(1-p.pulse/(p.charm===3?.6:.92))+'%');
    $('dash').style.setProperty('--fill',100*(1-p.cd/p.cool)+'%');
    radar($('radar').firstElementChild);
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-act]');if(b&&!b.disabled)act(b.dataset.act);
  });
  const stage=$('stage');
  stage.onpointerdown=e=>{
    if(!g||screen)return;
    stage.setPointerCapture(e.pointerId);touch=e;
  };
  stage.onpointermove=e=>{if(touch?.pointerId===e.pointerId)touch=e};
  stage.onlostpointercapture=e=>{if(touch?.pointerId===e.pointerId)touch=null};
  stage.onpointercancel=stage.onlostpointercapture;
  stage.oncontextmenu=e=>e.preventDefault();
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const k=e.code;
    if(e.repeat&&(k==='Escape'||k==='KeyM'))return;
    if(k==='Escape'&&!e.repeat){
      if(screen)panel.querySelector('.close')?.click();else pause();return;
    }
    if(screen){if(k==='KeyM'&&screen==='chart')resume();return}
    if(home){if(k==='Enter'&&!e.repeat&&document.activeElement===document.body)act('start');return}
    if(k==='KeyM'){chart();return}
    if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();
    keys.add(k);
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>{if(!screen&&g)pause()});
  addEventListener('pagehide',checkpoint);
  const pressed=(...codes)=>codes.some(x=>keys.has(x));
  function loop(now){
    const dt=Math.min(.06,(now-last)/1000);last=now;
    if(!screen&&g){
      let x=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft');
      let y=pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp');
      if(touch)({x,y}=R.vector(g,touch));
      const input={x,y,dash:action.dash||pressed('ShiftLeft','ShiftRight','KeyK'),pulse:action.pulse||pressed('Space','KeyJ')};
      action={};story-=dt;
      const ticks=Math.ceil(dt*90);
      for(let i=0;i<ticks;i++)O.step(g,input,dt/ticks);
      for(const event of g.events){R.effect(event);sound(event.type)}
      g.events.length=0;
      hud();autosave+=dt;
      if(g.result)result();else if(autosave>1.8){checkpoint();autosave=0}
    }
    if(!screen)R.frame(g,dt,home,story>0);
    requestAnimationFrame(loop);
  }
  controls();requestAnimationFrame(loop);
})();
