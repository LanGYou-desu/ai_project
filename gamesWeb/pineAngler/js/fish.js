'use strict';
const Fish=(()=>{
 const lakes=['松影湖','枫叶湾','星落潭'],zones=['近岸','浅湾','深水'],baits=['蚯蚓','玉米','亮片'];
 // Name, length in cm, depth, bait, base colour, marking colour and field note.
 const species=[
  ['溪斑鱼',12,27,0,0,0x6ebf99,0x265965,'常聚在芦苇倒影下，背鳍有一抹茶绿色。'],
  ['金须鲫',17,34,0,1,0xe89c4a,0x945339,'会用短须轻碰落水的松果。'],
  ['银线鳟',22,44,1,0,0x8bbfd4,0xc14b65,'侧线在晴天像一根细银针。'],
  ['苔背鲈',26,48,1,2,0x8bb461,0x315749,'在水草外圈追逐亮片的反光。'],
  ['青松鲤',37,65,2,1,0x689e9d,0x294960,'天亮前在水下拱出一连串气泡。'],
  ['雪岭红点鲑',46,83,2,2,0xdf7757,0x783e4b,'每年初雪才会离开湖底的冷泉。'],
  ['胭脂鳑鲏',13,29,0,1,0xed818e,0x913f67,'尾鳍红得像一枚小小的枫叶。'],
  ['铜鳞鲷',24,38,0,0,0xb68055,0x694550,'喜欢藏在旧栈桥背阴处。'],
  ['斜阳鳟',29,48,1,2,0xe9bb66,0xbf513d,'转身时会闪过一道落日色的光。'],
  ['琥珀鲈',31,58,1,1,0xe7a442,0x833f37,'身上的条纹像松脂里的年轮。'],
  ['绯云鲤',45,72,2,0,0xe76542,0x8a3546,'深水里的红色影子常被认成倒映的枫树。'],
  ['赤帆鳜',52,94,2,2,0xfc9d58,0xa43442,'受惊时会把背鳍竖成一面红帆。'],
  ['夜光鳑鲏',14,31,0,2,0x60d4c0,0x216d84,'游过的水面似乎还留着点点萤光。'],
  ['蓝月鲫',24,43,0,0,0x7294ed,0x374793,'月光把它的鳞片染成矢车菊色。'],
  ['紫雾鳟',36,57,1,1,0xb48fd3,0x713e84,'在月升前的薄雾中结队巡游。'],
  ['星斑鲈',41,66,1,0,0x64aebd,0x245172,'背上的浅色斑点各不相同。'],
  ['白金鲤',52,87,2,1,0xf3d999,0xb07050,'旧手记上说，它能活过三代护湖人。'],
  ['极光龙鳟',74,121,2,2,0x58e4d5,0x6052a9,'祖父画了三十年，仍觉得少了一种颜色。']
 ].map(([name,min,max,zone,bait,base,mark,note],id)=>({id,name,min,max,zone,bait,base,mark,note,lake:Math.floor(id/6),rank:id%6}));
 const letters=[
  ['第一声铃','钓起任意一条鱼','我把木屋钥匙留在窗沿下。翻开祖父的手记，你会发现每条鱼旁边都留了一格空白。今天，先替他填上第一格。','第一条鱼游回了湖里。手记夹层里掉出一张小纸条，上面写着「看过，画过，放它回去」。'],
  ['松影下的邻居','在松影湖记录 3 种鱼','祖父常在日出前绕湖一圈。他说，换一片水草，换一种饵，湖就会给你不同的回答。','你在三条鱼旁各画了一片松针。摆渡人认出了这个记号，说可以送你去枫叶湾。'],
  ['沉入秋色','在枫叶湾的深水区钓到鱼','枫叶湾的旧码头下绑着一只铁盒。盒里有一幅鱼的素描，画的只有深水里一闪而过的尾巴。','尾鳍对上了。你在铁盒背面摸到一张合照，照片里祖父身边还站着一个背画夹的姑娘。'],
  ['半幅秋天','在枫叶湾记录 4 种鱼','照片里的姑娘就是摆渡人。她指着船舱里只剩一半的画，说另一半要用四种不同的鳞片颜色补上。','合上画夹，湖面已经起雾。摆渡人点亮一盏灯。「还有最后一站。他当年最想带你去的地方。」'],
  ['月下三色','在星落潭记录 3 种鱼','夜里分不清山和水。只要找到三条颜色不同的鱼，就能拿它们与画夹里的笔迹一一对照。','三道颜色交叠，显出一行小字。「月亮升到冷泉上空时，往深水抛一枚亮片。」'],
  ['最后一页','用亮片在星落潭深水区钓到极光龙鳟','祖父留下了一整页空白。他知道有些颜色无法带回木屋，只能亲自去看。','你松开双手。鱼划过的涟漪里，极光、月亮和木屋的灯合成了一种新颜色。你终于知道那一页该画什么了。天亮后，新的护湖人会从这里出发。']
 ];
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const prices=[30,65,105];
 function fresh(){
  return {lake:0,zone:1,bait:0,chapter:0,coins:0,gear:[0,0,0],records:species.map(()=>({count:0,best:0})),muted:false}
 }
 const unlocked=s=>s.chapter>=4?2:s.chapter>=2?1:0;
 const kinds=(s,n)=>s.records.reduce((k,v,i)=>k+Number(v.count>0&&(n===undefined||species[i].lake===n)),0);
 function goal(s){
  const n=s.chapter,t=letters[n];if(!t)return null;
  const done=[kinds(s),kinds(s,0),s.records[10].count+s.records[11].count,kinds(s,1),kinds(s,2),s.records[17].count][n];
  const total=[1,3,1,4,3,1][n];return {title:t[0],desc:t[1],letter:t[2],reply:t[3],done:Math.min(total,done),total,ok:done>=total}
 }
 function claim(s){
  const a=goal(s);if(!a?.ok)return false;
  s.chapter++;s.coins+=25;return true
 }
 function buy(s,i){
  if(!Number.isInteger(i)||i<0||i>2)return false;
  const price=prices[s.gear[i]];if(!price||s.coins<price)return false;
  s.coins-=price;s.gear[i]++;return true
 }
 function load(raw){
  const s=fresh();
  if(!raw)return s;
  const int=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max?v:0;
  s.muted=!!raw.muted;s.coins=int(raw.coins,1e9);
  for(let i=0;i<3;i++)s.gear[i]=int(raw.gear?.[i],3);
  species.forEach(f=>{
   const a=raw.records?.[f.id];
   if(a&&int(a.count,1e7)&&int(a.best,f.max)>=f.min)s.records[f.id]={best:a.best,count:a.count}
  });
  while(s.chapter<int(raw.chapter,6)&&goal(s)?.ok)s.chapter++;
  s.lake=Math.min(unlocked(s),int(raw.lake,2));s.zone=int(raw.zone,2);s.bait=int(raw.bait,2);
  return s
 }
 function zoneAt(y){return y<.602?2:y<.732?1:0}
 const waterY=[.793,.666,.543];
 function options(s){
  const set=species.filter(f=>f.lake===s.lake&&f.zone===s.zone);
  const targets=set.filter(f=>f.bait===s.bait);
  // The final commission calls for a spoon lure even when no other species favours the bait.
  return targets.length?targets:set.filter(f=>f.id!==17)
 }
 function cast(s,x=.48,y=waterY[s.zone],rng=Math.random){
  const zone=zoneAt(y);s.zone=zone;
  const pool=options(s),fish=pool[Math.floor(rng()*pool.length)];
  const size=fish.min+Math.floor(rng()*(fish.max-fish.min+1));
  const tough=fish.rank*.117+fish.lake*.175;
  return {phase:'cast',x:clamp(x,.12,.88),y:clamp(y,.505,.82),t:0,fish,size,
   wait:(1.85+rng()*2.7)*(1-.135*s.gear[2]),window:1.68-tough*.31+s.gear[2]*.22,
   tension:24,progress:0,endurance:1,slack:0,danger:0,pull:0,tough,gear:[...s.gear],reason:''}
 }
 function phase(a,k){a.phase=k;a.t=0}
 function escape(a,reason){phase(a,'lost');a.reason=reason}
 function hook(a){
  if(a.phase==='bite'){phase(a,'fight');return true}
  if(a.phase==='wait')escape(a,'提竿太早，等浮漂沉下再提竿。');
  return false
 }
 function step(a,dt,held){
  if(['caught','lost'].includes(a.phase))return;
  a.t+=dt;
  if(a.phase==='cast'){if(a.t>=.7)phase(a,'wait');return}
  if(a.phase==='wait'){if(a.t>=a.wait)phase(a,'bite');return}
  if(a.phase==='bite'){if(a.t>=a.window)escape(a,'鱼儿已松口，看到浮漂下沉就提竿。');return}
  const burst=Math.sin(a.t*2.17+1.3*Math.sin(.92*a.t)+a.fish.id);
  a.pull=clamp((burst+.15)*1.2,0,1)*(.56+.44*a.endurance);
  const force=(held?32+a.tough*14-a.gear[0]*3:-45)+a.pull*(19+19*a.tough);
  a.tension=clamp(a.tension+dt*force,0,100);
  a.danger=a.tension>=99?a.danger+dt:0;
  a.slack=a.tension<=4?a.slack+dt:0;
  if(a.danger>.26){escape(a,'鱼线绷断了。张力进入红区就松手。');return}
  if(a.slack>1.22){escape(a,'鱼线松了太久。轻按几次，保持张力。');return}
  a.endurance=clamp(a.endurance-dt*.095,0,1);
  const gain=held?(28+4*a.gear[1])/(1+a.tough*.86)*(1-a.pull*.36):-(2+a.pull*2)*a.endurance;
  a.progress=clamp(a.progress+dt*gain,0,100);
  if(a.progress>=100)phase(a,'caught')
 }
 function tick(a,dt,held){
  if(!Number.isFinite(dt))return;
  const elapsed=Math.min(.25,dt);
  for(let t=0;t<elapsed;t+=1/90)step(a,Math.min(elapsed-t,1/90),held)
 }
 function land(s,a){
  if(a.phase!=='caught'||a.paid)return null;
  a.paid=true;
  const rec=s.records[a.fish.id],first=!rec.count,best=a.size>rec.best;
  rec.count++;rec.best=Math.max(rec.best,a.size);
  const pay=9+a.fish.lake*5+a.fish.rank*2+Math.floor(a.size/12)+(first?8:0);
  s.coins+=pay;return {pay,first,best}
 }
 return {lakes,zones,baits,letters,species,fresh,load,unlocked,kinds,goal,claim,buy,prices,options,zoneAt,waterY,cast,tick,hook,land,clamp}
})();
if(typeof module!=='undefined')module.exports=Fish;
