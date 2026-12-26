'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');
const source=read('shell.html');
const scripts=Array.from(source.matchAll(/<script src="(js\/(?!ui)[^"]+)"/g),m=>read(m[1]));
const three=require('../vendor/three.min.js');
const run=new Function('THREE','assert',scripts.join('\n')+'\n('+verify.toString()+')()');
function verify(){
 assert.deepEqual(boundaries,[0,1350,2600,7000,12000,13000,15500]);
 assert.equal(shaftRadius(0)*2,1000);
 assert.deepEqual([0,2,3].map(j=>zoneAt(2,j)),[10,2,2]);
 assert.deepEqual([0,1,2,3].map(j=>zoneAt(7,j)),[19,11,11,7]);
 assert.equal(zones[9].origin.y+15500,300);
 let views=0;
 for(let i=0;i<guide.length;i++){
   if(i===8)continue;
   const g=guide[i];assert.ok(g.refs.length>=2&&g.refs.every(([,link])=>/^https:/.test(link)));
   for(let j=0;j<g.views.length;j++){
     const z=zoneAt(i,j),v=g.views[j],eye=toWorld(V(...v.slice(1,4)),z);
     assert.ok(v.slice(1).every(Number.isFinite));views++;
     assert.equal(levelAt(-eye.y),i===9?6:i,v[0]);
   }
 }
 const triangles=g=>{
   assert.ok(g.index.count%3===0);
   const p=g.getAttribute('position');
   assert.ok(p.array.every(Number.isFinite));
   assert.ok(g.getAttribute('pigment').array.every(Number.isFinite));
   assert.ok(g.index.array.every(x=>x<p.count));
   return g.index.count/3;
 };
 let total=0;
 for(let i=0;i<builders.length;i++){
   if(i===8)continue;
   const {geometry,movers,instances}=model(i);
   let count=triangles(geometry);
   for(let o of movers)count+=triangles(o.geometry);
   for(let {near,far,cells} of instances.values()){
      triangles(far);const n=triangles(near);
      for(let cell of cells.values())count+=n*cell.length;
   }
   assert.ok(count>30000);total+=count;
   console.log(i,segmentNames[i]||guide[i].name,count.toLocaleString('en-US'));
 }
 let surface=0,prev=0;
 const {bands}=terrain(new T.Scene(),null);
 for(let {start,end,level} of bands){
   assert.equal(start,prev);prev=end;
   assert.equal(levelAt((start+end)/2),level);
   surface+=triangles(canyonBand(start,end,level));
 }
 assert.equal(prev,20000);
 assert.ok(surface>4000000);
 console.log({views,detailStations:builders.length-1,allNearTriangles:total,bands:bands.length,surface});
}
run(three,assert);
assert.equal(require('../build.js')(),read('index.html'),'请先运行 node build.js');
console.log('尺度、层界、资料链接格式、相机、网格与离线包检查通过');
