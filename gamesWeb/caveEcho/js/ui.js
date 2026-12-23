'use strict';
const $=id=>document.getElementById(id);
const underwater=document.body.classList.contains('water');
const prefix=window!==parent&&window.name.startsWith('field-egg-')?'caveEcho.lake.1.':'caveEcho.2.';
function read(k,fallback=null){
  try{return JSON.parse(localStorage.getItem(prefix+k))??fallback}catch{return fallback}
}
function save(k,val){
  try{localStorage.setItem(prefix+k,JSON.stringify(val))}catch{toast('浏览器未允许本地存档')}
}
let ctx,gain,filter,seaNoise,muted=read('mute',false);
function audioOn(){
  if(muted||!window.AudioContext)return;
  if(ctx){ctx.resume();return}
  ctx=new AudioContext();
  gain=ctx.createGain();gain.gain.value=.24;gain.connect(ctx.destination);
  const buf=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),arr=buf.getChannelData(0);
  for(let i=0;i<arr.length;i++)arr[i]=Math.random()-.5;
  seaNoise=buf;
  const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;
  filter=ctx.createBiquadFilter();filter.frequency.value=underwater?260:600;
  src.connect(filter).connect(gain);src.start();
  const swell=ctx.createOscillator(),amp=ctx.createGain();
  swell.frequency.value=underwater?.23:.075;amp.gain.value=underwater?175:320;
  swell.connect(amp).connect(filter.frequency);swell.start();
}
function tone(hz=690,span=.14,volume=.23,end=hz*.75){
  if(!ctx||muted)return;
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
  o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(end,t+span);
  g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(volume,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+span);
  o.connect(g).connect(gain);o.start();o.stop(t+span);
}
// Two filtered noise envelopes model exhaled bubbles and regulator hiss.
function regulator(period){
  if(!ctx||muted)return;
  function pulse(offset,length,freq,end,amount){
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),a=ctx.createGain();
    s.buffer=seaNoise;f.type='bandpass';f.Q.value=1.14;
    const now=ctx.currentTime+offset;
    f.frequency.setValueAtTime(freq,now);f.frequency.exponentialRampToValueAtTime(end,now+length);
    a.gain.setValueAtTime(.0001,now);a.gain.linearRampToValueAtTime(amount,now+length*.18);
    a.gain.exponentialRampToValueAtTime(.001,now+length);
    s.connect(f).connect(a).connect(gain);s.start(now);s.stop(now+length);
  }
  pulse(0,period*.42,460,135,.66);
  pulse(period*.53,period*.43,1250,610,.25);
}
const keys=new Set(),held=(...a)=>a.some(k=>keys.has(k));
let home=true,backAction,toastTimer;
const blocked=()=>!$('modal').hidden;
function toast(msg){
  $('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').hidden=true,2400);
}
function closePanel(){
  $('modal').hidden=true;keys.clear();backAction=null;
  for(const el of document.querySelectorAll('header,main,footer,#hud'))el.inert=false;
}
function panel(eyebrow,title,content,actions,back=closePanel){
  if(document.pointerLockElement)document.exitPointerLock();
  keys.clear();$('toast').hidden=true;
  $('eyebrow').textContent=eyebrow;$('dialogTitle').textContent=title;
  document.querySelector('article').innerHTML=content;
  $('actions').replaceChildren();
  for(const [i,[text,fn,style]] of actions.entries()){
    const b=document.createElement('button');b.innerHTML=text;b.className=style??(i?'':'primary');
    b.onclick=()=>{tone();closePanel();fn?.();if(!home&&!blocked())resumeMouse()};$('actions').append(b);
  }
  for(const el of document.querySelectorAll('header,main,footer,#hud'))el.inert=true;
  $('modal').hidden=false;
  document.querySelector('section').scrollTop=0;
  backAction=back;
  $('actions').firstChild.focus({preventScroll:true});
}
function screen(isHome){
  closePanel();home=isHome;if(!home)resumeMouse();document.body.classList.toggle('home',home);
  $('resume').hidden=!resumable(read('save'));$('toast').hidden=true;$('pin').textContent='';
  document.activeElement?.blur();
}
function stat(label,value,suffix='%',color='var(--gold)'){
  return '<label>'+label+'<b>'+Math.round(value)+suffix+'</b></label><i style="--amount:'+clamp(value,0,100)+'%;--col:'+(value<22?'#ff6e4f':color)+'"></i>';
}
function pin(x,y,txt){
  $('pin').style.left=clamp(x,55,innerWidth-55)+'px';
  $('pin').style.top=clamp(y,115,innerHeight-150)+'px';
  $('pin').textContent=txt;
}
function controls(list){
  $('touch').innerHTML='<div></div><div></div>';
  for(const [i,[txt,key]] of list.entries()){
    const b=document.createElement('button');b.textContent=txt;
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(key);action(key)};
    b.onlostpointercapture=()=>keys.delete(key);
    $('touch').children[i<6?0:1].append(b);
  }
}
$('sound').classList.toggle('off',muted);
$('sound').onclick=()=>{
  muted=!muted;save('mute',muted);$('sound').classList.toggle('off',muted);
  if(!muted)audioOn();
  if(ctx)gain.gain.value=muted?0:.24;
  toast(muted?'已静音':'环境音已开启');tone();
};
$('screen').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('此浏览器不支持全屏')}
};
$('pause').onclick=()=>pause();
$('book').onclick=()=>journal();
document.addEventListener('pointerdown',audioOn,{passive:true});
addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!e.repeat){if(blocked())backAction?.();else if(!home)pause()}
    return;
  }
  if(blocked()||home)return;
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
  keys.add(e.code);
  if(!e.repeat){if(e.code==='KeyM')journal();else action(e.code)}
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();if(!home&&!blocked())pause()});
// Mouse look is immediate even without a granted pointer lock (local files,
// embedded mode, or a recently escaped lock). Touch keeps its own gesture.
const joined=window!==parent&&window.name.startsWith('field-');
const lakeJump=joined&&window.name.startsWith('field-egg-');
const pickMode=()=>parent.postMessage({field:'choose'},'*');
function returnToLake(){parent.postMessage({field:'lake'},'*')}
if(joined){
  const button=document.createElement('button');
  button.id='selection';button.title='返回游戏选择';
  button.style.cssText='padding:7px 12px;font-size:12px;width:auto;border-radius:20px';
  button.textContent='‹ 选篇';
  button.onclick=pickMode;document.querySelector('nav').prepend(button);
  const css=document.createElement('style');
  css.textContent='body:not(.home) #selection{display:none}@media(max-width:500px){.home #brand small{display:none}.home #brand{letter-spacing:1px}}';
  document.head.append(css);
}
const viewCanvas=$('view');
let drag=null,unlocked=false,lastMouse=null,requesting=false;
const allowLook=()=>!home&&!blocked()&&!(typeof panoramic!=='undefined'&&panoramic);
function grabMouse(){
  if(!allowLook()||unlocked||requesting||document.pointerLockElement||!matchMedia('(min-width:741px) and (pointer:fine)').matches)return;
  if(!navigator.userActivation?.isActive||!viewCanvas.requestPointerLock)return;
  try{
    requesting=true;
    const promise=viewCanvas.requestPointerLock();
    if(promise)promise.catch(()=>{requesting=false});
  }catch{requesting=false}
}
function lockView(){
  if(document.pointerLockElement||!unlocked){
    unlocked=true;if(document.pointerLockElement)document.exitPointerLock();
    toast('指针已释放 · 单击画面恢复环视');
  }else{unlocked=false;grabMouse()}
}
document.addEventListener('pointerlockerror',()=>{requesting=false});
document.addEventListener('pointerlockchange',()=>{
  requesting=false;lastMouse=null;
  if(document.pointerLockElement){
    if(!allowLook())document.exitPointerLock();
  }else if(allowLook()&&!unlocked){
    unlocked=true;keys.clear();toast('单击画面恢复环视 · Esc 暂停');
  }
});
document.addEventListener('mousemove',e=>{
  if(document.pointerLockElement===viewCanvas&&allowLook())look(e.movementX,e.movementY);
});
viewCanvas.onpointerdown=e=>{
  if(home||blocked())return;
  if(e.pointerType==='mouse'&&allowLook()){unlocked=false;grabMouse();return}
  drag=e;viewCanvas.setPointerCapture(e.pointerId);
};
viewCanvas.onlostpointercapture=()=>drag=null;
viewCanvas.onpointerleave=()=>lastMouse=null;
viewCanvas.onpointermove=e=>{
  if(document.pointerLockElement||home||blocked())return;
  if(e.pointerType==='mouse'&&allowLook()){
    if(!unlocked&&lastMouse)look(e.clientX-lastMouse.clientX,e.clientY-lastMouse.clientY);
    lastMouse=e;
  }else if(drag&&drag.pointerId===e.pointerId){
    look(e.clientX-drag.clientX,e.clientY-drag.clientY);drag=e;
  }
};
function resumeMouse(){lastMouse=null;unlocked=false;queueMicrotask(grabMouse)}
function run(){
  let then=performance.now(),t=0;
  function draw(now){
    if(!blocked())paceRenderer(now-then);
    let dt=clamp((now-then)/1000,0,.08);then=now;
    if(!blocked()){t+=dt;frame(t,dt);renderer.render(scene,camera);if(!home)kitView.render(t,dt,g,raised)}
    requestAnimationFrame(draw);
  }
  draw(then);
}

