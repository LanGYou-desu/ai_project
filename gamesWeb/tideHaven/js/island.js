'use strict';
const Haven=(()=>{
 const directions=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
 const key=(q,r)=>q+','+r;
 // Hexagonal plots share edges. Stationary buildings are also the starting economy.
 const sites=[],index=new Map(),size=1.36;
 const initial={'0,-1':'tower','-2,1':'home','-1,1':'home','2,-3':'mill','-1,3':'dock','1,0':'yard'};
 const groves=['-1,-1','-2,0','-2,2','1,1','2,-1','-3,2','2,-3','0,2','-1,-2','3,-2'];
 const peaks=['0,-2','1,-2','0,-1','0,-3','1,-3','-1,-2','-1,-1','-2,0','-3,0','-3,1','2,-3'];
 for(let r=-3;r<=3;r++)for(let q=-3;q<=3;q++){
  const k=key(q,r);
  if(Math.abs(q+r)>3||['-3,3','3,0','-1,-2','-3,0','0,3','-2,3'].includes(k))continue;
  const ridge=peaks.includes(k),grove=groves.includes(k);
  const height=initial[k]==='tower'?1.56:ridge?1.02:initial[k]==='dock'?.34:.55+(q+2*r+12)%3*.065;
  index.set(k,sites.length);sites.push({id:sites.length,k,q,r,x:Math.sqrt(3)*size*(q+r/2),z:1.5*size*r,height,ridge,grove})
 }
 for(const s of sites){
  const a=directions.map(([q,r])=>index.get(key(q+s.q,r+s.r)));
  s.near=a.filter(Number.isInteger);s.edge=a.indexOf(undefined);s.coast=s.edge>=0
 }
 const lots={
  home:{name:'海风居',cost:5,desc:'可安置 4 人。邻接菜园再多住 1 人。',up:'增加 3 个床位。'},
  farm:{name:'菜园',cost:4,desc:'每天产 3 份食物。邻接风车多产 2 份。',up:'每天额外产 2 份食物。'},
  yard:{name:'木工坊',cost:6,desc:'每天产 2 块木料。每片相邻的未开发树林再产 1 块，最多加 3 块。',up:'每天额外产 2 块木料。'},
  dock:{name:'渔港',cost:7,desc:'仅限海岸。每天捕获 5 份食物，风暴天停航。',up:'每天额外捕获 3 份，风暴天仍能捕获 3 份。'},
  mill:{name:'风车',cost:7,desc:'每天蓄 1 格电，高地多蓄 1 格。还能带动相邻菜园。',up:'每天额外蓄 1 格电。'},
  tower:{name:'归航灯塔',cost:0,desc:'修复三级灯塔，最后一夜照亮海峡。',up:'修复一级灯塔，消耗 12 块木料和 8 格电。'}
 };
 const arrivals=[4,5,6,5,6,6],storms=[5,10,15,18];
 const letters=[
  [2,'浮木上的名字','修船匠阿荻认出漂来的木板，那是旧校舍的窗框。她问能否先把木料留给孩子们。',['搭起临时教室','木料 −4，床位 +3',{wood:-4,beds:3}],['回收窗框','木料 +5',{wood:5}]],
  [5,'暴雨里的白帆','礁石后面有艘小船躲雨。船上的人愿意拿蓄电池换吃的。',['分出热汤','食物 −6，电量 +6',{food:-6,charge:6}],['教他们辨认航道','木料 +3',{wood:3}]],
  [8,'一袋老种子','邮差捎来了祖母留下的种子。最后一行字写着「一半分给邻居，另一半留给春天」。',['建公共苗圃','木料 −5，每天食物 +2',{wood:-5,harvest:2}],['煮一锅杂粮粥','食物 +10',{food:10}]],
  [11,'灯室的抽屉','旧值班簿里夹着一张接线图。阿荻的父亲曾打算把废弃的雾笛改成发电机。',['照图改造','木料 −7，每天电量 +1',{wood:-7,dynamo:1}],['拆回铜线','电量 +5',{charge:5}]],
  [14,'门牌号','最后两班船要到了。在等船名单里，你看见了失联多年的守灯人。',['把仓房改成客房','木料 −6，床位 +5',{wood:-6,beds:5}],['给船队装补给','食物 −8，木料 +10',{food:-8,wood:10}],['把名单贴在码头','保留现有储备',{}]],
  [17,'海峡那一边','守灯人的来信只有一句话。「最后一程不用来接，灯亮着，我就认得路。」',['点亮测试灯','电量 −3，食物 +12',{charge:-3,food:12}],['修整栈桥','木料 +4',{wood:4}]]
 ].map(([day,title,text,...choices])=>({day,title,text,choices}));
 const endings=[
  ['暂别潮汐镇','雾合拢了。没能靠岸的人被送往对岸过冬。阿荻把钥匙挂回门边，约好春天一起回来修灯。'],
  ['海上的一盏灯','灯塔穿过了风暴。守灯人背着帆布包走下跳板，挨家敲门报平安。风浪渐渐平静，大家约定明年春天再把码头往海里延伸一段。'],
  ['四十盏窗灯','最后一艘船靠上栈桥，四十个人都住进了亮着灯的屋子。天刚蒙蒙亮，孩子们就在旧校舍的窗框上挂出了新镇名。']
 ];
 function create(free=false){
  const board=sites.map(s=>initial[s.k]?{type:initial[s.k],lv:initial[s.k]==='tower'?0:1}:null);
  return {board,free,day:1,wood:14,food:15,charge:0,pop:8,waiting:0,beds:0,harvest:0,dynamo:0,acted:false,letter:-1,end:-1,starved:0}
 }
 const tower=sites.find(s=>initial[s.k]==='tower').id;
 const cap=n=>Math.max(0,Math.min(999,n));
 function report(s){
  const storm=storms.includes(s.day);
  const r={beds:s.beds,wood:1,food:s.harvest,charge:s.dynamo,need:Math.ceil(s.pop/3),storm};
  for(const site of sites){
   const b=s.board[site.id];if(!b)continue;
   const has=type=>Number(site.near.some(i=>s.board[i]?.type===type)),extra=b.lv-1;
   switch(b.type){
    case 'home':r.beds+=4+3*extra+has('farm');break;
    case 'farm':r.food+=3+2*extra+2*has('mill');break;
    case 'yard':r.wood+=2+2*extra+Math.min(3,site.near.filter(i=>sites[i].grove&&!s.board[i]).length);break;
    case 'dock':r.food+=(storm?0:5)+3*extra;break;
    case 'mill':r.charge+=1+Number(site.ridge)+extra;break
   }
  }
  return r
 }
 function available(s){return s.end===-1&&s.letter===-1}
 function quote(s,id,type){
  const site=sites[id],old=s.board[id];
  if(!Number.isInteger(id)||!site||!available(s))return {error:'当前无法施工'};
  if(!s.free&&s.acted)return {error:'今天已施工，请先结束这一天。'};
  let cost=0,charge=0,next=null;
  if(type==='remove'){
   if(!s.free||!old||id===tower)return {error:'只能在自由模式拆除普通建筑。'}
  }else if(type==='upgrade'){
   if(!old)return {error:'先选择已有建筑。'};
   if(old.type==='tower'){
    if(old.lv>=3)return {error:'灯塔已修好。'};
    cost=12;charge=8
   }else{
    if(old.lv===2)return {error:'已升到最高级。'};
    cost=lots[old.type].cost+2
   }
   next={type:old.type,lv:old.lv+1}
  }else{
   if(!Object.hasOwn(lots,type)||type==='tower'||old)return {error:'请选择空地。'};
   if(type==='dock'&&!site.coast)return {error:'渔港需要靠海。'};
   cost=lots[type].cost;next={type,lv:1}
  }
  if(s.free)cost=charge=0;
  if(s.wood<cost||s.charge<charge)return {error:'还需要 '+[s.wood<cost?(cost-s.wood)+' 块木料':'',s.charge<charge?(charge-s.charge)+' 格电':''].filter(Boolean).join('、')};
  const board=s.board.slice();board[id]=next;
  return {cost,charge,next,after:report({...s,board})}
 }
 function settle(s){
  const n=Math.max(0,Math.min(report(s).beds-s.pop,s.waiting));s.pop+=n;s.waiting-=n
 }
 function build(s,id,type){
  const q=quote(s,id,type);if(q.error)return q.error;
  s.board[id]=q.next;s.wood-=q.cost;s.charge-=q.charge;s.acted=!s.free;
  if(!s.free)settle(s);
  return ''
 }
 function afford(s,changes){return Object.entries(changes).every(([k,n])=>s[k]+n>=0)}
 function decide(s,i){
  const changes=letters[s.letter]?.choices[i]?.[2];
  if(!Number.isInteger(i)||!changes||!afford(s,changes))return false;
  for(const [k,n] of Object.entries(changes))s[k]=cap(s[k]+n);
  s.letter=-1;settle(s);return true
 }
 function advance(s){
  if(!available(s)||s.free)return;
  const r=report(s),bonus=s.acted?0:3;
  s.wood=cap(s.wood+r.wood+bonus);s.charge=cap(s.charge+r.charge);
  const deficit=Math.max(0,r.need-s.food-r.food);
  s.food=cap(s.food+r.food-r.need);
  const displace=deficit?Math.min(s.pop,2*deficit):0;
  s.pop-=displace;s.waiting+=displace;s.starved+=Number(deficit>0);
  const arrivalsToday=s.day%3===0?arrivals[s.day/3-1]:0;
  s.waiting+=arrivalsToday;
  if(!deficit)settle(s);
  const summary={bonus,displace,arrivals:arrivalsToday};
  if(s.day===18){
   s.end=s.board[tower].lv===3&&s.pop>=30?(s.pop===40&&s.food>=10&&s.charge>=8?2:1):0
  }else{
   s.day++;s.letter=letters.findIndex(e=>e.day===s.day);s.acted=false
  }
  return summary
 }
 // Store commands instead of trusting serialized resource totals.
 function replay(ops,free=false){
  if(!Array.isArray(ops)||ops.length>12000)throw Error('无效记录');
  const s=create(free);
  for(const op of ops){
   if(!Array.isArray(op))throw Error('无效操作');
   const [a,b,c]=op;
   const ok=a==='day'?advance(s):a==='choice'?decide(s,b):a==='build'&&typeof c==='string'&&!build(s,b,c);
   if(!ok)throw Error('无效航程')
  }
  return s
 }
 return {sites,tower,size,lots,letters,endings,storms,arrivals,initial,create,report,quote,build,advance,decide,afford,replay}
})();
if(typeof module!=='undefined')module.exports=Haven;
