'use strict';
// The calendar advances only inside spendDays. No wall clock, even on reload.
const Tide = (() => {
const seas=['白鸥群岛','琥珀海岸','雾凇北海','星落环礁'];
const gates=[0,36,130,320];
const ports=['晴帆港','松针岬','风车湾','橘子岛','灯塔镇','金沙埠','赭岩城','乳香洲','白沙市','月牙港','鲸歌湾','霜杉岛','雪钟港','蓝冰峡','极光城','星砂港','珊瑚宫','翡翠岛','珍珠湾','暮星城'];
const names=['海盐','木材','麦粉','香橙','茶叶','丝绸','香料','陶瓷','琥珀','银锭','珍珠','星晶'];
const base=[14,21,17,27,34,58,72,95,132,172,240,330];
// Primary and secondary exports, then local specialty demand
const markets=[[0,4,1],[1,2,3],[2,1,0],[3,0,4],[4,3,2],[5,0,7],[7,1,6],[6,4,5],[0,6,3],[3,5,7],[8,2,9],[1,8,6],[9,4,5],[8,9,7],[5,9,8],[11,3,10],[7,10,11],[6,11,9],[10,0,8],[10,11,5]];
const relics=['铜制星盘','松脂封信','风车齿轮','金叶果核','长明灯芯','流沙瓶','赤陶面具','千年香木','贝雕棋盘','月弧短刀','鲸骨笛','雪松种子','银铃','冰封花','极光石','陨星残片','朱红珊瑚','九色羽','人鱼泪','失落王冠'];
const tales=['指针始终朝向你第一次扬帆的码头。','信里夹着一片松针和一张褪色的潮汐表。','铜齿上刻着磨坊主一家四代的姓名。','水手说，朝晚霞种下它能长出第二个太阳。','熄灭了半个世纪，灯芯竟然还有余温。','细沙从瓶底向上流，正好够唱一支船歌。','潮水漫过时，面具的眼眶会发出低鸣。','木心里留着古老商道上的第一笔交易。','最后一局棋停在涨潮的前一刻。','刀背刻着一艘远洋船绕过礁盘的航迹。','向着北风吹奏，海面下有回声应和。','冻土之下，种皮已经悄悄裂开。','这是送给每一个平安归来的捕鲸人的礼物。','花瓣透明得能看见数百年前的雪。','举到夜空里，会映出从未见过的星座。','曾擦过主桅，落入一汪温暖的泉水。','小小的珊瑚枝上住着一整座城市。','只有背对阳光时，才能数清全部颜色。','一半是盐，一半是月光。','王冠内侧刻着二十座港口的旧名。'];
const ships=['飞鱼号','白鸥号','信风号','金鹿号','晨星号','逐潮号'];
const capacities=[16,24,34,46,60,80], costs=[0,900,3800,14500,46000,138000], levels=[0,12,55,150,330,650];
const mods=['扩建货舱','轻帆索具','议价执照'];
const events=[
 ['海上的小灯','浓雾里传来敲击船舷的声音。两位迷航的渔夫正举着灯，等你靠近。','护送渔船',2,9,'收购渔获',75],
 ['搁浅的信船','邮差把浸湿的信高高举过头顶。海浪正一封封地把它们卷走。','绕路送信',1,6,'打捞漂货',95],
 ['鲸群过境','船腹下传来低沉的歌声。年轻的领航员想要记下鲸群迁徙的路线。','绘制海图',2,10,'搭载观鲸客',105],
 ['礁石边的夜市','几十盏灯笼顺着潮水聚在一起。水上商贩邀请你留下来过节。','参加灯会',1,7,'出租甲板',120],
 ['钟塔上的烟','山顶升起滚滚浓烟。港督派来的快艇正向所有过往的船只求援。','运送淡水',2,12,'出售备用帆',100],
 ['海鸟的礼物','一只信天翁带来了系在腿上的丝带，上面用炭笔写着陌生的坐标。','寻找失主',1,8,'交给收藏家',125]
];
const region=p=>Math.floor(p/5), count=a=>a.filter(Boolean).length, sum=a=>a.reduce((x,y)=>x+y,0);
const chapters=[
 ['初次扬帆','把船上的 6 箱海盐运到风车湾。抵港后出售海盐，赚取第一笔货款。',s=>s.sold,6,120,'箱货物已售'],
 ['熟悉航道','接下码头的委托。到达目的港后，在委托页交付。',s=>s.done,2,240,'份委托'],
 ['远洋准备','在船坞换一艘白鸥号或更大的船。',s=>s.ship,1,350,'级换船'],
 ['群岛来信','在白鸥群岛的每个港口都留下足迹。',s=>count(s.seen.slice(0,5)),5,550,'座港口'],
 ['沙海商路','声望达到 36 后，切换海图，拜访琥珀海岸的三座港口。',s=>count(s.seen.slice(5,10)),3,1100,'座南方港'],
 ['长久的生意','在任意三个港口投资，设立自己的商栈。',s=>count(s.stores),3,1800,'间商栈'],
 ['旧日珍藏','在船坞组织考察，收集白鸥群岛全套遗珍。',s=>count(s.found.slice(0,5)),5,2800,'件遗珍'],
 ['踏入北境','积攒 130 声望，拜访雾凇北海所有港口。',s=>count(s.seen.slice(10,15)),5,4500,'座北境港'],
 ['口口相传','履行贸易约定，让商会的旗帜被更多人记住。',s=>s.done,18,6800,'份委托'],
 ['群星彼岸','达到 320 声望，绘完四片海域的港口图。',s=>count(s.seen),20,12000,'座港口'],
 ['万帆归一','在二十座港口各建立至少一间商栈。',s=>count(s.stores),20,20000,'间商栈'],
 ['逐潮之名','换上最高级的旗舰「逐潮号」。',s=>s.ship,5,38000,'级换船'],
 ['潮汐博物馆','找回二十座港口散落的遗珍，完成航海志。',s=>count(s.found),20,50000,'件遗珍']
];
function fresh(){
 const zero=n=>Array(n).fill(0);
 return {version:1,day:1,port:0,gold:360,rep:0,ship:0,mods:zero(3),cargo:[6,...zero(11)],basis:[60,...zero(11)],seen:[1,...zero(19)],found:zero(20),stores:zero(20),stock:{},taken:[],jobs:[],legs:0,sold:0,done:0,chapter:0,event:-1,log:['第 1 天　继承晴帆港的一艘小船和六箱海盐。'],fleet:[],yearly:0,awards:0,record:0};
}
const completed=(s,r)=>count(s.found.slice(r*5,r*5+5))===5;
const capacity=s=>capacities[s.ship]+s.mods[0]*4+(completed(s,0)?6:0)+(s.story?.path[1]===0?3:0);
const used=s=>sum(s.cargo)+sum(s.jobs.map(j=>j.load));
const season=d=>Math.floor((d-1)/30)%4, cycle=d=>Math.floor((d-1)/10);
const year=d=>Math.ceil(d/120), quota=d=>Math.min(24,6+2*year(d));
const random=n=>{let x=Math.sin(13.3+n*78.233)*43758.5453;return x-Math.floor(x)};
const festival=(p,d)=>(cycle(d)*3+p+5)%12;
function price(s,p,i,buy=false,d=s.day){
 const [a,b,c]=markets[p],t=cycle(d);
 const demand=i===a?.68:i===b?.8:i===c?1.48:1.04;
 const swing=.91+random(t*131+p*17+i)*.18;
 const seasonal=i%4===season(d)?1.1:1;
 const rush=festival(p,d)===i?1.26:1;
 const value=base[i]*swing*seasonal*demand*rush;
 return Math.max(1,Math.round(value*(buy?1.06: .92+s.mods[2]*.012+(completed(s,3)?.03:0))));
}
const stock=(s,i)=>markets[s.port].slice(0,2).includes(i)?Math.max(0,12+region(s.port)*2+s.stores[s.port]*6-(s.stock[s.port+'-'+i]||0)):0;
const weather=(p,d)=>['顺风','微风','平静','逆风','阵雨'][(p*7+Math.floor((d-1)/5)+1)%5];
function route(s,p){
 const gap=Math.abs(region(p)-region(s.port));
 const wind=weather(p,s.day);
 const days=Math.max(1,3+gap*4+(Math.abs(s.port-p)%3)+(wind==='顺风'?-2:wind==='逆风'?2:wind==='阵雨'?1:0)-Math.floor((s.ship+s.mods[1])/3)-(completed(s,2)?1:0)-(gap&&s.story?.path[3]===0?1:0));
 return {wind,days,fee:Math.max(0,days*(3+s.ship*2)+gap*6-(s.story?.path[0]===0?5:0))};
}
const rent=(p,n)=>[0,2,5,10][n]*[1,3,8,18][region(p)];
const income=s=>sum(s.stores.map((n,p)=>rent(p,n)));
const invest=s=>[450,1300,3500][s.stores[s.port]]*[1,3,8,18][region(s.port)];
const upgrade=(s,i)=>[320,1250,5200,21000,84000][s.mods[i]];
const survey=s=>[240,1150,4600,17000][region(s.port)];
function offers(s){
 const r=region(s.port),t=cycle(s.day),p=s.port;
 return [0,1,2].map(k=>{
  const to=r*5+(p+1+(t+k+1)%4)%5;
  const key=[t,p,k].join('-'),item=k===1?markets[p][0]:-1;
  const qty=k===1?5+r:0,load=k===0?3+r:0;
  const pay=Math.floor(([84,115,55][k]*[1,3,8,18][r]+(qty?qty*base[item]:0))*(completed(s,1)?1.25:1));
  return {key,to,load,item,qty,pay,rep:[6,8,4][k],due:s.day+[10,14,7][k]};
 }).filter(j=>!s.taken.includes(j.key));
}
const note=(s,m)=>{s.log.unshift('第 '+s.day+' 天　'+m);s.log.length=Math.min(s.log.length,60)};
const vesselFees=[1500,12500,68000];
const vesselCap=[8,14,22];
const duration=(from,to)=>10+4*Math.abs(region(from)-region(to));
function freight(s,slot,from,to){
 const span=duration(from,to),units=vesselCap[slot]+2*(Math.min(s.stores[from],s.stores[to])-1);
 const gain=(i,d)=>price(s,to,i,false,d)-price(s,from,i,true,d);
 const d=s.day;
 const i=markets[from].slice(0,2).sort((a,b)=>gain(b,d)-gain(a,d))[0];
 return {from,to,due:d+span,units,item:i,profit:Math.max(0,gain(i,d)*units-span*2)};
}
// Each round-trip locks the current spread. Idle ships never incur debt.
function settleFleet(s,end){
 let total=0;
 s.fleet.forEach((ship,k)=>{
  if(!ship.route)return;
  const day=s.day;
  while(ship.route.due<=end){
   const {from,to,due,profit}=ship.route;
   total+=profit;ship.earned+=profit;ship.runs++;
   s.day=due;ship.route=freight(s,k,from,to);
  }
  s.day=day;
 });
 return total;
}
function spendDays(s,n){
 let before=cycle(s.day),old=year(s.day);
 const voyage=settleFleet(s,s.day+n);
 const revenue=income(s)*n+voyage;
 s.day+=n;s.gold+=revenue;
 if(voyage)note(s,'分船回款 +'+voyage+' 金，已自动续航。');
 if(cycle(s.day)!==before){s.stock={};s.taken=[]}
 if(old!==year(s.day)){
  if(s.yearly>=quota(s.day-n)){
   const bonus=old*1200;s.gold+=bonus;s.awards++;s.rep+=18;note(s,'年度授勋，获得 '+bonus+' 金及 18 声望。');
  }else note(s,'新航年开始，年度委托重新计数。');
  s.record=Math.max(s.yearly,s.record);s.yearly=0;
 }
 s.jobs=s.jobs.filter(j=>{if(j.due>=s.day)return true;note(s,'去往'+ports[j.to]+'的委托已过期。');return false});
 return revenue;
}
function act(s,type,a,b){
 const check=(v,m='操作无效')=>{if(!v)throw Error(m)};
 const pay=n=>{check(n>=0&&s.gold>=n,'金币不足');s.gold-=n};
 const at=s.port;
 let msg='';
 check(s.event<0||type==='choice','请先处理航海见闻');
 switch(type){
 case 'buy': case 'sell':{
  const buy=type==='buy';
  check(Number.isInteger(a)&&a>=0&&a<12&&Number.isInteger(b)&&b>0);
  const v=price(s,at,a,buy)*b;
  if(buy){
   check(b<=stock(s,a),'本旬库存不足');check(used(s)+b<=capacity(s),'货舱已满');pay(v);
   s.basis[a]+=v;s.cargo[a]+=b;
   const key=at+'-'+a;s.stock[key]=(s.stock[key]||0)+b;
  }else{
   check(s.cargo[a]>=b,'货物不足');s.basis[a]=Math.round(s.basis[a]*(1-b/s.cargo[a]));s.cargo[a]-=b;s.gold+=v;s.sold+=b;
  }
  msg=(buy?'购入':'售出')+names[a]+' × '+b+'，'+(buy?'−':'+')+v+' 金';break;
 }
 case 'sail':{
  check(Number.isInteger(a)&&ports[a]&&a!==at);check(s.rep>=gates[region(a)],'海域尚未开放');
  const {days,fee}=route(s,a);pay(fee);
  const earnings=spendDays(s,days);
  s.port=a;s.legs++;s.rep+=s.seen[a]?1:5;s.seen[a]=1;
  msg='抵达'+ports[a]+'，航行 '+days+' 天'+(earnings?'，经营收入 '+earnings+' 金':'');
  if(s.legs%3===0)s.event=Math.floor(random(s.legs+s.day*97)*events.length);
  break;
 }
 case 'accept':{
  const j=offers(s).find(j=>j.key===a);
  check(j&&s.jobs.length<3,'最多同时接 3 份');check(used(s)+j.load<=capacity(s),'需要空余货舱');
  s.jobs.push(j);s.taken.push(a);msg='接下前往'+ports[j.to]+'的委托';break;
 }
 case 'drop':case 'deliver':{
  const j=s.jobs.find(j=>j.key===a);check(j);
  if(type==='deliver'){
   check(at===j.to,'尚未到达目的港');
   if(j.qty){const i=j.item;check(s.cargo[i]>=j.qty,'缺少所需货物');s.basis[i]=Math.round(s.basis[i]*(1-j.qty/s.cargo[i]));s.cargo[i]-=j.qty}
   s.gold+=j.pay;s.rep+=j.rep;s.done++;s.yearly++;msg='完成委托，+'+j.pay+' 金，+'+j.rep+' 声望';
  }else msg='已退回委托';
  s.jobs.splice(s.jobs.indexOf(j),1);break;
 }
 case 'fleet':{
  const slot=s.fleet.length;check(slot<3&&count(s.stores)>=2,'需要两座商栈和空余船位');pay(vesselFees[slot]);
  s.fleet.push({route:null,earned:0,runs:0});msg='分船下水，可在商会设置航线';break;
 }
 case 'dispatch':{
  check(Number.isInteger(a)&&s.fleet[a]&&Array.isArray(b));
  const [from,to]=b;check(Number.isInteger(from)&&Number.isInteger(to)&&s.stores[from]&&s.stores[to]&&from!==to);
  s.fleet[a].route=freight(s,a,from,to);msg='分船启航 · '+ports[from]+' → '+ports[to];break;
 }
 case 'ship':check(s.ship<5&&s.rep>=levels[s.ship+1],'声望不足');pay(costs[s.ship+1]);s.ship++;msg='新船下水 · '+ships[s.ship];break;
 case 'upgrade':check([0,1,2].includes(a)&&s.mods[a]<5);pay(upgrade(s,a));s.mods[a]++;msg=mods[a]+'升至 '+s.mods[a]+' 级';break;
 case 'invest':check(s.stores[at]<3);pay(invest(s));s.stores[at]++;s.rep+=3;msg=ports[at]+'商栈 · '+s.stores[at]+' 级';break;
 case 'survey':check(!s.found[at]);pay(survey(s));spendDays(s,3);s.found[at]=1;s.rep+=5;msg='寻获「'+relics[at]+'」 · +5 声望';break;
 case 'work':{const wage=24+region(at)*15;spendDays(s,2);s.gold+=wage;msg='码头帮工两天，工钱 +'+wage+' 金';break}
 case 'choice':{
  const e=events[s.event];check(e&&(a===0||a===1));
  if(!a){spendDays(s,e[3]);s.rep+=e[4];msg=e[2]+'，+'+e[4]+' 声望'}
  else{const tip=e[6]*(region(at)+1);s.gold+=tip;msg=e[5]+'，+'+tip+' 金'}
  s.event=-1;break;
 }
 case 'claim':{
  const c=chapters[s.chapter];check(c&&c[2](s)>=c[3],'目标未完成');
  s.chapter++;s.gold+=c[4];s.rep+=5;msg='完成「'+c[0]+'」，+'+c[4]+' 金，+5 声望';break;
 }
 default:check(false);
 }
 note(s,msg);return msg;
}
function restore(raw){
 const valid=b=>{if(!b)throw Error('存档内容不完整或版本不兼容')};
 valid(typeof raw==='string'&&raw.length<100000);
 const s=JSON.parse(raw),template=fresh(),num=(v,max=1e12,min=0)=>Number.isSafeInteger(v)&&v<=max&&v>=min;
 valid(s&&s.version===1&&num(s.day,1e9,1)&&num(s.port,19)&&num(s.ship,5)&&num(s.chapter,chapters.length)&&num(s.event,events.length-1,-1));
 for(const k of Object.keys(template)){
  if(typeof template[k]==='number'&&k!=='event')valid(num(s[k]));
  if(Array.isArray(template[k]))valid(Array.isArray(s[k]));
 }
 for(const [k,max] of Object.entries({seen:1,found:1,stores:3,mods:5,cargo:110,basis:1000000}))
  valid(s[k].length===template[k].length&&s[k].every(n=>num(n,max)));
 const key=k=>typeof k==='string'&&/^\d{1,9}-(?:1?\d)-[012]$/.test(k);
 valid(s.taken.length<=60&&s.taken.every(key)&&s.jobs.length<=3&&s.log.length<=60&&s.log.every(x=>typeof x==='string'&&x.length<300));
 for(const j of s.jobs)valid(j&&key(j.key)&&num(j.to,19)&&num(j.item,11,-1)&&num(j.qty,8)&&(!j.qty||j.item>=0)&&num(j.load,6)&&num(j.rep,8)&&num(j.pay,10000)&&num(j.due,s.day+14,s.day));
 valid(s.stock&&Object.getPrototypeOf(s.stock)===Object.prototype&&Object.entries(s.stock).every(([k,v])=>/^1?\d-1?\d$/.test(k)&&num(v,36)));
 valid(s.fleet.length<=3);
 for(const v of s.fleet){
  valid(v&&num(v.earned)&&num(v.runs));
  if(v.route===null)continue;
  const t=v.route;
  valid(t&&num(t.from,19)&&num(t.to,19)&&t.from!==t.to&&s.stores[t.from]&&s.stores[t.to]&&num(t.item,11)&&num(t.units,26)&&num(t.profit,30000)&&num(t.due,s.day+22,s.day+1));
 }
 valid(s.seen[s.port]&&s.rep>=gates[region(s.port)]&&used(s)<=capacity(s));
 return s;
}
return {freight,settleFleet,vesselFees,vesselCap,seas,gates,ports,names,base,markets,relics,tales,ships,costs,levels,capacities,mods,events,region,count,chapters,fresh,completed,capacity,used,season,cycle,year,quota,festival,price,stock,weather,route,rent,income,invest,upgrade,survey,offers,act,restore};
})();
if(typeof module!=='undefined'){
 require('./story.js')(Tide);module.exports=Tide;
}else installStory(Tide);
