'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const data=require('../data/world.js'),atlas=require('../js/model.js'),glb=require('../js/export.js');
let passed=0;
function check(name,fn){fn();console.log('✓ '+name);passed++;}
const maps=data.map(atlas.make),surface=maps[0],get=name=>surface.points.find(p=>p.name===name);
check('7 张地图、342 个索引地名',()=>{
  assert.equal(maps.length,7);assert.equal(maps.flatMap(m=>m.points).length,342);
  assert.equal(surface.points.filter(p=>!p.parent).length,65);
});
check('所有地名均可定位到本层坐标',()=>{
  for(const m of maps){
    assert.equal(new Set(m.points.map(p=>p.name)).size,m.points.length);
    for(const p of m.points){
      assert.ok(Math.abs(p.x)<m.w/2&&Math.abs(p.z)<m.h/2);
      assert.ok(atlas.areas[p.region]);if(p.parent)assert.ok(m.points.some(q=>q.name===p.parent));
    }
  }
});
check('八处主要城市都有实体模型与地基',()=>{
  const capitals=surface.points.filter(p=>p.level===0);assert.equal(capitals.length,8);
  for(const p of capitals){
    assert.ok(p.y>0);
    assert.ok(surface.blocks.filter(([x,y,z])=>y>p.y&&Math.hypot(x-p.x,z-p.z)<10).length>40);
  }
});
check('老区域、后续扩展与北境区域完整纳入索引',()=>{
  for(const n of ['龙脊雪山','层岩巨渊','沉玉谷·上谷','奥奇卡纳塔','悠悠度假村','风息山','杜南纳深坑','焰羽谷','新基捷城','如翼之峰'])assert.ok(get(n),n);
});
check('大陆方位及稻妻群岛方位',()=>{
  assert.ok(get('蒙德城').x>get('璃月港').x&&get('蒙德城').z<get('璃月港').z);
  assert.ok(get('稻妻城').z>get('璃月港').z&&get('鸣神岛').x>get('海祇岛').x);
  assert.ok(get('至冬宫').z<get('那夏镇').z&&get('那夏镇').z<get('圣火竞技场').z);
  assert.ok(get('赤王陵').x<get('须弥城').x&&get('枫丹廷').z<get('须弥城').z);
});
check('损坏的数据会被拒绝',()=>assert.throws(()=>atlas.unpack({w:2,h:4,grid:''})));
check('同一份地图可复现相同的模型',()=>assert.deepEqual(atlas.make(data[1],1).blocks,maps[1].blocks));
for(const m of maps){
  check(data[m.id].name+' 方块和高程有效',()=>{
    assert.ok(m.blocks.length>3000);
    assert.equal(m.grid.length,m.w*m.h);
    for(const pair of m.grid)if(pair)assert.ok(atlas.areas[pair&31]&&(pair>>5)>0);
    for(const b of m.blocks)assert.ok(b.every(Number.isFinite)&&b[3]>0&&b[4]>0&&b[5]>0&&b[6]>=0&&b[6]<=0xffffff);
  });
  check(data[m.id].name+' GLB 网格索引与模型一致',()=>{
    const buf=Buffer.from(glb(m));
    assert.equal(buf.toString('ascii',0,4),'glTF');assert.equal(buf.readUInt32LE(4),2);
    assert.equal(buf.readUInt32LE(8),buf.length);
    const end=20+buf.readUInt32LE(12),doc=JSON.parse(buf.toString('utf8',20,end));
    assert.equal(doc.buffers[0].byteLength,buf.length-end-8);
    let vertices=0;
    for(const mesh of doc.meshes){
      const p=mesh.primitives[0],n=doc.accessors[p.attributes.POSITION].count;
      vertices+=n;assert.equal(n,doc.accessors[p.attributes.COLOR_0].count);
      const acc=doc.accessors[p.indices],start=end+8+doc.bufferViews[acc.bufferView].byteOffset;
      for(let i=0;i<acc.count;i++)assert.ok(buf.readUInt32LE(start+i*4)<n);
    }
    assert.equal(vertices,(m.blocks.length+1)*8);
  });
}
check('所有页面依赖均可离线读取',()=>{
  const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
  for(const [,file] of read('index.html').matchAll(/(?:src|href)="([^#"][^"]*)"/g)){
    if(file.startsWith('data:'))continue;
    assert.doesNotMatch(file,/^\/|:/);assert.ok(read(file).length);
    if(file.endsWith('.js'))new vm.Script(read(file));
  }
});
console.log(passed+' 项通过，0 项失败');
