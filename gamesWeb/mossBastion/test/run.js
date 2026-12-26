'use strict';
const K=require('../js/rules'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
let count=0;
function test(name,fn){fn();count++;console.log('✓',name)}
test('离线单文件与源码一致',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 assert.ok(html===require('../build')());assert.doesNotMatch(html,/<script src=|<link rel="stylesheet"/)
});
test('三条路线连续，采样点始终位于路径内',()=>{
 for(const r of K.roads){
  assert(r.length>33);
  for(let d=0;d<=r.length;d+=.2)assert(K.dist(r.at(d),r.at(d+.2))<=.2001);
  assert.equal(K.dist(r.at(-1),r.path[0]),0);
  assert(K.dist(r.at(500),r.path.at(-1))<.001)
 }
});
test('无效存档不能跳关',()=>{
 assert.deepEqual(K.load({best:[2,1,0,3,3],level:9,record:666}),{level:2,best:[2,1,0,0,0,0,0,0,0],record:0,mute:false});
 assert.equal(K.load({level:-1}).level,0)
});
test('不可重复建造或超额消费',()=>{
 const s=K.create();
 assert(K.tower(s,4,3));assert(!K.tower(s,4,0));assert(!K.tower(s,3,0));assert(!K.tower(s,99,1));assert.equal(s.gold,50)
});
test('升级受等级上限限制，拆除返还累计投入的 72%',()=>{
 const s=K.create();assert(K.tower(s,1,'up'));assert(K.tower(s,1,'up'));assert(!K.tower(s,1,'up'));
 const paid=155-s.gold+55;assert(K.tower(s,1,'sell'));assert.equal(s.gold,210-paid+Math.floor(paid*.72));assert(!K.tower(s,1,'sell'))
});
test('集火优先级可以轮换',()=>{
 const s=K.create();
 for(const n of [1,2,0]){assert(K.tower(s,1,'aim'));assert.equal(s.pads[1].tower.priority,n)}
});
test('布防阶段不计时，一次只可开启一波',()=>{
 const s=K.create();K.tick(s,.5);assert.equal(s.time,0);assert(!K.cast(s,1));
 assert(K.wave(s));assert(!K.wave(s));K.tick(s,.1);assert.equal(s.enemies.length,1)
});
test('陨火落空不消耗冷却，击杀只结算一次',()=>{
 const s=K.create();K.wave(s);K.tick(s,.2);const e=s.enemies[0];
 assert(!K.cast(s,0,0,0));assert.equal(s.cool[0],0);assert(K.cast(s,0,e.x,e.z));assert(!K.cast(s,0,e.x,e.z));
 K.tick(s,.1);assert.equal(s.kills,1);assert.equal(s.gold,162)
});
test('冰封阻止敌人移动并进入冷却',()=>{
 const s=K.create();K.wave(s);K.tick(s,.2);const e=s.enemies[0],d=e.d;
 assert(K.cast(s,1));K.tick(s,.5);assert.equal(e.d,d);assert(!K.cast(s,1));assert(s.cool[1]>23)
});
for(const type of [0,1,2,3])test(K.towers[type].name+' 命中与群体效果',()=>{
 const s=K.create();K.wave(s);s.queue=[2,2,2,2];s.pads[1].tower=null;
 for(let i=0;i<8;i++)K.tick(s,.48);
 assert.equal(s.enemies.length,4);
 const d=s.enemies[0].d;
 s.enemies.forEach((e,i)=>{e.d=d-.22*i});
 Object.assign(s.pads[0],s.road.at(d));K.tower(s,0,type);K.tick(s,.01);
 const hits=s.enemies.filter(e=>e.hp<e.max);
 assert.equal(hits.length,[1,4,4,3][type]);
 if(type===2)assert(hits.every(e=>e.slow>0));
 const damage=hits[0].max-hits[0].hp;
 if(type>=2)assert.equal(damage,K.towers[type].damage);else assert(damage<K.towers[type].damage*.5)
});
test('丢失全部城防后停止战斗',()=>{
 const s=K.create(8);K.tower(s,1,'sell');K.wave(s);
 for(let i=0;i<120;i++)K.tick(s,.5);
 assert.equal(s.phase,'lost');assert(!K.wave(s));assert(!K.tower(s,1,0));assert.equal(K.stars(s),0)
});
test('评分阈值与最佳成绩保留',()=>{
 const s=K.create(),save=K.load();s.phase='won';
 for(const [lives,n] of [[12,3],[11,2],[6,2],[5,1],[1,1]]){s.lives=lives;assert.equal(K.stars(s),n);K.record(save,s)}
 assert.equal(save.best[0],3)
});
test('无尽每三波增加首领，纪录只算守住的波次',()=>{
 const s=K.create(8,true),save=K.load();s.wave=2;assert(K.lineUp(s).includes(5));
 K.wave(s);K.record(save,s);assert.equal(save.record,2);s.phase='ready';K.record(save,s);assert.equal(save.record,3);
 s.wave=8;assert.equal(K.lineUp(s).filter(k=>k===5).length,2)
});
// Each plan uses ordinary construction, targeting and spell actions.
const plans=[
 [[4,3],[3,1],[1,'up'],[2,2],[4,'up'],[4,'up'],[3,'up'],[1,'up'],[2,'up'],[3,'up'],[6,3],[6,'up'],[6,'up'],[2,'up'],[8,3]],
 [[4,3],[1,'up'],[3,2],[4,'up'],[2,1],[1,'up'],[4,'up'],[5,3],[5,'up'],[5,'up'],[3,'up'],[2,'up'],[6,3],[8,3]],
 [[5,3],[4,1],[1,'up'],[2,2],[5,'up'],[1,'up'],[5,'up'],[4,'up'],[6,3],[6,'up'],[6,'up'],[8,3],[8,'up'],[8,'up']]
];
const finalPlan=[[4,3],[1,'up'],[3,2],[4,'up'],[4,'aim'],[2,2],[1,'up'],[4,'up'],[5,1],[5,'up'],[5,'up'],[3,'up'],[2,'up'],[6,3],[2,'up'],[8,3],[8,'up'],[8,'up']];
for(let i=0;i<9;i++)test(K.stages[i][0]+' 可达三星',()=>{
 const s=K.create(i),plan=(i===8?finalPlan:plans[s.map]).slice();
 while(s.phase==='ready'){
  K.wave(s);
  while(s.phase==='active'){
   assert(s.time<600);
   while(plan.length&&K.tower(s,...plan[0]))plan.shift();
   if(s.enemies.some(e=>e.d>18)){
    K.cast(s,1);
    const score=e=>s.enemies.filter(q=>K.dist(q,e)<2.7).length+(e.type===5?3:0);
    const p=s.enemies.slice().sort((a,b)=>score(b)-score(a))[0];
    K.cast(s,0,p.x,p.z)
   }
   K.tick(s,.1);s.events.length=0
  }
 }
 assert.equal(K.stars(s),3)
});
console.log(count+' 项通过，0 项失败');
