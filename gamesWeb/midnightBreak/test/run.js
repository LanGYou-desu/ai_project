'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const P=require('../js/table'),Club=require('../js/club'),coach=require('../js/coach'),bundle=require('../build');
let count=0;
function test(title,fn){fn();count++;console.log('OK',title)}
const remaining=t=>t.balls.filter(b=>!b.gone&&b.id).map(b=>b.id);
const profile=Club.fresh();
for(const c of Club.chapters)test('第 '+(c.id+1)+' 局　'+c.title,()=>{
 const t=P.make(c.layout);
 for(let i=1;i<=c.limit;i++){
  const before=remaining(t),r=coach(t,c.rule,P);assert.ok(r);
  const estimate=P.trace(t,r.angle);assert.equal(estimate.hit,r.id);
  P.simulate(t,r.angle,r.power);
  assert.equal(t.first,r.id);assert.deepEqual(t.drops,[r.id]);assert(!t.moving);
  const result=Club.judge(c,t,before,i);
  assert.notEqual(result.phase,'lost');
  if(result.phase==='won'){
   assert.equal(remaining(t).length,0);profile.best[c.id]=i;return
  }
 }
 assert.fail('超过限制杆数')
});
test('合法开球阵型',()=>{
 const t=P.make();assert.equal(t.balls.length,16);assert.equal(new Set(t.balls.map(b=>b.id)).size,16);
 assert.equal(t.balls[5].id,8);
 for(const a of t.balls)for(const b of t.balls)if(a!==b)assert(Math.hypot(a.x-b.x,a.y-b.y)>=P.D)
});
test('初始时间步和防止重复击球',()=>{
 const t=P.make();assert.equal(P.strike(t,NaN,.5),false);assert.equal(P.strike(t,0,0),false);
 assert(P.strike(t,0,.75));assert(!P.strike(t,0,.6));P.tick(t);assert.equal(t.elapsed,1/240)
});
test('开球、碰撞和阻力停止',()=>{
 const t=P.make();P.simulate(t,0,.97);assert.equal(t.first,1);assert(t.events.filter(e=>e[0]==='hit').length>=12);
 assert(t.elapsed<14&&t.balls.every(b=>b.vx===0&&b.vy===0))
});
test('六个袋口均可进球',()=>{
 for(const p of P.pockets){
  const t=P.make([[0,0,0]]);P.simulate(t,Math.atan2(p.y,p.x),.54);assert.deepEqual(t.drops,[0])
 }
});
test('碰库前后速度',()=>{
 const t=P.make([[0,-2,3]]);P.strike(t,Math.PI/2,.44);const v=t.balls[0].vy;
 while(t.moving&&!t.railBefore)P.tick(t);
 assert(t.railBefore&&t.balls[0].vy<0&&Math.abs(t.balls[0].vy)<v)
});
test('低杆与高杆改变走位',()=>{
 const x=spin=>P.simulate(P.make([[0,-1,0],[1,1,0]]),0,.33,spin).balls[0].x;
 assert(x(-1)<x(0)&&x(0)<x(1))
});
test('自由球不能重叠或出界',()=>{
 const t=P.make();assert(!P.placeable(t,5.3,0));assert(!P.placeable(t,13,0));
 assert(!P.placeable(t,0,5.22));assert(P.placeable(t,0,0));
 t.balls[0].gone=true;P.replace(t);assert.equal(t.balls[0].gone,false)
});
test('反弹任务拒绝直击',()=>assert.equal(Club.judge(Club.chapters[3],{drops:[4],railBefore:false},[4],1).phase,'lost'));
test('顺序关和黑 8 收尾',()=>{
 assert.equal(Club.judge(Club.chapters[5],{drops:[6,2]},[2,6],1).phase,'lost');
 assert.equal(Club.judge(Club.chapters[2],{drops:[8,3]},[3,8],1).phase,'lost');
 assert.equal(Club.judge(Club.chapters[2],{drops:[3,8]},[3,8],1).phase,'won')
});
test('杆数耗尽、母球落袋和收尾犯规',()=>{
 const c=Club.chapters[0];assert.equal(Club.judge(c,{drops:[]},[1],3).phase,'lost');
 assert.equal(Club.judge(c,{drops:[0]},[1],1).hand,true);
 assert.equal(Club.judge(c,{drops:[1,0]},[1],2).phase,'lost')
});
test('双人定组和轮换',()=>{
 const m={player:0,groups:[0,0]};
 Club.turn(m,{first:11,drops:[11]},[11,12,3,8]);assert.deepEqual(m.groups,[2,1]);assert.equal(m.player,0);
 Club.turn(m,{first:12,drops:[]},[12,3,8]);assert.equal(m.player,1)
});
test('双人犯规自由球',()=>{
 const m={player:0,groups:[1,2]};const a=Club.turn(m,{first:11,drops:[1]},[11,1,8]);assert(a.hand&&m.player===1);
 const b=Club.turn(m,{first:11,drops:[0]},[11,8]);assert(b.hand&&m.player===0)
});
test('黑 8 合法、提前及同杆母球落袋',()=>{
 const m={player:0,groups:[1,2]};
 assert.equal(Club.turn(m,{first:8,drops:[8]},[8,11]).winner,0);
 assert.equal(Club.turn(m,{first:8,drops:[8]},[2,8,11]).winner,1);
 assert.equal(Club.turn(m,{first:8,drops:[8,0]},[8,11]).winner,1)
});
test('双结局持久化与损坏存档回退',()=>{
 for(let end of [0,1])assert.deepEqual(Club.load(JSON.stringify({...profile,end})),{...profile,end});
 for(const bad of ['null','{',JSON.stringify({...Club.fresh(),end:1}),JSON.stringify({...profile,best:profile.best.map((v,i)=>i?v:0)})])assert.deepEqual(Club.load(bad),Club.fresh())
});
test('发行版内嵌源码与授权',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/\r\n/g,'\n');
 assert.ok(html===bundle(),'请先执行 node build.js');assert.doesNotMatch(html,/<script src=|<link rel="stylesheet"/);assert.match(html,/The MIT License/);
 for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(match[1])
});
console.log(count+' 项通过，0 项失败');
