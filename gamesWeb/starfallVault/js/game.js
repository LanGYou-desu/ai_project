'use strict';
const $=id=>document.getElementById(id),canvas=$('world'),dialog=$('dialog');
const saveKey='starfallVault.v1';
let app,s=Vault.newGame(),selected=0,sound=true,high=true,focusMode=false,drag=null,noticeTimer;
let storage=true;
try{
 const raw=localStorage.getItem(saveKey);
 if(raw)s=Vault.load(raw);
 sound=localStorage.getItem(saveKey+'.sound')!=='off';
 high=localStorage.getItem(saveKey+'.quality')!=='low';
}catch{notice('没有可用的存档，已开始新航程。')}
function notice(msg){
 clearTimeout(noticeTimer);$('status').textContent=msg;
 noticeTimer=setTimeout(()=>$('status').textContent='',3000)
}
function save(){
 try{
  localStorage.setItem(saveKey,JSON.stringify(s));
  localStorage.setItem(saveKey+'.sound',sound?'on':'off');
  localStorage.setItem(saveKey+'.quality',high?'high':'low')
 }catch{if(storage)notice('无法写入浏览器存档，请保持页面开启。');storage=false}
}
const cabin=new Audio('audio/cabin.mp3'),ratchet=new Audio('audio/ratchet.mp3');
cabin.loop=true;cabin.volume=.37;ratchet.volume=.54;
let audioReady=false,stopSound;
function ambience(){
 if(sound&&audioReady&&!document.hidden)cabin.play().catch(()=>{});
 else{cabin.pause();ratchet.pause()}
}
function unlock(){if(!audioReady){audioReady=true;ambience()}}
function clickSound(big=false){
 if(!sound||!audioReady)return;
 clearTimeout(stopSound);ratchet.currentTime=big?1.48:0;ratchet.play().catch(()=>{});
 if(!big)stopSound=setTimeout(()=>ratchet.pause(),330)
}
addEventListener('pointerdown',unlock,{once:true});
addEventListener('keydown',unlock,{once:true});
document.addEventListener('visibilitychange',ambience);
const paths={
 book:'M12 6Q7 2 2 5V20Q7 17 12 21Q17 17 22 20V5Q17 2 12 6V21',
 sound:'M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16M19 5Q26 12 19 19',
 mute:'M3 9H7L12 5V19L7 15H3Z M16 10L21 15M16 15L21 10',
 eye:'M1 12Q12 -4 23 12Q12 28 1 12ZM16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12',
 menu:'M4 6H20M4 12H20M4 18H20',
 center:'M1 12H6M18 12H23M12 1V6M12 18V23M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12M14 12A2 2 0 1 1 10 12A2 2 0 1 1 14 12',
 up:'M3 17L12 5L21 17Z M3 21H21',
 reset:'M4 10A8 8 0 1 1 5 17M4 4V10H10',
 undo:'M9 5L3 11L9 17M3 11H14Q21 11 21 20',
 hint:'M9 17C9 14 5 13 5 9A7 7 0 1 1 19 9C19 13 15 14 15 17ZM10 21H14',
 prev:'M15 5L8 12L15 19',next:'M9 5L16 12L9 19',
 close:'M5 5L19 19M5 19L19 5',plus:'M5 12H19M12 5V19',minus:'M5 12H19'
};
const icon=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[id]+'"/></svg>';
const btn=(act,txt,css='',label='')=>'<button class="'+css+'" data-act="'+act+'" '+(label?'title="'+label+'" aria-label="'+label+'"':'')+'>'+txt+'</button>';
const tool=(act,name,id=act)=>btn(act,icon(id),'icon',name);
const rule='<div class="rule"><i></i></div>';
const chinese=['一','二','三','四','五'];
function nav(){
 $('nav').innerHTML=tool('book','航海日志')+tool('sound',sound?'关闭声音':'打开声音',sound?'sound':'mute')+tool('focus',focusMode?'显示界面':'观赏模式','eye')+tool('menu','操作与设置');
 $('tip').innerHTML='<div class="camera">'+tool('center','恢复视角')+tool('up','俯视表盘')+tool('minus','缩小')+tool('plus','放大')+'</div><span>拖动空白处环视　·　滚轮缩放</span>'
}
function puzzle(){
 const c=s.chapter;
 if(c<=1)return (c?Vault.drives:Vault.labels).map((label,i)=>{
  const val=c?s.gears[i]:Vault.values[i][s.rings[i]];
  return '<div class="row '+(selected===i?'active':'')+'">'+
   btn('select '+i,'<em>0'+(i+1)+'</em>'+label)+
   tool('turn '+i+' -1',label+(c?'逆时针':'减一格'),'prev')+
   '<b>'+val+'</b>'+tool('turn '+i+' 1',label+(c?'顺时针':'加一格'),'next')+'</div>'
 }).join('');
 if(c===2)return '<div class="grid">'+Vault.starNames.map((name,i)=>btn('star '+i,name,s.trail.includes(i)?'lit':'')).join('')+'</div>';
 if(c===3)return '<div class="beats">'+Array.from({length:6},(_,i)=>'<b class="'+(i<s.pulse.length?'lit':'')+'">'+(Vault.words[s.pulse[i]]||'·')+'</b>').join('')+'</div><div class="split">'+btn('pulse 0','·　短闪')+btn('pulse 1','—　长闪')+'</div>';
 return btn('finish 0','点亮塔灯<span>向所有船只公开航线，请求紧急救援。</span>','choice')+btn('finish 1','熄灯出海<span>独自划船接回伤员，守住小岛的秘密。</span>','choice')
}
function render(){
 const c=s.chapter,end=c===5,entry=end?endings[s.end]||endings[0]:logBook[c];
 const heading=end?'EPILOGUE　/　0'+(s.end+1):'CHAPTER　0'+(c+1);
 const diamonds='<div class="steps">'+chinese.map((_,i)=>'<i class="'+(i<c?'past':i===c?'now':'')+'"></i>').join('')+'</div>';
 let html='<div class="kicker">'+heading+diamonds+'</div><h1>'+entry.title+'</h1><p class="story">'+entry.text+'</p>'+rule;
 if(end){
  html+='<p class="story">'+entry.detail+'</p><p class="task">航程完结　·　操作 '+s.moves+' 次　·　提示 '+s.hints.reduce((a,b)=>a+b)+' 次</p>'+btn('replay','回到最后一夜','primary')+btn('restart','重新开始','plain')
 }else{
  html+='<p class="task">'+entry.goal+'</p>'+puzzle();
  if(c<4)html+=btn('verify',entry.action,'primary');
  html+='<div class="tools">'+(c<4?btn('hint',icon('hint')+'线索提示')+(c>=2?btn('undo',icon('undo')+'撤回'):'')+btn('reset',icon('reset')+'复位机关'):btn('book',icon('book')+'查阅航海日志'))+'</div>'
 }
 const prev=$('quest').contains(document.activeElement)?document.activeElement.dataset.act:null;
 $('quest').innerHTML=html;
 if(prev)$('quest').querySelector('[data-act="'+prev+'"]')?.focus({preventScroll:true})
}
function openPage(title,content){
 dialog.innerHTML='<small>STARFALL　/　1894</small>'+btn('close',icon('close'),'icon close','关闭')+'<h2>'+title+'</h2>'+rule+content;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0
}
function journal(){
 openPage('航海日志',logBook.slice(0,s.chapter+1).reverse().map(e=>'<h3>'+e.title+'</h3><small>'+e.time+'</small><p>'+e.detail+'</p><p>'+e.text+'</p>').join(rule)+btn('close','回到工作台','primary'))
}
function settings(){
 openPage('操作与设置','<p>在盘面上拖动星环，轻点齿轮或航星。按住中央晶石可发长闪。拖动空白处环视，滚轮缩放。</p><p>数字 1 至 3 选择轮盘，方向键转动，回车确认。V 切换观赏模式，Esc 返回。航程自动保存在当前浏览器。</p>'+
 btn('quality','画质　'+(high?'精细 · 景深开启':'流畅 · 景深关闭'),'plain')+
 btn('full',document.fullscreenElement?'退出全屏':'进入全屏','plain')+
 btn('restart','重新开始航程','plain')+btn('close','继续游戏','primary'))
}
function hint(){
 if(s.chapter>=4)return;
 Vault.move(s,'hint');save();
 const c=s.chapter,level=s.hints[c];let tip=logBook[c].hints[level-1];
 if(!tip){
  const [x,y,z]=Vault.solution(s.gears);
  tip='按当前读数，依次点右箭头。左轮 '+x+' 次，中轮 '+y+' 次，右轮 '+z+' 次。'
 }
 openPage('线索提示　'+level+' / 3','<p>'+tip+'</p>'+(level<3?btn('hint','看下一条提示','plain'):'')+btn('close','回到工作台','primary'))
}
function sync(instant=false){
 app.sync(s,instant);save();render()
}
function act(key){
 const [op,a,b]=key.split(' '),n=Number(a),d=Number(b);
 switch(op){
  case 'focus':focusMode=!focusMode;document.body.classList.toggle('focus',focusMode);app.focus(focusMode);nav();return;
  case 'sound':sound=!sound;save();ambience();nav();return;
  case 'quality':high=!high;app.quality(high);save();settings();return;
  case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.())?.then(settings).catch(()=>notice('当前浏览器不支持全屏'));return;
  case 'book':journal();return;
  case 'hint':hint();return;
  case 'close':dialog.close();return;
  case 'menu':settings();return;
  case 'restart':openPage('重新开始航程','<p>当前航程和已解开的机关会一并清除。</p>'+btn('new','确认重新开始','primary')+btn('close','保留当前进度','plain'));return;
  case 'new':dialog.close();s=Vault.newGame();selected=0;app.reset();sync(true);return;
  case 'replay':s.chapter=4;s.end=-1;sync(true);return;
  case 'center':app.reset();return;
  case 'up':app.reset(true);return;
  case 'plus':app.scale(.84);return;
  case 'minus':app.scale(1.19);return;
  case 'select':selected=n;render();return;
 }
 const before=s.chapter;
 if(op==='turn')selected=n;
 const msg=Vault.move(s,op,n,d);
 notice(msg);
 if(msg&&op!=='reset')return;
 if(s.chapter!==before){
  selected=0;app.reset();$('quest').scrollTop=0;drag=null
 }
 if(op==='pulse')app.model.blink(n);
 clickSound(before!==s.chapter);
 sync(matchMedia('(prefers-reduced-motion: reduce)').matches)
}
document.addEventListener('click',event=>{
 const button=event.target.closest('button[data-act]');
 if(button)act(button.dataset.act)
});
dialog.addEventListener('click',e=>{
 const r=dialog.getBoundingClientRect();
 if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
});
function hit(x,y){
 const c=s.chapter;
 if(focusMode||app.locked||c>3)return {kind:'orbit'};
 const p=app.local(x,y,[1.8,1.58,1.42,1.71][c]),r=Math.hypot(p.x,p.y);
 if(c===0){
  const radii=app.model.radii,i=radii.findIndex((v,i)=>r<=v&&r>radii[i+1]);
  if(i>=0)return {kind:'ring',i,angle:Math.atan2(p.x,p.y)};
  if(r<.44)return {kind:'verify'}
 }else if(c===1||c===2){
  const points=c===1?app.model.gearPositions:Vault.stars;
  const i=points.findIndex(([x,y])=>Math.hypot(p.x-x,p.y-y)<(c===1?.677:.34));
  if(i>=0)return {kind:c===1?'wheel':'star',i}
 }else if(r<.61)return {kind:'pulse'};
 return {kind:'orbit'}
}
canvas.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||!app)return;
 const x=e.clientX,y=e.clientY;
 canvas.setPointerCapture(e.pointerId);
 drag={x,y,start:e.timeStamp,dist:0,delta:0,steps:0,id:e.pointerId,...(e.button===0?hit(x,y):{kind:'orbit'})};
 if(drag.kind==='pulse')app.model.press(true);
 if(drag.kind==='ring'||drag.kind==='wheel')act('select '+drag.i)
});
canvas.addEventListener('pointermove',e=>{
 if(!app)return;
 const x=e.clientX,y=e.clientY;
 if(!drag){canvas.style.cursor=hit(x,y).kind==='orbit'?'grab':'pointer';return}
 if(e.pointerId!==drag.id)return;
 const dx=x-drag.x,dy=y-drag.y;
 drag.x=x;drag.y=y;drag.dist+=Math.hypot(dx,dy);
 if(drag.kind==='orbit')app.orbit(dx,dy);
 else if(drag.kind==='ring'){
  const p=app.local(x,y,1.8),angle=Math.atan2(p.x,p.y),delta=drag.angle-angle;
  drag.angle=angle;drag.delta+=Math.atan2(Math.sin(delta),Math.cos(delta));
  const steps=Math.round(drag.delta*Vault.counts[drag.i]/(Math.PI*2));
  if(steps!==drag.steps){act('turn '+drag.i+' '+(steps-drag.steps));drag.steps=steps}
 }
});
canvas.addEventListener('pointerup',e=>{
 app.model.press(false);
 const g=drag;if(!g||e.pointerId!==g.id)return;
 drag=null;
 if(g.dist>10||g.steps)return;
 if(g.kind==='ring'||g.kind==='wheel')act('turn '+g.i+' 1');
 if(g.kind==='star')act('star '+g.i);
 if(g.kind==='verify')act('verify');
 if(g.kind==='pulse')act('pulse '+(e.timeStamp-g.start>=350?1:0))
});
canvas.addEventListener('lostpointercapture',()=>{drag=null;app.model.press(false)});
canvas.addEventListener('wheel',e=>{e.preventDefault();app.scale(Math.exp(e.deltaY*.001))},{passive:false});
document.addEventListener('keydown',e=>{
 if(!app||dialog.open||e.ctrlKey||e.altKey||e.metaKey)return;
 const k=e.key;
 if(k==='Escape'){act(focusMode?'focus':'menu');return}
 if(k.toLowerCase()==='v'){act('focus');return}
 if(focusMode)return;
 if(s.chapter<=1){
  if(['1','2','3'].includes(k)){act('select '+(+k-1));return}
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k)){
   e.preventDefault();act('turn '+selected+' '+(['ArrowRight','ArrowUp'].includes(k)?1:-1));return
  }
 }
 if(k==='Enter'&&s.chapter<4&&e.target.tagName!=='BUTTON'){e.preventDefault();act('verify')}
});
try{
 app=observatory(canvas);if(!high)app.quality(false);
 app.sync(s,true);render();nav();$('load').remove()
}catch(e){
 $('load').textContent='工作台无法启动。请使用开启硬件加速的新版 Edge 或 Chrome，并检查 WebGL 支持。';console.error(e)
}
