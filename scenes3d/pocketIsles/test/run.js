'use strict';
const assert=require('node:assert/strict');
const {world,themes,gesture}=require('../js/world');
const blocks=require('../js/blocks');
let passed=0;
function test(name,fn){
  fn();
  console.log('✓ '+name);
  passed++;
}
themes.forEach(({name},index)=>{
  const model=world(index);
  test(name+'可确定性重建',()=>assert.deepEqual(model,world(index)));
  test(name+'坐标、体积、颜色有效',()=>{
    assert.ok(model.length>3000);
    for(const b of model){
      assert.ok([b.x,b.y,b.z,b.w,b.h,b.d].every(Number.isFinite));
      assert.ok(b.w>0 && b.h>0 && b.d>0);
      assert.match(b.color,/^#[0-9a-f]{6}$/i);
    }
  });
  test(name+'底座没有缺口或重复单元',()=>{
    const cells=model.filter(b=>b.y-b.h/2===-4);
    assert.equal(cells.length,33*33);
    assert.equal(new Set(cells.map(b=>b.x+':'+b.z)).size,33*33);
  });
  test(name+'含灯光和动态景物',()=>{
    const groups=new Set(model.map(b=>b.group));
    for(const label of ['light','boat','surf','smoke0',['flag0','mill','petal'][index]])assert.ok(groups.has(label));
  });
});

function palm(open=4){
  const hand=Array.from({length:21},()=>({x:.5,y:.8}));
  for(let i=0;i<4;i++){
    const joint=5+4*i;
    const x=.65-i*.1;
    hand[joint]={x,y:.5};
    hand[joint+1]={x,y:.38};
    hand[joint+3]={x,y:i<open?.12:.56};
  }
  hand[4]={x:.84,y:.48};
  return hand;
}
test('张手散开',()=>assert.equal(gesture(palm()).mode,'scatter'));
test('握拳重组，即使拇指靠近食指',()=>{
  const hand=palm(0);hand[4]={x:.63,y:.55};
  assert.equal(gesture(hand).mode,'gather');
});
test('捏合旋转并镜像手掌坐标',()=>{
  const hand=palm();hand[4]={...hand[8]};
  const pose=gesture(hand);
  assert.equal(pose.mode,'rotate');
  assert.equal(pose.x,1-hand[9].x);
  assert.equal(pose.y,hand[9].y);
});
test('半开时保持上一步',()=>assert.equal(gesture(palm(2)).mode,'wait'));
test('未识别到手掌或关键点不完整',()=>{
  assert.equal(gesture(),null);
  assert.equal(gesture(palm().slice(1)),null);
});
test('不同手掌尺度下判定保持一致',()=>{
  for(const n of [0,2,4]){
    const hand=palm(n);
    assert.equal(gesture(hand.map(({x,y})=>({x:x*.35+.15,y:y*.35+.2}))).mode,gesture(hand).mode);
  }
});

const a={x:6,y:1.5,z:7,color:blocks.colors[0]};
const b={...a,y:2.5};
test('方块存档校验和恢复',()=>{
  assert.deepEqual(blocks.read(JSON.stringify([a,b,{...b,x:90},null])),[a,b]);
  assert.deepEqual(blocks.read('{'),[]);
  assert.deepEqual(blocks.read('{}'),[]);
  assert.deepEqual(blocks.read(JSON.stringify([{...b,color:'invalid'}])),[]);
  assert.equal(blocks.read(JSON.stringify(Array(2000).fill(a))).length,blocks.limit);
});
test('上下堆叠和侧向拼接',()=>{
  assert.deepEqual(blocks.candidate(blocks.box(a),a,{x:0,y:1,z:0},a.color),b);
  assert.deepEqual(blocks.candidate(blocks.box(b),b,{x:0,y:-1,z:0},a.color),a);
  assert.deepEqual(blocks.candidate(blocks.box(a),a,{x:0,y:0,z:-1},a.color),{...a,z:6});
});
test('禁止方块重叠，允许贴面',()=>{
  assert.ok(blocks.overlaps(a,blocks.box(a)));
  assert.ok(!blocks.overlaps(b,blocks.box(a)));
  assert.ok(!blocks.overlaps(a,{...blocks.box(a),group:'smoke0'}));
});
test('正负方向和高度限制',()=>{
  for(const value of [Infinity,NaN,-100,85])assert.ok(!blocks.valid({...a,y:value}));
  for(const value of [2.7,-20,20])assert.ok(!blocks.valid({...a,z:value}));
  assert.ok(blocks.valid(a));
});
test('撤销清空，重做及分支',()=>{
  const h=blocks.history([]);
  h.change([a]);h.change([]);h.undo();
  assert.deepEqual(h.items,[a]);h.redo();assert.deepEqual(h.items,[]);
  h.undo();h.change([a,b]);assert.ok(!h.canRedo);
  assert.deepEqual(h.items,[a,b]);
});
test('各岛历史互相独立，最多回退 80 步',()=>{
  const h=blocks.history([]),other=blocks.history([]);
  for(let i=0;i<90;i++)h.change(Array(i+1).fill(a));
  while(h.canUndo)h.undo();
  assert.equal(h.items.length,10);
  assert.deepEqual(other.items,[]);
});
console.log(passed+' 项通过，0 项失败');
