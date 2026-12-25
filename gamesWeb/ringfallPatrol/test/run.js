'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const V=require('../js/flight.js'),build=require('../build.js');
let count=0;
function test(name,run){run();console.log('OK',name);count++}
function fly(id,control,dt=1/60){
 const f=V.create(id);
 for(let i=0;i<240/dt&&f.phase==='flying';i++){
  const input=control(f,f.gates[f.gate]);for(let j=0;j<4;j++)V.step(f,input,dt/4)
 }
 return f
}
// Discrete key events at 15 Hz, no guide. Account for engine inertia in turns.
function manual(f,g){
 if(!g)return {};
 const axis=v=>Math.abs(v)<1.7?0:Math.sign(v),lead=Math.max(.48,(g.s-f.s)/f.v*.65);
 return {x:axis((g.x-f.x)/lead-f.vx-f.fan),y:axis((g.y-f.y)/lead-f.vy),scan:g.blue&&g.s-f.s<100}
}
const guided=(f,g)=>({guide:true,scan:!!g?.blue});
const p=V.fresh();
for(let i=0;i<6;i++){
 test('航段 '+(i+1)+' 地形与生成',()=>{
  const f=V.create(i);assert.deepEqual(f,V.create(i));
  assert.ok(f.gates.length>=V.missions[i].quota);
  assert.ok(f.gates.filter(g=>g.blue).length>=V.missions[i].scans);
  f.gates.forEach((g,j)=>{
   if(j)assert.ok(g.s>f.gates[j-1].s+130);
   assert.ok(g.y-g.r>V.terrain(g.x,g.s,i))
  })
 });
 test('航段 '+(i+1)+' 手动三星与存档',()=>{
  const f=fly(i,manual,1/15);
  assert.equal(f.phase,'won');assert.equal(f.assisted,false);assert.equal(V.medals(f),3);
  V.record(p,f);assert.equal(p.best[i],V.score(f));
  assert.deepEqual(V.restore(JSON.stringify(p)),p)
 });
 test('航段 '+(i+1)+' 领航与扫描',()=>{
  const f=fly(i,guided,1/30);assert.equal(f.phase,'won');assert.equal(V.medals(f),2);
  V.record(p,f);assert.equal(p.stars[i],3)
 })
}
test('持续按住扫描键不会自动收齐录音',()=>{
 const f=fly(1,()=>({guide:true,scan:true}));assert.equal(f.phase,'lost');assert.equal(f.scans,1)
});
test('错过航标失败',()=>{
 const f=fly(0,()=>({y:1}));assert.equal(f.phase,'lost');assert.equal(f.hits,0)
});
test('损伤与弹射',()=>{
 const f=fly(0,()=>({y:-1}));assert.equal(f.phase,'lost');assert.equal(f.hull,0);assert.equal(V.medals(f),0);
 const copy={...f};V.step(f,{boost:true},.1);assert.deepEqual(f,copy)
});
test('放电伤害冷却',()=>{
 const f=V.create(2);f.hazards=[{x:f.x,y:f.y,s:1,r:20}];
 for(let i=0;i<6;i++)V.step(f,{},1/60);assert.equal(f.hull,68)
});
test('储能、加力和减速',()=>{
 const f=V.create();for(let i=0;i<120;i++)V.step(f,{guide:true,boost:true},1/60);
 assert.ok(f.v>75&&f.energy<75);
 const energy=f.energy;for(let i=0;i<90;i++)V.step(f,{guide:true,brake:true},1/60);
 assert.ok(f.v<24&&f.energy>energy)
});
test('损坏或跳关存档恢复默认值',()=>{
 for(const raw of [null,'[',JSON.stringify({...V.fresh(),ending:1}),JSON.stringify({...V.fresh(),stars:[0,2,0,0,0,0]})])assert.deepEqual(V.restore(raw),V.fresh());
 const save=V.fresh();V.record(save,fly(3,guided));assert.deepEqual(save,V.fresh())
});
test('双结局保存',()=>{
 for(const ending of [0,1])assert.equal(V.restore(JSON.stringify({...p,ending})).ending,ending)
});
test('离线发行版和源码一致',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/\r\n/g,'\n');
 assert.ok(html===build(),'请执行 node build.js 重新生成离线包');
 assert.doesNotMatch(html,/<script src=|<link rel="stylesheet"/);assert.match(html,/The MIT License/);
 for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1])
});
console.log(count+' 项通过，0 项失败');
