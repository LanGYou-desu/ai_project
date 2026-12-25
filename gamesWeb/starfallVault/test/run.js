'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const V=require('../js/logic.js'),bundle=require('../build.js');
const restore=s=>V.load(JSON.stringify(s));
const move=(s,...args)=>assert.equal(V.move(s,...args),'');
const reject=(s,...args)=>{
 const before=JSON.stringify(s);assert.ok(V.move(s,...args));assert.equal(JSON.stringify(s),before)
};
let count=0;
function test(title,run){run();count++;console.log('OK',title)}
const start=()=>V.newGame();
function rings(){
 const s=start();
 [8,9,2].forEach((x,i)=>move(s,'turn',i,x-s.rings[i]));
 move(s,'verify');return restore(s)
}
function gears(){
 const s=rings();
 [3,1,3].forEach((x,i)=>move(s,'turn',i,x));
 move(s,'verify');return restore(s)
}
const pathStars=[0,1,3,7,6,5,4],signal=[1,0,0,1,0,1];
function sky(){
 const s=gears();
 pathStars.forEach(x=>move(s,'star',x));move(s,'verify');return restore(s)
}
function send(){
 const s=sky();
 signal.forEach(x=>move(s,'pulse',x));move(s,'verify');return restore(s)
}
test('初始状态及独立存档',()=>{
 const s=start();move(s,'turn',0,1);assert.equal(start().rings[0],0);assert.deepEqual(restore(s),s)
});
test('反转、跨零、月相周期',()=>{
 const s=start();move(s,'turn',0,-1);move(s,'turn',1,12);move(s,'turn',2,8);assert.deepEqual(s.rings,[11,0,4])
});
test('拒绝跳关和非法输入',()=>{
 const s=start();
 for(const args of [['turn',3,1],['turn',0,0],['turn',0,.5],['turn',2,13],['verify'],['pulse',0],['finish',1],['star',0],['undo']])reject(s,...args)
});
test('复位只重置当前机关',()=>{
 const s=rings();move(s,'turn',1,1);V.move(s,'reset');assert.deepEqual(s.rings,[8,9,2]);assert.deepEqual(s.gears,[5,2,6])
});
test('三个转轮的联动方向',()=>{
 const s=rings();move(s,'turn',0,1);assert.deepEqual(s.gears,[6,1,6]);
 move(s,'turn',1,-1);assert.deepEqual(s.gears,[6,0,7]);move(s,'turn',2,1);assert.deepEqual(s.gears,[6,0,0]);reject(s,'verify')
});
test('穷举 512 种齿轮组合，逐一按提示归零',()=>{
 for(let i=0;i<512;i++){
  const s=rings();s.gears=[i>>6,(i>>3)&7,i&7];
  V.solution(s.gears).forEach((n,j)=>{assert.ok(n>=0&&n<8);for(let k=0;k<n;k++)move(s,'turn',j,1)});
  assert.ok(V.complete(s))
 }
});
test('每章提示上限与存档',()=>{
 const s=rings();for(let i=0;i<6;i++)move(s,'hint');
 assert.deepEqual(restore(s).hints,[0,3,0,0,0])
});
test('错误航星无损与航线撤回',()=>{
 const s=gears();reject(s,'star',2);move(s,'star',0);reject(s,'star',0);move(s,'undo');assert.deepEqual(s.trail,[]);reject(s,'verify')
});
test('航图完整后不能追加',()=>{
 const s=gears();pathStars.forEach(i=>move(s,'star',i));reject(s,'star',2);assert.ok(V.complete(s))
});
test('六拍上限与灯语修正',()=>{
 const s=sky();signal.forEach((x,i)=>move(s,'pulse',i===5?0:x));reject(s,'pulse',1);reject(s,'verify');
 move(s,'undo');move(s,'pulse',1);assert.ok(V.complete(s))
});
test('终章限制',()=>{
 const s=send();for(const op of ['verify','undo','reset','turn','star','pulse'])reject(s,op,0,1);reject(s,'finish',2)
});
for(let end=0;end<2;end++)test('结局 '+(end+1)+' 完整通关及重载',()=>{
 const s=send();move(s,'finish',end);assert.equal(restore(s).end,end);assert.equal(s.chapter,5);reject(s,'finish',1-end)
});
test('拦截损坏或跨章节的存档',()=>{
 for(const field of [{version:2},{moves:-1},{chapter:3},{end:0},{chapter:5,end:1},{rings:[1,1,8]},{gears:[2,2,6]},{pulse:[1]},{trail:[0]},{hints:[0,0,0,0,4]}]){
  assert.throws(()=>restore({...start(),...field}))
 }
 assert.throws(()=>V.load('['));assert.throws(()=>restore({...send(),trail:[0,1,3,6,7,5,4]}))
});
test('离线包完整并与源码一致',()=>{
 const output=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/\r\n/g,'\n');
 assert.ok(output===bundle(),'Run node build.js');
 assert.doesNotMatch(output,/<script src=|<link rel="stylesheet"/);
 assert.equal(output.match(/data:audio\/mpeg;base64,/g).length,2);
 assert.match(output,/The MIT License/);
 for(const match of output.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(match[1])
});
console.log(count+' 项通过，0 项失败');
