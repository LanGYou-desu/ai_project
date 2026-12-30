'use strict';
(()=>{
const $=id=>document.getElementById(id),R=Trail,{lands,endings}=Saga,audio=Echo();
const {abs,sin,cos,PI,hypot}=Math,slot='sunHart.save.1',num=n=>String(n).padStart(2,'0');
const button=(id,label,cls='')=>'<button data-do="'+id+'" class="'+cls+'">'+label+'</button>';
const gold=(id,label)=>button(id,label,'primary'),row=(...a)=>'<div class="row">'+a.join('')+'</div>',choices=a=>'<div class="choices">'+a.join('')+'</div>';
const head=(tag,h)=>'<small>'+tag+'</small><h2>'+h+'</h2>';
const story=t=>'<p class="story">'+t+'</p>',text=t=>'<p>'+t+'</p>';
const info=()=>lands[s.n],book=()=>R.entry(s);
const city=()=>num(s.n+1)+'　/　'+info().name;
const phase=m=>m?'月相':'日相',symbol=m=>m?'☽':'☼';
let guiding=false,world,s,c,actors,focus,mode='title',active=false,loading=false,keys={},drag,stick={x:0,y:0},fx={until:0},trial,action='';
let t=0,walk=0,last=0,stamp=0,lastFoot=0,lastCast=-1,lastShift=-1,lastHurt=-10,lastEdge=-10,lock=-1,timer=0,scroll=0;
const settings={quality:true,quiet:false,still:false,peace:false};
function read(key){try{return localStorage.getItem(key)}catch{return null}}
let saved=R.read(read(slot));
try{Object.assign(settings,JSON.parse(read(slot+'.prefs')))}catch{}
function save(){
 if(!s||!active)return;
 saved=structuredClone(s);
 try{localStorage.setItem(slot,JSON.stringify(s))}catch{say('存储不可用，关闭页面后进度会丢失。')}
}
function say(msg){
 $('toast').hidden=false;$('toast').textContent=msg;
 clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2650)
}
function blink(color='#ffdc9e',opacity=.39){
 const a=$('flash');a.style.background=color;
 a.animate([{opacity},{opacity:0}],{duration:settings.still?90:470})
}
function stop(){guiding=false;keys={};drag=null;stick.x=stick.y=0;$('pad').firstElementChild.style.transform=''}
function panel(name,content,wide=false,closable=true){
 stop();audio.air(0,false);$('toast').hidden=true;$('hud').hidden=true;
 const top=mode==='trial'&&name===mode?$('sheet').scrollTop:0;
 mode=name;$('overlay').hidden=false;$('sheet').className=wide?'wide':'';
 $('sheet').innerHTML=(closable?button('close','×','close'):'')+content;
 $('sheet').scrollTop=top
}
function title(){
 mode='title';active=false;audio.air(0,false);
 $('overlay').hidden=$('hud').hidden=true;$('title').hidden=false;
 $('main').innerHTML=(saved?gold('continue','继续旅途　<span>→</span>')+button('restart','新旅途'):gold('new','踏入异界　<span>→</span>'))+button('help','旅人手册')+button('settings','设置')
}
function run(){
 mode='';$('overlay').hidden=true;$('hud').hidden=false;
 $('area').innerHTML='<small>第 '+num(s.n+1)+' 城　·　'+info().title+'</small><b>'+info().name+'</b>';
 $('actions').innerHTML=button('map','星图 <kbd>M</kbd>')+button('log','见闻 <kbd>J</kbd>')+button('pause','Ⅱ');
 $('guide').innerHTML='<kbd>WASD</kbd> 移动　 拖动环视　 <kbd>G</kbd> 引路　 <kbd>F</kbd> 换相　 <kbd>空格</kbd> 放光';
 last=performance.now();update(0)
}
function enter(){
 c=R.region(s.n);trial=null;focus=R.goal(s,c);fx.until=0;
 actors=c.nodes.map(n=>({x:n.x,z:n.z,y:2,hp:2+Math.floor(s.n/3),active:false,attack:0,stun:0}));
 world.build(c,s);save();run()
}
async function begin(fresh){
 if(loading)return;
 loading=true;
 try{
  audio.wake();audio.mute(settings.quiet);
  $('main').textContent='正在唤醒负日鹿…';$('overlay').hidden=true;
  await Promise.all(['heaven','relics','craft','wild'].map(id=>$(id).decode()));
  if(!world)world=Realm($('view'));
  world.resize(settings.quality);
  s=fresh?R.fresh():structuredClone(saved);active=true;$('title').hidden=true;enter();
  if(fresh)arrival()
 }catch(e){console.error(e);title();say('场景启动失败。请用启用硬件加速的浏览器打开 index.html。')}
 finally{loading=false}
}
function arrival(){
 panel('intro',head(city(),info().title)+story(info().intro)+text(s.n===0?'按 E 与守钟人交谈。WASD 行走，拖动环视，按 G 后按住 W 沿路前进。转头或横移解除引导。':'向旅火台上的守城人打听这里的往事。')+row(gold('close',s.n?'踏上鹿角　→':'睁开眼睛　→'),button('help','旅人手册')),false,false)
}
function talk(second){
 const a=info();
 if(second){book().talk=true;focus=R.goal(s,c);save()}
 panel(second?'reply':'speech',head(city(),a.keeper)+story(second?a.answer:a.talk)+
 (second?text(s.n===0?'先经过眼前的石桥，在金色光柱下按 E 读取证词。若前方没有桥，站在岛上按 F 切换日相或月相。':'金色是日相，蓝色是月相。在星图里可标记遗忘枝，寻找失落的孩子。')+row(gold('close','收好角灯'),button('map','打开星图')):row(gold('answer',a.ask))),false,!!book().talk)
}
function settingsPage(){
 panel('settings',head('旅途选项','设置')+choices([button('quality','画质 <span>'+(settings.quality?'精细 · 实时阴影':'流畅')+'</span>'),button('quiet','环境声与音效 <span>'+(settings.quiet?'关闭':'开启')+'</span>'),button('still','步行晃动 <span>'+(settings.still?'关闭':'开启')+'</span>'),button('peace','安宁模式 <span>'+(settings.peace?'开启':'关闭')+'</span>')])+text('安宁模式下，空甲不会苏醒。主线、收集和结局不受影响。')+row(gold('close','完成')))
}
function pause(){
 panel('pause',head(city(),'暂歇')+row(gold('close','继续探险'),button('settings','设置'),button('help','手册'))+row(button('camp','回到旅火台'),button('photo','保存风景'),button('title','保存并退出')))
}
function manual(){
 panel('help',head('旅人手册　/　角灯','在两层世界之间')+
 text('<b>行走</b>　WASD 移动，Shift 奔跑。鼠标拖动或方向键转头，G 对准路标后按住 W 沿路前进，转头或横移可解除引导。E 交互。触屏拖动左下摇杆行走，划动屏幕环视，点上方目标转身。')+
 text('<b>找路</b>　F 切换日月。桥只在自己的时相出现，踏上桥后须到岸才能换相。先与旅火台守城人交谈，再去找三处证词。M 打开星图，点击岛屿标记目的地，走过的岛可直接传送。')+
 text('<b>对敌</b>　从第二城起，空甲会守住部分证词。让它靠近准星，短按鼠标、空格或触屏「射」释放灯光。每束光使它短暂退却。换相能暂时避开它，回到旅火台可恢复生命。设置里可开启安宁模式。')+
 text('<b>命运</b>　月相的遗忘枝藏着一个孩子。J 重读见闻或重访旧城。每城集齐三段证词后去王座解封。前六城的判决无法撤回，共同决定终章可用的选择。')+
 text('<b>歇脚</b>　C 保存纯净实景，Esc 暂停。浏览器定时保存位置和重要决定。')+row(gold('close','收好手册')))
}
function name(i){
 const n=c.nodes[i];
 return n.site>=0?info().scenes[n.site][0]:i===9?info().landmark:i===0?'旅火台':n.title
}
function map(){
 const a=book(),next=R.goal(s,c),at=R.ground(c,s,s.phase);
 const pt=o=>[223+o.x*1.72,430-o.z*1.73];
 const [x,y]=pt(s);
 const svg='<svg id="map" viewBox="0 0 446 480">'+
 c.edges.map(e=>{
  const [x1,y1]=pt(e.A),[x2,y2]=pt(e.B);
  return '<path d="M'+x1+' '+y1+' L'+x2+' '+y2+'" stroke="'+(e.phase?'#78d9f4':'#ebc27c')+'" fill="none" stroke-width="3" '+(e.phase===s.phase?'':'stroke-dasharray="4 6"')+'/>'
 }).join('')+
 c.nodes.map(o=>{
  const [u,v]=pt(o),i=o.i;
  const found=o.site>=0&&(a.shards&1<<o.site)||i===8&&a.rescue||i===9&&a.choice!==-1||i===0&&a.talk;
  return '<g data-do="pin'+i+'" transform="translate('+u+' '+v+')"><circle r="'+(i===focus?19:15)+'" fill="'+(focus===i?'#895927':a.visited&1<<i?'#3a6664':'#152d33')+'" stroke="#ecdaac"/><text text-anchor="middle" y="5" fill="#fff5d8" font-size="16">'+(found?'✓':o.site>=0?symbol(o.phase):i===8?'☽':i===9?'♜':i===0?'♨':'·')+'</text><text text-anchor="middle" fill="#fff3d9" y="34" font-size="13">'+name(i)+'</text></g>'
 }).join('')+'<path d="M0 -10 L7 7 L0 4 L-7 7Z" transform="translate('+x+' '+y+') rotate('+s.h*180/PI+')" fill="white" stroke="#0c181a"/></svg>';
 panel('map','<div class="chart"><div>'+svg+'</div><div>'+head('星图　/　'+phase(s.phase),info().name)+
 text('金线是日桥，蓝线是月桥。虚线在另一时相显现。点选岛屿可追踪，白色箭头是你的位置。')+
 '<h3>目的地　·　'+name(focus)+'</h3>'+text(focus===8?'仅在月相可见。每座城都有一位被遗忘的孩子。':focus===9?'须先取得三段证词，再解开此城封印。':c.nodes[focus].site>=0?'证词在'+phase(c.nodes[focus].phase)+'显现。':'沿着角灯指引的方向行走。')+
 row(gold('align','追踪此地'),a.visited&1<<focus?button('jump','传送至此'):'')+row(button('pin'+next,'追踪主线'),button('pin8','寻找孩子'),button('cities','重访旧城'))+'</div></div>',true)
}
function cities(){
 panel('cities',head('迁徙录','鹿角上的七城')+choices(lands.map((a,i)=>i<=R.open(s)?button('city'+i,num(i+1)+'　'+a.name+'<small>'+R.count(s.log[i].shards)+'/3　'+(s.log[i].rescue?'✦':'◇')+'</small>',s.n===i?'selected':''):'<small>'+num(i+1)+'　未抵达</small>'))+text('重访从当地旅火台出发，已收集的证词与决定会保留。'))
}
function log(){
 const a=book(),u=info(),saved=s.log.filter(x=>x.rescue).length,lost=s.log.slice(0,6).filter(x=>x.choice===1).length;
 panel('log',head('见闻　/　'+city(),u.title)+
 '<small>同行的孩子　'+saved+' / 7　　 拔出的钉　'+lost+' / 6</small>'+row(button('cities','重访旧城'),button('map','星图'),s.ending!==-1?gold('final','再看终章'):'')+
 story(u.intro)+(a.talk?'<h3>'+u.keeper+'</h3>'+text(u.talk)+text(u.ask+'　'+u.answer):'')+
 u.scenes.map(([h,t],i)=>'<h3>'+h+'</h3>'+((a.shards&1<<i)?text(t):button('track'+c.nodes.find(n=>n.site===i).i,'追踪证词'))).join('')+
 (a.rescue?'<h3>同行者　·　'+u.child+'</h3>'+text(u.memory):row(button('track8','寻找被遗忘的孩子')))+
 (a.choice>=0&&s.n<6?'<h3>判决　·　'+(a.choice?u.free:u.keep)+'</h3>'+text(u.after[a.choice]):'')+row(gold('close','合上见闻')))
}
function sceneAt(node){
 const a=book(),u=info(),i=node.site;
 if(node.i===0){
  s.hp=5;save();return talk(false)
 }
 if(!a.talk){focus=0;return say('先回旅火台，与守城人交谈。')}
 if(node.i===8){
  if(!s.phase)return say('切换到月相，才能听见孩子的声音。');
  a.rescue=true;save();focus=R.goal(s,c);audio.pulse(1003,1.2);
  return panel('memory',head('遗忘枝　/　第 '+s.log.filter(x=>x.rescue).length+' 位同行者',u.child)+story(u.memory)+row(gold('close','带上这个名字')))
 }
 if(node.i===9){
  if(!R.ready(s)){focus=R.goal(s,c);return say('还缺 '+(3-R.count(a.shards))+' 段证词。')}
  if(a.choice!==-1)return s.n===6?finalChoice():onward();
  if(!trial)trial=R.trial(s.n);
  return puzzle()
 }
 if(i<0||s.phase!==node.phase)return;
 if(actors[node.i].active)return say('先用角灯驱散空甲。');
 a.shards|=1<<i;focus=R.goal(s,c);s.hp=Math.min(5,s.hp+1);save();audio.pulse(744,1.2);
 panel('scene',head('证词　'+R.count(a.shards)+' / 3　·　'+phase(s.phase),u.scenes[i][0])+story(u.scenes[i][1])+
 text(R.ready(s)?'三段证词都在角灯里了。现在可以去'+u.landmark+'。':'下一站　·　'+name(focus))+row(gold('close','收入角灯'),button('map','查看星图')))
}
function puzzle(hint=-1){
 const a=trial;
 let ui='',desc='';
 if(a.kind==='words'){
  desc=a.clue;ui='<h3>'+ (a.path.join('　→　')||'依次选择下方词语')+'</h3><div id="steps">'+a.options.map((word,i)=>a.path.includes(word)?'':button('pick'+i,word,hint===i?'primary':'')).join('')+'</div>';
  if(a.path.length===a.options.length&&!R.solve(a))ui+=text('次序不对。可以重置或请求提示。')
 }else if(a.kind==='wheel'){
  desc='每次点亮一枚天轮，它与右侧的相邻轮会同时前进一格。最后一轮与第一轮相邻。按日、月、星的次序循环，让所有天轮同时朝日。';
  ui='<div id="steps">'+a.a.map((k,i)=>button('pick'+i,['☼','☽','✦'][k],'dial '+(k===0?'lit ':'')+(i===hint?'primary':''))).join('')+'</div>'
 }else{
  desc='点选星辰，用一笔走过每一条线。可以重复经过星辰，每条线只能经过一次。';
  const pts=Array.from({length:a.points},(_,i)=>[150+109*sin(i*2*PI/a.points),144-109*cos(i*2*PI/a.points)]);
  const used=R.used(a);
  ui='<svg id="stars" viewBox="0 0 300 286">'+a.edges.map(([i,j])=>'<path d="M'+pts[i].join(' ')+'L'+pts[j].join(' ')+'" stroke="'+(used.includes(R.edgeCode(i,j))?'#ffca70':'#6b898d')+'" stroke-width="4"/>').join('')+
  pts.map(([x,y],i)=>'<g data-do="pick'+i+'" transform="translate('+x+' '+y+')"><circle r="19" fill="'+(i===hint?'#b78034':i===a.path.at(-1)?'#467e86':'#162a32')+'" stroke="#fbd594" stroke-width="2"/><text text-anchor="middle" y="7" font-size="22" fill="#fff4d3">✦</text></g>').join('')+'</svg>'
 }
 panel('trial',head('第 '+num(s.n+1)+' 道封印',info().landmark)+text(desc)+ui+
 row(R.solve(a)?gold('verdict','触碰长钉　→'):button('hint','提示一步'),a.kind!=='wheel'?button('undo','撤销'):'',button('retry','重置'),button('close','稍后再来')))
}
function verdict(){
 if(!R.solve(trial))return;
 const a=info();
 panel('verdict',head('第 '+num(s.n+1)+' 枚钉',s.n===6?'你的形状':'鹿角在颤动')+story(a.verdict)+
 (s.n===6?row(gold('final','听最后的心跳')):text('此决定将永久记录。前六城拔出至少三枚钉，便可结束漫长的白昼。')+choices([button('choose0','留钉　·　'+a.keep),button('choose1','拔钉　·　'+a.free)]))+row(button('log','重读见闻')))
}
function onward(){
 const a=book();
 panel('choice',head('七城历　/　'+info().name,a.choice?info().free:info().keep)+story(info().after[a.choice])+row(gold('city'+(s.n+1),'前往'+lands[s.n+1].name+'　→'),button('close','留下探索')))
}
function finalChoice(){
 const options=R.endings(s);
 panel('final',head('七城历　/　最后一刻','等你说出明天')+story('「如果你忘记了，」芮说，「我叫芮。只要你愿意，我还可以再说很多很多次。」')+
 (options.includes(2)?text('角灯里有七个声音。'+lands.map(a=>a.child).join('、')+'。他们都还在等你。'):'')+
 choices([gold('end0','躺回棺中，再借一日'),options.includes(1)?button('end1','唤醒负日鹿'):'<small>唤醒巨鹿需要至少三城拔钉。</small>',options.includes(2)?button('end2','叫出七个孩子的名字'):'<small>找齐七位同行者，或许还有别的办法。</small>'])+row(button('cities','重访旧城')))
}
function end(i){
 if(!R.endings(s).includes(i))return;
 s.ending=i;s.log[6].choice=i;save();
 panel('end',head('负日之鹿　/　终幕 '+num(i+1),endings[i][0])+story(endings[i][1])+
 text('见证了七座城的命运　·　同行者 '+s.log.filter(g=>g.rescue).length+' / 7')+row(gold('close','继续漫游'),button('cities','重访旧城'),button('title','返回标题')))
}

function guide(){
 const g=R.guide(s,c,focus),floor=R.ground(c,s,s.phase);
 // Aim at the entrance before crossing. Project a tangent waypoint around a shrine pedestal.
 if(floor.node&&!g.here){
  const a=floor.node,b=c.nodes[g.i],dir=R.angle(a,b);
  const point={x:a.x+sin(dir)*(a.r-.57),z:a.z+cos(dir)*(a.r-.57)};
  if(R.dist(s,point)>1.1){
   const dx=point.x-s.x,dz=point.z-s.z,l=hypot(dx,dz);
   const k=R.clamp(((a.x-s.x)*dx+(a.z-s.z)*dz)/l**2,0,1);
   if(a.i&&hypot(a.x-s.x-k*dx,a.z-s.z-k*dz)<1.36){
    const sign=(a.x-s.x)*dz-(a.z-s.z)*dx>0?-1:1;
    point.x=a.x+sign*dz*2.9/l;point.z=a.z-sign*dx*2.9/l
   }
   g.mark=point
  }
  g.dir=R.wrap(R.angle(s,g.mark)-s.h)
 }
 return g
}
function align(){
 guiding=true;
 const g=guide();s.h=R.wrap(s.h+g.dir);s.pitch=.012;
 if(g.change)say('在岛上按 F 切换至'+phase(g.phase))
}
function change(){
 if(!R.ground(c,s,s.phase).node)return say('桥上无法换相，请先走到岸边。');
 if(t-lastShift<.32)return;
 lastShift=t;s.phase=1-s.phase;blink(s.phase?'#7ed4ff':'#ffe3a5',.27);audio.pulse(s.phase?620:270,.86,.075,s.phase?.31:2.28);
 say(phase(s.phase)+'　·　'+(s.phase?'夜里的桥接上了。':'太阳回到鹿角上。'));save();update(0)
}
function patrol(dt){
 const floor=R.ground(c,s,s.phase);
 c.nodes.forEach((n,i)=>{
  const v=actors[i];
  v.active=!!(n.enemy&&!settings.peace&&!(book().kills&1<<i)&&s.phase===(n.phase??i%2));
  if(!v.active){v.attack=0;return}
  const here=floor.node===n;
  if(!here){
   v.x=n.x+3*sin(t*.74+i);v.z=n.z+3*cos(t*.74+i);v.attack=0
  }else{
   const d=R.dist(v,s);
   if(t>v.stun){
    if(d>3){
     const u=Math.min(1,(1.85+s.n*.2)*dt/d);v.x+=(s.x-v.x)*u;v.z+=(s.z-v.z)*u
    }
    v.attack+=dt;
    if(v.attack>3.8&&d<10){
     v.attack=0;s.hp--;lastHurt=t;audio.pulse(140,.61,.1,.31);blink('#b93026',.47);
     if(!s.hp){R.warp(s,c,0);save();panel('hurt',head('角灯熄灭','旅火重燃')+story('芮把你从一场没有声音的雨里拽了出来。她一边骂你，一边把灯芯又往上挑了挑。')+text('已回到旅火台，所获证词保留。也可以在设置中启用安宁模式。')+row(gold('close','再试一次'),button('settings','设置')))}
    }
   }
  }
  v.y=1.97+.39*sin(t*2.4+i)
 })
}
function cast(){
 if(t-lastCast<.32)return;
 lastCast=t;
 const y=R.ground(c,s,s.phase).y+1.71;
 fx={until:t+.16,x:s.x+sin(s.h)*31,z:s.z+cos(s.h)*31,y:y+31*Math.tan(s.pitch)};
 audio.pulse(823,.18,.06,.33);
 if(lock<0)return;
 const v=actors[lock];if(!v.active)return;
 Object.assign(fx,{x:v.x,z:v.z,y:c.nodes[lock].y+v.y});
 v.hp--;v.stun=t+.74;v.attack=0;
 if(v.hp<=0){
  v.active=false;book().kills|=1<<lock;s.hp=Math.min(5,s.hp+1);
  say('空甲已散去　·　灯火恢复');audio.pulse(305,.72,.092,2.1);save()
 }
}
function set(id,html){
 const o=$(id);if(o._html!==html){o._html=html;o.innerHTML=html}
}
function display(){
 const a=book(),g=guide(),floor=R.ground(c,s,s.phase),n=floor.node;
 const q=g.mark,at=c.nodes[g.i],label=focus===0&&!a.talk?info().keeper:name(focus);
 set('objective','<small>'+symbol(s.phase)+' '+phase(s.phase)+'　·　证词 '+R.count(a.shards)+' / 3　·　'+(a.rescue?'同行 ✦':'孤身')+'</small>'+label+'　'+(g.change?'换至'+phase(g.phase):Math.round(g.here?g.d:R.dist(s,c.nodes[focus]))+' m'));
 let marks='',best=Infinity;lock=-1;
 actors.forEach((v,i)=>{
  if(!v.active||R.dist(s,v)>32)return;
  const p=world.project(v.x,c.nodes[i].y+v.y,v.z);
  const d=hypot(p.x-innerWidth*.5,p.y-innerHeight*.5);
  if(p.front&&d<innerHeight*.216&&d<best){lock=i;best=d}
  if(p.front&&p.x>24&&p.x<innerWidth-24&&p.y>-50&&p.y<innerHeight+60)
   marks+='<div class="enemy" style="left:'+p.x+'px;top:'+Math.max(91,p.y-innerHeight*.11)+'px">'+(v.attack>2.8?'即将扑击':'空甲')+'　'+('◆'.repeat(v.hp))+'</div>'
 });
 const local=n&&actors[n.i].active;
 if(local&&lock===-1){
  const e=actors[n.i],left=R.wrap(R.angle(s,e)-s.h)<0;
  marks+='<div class="enemy" style="left:'+(left?15:85)+'%;top:49%">'+(left?'◀ 空甲':'空甲 ▶')+'</div>'
 }
 $('aim').classList.toggle('lock',lock>=0);
 action='';let prompt='';
 if(n){
  if(n.i===0&&R.dist(s,{x:-1.8,z:2})<=10.4&&(!a.talk||focus===0||R.dist(s,{x:-1.8,z:2})<3.5)){
   action='use';prompt='与'+info().keeper.split(' · ')[1]+'交谈'
  }else if(R.dist(s,n)<5.5){
   if(n.i===8&&s.phase&&!a.rescue){action='use';prompt='听孩子说话'}
   else if(n.i===9){action='use';prompt=a.choice>=0?'重访王座':'触碰封印'}
   else if(n.site>=0&&!(a.shards&1<<n.site)&&n.phase===s.phase&&!local){
    action='use';prompt='读取证词'
   }
  }
 }
 if(!action&&g.change&&n){action='phase';prompt='唤起'+phase(g.phase)}
 if(local){action='fire';prompt=lock>=0?'放光驱散空甲':'转向空甲'}
 if(!local&&(!g.here||!action)){
  const p=world.project(q.x,at.y+2.9,q.z);
  const side=!p.front||abs(g.dir)>1.19||p.x<95||p.x>innerWidth-95;
  const x=side?(g.dir>0?innerWidth-89:89):p.x,y=side?innerHeight*.48:R.clamp(p.y,innerHeight*.305,innerHeight*.63);
  const hint=g.change?'换至'+phase(g.phase):g.here?name(g.i):symbol(g.phase)+'　'+name(g.i);
  marks+='<div class="mark '+(g.phase?'blue':'')+'" style="left:'+x.toFixed()+'px;top:'+y.toFixed()+'px"><span>'+(side&&g.dir<0?'◀　':'')+hint+(side&&g.dir>0?'　▶':'')+'</span></div>'
 }
 set('marks',marks);
 set('interact',prompt?prompt+'　<kbd>'+(action==='phase'?'F':action==='fire'&&lock>=0?'空格':'E')+'</kbd>':'');
 set('health','<strong>'+'◆'.repeat(s.hp)+'◇'.repeat(5-s.hp)+'</strong><br>'+button('phase',s.phase?'☼　唤日 F':'☽　入夜 F'))
}
function update(dt){
 const speed=keys.shift?10.8:6.35;
 let up=+!!keys.w-!!keys.s-stick.y,side=+!!keys.d-!!keys.a+stick.x;
 s.h=R.wrap(s.h+(+!!keys.arrowright-!!keys.arrowleft)*dt*1.85);
 s.pitch=R.clamp(s.pitch+(+!!keys.arrowup-!!keys.arrowdown)*dt*1.3,-1.16,1.2);
 t+=dt;
 if(keys.arrowleft||keys.arrowright||abs(side)>.18||up<0)guiding=false;
 if(guiding&&up>0){
  const g=guide();side=0;
  if((g.here&&g.d<3.8)||g.change)up=0
  else if(dt>0)s.h=R.wrap(s.h+R.clamp(g.dir,-dt*5,dt*5))
  if(abs(g.dir)>.55)up=0
 }
 if(up||side){
  if(R.move(s,c,up,side,speed*dt)){
   walk+=dt*speed*1.65;
   if(walk-lastFoot>PI){lastFoot=walk;audio.pulse(102,.13,.027,.46)}
  }else if(t-lastEdge>3){lastEdge=t;say('前方无法通行。按 G 看向路标，或沿岛边绕行。')}
 }
 patrol(dt);if(mode)return;
 audio.air(s.phase);world.draw(s,c,actors,t,walk,settings,fx);display()
}
function frame(now){
 requestAnimationFrame(frame);
 if(mode||!active||document.hidden)return;
 update(R.clamp((now-last)/1000,0,.097));last=now;
 if(now-stamp>4300){stamp=now;save()}
}
function photo(){
 world.draw(s,c,actors,t,walk,{...settings,clean:true},fx);
 const a=document.createElement('a');a.download='sunHart-'+Date.now()+'.png';a.href=$('view').toDataURL();a.click();
 world.draw(s,c,actors,t,walk,settings,fx)
}
function choose(i){
 if(!trial||!R.solve(trial)||book().choice!==-1||s.n===6)return;
 book().choice=i;save();audio.pulse(i?250:642,1.24,.1,i?2.18:.44);onward()
}
function act(id){
 const i=+(id.match(/\d+$/)?.[0]||0);
 switch(id.replace(/\d+$/,'')){
 case 'new':return begin(true);
 case 'continue':return begin(false);
 case 'restart':return panel('reset',head('新旅途','重回葬礼？')+text('确认后将覆盖这条旅途的见闻、选择与进度。')+row(gold('new','重新开始'),button('close','取消')));
 case 'title':save();return title();
 case 'help':return manual();
 case 'settings':return settingsPage();
 case 'quality':case 'quiet':case 'still':case 'peace':
  settings[id]=!settings[id];try{localStorage.setItem(slot+'.prefs',JSON.stringify(settings))}catch{}
  audio.mute(settings.quiet);if(id==='quality')world?.resize(settings.quality);return settingsPage();
 case 'close':return active?run():title();
 case 'speech':return talk(false);
 case 'answer':return talk(true);
 case 'pause':return pause();
 case 'cities':return cities();
 case 'city':R.travel(s,i);enter();return arrival();
 case 'map':return map();
 case 'log':return log();
 case 'pin':focus=i;return map();
 case 'track':focus=i;align();return run();
 case 'jump':if(book().visited&1<<focus){R.warp(s,c,focus);save();run()}return;
 case 'camp':R.warp(s,c,0);focus=R.goal(s,c);save();return run();
 case 'align':align();return run();
 case 'phase':return change();
 case 'fire':return cast();
 case 'photo':return photo();
 case 'use':{
  const n=R.ground(c,s,s.phase).node;
  if(action==='phase')return change();
  if(action==='fire'){
   if(lock<0&&n){guiding=false;s.h=R.angle(s,actors[n.i]);s.pitch=0;update(0)}else cast();
   return
  }
  if(action==='use'&&n)return sceneAt(n);
  align();return
 }
 case 'pick':if(R.solve(trial))return;
  if(R.play(trial,i)){audio.pulse(520,.21,.044);return puzzle()}return say('这两颗星之间没有未走过的线。');
 case 'undo':trial.path.pop();return puzzle();
 case 'retry':trial=R.trial(s.n);return puzzle();
 case 'hint':return puzzle(R.tip(trial));
 case 'verdict':return verdict();
 case 'choose':return choose(i);
 case 'final':return finalChoice();
 case 'end':return end(i)
 }
}
$('objective').style.pointerEvents='auto';$('objective').style.cursor='pointer';$('objective').onclick=align;
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(b)act(b.dataset.do)
});
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 const k=e.key.toLowerCase();
 if(mode){
  if(e.repeat)return;
  if(k==='escape'&&mode!=='title'||mode==='map'&&k==='m'||mode==='log'&&k==='j')act('close');
  else if(k==='e'&&mode==='speech')act('answer');
  else if(k==='e'&&['intro','scene','memory','reply'].includes(mode))act('close');
  return
 }
 if(k.startsWith('arrow')||k===' ')e.preventDefault();
 if(e.repeat)return;
 keys[k]=true;
 const id={e:'use',f:'phase',g:'align',m:'map',j:'log',c:'photo',' ':'fire',escape:'pause'}[k];
 if(id)act(id)
});
window.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
const canvas=$('view');
canvas.onpointerdown=e=>{
 if(mode)return;drag={x:e.clientX,y:e.clientY,id:e.pointerId,d:0};canvas.setPointerCapture(e.pointerId)
};
canvas.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const x=e.clientX-drag.x,y=e.clientY-drag.y;
 guiding=false;s.h=R.wrap(s.h-2.32*x/innerHeight);s.pitch=R.clamp(s.pitch+1.81*y/innerHeight,-1.16,1.2);
 drag.d+=abs(x)+abs(y);drag.x=e.clientX;drag.y=e.clientY
};
canvas.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(drag.d<7)cast();drag=null
};
canvas.onpointercancel=()=>drag=null;
const pad=$('pad');
function tilt(e){
 const r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,k=Math.max(33,hypot(dx,dy));
 stick.x=dx/k;stick.y=dy/k;pad.firstElementChild.style.transform='translate('+stick.x*33+'px,'+stick.y*33+'px)'
}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);tilt(e)};
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))tilt(e)};
pad.onlostpointercapture=()=>{stick.x=stick.y=0;pad.firstElementChild.style.transform=''};
window.addEventListener('resize',()=>{if(world){world.resize(settings.quality);if(active)world.draw(s,c,actors,t,walk,settings,fx)}});
window.addEventListener('pagehide',save);
window.addEventListener('blur',()=>{stop();if(active&&!mode){save();pause()}});
title();requestAnimationFrame(frame)
})();
