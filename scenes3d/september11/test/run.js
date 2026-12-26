'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8').replace(/\r\n/g,'\n');
const timeline=require('../js/timeline');
const {frame,tower,chapters,duration}=timeline;
let total=0;
function check(condition,title){assert.ok(condition,title);total++}
check(duration===112,'剪辑时长');
check(frame(-5).t===0 && frame(200).t===112,'限制播放范围');
check(chapters.map(c=>c.time).join(' ')==='08:30 08:46 09:03 09:37 09:59 10:03 10:28 10:30','历史时刻');
for(const [i,c] of chapters.entries()){
  const f=frame(c.at);
  check(f.clock===c.time&&f.index===i&&f.chapter===c,'章节定位 '+c.time);
}
const times=Array.from({length:duration*20+1},(_,i)=>frame(i/20).clock);
check(times.every((v,i)=>!i||v>=times[i-1]),'历史时间单调');
check(frame(73).clock==='09:59'&&frame(105).clock==='10:28','倒塌镜头保留对应分钟');
check(tower(15,0).approach && !tower(15,1).approach,'第一架飞机入镜');
check(tower(31,1).approach && !tower(31,0).approach,'第二架飞机入镜');
check(tower(16,0).hit===0&&!tower(16,0).approach,'北塔撞击时刻');
check(tower(32,1).hit===0&&!tower(32,1).approach,'南塔撞击时刻');
check(tower(64,1).drop===0 && tower(68,1).drop>0 && tower(73,1).drop===1,'南塔倒塌进度');
check(tower(80,1).drop===1&&tower(80,0).drop===0,'两次倒塌之间');
check(tower(96,0).drop===0 && tower(101,0).drop>0 && tower(105,0).drop===1,'北塔倒塌进度');
check(tower(0,0).hit<0&&tower(0,1).drop===0,'回到开场');
const {shot,caption,sites,facadeFall}=timeline;
check(sites.reduce((n,s)=>n+s.views.length,0)===11,'三地十一机位');
check(chapters.map(c=>shot(c.at).site).join('')==='00010200','六个关键时刻在对应现场');
check(frame(facadeFall).clock==='10:15','阿灵顿局部坍塌时钟');
check(shot(41).view===4&&shot(110).view===4,'两次切到撤离码头');
check(shot(44).site===1&&shot(60).site===0,'切到阿灵顿与返回纽约');
check(shot(76).site===2&&shot(89).site===1&&shot(93).site===0,'宾州至阿灵顿再到纽约');
check(caption(88,1,2).title!==caption(90,1,2).title,'外墙倒塌前后字幕');
check(caption(40,0,4).title==='沿水路撤离','码头疏散字幕');
check(caption(48,0,0).title==='曼哈顿下城','固定地点时显示当地画面说明');
check(caption(86,2,0).text.includes('33 名乘客'),'宾州后续记录');
for(const c of chapters){
  const plan=shot(c.at);
  check(caption(c.at,plan.site,plan.view).title===c.title,'节点画面匹配 '+c.time);
}
check(times.every((_,i)=>{const s=shot(i/20);return sites[s.site].views[s.view]}),'全程机位索引有效');
const context=vm.createContext({console:{warn(){},log(){},error:console.error},Chronicle:timeline});
for(const file of ['vendor/three.min','js/manhattan','js/optics','js/motion','js/response'])vm.runInContext(read(file+'.js'),context);
const {THREE,Manhattan,Optics,Motion}=vm.runInContext('({THREE,Manhattan,Optics,Motion})',context);
const towers=[0,1].map(i=>Manhattan.tradeCenter(Optics.surfaces({}),i));
for(const [i,obj] of towers.entries()){
  const geo=obj.geometry;
  geo.computeBoundingBox();
  check(Math.abs(geo.boundingBox.max.y-(i?419.93:527))<.02,obj.name+' 屋顶设施最高点');
  const type=geo.attributes.kind;
  let ribs=0;
  for(let j=0;j<type.count;j++)if(type.getX(j)===6+i)ribs+=1/16;
  check(ribs===59*4,obj.name+' 四面外柱');
  check(geo.attributes.position.array.every(Number.isFinite),obj.name+' 有效顶点');
}
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
camera.position.set(0,57,1780);
const update=Motion.create(scene,Optics.surfaces({}),towers);
update(68,camera);
const clouds=scene.children.find(o=>o.geometry?.attributes.centerSize);
const snapshot=()=>clouds.geometry.attributes.centerSize.array.slice(0,clouds.geometry.instanceCount*4);
const first=snapshot();
check(towers[1].material.uniforms.limits.value.y<306 && towers[0].visible,'下部楼层保留');
check(scene.children.some(o=>o.isInstancedMesh&&o.visible&&o.count>0),'外墙碎片');
update(duration,camera);
check(towers.every(o=>!o.visible),'片尾双塔已倒塌');
update(0,camera);
check(towers.every(o=>o.visible)&&!clouds.visible,'倒带恢复');
update(68,camera);
check(first.length===snapshot().length&&first.every((v,i)=>v===clouds.geometry.attributes.centerSize.array[i]),'同一时刻烟尘可复现');
const Response=vm.runInContext('Response',context);
for(const rural of [false,true]){
  const location=new THREE.Scene(),at=rural?80:48;
  const animate=Response.incident(location,Optics.surfaces({}),rural,()=>0);
  const plane=location.children.find(obj=>obj.isGroup);
  const plume=location.children.find(obj=>obj.geometry?.attributes.centerSize);
  animate(at-1,camera);
  check(plane.visible&&!plume.visible,'入镜与烟尘时序 '+at);
  animate(at+10,camera);
  check(!plane.visible&&plume.geometry.instanceCount>100,'事发后烟尘 '+at);
  const values=plume.geometry.attributes.centerSize.array.slice();
  animate(at-8,camera);
  check(!plane.visible&&!plume.visible,'回溯清除现场 '+at);
  animate(at+10,camera);
  check(values.every((v,i)=>v===plume.geometry.attributes.centerSize.array[i]),'重新定位烟尘 '+at);
}
const html=require('../build')();
check(html===read('index.html'),'离线入口与源码一致，请先运行 node build.js');
check(!/<script src=|<link rel="stylesheet"/i.test(html),'无外部脚本与样式');
check(html.includes('Permission is hereby granted'),'包含 Third-party MIT 许可');
console.log('通过：'+total+' 项断言');
