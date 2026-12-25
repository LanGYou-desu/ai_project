'use strict';
const by=id=>document.getElementById(id),keyName='ringfallPatrol.v1',menu=by('menu'),hud=by('instruments'),controls=by('controls');
let view,f,screenMode='home',angle=0,last=0,clock=0,quality=true,guide=false,sound=true,storage=true;
let profile=Flight.fresh(),origin='home',swipe=null,stick=[0,0],padId=null;
const keys=new Set(),touches=new Map();
try{
 profile=Flight.restore(localStorage.getItem(keyName));
 quality=localStorage.getItem(keyName+'.quality')!=='low';
 sound=localStorage.getItem(keyName+'.sound')!=='off'
}catch{storage=false}
let selection=profile.stars.findIndex(v=>!v);if(selection===-1)selection=5;
function save(){
 try{
  localStorage.setItem(keyName,JSON.stringify(profile));
  localStorage.setItem(keyName+'.quality',quality?'high':'low');localStorage.setItem(keyName+'.sound',sound?'on':'off')
 }catch{storage=false}
}
// Layer filtered turbulent noise and turbine harmonics. Starts only inside a user gesture.
let audio,master,engine,wind;
function wake(){
 if(!sound||!window.AudioContext)return;
 if(audio){if(audio.state==='suspended')audio.resume().catch(()=>{});return}
 audio=new AudioContext();master=audio.createGain();master.gain.value=0;master.connect(audio.destination);
 engine=audio.createOscillator();engine.type='triangle';engine.frequency.value=57;engine.connect(master);engine.start();
 const noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),data=noise.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 const loop=audio.createBufferSource();loop.buffer=noise;loop.loop=true;
 wind=audio.createBiquadFilter();wind.frequency.value=550;
 loop.connect(wind);wind.connect(master);loop.start()
}
function music(){
 if(!audio)return;
 const on=sound&&screenMode==='flight'&&!document.hidden;
 master.gain.setTargetAtTime(on?.115:0,audio.currentTime,.09);
 if(on){
  engine.frequency.setTargetAtTime(29+f.v*.93,audio.currentTime,.085);
  wind.frequency.setTargetAtTime(270+f.v*12,audio.currentTime,.12)
 }
}
function beep(freq,span=.14){
 if(!sound||!audio)return;
 const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
 osc.frequency.value=freq;osc.frequency.exponentialRampToValueAtTime(freq*1.45,now+span);
 gain.gain.value=.064;gain.gain.exponentialRampToValueAtTime(.0001,now+span);
 osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(now+span)
}
const icons={
 help:'M9 9A3 3 0 1 1 13 12Q12 13 12 15M12 18V18.3M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12',
 sound:'M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16M19 5Q26 12 19 19',
 mute:'M3 9H7L12 5V19L7 15H3Z M16 10L21 15M16 15L21 10',
 lock:'M7 10V7A5 5 0 0 1 17 7V10M5 10H19V21H5ZM12 14V17',
 go:'M2 12H21L14 5M21 12L14 19',pause:'M8 5V19M16 5V19',
 guide:'M12 2L3 22L12 17L21 22Z',view:'M2 6H7L9 4H15L17 6H22V20H2ZM17 13A5 5 0 1 0 7 13A5 5 0 1 0 17 13',
 aim:'M1 10H6L9 13H15L18 10H23M12 7V9M12 16V18',
 close:'M5 5L19 19M19 5L5 19'
};
const icon=id=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[id]+'"/></svg>';
const brand='<div class="logo"><svg viewBox="0 0 54 48"><path d="M27 2L53 40L36 34L27 17L18 34L1 40Z"/><path fill="#ff7039" d="M27 24L33 37L27 46L21 37Z"/></svg><div>KESTREL<span>UNIT　07</span></div></div>';
const pad=n=>String(n).padStart(2,'0');
const button=(action,text,css='minor',label='')=>'<button class="'+css+'" data-action="'+action+'" '+(label?'title="'+label+'" aria-label="'+label+'"':'')+'>'+text+'</button>';
const tool=(act,label,id=act)=>button(act,icon(id),'tool',label);
const launch=(act,text)=>button(act,text+icon('go'),'launch');
function release(){
 keys.clear();touches.clear();padId=null;stick=[0,0];swipe=null;
 if(by('knob'))by('knob').style.transform='';controls.querySelectorAll('.active').forEach(o=>o.classList.remove('active'))
}
function setMode(m){
 screenMode=m;document.body.dataset.mode=m;by('overlay').className='';
 menu.innerHTML='';controls.innerHTML='';hud.innerHTML='';release();music()
}
function home(){
 setMode('home');angle=0;f=Flight.create(selection);
 const m=Flight.missions[selection];
 const tabs=Flight.missions.map((item,i)=>{
  const locked=i&&!profile.stars[i-1];
  return '<button data-action="pick '+i+'" class="segment '+(i===selection?'active':'')+'" aria-label="'+item.title+'" title="'+item.title+'" '+(locked?'disabled':'')+'>'+pad(i+1)+(locked?icon('lock'):'<small>'+'★'.repeat(profile.stars[i])+'</small>')+'</button>'
 }).join('');
 menu.innerHTML='<header>'+brand+'<div class="row">'+tool('inspect','检视飞行器','view')+tool('audio',sound?'关闭音效':'开启音效',sound?'sound':'mute')+tool('help','飞行指南与设置')+'</div></header>'+
 '<div class="hero"><div class="over">RINGFALL PATROL</div><h1>环影低飞<i></i><i></i><i></i></h1>'+
 '<h3><strong>'+pad(selection+1)+' /</strong>'+m.title+'</h3><p>'+m.brief+'</p>'+
 '<div class="row">'+launch('start',profile.stars[selection]?'再次起飞':'开始飞行')+(profile.stars[selection]?button('record','记录'):'')+'</div></div>'+
 '<footer><div><small>选择航段　/　FLIGHT LOG</small><div class="route">'+tabs+'</div></div>'+
 '<div class="caption"><b>R–07　/　KESTREL</b>'+(!storage?'浏览器存储不可用':profile.stars[selection]?'当前最佳　'+profile.best[selection]+' 分':'双发低空侦察机　 ·　待命')+'</div></footer>'
}
function page(mode,sub,title,copy,buttons){
 setMode(mode);
 menu.innerHTML='<div class="shroud"><article class="card"><div class="label">'+sub+'</div><h2>'+title+'</h2>'+copy+'<div class="buttons">'+buttons+'</div></article></div>'
}
const line=(a,b)=>'<div class="line"><span>'+a+'</span><strong>'+b+'</strong></div>';
function help(){
 page('help','PILOT MANUAL　/　07','飞行指南',
 '<p>飞行器自动向前。黄色环是航标，蓝色环内有录音。对准蓝环后，在 108 米内持续按住扫描键至少 0.72 秒并穿环。每下载一段录音后松开扫描键，下次重新按住。避开红色电场。</p>'+
 line('横移 / 升降','A D / W S　或方向键')+line('加力 / 减速','Shift / 空格')+line('扫描 / 辅助领航','E / G')+line('暂停 / 继续','Esc')+
 '<p>触屏用摇杆和右侧按钮。辅助领航会修正方向，扫描仍需手动。过关可获一星，全航标且机身剩余至少 75% 获两星。再以手动飞行精准穿越至少六成航标，可获三星。</p>'+
 button('quality','切换画质　·　'+(quality?'精细':'流畅'),'option')+'<br>'+button('audio','引擎音效　·　'+(sound?'开启':'关闭'),'option')+
 '<div class="mono">'+(storage?'通关后自动保存进度与最高分':'浏览器存储不可用，本次进度仅在页面内保留')+'</div>',launch('back','返回'))
}
function play(){
 setMode('flight');
 const m=Flight.missions[f.id];
 hud.innerHTML='<div class="hudTop"><div><b>'+pad(f.id+1)+'　'+m.title+'</b><span class="tele" id="quota"></span></div><div class="row">'+tool('guide','辅助领航 G')+tool('pause','暂停 Esc')+'</div></div>'+
 '<div class="progress"><div class="mono" id="distance"></div><div class="track"><em id="bar"></em></div></div>'+
 '<div id="target"></div><div id="aim">'+icon('aim')+'</div><div id="report"></div><div id="guide"></div><div id="warning"></div>'+
 '<div class="hudBottom"><div class="meter"><div><b id="speed"></b><span> m/s</span><div class="tele">空速</div></div><div><b id="alt"></b><span> m</span><div class="tele">离地高度</div></div></div>'+
 '<div class="readouts"><span class="tele" id="damage"></span><div class="gauge"><em id="armor"></em></div><span class="tele">加力储能</span><div class="gauge"><em id="energy"></em></div></div></div>'+
 '<div class="hint"><span><kbd>WASD</kbd>移动</span><span><kbd>Shift</kbd>加力</span><span><kbd>空格</kbd>减速</span><span><kbd>E</kbd>扫描</span><span><kbd>G</kbd>领航</span></div>';
 controls.innerHTML='<div class="pad" id="pad"><i id="knob"></i></div><div class="actions"><button class="touch" data-hold="Space">减速</button><button class="touch" data-hold="ShiftLeft">加力</button><button class="touch" data-hold="KeyE">扫描</button></div>';
 last=performance.now();guideButton()
}
function guideButton(){
 const el=hud.querySelector('[data-action="guide"]');
 el.classList.toggle('active',guide);el.setAttribute('aria-pressed',String(guide))
}
function pause(){
 page('paused','FLIGHT HOLD　/　'+pad(f.id+1),'飞行暂停','<p>'+Flight.missions[f.id].brief+'</p>'+
 line('已通过航标',f.hits+' / '+f.gates.length)+line('当前分数',f.points)+button('help','飞行指南与设置','option'),
 launch('continue','继续飞行')+button('start','重飞')+button('home','返航'))
}
function result(){
 const won=f.phase==='won',m=Flight.missions[f.id];
 if(won){Flight.record(profile,f);save()}
 page('result',won?'MISSION COMPLETE':'SIGNAL LOST',won?'航段完成':f.message,
 '<div class="rank">'+'★'.repeat(Flight.medals(f))+'☆'.repeat(3-Flight.medals(f))+'</div><p>'+(won?m.report:'右上角箭头或 G 键开启辅助领航。靠近蓝环时按住扫描键，穿环后松开。')+'</p>'+
 line('航标 / 所需',f.hits+' / '+m.quota)+line('录音 / 所需',f.scans+' / '+m.scans)+line('精准穿越 · 最高连击',f.perfect+' · '+f.combo)+line('飞行用时',f.t.toFixed(1)+' 秒')+line(f.assisted?'得分 · 辅助':'得分 · 手动',Flight.score(f)),
 (won?(f.id===5?launch('choice','接通频道'):launch('next','下一航段'))+button('start','重飞'):launch('start','再次起飞'))+button('home','返航'))
}
const endings=[
 ['逆光返航','你把坐标发送给搜救队，调头朝着十二朵橙色降落伞飞去。第二天清晨，孩子们把一张手绘的星图交给了你。第十三颗星星旁边写着「等岑遥回家」。'],
 ['环影尽头','你将孩子们的坐标交给地勤，自己沿着心跳信号折返。在环影最深处，岑遥敲了敲驾驶舱的玻璃。你拆下副油箱，给她腾出了位置。返航时，十二道信号灯为你们照亮了跑道。']
];
function finish(id){
 profile.ending=id;save();
 page('epilogue','TRANSMISSION　/　0'+(id+1),endings[id][0],'<p>'+endings[id][1]+'</p>'+line('航段星级',profile.stars.reduce((a,b)=>a+b)+' / 18')+line('累计最佳分数',profile.best.reduce((a,b)=>a+b)),launch('home','返回基地')+button('choice','重选结局'))
}
function command(action){
 const [op,arg]=action.split(' ');
 if(op!=='audio')wake();
 switch(op){
  case 'pick':if(!+arg||profile.stars[arg-1]){selection=+arg;home()}break;
  case 'next':selection=Math.min(5,selection+1);
  case 'start':f=Flight.create(selection);guide=false;play();beep(383);break;
  case 'continue':play();break;
  case 'pause':pause();break;
  case 'home':home();break;
  case 'help':origin=screenMode;help();break;
  case 'quality':quality=!quality;view.setQuality(quality);save();help();break;
  case 'audio':sound=!sound;if(sound){wake();beep(430)}save();music();screenMode==='help'?help():home();break;
  case 'guide':guide=!guide;guideButton();break;
  case 'record':page('record','FLIGHT LOG　/　'+pad(selection+1),Flight.missions[selection].title,
   '<p>'+Flight.missions[selection].report+'</p>'+line('最佳分数',profile.best[selection])+(selection===5&&profile.ending!==-1?'<p>'+endings[profile.ending][1]+'</p>':''),
   (selection===5?launch('choice','接通频道'):'')+button('home','返回'));break;
  case 'choice':page('choice','FINAL SIGNAL','仅剩一次转向','<p>十二座救生舱散落在峡谷出口，岑遥被困在峡谷深处。搜救队愿意接手另一个方向。你选择亲自飞向哪里？</p>',launch('end 0','护送孩子')+button('end 1','折返找岑遥'));break;
  case 'end':finish(+arg);break;
  case 'back':if(origin==='paused')pause();else home();break;
  case 'inspect':setMode('inspect');menu.innerHTML='<header>'+brand+tool('home','返回','close')+'</header><div class="hint">左右拖动旋转视角　·　Esc 返回</div>';break
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(b&&!b.disabled)command(b.dataset.action)
});
addEventListener('keydown',e=>{
 if(!view||e.ctrlKey||e.metaKey||e.altKey)return;
 if(screenMode==='flight'&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
 if(e.repeat)return;
 if(e.code==='Escape'){
  command(screenMode==='flight'?'pause':screenMode==='paused'?'continue':screenMode==='help'?'back':'home');return
 }
 if(screenMode==='home'&&e.code==='Enter'&&e.target.tagName!=='BUTTON'){command('start');return}
 if(screenMode!=='flight')return;
 if(e.code==='KeyG')command('guide');
 keys.add(e.code)
});
addEventListener('keyup',e=>keys.delete(e.code));
function suspend(){release();if(screenMode==='flight')pause();music()}
addEventListener('blur',suspend);document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
function steer(e){
 const r=by('pad').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
 const n=Math.max(40,Math.hypot(x,y));stick=[x/n,-y/n];
 by('knob').style.transform='translate('+40*x/n+'px,'+40*y/n+'px)'
}
document.addEventListener('pointerdown',e=>{
 if(screenMode==='inspect'&&e.target===by('world')){swipe=e.clientX;return}
 if(screenMode!=='flight')return;
 const b=e.target.closest('[data-hold],#pad');if(!b)return;
 b.setPointerCapture(e.pointerId);
 if(b.id==='pad'){padId=e.pointerId;steer(e)}
 else{touches.set(e.pointerId,b.dataset.hold);b.classList.add('active')}
});
addEventListener('pointermove',e=>{
 if(padId===e.pointerId)steer(e);
 if(swipe!==null){angle+=(e.clientX-swipe)*.009;swipe=e.clientX}
});
function up(e){
 swipe=null;
 if(padId===e.pointerId){padId=null;stick=[0,0];by('knob').style.transform=''}
 if(touches.delete(e.pointerId))e.target.classList.remove('active')
}
addEventListener('pointerup',up);addEventListener('pointercancel',up);
function read(){
 const down=(...names)=>names.some(k=>keys.has(k)||[...touches.values()].includes(k));
 return {x:stick[0]||down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),
 y:stick[1]||down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),guide,
 boost:down('ShiftLeft','ShiftRight'),scan:down('KeyE'),brake:down('Space')}
}
function instruments(){
 const m=Flight.missions[f.id],g=f.gates[f.gate],clamp=Flight.clamp,ms=f.t;
 const show=(id,text)=>{const o=by(id);if(o.textContent!==text)o.textContent=text};
 const width=(id,n)=>by(id).style.width=n+'%';
 show('speed',Math.round(f.v));show('alt',Math.round(f.y-Flight.terrain(f.x,f.s,f.id)));
 width('bar',100*f.s/f.finish);width('energy',f.energy);width('armor',f.hull);
 show('damage','机身　'+f.hull+'%');
 show('quota','航标 '+f.hits+' / '+m.quota+(m.scans?'　录音 '+f.scans+' / '+m.scans:''));
 show('distance',(Math.min(f.s,f.finish)/1000).toFixed(2)+' / '+(f.finish/1000).toFixed(2)+' KM　·　'+f.points+' 分');
 show('report',f.timer>0?f.message:ms<3.4?'穿越航标　·　目标 '+m.quota+' 个':'');
 show('warning',f.cool>.63?'机身受损':f.y-Flight.terrain(f.x,f.s,f.id)<10?'高度过低':Math.abs(f.x-Flight.center(f.s,f.id))>82?'返回峡谷中央':'');
 show('guide',(guide?'辅助领航中　':'')+(f.latched?'请松开扫描键　':f.scan?'扫描开启　':'')+(Math.abs(f.fan)>3?'横风 '+(f.fan>0?'→':'←')+' '+Math.round(Math.abs(f.fan))+' m/s':''));
 by('overlay').classList.toggle('hit',f.cool>.83);
 const target=by('target');
 if(g){
  const v=view.project(g),d=Math.round(g.s-f.s),dx=g.x-f.x,dy=g.y-f.y;
  const arrow=(Math.abs(dx)>6?(dx>0?'→':'←'):'')+(Math.abs(dy)>6?(dy>0?'↑':'↓'):'');
  const label=g.blue?(f.latched?'松开再扫描':f.charge>=1?'已锁定':f.scan&&d<=108?'扫描 '+Math.floor(f.charge*100)+'%':(matchMedia('(pointer:coarse)').matches?'按住扫描':'按住 E 扫描')):'航标 '+pad(f.gate+1);
  show('target',arrow+' '+label+' · '+d+' m');
  target.classList.toggle('blue',g.blue);
  target.style.left=clamp(100*v.x,innerWidth<600?28:14,innerWidth<600?72:86)+'%';
  target.style.top=clamp(v.y*100-93*g.r/(g.s-f.s+14)-5,15,74)+'%';
  const aim=view.project({x:f.x,y:f.y,s:g.s});
  by('aim').style.top=clamp(aim.y*100,10,85)+'%';by('aim').style.left=clamp(aim.x*100,5,95)+'%';
  by('aim').style.color=Math.hypot(dx,dy)<g.r?'#77fff5':'#fff'
 }else{target.hidden=true;target.style.display='none';show('report','已抵达航段出口')}
}
function tick(now){
 const dt=Flight.clamp((now-last)*.001,0,.12);
 if(!document.hidden&&(screenMode==='flight'||now-last>41)){
  last=now;clock+=dt;
  if(screenMode==='flight'){
   const prev=f.gate,health=f.hull,scan=f.scans,input=read();
   const n=Math.max(1,Math.ceil(dt*90));
   for(let i=0;i<n;i++)Flight.step(f,input,dt/n);
   if(prev!==f.gate)beep(scan!==f.scans?1090:f.streak?632:136);
   if(f.hull<health)beep(72,.31);
   if(f.phase!=='flying')result();
   music()
  }
  const mode=screenMode==='help'?origin:screenMode;
  view.draw(f,mode,clock,angle);
  if(screenMode==='flight')instruments()
 }
 requestAnimationFrame(tick)
}
try{
 view=makeView(by('world'));view.setQuality(quality);home();view.draw(f,screenMode,0);by('boot').remove();requestAnimationFrame(tick)
}catch(err){
 by('boot').textContent='飞行系统无法启动。请使用开启硬件加速并支持 WebGL 的新版 Edge 或 Chrome。';console.error(err)
}
