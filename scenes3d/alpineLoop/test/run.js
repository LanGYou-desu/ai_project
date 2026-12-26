'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const L=require('../js/line.js');
const T=require('../vendor/three.min.js');
let passed=0;
function test(title,run){
  run();passed++;console.log('  ✓ '+title);
}
function near(a,b,tol=1e-6){assert.ok(Math.abs(a-b)<tol,a+' ≠ '+b);}
function samples(check){
  for(let i=0;i<1200;i++)check(L.length*i/1200);
}
test('闭环长度与四条直线和一整圆一致',()=>near(L.length,320+56*Math.PI));
test('正反方向跨越起点后坐标和切向量保持连续',()=>samples(s=>{
  const a=L.point(s),b=L.point(s-2*L.length);
  for(const key of ['x','z','dx','dz'])near(a[key],b[key]);
}));
test('各段中心和景点一一对应',()=>{
  [[0,68],[68,0],[0,-68],[-68,0]].forEach(([x,z],i)=>{
    const s=L.sector*i,p=L.point(s);
    near(p.x,x);near(p.z,z);assert.equal(L.section(s),i);
  });
});
test('八处直线与曲线的接缝均相切',()=>{
  for(let i=0;i<4;i++)for(const end of [-40,40]){
    const s=L.sector*i+end,a=L.point(s-.0001),b=L.point(s+.0001);
    near(Math.hypot(a.x-b.x,a.z-b.z),.0002);
    near(a.dx*b.dx+a.dz*b.dz,1);
  }
});
test('每段弧长对应相同车速',()=>samples(s=>{
  const a=L.point(s),b=L.point(s+.1);
  near(Math.hypot(a.x-b.x,a.z-b.z),.1);
}));
test('双轨间距与线路法向量一致',()=>samples(s=>{
  const a=L.point(s,1.04),b=L.point(s,-1.04);
  near(Math.hypot(a.x-b.x,a.z-b.z),2.08);
  near((a.x-b.x)*a.dx+(a.z-b.z)*a.dz,0);
}));
test('地形生成的距离场和轨道吻合',()=>samples(s=>{
  for(const d of [-7,0,17]){
    const p=L.point(s,d);near(L.offset(p.x,p.z),d);
  }
}));
test('车体朝向跟随两组轮轴中心的连线',()=>samples(s=>{
  const a=L.point(s+3),b=L.point(s-3),p=L.carriage(s);
  near(p.x,(a.x+b.x)/2);near(p.z,(a.z+b.z)/2);
  near((a.x-b.x)*Math.sin(p.yaw)+(a.z-b.z)*Math.cos(p.yaw),0);
  assert.ok((a.x-b.x)*Math.cos(p.yaw)-(a.z-b.z)*Math.sin(p.yaw)>5.95);
}));
test('过弯时车钩中心间距变化小于 15 厘米',()=>samples(s=>{
  const a=L.carriage(s),b=L.carriage(s+10.58);
  near(Math.hypot(a.x-b.x,a.z-b.z),10.58,.15);
}));
test('正向、反向和暂停的里程计算',()=>{
  near(L.advance(L.length-1,4,1),3);
  near(L.advance(1,-4,.5),L.length-1);
  near(L.advance(9,0,90),9);
});
test('各景点范围覆盖环线且在半程处交接',()=>{
  for(let i=0;i<4;i++){
    const s=(i+.5)*L.sector;
    assert.equal(L.section(s-.01),i);
    assert.equal(L.section(s+.01),(i+1)%4);
  }
});
test('自动运镜在四个区间内均涵盖全部机位',()=>{
  for(let i=0;i<4;i++){
    const modes=new Set();
    for(let j=-60;j<=60;j++)modes.add(L.director(i*L.sector+j));
    assert.deepEqual([...modes].sort(),[0,1,2,3]);
  }
});
test('同一种子可复现地貌',()=>{
  const a=L.random(982),b=L.random(982);
  for(let i=0;i<1000;i++){const x=a();assert.equal(x,b());assert.ok(x>=0&&x<1);}
});
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
test('离线页面引用的脚本和样式均存在',()=>{
  const assets=[...read('index.html').matchAll(/(?:src|href)="([^#"][^"]*)"/g)].filter(([,file])=>!file.startsWith('data:'));
  assert.ok(assets.length>=8);
  for(const [,file] of assets){
    assert.doesNotMatch(file,/^\/|:/);assert.ok(read(file).length);
    if(file.endsWith('.js'))new vm.Script(read(file));
  }
});
const env=vm.createContext({THREE:T,Line:L,innerHeight:800,innerWidth:1280});
for(const file of ['scenery','train','cabin'])vm.runInContext(read('js/'+file+'.js'),env);
const scene=new T.Scene(),land=env.createScenery(scene);
test('体素批次矩阵和颜色全部有限，方块尺寸为正',()=>{
  let total=0;
  scene.traverse(m=>{
    if(!m.isInstancedMesh)return;
    total+=m.count;
    assert.ok(m.instanceMatrix.array.every(Number.isFinite));
    assert.ok(m.instanceColor.array.every(Number.isFinite));
    const mat=new T.Matrix4();
    for(let i=0;i<m.count;i++){m.getMatrixAt(i,mat);assert.ok(mat.determinant()>0);}
  });
  assert.ok(total>10000);
});
const cars=new T.Group(),train=env.createTrain(cars,land.batch);
test('四节车厢在整条环线上都与线路对齐',()=>{
  assert.equal(cars.children.length,4);
  samples(s=>{
    train.position(s,0);
    cars.children.forEach((car,i)=>{
      const v=L.carriage(s+(1.5-i)*10.58);
      near(car.position.x,v.x);near(car.position.z,v.z);near(car.rotation.y,v.yaw);
    });
  });
});
test('靠窗机位隐藏本节车厢，离开后恢复',()=>{
  train.position(0,1);
  assert.deepEqual(cars.children.map(c=>c.visible),[true,false,true,true]);
  train.position(0,0);assert.ok(cars.children.every(c=>c.visible));
});
test('三种时段下车窗和湖水配色不同',()=>{
  const sea=scene.children.find(c=>c.geometry?.type==='PlaneGeometry');
  const windows=cars.children[0].children[2];
  for(const mesh of [sea,windows]){
    const palette=[0,1,2].map(i=>{land.light(i);train.light(i);return mesh.material.color.getHex();});
    assert.equal(new Set(palette).size,3);
  }
});
test('四个机位仅在车内两种视角叠加内景并恢复清屏',()=>{
  let calls=0;
  const renderer={autoClear:true,clearDepth(){},render(scene,cam){
    calls++;assert.equal(this.autoClear,false);assert.ok(cam.isOrthographicCamera);
    assert.equal(scene.children.filter(m=>m.isGroup&&m.visible).length,1);
  }};
  const cabin=env.createCabin(land.batch);
  for(const ratio of [.46,1.65])for(let i=0;i<4;i++){
    cabin(renderer,i,ratio,0,0);assert.ok(renderer.autoClear);
  }
  assert.equal(calls,4);
});
console.log(passed+' 项通过，0 项失败');
