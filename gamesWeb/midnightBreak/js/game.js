'use strict';
const $=id=>document.getElementById(id),canvas=$('world'),ui=$('ui'),modal=$('modal'),storageKey='midnightBreak.v1';
let view,profile=Club.fresh(),stored=true,sound=true,topDown=false;
let mode='home',level=0,table=null,used=0,turn=null,angle=0,power=.52,spin=0,hand=false;
let busy=false,historyStack=[],timer,drag=null,previous=[],coached=false;
try{
 profile=Club.load(localStorage.getItem(storageKey));sound=localStorage.getItem(storageKey+'.sound')!=='off'
}catch{stored=false}
function save(){
 try{
  localStorage.setItem(storageKey,JSON.stringify(profile));localStorage.setItem(storageKey+'.sound',sound?'on':'off')
 }catch{stored=false}
}
function notice(msg='',duration=2700){
 clearTimeout(timer);$('message').textContent=msg;timer=setTimeout(()=>$('message').textContent='',duration)
}
let ctx;
function wake(){
 if(!sound||!window.AudioContext)return;
 if(!ctx)ctx=new AudioContext();if(ctx.state==='suspended')ctx.resume().catch(()=>{})
}
function effect(kind,speed){
 if(!ctx||!sound)return;
 const [base,span]=({hit:[1350,.054],cue:[612,.096],rail:[287,.083],sink:[175,.21],menu:[791,.087]})[kind];
 const gain=ctx.createGain(),o=ctx.createOscillator(),t=ctx.currentTime;
 o.type=kind==='hit'||kind==='menu'?'sine':'triangle';
 o.frequency.value=base+Math.random()*37;o.frequency.exponentialRampToValueAtTime(base*.47,t+span);
 gain.gain.value=Math.min(.14,.023+speed*.006);gain.gain.exponentialRampToValueAtTime(.0001,t+span);
 o.connect(gain);gain.connect(ctx.destination);o.start();o.stop(t+span);
 const buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*span*.5),ctx.sampleRate),data=buf.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=(Math.random()-.5)*Math.exp(-8*i/data.length);
 const source=ctx.createBufferSource();source.buffer=buf;source.connect(gain);source.start()
}
const paths={
 help:'M9 9A3 3 0 1 1 13 12Q12 13 12 15M12 18V18.3M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12',
 sound:'M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16M19 5Q26 12 19 19',
 mute:'M3 9H7L12 5V19L7 15H3Z M16 10L21 15M16 15L21 10',
 next:'M2 12H21L14 5M21 12L14 19',close:'M5 5L19 19M19 5L5 19',
 back:'M21 12H3L10 5M3 12L10 19',undo:'M9 5L3 11L9 17M3 11H14Q21 11 21 20',
 reset:'M4 10A8 8 0 1 1 5 17M4 4V10H10',top:'M2 5H22V19H2ZM12 5V19M8 12H16',
 hint:'M9 17C9 14 5 13 5 9A7 7 0 1 1 19 9C19 13 15 14 15 17ZM10 21H14',
 lock:'M7 10V7A5 5 0 0 1 17 7V10M5 10H19V21H5ZM12 14V17'
};
const brand='<div class="brand"><svg viewBox="0 0 54 54"><path d="M4 46L49 4M50 46L5 4M8 45L48 4M46 45L6 4"/><circle cx="27" cy="24" r="13" fill="#0d231f"/><circle cx="27" cy="20" r="3.8"/><circle cx="27" cy="28" r="4.3"/><path d="M17 46H37M22 50H32"/></svg><div>夜航球房<small>EST.　1987</small></div></div>';
const icon=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[id]+'"/></svg>';
const pad=n=>String(n).padStart(2,'0');
const btn=(action,text,css='secondary',title='',off=false)=>'<button data-act="'+action+'" class="'+css+'" '+(title?'title="'+title+'" aria-label="'+title+'"':'')+(off?' disabled':'')+'>'+text+'</button>';
const tool=(act,title,id=act,off=false)=>btn(act,icon(id),'tool',title,off);
const primary=(act,title,off=false)=>btn(act,title+icon('next'),'primary','',off);
const soundBtn=()=>tool('audio',sound?'关闭声音':'开启声音',sound?'sound':'mute');
const dot=id=>'<span class="chip '+(id>8?'stripe':'')+'" style="--c:'+ballColors[id>8?id-8:id]+'"><i>'+id+'</i></span>';
const left=()=>table.balls.filter(b=>b.id&&!b.gone).map(b=>b.id).sort((a,b)=>a-b);
const nextIndex=()=>profile.best.findIndex(v=>v===0);
function page(title,body,actions='',sub='MIDNIGHT　BREAK',closable=true){
 notice();modal.innerHTML='<small>'+sub+'</small>'+(closable?btn('close',icon('close'),'tool close','关闭'):'')+'<h2>'+title+'</h2>'+body+(actions?'<div class="row">'+actions+'</div>':'');
 modal.dataset.closable=closable?'yes':'no';if(!modal.open)modal.showModal();modal.scrollTop=0
}
function home(){
 mode='home';table=null;historyStack=[];document.body.className='';const next=nextIndex();
 ui.innerHTML='<header>'+brand+'<div class="row">'+soundBtn()+tool('help','玩法说明')+'</div></header>'+
 '<div class="hero"><div class="eyebrow">MIDNIGHT BREAK</div><h1>午夜清台</h1><p>明早，球房就要关门了。<br>陪我打完这最后十二局吧。</p>'+
 primary('story',next===0?'开始故事':next<0?'回看故事':'继续第 '+pad(next+1)+' 局')+
 '<div class="links">'+btn('chapters','选局','plain')+btn('duel','双人对局','plain')+btn('practice','自由练球','plain')+'</div></div>'+
 '<footer><div class="lead"><span>故事进度</span><div class="track">'+profile.best.map((v,i)=>'<i class="'+(v?'on':next===i?'next':'')+'"></i>').join('')+'</div><small>'+pad(profile.best.filter(Boolean).length)+' / 12</small></div><small>'+(stored?'台 球 俱 乐 部　 ·　 OPEN TILL MIDNIGHT':'存储不可用，本次进度仅在页面内保留')+'</small></footer>';
 draw()
}
function chapters(){
 page('最后十二局',Club.chapters.map((c,i)=>{
  const done=profile.best[i],locked=i&&!profile.best[i-1];
  return btn('intro '+i,'<small>'+pad(i+1)+'</small>'+c.title+'<small>'+(locked?icon('lock'):done?'最佳 '+done+' 杆':'待挑战')+'</small>','level','',locked)
 }).join(''),nextIndex()===-1?primary('choice','回到最后一夜'):'')
}
function intro(i){
 if(!Club.chapters[i]||i&&!profile.best[i-1])return;
 const c=Club.chapters[i];
 page(c.title,'<p>'+c.intro+'</p><div class="rule">'+Club.labels[c.rule]+'　·　'+c.limit+' 杆</div>'+(i?'':'<p>点击台面确定方向，调节力度，再点「出杆」。虚线是母球路径，金线是目标球方向。</p>'),
 primary('begin '+i,'上桌')+btn('chapters','换一局'),'STORY　/　'+pad(i+1))
}
function help(){
 const modeLabel=mode==='duel'?'同屏双人 · 球房规则':'夜航球房 · 玩法';
 page(modeLabel,
 '<p>点击或拖动台面瞄准母球。虚线显示预计路径，金线指向被撞球的初始方向。可用左右键微调，按住 Shift 调得更细。上下键调力度，空格出杆。</p>'+
 '<p>高杆让白球顺势跟进，低杆可让它回拉。母球落袋后，点击空位重新摆球。单人局可以撤回或请教练试算一条进袋线。</p>'+
 '<p>故事局允许失误，收尾时母球落袋会输。先碰库边指白球必须先反弹再碰目标球。练球模式不限杆数。</p>'+
 '<p>双人轮流击球。第一次合法进袋定全色或花色。打进己方球可连杆，未碰球、首碰不符或白球落袋由对方自由摆球。清完己方球后，另起一杆合法打进黑 8 获胜。提前进黑 8 判负。</p>',primary('close','知道了'))
}
function start(which,i=0){
 mode=which;level=i;used=0;hand=false;busy=false;coached=false;historyStack=[];
 turn={player:0,groups:[0,0]};table=Pool.make(mode==='story'?Club.chapters[i].layout:null);
 power=mode==='story'?.52:.89;angle=0;spin=0;
 document.body.className='game';paint();draw();
 if(mode==='story')notice('点击台面瞄准　·　左右键微调',1800);
 else notice('点击台面瞄准，或直接出杆开球')
}
function paint(){
 const story=mode==='story',duel=mode==='duel',c=Club.chapters[level],team=turn.groups[turn.player];
 const ids=left(),targets=duel&&team?ids.filter(n=>Club.side(n)===team):story?ids:[];
 const name=duel?'玩家 '+(turn.player+1):story?c.title:'自由练球';
 const text=hand?'点击空位放置母球':busy?'球在运动中':duel?(team&&!targets.length?'击打黑 8':Club.groupName[team]):story?Club.labels[c.rule]:'不限杆数 · 清空球桌';
 const status=story?'剩余 '+(c.limit-used)+' 杆':(duel?'第 '+(used+1)+' 杆':'已打 '+used+' 杆');
 ui.innerHTML='<header><div class="row">'+tool('leave','返回主页','back')+tool('restart','重新摆球','reset',busy)+tool('top',topDown?'斜俯视角':'正俯视角')+soundBtn()+tool('help','玩法说明')+'</div>'+
 '<div class="title">'+(story?'<small>'+pad(level+1)+'</small>':'')+'<b>'+name+'</b><div>'+text+'</div></div>'+
 '<div class="meta">'+status+'<div class="rack">'+(targets.length?targets.map(dot).join(''):duel&&team?dot(8):'')+'</div></div></header>'+
 '<div class="toolbar"><div class="row">'+(duel?'<small>LOCAL　/　P'+(turn.player+1)+'</small>':tool('undo','撤回上一杆','undo',busy||!historyStack.length)+btn('coach',icon('hint')+'教练','secondary','试算角度和力度',busy||hand))+'</div>'+
 '<div class="switch">'+['低杆','中杆','高杆'].map((label,i)=>btn('spin '+(i-1),label,spin===i-1?'active':'','',busy)).join('')+'</div>'+
 '<label class="strength"><div>力度<span id="hit"></span><output id="value">'+Math.round(power*100)+'%</output></div><input aria-label="出杆力度" id="power" type="range" min="1" max="100" value="'+Math.round(power*100)+'" '+(busy?'disabled':'')+'></label>'+
 primary('shoot',busy?'击球中':hand?'请摆球':'出杆',busy||hand)+'</div>'
}
let pending=false;
function draw(pull=0){
 const hit=view.draw(table,{angle,pull,top:topDown,hide:hand});
 const marker=$('hit');
 if(marker)marker.textContent=hit&&!busy?'首碰 '+hit+' 号':''
}
function later(){
 if(pending)return;pending=true;
 requestAnimationFrame(()=>{pending=false;if(!busy)draw(power*.32)})
}
function takeBack(){
 if(busy||!historyStack.length||mode==='duel')return;
 const p=historyStack.pop();table=p.table;angle=p.angle;power=p.power;spin=p.spin;used=p.used;hand=p.hand;
 paint();draw();notice('已撤回上一杆')
}
function shoot(){
 if(!table||busy||hand||modal.open)return;drag=null;
 if(mode!=='duel'){
  historyStack.push({table:structuredClone(table),angle,power,spin,used,hand});if(historyStack.length>30)historyStack.shift()
 }
 notice();previous=left();busy=true;used++;paint();
 const start=performance.now();
 function swing(t){
  const k=(t-start)/270;
  if(k<1){draw(Math.max(0,.21+power*Math.sin(k*Math.PI)*.72-k*.21));requestAnimationFrame(swing);return}
  Pool.strike(table,angle,power,spin);effect('cue',power*26);last=t;requestAnimationFrame(move)
 }
 let last,acc=0;
 function move(t){
  acc+=Math.min(.5,(t-last)*.001);last=t;
  while(acc>=Pool.step&&table.moving){Pool.tick(table);acc-=Pool.step}
  const events=table.events.splice(0);
  events.sort((a,b)=>b[1]-a[1]).slice(0,3).forEach(([kind,v])=>effect(kind,v));
  if(table.moving){draw();requestAnimationFrame(move)}
  else settle()
 }
 requestAnimationFrame(swing)
}
function settle(){
 busy=false;spin=0;
 let result=mode==='duel'?Club.turn(turn,table,previous):mode==='story'?Club.judge(Club.chapters[level],table,previous,used):
  {phase:left().length?'play':'done',hand:table.drops.includes(0),msg:table.drops.filter(Boolean).length?'好球！':''};
 hand=!!result.hand;if(table.balls[0].gone)Pool.replace(table);
 paint();draw();
 if(result.phase==='play'){
  notice(hand?result.msg+'　·　点击空位放置母球':result.msg);return
 }
 if(modal.open)modal.close();
 const replay=btn('again','再来一局'),leave=btn('home','回主页');
 if(result.phase==='won'){
  profile.best[level]=Math.min(profile.best[level]||Infinity,used);save();
  page('第 '+pad(level+1)+' 局 · 清台','<p>'+result.msg+'</p><div class="rule">本局 '+used+' 杆　·　最佳 '+profile.best[level]+' 杆'+(coached?'　·　使用过教练':'')+'</div>',
   (level===11?primary('choice','做出选择'):primary('intro '+(level+1),'下一局'))+leave,'TABLE　CLEARED',false)
 }else if(result.phase==='lost'){
  page('差了一点','<p>'+result.msg+'。可以撤回最后一杆，换个角度再试。</p>',primary('undo','撤回')+replay+leave,'TRY　AGAIN',false)
 }else{
  page(mode==='duel'?'玩家 '+(result.winner+1)+' 获胜':'练习完成','<p>'+result.msg+'　·　本局共 '+used+' 杆</p>',primary('again','再来一局')+leave,'GAME　OVER',false)
 }
}
function command(cmd){
 const [op,arg]=cmd.split(' '),n=Number(arg);
 if(busy&&!['audio','top'].includes(op))return;
 if(op!=='audio')wake();
 if(modal.open)modal.close();
 switch(op){
  case 'audio':sound=!sound;save();wake();effect('menu',8);if(mode==='home')home();else{paint();draw()}break;
  case 'help':help();break;
  case 'close':if(table&&(!left().length||mode==='duel'&&table.drops.includes(8)))home();break;
  case 'story':if(nextIndex()<0)chapters();else intro(nextIndex());break;
  case 'chapters':chapters();break;
  case 'intro':intro(n);break;
  case 'begin':start('story',n);break;
  case 'practice':start('practice');break;
  case 'duel':page('同屏双人对局','<p>玩家 1 开球，首次合法进袋决定全色与花色。打进自己的球就能继续。犯规后，对手可自由摆放母球。</p><p>清完自己的球后，下一杆再打黑 8。提前打进黑 8 会输。</p>',primary('versus','开始对局'));break;
  case 'versus':start('duel');break;
  case 'again':start(mode,level);break;
  case 'restart':case 'leave':{
   const go=op==='leave';
   page(go?'离开本局？':'重新摆球？','<p>这一局的出杆记录会清除，已通关的成绩保留。</p>',primary(go?'home':'again',go?'返回主页':'重新摆球')+btn('close','继续打球'));break
  }
  case 'home':home();break;
  case 'top':topDown=!topDown;paint();draw();break;
  case 'spin':spin=n;paint();draw();break;
  case 'undo':takeBack();break;
  case 'coach':{
   if(mode==='duel'||hand)return;
   const r=findLine(table,mode==='story'?Club.chapters[level].rule:'clear',Pool);
   if(!r){notice('没找到直接进袋的路线，试试先打散球堆。');break}
   angle=r.angle;power=r.power;spin=0;coached=true;paint();draw();
   notice('建议打 '+r.id+' 号球，角度与力度已设置',3000);break
  }
  case 'shoot':shoot();break;
  case 'choice':
   page('下一张球桌','<p>天亮了。父亲扶着那扇刻满身高的旧门，等我决定。</p>',
    primary('end 0','搬去社区')+btn('end 1','装上货车'),'THE　LAST　NIGHT',false);break;
  case 'end':{
   profile.end=n;save();const [title,story]=Club.endings[n];
   page(title,'<p>'+story+'</p><div class="rule">十二局最佳合计　'+profile.best.reduce((a,b)=>a+b)+' 杆</div>',primary('home','返回主页')+btn('choice','另一个选择'),'EPILOGUE　/　0'+(n+1),false);break
  }
 }
}
modal.addEventListener('cancel',e=>{e.preventDefault();if(modal.dataset.closable==='yes')command('close')});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(b&&!b.disabled)command(b.dataset.act)
});
function changePower(v){
 power=Pool.clamp(Math.round(v*100)/100,.01,1);
 $('power').value=Math.round(power*100);$('value').textContent=$('power').value+'%';later()
}
ui.addEventListener('input',e=>{if(e.target.id==='power')changePower(e.target.value/100)});
function aim(e){
 const p=view.point(e.clientX,e.clientY),ball=table.balls[0];
 if(Math.hypot(p.x-ball.x,p.y-ball.y)<.12)return;
 angle=Math.atan2(p.y-ball.y,p.x-ball.x);later()
}
canvas.addEventListener('pointerdown',e=>{
 if(!table||busy||modal.open||!e.isPrimary)return;notice();
 if(hand){
  const p=view.point(e.clientX,e.clientY);
  if(!Pool.placeable(table,p.x,p.y)){notice('这里不能摆球，请点台内的空位');return}
  Object.assign(table.balls[0],{x:p.x,y:p.y});hand=false;notice('母球已放好');paint();draw();return
 }
 drag=e.pointerId;canvas.setPointerCapture(drag);aim(e)
});
canvas.addEventListener('pointermove',e=>{if(table&&!busy&&!modal.open&&e.pointerId===drag)aim(e)});
canvas.addEventListener('lostpointercapture',()=>drag=null);
document.addEventListener('keydown',e=>{
 if(modal.open||!table||busy||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.key==='Escape'){command('leave');return}
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)command('shoot');return}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault();angle+=(e.key==='ArrowRight'?-1:1)*(e.shiftKey?.00065:.004);later()
 }
 if(e.key==='ArrowUp'||e.key==='ArrowDown'){
  e.preventDefault();changePower(power+(e.key==='ArrowUp'?1:-1)*.01)
 }
});
addEventListener('resize',()=>{view?.resize();if(view)draw()});
try{view=poolView(canvas);home()}catch(e){
 $('message').textContent='球桌无法加载。请使用开启硬件加速并支持 WebGL 的 Edge 或 Chrome。';console.error(e)
}
