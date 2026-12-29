'use strict';
(()=>{
const $=id=>document.getElementById(id), C=Course, P=Post, sound=Wind();
const {sin,cos,abs,PI}=Math, key='saltWake.v1',pad=n=>String(n).padStart(2,'0');
const num=n=>String(Math.round(n*180/PI+360)%360).padStart(3,'0')+'°';
const btn=(a,t,style='')=>'<button data-act="'+a+'" class="'+style+'">'+t+'</button>';
const line=(...b)=>'<div class="row">'+b.join('')+'</div>';
const list=a=>'<div class="list">'+a.join('')+'</div>';
const header=(a,b)=>'<div class="eyebrow">'+a+'</div><h2>'+b+'</h2>';
const main=(a,t)=>btn(a,t,'main');
let s,v,c,world,goal,near,menu='',board,tide=null,step=0,focus=-1,centers=[],timer,going=false;
let rescue=false,beep=0;
let keys={},drag=null,look={yaw:0,pitch:0},stamp=0,prev=0,flash=0,loading=false;
let opts={hq:true,still:false,mute:false};
function read(k){try{return localStorage.getItem(k)}catch{return null}}
try{Object.assign(opts,JSON.parse(read(key+'.settings')))}catch{}
let saved=C.load(read(key));
function save(){
 if(!s)return;
 saved=JSON.parse(JSON.stringify(s));
 try{localStorage.setItem(key,JSON.stringify(s))}catch{toast('浏览器未允许存档，本次进度仅保留至关闭页面。')}
}
function toast(msg){
 $('toast').textContent=msg;$('toast').hidden=false;clearTimeout(timer);
 timer=setTimeout(()=>$('toast').hidden=true,3000)
}
function panel(name,html,wide=false,close=true){
 const previous=menu;$('toast').hidden=true;menu=name;keys={};drag=null;$('hud').hidden=true;
 $('overlay').hidden=false;$('sheet').className=wide?'wide':'';
 const scroll=previous==='lock'&&name==='lock'?$('sheet').scrollTop:0;
 $('sheet').innerHTML=(close?btn('close','×','close'):'')+html;$('sheet').scrollTop=scroll;
 if(v)sound.tick(v,false,false)
}
function resume(){
 menu='';$('overlay').hidden=true;$('hud').hidden=false;
 $('scope').hidden=tide===null;$('strip').hidden=tide!==null;$('hud').classList.toggle('wet',tide!==null);
 $('mission').innerHTML=tide===null?'<small>航区 '+pad(s.n+1)+'　/　'+s.answers.slice(s.n*3,s.n*3+3).filter(x=>x!==null).length+' 封已送达</small><b>'+P.areas[s.n][0]+'</b>':'<small>回潮镜　/　'+pad(tide+1)+'</small><b>'+P.letters[tide][1]+'</b>';
 $('actions').innerHTML=tide===null?btn('map','航图 <kbd>M</kbd>')+btn('book','邮袋 <kbd>J</kbd>')+btn('pause','Ⅱ'):btn('hint','提示')+btn('land','离镜');
 $('tips').innerHTML=tide!==null?'拖动或方向键瞄准　 ·　 点击旧影或按空格盖印　 ·　 H 提示':'<span><kbd>W</kbd> 行驶</span><span><kbd>A</kbd> <kbd>D</kbd> 转向</span><span><kbd>空格</kbd> 刹车</span><span><kbd>F</kbd> 巡航</span>';
 $('use').textContent='';$('readout').hidden=$('status').hidden=tide!==null;$('markers').innerHTML='';
 prev=performance.now();refresh(0)
}
function home(){
 going=false;menu='home';$('home').hidden=false;$('hud').hidden=$('overlay').hidden=true;
 $('launch').innerHTML=(saved?main('continue','继续邮路 <span>→</span>')+btn('restart','新旅程'):main('new','启程 <span>→</span>'))+btn('help','驾驶手册')+btn('settings','设置');
 if(v)sound.tick(v,false,false)
}
function enter(n,brief){
 s.n=n;rescue=false;beep=flash=0;v=C.vehicle();c=C.chart(n);tide=null;resetLook();near=null;
 world.build(c);goal=C.next(s,c);board=null;save();resume();
 if(brief)intro()
}
async function start(fresh){
 if(loading)return;
 loading=true;
 try{
  sound.init();sound.mute(opts.mute);
  $('launch').textContent='正在装配帆车…';
  await Promise.all([$('atlas').decode(),$('sky').decode()]);
  if(!world)world=Landscape($('view'));
  world.resize(opts.hq);s=fresh?C.fresh():structuredClone(saved);
  $('home').hidden=true;going=true;enter(s.n,fresh)
 }catch(e){
  console.error(e);home();toast('三维场景启动失败，请使用开启硬件加速的现代浏览器打开 index.html。')
 }finally{loading=false}
}
function intro(){
 const a=P.areas[s.n];
 panel('intro',header('航区 '+pad(s.n+1)+'　 /　 '+a[1],a[0])+'<p class="prose">'+a[2]+'</p><p>'+a[3]+'</p><p>'+(s.n?'本区三封信可按任意顺序投递。':'按住 W 或点按 F 巡航，A / D 转向。驶近橙色菱标，按 E 唤起回潮镜。要在海面上找出信中描述的旧影。')+'</p>'+line(main('close','升帆出发　→'),btn('map','查看航图')),false,false)
}
function pause(){
 panel('pause',header('航程暂停　 /　 '+s.km.toFixed(1)+' KM',P.areas[s.n][0])+line(main('close','继续'),btn('help','驾驶手册'),btn('settings','设置'))+line(btn('reset','返回出发点'),btn('photo','保存实景'),btn('home','保存并退出')))
}
function settings(){
 panel('settings',header('S A L T W A K E','设置')+list([btn('hq','渲染质量 <span>'+(opts.hq?'精细 · 实时阴影':'流畅')+'</span>'),btn('still','行驶晃动 <span>'+(opts.still?'关闭':'开启')+'</span>'),btn('mute','风声与提示音 <span>'+(opts.mute?'关闭':'开启')+'</span>')])+line(main('close','完成')))
}
function help(){
 panel('help',header('帆车 041　 /　 驾驶手册','写给新邮差')+
 '<p><b>穿越盐原</b>　W 前进，S 倒车，A / D 转向，空格刹车。F 保持油门，Shift 消耗蓄风冲刺。顺风时跑得快，蓄风也回得快。中间的铜表指向顺风方向。拖动看四周，R 回正。</p>'+
 '<p><b>投递</b>　M 打开航图并选定目的地。靠近地标按 E 进入回潮镜，拖动视野或用方向键瞄准。按空格或点选信里提到的旧影，按顺序盖印。H 查看提示。最后选择回信，左边寄给海，右边寄给岸。</p>'+
 '<p><b>支线</b>　在航图选择风标，沿蓝旗依次跑完八道风标可永久提速，金旗邮筒藏有行车手记。三封信送完后按 E 接通水闸，开启下一航区。在航图重访已解锁地区。</p>'+
 '<p><b>搜救</b>　航图里可接收求救信号。原地转向让强度条达到峰值，再朝这个方向行驶。越过目标时强度会突然降低。靠近红烟，按 E 修复帆车。每救援一辆车，永久提高蓄风恢复速度。</p>'+
 '<p><b>快捷键</b>　J 查看邮袋，C 保存无界面实景，Esc 暂停。触屏可拖动观察，点按屏幕按键驾驶与投递。每隔数秒自动保存，回潮和风标计时从头重试。</p>'+line(main('close','知道了')))
}
function travel(n){
 if(n<0||n>Math.min(5,s.locks))return;
 C.reset(s);enter(n,true)
}
function map(){
 const points=[...c.sites,c.note,c.gates[v.gate]];
 function xy(o){return [210+o.x*.144,210-o.z*.144]}
 function dot(a,r,color){const [x,y]=xy(a);return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>'}
 const [x,y]=xy(s),pt=o=>xy(o).join(',');
 const svg='<svg id="chart" viewBox="0 0 420 420" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M36 0H0V36" fill="none" stroke="#ffffff29"/></pattern></defs><rect width="420" height="420" fill="url(#grid)"/>'+
 c.pits.map(a=>dot(a,a.r*.144,'#be805c70')).join('')+c.rocks.map(a=>dot(a,1.35,'#cabf9a60')).join('')+
 C.storms(s.n,v.time).map(o=>dot(o,20,'#ffffff38')).join('')+
 '<polyline points="'+c.gates.map(pt).join(' ')+'" fill="none" stroke="#6cdedc88" stroke-dasharray="3 6"/>'+c.gates.map(o=>dot(o,3,'#7bc8c4')).join('')+
 (goal&&!rescue?'<polyline points="'+pt(s)+' '+pt(goal)+'" stroke="#ffcc86" fill="none" stroke-dasharray="5 3"/>':'')+
 points.map((o,i)=>{let [a,b]=xy(o);return dot(o,10,i===4?'#7de7eb':o===goal?'#ffb561':'#e0dbc6')+'<text x="'+a+'" y="'+(b+4)+'" font-size="12" text-anchor="middle">'+(i<3?i+1:i===3?'✦':'旗')+'</text>'}).join('')+
 '<path d="M0 -10L7 8L0 5L-7 8Z" fill="white" stroke="#081e22" transform="translate('+x+' '+y+') rotate('+s.h*180/PI+')"/><text x="14" y="23" fill="#efd794" font-size="13">↑ N</text></svg>';
 panel('map','<div class="map"><div>'+svg+'<small>每格 250 米　 ·　 褐色流沙　 ·　 白色盐尘</small></div><div>'+header('航图　 /　 '+pad(s.n+1),P.areas[s.n][0])+
 list(points.map((o,i)=>btn('pin'+i,(i<3?(i+1)+'　':i===3?'✦　':'⚑　参加')+o.name+'<small>'+((i===3?s.notes[s.n]:i<3&&s.answers[o.id]!==null)?'已收录':Math.round(C.dist(s,o))+' m')+'</small>',o===goal?'active':'')))+
 line(s.rescued[s.n]?btn('rescues','获救记录'):btn('radio',rescue?'结束搜救':'接收求救信号'),btn('routes','切换航区'),C.done(s)?btn('lock',s.n<5?'前往下一站':'最终水闸'):'')+'</div></div>',true)
}
function routes(){
 panel('routes',header('旧海图　 /　 航区','重走邮路')+list(P.areas.map((a,i)=>i<=s.locks?btn('go'+i,pad(i+1)+'　'+a[0]+'<small>'+(s.notes[i]?'手记 ✓　':'')+(s.times[i]?s.times[i].toFixed(1)+' 秒':'')+'</small>'):'<small>　'+pad(i+1)+'　尚未开放</small>'))+'<p>切换航区会回到当地出发点，保留信件、手记、救援记录和最佳成绩。</p>'+line(btn('map','返回航图')))
}
function book(){
 const n=s.answers.filter(x=>x!==null).length,j=s.answers.filter(x=>x===0).length;
 panel('book',header('邮袋　 /　 '+pad(n)+' OF 18','海 '+j+'　·　岸 '+(n-j))+
 '<p>航程 '+s.km.toFixed(1)+' km　 /　 风标赛 '+s.times.filter(Boolean).length+' / 6　 /　 手记 '+s.notes.filter(Boolean).length+' / 6</p>'+
 line(btn('notes','行车手记'),btn('rescues','获救记录'),btn('routes','航区记录'),s.locks===6?main('final','重读结局'):'')+
 list(P.letters.slice(0,(s.locks+1)*3).map((a,i)=>btn('mail'+i,pad(i+1)+'　'+a[1]+'　·　'+a[2]+'<small>'+(['海','岸'][s.answers[i]]||'待送')+'</small>'))))
}
function readMail(i){
 const a=P.letters[i],sent=s.answers[i]!==null;
 panel('read',header('信件 '+pad(i+1)+'　/　'+a[1],a[2])+'<div class="letter">'+(sent?a[5]:a[3])+'</div><p>'+(sent?'我的回信　·　'+a[6+s.answers[i]]:'进入回潮镜，按顺序寻找信中的旧影。')+'</p>'+line(btn('book','返回邮袋'),!sent&&Math.floor(i/3)===s.n?main('pin'+i%3,'标记目的地'):''))
}
function notes(){
 panel('notes',header('父亲的行车手记','纸上的水路')+P.scraps.map((t,i)=>'<h3>'+pad(i+1)+'　'+P.areas[i][0]+'</h3><p>'+(s.notes[i]?t:'尚未找到此处的金旗邮筒。')+'</p>').join('')+line(btn('book','返回邮袋')))
}
function resetLook(){look={yaw:0,pitch:0}}
function land(){
 tide=null;resetLook();step=0;focus=-1;centers=[];resume()
}
function use(){
 if(tide!==null)return seal(focus);
 if(!near){if(C.done(s)&&!rescue)lock();return}
 v.v=0;v.auto=false;
 if(near===c.lost){
  s.rescued[s.n]=true;rescue=false;save();sound.ping(805);goal=v.racing?c.gates[v.gate]:C.next(s,c);
  const [name,story]=P.rescue[s.n];
  panel('rescued',header('搜救完成　 /　 回风阀已改良',name)+'<div class="letter">'+story+'</div><p>你们交换了零件，蓄风恢复速度永久提升。</p>'+line(main('close','重回邮路')));return
 }
 if(near===c.note){
  s.notes[s.n]=true;save();sound.ping();if(goal===near)goal=C.next(s,c);
  panel('scrap',header('旧邮筒　 /　 '+pad(s.n+1),'行车手记')+'<div class="letter">'+P.scraps[s.n]+'</div>'+line(main('close','收进邮袋')));return
 }
 tide=near.id;step=0;resetLook();sound.ping(430);resume()
}
function seal(i){
 if(tide===null||menu)return;
 const a=P.letters[tide];
 if(i<0){toast('对准旧影，或直接点击它');return}
 if(i!==a[4][step]){
  sound.ping(136);toast('这是'+P.names[i]+'，再读一次线索。已盖的印记会保留。');return
 }
 clearTimeout(timer);$('toast').hidden=true;sound.ping(880);
 if(++step===a[4].length){
  panel('letter',header('蜃海来信　 /　 '+pad(tide+1),'致'+a[2])+'<div class="letter">'+a[5]+'</div><small>选择回信　 ·　 累计倾向将决定海岸的命运</small>'+line(main('reply0','海　·　'+a[6]),btn('reply1','岸　·　'+a[7])),false,false)
 }else toast('已盖印　·　'+P.names[i])
}
function deliver(i){
 s.answers[tide]=i;save();goal=v.racing?c.gates[v.gate]:C.next(s,c);land();sound.ping(570);
 if(C.done(s))panel('sent',header('本区投递完成','三枚邮戳')+'<p>水闸现在可以通电。你也可以留下寻找行车手记，或参加蓝旗风标赛。</p>'+line(main('lock','前往水闸'),btn('close','继续探索')));
 else toast('回信已投递　·　下一站 '+goal.name)
}
function lock(){
 if(!C.done(s))return;
 if(s.locks>s.n)return s.n===5?finale():travel(s.n+1);
 if(!board)board=C.board(s.n);
 const b=board,f=C.flow(b),tiles=b.tiles.map((m,i)=>{
  let path='';
  for(let j=0;j<4;j++)if(m&(1<<j))path+='M25 25L'+[25,50,25,0][j]+' '+[0,25,50,25][j];
  return btn('tile'+i,'<svg viewBox="0 0 50 50"><path d="'+path+'" stroke="currentColor" stroke-linecap="round" stroke-width="6" fill="none"/><circle cx="25" cy="25" r="6" fill="currentColor"/></svg>'+(i===0?'<b style="right:104%">入 →</b>':i===b.out?'<b style="top:100%">↓ 出</b>':''),f.wet.has(i)?'flow':'')
 }).join('');
 panel('lock',header('闸门 '+pad(s.n+1)+'　 /　 西风水利署','引潮管线')+'<p>点按方格顺时针旋转管道。将左侧进水口接到下方出口。金色管道已通水。</p><div class="grid" style="grid-template-columns:repeat('+b.size+',1fr)">'+tiles+'</div>'+line(f.solved?main('open','开启水闸　→'):btn('suggest','提示一格'),btn('close','稍后再来')))
}
function finale(){
 const n=C.vote(s);
 panel('final',header('第十八封回信　 /　 终章','给地下的海')+'<p class="prose">水闸另一端传来三声敲击。你把耳朵贴上去，也敲了三下。</p><p>十八次选择留下了「'+(n?'海':'岸')+'」的答复。'+(s.notes.every(Boolean)?'六页手记拼成河床图，你还可以拉下父亲的连杆。':'找齐六页手记后，还可以重访这里。')+'</p>'+line(main('end'+n,n?'开启全闸':'封存水闸'),s.notes.every(Boolean)?btn('end2','随月开合'):'',btn('routes','重访航区')))
}
function ending(i){
 s.ending=i;save();sound.ping(492);
 panel('ending',header('蜃海邮差　 /　 终章 '+pad(i+1),P.endings[i][0])+'<p class="prose">'+P.endings[i][1]+'</p><p>行驶 '+s.km.toFixed(1)+' 公里　 ·　 投递 18 封　 ·　 收录 '+s.notes.filter(Boolean).length+' 页手记</p>'+line(main('close','自由行驶'),btn('book','翻阅邮袋'),btn('home','返回标题')))
}

function photo(){
 const a=document.createElement('a');a.download='SALTWAKE-'+Date.now()+'.png';a.href=$('view').toDataURL();a.click()
}
function act(a){
 const n=Number(a.match(/\d+$/)?.[0]||0);
 if(!a)return;
 switch(a.replace(/\d+$/,'')){
 case 'new':return start(true);
 case 'restart':return panel('restart',header('新旅程','重新启程？')+'<p>现有航程、信件、手记与比赛成绩将被覆盖。</p>'+line(main('new','重新开始'),btn('close','取消')),false,false);
 case 'continue':return start(false);
 case 'close':if(menu==='letter')return;if(!going)return home();return resume();
 case 'pause':return pause();
 case 'settings':return settings();
 case 'help':return help();
 case 'hq':case 'mute':case 'still':
  opts[a]=!opts[a];try{localStorage.setItem(key+'.settings',JSON.stringify(opts))}catch{}
  world?.resize(opts.hq);sound.mute(opts.mute);return settings();
 case 'map':return map();
 case 'rescues':return panel('rescues',header('搜救记录　 /　 '+s.rescued.filter(Boolean).length+' OF 6','失联的帆车')+P.rescue.map(([a,b],i)=>'<h3>'+P.areas[i][0]+'　'+(s.rescued[i]?a:'')+'</h3><p>'+(s.rescued[i]?b:'尚未救援。到当地航图接收信号。')+'</p>').join('')+line(btn('book','返回邮袋')));
 case 'radio':
  rescue=!rescue;v.racing=false;v.gate=v.race=0;goal=C.next(s,c);v.auto=false;v.v=0;resetLook();resume();return;
 case 'pin':rescue=false;v.racing=n===4;if(!v.racing)v.gate=v.race=0;goal=[...c.sites,c.note,c.gates[v.gate]][n];resume();return toast('已标记　·　'+goal.name);
 case 'book':return book();
 case 'notes':return notes();
 case 'mail':return readMail(n);
 case 'routes':return routes();
 case 'go':return travel(n);
 case 'reset':C.reset(s);return enter(s.n,false);
 case 'use':return use();
 case 'land':return land();
 case 'hint':{
  const i=P.letters[tide][4][step],p=centers[i];if(!p.front)return toast(P.names[i]+'　'+(look.yaw>0?'向左看':'向右看'));
  return toast('第 '+(step+1)+' 枚　·　'+P.names[i]+'　'+(p.x<innerWidth*.4?'向左看':p.x>innerWidth*.6?'向右看':p.y<innerHeight*.4?'向上看':p.y>innerHeight*.6?'向下看':'就在眼前'))
 }
 case 'reply':return deliver(n);
 case 'lock':return lock();
 case 'tile':board.tiles[n]=C.rot(board.tiles[n]);sound.ping(275);return lock();
 case 'suggest':{
  const i=board.solution.findIndex((m,i)=>board.tiles[i]!==m);
  if(i>=0)board.tiles[i]=board.solution[i];lock();
  $('sheet').querySelector('[data-act="tile'+i+'"]')?.animate([{background:'#fff6d0'},{background:'transparent'}],600);return
 }
 case 'open':if(C.flow(board).solved){
  s.locks=s.n+1;save();sound.ping();return s.n===5?finale():travel(s.n+1)
 }return;
 case 'final':return finale();
 case 'end':return ending(n);
 case 'photo':return photo();
 case 'home':save();return home()
 }
}
const compass=Array.from({length:72},(_,i)=>{
 const span=document.createElement('span');
 span.textContent=i%9===0?['N','NE','E','SE','S','SW','W','NW'][i/9]:i%3===0?i*5:'';
 if(!span.textContent)span.style.top='13px';
 $('ticks').appendChild(span);return span
});
function set(id,html){if($(id)._last!==html||!$(id).innerHTML){$(id).innerHTML=html;$(id)._last=html}}
function find(x,y,r){
 let id=-1;
 centers.forEach((p,i)=>{
  const d=Math.hypot(p.x-x,p.y-y);
  if(p.front&&d<r){id=i;r=d}
 });
 return id
}
function display(){
 $('radio').hidden=!rescue||tide!==null;
 if(tide!==null){
  focus=find(innerWidth/2,innerHeight/2,innerHeight*.091);
  const a=P.letters[tide];
  set('riddle','<small>'+a[4].map((x,i)=>i<step?'◆ '+P.names[x]:'◇').join('　')+'</small><br>'+a[3]);
  set('focus',focus===-1?'':'<span>'+P.names[focus]+'</span>');
  set('use',focus<0?'':'盖印　<kbd>空格</kbd>');
  $('readout').textContent=$('status').textContent='';return
 }
 const theta=s.h+look.yaw;
 compass.forEach((o,i)=>{o.style.left=C.wrap(i*PI/36-theta)*240+'px'});
 near=c.sites.find(a=>C.dist(s,a)<=a.r&&s.answers[a.id]===null);
 if(!s.notes[s.n]&&C.dist(s,c.note)<c.note.r)near=c.note;
 if(!s.rescued[s.n]&&C.dist(s,c.lost)<31)near=c.lost;
 if(rescue){
  const a=C.radio(s,c),bars=Math.round(a.power/5);
  set('radio','求救频段　·　'+a.range+' m 以内　'+a.power+'%<br><b>'+'▮'.repeat(bars)+'·'.repeat(20-bars)+'</b><br>'+(a.d<31?'已发现失联帆车':a.d<260?'寻找红烟，靠近救援':a.power<5?'原地转向，接收信号':'朝信号最强的方向行驶'));
  if(v.time>beep&&a.power>0){sound.ping(280+a.power*4);beep=v.time+1.45-.012*a.power}
 }
 const target=near===c.lost||rescue?null:v.racing?goal:near||goal;
 if(target){
  const d=C.dist(s,target),p=world.project(target.x,target.type==='liner'?66:target.type?49:20,target.z);
  const a=C.wrap(C.bearing(s,target)-theta);
  const side=!p.front||p.x<96||p.x>innerWidth-96;
  const x=side?(a>0?innerWidth-90:90):p.x;
  const y=side?innerHeight*.46:C.clamp(p.y,innerHeight*.29,innerHeight*.68);
  set('markers','<div class="marker" style="left:'+x.toFixed(1)+'px;top:'+y.toFixed(1)+'px"><span>'+(side&&a<0?'◀　':'')+target.name+'　'+Math.round(d)+' m'+(side&&a>0?'　▶':'')+'</span><i class="'+(target===c.gates[v.gate]?'side':'')+'"></i></div>')
 }else $('markers').innerHTML='';
 set('use',near?(near===c.lost?'修复失联帆车':near===c.note?'取出手记':'进入回潮镜')+'　<kbd>E</kbd>':C.done(s)&&!rescue?(s.n<5?'前往下一航区':'最终水闸')+'　<kbd>E</kbd>':'');
 set('readout','<strong>'+pad(Math.round(abs(v.v)*3.6))+'</strong><small> KM/H　'+(v.auto?'巡航':'')+'</small><div id="meter"><div style="width:'+Math.round(v.charge*100)+'%"></div></div><small>蓄风 '+Math.round(v.charge*100)+'%　'+(v.boost?'冲刺':'SHIFT')+'</small>');
 set('status',(v.gate?'风标 '+v.gate+'/8　'+v.race.toFixed(1)+' s<br>':'')+(v.slip?'盐尘偏流':v.drag?'流沙减速':v.trim>.7?'顺风':v.trim<.3?'逆风':'侧风')+'　'+num(v.wind)+'<br>'+s.km.toFixed(2)+' KM')
}
function refresh(dt){
 if(tide===null){
  const k={turn:+!!(keys.d||keys.arrowright)-!!(keys.a||keys.arrowleft),up:keys.w||keys.arrowup,back:keys.s||keys.arrowdown,brake:keys[' '],boost:keys.shift};
  if(k.back||k.brake)v.auto=false;
  const event=C.advance(s,v,c,k,dt);
  if(event==='gate'){
   toast('风标 '+v.gate+' / 8　·　通过');goal=c.gates[v.gate];sound.ping(855)
  }else if(event==='finish'){
   toast('风标赛完赛　'+v.race.toFixed(1)+' 秒　·　风帆已改良');goal=C.next(s,c);sound.ping();save()
  }else if(event==='edge'&&flash<v.time){flash=v.time+2;toast('驶出邮区，请掉头或按 S 倒车。')}
 }else{
  v.time+=dt;
  adjust((+!!(keys.d||keys.arrowright)-!!(keys.a||keys.arrowleft))*dt*1.28,(+!!(keys.w||keys.arrowup)-!!(keys.s||keys.arrowdown))*dt*.89)
 }
 sound.tick(v,tide!==null,true);
 centers=world.draw(s,v,look,tide,opts.still)||[];display()
}
function frame(t){
 requestAnimationFrame(frame);
 if(!going||menu||document.hidden)return;
 const dt=C.clamp((t-prev)/1000,0,.1);prev=t;
 refresh(dt);
 if(t-stamp>4300){stamp=t;save()}
}
function adjust(x,y){
 const wet=tide!==null;
 look.yaw=C.clamp(look.yaw+x,wet?-.9:-1.82,wet?1.94:1.82);
 look.pitch=C.clamp(look.pitch+y,wet?-.39:-.49,wet?.55:.93)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(b)act(b.dataset.act)
});
$('view').addEventListener('pointerdown',e=>{
 if(menu)return;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,length:0};$('view').setPointerCapture(e.pointerId)
});
$('view').addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 const ratio=1.55/innerHeight;adjust(-dx*ratio,dy*ratio);
 drag.x=e.clientX;drag.y=e.clientY;drag.length+=abs(dx)+abs(dy)
});
$('view').addEventListener('pointerup',e=>{
 if(!drag)return;
 if(drag.length<9&&tide!==null)seal(find(e.clientX,e.clientY,innerHeight*.178));
 else if(drag.length<9)resetLook();
 drag=null
});
for(const el of document.querySelectorAll('[data-key]')){
 const setKey=b=>{keys[el.dataset.key]=b;el.classList.toggle('active',b)};
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);setKey(true)};
 el.onlostpointercapture=()=>setKey(false)
}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 const k=e.key.toLowerCase();
 if(menu){
  if(!e.repeat&&((k==='escape'&&menu!=='home')||(k==='m'&&menu==='map')||(k==='j'&&menu==='book')))act('close');
  return
 }
 if(k===' '||k.startsWith('arrow'))e.preventDefault();
 if(e.repeat)return;
 keys[k]=true;
 if(k==='r')resetLook();
 if(k==='c')photo();
 if(k==='escape')return tide===null?pause():land();
 if(k==='e')return use();
 if(tide!==null){
  if(k===' ')seal(focus);
  if(k==='h')act('hint')
 }else{
  if(k==='f')v.auto=!v.auto;
  if(k==='m')map();
  if(k==='j')book()
 }
});
window.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
window.addEventListener('resize',()=>{if(world){world.resize(opts.hq);if(going)world.draw(s,v,look,tide,opts.still)}});
window.addEventListener('pagehide',save);
window.addEventListener('blur',()=>{keys={};drag=null;if(going&&!menu){save();pause()}});
home();requestAnimationFrame(frame)
})();
