'use strict';
const $=id=>document.getElementById(id),canvas=$('lake'),panel=$('panel'),ui=$('ui');
const lake=landscape(canvas),draw=tackle(lake),F=Fish,storageKey='pineAngler.save.1';
let s=F.fresh(),stored=true,round=null,held=false,aim=null,ctx=null,last=0,toastTimer,free=false,paused=false,album=0;
try{s=F.load(JSON.parse(localStorage.getItem(storageKey)))}catch{stored=false}
function save(){
 try{localStorage.setItem(storageKey,JSON.stringify(s))}catch{if(stored)notice('浏览器存储不可用，进度仅在本页有效');stored=false}
}
const images=F.species.map(fishArt);
const sprites=images.map(url=>{const img=new Image();img.src=url;return img});
const paths={
 fish:'M2 12Q9 4 17 10L22 6V18L17 14Q9 20 2 12ZM7 11V12M10 8Q13 12 10 16M12 8L14 5 17 10',
 book:'M12 6Q8 3 2 4V19Q8 18 12 21Q16 18 22 19V4Q16 3 12 6V21M6 9L9 10M6 13L9 14',
 bag:'M3 9H21V20H3ZM8 9V5H16V9M3 13H21M8 12V15M16 12V15',
 menu:'M3 6H21M3 12H21M3 18H21',close:'M5 5L19 19M5 19L19 5',
 arrow:'M6 9L12 15L18 9',right:'M9 6L15 12L9 18',
 map:'M3 5L9 3L15 5L21 3V19L15 21L9 19L3 21ZM9 3V19M15 5V21',
 wave:'M2 9Q5 6 8 9T14 9T20 9M2 14Q5 11 8 14T14 14T20 14M2 19Q5 16 8 19T14 19T20 19',
 cast:'M6 3V14A6 6 0 1 0 18 14V10L14 14M4 5A2 2 0 1 0 8 5A2 2 0 1 0 4 5',
 mail:'M2 5H22V19H2ZM2 6L12 13L22 6',check:'M3 12L9 18L21 6',photo:'M3 7H7L9 4H15L17 7H21V20H3ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13',
 worm:'M3 17Q1 11 7 12L12 14Q17 15 16 10L15 7Q15 3 21 5',
 corn:'M7 4H14L18 9V17L14 21H6L4 12ZM6 11H17M11 6V19',
 lure:'M3 15L5 7L15 4L18 7L14 14L3 15ZM18 7L21 11M12 15L14 20L18 16',
 coin:'M8 3H16L21 8V16L16 21H8L3 16V8ZM11 8H13V16H11Z',
 pause:'M8 5V19M16 5V19'
};
function icon(k){
 const attr=k==='coin'||k==='corn'?'fill="#f9bd46" stroke="#a46627"':k==='worm'?'stroke="#ff9068" stroke-width="4"':k==='lure'?'fill="#59d5bd" stroke="#faffeb"':'';
 return '<svg viewBox="0 0 24 24" aria-hidden="true"><path '+attr+' d="'+paths[k]+'"/></svg>'
}
const baitIcon=i=>icon(['worm','corn','lure'][i]);
const btn=(id,desc,i,txt='',cls='')=>'<button class="'+cls+'" data-do="'+id+'" title="'+desc+'" aria-label="'+desc+'">'+(i?icon(i):'')+txt+'</button>';
const action=(k,txt,mod='')=>'<button class="action '+mod+'" data-do="'+k+'">'+txt+'</button>';
const coin=n=>'<span class="coin">'+icon('coin')+n+'</span>';
function notice(msg){
 $('notice').textContent=msg;$('notice').classList.add('on');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('notice').classList.remove('on'),2100)
}
function tone(freq=440,len=.08,type='sine',gain=.05,end=freq){
 if(s.muted||!window.AudioContext)return;
 try{
  ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume();
  const a=ctx.createOscillator(),b=ctx.createGain(),now=ctx.currentTime;
  a.type=type;a.frequency.setValueAtTime(freq,now);a.frequency.exponentialRampToValueAtTime(end,now+len*.9);
  b.gain.setValueAtTime(.0001,now);b.gain.linearRampToValueAtTime(gain,now+.007);b.gain.exponentialRampToValueAtTime(.0001,now+len);
  a.connect(b).connect(ctx.destination);a.start(now);a.stop(now+len)
 }catch{}
}
function hud(){
 const g=F.goal(s),k=round?.phase||'idle',idle=!round,fight=k==='fight';
 const ready=g?.ok,desc=ready?'委托完成，领取来信':g?g.desc:F.kinds(s)===18?'图鉴已集齐，查看手记':'收集全部鱼种';
 const task=btn('letters','护湖人来信',ready?'check':'mail','<span>'+desc+'</span><em>'+(g?g.done+'/'+g.total:F.kinds(s)+'/18')+'</em>','task '+(ready?'ready':''));
 const brand='<div class="brand"><div class="patch"><i></i><i></i><i></i></div><div><h1>松湖垂钓</h1><small>PINE ANGLER</small></div></div>';
 const location=btn('map','选择钓场','map',F.lakes[s.lake]+icon('arrow'),'place');
 const nav='<nav>'+coin(s.coins)+btn('album','鱼类图鉴','book','<span>图鉴</span>')+btn('shop','渔具铺','bag','<span>渔具</span>')+btn('menu','菜单与帮助','menu')+'</nav>';
 const top='<header class="'+(fight?'fighting':'')+'">'+brand+(idle?location:'')+(idle?nav:btn('menu','暂停','pause','','pause'))+'</header>';
 const gear='<div class="gear">'+btn('bait','更换鱼饵',null,baitIcon(s.bait)+'<span>'+F.baits[s.bait]+'</span>'+icon('arrow'))+btn('zone','选择水深','wave',F.zones[s.zone]+icon('arrow'))+'</div>';
 let text={idle:'抛竿',cast:'抛竿中',wait:'收回',bite:'提竿！',fight:'按住收线'}[k];
 let hint={idle:'点水面抛竿，或使用当前钓点',cast:'鱼饵正在落水',wait:'等浮漂沉下，出现提示再提竿',bite:'有鱼咬钩！',fight:'红区松手，蓝区收线'}[k];
 let meter='<div class="meter"><div><b>鱼线张力</b><span id="force"></span></div><div class="bar"><i id="pin"></i></div><div><b>收线进度</b><span id="pct"></span></div><div class="track"><i id="progress"></i></div></div>';
 const main=(fight?meter:'')+'<div class="center"><div class="hint">'+hint+'</div><button id="main" class="action '+k+'" data-do="main" '+(k==='cast'?'disabled':'')+'>'+icon(fight?'fish':'cast')+text+'<kbd>空格</kbd></button></div>';
 ui.innerHTML=free?btn('view','恢复操作','close','','exit')+btn('photo','保存风景','photo','','photo'):top+(idle?task+gear:'')+main;
 if(fight)gauges()
}
function gauges(){
 const a=round,n=Math.floor(a.tension),p=Math.floor(a.progress);
 $('force').textContent=(n<14?'收线！':n>77?'松手！':a.pull>.74?'挣扎中':'平稳')+'  '+n+'%';
 $('pin').style.left=n+'%';$('progress').style.width=p+'%';$('pct').textContent=p+'%';
 $('main').classList.toggle('held',held);
 $('force').style.color=n>77?'#ff8860':n<14?'#8adaff':'#b7f5cb'
}
function modal(title,sub,html,foot=''){
 held=false;
 panel.innerHTML='<div class="head"><div><small>'+sub+'</small><h2>'+title+'</h2></div>'+btn('close','关闭','close')+'</div>'+html+(foot?'<footer>'+foot+'</footer>':'');
 if(!panel.open)panel.showModal();panel.scrollTop=0
}
function close(){panel.close();held=false;last=performance.now()}
function select(id){
 const lake=id==='map',bait=id==='bait';
 const names=lake?F.lakes:bait?F.baits:F.zones;
 const key=lake?'lake':id;
 const details=lake?['晨光 · 林间木屋','落日 · 赤枫河口','极光 · 雪岭冷泉']:bait?['柔软虫饵，适合贴近水草','甜香颗粒，常有鲤鱼光顾','反射光线，引诱追猎的鱼']:['靠近岸边的芦苇','倒影与湖水交界处','远处松林下方'];
 const list=names.map((v,i)=>{
  const lock=lake&&i>F.unlocked(s),chosen=i===s[key];
  const desc=lock?'完成第 '+(i*2)+' 份委托解锁':details[i];
  return '<button class="row '+(chosen?'selected':'')+'" '+(lock?'disabled':'data-do="pick '+key+' '+i+'"')+'>'+(lake?'<div class="swatch s'+i+'"></div>':bait?baitIcon(i):icon('wave'))+'<div><b>'+v+'</b><span>'+desc+'</span></div>'+(chosen?icon('check'):lock?'未开放':icon('right'))+'</button>'
 }).join('');
 const f=F.options(s);
 modal(lake?'选择钓场':bait?'选择鱼饵':'选择水深',F.lakes[s.lake]+'　 /　'+F.zones[s.zone]+'　 /　'+F.baits[s.bait],list+
  '<p>'+(lake?'每处水域有六种鱼。委托完成后记得查看来信。':'当前搭配可遇到'+f.map(v=>v.name).join('、')+'。可在图鉴中直接选择目标鱼的钓法。')+'</p>')
}
function fishCard(f,known=true){
 return '<div class="portrait '+(known?'':'unknown')+'"><img alt="'+(known?f.name:'鱼影')+'" src="'+images[f.id]+'"></div>'
}
function journal(){
 const menu=F.lakes.map((name,i)=>'<button data-do="page '+i+'" class="'+(album===i?'chosen':'')+'">'+name+'</button>').join('');
 modal('湖畔图鉴','已记录 '+F.kinds(s)+' / 18 种　 ·　共钓获 '+s.records.reduce((a,v)=>a+v.count,0)+' 尾',
 '<div class="tabs">'+menu+'</div><div class="collection">'+F.species.slice(6*album,6*album+6).map(f=>{
  const rec=s.records[f.id];return '<button data-do="fish '+f.id+'">'+fishCard(f,rec.count>0)+'<b>'+f.name+'</b><small>'+(rec.count?'最长 '+rec.best+' cm':F.zones[f.zone]+' · '+F.baits[f.bait])+'</small></button>'
 }).join('')+'</div><p>点击鱼种查看钓法，可直接调整到对应的钓场、水深和鱼饵。</p>',action('poster','保存钓获手记 '+icon('photo')))
}
function detail(id){
 const f=F.species[id],rec=s.records[id];
 modal(f.name,'图鉴　 / 　'+String(id+1).padStart(2,'0'),fishCard(f,rec.count>0)+'<p>'+f.note+'</p><div class="info">'+[F.lakes[f.lake],F.zones[f.zone],F.baits[f.bait]].join('　·　')+'</div><p>'+(rec.count?'已钓获 '+rec.count+' 尾，最长 '+rec.best+' cm。':'尚未记录。')+'</p>',
 action('page '+album,'返回图鉴','minor')+(f.lake<=F.unlocked(s)?action('target '+id,'用此钓法'):action('letters','查看委托')))
}
function letters(){
 const a=F.goal(s),n=s.chapter;
 const prev=F.letters.slice(0,n).map(([title,,letter,reply],i)=>'<details><summary>来信 0'+(i+1)+'　'+title+'</summary><p>'+letter+'</p><p>'+reply+'</p></details>').join('');
 modal(a?a.title:'新一任护湖人',a?'护湖人委托　0'+(n+1)+' / 06':'尾声　 / 　六封信已集齐',
 (a?'<p>'+a.letter+'</p><div class="info">'+a.desc+'　'+a.done+' / '+a.total+'</div><p>回信奖励　'+coin(25)+(n===1||n===3?'　解锁'+F.lakes[(n+1)/2]:'')+'</p>':(F.kinds(s)===18?'<p>最后一道鱼影也有了颜色。打开图鉴，保存这本属于你的钓获手记吧。</p>':'<p>三处水域都已开放。试着画满图鉴，或继续追逐更大的鱼。</p>'))+prev,
 a?.ok?action('claim','收下回信'):action('album',a?'查看鱼种':'打开图鉴')+action('close','继续钓鱼'))
}
function shop(){
 const info=[['韧性鱼线','减缓收线时张力上升的速度'],['黄铜线轮','提高收线速度'],['羽毛浮漂','缩短等候时间，延长提竿时机']];
 modal('渔具铺','木屋柜台　 /　余额 '+s.coins,info.map(([name,desc],i)=>{
  const n=s.gear[i],price=F.prices[n];
  return '<button class="row" data-do="buy '+i+'" '+(n===3?'disabled':'')+'><div><b>'+name+'　Lv.'+n+'</b><span>'+desc+'</span></div>'+(price?coin(price):'满级')+'</button>'
 }).join('')+'<p>放流每一尾鱼都能获得记录奖励，首次记录还有额外奖励。鱼饵免费。</p>')
}
function menu(){
 modal(round?'已暂停':'湖畔小屋',stored?'本机自动存档':'浏览器存储不可用',
 '<p>点湖面抛竿，越靠近远岸，水越深。浮漂轻颤时先等一等，出现「提竿！」立即点击或按空格。</p><p>上钩后按住收线，张力进入红区就松手。回到蓝区时尽快收线。收满进度即可钓获。</p><p>按空格操作鱼竿，Esc 暂停。点左侧信封交付委托，解锁新水域。打开图鉴可直接选鱼。</p>'+
 action('sound',s.muted?'开启音效':'关闭音效','minor')+(round?'':action('view','观景拍照','minor')),
 (round?action('abandon','放弃本竿','minor'):'')+action('close','返回湖边'))
}
function showCatch(a){
 const result=F.land(s,a),f=a.fish;
 round=null;held=false;aim=null;save();hud();
 const g=F.goal(s);
 modal(f.name,result.first?'首次发现　 / 　图鉴 '+F.kinds(s)+'·18':result.best?'刷新最长记录':'顺利钓获',fishCard(f)+'<div class="result"><b>'+a.size+' cm</b>'+coin('+'+result.pay)+'</div><p>'+f.note+'</p><div class="info">已放归'+F.lakes[f.lake]+'　·　最长 '+s.records[f.id].best+' cm</div>',
 action('close','再来一竿',g?.ok?'minor':'')+(g?.ok?action('letters','委托完成 '+icon('mail')):''))
}
function start(x,y){
 round=F.cast(s,x,y);held=false;aim=null;save();hud();tone(517,.34,'triangle',.045,106)
}
function press(){
 if(panel.open||free||paused)return;
 if(!round){start();return}
 if(round.phase==='fight'){held=true;return}
 if(round.phase==='bite'||round.phase==='wait'){
  F.hook(round);held=round.phase==='fight';
  tone(197,.19,'triangle',.11,640);
  if(held)hud()
 }
}
function download(sheet,name){
 const a=document.createElement('a');
 a.href=sheet.toDataURL('image/png');a.download='pineAngler-'+name+'.png';a.click()
}
function command(str){
 const [k,v,q]=str.split(' '),n=+v;
 if(k==='close'){close();return}
 if(k==='menu'){menu();return}
 if(k==='sound'){s.muted=!s.muted;save();tone();menu();return}
 if(k==='abandon'){round=null;close();hud();return}
 if(k==='main'||round)return;
 tone(404,.042,'triangle',.037,334);
 switch(k){
  case 'letters':letters();break;
  case 'claim':{
   const g=F.goal(s);if(!F.claim(s))return;
   save();hud();const travel=[2,4].includes(s.chapter);
   modal(s.chapter===6?'尾声 · 新一任护湖人':g.title,'收到回信　 /　奖励 +25', '<p>'+g.reply+'</p>'+(travel?'<div class="info">已解锁　'+F.lakes[F.unlocked(s)]+'</div>':''),
    action('close','留在这里','minor')+action(travel?'map':'letters',travel?'选择钓场':'查看手记'));break
  }
  case 'shop':shop();break;
  case 'buy':if(F.buy(s,n)){save();hud();shop()}else{notice('金币不足，继续记录鱼种吧');panel.querySelector('small').textContent='金币不足　 /　余额 '+s.coins}break;
  case 'album':album=s.lake;journal();break;
  case 'page':album=n;journal();break;
  case 'fish':detail(n);break;
  case 'map':case 'zone':case 'bait':select(k);break;
  case 'pick':case 'target':{
   const old=s.lake;
   if(k==='target'){
    const f=F.species[n];if(!f||f.lake>F.unlocked(s))return;
    s.lake=f.lake;s.zone=f.zone;s.bait=f.bait
   }else{
    if(!['lake','bait','zone'].includes(v)||!['0','1','2'].includes(q)||v==='lake'&&+q>F.unlocked(s))return;
    s[v]=+q
   }
   aim=null;close();if(old!==s.lake)lake.resize(s.lake);
   save();hud();notice(F.lakes[s.lake]+'　·　'+F.zones[s.zone]+'　·　'+F.baits[s.bait]);break
  }
  case 'view':free=!free;close();hud();break;
  case 'poster':download(logbook(s,sprites),'journal');break;
  case 'photo':{
   lake.paint(clock);lake.front();download(canvas,s.lake);break
  }
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]');
 if(b){if(b.id==='main'&&e.detail===0){press();held=false}else command(b.dataset.do)}
});
document.addEventListener('pointerdown',e=>{
 if(e.button!==0||panel.open||free)return;
 if(e.target.closest('#main')){press();return}
 if(e.target===canvas){
  if(round){press();return}
  const y=e.clientY/innerHeight;
  if(y<.463||y>.872){notice('请点击湖面，或使用下方抛竿按钮');return}
  start(e.clientX/innerWidth,y)
 }
});
canvas.addEventListener('pointermove',e=>{
 if(!round&&e.pointerType==='mouse'){
  const y=e.clientY/innerHeight;
  aim=y>.463&&y<.872?{x:F.clamp(e.clientX/innerWidth,.12,.88),y:F.clamp(y,.505,.82)}:null
 }
});
canvas.addEventListener('pointerleave',()=>aim=null);
for(const event of ['pointerup','pointercancel','blur'])addEventListener(event,()=>held=false);
addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||panel.open)return;
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)press()}
 if(e.code==='Escape'){e.preventDefault();free?command('view'):menu()}
});
addEventListener('keyup',e=>{if(e.code==='Space')held=false});
panel.addEventListener('cancel',e=>{e.preventDefault();close()});
document.addEventListener('visibilitychange',()=>{paused=document.hidden;last=performance.now();held=false;if(paused&&round&&!panel.open)menu()});
addEventListener('resize',()=>lake.resize(s.lake));
let clock=0,clickAt=0;
function loop(ms){
 const dt=F.clamp((ms-last)/1000,0,.1);last=ms;
 if(!paused&&!panel.open){
  clock+=dt;
  if(round){
   const old=round.phase;F.tick(round,dt,held);
   if(round.phase==='caught'){tone(650,.35,'sine',.08,1100);showCatch(round)}
   else if(round.phase==='lost'){
    notice(round.reason);tone(256,.35,'triangle',.06,74);round=null;held=false;hud()
   }else{
    if(old!==round.phase){
     if(round.phase==='bite')tone(1100,.45,'sine',.075,1500);
     if(round.phase==='wait')tone(558,.22,'sine',.067,114);
     hud()
    }
    if(round.phase==='fight'){
     gauges();
     if(held&&clock>clickAt){tone(175,.045,'triangle',.04,108);clickAt=clock+.096}
    }
   }
  }
  lake.paint(clock);if(free)lake.front();else draw(clock,round,held,s,aim,sprites)
 }
 requestAnimationFrame(loop)
}
lake.resize(s.lake);hud();loop(0);
