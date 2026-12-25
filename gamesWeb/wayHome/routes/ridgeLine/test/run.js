'use strict';
const assert=require('node:assert/strict'),g=require('../js/engine');
let total=0;
function test(title,fn){
 const s=g.start(),act=(cmd,v)=>g.move(s,cmd,v);
 fn(s,act);assert.deepEqual(g.load(JSON.parse(JSON.stringify(s))),s);
 console.log('✓',title);total++
}
test('存档区分作品并拒绝缺失字段',(s)=>{
 assert.throws(()=>g.load({...s,id:'other'}));
 assert.throws(()=>g.load({...s,lv:null}))
});
test('初始网络互通，清线使站点孤立',(s,a)=>{assert.ok(g.routes(s).flat().every(Number.isFinite));a('clear',1);assert.equal(g.routes(s)[4][0],Infinity);a('edit',[1,4]);assert.equal(g.routes(s)[4][0],Infinity)});
test('环线方向影响最短路径',(s,a)=>{assert.equal(g.routes(s)[0][1],1);a('reverse',0);assert.equal(g.routes(s)[0][1],3)});
test('增删车站并限制七站',(s,a)=>{s.area=1;for(let p of [4,5,6])a('edit',[0,p]);assert.throws(()=>a('edit',[0,7]));a('edit',[0,2]);assert.equal(s.lines[0].length,6)});
test('客流守恒及跨线换乘',(s,a)=>{s.wait=s.wait.map(()=>[]);s.wait[0]=[4];const trace=a('run');assert.equal(s.done,1);assert.ok(trace.flat().filter(m=>m.load).length>=3);assert.equal(s.report.earned,17)});
test('超额客流流失与无车补贴',(s,a)=>{a('clear',0);a('clear',1);s.wait[0]=Array(24).fill(1);a('run');assert.equal(s.lost,10);assert.equal(s.cash,172)});
test('票款与扩建门槛',(s,a)=>{assert.throws(()=>a('expand'));a('build',0);assert.equal(g.capacity(s),6);assert.throws(()=>a('build',1))});
test('无效站点拒绝恢复',(s)=>{assert.throws(()=>g.load({...s,pos:[5,0,0,0,0]}));assert.throws(()=>g.load({...s,lines:[[0,0],[],[],[],[]]}))});
test('连续运营并接入所有城区',(s,a)=>{
 const network=[[0,1,2,3,13,8,14],[2,4,3,5,12,15],[0,5,4,7,6,1,16],[2,6,7,9,10,3,11],[1,10,2,15,9,12,13]];
 for(let d=0;d<180;d++){
  if(s.area<4&&s.done>=g.need(s)&&s.cash>=g.expand(s)){
   a('expand');for(let i=0;i<g.active(s);i++){a('clear',i);for(const p of network[i])if(p<g.count(s))a('edit',[i,p])}
   assert.ok(g.routes(s).flat().every(Number.isFinite))
  }
  for(let i of [0,1,2])if(s.lv[i]<Math.min(s.area+1,g.caps[i])&&s.cash>=g.price(s,i))a('build',i);
  a('run');g.load(s)
 }
 console.log('第',s.day,'天，全网送达',s.done,'人，开放',g.count(s),'站');assert.equal(s.area,4);assert.ok(s.stars>=2)
});
const readState=s=>g.load(JSON.parse(JSON.stringify(s)));
test('旧档升级不丢进度，异常故事数据拒绝载入',(s,a)=>{
 a('run');
 const old={...s};delete old.story;
 assert.deepEqual(readState(old),s);
 assert.throws(()=>readState({...s,story:{...s.story,path:[3]}}));
 assert.throws(()=>a('story',['choose',0]));
});
const endings=new Set(), journeys=[];
for(const route of [0,1,2])test('从开局以正式操作走完故事 · 路线 '+route,(s,a)=>{
 function choose(){
  while(g.book.scenes[s.story.path.length]?.ready(s)){
   a('story',['choose',route===2?s.story.path.length%2:route]);assert.deepEqual(readState(s),s);
  }
 }
 const network=[[0,1,2,3,13,8,14],[2,4,3,5,12,15],[0,5,4,7,6,1,16],[2,6,7,9,10,3,11],[1,10,2,15,9,12,13]];
 for(let d=0;d<180;d++){
  if(s.area<4&&s.done>=g.need(s)&&s.cash>=g.expand(s)){
   a('expand');for(let i=0;i<g.active(s);i++){a('clear',i);for(const p of network[i])if(p<g.count(s))a('edit',[i,p])}
   assert.ok(g.routes(s).flat().every(Number.isFinite))
  }
  for(let i of [0,1,2])if(s.lv[i]<Math.min(s.area+1,g.caps[i])&&s.cash>=g.price(s,i))a('build',i);
  const next=s.story.rides.indexOf(0);
  if(next>=0&&[0,0,1,1,2,3,4,4][next]<=s.area&&!s.story.ticket)a('story',['book',next]);
  a('run');g.load(s);choose()
 }

 assert.equal(s.story.path.length,8);
 assert.throws(()=>a('story',['choose',1]));
 const [title]=g.book.epilogue(s);
 console.log('达成结局',title);endings.add(title);journeys.push(JSON.parse(JSON.stringify(s)));
});
assert.equal(endings.size,3);
if(require.main===module)console.log(total+' 项通过，0 项失败');


module.exports={journeys,total:total};
