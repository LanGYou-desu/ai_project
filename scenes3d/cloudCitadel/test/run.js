'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const field=require('../js/voxel'),city=require('../js/citadel'),tour=require('../js/tour'),glb=require('../exportModel');
let i=0;
function test(label,run){run();i++;console.log('OK',label)}
const small=field(16,16,16),noop=()=>{};
test('空场景不分配网格',()=>assert.equal(small.mesh(noop).chunks,0));
test('越界写入不污染相邻行',()=>{
 small.fill(7,0,0,2,1,1,1);assert.equal(small.stats.clipped,1);assert.equal(small.mesh(noop).cubes,0)
});
test('单个体素可见六面',()=>{
 small.fill(0,0,0,1,1,1,1);assert.equal(small.mesh(noop).quads,6)
});
test('面朝向与三角形顺序一致',()=>{
 small.mesh((pos,col,idx)=>{
  for(let j=0;j<idx.length;j+=3){
   const k=idx[j],f=col[k*4+3]%8;
   const v=n=>[0,1,2].map(d=>pos[3*idx[j+n]+d]-pos[3*k+d]);
   const [x,y,z]=v(1),[a,b,c]=v(2);
   assert.equal([y*c-b*z,z*a-x*c,x*b-y*a][f>>1],f%2?1:-1)
  }
 })
});
test('不同材质的共享面不绘制',()=>{
 small.fill(1,0,0,1,1,1,2);assert.equal(small.mesh(noop).faces,10);assert.equal(small.stats.quads,10)
});
test('同材质实体合并为六面',()=>{
 small.fill(-3,0,-3,6,6,6,123);assert.equal(small.mesh(noop).quads,6);assert.equal(small.stats.cubes,216)
});
test('开洞产生内壁',()=>{
 small.fill(-1,0,-1,2,6,2,0);assert.equal(small.mesh(noop).faces,256);assert.equal(small.get(0,0,0),0)
});
test('跨区块剔除内部面',()=>{
 const edge=field(128,32,10);edge.fill(-2,0,-1,4,2,2,2);assert.equal(edge.mesh(noop).faces,40);assert.equal(edge.stats.chunks,2)
});
test('多色随机实体的网格面积与逐体素计数一致',()=>{
 for(let y=0;y<9;y++)for(let z=-7;z<7;z++)for(let x=-7;x<7;x++)small.fill(x,y,z,1,1,1,Math.abs(x*y+z+y*7)%5);
 let area=0,cubes=0;
 for(let y=0;y<9;y++)for(let z=-7;z<7;z++)for(let x=-7;x<7;x++)if(small.get(x,y,z)){
  cubes++;for(let s of [-1,1])area+=Number(!small.get(x+s,y,z))+Number(!small.get(x,y+s,z))+Number(!small.get(x,y,z+s))
 }
 let measured=0;
 small.mesh((p,c,t)=>{
  for(let j=0;j<p.length;j+=12){
   const d=k=>Math.hypot(...[0,1,2].map(i=>p[j+i]-p[j+i+k]));
   measured+=d(3)*d(9)
  }
 });
 assert.equal(small.stats.cubes,cubes);assert.equal(measured,area)
});
const world=field(),parts=city(world);
test('城市建筑清单',()=>assert.deepEqual(parts,{halls:14,towers:13,trees:560,bridges:9,houses:143,falls:4}));
test('建筑和调色板均未越界',()=>{assert.equal(world.stats.clipped,0);assert.ok(world.palette.length<256)});
test('山门与南门下可见通道',()=>{
 for(const [z,y] of [[120,82],[230,55]]){assert.equal(world.get(0,y,z),0);assert.ok(world.get(0,y+7,z))}
});
test('白玉天阶连续九十二级',()=>{
 for(let j=0;j<92;j++){assert.ok(world.get(0,168-j,10+j));assert.equal(world.get(0,169-j,10+j),0)}
});
test('全城顶点、索引与面数检查',()=>{
 let num=0;
 world.mesh((p,c,t)=>{
  assert.equal(p.length/3,c.length/4);
  for(const idx of t)if(idx>=p.length/3)throw Error('索引越界');
  num+=t.length/6
 });
 assert.equal(num,world.stats.quads);assert.ok(num<world.stats.faces*.2);assert.ok(world.stats.cubes>27000000)
});
test('GLB 文件头、区块和缓冲区',()=>{
 const bin=glb(small),json=JSON.parse(bin.subarray(20,20+bin.readUInt32LE(12)).toString());
 assert.equal(bin.readUInt32LE(8),bin.length);assert.equal(bin.toString('ascii',0,4),'glTF');
 assert.equal(json.meshes.length,1);assert.equal(json.buffers[0].byteLength+28+bin.readUInt32LE(12),bin.length);
 for(let v of json.bufferViews)assert.equal(v.byteOffset%4,0)
});
for(const [j,[title,,pos]] of tour.sites.entries())test(title+'相机往返',()=>{
 const p=tour.pose(j);tour.eye(p).forEach((v,i)=>assert.ok(Math.abs(v-pos[i])<1e-6));
 assert.ok(tour.framing(p,.5)>tour.framing(p,1.7))
});
test('镜头极限和移动边界',()=>{
 const p=tour.pose(1);tour.zoom(p,0);tour.orbit(p,8,9);tour.move(p,1e6,1e6,1e6);
 assert.ok(p.radius>0&&p.pitch<Math.PI/2&&p.y===620&&Math.abs(p.x)<=670&&Math.abs(p.z)<=670)
});
test('离线文件、语法与许可',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 assert.equal(html,require('../build')());assert.ok(html.includes('MIT License'));
 assert.doesNotMatch(html,/<script src|<link rel="stylesheet"/);
 for(const m of html.matchAll(/<script>([^]*?)<\/script>/g))new vm.Script(m[1])
});
console.log(i+' 项通过，0 项失败')
