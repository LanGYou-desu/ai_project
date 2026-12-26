'use strict';
const $=id=>document.getElementById(id);
const paths={
 keep:'<path fill="#f9be49" d="M3 4 16 1l13 3v13q-2 9-13 14Q5 26 3 17Z"/><path fill="#157468" d="M6 7 16 4l10 3v10q-2 7-10 11Q8 24 6 17Z"/><path fill="#fff6c7" d="M16 5 9 15h4l-6 7h18l-6-7h4Z"/><path stroke="#fff6c7" stroke-width="2" d="M16 21v4"/>',
 heart:'<path fill="#f34b47" stroke="#ffb484" stroke-width="1.5" d="M16 29C-12 12 9-5 16 8 23-5 44 12 16 29Z"/><path fill="none" stroke="#ffdfba" stroke-width="3" d="M6 13q0-5 5-5"/>',
 coin:'<circle fill="#ffb328" stroke="#ffe795" stroke-width="2" cx="16" cy="16" r="13"/><circle fill="#e58c0e" cx="16" cy="16" r="9"/><path fill="#ffea75" d="m16 8 6 8-6 8-6-8Z"/>',
 flag:'<path fill="#fc9241" d="M7 6q4-4 11-1t11 0v13q-6 3-11 0T7 19Z"/><path stroke="#ffebaf" stroke-width="3" d="M6 2v28"/><path fill="#ffeabd" d="m16 8 4 4-4 4-4-4Z"/>',
 map:'<path fill="#ffe6a4" d="m2 7 10-4 9 4 9-3v22l-9 3-10-4-9 4Z"/><path fill="#cc9549" d="m12 3 9 4v22l-10-4Z"/><path stroke="#9e532c" stroke-width="2" stroke-dasharray="3" d="M4 21q7-15 11-6t9-4" fill="none"/><path stroke="#db482c" stroke-width="3" d="m22 10 6 6m0-6-6 6"/>',
 pause:'<rect x="7" y="5" width="6" height="22" rx="2"/><rect x="19" y="5" width="6" height="22" rx="2"/>',
 play:'<path d="M7 4q0-2 2-1l19 12q2 1 0 2L9 29q-2 1-2-1Z"/>',
 book:'<path fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" d="M16 8Q10 4 3 6v20q7-2 13 2 6-4 13-2V6q-7-2-13 2v20"/>',
 fire:'<path fill="#ff772d" stroke="#ffc756" d="M10 30C1 26 1 17 6 12l2 5Q16 8 12 1q10 4 10 13l4-5c6 10 2 20-6 21Z"/><path fill="#ffea69" d="M16 30Q5 29 16 13q1 8 5 7 5 9-5 10"/><path fill="#fffed6" d="M14 30q-2-4 2-8l3 7Z"/>',
 ice:[0,60,120,180,240,300].map(n=>'<path transform="rotate('+n+' 16 16)" stroke="#c4faff" stroke-width="2.2" stroke-linecap="round" fill="none" d="M16 2v14m-4-11 4 4 4-4m-8 4 4 4 4-4"/>').join(''),
 t0:'<path fill="#d39555" d="M7 13h18v15H7Z"/><path fill="#42c29b" d="M1 14 16 1l15 13Z"/><path fill="#79482b" d="M10 15h12v6H10Z"/><path fill="#ffe1a2" d="M4 20h24v3H4Z"/>',
 t1:'<path fill="#cd4b2d" d="m4 30 1-13 16 2 5 11Z"/><path stroke="#8e9897" stroke-width="12" d="M9 20 24 8"/><path stroke="#ffa831" stroke-width="4" d="m16 5 11 13M7 13l9 11"/>',
 t2:'<path fill="#44c6ff" d="M16 1 26 16 16 31 6 16Z"/><path fill="#bcf7ff" d="M16 1v16H6Z"/><path fill="#4784e3" d="m16 31 10-15H16Z"/>',
 t3:'<circle fill="#7243b7" cx="16" cy="16" r="13"/><path fill="#f4ceff" d="M17 1 6 18h8l-3 13 15-19h-9l6-11Z"/>'
};
const icon=id=>'<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">'+paths[id]+'</svg>';
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon);
const field=$('field'),modal=$('modal'),build=$('build'),key='mossBastion.v1';
let save=Keep.load();
try{save=Keep.load(JSON.parse(localStorage.getItem(key)))}catch{}
let s,selected=-1,hover=-1,speed=1,aim=null,noticeTimer,ac,lastShot=0,dialogType='';
function persist(){try{localStorage.setItem(key,JSON.stringify(save))}catch{notice('浏览器未开放存储，进度仅保留到关闭页面。')}}
function notice(text,ms=2500){
 clearTimeout(noticeTimer);$('notice').hidden=!text;$('notice').textContent=text;
 if(ms)noticeTimer=setTimeout(()=>notice('',0),ms)
}
function beep(hz,d=.1,end=hz*.6){
 if(save.mute||!ac||ac.state!=='running')return;
 const g=ac.createGain(),o=ac.createOscillator(),t=ac.currentTime;
 o.type='triangle';o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(end,t+d);
 g.gain.value=.059;g.gain.exponentialRampToValueAtTime(.0001,t+d);
 o.connect(g);g.connect(ac.destination);o.start();o.stop(t+d)
}
function audioOn(){
 if(!window.AudioContext||save.mute)return;
 ac??=new AudioContext();if(ac.state==='suspended')ac.resume()
}
addEventListener('pointerdown',audioOn);
function setup(){
 try{return battlefield($('land'),field)}catch(err){
  modal.textContent='战场无法加载。请在浏览器中开启硬件加速，并使用支持 WebGL 的 Edge 或 Chrome 重新打开。';
  modal.showModal();throw err
 }
}
const view=setup();
function close(){dialogType='';modal.close()}
function clear(){
 selected=-1;build.hidden=true;
 if(aim){aim=null;notice('',0)}
 $('fire').classList.remove('armed');field.style.cursor=''
}
function begin(level,endless=false){
 close();clear();notice('',0);hover=-1;
 s=Keep.create(level,endless);save.level=level;persist();
 view.load(s);view.draw(0);
 $('chapter').textContent=Keep.chapters[s.season]+' · '+(endless?'∞':'0'+(level+1));
 $('stage').textContent=endless?'无尽守望':Keep.stages[level][0];
 statusBar()
}
function statusBar(){
 function set(el,value){if(el.textContent!==String(value))el.textContent=value}
 set($('hp'),s.lives+'/12');set($('gold'),s.gold);
 set($('waves'),s.wave+'/'+(s.endless?'∞':s.waves));
 const ready=s.phase==='ready',active=s.phase==='active';
 $('start').disabled=!ready;
 set($('action'),ready?'迎战第 '+(s.wave+1)+' 波':active?'守卫中 · '+(s.enemies.length+s.queue.length):'战斗结束');
 set($('lineup'),ready?'来袭 '+Keep.lineUp(s).length+' 只'+(Keep.lineUp(s).includes(5)?' · 王现身':''):active?'已击退 '+s.kills+' 只':'');
 for(const [i,id] of ['fire','ice'].entries()){
  const b=$(id);set(b.querySelector('span'),s.cool[i]?Math.ceil(s.cool[i])+'s':Keep.spells[i].name);
  b.disabled=!!s.cool[i]||(!active&&!ready);
  b.title=i?'冻结全场敌人':'选定区域，造成范围伤害'
 }
 for(const b of build.querySelectorAll('[data-price]'))b.disabled=s.gold<+b.dataset.price
}
const cross='<button class="close" data-act="close" aria-label="关闭">×</button>';
function place(){
 if(selected<0)return;
 const p=view.project(s.pads[selected],1),w=build.offsetWidth,h=build.offsetHeight;
 const clamp=(a,b)=>Math.max(6,Math.min(a,b-6));
 const side=innerWidth>720;
 build.style.left=clamp(side?(p.x>innerWidth*.5?p.x-w-66:p.x+66):p.x-w/2,innerWidth-w)+'px';
 build.style.top=clamp(side?p.y-h/2:p.y>innerHeight*.5?p.y-h-42:p.y+42,innerHeight-h)+'px'
}
function choose(i){
 clear();if(i<0)return;
 selected=i;const t=s.pads[i].tower;
 if(!t){
  build.innerHTML='<h3>建造防御塔'+cross+'</h3><div class="grid">'+Keep.towers.map((a,j)=>
   '<button data-act="'+j+'" data-price="'+a.price+'" title="'+a.note+'">'+icon('t'+j)+'<span>'+a.name+'<b>'+['单体速射','范围轰炸','群体减速','连锁闪电'][j]+'</b><small>'+icon('coin')+a.price+'</small></span></button>').join('')+'</div>'
 }else{
  const a=Keep.stats(t);
  build.innerHTML='<h3>'+icon('t'+t.type)+a.name+' · Lv.'+t.lv+cross+'</h3><p>伤害 '+a.damage+'　射程 '+a.range.toFixed(1)+'　间隔 '+a.delay.toFixed(2)+'s<br>'+a.note+'</p><div class="actions"><button data-act="aim">瞄准 · '+Keep.targets[t.priority]+'</button><button data-act="sell">拆除 +'+a.refund+'</button>'+
  (a.upgrade?'<button data-price="'+a.upgrade+'" data-act="up" class="gold">升级 −'+a.upgrade+'</button>':'')+'</div>'
 }
 build.hidden=false;place();statusBar()
}
build.onclick=e=>{
 const op=e.target.closest('button')?.dataset.act;
 if(!op)return;if(op==='close')return clear();
 if(Keep.tower(s,selected,/^\d$/.test(op)?+op:op)){
  beep(op==='sell'?240:630,.14,op==='sell'?100:960);
  if(op==='aim'||op==='up')choose(selected);else clear();
  statusBar()
 }
};
field.onpointermove=e=>{
 const {clientX:x,clientY:y}=e;
 if(aim){aim=view.ground(x,y);return}
 hover=view.pick(x,y);field.style.cursor=hover>=0?'pointer':''
};
field.onpointerleave=()=>{hover=-1};
field.onclick=e=>{
 if(modal.open)return;
 if(aim){
  const p=view.ground(e.clientX,e.clientY);
  if(Keep.cast(s,0,p.x,p.z)){clear();statusBar()}
  else notice('范围内没有敌人，重新选择落点')
 }else{
  const i=view.pick(e.clientX,e.clientY);choose(i===selected?-1:i)
 }
};
function spell(i){
 if(aim&&i===0)return clear();
 clear();
 if(s.phase!=='active')return notice((i?'冰封能冻结全场敌人':'陨火能灼烧指定区域')+'，开战后可用');
 if(s.cool[i])return;
 if(i===1){if(!Keep.cast(s,1))notice('等待敌人出现');statusBar();return}
 aim=s.enemies[0]||{x:0,z:0};$('fire').classList.add('armed');field.style.cursor='crosshair';notice('点击敌群投下陨火，再按一次取消',0)
}
$('fire').onclick=()=>spell(0);$('ice').onclick=()=>spell(1);
$('speed').onclick=()=>{speed=speed%3+1;$('speed').textContent=speed+'×'};
$('start').onclick=()=>{
 if(!Keep.wave(s))return;
 clear();notice('',0);beep(330,.25,110);statusBar()
};
function button(id,label,gold=false){
 return '<button data-act="'+id+'"'+(gold?' class="gold"':'')+'>'+label+'</button>'
}
function show(type,title,body,actions='',lock=false){
 clear();hover=-1;dialogType=type;
 modal.innerHTML=(lock?'':cross)+'<small>MOSS BASTION</small><h2>'+title+'</h2>'+body+(actions?'<div class="actions">'+actions+'</div>':'');
 if(!modal.open)modal.showModal();
 modal.scrollTop=0
}
function pause(){
 show('pause','战役暂停','<p class="muted">'+Keep.stages[s.level][2]+'</p>',
 button('restart','重新布防')+button('sound','音效 · '+(save.mute?'关':'开'))+button('map','战役地图')+button('close','继续战斗',true))
}
function guide(){
 const upcoming=s.phase==='ready'?Keep.lineUp(s):[...s.enemies.map(e=>e.type),...s.queue];
 const preview=Keep.foes.map(f=>[f.name,upcoming.filter(t=>t===f.id).length]).filter(a=>a[1]).map(a=>a.join(' × ')).join('　');
 const units=Keep.towers.map((t,i)=>'<div>'+icon('t'+i)+'<b>'+t.name+'</b>'+t.note+'</div>').join('');
 const foes=Keep.foes.map(f=>'<div><b>'+f.name+'</b>城防 −'+f.loss+'　'+f.note+'</div>').join('');
 show('guide','防守手册','<div class="manual"><small>'+(s.phase==='ready'?'下一波':'战场剩余')+'</small><p>'+preview+'</p><small>本关建议 · '+Keep.stages[s.level][2]+'</small><p>点击圆形地基建塔，再点塔可升级或切换目标。守住所有波次即可过关。点左下角切换关卡，满城防获三星。</p>'+units+
 '<p>按 1 再点击敌群降下陨火。按 2 冰封全场。空格开战或暂停，Esc 取消选择。城防、金币和波次显示在顶部。</p><small>敌军图鉴</small>'+foes+'</div>',button('close','返回战场',true))
}
function mapDialog(){
 let html='';
 for(let j=0;j<3;j++){
  html+='<small class="area">'+Keep.chapters[j]+'</small><div class="levels">';
  for(let i=3*j;i<3*j+3;i++){
   const locked=i>0&&!save.best[i-1],stars=save.best[i];
   html+='<button data-act="level'+i+'" '+(locked?'disabled':s.level===i&&!s.endless?'class="here"':'')+'>'+Keep.stages[i][0]+'<small>'+(locked?'未解锁':stars?'★'.repeat(stars)+'☆'.repeat(3-stars):'可挑战')+'</small></button>'
  }
  html+='</div>'
 }
 show('map','战役地图',html,'<button data-act="endless" '+(save.best[8]?'':'disabled')+'>无尽守望 · '+(save.best[8]?'最高 '+save.record+' 波':'通关后开放')+'</button>'+button('close','返回'))
}
function switchTo(target){
 if(s.wave&&['ready','active'].includes(s.phase)){
  show('confirm','放弃本局？','<p>本局的布防和波次会重置。已获得的星级和无尽纪录将保留。</p>',button('close','继续本局')+button('go'+target,'确认',true))
 }else startMap(target)
}
function startMap(id){if(id==='endless')begin(8,true);else begin(+id)}
function result(){
 const win=s.phase==='won',i=s.level;
 const text=s.endless?'本次守住 '+(s.wave-1)+' 波，最高纪录 '+save.record+' 波。':win?Keep.stages[i][1]:Keep.stages[i][2];
 show('result',s.endless?'守望结束':win?(i===8?'母树苏醒':'守城成功'):'城门失守',
 (win?'<div class="stars">'+'★'.repeat(Keep.stars(s))+'☆'.repeat(3-Keep.stars(s))+'</div>':'')+
 '<p>'+text+'</p><small>击退 '+s.kills+' 只　·　剩余城防 '+s.lives+'</small>',
 button('map','战役地图')+button('restart','重新挑战',!win)+(win?button(i===8?'endless':'level'+(i+1),i===8?'无尽守望':'前往下一关',true):''),true)
}
function dismiss(){
 if(s.phase==='won'||s.phase==='lost'){if(dialogType!=='result')result();return}
 close()
}
modal.oncancel=e=>{e.preventDefault();dismiss()};
modal.onclick=e=>{
 const op=e.target.closest('button')?.dataset.act;if(!op)return;
 if(op==='close')dismiss();
 if(op==='map')mapDialog();
 if(op==='sound'){save.mute=!save.mute;audioOn();beep(660);persist();pause()}
 if(op==='restart')switchTo(s.endless?'endless':s.level);
 if(op.startsWith('level'))switchTo(op.slice(5));
 if(op==='endless')switchTo(op);
 if(op.startsWith('go'))startMap(op.slice(2))
};
$('map').onclick=mapDialog;$('pause').onclick=pause;$('guide').onclick=guide;
addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;
 if(modal.open){
  if(e.code==='Space'&&dialogType==='pause'){e.preventDefault();close()}
  return
 }
 if(e.key==='Escape'){if(aim||selected>=0)clear();else pause()}
 if(e.code==='Space'){
  e.preventDefault();audioOn();if(s.phase==='ready')$('start').click();else pause()
 }
 if(e.key==='1'||e.key==='2')spell(+e.key-1)
});
let resized=false;
addEventListener('resize',()=>{view.resize();place();resized=modal.open});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!modal.open&&s.phase==='active')pause()});
function advance(dt){
 const phase=s.phase;
 if(phase==='active')Keep.tick(s,dt);
 const events=s.events.splice(0);
 for(const e of events){
  if(e.kind==='shot'&&performance.now()-lastShot>96){lastShot=performance.now();beep([680,116,920,417][e.type],.09)}
  if(e.kind==='fire'||e.kind==='leak')beep(186,.48,35);
  if(e.kind==='ice')beep(1100,.3,1620)
 }
 view.fx(events);
 if(phase!==s.phase){
  clear();Keep.record(save,s);persist();
  if(s.phase==='ready'){notice('守住了！补给 +30 金币　·　法术冷却 −5s');beep(540,.24,880)}
  else result()
 }
 if(phase==='active'||events.length)statusBar();
 view.draw(dt,selected,hover,aim)
}
let previous=performance.now();
function frame(t){
 const dt=Math.min(.16,Math.max(0,t-previous)/1000);previous=t;
 if(resized){if(modal.open)view.draw(0);resized=false}
 if(!modal.open)advance(dt*(s.phase==='active'?speed:1));
 requestAnimationFrame(frame)
}
begin(save.level);
if(!save.best[0])notice('点 ＋ 建塔，准备好后点击迎战。',5300);
requestAnimationFrame(frame);
