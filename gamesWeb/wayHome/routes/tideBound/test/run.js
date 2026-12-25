'use strict';
const assert=require('node:assert/strict'),g=require('../js/engine');
let tests=0;
function test(label,fn){const s=g.fresh();fn(s,(...a)=>g.act(s,...a));assert.deepEqual(g.restore(JSON.stringify(s)),s);tests++;console.log('✓ '+label)}
test('开局盐运、代运、声望与章节', (s,a)=>{
 const j=g.offers(s)[0];a('accept',j.key);assert.equal(g.used(s),9);
 a('sail',2);a('sell',0,6);a('deliver',j.key);a('claim');
 assert.equal(s.day,4);assert.equal(s.rep,16);assert.equal(s.gold,693);assert.equal(s.chapter,1);assert.equal(g.used(s),0)
});
test('交易非法参数不改变状态',(s,a)=>{
 const initial=JSON.stringify(s);
 for(const b of [0,-1,NaN,1.2,13,Infinity,'2'])assert.throws(()=>a('buy',0,b));
 assert.throws(()=>a('sell',0,7));assert.throws(()=>a('buy',6,1));assert.equal(JSON.stringify(s),initial)
});
test('同港往返不能凭空套利',(s,a)=>{
 s.mods[2]=5;s.found.fill(1);
 for(let i=0;i<12;i++)for(let p=0;p<20;p++)for(let t=1;t<123;t+=10)assert.ok(g.price(s,p,i,true,t)>=g.price(s,p,i,false,t))
});
test('库存跨旬重置，部分出售保留成本',(s,a)=>{
 a('buy',0,4);assert.equal(g.stock(s,0),8);a('sell',0,5);assert.equal(s.basis[0],52);
 for(let i=0;i<5;i++)a('work');assert.equal(g.stock(s,0),12)
});
test('耗尽资金仍能出港',(s,a)=>{s.gold=0;assert.throws(()=>a('sail',2));a('work');a('sail',2);assert.equal(s.port,2)});
test('未解锁海域及无效港口无法驶入',(s,a)=>{for(const p of [0,5,-1,null,1.4,25])assert.throws(()=>a('sail',p));s.rep=36;a('sail',5);assert.equal(s.port,5)});
test('换船与改装上限',(s,a)=>{
 s.rep=1000;s.gold=900000;for(let i=0;i<5;i++){a('ship');a('upgrade',0)}
 assert.throws(()=>a('ship'));assert.throws(()=>a('upgrade',0));assert.equal(g.capacity(s),100)
});
test('采购交付扣除真实库存',(s,a)=>{
 const j=g.offers(s)[1];a('accept',j.key);a('sail',j.to);a('deliver',j.key);assert.equal(s.cargo[0],1);assert.equal(s.basis[0],10);assert.throws(()=>a('deliver',j.key))
});
test('退回不能重复接取，逾期归还代运舱位',(s,a)=>{
 const [j,,k]=g.offers(s);a('accept',k.key);a('drop',k.key);assert.throws(()=>a('accept',k.key));
 a('accept',j.key);for(let i=0;i<5;i++)a('work');assert.equal(s.jobs.length,1);a('work');assert.equal(s.jobs.length,0);assert.equal(g.used(s),6)
});
test('事件阻止绕过且可以跨存档恢复',(s,a)=>{
 a('sail',1);a('sail',2);a('sail',4);assert.ok(s.event>=0);assert.throws(()=>a('work'));let t=g.restore(JSON.stringify(s));g.act(t,'choice',1);assert.equal(t.event,-1);assert.ok(t.gold>s.gold)
});
test('投资和订单续航结算',(s,a)=>{
 s.gold=50000;a('invest');assert.throws(()=>a('fleet'));a('sail',2);a('invest');a('fleet');a('dispatch',0,[0,2]);
 const old=s.gold,profit=s.fleet[0].route.profit;assert.ok(profit>0);
 for(let i=0;i<5;i++)a('work');
 assert.equal(s.gold-old,120+40+profit);assert.equal(s.fleet[0].runs,1);
 assert.equal(s.fleet[0].route.due,s.day+10);assert.throws(()=>a('dispatch',0,[2,2]))
});
test('收藏奖励及不可重复调查',(s,a)=>{s.gold=500;s.found.fill(1,1,5);a('survey');assert.equal(g.capacity(s),22);assert.throws(()=>a('survey'))});
test('年末奖励仅结算一次，目标封顶',(s,a)=>{s.yearly=8;s.day=119;a('work');a('work');assert.equal(s.awards,1);assert.equal(s.gold,1608);assert.equal(s.yearly,0);assert.equal(g.quota(30000),24)});
test('无效存档不载入',(s)=>{
 for(const change of [{ship:6},{gold:-1},{day:0},{jobs:[{}]},{found:[0]},{cargo:Array(12).fill(20)},{port:19},{stock:null},{fleet:[{route:{due:0}}]}])assert.throws(()=>g.restore(JSON.stringify({...s,...change})))
});
test('长期经营实测：从初始存档完成所有章节及远洋收藏',(s,a)=>{
 // Only public moves. Choose the best margin on a fixed island itinerary.
 let rounds=0;
 while(rounds++<600&&s.chapter<g.chapters.length){
  if(s.event>=0)a('choice',s.rep<650?0:1);
  for(const j of [...s.jobs])if(s.port===j.to)a('deliver',j.key);
  s.cargo.forEach((n,i)=>{if(n)a('sell',i,n)});
  while(g.chapters[s.chapter]?.[2](s)>=g.chapters[s.chapter]?.[3])a('claim');
  if(s.ship<5&&s.gold>=g.costs[s.ship+1]+250&&s.rep>=g.levels[s.ship+1])a('ship');
  if(!s.stores[s.port]&&s.gold>g.invest(s)+350)a('invest');
  if(!s.found[s.port]&&s.gold>g.survey(s)+450)a('survey');
  if(g.count(s.stores)>=2&&s.fleet.length<3&&s.gold>g.vesselFees[s.fleet.length]+1000){
   const ends=s.stores.map((n,p)=>n?p:-1).filter(i=>i>=0);
   a('fleet');a('dispatch',s.fleet.length-1,ends.slice(-2))
  }
  const region=g.gates.filter(k=>s.rep>=k).length-1;
  let next=g.offers(s)[0]?.to??(s.port+1)%5+g.region(s.port)*5;
  const missing=s.seen.findIndex((n,p)=>!n&&g.region(p)<=region);
  if(missing!==-1)next=missing;
  else if(rounds%4===0||s.rep>=650){
   const p=s.found.findIndex((n,i)=>(!n||!s.stores[i])&&g.region(i)<=region&&s.port!==i&&s.gold>[1000,3000,11000,35000][g.region(i)]);
   if(p>=0)next=p
  }else if(g.region(s.port)!==region)next=region*5;
  const route=g.route(s,next);
  const j=g.offers(s).find(j=>j.to===next&&!j.qty);
  if(j)a('accept',j.key);
  for(const i of g.markets[s.port].slice(0,2)){
   const cost=g.price(s,s.port,i,true),qty=Math.min(g.stock(s,i),g.capacity(s)-g.used(s),Math.floor((s.gold-route.fee)/cost));
   if(qty>0&&g.price(s,next,i,false,s.day+route.days)>cost)a('buy',i,qty)
  }
  while(s.gold<route.fee)a('work');
  a('sail',next);
  g.restore(JSON.stringify(s));
 }
 console.log('航行',s.legs,'次，第',s.day,'天，委托',s.done,'份，声望',s.rep,'，章节',s.chapter,'，商栈',g.count(s.stores),'，收藏',g.count(s.found));
 assert.equal(s.chapter,13);assert.equal(s.ship,5);assert.equal(s.fleet.length,3)
});
const readState=s=>g.restore(JSON.stringify(s));
test('旧档升级不丢进度，异常故事数据拒绝载入',(s,a)=>{
 a('work');
 const old={...s};delete old.story;
 assert.deepEqual(readState(old),s);
 assert.throws(()=>readState({...s,story:{...s.story,path:[3]}}));
 assert.throws(()=>a('story',['choose',0]));
});
const endings=new Set(), journeys=[];
for(const route of [0,1,2])test('从开局以正式操作走完故事 · 路线 '+route,(s,a)=>{
 function choose(){
  while(g.book.scenes[s.story.path.length]?.ready(s)){
   a('story',['choose',route===2?s.story.path.length%2:route]);assert.deepEqual(readState(s),s);
  }
 }
 // Only public moves. Choose the best margin on a fixed island itinerary.
 let rounds=0;
 while(rounds++<600&&s.chapter<g.chapters.length){
  if(s.event>=0)a('choice',s.rep<650?0:1);
  const r=g.region(s.port);
  if(!s.story.salvage[r])for(let i=0;i<16&&!s.story.salvage[r];i++)a('story',['probe',i]);
  choose();
  for(const j of [...s.jobs])if(s.port===j.to)a('deliver',j.key);
  s.cargo.forEach((n,i)=>{if(n)a('sell',i,n)});
  while(g.chapters[s.chapter]?.[2](s)>=g.chapters[s.chapter]?.[3])a('claim');
  if(s.ship<5&&s.gold>=g.costs[s.ship+1]+250&&s.rep>=g.levels[s.ship+1])a('ship');
  if(!s.stores[s.port]&&s.gold>g.invest(s)+350)a('invest');
  if(!s.found[s.port]&&s.gold>g.survey(s)+450)a('survey');
  if(g.count(s.stores)>=2&&s.fleet.length<3&&s.gold>g.vesselFees[s.fleet.length]+1000){
   const ends=s.stores.map((n,p)=>n?p:-1).filter(i=>i>=0);
   a('fleet');a('dispatch',s.fleet.length-1,ends.slice(-2))
  }
  const region=g.gates.filter(k=>s.rep>=k).length-1;
  let next=g.offers(s)[0]?.to??(s.port+1)%5+g.region(s.port)*5;
  const missing=s.seen.findIndex((n,p)=>!n&&g.region(p)<=region);
  if(missing!==-1)next=missing;
  else if(rounds%4===0||s.rep>=650){
   const p=s.found.findIndex((n,i)=>(!n||!s.stores[i])&&g.region(i)<=region&&s.port!==i&&s.gold>[1000,3000,11000,35000][g.region(i)]);
   if(p>=0)next=p
  }else if(g.region(s.port)!==region)next=region*5;
  const route=g.route(s,next);
  const j=g.offers(s).find(j=>j.to===next&&!j.qty);
  if(j)a('accept',j.key);
  for(const i of g.markets[s.port].slice(0,2)){
   const cost=g.price(s,s.port,i,true),qty=Math.min(g.stock(s,i),g.capacity(s)-g.used(s),Math.floor((s.gold-route.fee)/cost));
   if(qty>0&&g.price(s,next,i,false,s.day+route.days)>cost)a('buy',i,qty)
  }
  while(s.gold<route.fee)a('work');
  a('sail',next);
  g.restore(JSON.stringify(s));
 }

 if(s.event>=0)a('choice',1);
 if(s.port!==0)a('sail',0);
 if(s.event>=0)a('choice',1);choose();
 assert.equal(s.story.path.length,8);
 assert.throws(()=>a('story',['choose',1]));
 const [title]=g.book.epilogue(s);
 console.log('达成结局',title);endings.add(title);journeys.push(JSON.parse(JSON.stringify(s)));
});
assert.equal(endings.size,3);
if(require.main===module)console.log(tests+' 项通过，0 项失败');


module.exports={journeys,total:tests};
