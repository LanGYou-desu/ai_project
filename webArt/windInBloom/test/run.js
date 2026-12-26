'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../js/atelier');
let count=0;
function check(name,f){f();console.log('✓',name);count++}
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
check('打包入口与源码一致',()=>assert.ok(html===require('../build')()));
check('所有依赖已内嵌',()=>{
 assert.doesNotMatch(html,/<script src=|<link rel="stylesheet"|<img src="(?!data:image)/);
 assert.equal(html.split('src="data:image/png;base64,').length,4)
});
for(const [i,scene] of A.scenes.entries())check(scene.name+' 图层尺寸与深链接',()=>{
 const b=fs.readFileSync(path.join(root,'assets',scene.id+'.png'));
 assert.equal(b.readUInt32BE(16),A.width);assert.equal(b.readUInt32BE(20),A.height);
 assert(html.includes(b.toString('base64')));assert.equal(A.parse('#'+scene.id),i)
});
check('非法参数退回首页',()=>assert.equal(A.parse('#flower'),0));
check('首尾循环',()=>assert.deepEqual([-4,-1,0,2,3,4].map(A.wrap),[2,2,0,2,0,1]));
check('风场平滑衰减并保持局部性',()=>{
 const w=[{t:0,x:450,y:678,v:1}];
 assert.equal(A.gust(w,450,678,0),0);
 assert(A.gust(w,493,678,.34)>.5);
 assert(A.gust(w,1350,678,.34)<.001);
 assert.equal(A.gust(w,450,678,3),0);
 assert.equal(A.gust(Array(25).fill(w[0]),493,678,.34),1)
});
check('花草分布可复现',()=>{
 const a=A.random(133),b=A.random(133);for(let i=0;i<100;i++)assert.equal(a(),b())
});
for(const [w,h] of [[320,568],[390,844],[844,390],[1280,720],[2560,1080]])check(w+' × '+h+' 取景与拖动边界',()=>{
 for(const p of [[-1,-1],[2,2],...A.scenes.map(s=>s.focus)])for(const z of [1,1.64,2.5]){
  const {point,scale}=A.camera(w,h,p,z),[x,y]=point(0,0),[a,b]=point(w,h);
  assert(x>=-1e-6&&y>=-1e-6&&a<=A.width+1e-6&&b<=A.height+1e-6);
  assert(Math.abs((a-x)*scale-w)<.001&&Math.abs((b-y)*scale-h)<.001)
 }
});
check('5K 全幅不受视口约束',()=>{
 for(const args of [[320,568],[2560,1080],[412,915]])assert.deepEqual(A.output(...args,true),[5120,2880])
});
check('竖屏与横屏高分辨率输出',()=>{
 for(const [w,h] of [[390,844],[1280,720],[768,1024],[2560,1080],[900,900]]){
  const [x,y]=A.output(w,h);
  assert(Math.max(x,y)>=3840);assert(Math.abs(x/y-w/h)<.001);assert(x*y<=14750000)
 }
});
check('导出坐标与预览采用同一构图',()=>{
 const w=390,h=844,view=A.camera(w,h,[.75,.42],1.64);
 const [x,y]=A.output(w,h),out=A.framing(w,h,view,x,y);
 assert(Math.abs((x/2-out.x)/out.scale-view.point(w/2,h/2)[0])<.001);
 assert(Math.abs((y/2-out.y)/out.sy-view.point(w/2,h/2)[1])<.001)
});
console.log(count+' 项通过，0 项失败');
