'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const bundle=require('../build'),O=require('../js/ocean'),C=require('../js/circuit');
const {stages,seas}=require('../js/story'),pilot=require('./pilot');
let checks=0;
function ok(v,msg){assert.ok(v,msg);checks++}
const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8').replace(/\r\n/g,'\n');
ok(html===bundle(),'rebuild index.html');
ok(!/(?:src|href)="(?!data:)/.test(html),'offline');
ok((html.match(/data:image\/webp;base64/g)||[]).length===7);
ok(stages.length===36&&new Set(stages.map(t=>t.relic)).size===36);
ok(seas.length===6&&new Set(stages.map(t=>t.mode)).size===8);
for(const bad of ['','{','null','{"version":1,"cleared":38}','{"version":1,"cleared":0,"gear":[-10,20]}']){
  ok(O.read(bad).gear.every(x=>x===0));
}
const s=O.fresh();
ok(!O.buy(s,0));
for(const dark of [false,true]){
  s.easy=dark;
  for(const v of stages){
    if(!dark&&v.sea>s.gear[0]&&s.gear[0]<4)ok(O.buy(s,0));
    s.current=v.id;
    const g=O.create(s,v.id,dark);
    ok(!O.ready(g)&&g.stage.name===v.name,v.name);
    ok([g.gate,g.relic,...g.targets].every(pt=>g.reefs.every(r=>O.dist(pt,r)>r.r+36)),v.name+' blocked');
    ok(g.gate.x<g.w&&g.gate.y<g.h&&g.relic.x>0&&g.relic.y>0);
    ok(pilot(g)==='won',v.name+' did not finish');
    ok(g.p.hp>0&&O.ready(g)&&O.dist(g.p,g.gate)<78);
    const prev=s.pearls;
    ok(O.settle(s,g,v.sea%2)>0&&s.pearls>prev);
    ok(!O.settle(s,g,0),'double reward');
    ok(s.cleared===(dark?36:g.id+1));
    s.run=O.snapshot(g);
    const saved=O.read(JSON.stringify(s));
    ok(saved.cleared===s.cleared&&saved.pearls===s.pearls);
    s.run=null;
  }
}
ok(s.night.length===36&&s.choices.length===6);
ok(O.ending(s)===2);
ok(O.ending({...s,choices:[0,0,0,0,0,0]})===0);
ok(O.ending({...s,choices:[1,1,1,1,1,1]})===1);
for(let i=0;i<18;i++){
  const box=C.make(i);
  ok(C.reach(box).size<box.tiles.length);
  ok(C.reach({...box,tiles:box.key}).size===box.n**2);
  ok(box.tiles.every(t=>C.turn(C.turn(C.turn(C.turn(t))))===t));
  C.hint(box);
  ok(JSON.stringify(C.make(i,box.tiles).tiles)===JSON.stringify(box.tiles));
  for(let j=0;j<box.tiles.length;j++)C.hint(box);
  ok(C.reach(box).size===box.tiles.length);
}
const test=O.fresh(),tick=(g,input={})=>O.step(g,input,.01);
const g=O.create(test);
tick(g,{dash:true});ok(g.p.dash>0&&g.p.cd>0&&g.p.x>380);
const cd=g.p.cd;tick(g,{dash:true});ok(g.p.cd<cd);
const b=O.create(test,5);b.p.inv=0;b.p.x=b.boss.x;b.p.y=b.boss.y;
tick(b,{dash:true});ok(b.boss.hp===b.boss.max);
tick(b,{pulse:true});ok(b.boss.hp===b.boss.max-1);
const h=O.create(test,3);
Object.assign(h.p,{x:h.targets[1].x,y:h.targets[1].y});tick(h,{pulse:true});ok(!O.count(h));
const chain=O.create(test,7);chain.targets[0].done=true;chain.chain=.001;
tick(chain);ok(O.count(chain)===0);
const escort=O.create(test,1);
escort.p.inv=0;escort.targets[0].done=true;escort.shots.push({...escort.p,life:1});
tick(escort);ok(O.count(escort)===0&&escort.p.hp===4);
const guard=O.create({...test,charm:0});guard.p.inv=0;guard.shots.push({...guard.p,life:1});
tick(guard);ok(guard.p.blocked&&guard.p.hp===5);
const m=O.create(test,4);
m.targets[0].charge=3;m.relic.taken=true;m.loot[1].taken=true;
const restored=O.create(O.read(JSON.stringify({...test,cleared:4,current:4,run:O.snapshot(m)})),4,false,true);
ok(restored.targets[0].charge===3&&restored.relic.taken&&restored.loot[1].taken);
const lost=O.create(test);lost.p.hp=1;lost.p.inv=0;lost.shots.push({...lost.p,life:1});tick(lost);
ok(lost.result==='lost'&&!O.settle(test,lost));
for(let i=0;i<5;i++){
  test.pearls=200;
  for(let j=0;j<4;j++)ok(O.buy(test,i));
  ok(!O.buy(test,i));
}
console.log(checks+' 项通过，0 项失败');
