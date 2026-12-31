'use strict';
(()=>{
const $=s=>document.querySelector(s), hud=$('#hud'),overlay=$('#overlay'),title=$('#title'),W=World.stops,R=Rail;
const storage='antlerRail.v1',keys=new Set();
let p,mode='title',near,markers=[],auto=null,hold=0,face=1,stride=0,selected=0,ride,puzzle,dialogue,tab='task',last=0,changed=true,toastTimer,sound=true,audio;
let saved;
try{saved=R.restore(localStorage.getItem(storage));sound=localStorage.getItem(storage+'.sound')!=='0'}catch{}
const icons={
 train:'M5 15V6Q5 3 8 3H16Q19 3 19 6V15Q19 18 16 18H8Q5 18 5 15ZM5 11H19M12 3V11M8 15h1m6 0h1M9 18l-3 3m9-3 3 3',
 book:'M12 6Q7 2 2 5V20Q7 17 12 21Q17 17 22 20V5Q17 2 12 6V21M6 9l2 .4M6 13l2 .4',
 menu:'M3 6H21M3 12H21M3 18H21',
 pin:'M12 22Q4 14 4 9A8 8 0 1 1 20 9Q20 14 12 22ZM15 9A3 3 0 1 1 9 9A3 3 0 1 1 15 9',
 way:'M12 2L21 11L12 21L3 11ZM8 11h8m-4-4 4 4-4 4',
 home:'M4 11L12 3L20 11V21H4ZM10 21V14H14V21',
 eye:'M2 12Q12 -2 22 12Q12 26 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
 star:'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z',
 close:'M5 5L19 19M19 5L5 19'
};
const ico=n=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[n]+'"/></svg>';
const btn=(act,txt,cls='',more='')=>'<button class="'+cls+'" data-do="'+act+'" '+more+'>'+txt+'</button>';
const edition=Edition({show,panel,play,say,save,ping,btn,read:()=>p,log,toast,pin});
const walk=Walk({read:()=>p,keys,btn,save,play,say,panel,toast,ping,start:()=>fair.start()});
const fair=Fair({read:()=>p,btn,panel,ping,win:()=>walk.win()});
const lens=Lens($('#panorama'),btn,play);
const num=n=>String(n).padStart(2,'0');
function ping(f=560,len=.08){
 if(!sound||!window.AudioContext)return;
 try{
 audio??=new AudioContext();const o=audio.createOscillator(),g=audio.createGain();
 o.frequency.value=f;g.gain.setValueAtTime(.04,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+len);
 o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+len)
 }catch{}
}
function toast(text){
 clearTimeout(toastTimer);$('#toast').hidden=false;$('#toast').textContent=text;
 toastTimer=setTimeout(()=>$('#toast').hidden=true,2700);
}
function save(){
 changed=true;saved=R.restore(JSON.stringify(p));
 try{localStorage.setItem(storage,JSON.stringify(p))}catch{toast('本浏览器无法写入存档，请保持页面打开')}
}
function home(){
 mode='title';$('#loading').hidden=true;title.hidden=false;hud.hidden=overlay.hidden=true;
 $('.start').innerHTML=btn('start',ico('train')+(saved?'继续旅程':'踏上旅程')+'<b>❯</b>','primary')+
 (saved?'<small>'+W[saved.id].name+'　·　'+R.chapter(saved)+'</small>':'')+
 '<div>'+btn('guide','旅行指南','plain')+(saved?btn('reset','新的旅程','plain'):'')+'</div>';
}
function begin(fresh=false){
 p=fresh||!saved?R.fresh():R.restore(JSON.stringify(saved));
 title.hidden=true;face=-1;save();play();
 if(!p.step&&!p.street)toast('向左找莳婆，或按 G 走到她身边');
}
function play(){
 mode=p.street?'walk':'play';walk.resume();overlay.hidden=true;overlay.innerHTML='';hud.hidden=!!p.street;changed=true;auto=null;hold=0;keys.clear();last=performance.now();
}
function show(kind,html){
 $('#toast').hidden=true;
 keys.clear();auto=null;hold=0;$('#walk').hidden=true;mode=kind;hud.hidden=true;overlay.hidden=false;overlay.className=kind;overlay.innerHTML=html;
}
function panel(kind,caption,body,wide=''){
 show(kind,'<section class="frame '+wide+'"><header>'+ico('star')+'<h2>'+caption+'</h2>'+btn('close',ico('close'),'close','aria-label="关闭"')+'</header>'+body+'</section>');
}
function close(){
 if(mode==='atlas')$('#scroll canvas').width=1;
 if(!title.hidden){home();return}
 if(mode==='atlas'){map();return}
 if(mode==='ride'){arrive(ride.id);return}
 if(mode==='talk')return;
 play();
}
function say(lines,after,choices){
 dialogue={lines,after,choices,j:0};page();
}
function page(){
 const {lines,choices,j}=dialogue,[n,words,name]=lines[j],final=j===lines.length-1;
 const opts=final&&choices?choices.map(([txt],k)=>btn('choice-'+k,txt,'choice')).join(''):'';
 show('talk','<div class="dialog '+(n<0?'narration':'')+'">'+(n>=0?'<canvas id="portrait" width="224" height="236"></canvas>':'')+
 '<section class="words" '+(opts?'':'data-do="next"')+'><div class="speaker">'+ico('star')+(name||Story.names[n]||W[p.id].name)+'</div><p>'+words+'</p><footer><small>'+num(j+1)+'　/　'+num(lines.length)+'</small>'+(opts?'':btn('next',final?'结束　◆':'继续　▸','advance'))+'</footer></section>'+(opts?'<div class="choices">'+opts+'</div>':'')+'</div>');
 if(n>=0)Paint.portrait($('#portrait'),n);
}
function next(){
 if(mode!=='talk')return;
 const d=dialogue;
 if(d.j+1<d.lines.length){d.j++;page()}
 else if(!d.choices){play();d.after?.()}
}
function guide(){
 panel('guide','旅行指南','<article><h3>复写历六十年 · 杏灯站</h3><p>你是失物处学徒栗夏。先找站长莳婆，完成早班后，任意选择六城的走访顺序。按 F 翻到车票另一面，同一位置会出现不同街区。时间充裕，列车会等你。</p><p>点地面走动，点人物、路标或物件靠近调查。按 B 或点「逛」进入当地街区。WASD 或点击地面自由走动，靠近居民参加活动。按 J 看风俗册，B 回月台。月台两端可以步行换站。上层取印版，下层接通墨路。校印七份后加快移动。点左上的目标可自动前往。</p><p>← → 或 A D 移动　·　Shift 快跑<br>E 调查　·　G 前往目标　·　M 乘车<br>W / S 换层　·　J 手账　·　H 全景<br>Esc 菜单　·　早班后点站内路线可自动调查</p><p>列车途中点击或按空格切换上下轨。集满 12 颗星火，点亮随行小灯。背包里的装备自动生效。</p><small>进度保存在本机浏览器。通关后可继续探索。</small></article>'+btn('close','知道了','primary'));
}
function menu(){
 panel('menu','旅途小憩','<article>'+W[p.id].name+'　·　'+R.chapter(p)+'<p>到访 '+p.visited.length+' / 21　　星火 '+p.sparks+'　　行车 '+p.miles+' 次</p></article><div class="rows">'+
 btn('close','继续探索','primary')+btn('guide','旅行指南')+btn('quiet','赏景模式　H')+btn('sound','提示音　'+(sound?'开':'关'))+btn('fast','乘车方式　'+(p.fast?'直达':'换轨拾星'))+btn('home','保存并返回标题')+'</div>');
}
function goalText(g){
 if(p.step<4)return ['去柜台找莳婆','调查长椅下的童鞋','请树下的祈验鞋','把鞋还给莳婆'][p.step];
 return (p.id!==g.id?W[g.id].name+' · ':'')+({signal:'接通信号机',item:'找'+W[g.id].item,finish:'扳动道岔',plate:'上层取印版',press:'下层校印'}[g.key]||'拜访'+g.label);
}
function refresh(){
 const g=R.goal(p),s=W[p.id];
 $('#place').innerHTML=ico('pin')+'<b>'+s.name+'</b><small>'+s.area+'</small>';
 $('#task').innerHTML=ico('way')+goalText(g)+'<kbd>G</kbd>';
 const other=R.reverse[p.id];
 $('#tools').innerHTML=(p.step===4&&other!=null?btn('flip','翻票　F','turn','title="翻至'+(R.lock(p,other)?'未知站台':W[other].name)+'"'):'')+'<span class="lit" title="信号进度">'+ico('star')+p.live.length+' / 6</span>'+[['map','train','线路','M'],['log','book','手账','J'],['menu','menu','菜单','Esc']].map(([a,b,t,k])=>btn(a,ico(b)+'<span>'+t+'</span>','','title="'+t+' '+k+'" aria-label="'+t+'"')).join('');
 const floorNames=[Proofs.floor(p.id,0),'月台',Proofs.floor(p.id,2)];
 $('#lift').innerHTML=btn('borough','<em>逛</em><span>'+Boroughs.rows[p.id].name+'</span>','wander','title="进入街区 B" aria-label="进入街区"')+(p.step!==4?'':floorNames.map((n,j)=>btn('level-'+j,'<em>'+['上','站','下'][j]+'</em><span>'+n+'</span>',j===p.level?'here':'','title="'+n+'" aria-label="'+n+'"')).join(''));
 const route=R.points(p).filter(q=>q.floor===p.level);
 $('#track').innerHTML=route.map(q=>btn('goto-'+q.key,({edge0:'‹',edge1:'›',talk:'人',signal:'灯',fix:'祈',plate:'版',press:'印',item:'箱',finish:'岔',shoe:'鞋',rail:'车'})[q.key],g.id===q.id&&g.key===q.key?'gold':q.done?'done':'','style="left:'+q.x*100+'%" title="'+q.label+'" aria-label="'+q.label+'"')).join('')+'<i></i>';
 changed=false;
}
function flip(){
 if(p.step<4)return toast('先完成杏灯站的早班');
 const id=R.reverse[p.id];
 if(id===null)return toast('水印本身没有背面');
 if(R.lock(p,id))return toast(R.lock(p,id));
 const x=1-p.x,stamp=R.imprint(p),front=p.id;
 arrive(id,x,p.level);ping(640,.24);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
 $('#world').animate([{transform:'scaleX(.05)',filter:'brightness(2.5)'},{transform:'scaleX(1)',filter:'none'}],{duration:360,easing:'ease-out'});
 if(stamp){
   R.add(p.favors,front);R.add(p.items,id);save();
   return say([[-1,Story.notes[front-1],'透印来信 · '+W[front].name],[-1,W[id].lore,'收录 · '+W[id].item]]);
 }
 toast('翻票　·　'+W[id].name+'　／　'+W[id].area);
}
function level(n){
 if(p.step!==4||n===p.level||n<0||n>2)return;
 auto=null;markers=[];near=null;p.level=n;save();ping(n===0?740:360,.19);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('#world').animate([{opacity:.4},{opacity:1}],{duration:280});
}
function approach(q){
 if(!q)return;
 level(q.floor);
 const a=Paint.cam;
 const gap=(q.actor==null&&q.key!=='plate'&&q.key!=='press')||!a||a.id!==p.id?0:a.size*.53/a.sw;
 auto={x:q.x+(p.x<q.x?-gap:gap),key:q.key};
}
function pin(id,key){p.target={id,key};save();play();go()}
function go(){
 const g=R.goal(p);
 if(g.id!==p.id){if(R.reverse[p.id]===g.id){flip();approach(g)}else map(g.id);return}
 approach(g);
}
function arrive(id,x=.433,floor=1){
 if(mode==='ride'){p.sparks+=ride.total;p.miles++;if(ride.total)toast('到达'+W[id].name+'　✦　星火 +'+ride.total+(p.sparks>=12&&p.sparks-ride.total<12?'　随行灯点亮':''))}
 if(R.arrive(p,id,x,floor)){face=1;save();play();markers=[];near=null}
}
function use(q){
 if(!q||mode!=='play')return;
 auto=null;
 if((q.actor!=null||['plate','press'].includes(q.key))&&Paint.cam){const side=p.x<q.x?-1:1;p.x=q.x+side*Paint.cam.size*.5/Paint.cam.sw;face=-side}
 if(p.target?.id===p.id&&p.target.key===q.key){p.target=null;save()}
 const k=q.key,i=p.id,s=W[i];
 if(k.startsWith('edge')){
   const j=World.neighbors[i][Number(k.at(-1))],why=R.lock(p,j);
   if(why)return toast(why);
   return arrive(j,k==='edge0'?.906:.094);
 }
 if(k==='plate'||k==='press')return edition.use(k);
 if(k==='rail')return map();
 if(k==='item'){
   R.add(p.items,i);save();ping(920,.36);
   return say([[-1,s.lore,'收录 · '+s.item]]);
 }
 Story.talk(p,k,{say,save,signal,toast});
}
function signal(){puzzle={v:R.board(p.id),tip:-1};drawSignal()}
function drawSignal(){
 const i=p.id,v=puzzle.v;
 panel('signal','信号调度 · '+W[i].name,'<article>点亮全部六盏灯。每次按下会翻转'+['本灯及相邻的上下左右灯。','本灯、中心对面的灯及编号下一盏灯（重复只算一次）。','同一行及同一列的灯。'][(i-1)%3]+'</article><div class="lamps">'+
 Array.from({length:6},(_,k)=>btn('lamp-'+k,'<i></i>'+num(k+1),(v&(1<<k)?'on ':'')+(k===puzzle.tip?'hint':''))).join('')+'</div><div class="bar">'+btn('hint','提示一步')+btn('again','复位')+btn('solve','委托调度')+'</div>');
}
function punch(k){
 puzzle.tip=-1;puzzle.v=R.punch(p.id,puzzle.v,k);ping(360+k*80,.2);
 if(puzzle.v!==63)return drawSignal();
 R.add(p.live,p.id);save();ping(1020,.44);Story.echo(p,{say});
}
const artStyle=s=>'background-image:url(assets/maps/'+num(s.id)+'-view.webp);background-size:cover;background-position:center';
const groups=[[0,1,2,3,4,5,6],[11,13,14,15,16,17,18],[12,19,20,7,8,9,10]];
function map(id=p.id){
 selected=id;
 const list=groups.map((group,j)=>'<div class="route"><h3>'+['正票干线','背票支线','天门环线'][j]+'</h3>'+group.map(i=>{
   const hidden=i>=8&&i<=10&&R.lock(p,i);
   return btn('station-'+i,'<i></i>'+(hidden?'未明站台':W[i].name)+'<small>'+(p.id===i?'此处':p.live.includes(i)?'✦':p.visited.includes(i)?'✓':'')+'</small>',(p.visited.includes(i)?'visited ':'')+(i===id?'selected':''));
 }).join('')+'</div>').join('');
 const s=W[id],why=R.lock(p,id);
 panel('map','双面铁道图','<div class="mapbox"><div class="routes">'+list+'</div><aside>'+
 (why?'<div class="unknown">✧</div>':'<div class="photo" style="'+artStyle(s)+'"></div>')+
 '<h3>'+(why?'线路未通':s.name)+'</h3><p>'+(why||s.area+'　·　'+(p.items.includes(id)?s.item:'尚有行李')+(id>0&&id<7?(p.live.includes(id)?'　已接通':'　信号中断'):''))+'</p>'+
 (why?'':id===p.id?btn('close','回到站台','primary'):btn('depart','乘车前往','primary')+btn('jump','直达','plain'))+'</aside></div><footer><small>已到访 '+p.visited.length+' / 21　　✦ '+p.live.length+' / 6</small>'+btn('atlas','8K 风物图志　↗','plain')+'</footer>','wide');
}
function atlas(){
 panel('atlas','双面风物图志','<div id="scroll"><canvas width="8192" height="4608" aria-label="点击插图选站"></canvas></div><footer>'+btn('minus','－')+'<span id="zoom"></span>'+btn('plus','＋')+btn('close','返回线路')+'</footer>','wide');
 const a=$('#scroll canvas'),c=a.getContext('2d');
 let zoom=1;
 const scale=()=>{a.style.width=zoom*100+'%';$('#zoom').textContent=Math.round(zoom*100)+'%'};
 scale();$('[data-do="plus"]').onclick=()=>{zoom=Math.min(12,zoom*1.6);scale()};
 $('[data-do="minus"]').onclick=()=>{zoom=Math.max(1,zoom/1.6);scale()};
 c.fillStyle='#0f2a2a';c.fillRect(0,0,8192,4608);
 W.forEach(s=>{
  const x=64+(s.id%3)*2704,y=34+Math.floor(s.id/3)*652;
  function paint(){
   if(!a.isConnected)return;
   c.fillStyle='#ffe1a2';c.fillRect(x,y,2656,614);c.fillStyle='#163433';c.fillRect(x+5,y+5,2646,604);
   const hidden=R.lock(p,s.id);
   if(!hidden){
    const img=Paint.art('map-'+s.id);
    if(!img.naturalWidth){img.addEventListener('load',paint,{once:true});return}
    c.imageSmoothingEnabled=false;
    c.drawImage(img,x+16,y+16,1746,582);
   }
   c.fillStyle='#ffe1a2';c.font='bold 98px serif';c.fillText(hidden?'未明站台':s.name,x+1840,y+285);
   c.font='52px serif';c.fillText(hidden?'◇ ◇ ◇':s.area,x+1840,y+406);
  }
  paint();
 });
 a.onclick=e=>{
  const b=a.getBoundingClientRect(),col=Math.floor((e.clientX-b.left)*3/b.width),row=Math.floor((e.clientY-b.top)*7/b.height);
  a.width=1;map(row*3+col);
 };
}
function depart(){
 if(R.lock(p,selected)||selected===p.id)return;
 if(p.fast)return arrive(selected);
 Paint.art('cover');Paint.warm(selected);
 ride={t:0,id:selected,lane:1,pos:1,total:0,stars:R.pattern(p.id,selected)};
 show('ride','<section><strong>开往　'+W[selected].name+'</strong><span id="count">✦ 0 / 10</span>'+btn('skip','直达　›')+'</section>'+btn('swap','切换轨道　·　空格','primary'));
}
function rolling(dt){
 const r=ride;r.t+=dt;r.pos+=(r.lane-r.pos)*Math.min(1,dt*18);
 for(const a of r.stars)if(a.hit===null&&r.t>=a.at){
   a.hit=Math.abs(r.pos-a.lane)<(p.items.includes(12)?.88:.51);
   if(a.hit){r.total++;ping(800,.13);$('#count').textContent='✦ '+r.total+' / 10'}
 }
 Paint.travel(r);if(r.t>=10)arrive(r.id);
}
function log(which='task'){
 tab=which;
 const g=R.goal(p),section=(heading,words,action='')=>'<section><h3>'+heading+'</h3><p>'+words+'</p>'+action+'</section>';
 let html='';
 if(which==='case')html=edition.journal(section);
 else if(which==='task'){
   html=section(R.chapter(p)+'　·　'+goalText(g),p.step<4?'给一只童鞋找主人。':'六城信号 '+p.live.length+' / 6　·　出工书 '+Object.keys(p.deeds).length+' / 6　·　星火 '+p.sparks,btn('go','追踪目标')+(p.target?btn('clear','取消追踪'):''));
   if(p.step===4)html+=World.towns.map(t=>{
    const i=t.home,done=p.deeds[i]!=null,live=p.live.includes(i),found=p.items.includes(t.side);
    const base=!live?i:found?i:t.side,key=!live&&p.met.includes(i)?'signal':live&&!found?'item':'talk';
    return section(W[i].name+' · '+t.title,done?t.replies[p.deeds[i]]:!live?'接通信号，听见对面的回声。':found?'带着'+W[t.side].item+'去见'+t.name:'去'+W[t.side].name+'找'+W[t.side].item,done?'✦ 已出工':btn('pin-'+base+'-'+key,'追踪'));
   }).join('');
 }else if(which==='bag'){
   html=p.items.map(i=>section(W[i].item+'　·　'+W[i].name,W[i].lore)).join('')||'<p>还没有收录行李。早班结束后，在站台寻找发光的箱子。</p>';
 }else{
   html=section('透印来信　'+p.favors.length+' / 6','点亮一座城的信号机，站在灯下按 F 翻票。信纸藏在与背面行李重叠的地方。')+p.favors.map(i=>section(W[i].name,Story.notes[i-1])).join('')+section('时刻表外','先去第零车厢找检修灯，接通两城后查看天门环线。沿着钥匙与留声机的线索寻找背面的乘客。')+
   [8,9,10].map(i=>section(R.lock(p,i)?'未明站台':W[i].name,R.lock(p,i)||(p.secrets.includes(i)?'已聆听回声':'拜访这里的居民，调查行李。'))).join('')+
   section('终章　'+p.endings.length+' / 4',Story.endings.map((name,i)=>p.endings.includes(i)?name:'◇ 未抵达').join('　')+'<br>架桥需六份出工书、暮钟栈道的返程钳和初生野的回声。第四种终章需要签发七卷校样。');
 }
 panel('log','失物手账','<div class="bar">'+[['task','委托'],['bag','行李 '+p.items.length],['secret','秘闻'],['case','校样']].map(([k,t])=>btn('tab-'+k,t,k===tab?'selected':'')).join('')+'</div><div class="entries">'+html+'</div>');
}
function action(act){
 const [a,k,m]=act.split('-');const i=Number(k);
 if(!['plus','minus'].includes(a))ping();
 if(mode==='scenic')return lens.command(a);
 switch(a){
 case 'borough':return walk.enter();
 case 'leave':return walk.leave();
 case 'walk':return walk.aim(k);
 case 'album':return walk.album();
 case 'alley':return walk.cross(i);
 case 'fair':return fair.act(i);
 case 'restart':return fair.start();
 case 'pipe':case 'print':case 'reprint':case 'align':case 'rule':return edition.command(a,i);
 case 'goto':return approach(R.find(p,p.id,k));
 case 'level':return level(i);
 case 'start':return begin();
 case 'reset':return panel('reset','重新启程','<article>新旅程会覆盖本机的现有存档。</article><div class="bar">'+btn('close','取消')+btn('new','确认覆盖')+'</div>');
 case 'new':return begin(true);
 case 'guide':return guide();
 case 'close':return close();
 case 'home':save();return home();
 case 'sound':sound=!sound;try{localStorage.setItem(storage+'.sound',sound?'1':'0')}catch{}return menu();
 case 'fast':p.fast=!p.fast;save();return menu();
 case 'menu':return menu();
 case 'quiet':play();mode='scenic';hud.hidden=true;$('#toast').hidden=true;return lens.open();
 case 'next':return next();
 case 'choice':{const fn=dialogue.choices[i][1];play();return fn()}
 case 'go':play();return go();
 case 'pin':return pin(i,m);
 case 'clear':p.target=null;save();return log();
 case 'use':return R.imprint(p)?flip():near?use(near):go();
 case 'flip':return flip();
 case 'point':if(markers[i])approach(markers[i]);return;
 case 'map':return map();
 case 'station':return map(i);
 case 'depart':return depart();
 case 'jump':case 'skip':return arrive(a==='skip'?ride.id:selected);
 case 'swap':ride.lane^=1;return;
 case 'log':return log();
 case 'tab':return log(k);
 case 'atlas':return atlas();
 case 'lamp':return punch(i);
 case 'hint':puzzle.tip=R.solution(p.id,puzzle.v)[0];return drawSignal();
 case 'again':return signal();
 case 'solve':for(const j of R.solution(p.id,puzzle.v))punch(j);return;
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');
 if(b){action(b.dataset.do);return}
 if(mode==='talk')return next();
 if(mode==='ride')return action('swap');
 if(mode==='walk')return walk.click(e.clientX,e.clientY);
 if(mode==='scenic')return;
 if(mode!=='play'||e.target.id!=='world'||!Paint.cam)return;
 const {left,scale,sw,foot,top}=Paint.cam;
 const q=markers.find(q=>Math.abs(q.px-e.clientX)<30&&e.clientY>=q.py-24&&e.clientY<(foot-top)*scale+25);
 if(q)approach(q);else auto={x:Paint.clamp((left+e.clientX/scale)/sw,.028,.972)};
});
document.addEventListener('pointerdown',e=>{
 const b=e.target.closest('[data-dir]');if(b){auto=null;hold=Number(b.dataset.dir);b.setPointerCapture(e.pointerId)}
});
for(const ev of ['pointerup','pointercancel'])addEventListener(ev,()=>hold=0);
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 const k=e.key.toLowerCase();if([' ','enter','arrowleft','arrowright'].includes(k))e.preventDefault();
 if(e.repeat)return;
 const confirm=[' ','enter','e'].includes(k);
 if(mode==='title'){if(confirm)begin();return}
 if(mode==='walk')return walk.key(k);
 if(mode==='fair'&&k!=='escape')return fair.key(k);
 if(mode==='album'&&k==='j')return close();
 if(mode==='talk'){if(confirm)next();else if(dialogue.j===dialogue.lines.length-1&&dialogue.choices?.[+k-1])action('choice-'+(+k-1));return}
 if(mode==='scenic')return lens.command(k==='+'||k==='='?'plus':k==='-'?'minus':'back');
 if(mode==='map'&&k==='m')return close();
 if(k==='escape')return mode==='play'?menu():close();
 if(mode==='ride'){if(confirm||['arrowup','arrowdown'].includes(k))action('swap');return}
 if(mode==='log'&&k==='j')return close();
 if(mode!=='play')return;
 if(k==='b')return walk.enter();
 if(['w','s','arrowup','arrowdown'].includes(k))return level(p.level+(['w','arrowup'].includes(k)?-1:1));
 keys.add(k);
 if(['d','a','arrowleft','arrowright'].includes(k))auto=null;
 if(confirm)action('use');
 else if(['m','j','g','h','f'].includes(k))action({m:'map',j:'log',g:'go',h:'quiet',f:'flip'}[k]);
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('blur',()=>{keys.clear();hold=0;if(p&&title.hidden)save()});
addEventListener('pagehide',()=>{if(p&&title.hidden)save()});
function labels(){
 const root=$('#labels'),pos=Paint.cam;
 $('#track i').style.left=(p.x*100)+'%';
 near=markers.filter(q=>Math.abs(q.x-p.x)*pos.sw<pos.size*.58).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
 const text=R.imprint(p)?btn('flip','<kbd>F</kbd> 翻票读信'):near?btn('use','<kbd>E</kbd> '+near.label):'';
 if($('#near').dataset.view!==text){$('#near').dataset.view=text;$('#near').innerHTML=text}
 const html=markers.map((q,j)=>{
   if(q.px<0||q.px>innerWidth||q===near||Math.abs(q.x-p.x)*pos.sw<pos.size*.52)return '';
   const small=!q.focus&&q.actor==null&&!q.key.startsWith('edge')&&q.floor===1;
   if(small&&q.done)return '';
   const txt=q.key.startsWith('edge')?(q.key==='edge1'?'❯':'❮'):small?['item','shoe'].includes(q.key)?'✧':q.key==='rail'?ico('train'):'⚡':q.label;
   return btn('point-'+j,txt,(q.focus?'target ':'')+(small?'tiny':''),'style="left:'+Math.round(Paint.clamp(q.px,small?21:45,innerWidth-(small?21:45)))+'px;top:'+Math.round(q.py-9)+'px"');
 }).join('');
 if(root.dataset.view!==html){root.dataset.view=html;root.innerHTML=html}
}
function frame(now){
 const dt=Paint.clamp((now-last)/1000,0,.05);last=now;
 if(mode==='ride')rolling(dt);
 else if(title.hidden&&p.street){walk.tick(dt,now*.001,mode==='walk');if(mode==='fair')fair.tick(dt)}
 else if(title.hidden&&!['atlas','map','log','guide','menu'].includes(mode)){
   let dir=0;
   if(mode==='play'){
     dir=hold||Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
     const speed=(auto ? .219 : hold||keys.has('shift') ? .118 : .069)*(p.items.includes(11)?1.3:1)*(p.records.length>=7?1.2:1);
     if(auto){
       dir=Math.sign(auto.x-p.x);
       if(Math.abs(auto.x-p.x)<=speed*dt+.002){
         const dest=auto;auto=null;p.x=dest.x;dir=0;
         if(dest.key){const q=R.find(p,p.id,dest.key);if(q)face=q.x<p.x?-1:1;use(q)}
       }
     }
     if(dir){face=dir;stride+=dt*Math.min(1.75,speed*13);p.x=Paint.clamp(p.x+dir*dt*speed,.028,.972)}
   }
   markers=Paint.scene(p,now*.001,face,!!dir,stride,mode==='scenic');
   if(mode==='play'){if(changed)refresh();labels()}
 }
 requestAnimationFrame(frame);
}
home();if(!saved?.street)Paint.warm(saved?.id||0);requestAnimationFrame(frame);
})();
