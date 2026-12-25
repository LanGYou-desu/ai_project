'use strict';
// Standalone campaign. A missing journal indicates a pre-campaign save.
function installStory(G){
 const requireThat=(x,msg='故事进度不正确')=>{if(!x)throw Error(msg)};
 const num=(x,limit=1e12)=>Number.isSafeInteger(x)&&x>=0&&x<=limit;
 const list=(a,n,max)=>Array.isArray(a)&&a.length===n&&a.every(x=>num(x,max));
 const branch=(s,i)=>s.story.path[i],progress=s=>s.story.path.length;
 const command=(label,key,value,disabled=false)=>'<button data-story="'+key+'" data-value="'+value+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
 const entry=(a,b)=>'<div class="journal-entry"><div>'+a+'</div>'+b+'</div>';
 const sum=a=>a.reduce((x,y)=>x+y,0);
 // A scene carries its own objective, readiness check and two decisions.
 const scene=(title,role,text,target,ready,left,right)=>({title,role,text,target,ready,choices:[left,right]});
 const title='守火人的名字',activity='铭文台';
 const initial=()=>({uses:[0,0,0],charge:0,cast:false});
 const validate=(s,b)=>requireThat(list(b.uses,3)&&num(b.charge,6)&&typeof b.cast==='boolean');
 const powers=['霜盾','红莲','回响'];
 const details=['立刻获得 12 点护甲','附加 7 层灼烧','获得 2 能量，抽 1 张牌'];
 function action(s,key,i){
  const b=s.story;
  requireThat(key==='rune'&&num(i,2)&&s.stage==='fight'&&!b.cast&&b.charge>=3,'需要 3 火花，每回合限一次');
  b.charge-=3;b.cast=true;b.uses[i]++;
  if(i===0)s.armor+=12+(branch(s,1)===0?5:0);
  if(i===1)s.burn+=7+(branch(s,1)===1?4:0);
  if(i===2){s.energy+=2;G.draw(s,1)}
  return powers[i]+'已触发，本回合不能重复施放。'
 }
 function after(s,cmd){
  const b=s.story;
  if(cmd==='card')b.charge=Math.min(6,b.charge+1);
  if(cmd==='end'||cmd==='again'||['rest','trim','pick'].includes(cmd))b.cast=false;
  if(cmd==='again')b.charge=0;
  if(['again','rest','trim','pick'].includes(cmd)){
   if(branch(s,0)===0)s.armor+=5;
   if(branch(s,0)===1)s.burn+=3;
   if(branch(s,4)===0)b.charge=Math.min(6,b.charge+2);
   if(branch(s,4)===1)s.power+=2
  }
 }
 function view(s){
  const b=s.story;
  return '<p>打出一张牌积攒一枚火花，最多 6 枚。每回合可消耗 3 枚施放一次铭文。火花可跨层保留，重新远征时清空。</p><div class="keepsake">火花 '+b.charge+'/6 · '+(s.stage!=='fight'?'战斗中可用':b.cast?'本回合已施放':'本回合尚未施放')+'</div>'+
   powers.map((n,i)=>entry('<b>'+n+'</b> · '+b.uses[i]+' 次<small>'+details[i]+(i===0&&branch(s,1)===0?'，额外 +5':i===1&&branch(s,1)===1?'，额外 +4':'')+'</small>',command('施放','rune',i,s.stage!=='fight'||b.cast||b.charge<3))).join('')+
  '<blockquote>守王手记　'+['落日王第三回合汲魂，下一击加重。','雾王的第二击会多造成 5 点伤害。','寒王汲魂时恢复 14 点生命。','熔王每轮攻击增加 4 点伤害。'][Math.floor((s.floor-1)/5)%4]+' 以敌人头顶显示值为准。</blockquote>'
 }
 const ember=n=>s=>s.embers+=n;
 const scenes=[
  scene('灰里的铭牌','抄名官弥灯','塔下挂着一口无舌的钟。有人从钟腔里递出名册，第一页写满了同一个名字。你念出第一行，面前的空甲竟向你行了个礼。','击败第一名敌人，取下它的铭牌。',s=>s.wins>=1,
   ['替它擦去锈迹','从下一场开始，开战获得 5 护甲。',()=>{}],['用铭牌引火','从下一场开始，开战附加 3 灼烧。',()=>{}]),
  scene('三道刻痕','无名铁匠',s=>(branch(s,0)?'炉火烧穿了铭牌，露出三道刻痕。':'锈迹下面藏着三道刻痕。')+'这是过去守火人的手势。出三次招，再把手按在剑脊上。听，里面有人敲门。','累计施放 2 次铭文。出牌攒满 3 枚火花后打开铭文台。',s=>sum(s.story.uses)>=2,
   ['把手掌贴在冷铁上','霜盾额外获得 5 点护甲。',()=>{}],['让剑脊烧红','红莲额外附加 4 灼烧。',()=>{}]),
  scene('王冠内侧','落日王','你以为拿了我的冠，就能走到塔顶？把它翻过来，找那圈小字。第一个名字是我的，最后一个是你的。中间有个小姑娘，把我们都抄漏了。','最高击破达到第 5 层。',s=>s.best>=5,
   ['逐字拓下王冠上的名字','得到 18 余烬。',ember(18)],['拆开王冠找机关','得到 12 余烬与 3 枚火花。',s=>{s.embers+=12;s.story.charge=Math.min(6,s.story.charge+3)}]),
  scene('没有舌头的钟','抄名官弥灯','我就是那个抄名的孩子。城里每点一盏灯，塔就向我讨一个名字。后来我学聪明了，把一个人的名字抄了几千遍。那个人答应过我，他不会忘。','至少施放一次回响，并击破第 8 层。',s=>s.story.uses[2]>0&&s.best>=8,
   ['请她念出那个名字','从钟腔捡到 20 余烬。',ember(20)],['先让她离开钟楼','铁匠赠予 12 余烬，火花补满。',s=>{s.embers+=12;s.story.charge=6}]),
  scene('回廊另一端','雾王','镜子里站着成百上千个你。有的戴着冠，有的只有一副空甲。每次点灯，塔就把你记得的一天放进一副盔甲。你一路打碎的，都是自己活过的日子。','击破第 10 层，并各施放至少一次霜盾、红莲和回响。',s=>s.best>=10&&s.story.uses.every(Boolean),
   ['把日子装回口袋','往后每场开战积攒 2 枚火花。',()=>{}],['砸碎回廊的镜子','往后每场开战力量 +2。',()=>{}]),
  scene('第一盏灯','无名铁匠','你记起来了。你曾是这座城的铸钟师。冬天太长，炉火不够，才和塔做了交易。第一盏灯照着一个孩子写字，她把你的名字抄了一整夜。','累计赢得 15 场战斗，收录至少 6 种卡牌。',s=>s.wins>=15&&s.known.length>=6,
   ['锻一枚新的钟舌','得到 28 余烬。',ember(28)],['把铸钟图纸传给城里人','得到 18 余烬并补满火花。',s=>{s.embers+=18;s.story.charge=6}]),
  scene('寒王的遗言','寒王',s=>(branch(s,5)?'有人照着图纸，铸出了千百枚小铃。':'新钟舌敲在塔壁上，冰层开始脱落。')+'我替你保留了最后一段记忆。那天你向弥灯许的诺言，其实是“天亮以前，我会回来”。','击破第 15 层。',s=>s.best>=15,
   ['沿着钟声找回那条路','得到 35 余烬。',ember(35)],['把这段记忆交给弥灯','得到 24 余烬并补满火花。',s=>{s.embers+=24;s.story.charge=6}]),
  scene('天亮以前','弥灯','塔顶没有王座，只有一座快要熄灭的炉子。册子最后一页空着。我终于想起你叫什么了。现在，我该把这个名字写在哪里？','击破第 20 层的熔王。之后仍可继续攀塔。',s=>s.best>=20,
   ['写在钟上，教城里人念出来','获得 60 余烬。',ember(60)],['写在纸船上，送它远行','获得 60 余烬。',ember(60)])
 ];
 const endings=[
  ['晨钟','钟声落下，屋里的灯一盏盏暗了。人们推开窗，才发现雪早就停了。弥灯把名册交给你，喊了一声“师父”。你记起了回家的路，也终于记得她的名字。'],
  ['无名之城','纸船顺着融雪漂进城，家家把自家的炭火分出一半，给了还没亮灯的邻居。后来孩子问是谁守过塔，铁匠便指着窗外的万家灯火。'],
  ['两个守夜人','你和弥灯拆了炉门，把火种分给四座城门。夜里每两人轮值一班，一个负责讲故事，一个负责添柴。从此这座城有了第一本不收名字的名册。']
 ];

 const replies=[
 [
  "铭牌上露出一道月牙形的凹痕。你的掌心也有一道，大小正好吻合。",
  "炉口传来一个孩子数数的声音。数到三时，你的剑也跟着亮了。"
 ],
 [
  "冷铁里有一阵熟悉的心跳。它隔着手甲，一声一声地跟你问好。",
  "剑尖滴下一粒火星。半空里，火星烧出一个还没写完的姓氏。"
 ],
 [
  "纸背显出一行反字。你认得笔画，却想不起什么时候学会的。",
  "王冠里藏着一根细轴，另一头连着塔下那口钟。"
 ],
 [
  "弥灯念了一个音节。回廊里所有的脚步声都停了。",
  "她走到街上，发现已经没有人认得她了。铁匠给她留了一碗热汤。"
 ],
 [
  "半夜，你梦见一场很久以前的雪。桌上有两只碗，还有一张矮凳。",
  "碎片中飞出成群的萤火。每一只都向着同一间铁匠铺飞去。"
 ],
 [
  "你闭着眼也知道该落锤几次。最后一锤下去，钟楼上有人应了一声。",
  "第一张图纸被送到铁匠铺。学徒们拿锅盖和铁勺开始练习。"
 ],
 [
  "钟声把你带回一扇矮门前。门框上刻着弥灯一年一年的身高。",
  "她终于记起，那一夜自己趴在桌上睡着了。再醒来时，城里已经有了灯。"
 ],
 [
  "你扶住她的手，刻完最后一笔。塔下第一次传来许多人同时念字的声音。",
  "纸船浮在融雪上。你看着它远去，忽然发现自己仍然记得回家的路。"
 ]
];
 const measure=s=>[s.wins+'/1 胜',sum(s.story.uses)+'/2 次铭文',s.best+'/5 层',s.best+'/8 层 · 回响 '+s.story.uses[2]+' 次',s.best+'/10 层 · 已使用 '+s.story.uses.filter(Boolean).length+'/3 种铭文',s.wins+'/15 胜 · 收录 '+s.known.length+'/6 种',s.best+'/15 层',s.best+'/20 层'][progress(s)];
 const ship=typeof G.fresh==='function';
 const first=ship?'fresh':'start',read=ship?'restore':'load',apply=ship?'act':'move';
 const init=G[first],load=G[read],move=G[apply];
 const epilogue=s=>{
  const n=sum(s.story.path);
  return endings[n<=2?0:n>=6?1:2]
 };
 function verify(s){
  const b=s.story;
  requireThat(b&&b.v===1&&Array.isArray(b.path)&&b.path.length<=scenes.length&&b.path.every(x=>num(x,1)));
  validate(s,b);return s
 }
 function attach(s){
  if(s.story===undefined)s.story={v:1,path:[],...initial()};
  return verify(s)
 }
 G[first]=(...args)=>attach(init(...args));
 G[read]=arg=>attach(load(arg));
 G[apply]=(s,cmd,arg,...rest)=>{
  if(cmd!=='story'){
   const value=move(s,cmd,arg,...rest);
   after(s,cmd,arg);return value
  }
  requireThat(!ship||s.event<0,'先完成海上见闻');
  const [key,i]=arg,b=s.story,n=progress(s);
  if(key==='choose'){
   const c=scenes[n];
   requireThat(c&&num(i,1)&&c.ready(s),'请先完成本章目标');
   c.choices[i][2](s);b.path.push(i);
   return c.choices[i][1]
  }
  return action(s,key,i)
 };
 G.book={measure,replies,title,activity,scenes,epilogue,view,progress,verify};
}
if(typeof module!=='undefined')module.exports=installStory;
