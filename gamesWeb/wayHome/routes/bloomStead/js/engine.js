'use strict';
const Game=(()=>{
const id='bloomstead';
const ok=(v,msg='无效操作')=>{if(!v)throw Error(msg)},int=(v,max=1e12,min=0)=>Number.isSafeInteger(v)&&v>=min&&v<=max,arr=(a,n,test)=>Array.isArray(a)&&a.length===n&&a.every(test),check=(s,list)=>list.split(' ').forEach(k=>ok(int(s[k])));
// name, petal, center, growing time, selling price, parents
const plants=[
 ['小雏菊','#fffdf0','#efae2d',2,5],['金盏花','#ffb534','#9e4a20',3,9],['薰衣草','#aa8ae0','#644b96',4,13],['虞美人','#ff7355','#672e37',4,15],
 ['粉雪菊','#ffcee2','#da8265',4,18,0,3],['蓝星花','#73c4ff','#fff4be',5,24,0,2],['蜜桃铃','#ff9d77','#ffdd77',5,27,1,3],['夜紫罗','#784caa','#ffe379',6,32,1,2],
 ['月光百合','#fff4bf','#fd8c35',6,40,4,5],['绯红蔷薇','#df3658','#ffbc4e',7,51,6,7],['极光兰','#4ae2cd','#fff5bb',8,62,5,7],['太阳之心','#ffdc38','#de5636',9,85,8,9]
];
const buildings=['花圃扩建','蜂箱','玻璃暖房','自动灌溉'];
const cost=(s,i)=>[95,145,420,700][i]*(s.lv[i]+1)**2;
const caps=[3,5,3,2];
const size=s=>6+s.lv[0]*2,season=s=>Math.floor((s.day-1)/12)%4;
const weather=s=>['晴朗','晴朗','小雨','晴朗','多云','晴朗','小雨','多云','晴朗'][(s.day-1)%9];
const mature=(s,i)=>s.beds[i]&&s.beds[i][1]>=plants[s.beds[i][0]][3];
const quota=s=>5+Math.min(19,Math.floor((s.day-1)/48)*2);
const ready=s=>s.beds.filter((_,i)=>mature(s,i)).length;
function start(){
 const s={id,day:1,cash:60,water:3,lv:[0,0,0,0],open:plants.map((_,i)=>+(i<4)),store:plants.map(()=>0),picked:plants.map(()=>0),beds:[[0,2,0],[2,4,0],[1,2,0],[3,4,0],[0,1,0],null,...Array(6).fill(null)],requests:[0,1,2],jobs:[0,0,0],orders:0,annual:0,medals:0};
 return s
}
function demand(s,i){
 const n=s.jobs[i],k=s.requests[i],qty=2+n%4;
 return {k,qty,pay:Math.ceil(plants[k][4]*qty*(1.9+.1*i))+10+(s.story?.path[0]===1?12:0)}
}
function harvest(s,i){
 const [k]=s.beds[i],qty=2+Number(k%4===season(s))+Number(s.lv[2]===3);
 s.picked[k]+=qty;s.store[k]+=qty;s.beds[i]=null;return qty
}
function move(s,cmd,i){
 const pay=n=>{ok(s.cash>=n,'花币不足');s.cash-=n};
 switch(cmd){
 case 'bed':{
  const [p,k]=i;ok(int(p,size(s)-1)&&int(k,11)&&s.open[k]);
  if(mature(s,p))return '采下 '+harvest(s,p)+' 枝鲜花';
  if(!s.beds[p]){s.beds[p]=[k,0,0];return}
  ok(s.water>0,'今天的水用完啦，明天再来');ok(!s.beds[p][2],'今天已经浇过水了');
  s.water--;s.beds[p][2]=1;return '已浇水，明天额外生长 1 格'
 }
 case 'gather':{
  let n=0;s.beds.forEach((_,j)=>{if(mature(s,j))n+=harvest(s,j)});
  ok(n,'还没有盛开的花');return '共采收 '+n+' 枝'
 }
 case 'fill':ok(int(i,11)&&s.open[i]);for(let j=0;j<size(s);j++)if(!s.beds[j])s.beds[j]=[i,0,0];break;
 case 'day':{
  const bonus=weather(s)==='小雨',income=s.lv[1]*ready(s)*2;
  s.cash+=income;
  s.beds.forEach((b,j)=>{if(b&&!mature(s,j))b[1]=Math.min(plants[b[0]][3],b[1]+1+Number(bonus||b[2]||j<3*s.lv[3])+Number(s.lv[2]>0&&s.day%(4-s.lv[2])===0));if(b)b[2]=0});
  let m=income?'蜂蜜售出 +'+income+' 花币':'';
  if(s.day%48===0){
   if(s.annual>=quota(s)){s.medals++;s.cash+=500;m='获得花展奖章与 500 花币'}
   else m='新的一年，花展订单重新计数';
   s.annual=0
  }
  s.day++;s.water=3;return m
 }
 case 'sell':ok(int(i,11)&&s.store[i]);s.cash+=plants[i][4]*s.store[i];s.store[i]=0;break;
 case 'order':{
  ok(int(i,2));const {k,qty,pay}=demand(s,i);ok(s.store[k]>=qty,'花材不足');s.store[k]-=qty;s.cash+=pay;s.orders++;s.annual++;s.jobs[i]++;
  const pool=s.open.map((x,k)=>x?k:-1).filter(k=>k>=0&&!s.requests.includes(k));
  s.requests[i]=pool[(i+s.jobs[i]*5+s.day)%pool.length];break
 }
 case 'cross':{
  ok(int(i,11,4)&&!s.open[i]);const [a,b]=plants[i].slice(5);ok(s.store[a]>=4&&s.store[b]>=4,'两种亲本各需要 4 枝');pay(i*18);
  s.store[a]-=4;s.store[b]-=4;s.open[i]=1;break
 }
 case 'build':ok(int(i,3)&&s.lv[i]<caps[i]);pay(cost(s,i));s.lv[i]++;break;
 default:ok(false)
 }
}
function load(s){
 ok(s.id===id);check(s,'day cash water orders annual medals');ok(s.day>0&&s.water<=4);
 ok(arr(s.lv,4,(v,i)=>int(v,caps[i]))&&arr(s.jobs,3,v=>int(v))&&arr(s.open,12,(v,i)=>int(v,1,i<4?1:0)));
 ok(arr(s.requests,3,k=>int(k,11)&&s.open[k]===1));
 for(const k of ['picked','store'])ok(arr(s[k],12,v=>int(v)));
 ok(arr(s.beds,12,(v,i)=>v===null||i<size(s)&&arr(v,3,x=>int(x))&&s.open[v[0]]&&v[1]<=plants[v[0]][3]&&v[2]<2));return s
}
return {id,start,move,load,plants,buildings,caps,cost,size,season,weather,mature,quota,ready,demand};
})();
if(typeof module!=='undefined'){
 require('./story.js')(Game);module.exports=Game;
}else installStory(Game);
