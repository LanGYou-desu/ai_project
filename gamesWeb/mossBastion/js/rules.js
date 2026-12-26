'use strict';
const Keep=(()=>{
 const towers=[
  {name:'哨箭塔',price:55,range:3.72,delay:.51,damage:11,color:'#ffcd64',note:'射速快，优先拦截轻甲和疾行敌人。'},
  {name:'熔火炮',price:90,range:3.26,delay:1.59,damage:32,color:'#ff7745',note:'炮弹波及半径 1.38 内的所有敌人。'},
  {name:'霜晶塔',price:70,range:3.45,delay:.94,damage:11,color:'#75edff',note:'无视护甲。命中后使附近敌人减速 46%。'},
  {name:'弧光塔',price:105,range:3.63,delay:1.17,damage:24,color:'#ce99ff',note:'无视护甲。闪电最多跳向两个邻近目标。'}
 ];
 const foes=[
  ['苔团',39,1.44,0,7,1,'成群穿过林间小径。'],
  ['赤尾',30,2.59,0,7,1,'移动很快，留心队尾。'],
  ['岩甲卫',98,1.08,.53,13,2,'物理伤害减半，怕霜晶和弧光。'],
  ['花冠灵',72,1.4,.08,13,2,'每秒治疗附近同伴，无法自愈。'],
  ['暮影',62,2.03,.18,11,2,'抵抗大部分减速。'],
  ['荆棘王',590,.89,.28,55,6,'体型巨大，突破防线扣除 6 点城防。']
 ].map(([name,hp,speed,armor,bounty,loss,note],id)=>({id,name,hp,speed,armor,bounty,loss,note}));
 const chapters=['青苔林地','琥珀峡谷','霜白山口'];
 const stages=[
  ['风车哨口','城里的风车一夜没停。守林人捎来一颗黑色的种子，壳上刻着王室的纹章。','弯道能让一座塔多射几轮。'],
  ['蕨叶小径','种子裂开了。里面没有果仁，只有一小截仍在跳动的树根。','用霜晶塔减速赤尾，再用炮火覆盖群敌。'],
  ['长桥堡','第一头荆棘王倒在桥头。它的角上，系着十年前失踪的园丁伊芙的红发带。','最后一波有荆棘王。把弧光塔调为强敌优先。'],
  ['落叶渡','守军翻过山脊，发现整片山谷的溪流都在倒着流，水里满是金色孢子。','花冠灵会治疗同伴，集中火力先击倒它。'],
  ['赤枫回廊','找到伊芙的野营地了。日记说，城堡用来发电的水晶，其实是从母树身上切下的根。','暮影抵抗减速，记得在终点补一座快射塔。'],
  ['余烬门','第二头荆棘王为保护一株幼苗挡下最后一炮。指挥官第一次下令收起火把。','炮塔清理密集阵形，弧光对付岩甲卫。'],
  ['雪松前线','雪地里有一串脚印通往冰河。伊芙还活着。她说，母树只是在找回自己的心脏。','两道弯路交会处适合升级，别忘了扩大射程。'],
  ['封冻河谷','伊芙把水晶埋进冻土。要等到第一缕阳光，根须才会停止攻击。','冰封时瞄准聚集的敌人释放陨火。'],
  ['黎明之约','太阳越过雪线，最后一头荆棘王伏在新枝下。苔堡的灯熄灭了。过了一会儿，每一扇窗前都亮起了一朵小花。','守住最后六波，等待母树苏醒。']
 ];
 const ways=[
  [[-10.5,.9],[-8.3,.2],[-7.6,-3.65],[-5,-4.5],[-2.6,-3.7],[-2.6,2.5],[-.6,4.4],[2,4.05],[3.1,1.6],[3,-1.7],[4.2,-2.5],[8.7,-2.5],[9.7,-1.85]],
  [[-10.5,-2.8],[-7.5,-2.4],[-6.6,2.8],[-5.4,4.4],[-2.6,4.3],[-1.8,1.4],[-1.8,-3.4],[.1,-4.65],[2.6,-3.9],[3.2,-.3],[4.5,1.7],[8.5,1.7],[9.7,.8]],
  [[-10.5,2.9],[-7.6,3.6],[-6,1],[-6,-3.4],[-3.6,-4.6],[-.9,-3.6],[-.5,1.4],[.9,3.9],[3.5,3.4],[4,.1],[4.7,-1],[8.4,-1],[9.7,-1.7]]
 ];
 const pads=[
  [[-9.88,-2.94],[-5.2,-1.4],[-5,2.5],[-.2,-3.25],[.1,1.35],[2.4,-4.5],[5.35,.2],[5.5,3.55],[8.1,-.1]],
  [[-8.9,.7],[-4.45,.75],[-4.45,-3.3],[-.1,3.15],[.67,-1.33],[3.1,3.9],[5,-2.1],[6,4.15],[8,-.8]],
  [[-8.35,.55],[-3.4,-1.4],[-3.3,2.5],[-8.25,-3.5],[1.9,-3.2],[1.8,1.15],[5.1,-3.65],[6,2.1],[8,1.15]]
 ];
 const targets=['最前','强敌','最快'];
 const spells=[{name:'陨火',time:17,r:2.75},{name:'冰封',time:24}];
 const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
 function road(points){
  const path=[];
  let length=0;
  function add(x,z){
   const prev=path.at(-1);if(prev)length+=dist(prev,{x,z});
   path.push({x,z,d:length})
  }
  for(let i=0;i<points.length-1;i++){
   const [a,b,c,d]=[-1,0,1,2].map(j=>points[Math.max(0,Math.min(i+j,points.length-1))]);
   for(let k=0;k<22;k++){
    const t=k/22;
    const v=[0,1].map(u=>b[u]+.5*t*(c[u]-a[u]+t*(2*a[u]-5*b[u]+4*c[u]-d[u]+t*(3*(b[u]-c[u])+d[u]-a[u]))));
    add(...v)
   }
  }
  add(...points.at(-1));
  function at(distance){
   const d=Math.min(length,Math.max(0,distance));
   let l=0,r=path.length-1;
   while(r-l>1){const mid=(l+r)>>1;if(path[mid].d<=d)l=mid;else r=mid}
   const a=path[l],b=path[r],q=(d-a.d)/(b.d-a.d);
   return {x:a.x+(b.x-a.x)*q,z:a.z+(b.z-a.z)*q,dir:Math.atan2(b.x-a.x,b.z-a.z)}
  }
  return {path,length,at}
 }
 const roads=ways.map(road);
 function stats(t){
  const base=towers[t.type],n=t.lv-1;
  return {...base,damage:Math.round(base.damage*[1,1.73,2.92][n]),delay:base.delay*(1-.075*n),range:base.range+.31*n,
   upgrade:n===2?0:Math.round(base.price*[.91,1.46][n]),refund:Math.floor(t.paid*.72)}
 }
 function load(raw){
  const best=Array(9).fill(0);
  for(let i=0;i<9;i++){
   const n=raw?.best?.[i];if(!Number.isInteger(n)||n<1||n>3)break;
   best[i]=n
  }
  const open=best.filter(Boolean).length;
  return {best,level:Math.min(open,8,Number.isInteger(raw?.level)&&raw.level>=0?raw.level:8),record:open===9&&Number.isSafeInteger(raw?.record)&&raw.record>0?raw.record:0,mute:!!raw?.mute}
 }
 function create(level=0,endless=false){
  const map=(level+Math.floor(level/3))%3;
  const state={level,endless,map,season:Math.floor(level/3),road:roads[map],pads:pads[map].map(([x,z])=>({x,z,tower:null})),
   lives:12,gold:155+level*17,wave:0,waves:endless?Infinity:4+Math.floor(level/3),phase:'ready',
   time:0,next:0,queue:[],enemies:[],events:[],id:0,cool:[0,0],kills:0};
  state.pads[1].tower={type:0,lv:1,cd:0,paid:55,priority:0};
  return state
 }
 function lineUp(s){
  const n=s.wave+1,l=s.level,arr=[];
  const size=6+Math.floor(l*.65)+2*n;
  for(let i=0;i<size;i++){
   let type=0;
   if(n+l>=2&&i%4===2)type=1;
   if(n+l>=4&&i%5===3)type=2;
   if(l>=3&&i%7===4)type=3;
   if(l>=4&&n>1&&i%6===0)type=4;
   if(l>=5&&n>=3&&i%7===1)type=2;
   if(l>=6&&n>=4&&i%5===2)type=4;
   arr.push(type)
  }
  if(s.endless?n%3===0:l%3===2&&n===s.waves)arr.splice(Math.floor(size*.48),0,5);
  if(s.endless&&n>=9)arr.push(5);
  return arr
 }
 function wave(s){
  if(s.phase!=='ready')return false;
  s.queue=lineUp(s);s.wave++;s.phase='active';s.next=0;return true
 }
 function tower(s,id,op){
  const pad=s.pads[id];if(!Number.isInteger(id)||!pad||!['active','ready'].includes(s.phase))return false;
  const t=pad.tower;
  if(!t){
   const a=towers[op];if(!Number.isInteger(op)||!a||s.gold<a.price)return false;
   s.gold-=a.price;pad.tower={type:op,lv:1,cd:0,paid:a.price,priority:0}
  }else if(op==='up'){
   const price=stats(t).upgrade;if(!price||s.gold<price)return false;
   t.lv++;t.paid+=price;s.gold-=price
  }else if(op==='sell'){
   s.gold+=stats(t).refund;pad.tower=null
  }else if(op==='aim')t.priority=(t.priority+1)%3;
  else return false;
  return true
 }
 function event(s,kind,x,z,data={}){
  s.events.push({kind,x,z,...data})
 }
 function hit(s,e,damage,magic){
  if(e.hp<=0)return;
  e.hp-=damage*(magic?1:1-foes[e.type].armor);
  if(e.hp<=0){
   const reward=foes[e.type].bounty;
   s.gold+=reward;s.kills++;event(s,'down',e.x,e.z,{reward})
  }
 }
 function select(list,priority){
  const score=e=>priority===1?e.max:priority===2?e.speed:e.d;
  return list.reduce((a,b)=>score(a)>=score(b)?a:b)
 }
 function shoot(s,p,t){
  const a=stats(t),enemies=s.enemies.filter(e=>e.hp>0);
  const targets=enemies.filter(e=>dist(e,p)<=a.range);
  if(!targets.length)return;
  const e=select(targets,t.priority);
  t.cd=a.delay;t.dir=Math.atan2(e.x-p.x,e.z-p.z);
  const arc=(a,b,chain=false)=>event(s,'shot',a.x,a.z,{toX:b.x,toZ:b.z,type:t.type,chain});
  arc(p,e);
  hit(s,e,a.damage,t.type>=2);
  if(t.type===1||t.type===2){
   for(const q of enemies){
    if(dist(q,e)>(t.type===1?1.38:1.05))continue;
    if(t.type===2)q.slow=1.75;
    if(q!==e)hit(s,q,a.damage*.69,t.type===2)
   }
  }
  if(t.type===3){
   const used=new Set([e]);let last=e;
   for(let i=0;i<2;i++){
    const next=enemies.filter(q=>q.hp>0&&!used.has(q)&&dist(q,last)<2.55).sort((a,b)=>dist(a,last)-dist(b,last))[0];
    if(!next)break;
    arc(last,next,true);hit(s,next,a.damage*(.78-i*.18),true);used.add(next);last=next
   }
  }
 }
 function cast(s,k,x,z){
  if(s.phase!=='active'||![0,1].includes(k)||s.cool[k]>0)return false;
  const list=s.enemies.filter(e=>e.hp>0&&(k===1||dist(e,{x,z})<=spells[0].r));
  if(!list.length)return false;
  s.cool[k]=spells[k].time;
  if(k===0){
   event(s,'fire',x,z);for(const e of list)hit(s,e,90+s.level*13,true)
  }else{
   for(const e of list){e.freeze=e.type===5?1.65:3.35;event(s,'ice',e.x,e.z)}
  }
  return true
 }
 function step(s,dt){
  if(s.phase!=='active')return;
  s.time+=dt;
  for(let i=0;i<2;i++)s.cool[i]=Math.max(0,s.cool[i]-dt);
  s.next-=dt;
  if(s.queue.length&&s.next<=0){
   const type=s.queue.shift(),f=foes[type];
   const mult=(1+s.level*.163+s.level*s.level*.009)*(1+(s.wave-1)*.173)*(s.endless?1.115**Math.max(0,s.wave-3):1);
   const hp=Math.ceil(f.hp*mult);
   s.enemies.push({...s.road.at(0),d:0,type,id:++s.id,hp,max:hp,speed:f.speed*(1+.019*s.level),slow:0,freeze:0,heal:1});
   s.next=Math.max(.42,1.025-s.wave*.038-s.level*.031)+(type===5?.75:0)
  }
  for(const e of s.enemies){
   if(e.hp<=0)continue;
   e.freeze=Math.max(0,e.freeze-dt);e.slow=Math.max(0,e.slow-dt);
   if(e.freeze>0)continue;
   e.d+=e.speed*dt*(e.slow?(e.type===4?.91:.54):1);
   Object.assign(e,s.road.at(e.d));
   if(e.d>=s.road.length){
    e.hp=0;s.lives=Math.max(0,s.lives-foes[e.type].loss);event(s,'leak',e.x,e.z);
    if(s.lives===0){s.phase='lost';return}
   }else if(e.type===3&&(e.heal-=dt)<=0){
    e.heal=1;
    for(const q of s.enemies)if(q!==e&&q.hp>0&&q.hp<q.max&&dist(e,q)<2.1){
     q.hp=Math.min(q.max,q.hp+e.max*.057);event(s,'heal',q.x,q.z)
    }
   }
  }
  for(const p of s.pads)if(p.tower){
   const t=p.tower;
   if((t.cd-=dt)<=0)shoot(s,p,t)
  }
  s.enemies=s.enemies.filter(e=>e.hp>0);
  if(!s.enemies.length&&!s.queue.length){
   if(s.wave===s.waves)s.phase='won';
   else{s.phase='ready';s.gold+=30;s.cool=s.cool.map(t=>Math.max(0,t-5));event(s,'bonus',0,0)}
  }
 }
 function tick(s,dt){
  const time=Math.min(.5,dt);
  for(let t=0;t<time;t+=1/60)step(s,Math.min(time-t,1/60))
 }
 const stars=s=>s.phase==='won'?(s.lives===12?3:s.lives>=6?2:1):0;
 function record(save,s){
  if(s.endless){save.record=Math.max(save.record,s.wave-Number(s.phase!=='ready'));return}
  if(s.phase==='won')save.best[s.level]=Math.max(save.best[s.level],stars(s))
 }
 return {towers,foes,stages,chapters,roads,spells,targets,load,create,lineUp,wave,tower,cast,tick,stats,dist,stars,record}
})();
if(typeof module!=='undefined')module.exports=Keep;
