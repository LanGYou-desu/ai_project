'use strict';
const $=id=>document.getElementById(id);
const audio=soundscape();
const prefix='vacantFloor.v1.';
function load(key){
  try{return JSON.parse(localStorage.getItem(prefix+key));}catch{return null;}
}
function store(key,value){
  try{localStorage.setItem(prefix+key,JSON.stringify(value));return true;}catch{return false;}
}
let save=load('run');
if(!Hall.valid(save))save=null;
const options={volume:.65,brightness:1,sensitivity:1,steady:false,lite:false};
const prefs=load('settings');
for(const k of ['volume','brightness','sensitivity'])if(Number.isFinite(prefs?.[k]))
  options[k]=Math.min(k==='volume'?1:2,Math.max(k==='volume'?0:.4,prefs[k]));
options.steady=prefs?.steady===true;
options.lite=prefs?.lite===true;
let mode='menu',world,run,p,focusTarget,clock=0,noticeUntil=0,step=0;
let keys=new Set(),stick={x:0,y:0},look=null,drag=null,stickId=null;
let mouseLocked=false;
const touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<900;
if(touch)document.body.classList.add('touch');
function volume(){
  audio.volume(options.volume);
  $('waves').setAttribute('d',options.volume?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6m-6 0 6-6');
  $('mute').setAttribute('aria-pressed',String(!options.volume));
}
volume();
let previousVolume=options.volume||.65;
function toggleMute(){
  if(options.volume)previousVolume=options.volume;
  options.volume=options.volume?0:previousVolume;
  volume();store('settings',options);
  if(mode==='play')notice(options.volume?'声音已恢复':'已静音',1.4);
}
function resetInput(){
  keys.clear();drag=look=stickId=null;stick={x:0,y:0};
  $('pad').firstChild.style.transform='';
}
let recovering=false,retryTimer,nextCheck=0,emptyFrames=0;
function createWorld(canvas){
  const scene=makeWorld(canvas,$('atlas'),options.lite);
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    if(canvas===$('view'))recoverView();
  });
  // Three.js reinstates its state first. Validate a real frame before unpausing.
  canvas.addEventListener('webglcontextrestored',()=>{
    if(canvas===$('view')&&recovering)restoreView(false);
  });
  return scene;
}
function recoverView(){
  if(recovering)return;
  recovering=true;
  resetInput();audio.silence(true);
  options.lite=true;store('settings',options);
  $('recovery').hidden=false;$('retryView').hidden=true;
  $('recovery').querySelector('p').textContent='游戏和声音已暂停，正在切换到低负载模式。';
  // Some drivers never send a restored event. Replace the damaged canvas
  // without resetting the floor, camera, chase or collected memories.
  retryTimer=setTimeout(()=>restoreView(true),1800);
}
function restoreView(replace){
  if(!recovering)return;
  try{
    if(replace){
      const old=$('view'),canvas=old.cloneNode(false);
      canvas.onpointerdown=old.onpointerdown;
      const next=createWorld(canvas);
      old.replaceWith(canvas);
      const previous=world;world=next;
      previous.dispose();
    }
    if(run&&p){
      world.change(run.route[run.level]||'');
      world.draw(p,clock,options);
      if(world.blank())throw new Error('No frame after WebGL recovery');
    }
    clearTimeout(retryTimer);
    recovering=false;emptyFrames=0;nextCheck=clock+1;
    $('recovery').hidden=true;audio.silence(false);
    if(mode==='play'){
      if(document.hidden||(!touch&&!document.pointerLockElement))pause();
      else notice('画面已恢复，已切换到低负载模式。',3);
    }
  }catch(error){
    console.warn('WebGL recovery:',error);
    if(!replace)return;
    $('recovery').querySelector('p').textContent='暂时无法恢复三维画面，当前位置已保留。';
    $('retryView').hidden=false;
    if(document.pointerLockElement)document.exitPointerLock();
  }
}
$('retryView').onclick=()=>restoreView(true);
function drawView(){
  if(recovering)return;
  try{
    world.draw(p,clock,options);
    if(clock>=nextCheck&&!document.hidden){
      emptyFrames=world.blank()?emptyFrames+1:0;
      nextCheck=clock+(emptyFrames ? .06 : 1.5);
      if(emptyFrames>=2)recoverView();
    }
  }catch(error){
    console.warn('WebGL draw:',error);
    recoverView();
  }
}
function setMode(m){
  mode=m;resetInput();
  $('home').hidden=m!=='menu'&&!(m==='dialog'&&!run);
  $('hud').hidden=m!=='play';
  $('overlay').hidden=m!=='dialog';
  $('fade').hidden=m!=='fade';
  if(m!=='play'){
    mouseLocked=false;
    if(document.pointerLockElement)document.exitPointerLock();
    audio.tension(0);
  }
}
function lock(){
  if(!touch&&$('view').requestPointerLock&&!document.pointerLockElement){
    try{$('view').requestPointerLock()?.catch(()=>{});}catch{}
  }
}
function play(){
  audio.start();setMode('play');lock();
}
let closeDialog;
function panel(tag,title,copy,buttons,back){
  setMode('dialog');closeDialog=back;
  const el=$('panel');el.replaceChildren();
  function add(name,text){
    const item=document.createElement(name);item.textContent=text;el.append(item);return item;
  }
  add('small',tag);add('h2',title);if(copy)add('p',copy);
  for(const [label,action] of buttons){
    add('button',label).onclick=()=>{audio.play('click');action();};
  }
  el.scrollTop=0;
}
function select(button){
  for(const b of document.querySelectorAll('nav button'))b.classList.toggle('active',b===button);
}
function menu(){
  run=null;setMode('menu');
  $('resume').hidden=!save;
  $('start').textContent=save?'重新开始':'开始游戏';
  select(save?$('resume'):$('start'));
}
function settings(back){
  panel('OPTIONS','设置','',[['返回',back]],back);
  for(const [key,name,min,max] of [['volume','音量',0,1],['brightness','亮度',.6,1.8],['sensitivity','视角灵敏度',.4,2],['steady','关闭灯光闪烁与步伐晃动'],['lite','低负载模式（关闭实时倒影）']]){
    const l=document.createElement('label'),i=document.createElement('input');
    l.textContent=name;
    if(max){
      i.type='range';i.min=min;i.max=max;i.step=.05;i.value=options[key];
    }else{i.type='checkbox';i.checked=options[key];}
    i.oninput=()=>{
      options[key]=max?+i.value:i.checked;volume();store('settings',options);
      if(p&&run)drawView();
    };
    l.append(i);$('panel').querySelector('button').before(l);
  }
}
const rules='先记住七楼原本的模样。每次穿过楼梯间，走廊都会重现。\n\n没有异常，走到尽头下楼。\n发现异常，回到出发的门。\n判断错会退回一层。门牌总是七楼，以左上角的楼层为准。';
const controls=touch?'左侧摇杆移动，拖动右侧转头。靠近物品或门，按「互动」。':'WASD 移动，鼠标或方向键转头，Q 回头。\nShift 快走，F 手电，E 互动，M 静音，Esc 暂停。\n若鼠标未锁定，可按住拖动视角。';
const intro='一九九八年，七号楼拆除了。\n二十年后，我拿着母亲留下的钥匙，回到了这条走廊。';
function guide(back){
  panel('FIELD NOTES','游戏说明',rules+'\n\n'+controls+'\n\n调查公告栏、红伞和值班电话，找回三段记忆。若有人跟来，用手电照住她。\n\n含突然音效、灯光闪烁和追逐。可在设置中关闭闪烁。',[['返回',back]],back);
}
function pause(){
  panel('PAUSED','暂停', '实际楼层  '+(7-run.level)+' F     ·     误判 '+run.errors+' 次\n'+Hall.evidence.map((e,i)=>(run.found.includes(i)?'◆ ':'◇ ')+e.name).join('   '),
    [['继续游戏',play],['游戏说明',()=>guide(pause)],['设置',()=>settings(pause)],['返回标题',menu]],play);
}
function persist(){
  save=JSON.parse(JSON.stringify(run));
  return store('run',save);
}
function notice(text,duration=4){
  $('toast').textContent=text;noticeUntil=clock+duration;
}
function statusBar(){
  $('floor').textContent=(7-run.level)+'F';
  $('items').textContent='记忆  '+run.found.length+' / 3';
}
function enter(){
  const kind=run.route[run.level];
  world.change(kind);
  p={x:0,z:-2.05,pitch:-.055,yaw:0,bob:0,torch:true,gx:0,gz:-19.74,danger:0,moving:false,knock:false,ring:false};
  statusBar();
  focusTarget=null;$('prompt').textContent='';
  $('tips').textContent=run.level===0?'WASD 移动　 鼠标转向　 E 互动　 F 手电　 Esc 暂停':run.level===5?'找到 703 与 704 之间的值班电话':'无异常就下楼　·　有异常就原路返回';
  notice(run.level===0?'记住这条走廊。第一次，走到尽头下楼。':run.level===5?'去接 703 与 704 之间的电话。':'',5);
  if(kind==='visitor'){audio.play('phone');p.nextRing=clock+4;}
  if(!persist())notice('浏览器无法保存进度，本局仍可继续。');
  drawView();
}
function begin(previous){
  audio.start();
  if(!$('atlas').naturalWidth){
    panel('LOAD ERROR','材质加载失败','请重新打开完整的 index.html。',[['返回',menu]],menu);return;
  }
  try{
    world??=createWorld($('view'));
    run=previous?JSON.parse(JSON.stringify(save)):Hall.start();
    enter();play();
  }catch(error){
    console.error(error);run=null;
    panel('WEBGL','无法启动三维场景','请在支持 WebGL 的浏览器中开启硬件加速。',[['返回',menu]],menu);
  }
}
$('resume').onclick=()=>begin(true);
$('start').onclick=()=>panel('槐荫里   /   二〇一八年六月廿一日','七号楼',intro+'\n\n'+rules+'\n\n'+controls+(save?'\n\n进入将覆盖上次进度。':''),
  [['进入走廊',()=>begin(false)],['返回',menu]],menu);
