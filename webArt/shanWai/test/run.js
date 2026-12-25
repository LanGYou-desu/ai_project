'use strict';

const assert = require('node:assert/strict');
const {first, random, palettes, normalize, layout, title, key, decode} = require('../js/landscape');
let passed = 0;
function test(label, check) {
  check();
  console.log('✓ '+label);
  passed++;
}

test('默认画作的地址稳定',()=>{
  assert.equal(key(first),'217-0-55-52-65-61-30');
  assert.deepEqual(decode(key(first)),first);
  assert.equal(title(first)[0],'云岫归帆');
});
test('相同种子产生相同的随机序列',()=>{
  const sequence = seed => Array.from({length:256},random(seed));
  assert.deepEqual(sequence(217),sequence(217));
  assert.notDeepEqual(sequence(217),sequence(218));
  assert.ok(sequence(9999).every(n=>n>=0 && n<1));
});
test('缺失、非法与越界输入',()=>{
  assert.deepEqual(normalize(null),first);
  assert.deepEqual(normalize({height:NaN,woods:Infinity,sunX:'30'}),first);
  assert.deepEqual(normalize({seed:0,palette:24,height:-4,mist:104,woods:33.6,sunX:-1,sunY:98}),
    {seed:1,palette:4,height:0,mist:100,woods:34,sunX:10,sunY:55});
});
test('拒绝异常地址与无效的收藏',()=>{
  for(const value of ['', '#', null, '217-0-55','0-0-55-52-65-61-30','9-5-55-52-65-61-30',
    '9-0-101-52-65-61-30','01-0-55-52-65-61-30','217-0-55-52-65-61-30<script>'])
    assert.equal(decode(value),null);
});
test('全部景号可往返序列化，题名与题诗完整',()=>{
  for(let seed=1;seed<=9999;seed++) {
    const s = {...first,seed,palette:seed%5,woods:seed%101};
    assert.deepEqual(decode(key(s)),s);
    const [name,verse] = title(s);
    assert.equal(name.length,4);
    assert.match(verse,/^.{5}，.{5}。$/);
  }
});
test('不同属性顺序和多余字段不改变收藏标识',()=>{
  assert.equal(key({other:'test',sunY:30,...first}),key(first));
});
for (const p of palettes) test(p.name+'含六层山色与完整的纸、墨、水色',()=>{
  assert.equal(p.hills.length,6);
  for(const color of [p.paper,p.fog,p.sun,...p.hills,p.water,p.deep,p.ink,p.glint])
    assert.match(color,/^#[\da-f]{6}$/i);
  assert.notEqual(p.paper,p.ink);
});
for (const [w,h] of [[320,568],[390,844],[768,1024],[1200,750],[3840,2160]]) {
  test(w+'×'+h+' 日月、主峰、船位与山势',()=>{
    for(let seed=1;seed<=9999;seed+=53) {
      const g = layout({...first,seed},w,h);
      const {x,y,radius} = g.sun;
      assert.ok(x>radius && y>radius && x+radius<w && y+radius<h*g.level);
      assert.ok(g.boat>.42 && g.boat<.63 && g.boatY>g.level && g.boatY<.8);
      assert.ok(g.peak>=.68 && g.peak<=.95);
    }
    assert.ok(layout({...first,height:100},w,h).scale > layout({...first,height:0},w,h).scale);
  });
}
test('设色不会改变空间构图',()=>{
  assert.deepEqual(layout(first,1200,700),layout({...first,palette:4},1200,700));
});
console.log(passed+' 项通过，0 项失败');
