'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=global.Coast=require('../js/coast'),V=require('../js/voyage');
let count=0;
function check(title,test){test();count++;console.log('✓',title)}
check('单文件入口完整且无外部资源',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 assert.equal(require('../build')(),html);assert.doesNotMatch(html,/<img|<script src=|<link rel="stylesheet"|data:image/)
});
check('相同种子逐点复现',()=>assert.deepEqual(C.base(1,3021),C.base(1,3021)));
check('不同种子改变岛形',()=>assert.notDeepEqual(C.base(2,42),C.base(2,43)));
for(let i=0;i<3;i++){
 const s=C.create(i),g=C.build(s);
 check(C.charts[i].name+' 有深水、沙滩和林地',()=>{
  for(const z of [-28,4,24])assert(g.some(n=>Math.abs(n-z)<1));
  assert(g.every(Number.isFinite))
 });
 check(C.charts[i].name+' 船只全程避开浅水',()=>{
  const track=V.route(g,s.tide,V.suggest(g,s));assert(track&&track.length>200);
  for(let d=0;d<track.length;d+=1)assert(V.open(g,0,...track.at(d)));
  assert.deepEqual(track.at(-10),track.path[0]);assert.deepEqual(track.at(99999),track.path.at(-1))
 })
}
const wall={points:[[800,0],[800,900]],r:90,sign:1},cut={points:[[640,432],[960,432]],sign:-1,r:48};
const ocean=()=>new Float32Array(801*451).fill(-60);
const ports=[[430,430],[1170,430]];
check('一道堤岸可以封航',()=>{
 const g=ocean();assert(V.route(g,0,ports));C.apply(g,wall);assert(!V.route(g,0,ports))
});
check('贯通水道后恢复航行',()=>{
 const g=C.apply(C.apply(ocean(),wall),cut);assert(V.route(g,0,ports))
});
check('涨潮使浅滩可通行',()=>{
 const shelf=ocean().fill(-8);assert(!V.route(shelf,0,ports));assert(V.route(shelf,15,ports))
});
check('连续笔画粗细与输入采样率无关',()=>{
 const a=C.apply(ocean(),wall),b=C.apply(ocean(),{...wall,points:[[800,0],[800,450],[800,900]]});
 assert.deepEqual(a,b)
});
check('点击能单独造岛',()=>{
 const a=C.apply(ocean(),{points:[[275,300]],sign:1,r:48});assert(C.sample(a,275,300)>12)
});
check('海图导出再导入可还原',()=>{
 const s={...C.create(),tide:-3,ports,strokes:[cut,wall]};
 const restored=C.restore(JSON.parse(JSON.stringify(s)));assert.deepEqual(C.build(s),C.build(restored))
});
check('拒绝无效海图',()=>{
 for(const p of [{chart:7},{tide:25},{ports:false},{seed:-1},{strokes:[{}]},{strokes:[{...cut,points:[[400,-3]]}]}])assert.equal(C.restore({...C.create(),...p}),null)
});
for(const [w,h] of [[1600,900],[390,844],[800,500]])check(w+' × '+h+' 视口中心与朝向',()=>{
 const a=C.camera(w,h),[x,y]=a.point(w/2,h/2);assert(Math.abs(x-800)<1e-6&&Math.abs(y-450)<1e-6);
 assert.equal(a.turn,h>w);assert(a.width<=1600.001&&a.height<=900.001)
});
console.log(count+' 项通过，0 项失败');