$('help').onclick=()=>guide(menu);
$('config').onclick=()=>settings(menu);
$('pause').onclick=pause;
$('mute').onclick=()=>{toggleMute();if(options.volume)audio.start();};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{$('full').hidden=true;}};
if(!document.fullscreenEnabled)$('full').hidden=true;
for(const b of document.querySelectorAll('nav button')){
  b.onpointerenter=b.onfocus=()=>{select(b);audio.play('click');};
  b.addEventListener('click',()=>{audio.start();audio.play('click');});
}
function ending(){
  const n=+(run.found.length===3),[label,text]=Hall.endings[n];
  save=null;store('run',null);
  panel('结局 0'+(n+1)+' / 02',label,text+'\n\n记忆 '+run.found.length+' / 3　　误判 '+run.errors+' 次'+(n?'':'\n下次，试着找齐母亲留下的三段记忆。'),
    [['返回标题',menu],['再走一次',()=>begin(false)]],menu);
}
function pass(back,caught=false){
  const result=Hall.exit(run,back,caught);
  // Keep pointer lock during the stairwell blackout.
  mode='fade';resetInput();$('hud').hidden=true;$('fade').hidden=false;
  audio.tension(0);
  const ok=result==='down'||result==='ending';
  audio.play(ok?'door':'wrong');
  $('fade').textContent=result==='ending'?'一 楼':ok?'下到 '+(7-run.level)+' 楼\n'+Hall.lines[run.level]:
    (caught?'她抓住了你。':result)+'\n回到 '+(7-run.level)+' 楼';
  setTimeout(()=>{
    if(result==='ending'){ending();return;}
    enter();setMode('play');
    if(document.hidden)pause();
  },ok?2100:2500);
}
function inspect(){
  if(mode!=='play')return;
  const target=focusTarget;
  if(target===null){notice('走近门或物品，面向它再互动。',2);return;}
  if(typeof target==='string'){
    if(run.level===5&&!p.moving){notice('门锁住了。去接走廊深处的值班电话。');return;}
    pass(target==='back');return;
  }
  const e=Hall.evidence[target];
  if(run.level===5&&target===2&&!p.moving){
    const flee=()=>{
      // Step away from the receiver so backing up won't wedge the player against the chair.
      p.moving=true;p.x=p.yaw=p.pitch=0;p.torch=true;
      p.gz=p.z-3.4;p.grace=clock+1.35;focusTarget=null;
      audio.play('appear');play();
      $('tips').textContent='按住 S 后退　·　到门边按 E 逃离';
      notice(touch?'手电照住她！拉住摇杆后退，到门边按互动。':'照住她！按住 S 后退，到门边按 E。',4);
    };
    panel('02 F  /  来电','「小满。」','「妈来接你了。把灯关了，让妈看看你。」\n\n那个声音同时从听筒和楼梯间里传来。\n身后的门锁，咔哒一声弹开了。\n\n用手电照住她，边照边后退。退到出发的门就能逃走。', [['放下听筒',flee]],flee);
    return;
  }
  if(!run.found.includes(target)){run.found.push(target);persist();statusBar();}
  audio.play('read');
  panel('记忆 0'+(target+1)+'  /  '+e.label,e.name,e.text,[['放回原处',play]],play);
}
function light(){p.torch=!p.torch;audio.play('torch');}
function turn(dx,dy){
  if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
  p.yaw-=dx*.0023*options.sensitivity;p.pitch=Math.max(-1.38,Math.min(1.38,p.pitch-dy*.0023*options.sensitivity));
}
document.addEventListener('keydown',e=>{
  if(recovering)return;
  const k=e.code;
  if(mode==='menu'&&['ArrowUp','ArrowDown','Enter'].includes(k)){
    if(k==='Enter'&&document.activeElement.tagName==='BUTTON')return;
    e.preventDefault();
    const bs=[...document.querySelectorAll('nav button:not([hidden])')];
    const i=bs.findIndex(b=>b.classList.contains('active'));
    if(k==='Enter')bs[i].click();else bs[(i+bs.length+(k==='ArrowDown'?1:-1))%bs.length].focus();
    return;
  }
  if(mode==='dialog'){
    if(!e.repeat&&k==='Escape')closeDialog();
    if(!e.repeat&&(k==='Enter'||k==='KeyE')&&!['BUTTON','INPUT'].includes(document.activeElement.tagName)){
      e.preventDefault();$('panel').querySelector('button').click();
    }
    return;
  }
  if(mode!=='play')return;
  if(k.startsWith('Arrow'))e.preventDefault();
  keys.add(k);if(e.repeat)return;
  if(k==='Escape'||k==='KeyP')pause();
  if(k==='KeyQ')p.yaw+=Math.PI;
  if(k==='KeyE')inspect();
  if(k==='KeyF')light();
  if(k==='KeyM')toggleMute();
});
document.addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('pointerlockchange',()=>{
  // The previous dialog's unlock can arrive after a quick keyboard resume.
  const lost=mouseLocked&&!document.pointerLockElement;
  mouseLocked=document.pointerLockElement===$('view');
  if(mouseLocked&&mode!=='play'&&mode!=='fade'){
    mouseLocked=false;document.exitPointerLock();
  }else if(lost&&mode==='play'&&!touch&&!recovering)pause();
});
window.addEventListener('blur',()=>{resetInput();if(mode==='play')pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pause();});
$('view').onpointerdown=e=>{
  if(mode!=='play')return;
  if(!touch)lock();
  if(e.pointerType==='touch')look=e.pointerId;else drag=e.pointerId;
  $('view').setPointerCapture(e.pointerId);
  lastX=e.clientX;lastY=e.clientY;
};
let lastX,lastY;
document.addEventListener('pointermove',e=>{
  if(mode!=='play'||recovering)return;
  if(e.pointerId===stickId){
    const box=$('pad').getBoundingClientRect();
    const x=e.clientX-box.x-box.width/2,y=e.clientY-box.y-box.height/2;
    const len=Math.max(36,Math.hypot(x,y));
    stick={x:x/len,y:y/len};
    $('pad').firstChild.style.transform='translate('+stick.x*32+'px,'+stick.y*32+'px)';
  }else if(e.pointerId===look||(!document.pointerLockElement&&drag===e.pointerId)){
    const s=touch?2.6:1;
    turn((e.clientX-lastX)*s,(e.clientY-lastY)*s);
    lastX=e.clientX;lastY=e.clientY;
  }
});
document.addEventListener('mousemove',e=>{if(!recovering&&mode==='play'&&document.pointerLockElement)turn(e.movementX,e.movementY);});
$('pad').onpointerdown=e=>{stickId=e.pointerId;$('pad').setPointerCapture(stickId);};
for(const event of ['pointerup','pointercancel'])document.addEventListener(event,e=>{
  if(e.pointerId===stickId){stickId=null;stick={x:0,y:0};$('pad').firstChild.style.transform='';}
  if(e.pointerId===look)look=null;
  if(e.pointerId===drag)drag=null;
});
$('torch').onclick=light;$('use').onclick=inspect;
function aim(x,y,z){
  const dx=x-p.x,dy=y-1.56,dz=z-p.z;
  return (-(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))*Math.cos(p.pitch)+dy*Math.sin(p.pitch))/Math.hypot(dx,dy,dz);
}
function target(){
  let best=.43;focusTarget=null;
  if(p.z<-18.85&&aim(0,1.44,-21)>.39)focusTarget='down';
  if(p.z>-2.15&&(p.moving||aim(0,1.44,0)>.39))focusTarget='back';
  for(const [i,e] of Hall.evidence.entries()){
    const score=aim(e.x,e.y,e.z);
    if(score>best&&Math.hypot(e.x-p.x,e.z-p.z)<2.05){focusTarget=i;best=score;}
  }
  const f=focusTarget;
  let label=f==='back'?'原路返回 · 有异常':f==='down'?'下楼 · 无异常':f!==null?'调查'+Hall.evidence[f].name:'';
  if(run.level===5){
    if(p.moving&&typeof f==='number'){focusTarget=null;label='';}
    if(typeof f==='string')label=!p.moving?'门已上锁':f==='back'?'逃离七号楼':'下楼 · 无异常';
    if(f===2&&!p.moving)label='接听电话';
  }
  $('prompt').textContent=label?(touch?'互动　':'[ E ]　')+label:'';
}
function update(dt){
  clock+=dt;
  const key=k=>+keys.has(k);
  turn((key('ArrowRight')-key('ArrowLeft'))*dt*780,(key('ArrowDown')-key('ArrowUp'))*dt*570);
  const x=key('KeyD')-key('KeyA')+stick.x,z=key('KeyS')-key('KeyW')+stick.y;
  const speed=(keys.has('ShiftLeft')||keys.has('ShiftRight')||touch?3.24:2.12)*dt/Math.max(1,Math.hypot(x,z));
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),kind=run.route[run.level];
  const next=Hall.move(p.x,p.z,(x*c+z*s)*speed,(z*c-x*s)*speed,kind);
  const travel=Math.hypot(next.x-p.x,next.z-p.z);Object.assign(p,next);
  const prev=step;step+=travel;
  if(Math.floor(step/.96)!==Math.floor(prev/.96))audio.play('step');
  p.bob=options.steady?0:p.bob*.74+(travel ? .006*Math.sin(step*6.54) : 0);
  if(clock>noticeUntil)$('toast').textContent='';
  if(p.z<-4.1&&!p.knock){
    p.knock=true;audio.play('knock');
    if(!run.level)notice('转向左墙的公告栏，靠近调查。',3);
  }
  if(p.z<-12&&!p.ring&&kind!=='visitor'){p.ring=true;audio.play('phone');}
  if(kind==='visitor'){
    if(!p.moving&&clock>=p.nextRing){audio.play('phone');p.nextRing=clock+4;}
    if(p.moving){
      const dist=Math.hypot(p.gx-p.x,p.gz-p.z);
      const lit=p.torch&&aim(p.gx,1.4,p.gz)>.925;
      const factor=Hall.chase(dist,lit,clock<p.grace?0:dt)/Math.max(.001,dist);
      p.gz=p.z+(p.gz-p.z)*factor;p.gx=p.x+(p.gx-p.x)*factor;
      p.danger=Math.max(0,1-dist/14);audio.tension(.33+p.danger);
      if(p.z>-3.5&&p.z<=-2.15)notice('继续后退，快到门了！',.6);
      if(dist<.86){pass(true,true);return;}
    }
  }
  target();drawView();
}
let last=performance.now();
function frame(t){
  requestAnimationFrame(frame);
  if(t-last<(options.lite?32:16))return;
  const dt=Math.min(.075,(t-last)/1000);last=t;
  if(!recovering&&mode==='play')update(dt);
}
menu();requestAnimationFrame(frame);
