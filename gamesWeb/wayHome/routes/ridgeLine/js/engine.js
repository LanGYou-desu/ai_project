'use strict';
const Game=(()=>{
const id='ridgeLine';
const ok=(v,msg='无效操作')=>{if(!v)throw Error(msg)},int=(v,max=1e12,min=0)=>Number.isSafeInteger(v)&&v>=min&&v<=max,arr=(a,n,test)=>Array.isArray(a)&&a.length===n&&a.every(test),check=(s,list)=>list.split(' ').forEach(k=>ok(int(s[k])));
// Station position, name and opening phase. Routes run as directed loops.
const stops=[
 [195,277,'松山'],[433,180,'书院'],[665,311,'中央'],[430,480,'花市'],[789,523,'南港'],
 [141,485,'西堤'],[733,104,'北门'],[893,311,'机场'],
 [259,104,'白塔'],[578,618,'会展'],[555,341,'剧场'],
 [897,146,'望海'],[255,610,'公园'],[392,315,'市府'],
 [98,133,'茶谷'],[895,637,'新城'],[580,83,'云台']
];
const names=['丹霞线','碧川线','藤花线','朝阳线','深海线'],colors=['#e34f38','#049783','#815aca','#ec951a','#2768a6'];
const count=s=>5+s.area*3,active=s=>Math.min(5,2+s.area);
const seasons=['河湾老城','北门新区','会展半岛','西岸绿带','远山都会'];
const caps=[6,5,4],stats=['列车扩编','增开班次','增设站台'],price=(s,i)=>[95,175,140][i]*(s.lv[i]+1)**2;
const expand=s=>[300,1100,3300,8000][s.area],need=s=>[80,350,960,2400][s.area];
const limit=s=>14+5*s.lv[2]+(s.story?.path[0]===0?3:0)+(s.story?.path[5]===0?5:0);
const capacity=s=>4+s.lv[0]*2+(s.story?.path[0]===1?1:0),steps=s=>5+s.lv[1]+(s.story?.path[5]===1?1:0);
const goal=s=>Math.min(350,60+10*Math.floor((s.day-1)/7)+15*s.area);
const queue=(s,i)=>s.wait[i].length,all=s=>s.wait.reduce((x,q)=>x+q.length,0);
const focus=s=>s.day%4===0?(s.day*3+1)%count(s):-1;
function add(s){
 const n=count(s);
 for(let i=0;i<n;i++){
  const m=2+Math.floor(s.area/2)+Number((i+s.day)%3===0)+Math.min(3,Math.floor(s.day/21));
  for(let j=0;j<m;j++){
   let to=(i+1+(s.day*7+j*5+i*3+j*j)%(n-1))%n;
   if(focus(s)>=0&&focus(s)!==i&&j%2===0)to=focus(s);
   s.wait[i].push(to)
  }
 }
}
function start(){
 const s={id,day:1,cash:160,area:0,lv:[0,0,0],lines:[[0,1,2,3],[3,4,2],[],[],[]],wait:stops.map(()=>[]),pos:[0,0,0,0,0],done:0,lost:0,week:0,stars:0,record:0,report:null};
 add(s);return s
}
function routes(s){
 const n=count(s);
 const dist=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?0:Infinity));
 for(const list of s.lines)if(list.length>=2)list.forEach((p,j)=>dist[p][list[(j+1)%list.length]]=1);
 for(let k=0;k<n;k++)for(let i=0;i<n;i++)for(let j=0;j<n;j++)dist[i][j]=Math.min(dist[i][j],dist[i][k]+dist[k][j]);
 return dist
}
function run(s){
 const reserved=s.story.ticket?.[0],before=s.cash;
 const dist=routes(s),uses=s.lines.map(()=>0),trace=[];
 let delivered=0;
 for(let t=0;t<steps(s);t++){
  // Board first. Transfers are allowed only after every train has moved.
  const arrivals=[],snapshot=[];
  s.lines.forEach((list,i)=>{
   if(list.length<2)return;
   const p=list[s.pos[i]],next=(s.pos[i]+1)%list.length,q=list[next];
   let load=0;
   s.wait[p]=s.wait[p].filter(dest=>{
    if(load===capacity(s)||dist[p][dest]!==1+dist[q][dest]||!Number.isFinite(dist[p][dest]))return true;
    load++;if(q===dest)delivered++;else arrivals.push([q,dest]);return false
   });
   snapshot.push({i,p,q,load});uses[i]+=load;s.pos[i]=next;
  });
  Game.boardSpecial(s,snapshot,dist);
  arrivals.forEach(([p,q])=>s.wait[p].push(q));trace.push(snapshot)
 }
 let lost=0;
 s.wait.forEach(q=>{if(q.length>limit(s))lost+=q.splice(0,q.length-limit(s)).length});
 s.done+=delivered;s.lost+=lost;s.week+=delivered;
 const earned=12+(s.story?.path[2]===0?18:0)+delivered*(5+s.area),prize=s.day%7===0&&s.week>=goal(s)?120*(s.area+1):0;
 if(s.day%7===0){s.record=Math.max(s.record,s.week);s.week=0;if(prize)s.stars++}
 s.cash+=earned+prize;s.report={delivered,lost,earned,prize,uses,extra:s.cash-before-earned-prize,served:reserved!==undefined&&!s.story.ticket};

 s.day++;add(s);return trace
}
function move(s,cmd,v){
 const pay=n=>{ok(s.cash>=n,'建设金不足');s.cash-=n};
 switch(cmd){
 case 'edit':{
  const [i,p]=v;ok(int(i,active(s)-1)&&int(p,count(s)-1));
  const l=s.lines[i];if(l.includes(p))l.splice(l.indexOf(p),1);
  else{ok(l.length<7,'单线最多七站，请改用其他线路');l.push(p)}
  s.pos[i]=0;break
 }
 case 'clear':ok(int(v,active(s)-1));s.lines[v]=[];s.pos[v]=0;break;
 case 'reverse':ok(int(v,active(s)-1));s.lines[v].reverse();s.pos[v]=0;break;
 case 'run':return run(s);
 case 'build':ok(int(v,2)&&s.lv[v]<caps[v]);pay(price(s,v));s.lv[v]++;break;
 case 'expand':{
  ok(s.area<4&&s.done>=need(s),'累计客运量不足');pay(expand(s));const first=count(s);s.area++;
  for(let i=first;i<count(s);i++)s.wait[i].push(0,1,2,3);break
 }
 default:ok(false)
 }
}
function load(s){
 ok(s.id===id);check(s,'day cash area done lost week stars record');
 ok(s.area<=4&&s.day>0&&arr(s.lv,3,(v,i)=>int(v,caps[i]))&&arr(s.pos,5,x=>int(x,6)));
 ok(arr(s.lines,5,(a,i)=>Array.isArray(a)&&a.length<=7&&(i<active(s)||!a.length)&&new Set(a).size===a.length&&a.every(x=>int(x,count(s)-1))&&s.pos[i]<Math.max(1,a.length)));
 ok(arr(s.wait,17,(q,i)=>Array.isArray(q)&&(i<count(s)||!q.length)&&q.length<=80&&q.every(x=>int(x,count(s)-1)&&x!==i)));
 if(s.report!==null){check(s.report,'delivered lost earned prize');ok(s.report.extra===undefined||int(s.report.extra));ok(arr(s.report.uses,5,x=>int(x)))}
 return s
}
return {id,stops,names,colors,count,active,seasons,stats,caps,price,expand,need,limit,capacity,steps,goal,all,focus,queue,routes,start,move,load};
})();
if(typeof module!=='undefined'){
 require('./story.js')(Game);module.exports=Game;
}else installStory(Game);
