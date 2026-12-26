'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=require('../js/rail');
let count=0;
function test(name,f){f();count++;console.log('OK',name)}
function apply(l,ops,start=l.initial){return ops.reduce((r,i)=>R.turn(l,r,i),start)}
const first=R.level(0);
for(let n=0;n<15;n++){
 const l=R.level(n);
 test('可通车 · '+l.title,()=>{
  assert.equal(l.grid.size,l.tiles.length);
  assert.ok(l.par>0);assert.ok(!R.trace(l,l.initial).ready);
  const plan=R.solve(l,l.initial),end=apply(l,plan),route=R.trace(l,end);
  assert.ok(route.ready);assert.equal(route.left.length,0);
  assert.equal(route.path.at(-1).out,0);
  assert.equal(route.path[0].entry,2);assert.deepEqual(R.solve(l,end),[]);
  for(let i=0;i<plan.length;i++){
   const next=apply(l,plan.slice(0,i));
   assert.equal(R.solve(l,next).length,l.par-i)
  }
  assert.equal(R.stars(l,plan.length,false),3)
 })
}
test('首站用广度优先独立核对最少步数',()=>{
 const q=[[first.initial,0]],seen=new Set();
 for(const [r,c] of q){
  if(R.trace(first,r).ready){assert.equal(first.par,c);return}
  if(seen.has(r.join()))continue;seen.add(r.join());
  for(const t of first.tiles)q.push([R.turn(first,r,t.id),c+1])
 }
 assert.fail()
});
test('直轨两次、弯轨四次还原，初始数据不变',()=>{
 for(const t of first.tiles){
  const before=first.initial.slice();
  assert.notDeepEqual(R.turn(first,first.initial,t.id),before);
  assert.deepEqual(apply(first,Array(t.period).fill(t.id)),before);
  assert.deepEqual(first.initial,before)
 }
});
test('十字轨两次穿越且不可旋转',()=>{
 const l=R.level(5),x=l.tiles.find(t=>t.kind==='X');
 assert.equal(R.turn(l,l.initial,x.id),l.initial);
 const path=R.trace(l,apply(l,R.solve(l,l.initial))).path.filter(t=>t.id===x.id);
 assert.equal(path.length,2);
 assert.ok(path.every(t=>(t.entry^2)===t.out))
});
test('绕过信件时即使接通也无法出发',()=>{
 const l=R.level(1),r=apply(l,R.solve(l,l.initial)),path=R.trace(l,r).path;
 const spare=l.tiles.find(t=>!path.some(p=>p.id===t.id));spare.mail=true;
 const state=R.trace(l,r);
 assert.ok(state.linked&&!state.ready);assert.deepEqual(state.left,[spare.id])
});
test('两组联动齿轮独立，点击同组任一端等价',()=>{
 const l=R.level(14);
 for(let gear of [1,2]){
  const [a,b]=l.tiles.filter(t=>t.gear===gear),r=R.turn(l,l.initial,a.id);
  assert.deepEqual(r,R.turn(l,l.initial,b.id));
  assert.equal(r.filter((v,i)=>v!==l.initial[i]).length,2)
 }
});
test('打乱后的路线也能逐步提示',()=>{
 for(let n=0;n<15;n++){
  const l=R.level(n);
  for(let j=1;j<=16;j++){
   let r=apply(l,Array.from({length:26},(_,i)=>(i*i+j*i+j)%l.tiles.length));
   const plan=R.solve(l,r);
   assert.ok(R.trace(l,apply(l,plan,r)).ready)
  }
 }
});
test('超步与提示各扣一星',()=>{
 for(const [over,hint,stars] of [[0,false,3],[0,true,2],[1,false,2],[1,true,1]])assert.equal(R.stars(first,first.par+over,hint),stars)
});
test('存档只接受连续成绩和有效转盘',()=>{
 const d=R.restore({best:[1,3,0,2],n:14,ops:[-1,'2',1,null,1500]});
 assert.equal(d.n,2);assert.deepEqual(d.ops,[1]);assert.deepEqual(d.best,[1,3]);
 assert.deepEqual(R.restore(null).ops,[])
});
test('存档重放保留齿轮、提示和声音设置',()=>{
 const d={n:14,best:Array(15).fill(2),ops:[1,1,2],hint:true,muted:true};
 assert.deepEqual(R.restore(JSON.parse(JSON.stringify(d))),d)
});
test('离线发行文件与源码和许可一致',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 assert.equal(html,require('../build')());
 assert.ok(html.includes('MIT License'));assert.doesNotMatch(html,/<script src|<link rel="stylesheet"/);
 for(const m of html.matchAll(/<script>([^]*?)<\/script>/g))new vm.Script(m[1])
});
console.log(count+' 项通过，0 项失败');
