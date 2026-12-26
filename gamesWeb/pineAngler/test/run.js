'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const F=require('../js/fish');
let checks=0;
function test(label,fn){fn();console.log('OK',label);checks++}
function rig(s,id,roll=.5){
 const f=F.species[id];
 Object.assign(s,{lake:f.lake,bait:f.bait,zone:f.zone});
 const a=F.cast(s,.48,F.waterY[f.zone],()=>roll);
 assert.equal(a.fish.id,id);return a
}
function until(a,phase,held=false){
 for(let j=0;j<200&&a.phase!==phase;j++)F.tick(a,.05,held);
 assert.equal(a.phase,phase)
}
function fight(a){until(a,'bite');assert.equal(F.hook(a),true);assert.equal(a.phase,'fight')}
function reel(a,dt=.05){
 fight(a);
 let held=true;
 for(let i=0;i<Math.ceil(38/dt)&&a.phase==='fight';i++){
  if(a.tension>69)held=false;
  if(a.tension<28)held=true;
  F.tick(a,dt,held)
 }
 assert.equal(a.phase,'caught');assert.equal(a.progress,100)
}
test('新手记录和第一份委托',()=>{
 const s=F.fresh();assert.equal(F.kinds(s),0);assert.equal(F.unlocked(s),0);
 assert.equal(F.goal(s).done,0);assert.equal(F.claim(s),false);assert.equal(s.coins,0)
});
test('三处水域各六种不同的鱼',()=>{
 assert.equal(new Set(F.species.map(f=>f.name)).size,18);
 for(let i=0;i<3;i++)assert.equal(F.species.filter(f=>f.lake===i).length,6)
});
test('水深边界和落点范围',()=>{
 assert.deepEqual(F.waterY.map(F.zoneAt),[0,1,2]);
 assert.deepEqual([.601,.602,.731,.732].map(F.zoneAt),[2,1,1,0]);
 assert.equal(F.cast(F.fresh(),-4,.1).x,.12);assert.equal(F.cast(F.fresh(),1,2).y,.82)
});
test('全部钓法均有对应鱼种',()=>{
 for(let lake=0;lake<3;lake++)for(let zone=0;zone<3;zone++)for(let bait=0;bait<3;bait++){
  const list=F.options({lake,zone,bait});
  assert.ok(list.length&&list.every(f=>f.lake===lake&&f.zone===zone));
  if(list.length>1)assert.ok(list.every(f=>f.bait!==bait))
 }
});
test('极光龙鳟只咬亮片',()=>{
 for(let bait=0;bait<3;bait++)assert.equal(F.options({lake:2,zone:2,bait}).some(f=>f.id===17),bait===2)
});
test('图鉴可定位全部鱼种，长度落在各自的区间',()=>{
 for(const f of F.species){
  assert.equal(rig(F.fresh(),f.id,0).size,f.min);
  assert.equal(rig(F.fresh(),f.id,.9999999).size,f.max)
 }
});
test('抛竿途中不提前提竿',()=>{
 const a=F.cast(F.fresh());assert.equal(F.hook(a),false);assert.equal(a.phase,'cast')
});
test('浮漂轻颤时提前提竿会惊鱼',()=>{
 const a=F.cast(F.fresh());until(a,'wait');F.hook(a);assert.equal(a.phase,'lost');assert.match(a.reason,/太早/)
});
test('错过咬钩时机',()=>{
 const a=F.cast(F.fresh());until(a,'bite');until(a,'lost');assert.match(a.reason,/松口/)
});
test('持续拉线导致断线',()=>{
 const a=rig(F.fresh(),17);fight(a);until(a,'lost',true);assert.match(a.reason,/绷断/)
});
test('长期松线会脱钩',()=>{
 const a=rig(F.fresh(),11);fight(a);until(a,'lost');assert.match(a.reason,/松了/)
});
test('失败和未完成均不发奖',()=>{
 const s=F.fresh(),a=F.cast(s);assert.equal(F.land(s,a),null);until(a,'lost');
 assert.equal(F.land(s,a),null);assert.equal(s.coins,0);assert.equal(F.kinds(s),0)
});
test('适时收放可用初始渔具钓获全部鱼种',()=>{
 for(const f of F.species)for(const dt of [.016,.05,.1])reel(rig(F.fresh(),f.id),dt)
});
test('只结算一次并保留最大长度',()=>{
 const s=F.fresh(),a=rig(s,0,.99);reel(a);const bonus=F.land(s,a);
 assert.ok(bonus.first&&bonus.best);assert.equal(F.land(s,a),null);assert.equal(s.coins,bonus.pay);
 const b=rig(s,0,0);reel(b);const normal=F.land(s,b);
 assert.ok(!normal.first&&!normal.best);assert.ok(bonus.pay>normal.pay);
 assert.deepEqual(s.records[0],{count:2,best:a.size});assert.equal(F.kinds(s),1)
});
test('购买需足额金币且最多升三级',()=>{
 const s=F.fresh();assert.ok(!F.buy(s,0));s.coins=600;
 for(const i of [0,1,2]){for(let j=0;j<3;j++)assert.ok(F.buy(s,i));assert.equal(F.buy(s,i),false)}
 assert.deepEqual(s.gear,[3,3,3]);assert.equal(s.coins,0)
});
test('三件渔具分别影响张力、收线和咬钩时机',()=>{
 const base=rig(F.fresh(),0),s=F.fresh();s.gear=[3,3,3];const pro=rig(s,0);
 assert.ok(pro.wait<base.wait&&pro.window>base.window);
 for(const a of [base,pro]){fight(a);F.tick(a,.2,true)}
 assert.ok(pro.progress>base.progress&&pro.tension<base.tension)
});
test('时间步长异常不会直接跳过抛竿',()=>{
 const a=F.cast(F.fresh());F.tick(a,Infinity);F.tick(a,-2);F.tick(a,NaN);
 assert.equal(a.t,0);F.tick(a,30);assert.equal(a.phase,'cast');assert.ok(a.t<=.25001)
});
test('无效记录和越级进度回退',()=>{
 const s=F.load({coins:-88,chapter:6,lake:2,zone:-5,gear:[4,NaN,1.3],records:[{best:9999,count:3}]});
 assert.equal(s.coins+s.chapter+s.lake+s.zone+F.kinds(s),0);assert.deepEqual(s.gear,[0,0,0])
});
test('三湖六封信可连续完成且不会重复领奖',()=>{
 const s=F.fresh();
 for(const [i,list] of [[0],[1,2],[10],[6,7,8],[12,13,14],[17]].entries()){
  assert.equal(F.unlocked(s),Math.floor(i/2));assert.ok(!F.goal(s).ok);
  for(const id of list){const a=rig(s,id);reel(a);F.land(s,a)}
  const coins=s.coins;assert.ok(F.claim(s));assert.equal(s.coins,coins+25);
  assert.ok(!F.claim(s));assert.deepEqual(F.load(JSON.parse(JSON.stringify(s))),s)
 }
 assert.equal(s.chapter,6);assert.equal(F.goal(s),null);
 const a=rig(s,16);reel(a);assert.ok(F.land(s,a).first)
});
test('独立发行版包含全部脚本，无外链资源',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 assert.equal(html,require('../build')());assert.doesNotMatch(html,/<script src|<link rel="stylesheet"|https?:\/\/(?!www.w3.org)/);
 const scripts=[...html.matchAll(/<script>([^]*?)<\/script>/g)];
 assert.equal(scripts.length,5);for(const script of scripts)new vm.Script(script[1])
});
console.log(checks+' 项通过，0 项失败');
