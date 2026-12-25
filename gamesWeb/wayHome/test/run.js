'use strict';
const assert=require('node:assert/strict');
const C=require('../js/crossing'),makeArchive=require('../js/archive');
const engines=C.ids.map(id=>require('../routes/'+id+'/js/engine'));
const A=makeArchive(C,engines);
const routes=C.ids.map(id=>require('../routes/'+id+'/test/run'));
const suite=routes.map(r=>r.journeys);
let total=routes.reduce((n,r)=>n+r.total,0);
function test(name,f){f();console.log('✓',name);total++}
const copy=o=>JSON.parse(JSON.stringify(o));
function complete(picks){
 let b=A.blank();
 picks.forEach((n,i)=>{b=A.unpack(b,copy(suite[i][n]))[0]});return b
}
test('导入前三篇不能解锁终章',()=>{
 for(let i=0;i<4;i++)assert.equal(A.active(complete(Array(i).fill(0))),null);
});
test('旧版单篇缺失手记时，仅初始化对应的故事',()=>{
 const b=complete([1,0,2,1]);const old=copy(b.routes.bloomStead);delete old.story;
 const next=A.unpack(b,old)[0];
 assert.equal(next.routes.bloomStead.story.path.length,0);
 assert.equal(next.routes.emberSpire,b.routes.emberSpire);
 assert.equal(A.active(next),null)
});
test('拒绝损坏或错误归类的档案',()=>{
 const b=complete([1,0,2,1]);b.routes.bloomStead=b.routes.emberSpire;
 assert.throws(()=>A.unpack(A.blank(),b));assert.throws(()=>A.unpack(A.blank(),{}))
});
test('每条路线的抉择都能改变终章内容',()=>{
 const base=A.paths(complete([0,0,0,0]));
 for(let i=0;i<4;i++){
  const other=copy(base);other[i]=Array(8).fill(1);
  assert.notDeepEqual(C.script(base),C.script(other));
  assert.notDeepEqual(C.resolution(base,0),C.resolution(other,0));
 }
});
test('不能提前选择结局，错误步骤不扣进度',()=>{
 const {scenes,state}=A.active(complete([2,1,1,0]));
 C.act(scenes,state,'next');C.act(scenes,state,'end',1);
 assert.deepEqual(state,C.fresh());
 C.act(scenes,state,'mark',scenes[0].solution[0]);
 assert.ok(C.act(scenes,state,'mark',scenes[0].solution[0]));
 assert.equal(state.marks.length,1)
});
test('换路线分支后终章单独存档，恢复原路线仍可继续',()=>{
 const b=complete([0,0,0,0]),a=A.active(b);
 C.act(a.scenes,a.state,'mark',a.scenes[0].solution[0]);b.journeys[a.sig]=a.state;
 const alternate=A.unpack(b,copy(suite[1][1]))[0];
 assert.deepEqual(A.active(alternate).state,C.fresh());
 const restored=A.unpack(alternate,copy(suite[1][0]))[0];
 assert.deepEqual(A.active(restored).state,a.state)
});
test('81 种路线结局组合均能完成两种终局，并可中途读档',()=>{
 for(let n=0;n<81;n++){
  const b=complete([0,1,2,3].map(j=>Math.floor(n/3**j)%3));
  const {sig,scenes,state}=A.active(b);
  b.journeys[sig]=state;
  for(let i=0;i<4;i++){
   for(const v of scenes[i].solution){
    C.act(scenes,state,'mark',v);
    assert.deepEqual(A.active(A.unpack(A.blank(),copy(b))[0]).state,state)
   }
   assert.equal(C.solved(scenes,state),true);C.act(scenes,state,'next')
  }
  for(const v of [0,1]){
   const s=copy(state);C.act(scenes,s,'end',v);assert.equal(s.ending,v);
   C.act(scenes,s,'again');assert.deepEqual(s,C.fresh())
  }
 }
});
test('总存档与四篇的状态逐项往返一致',()=>{
 const b=complete([1,0,2,2]);assert.deepEqual(A.unpack(A.blank(),copy(b))[0],b)
});
console.log('总计 '+total+' 项通过，0 项失败');
module.exports={complete,total};
