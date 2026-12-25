'use strict';
const assert=require('node:assert/strict'),g=require('../js/engine');
let total=0;
function test(title,fn){
 const s=g.start(),act=(cmd,v)=>g.move(s,cmd,v);
 fn(s,act);assert.deepEqual(g.load(JSON.parse(JSON.stringify(s))),s);
 console.log('✓',title);total++
}
test('存档区分作品并拒绝缺失字段',(s)=>{
 assert.throws(()=>g.load({...s,id:'other'}));
 assert.throws(()=>g.load({...s,lv:null}))
});
test('当季增产与一键收获',(s,a)=>{a('gather');assert.equal(s.store[0],3);assert.equal(s.store[2],2);assert.equal(s.store[3],2);assert.throws(()=>a('gather'))});
test('雨天与主动浇水不重复',(s,a)=>{s.day=3;a('bed',[5,3]);a('bed',[5,3]);assert.throws(()=>a('bed',[5,3]));a('day');assert.equal(s.beds[5][1],2);assert.equal(s.water,3)});
test('订单交付与更换',(s,a)=>{a('gather');a('order',0);assert.equal(s.store[0],1);assert.equal(s.cash,89);assert.equal(s.requests[0],3);assert.equal(s.annual,1)});
test('锁定地块和未获得种子无法播种',(s,a)=>{assert.throws(()=>a('bed',[6,1]));assert.throws(()=>a('fill',5));assert.throws(()=>a('cross',4))});
test('满级扩建及自动浇灌',(s,a)=>{s.cash=30000;for(let k=0;k<4;k++)for(let j=0;j<g.caps[k];j++)a('build',k);assert.throws(()=>a('build',0));a('fill',3);a('day');assert.equal(g.size(s),12);assert.equal(s.beds[5][1],3);assert.equal(s.beds[11][1],2)});
test('蜂蜜只统计当晚盛花',(s,a)=>{s.cash=145;a('build',1);a('day');assert.equal(s.cash,6);a('gather');a('day');assert.equal(s.cash,6)});
test('跨年颁发奖章且保留鲜花',(s,a)=>{s.day=48;s.annual=5;a('day');assert.equal(s.medals,1);assert.equal(s.annual,0);assert.equal(s.cash,560);assert.ok(g.mature(s,0))});
test('从初始农场育成全部品种',(s,a)=>{
 a('gather');
 function collect(k){a('fill',k);while(g.ready(s)<6)a('day');a('gather')}
 for(let k=0;k<12;k++){
  if(k>=4){
   for(const parent of g.plants[k].slice(5))while(s.store[parent]<4)collect(parent);
   while(s.cash<18*k){collect(1);if(s.store[1]>16)a('sell',1)}
   for(const parent of g.plants[k].slice(5))while(s.store[parent]<4)collect(parent);
   a('cross',k)
  }
  collect(k);g.load(s)
 }
 console.log('第',s.day,'天，采摘',s.picked.reduce((a,b)=>a+b),'枝');
 assert.ok(s.open.every(Boolean)&&s.picked.every(Boolean))
});
const readState=s=>g.load(JSON.parse(JSON.stringify(s)));
test('旧档升级不丢进度，异常故事数据拒绝载入',(s,a)=>{
 a('day');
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
 a('gather');
 const harvest=i=>{
  a('fill',i);
  for(let j=0;j<10&&g.ready(s)<g.size(s);j++)a('day');
  a('gather')
 };
 function grow(k,n){while(s.store[k]<n)harvest(k)}
 function fund(n){while(s.cash<n){harvest(0);a('sell',0)}}
 function craft(i){
  a('story',['make',i]);assert.throws(()=>a('story',['make',i]));
  while(s.day<s.story.tray[1])a('day');
  a('story',['give',i]);choose()
 }
 craft(0);
 for(let j=0;j<10;j++){
  let i=j%3,{k,qty}=g.demand(s,i);grow(k,qty);a('order',i)
 }
 grow(0,5);grow(1,5);craft(1);
 for(let i=4;i<12;i++){
  fund(i*18);for(const k of g.plants[i].slice(5))grow(k,4);
  a('cross',i);harvest(i);choose();
  if(i===5)craft(3);
  if(i===7){for(let j=0;j<2;j++){fund(g.cost(s,0));a('build',0)}craft(4)}
  if(i===9)craft(5)
 }
 grow(0,3);grow(10,2);grow(11,2);craft(6);
 for(let i=0;i<48&&!s.medals;i++)a('day');
 choose();
 assert.equal(s.story.path.length,8);
 assert.throws(()=>a('story',['choose',1]));
 const [title]=g.book.epilogue(s);
 console.log('达成结局',title);endings.add(title);journeys.push(JSON.parse(JSON.stringify(s)));
});
assert.equal(endings.size,3);
if(require.main===module)console.log(total+' 项通过，0 项失败');


module.exports={journeys,total:total};
