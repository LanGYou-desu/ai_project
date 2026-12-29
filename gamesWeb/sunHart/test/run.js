'use strict';
const T=require('../js/rules'),S=require('../js/chronicle');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
let count=0;
function test(a,b=true){assert.deepEqual(a,b);count++}
const html=require('../build')();
test(html===fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/\r\n/g,'\n'));
test(html.match(/data:image\/jpeg;base64,/g).length,3);
test(!/<script src=|<link rel="stylesheet"/.test(html));
test(new Set(S.lands.map(x=>x.name)).size,7);
test(new Set(S.lands.flatMap(x=>x.scenes.map(a=>a[0]))).size,21);
test(new Set(S.lands.map(x=>x.child)).size,7);
test(S.endings.length,3);
const s=T.fresh(),copy=o=>T.read(JSON.stringify(o));
test(copy(s),s);
for(const bad of [null,'','{}','{','[]'])test(T.read(bad),null);
for(const o of [{v:2},{phase:-1},{log:[]},{x:9999},{n:1},{home:10},{hp:0},{h:null},{ending:2}])test(copy({...s,...o}),null);
T.travel(s,2);test(s.n,0);
test(T.endings(s),[0]);
const kinds=new Set();
for(let n=0;n<7;n++){
 const a=S.lands[n],c=T.region(n);
 test(a.keeper.includes(' · ')&&a.scenes.length===3&&a.scenes.every(([h,t])=>h&&t.length>=25)&&a.memory.length>=25);
 if(n<6)test(!!(a.keep&&a.free&&a.after.length===2));
 test(c.nodes.length,10);
 test(c.nodes.every(node=>T.route(c,0,node.i).at(-1)===node.i));
 test(c.nodes.filter(m=>m.site!==-1).map(m=>m.site).sort(),[0,1,2]);
 test(c.edges.filter(e=>e.b===8).every(e=>e.phase===1));
 for(const e of c.edges){
  const mid={x:(e.A.x+e.B.x)/2,z:(e.A.z+e.B.z)/2};
  test(T.ground(c,mid,e.phase)?.edge===e);
  test(T.ground(c,mid,1-e.phase),null);
  const walker=T.fresh();walker.n=n;walker.h=e.dir;walker.phase=e.phase;
  walker.x=e.A.x+4*e.dx;walker.z=e.A.z+4*e.dz;
  let ok=true;
  for(let u=4;u<e.len-4;u+=.32)ok=T.move(walker,c,1,0,.32)&&ok;
  test(ok&&walker.home===e.b&&T.dist(walker,e.B)<4.1)
 }
 T.travel(s,n);test(s.n,n);test(T.goal(s,c),0);
 const g=T.entry(s);g.talk=true;
 for(let i=0;i<3;i++){
  const id=T.goal(s,c);test(c.nodes[id].site,i);
  T.warp(s,c,id);s.phase=c.nodes[id].phase;
  test(!T.guide(s,c,id).change&&T.guide(s,c,id).here);
  g.shards|=1<<i;test(copy(s),s)
 }
 test(T.ready(s));test(T.goal(s,c),9);
 T.warp(s,c,8);test(!!(g.visited&256));g.rescue=true;
 const p=T.trial(n);kinds.add(p.kind);test(!T.solve(p));
 if(p.kind==='line'){test(T.play(p,0));test(!T.play(p,0))}
 if(p.kind==='words'){test(T.play(p,0));test(!T.play(p,0))}
 if(p.kind==='wheel')T.play(p,0);
 let steps=0;
 while(!T.solve(p)&&steps<24){assert.ok(T.play(p,T.tip(p)));steps++}
 test(steps>0&&T.solve(p));
 if(n<6)g.choice=n%2;
 test(copy(s),s);test(T.open(s),Math.min(6,n+1));
 test(T.endings(s),n===6?[0,1,2]:n===5?[0,1]:[0])
}
test(kinds.size,3);
for(let i=0;i<3;i++){s.ending=i;s.log[6].choice=i;test(copy(s),s)}
T.travel(s,0);test(copy(s),s);
s.log[1].rescue=false;test(copy(s),null);
console.log('通过：'+count+' 项断言');
