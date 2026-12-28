'use strict';
const A=require('../js/field'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
let count=0;
function check(name,test){test();count++;console.log('✓',name)}
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
check('离线入口与源码同步',()=>assert.ok(html===require('../build')()));
check('入口不依赖外部文件或预制图片',()=>assert.doesNotMatch(html,/<img\b|data:image|<script src=|<link rel="stylesheet"|fetch\(/));
check('固定种子还原星空采样',()=>{
 const a=A.random(99),b=A.random(99);for(let i=0;i<90;i++)assert.equal(a(),b())
});
check('噪声平滑有界且种子有差异',()=>{
 const a=A.noise(9),b=A.noise(12);assert.notEqual(a(1,4),b(1,4));
 for(let x=-8;x<8;x+=.003){
  assert(Math.abs(a(x,x*.43))<=1);assert(Math.abs(a(x,0)-a(x+.001,0))<.004)
 }
});
for(const [id,place] of A.locations.entries()){
 check(place.name+' 山脊插值经过所有控制点',()=>{
  for(const [x,y] of place.peaks)assert(Math.abs(A.profile(place.peaks,x)-y)<1e-9)
 });
 check(place.name+' 的参数可以序列化及恢复',()=>{
  const state=A.create(id);state.lines.push({ink:3,points:A.line([[.1,.3],[.39,.12],[.8,.4]])});
  assert.deepEqual(A.restore(JSON.parse(JSON.stringify(state))),state)
 })
}
check('单击与重复点不会生成光带',()=>{
 assert.deepEqual(A.line([]),[]);assert.deepEqual(A.line([[.1,.3],[.1,.3],[.10001,.30001]]),[])
});
check('手绘曲线保留首尾与回折，坐标不越界',()=>{
 const p=[[0,0],[1,1],[0,.33],[1,0]],l=A.line(p);
 assert.deepEqual(l[0],p[0]);assert.deepEqual(l.at(-1),p.at(-1));
 assert(l.every(a=>a.every(v=>v>=0&&v<=1)));assert(l.some(a=>a[0]<.04&&a[1]>.25))
});
check('长笔迹重采样保留端点并限制在 512 点',()=>{
 const p=Array.from({length:77},(_,i)=>[i%2,i/76]),l=A.line(p);
 assert.equal(l.length,512);assert.deepEqual(l.at(-1),p.at(-1))
});
check('拒绝异常配置和超限数据',()=>{
 const ok=A.create();const line={ink:0,points:[[0,0],[1,1]]};
 for(const change of [{strength:101},{ink:4},{id:-1},{seed:1e7},{lines:Array(8).fill(line)},{lines:[{...line,points:[[NaN,.1],[0,0]]}]},{lines:[{...line,points:Array(513).fill([0,0])}]}])assert.equal(A.restore({...ok,...change}),null)
});
check('损坏的湖湾不会影响其他存档',()=>{
 const a=A.album(null);a.sheets[0].ink=3;a.sheets[1].strength=-1;a.id=99;
 const b=A.album(a);assert.equal(b.sheets[0].ink,3);assert.deepEqual(b.sheets[1],A.create(1));assert.equal(b.id,0)
});
check('光带与屋舍按横竖屏重排',()=>{
 for(const [w,h] of [[390,844],[1280,720],[5120,2880],[2880,5120]]){
  const v=A.dimensions(w,h);assert.equal(v.portrait,w<h);assert(Math.abs(v.scale*v.w-w)<.0001);assert(v.shore>500&&v.shore<700)
 }
});
check('横版与竖版均为 5K',()=>{
 assert.deepEqual(A.output(false),[5120,2880]);assert.deepEqual(A.output(true),[2880,5120])
});
console.log(count+' 项通过，0 项失败');
