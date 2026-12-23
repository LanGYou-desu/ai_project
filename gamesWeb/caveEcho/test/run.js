'use strict';
const assert=require('node:assert/strict');
const {waterRange,zone,caves,sample,dive,distance,aligned,turn,collect,use,swim,eddy}=require('../js/engine');
let count=0;
function check(ok,msg){assert.ok(ok,msg);count++}
check(caves.length===5);
for(const [id,c] of caves.entries()){
  check(c.path.length>=20);
  check(c.lengths.every((s,j)=>!j||s>c.lengths[j-1]));
  check(c.path.every((p,j)=>sample(c,c.lengths[j]).every((v,i)=>Math.abs(v-p[i])<.0001)));
  check(c.targets.length===3&&c.beats.length===3);
  const g=dive(id);
  check(!aligned(g)&&!collect(g,true));
  let steps=0;
  while(!g.over&&steps++<10000){
    const pt=c.targets[g.next],target=pt&&distance(g)<4?pt:{x:0,y:0};
    const x=Math.sign(target.x-g.x),y=Math.sign(target.y-g.y);
    swim(g,{f:1,x,y,fast:false},.05);
    if(g.dir>0&&aligned(g)){
      check(collect(g,true));check(g.power>0);
    }
  }
  check(g.over==='完整档案',JSON.stringify(g));check(g.gas>0&&g.crisis);
  check(g.proof===3&&g.next===3&&g.log.length===3);
  const t=dive(id);t.s=5;turn(t);
  for(let i=0;i<100&&!t.over;i++)swim(t,{x:0,y:0,f:1},.05);
  check(t.over==='提前撤回');
  const s=dive(id);
  for(const p of c.targets){
    s.s=p.s;s.x=p.x;s.y=p.y;check(collect(s,false));
  }
  s.s=1;swim(s,{x:0,y:0,f:1},.05);check(s.over==='残缺档案');
}
const g=dive(0);
use(g,'KeyQ');use(g,'KeyQ');check(g.beacons.length===1);
use(g,'KeyX');check(g.echo===6&&g.power===94);
use(g,'KeyF');check(g.boost);
g.gas=32;use(g,'KeyR');use(g,'KeyR');check(g.gas===59&&!g.spare);
g.x=.9;swim(g,{x:1,y:0,f:1},.1);check(g.silt>0&&g.gas<58);
g.gas=.01;swim(g,{x:0,y:0,f:0},.1);check(g.over==='信号中断');
for(const [id,c] of caves.entries()){
  const checkLight=dive(id);
  const normal=waterRange(checkLight);use(checkLight,'KeyF');
  check(waterRange(checkLight)>normal);
  checkLight.silt=1;
  const glare=waterRange(checkLight);
  use(checkLight,'KeyF');check(waterRange(checkLight)>glare);
  use(checkLight,'KeyB');
  swim(checkLight,{f:0,x:0,y:0},.1);
  check(checkLight.cell<100&&checkLight.power===100);
  checkLight.s=c.lengths.at(-1);check(zone(checkLight)===c.zones.at(-1)[1]);
  const a=dive(id),b=dive(id);
  a.s=b.s=c.total*.31;
  const pulse=eddy(a);check(pulse.active);
  a.x=pulse.x;a.y=pulse.y;
  swim(a,{x:0,y:0,f:1},.1);swim(b,{x:0,y:0,f:1},.1);
  check(a.gas>b.gas&&a.silt<b.silt);
  use(a,'KeyQ');turn(a);a.silt=1;swim(a,{x:0,y:0,f:1},.05);
  check(a.echo>5&&a.silt>.9&&a.marked===1);
  a.echo=0;swim(a,{x:0,y:0,f:1},.05);check(!a.echo);
}
console.log(count+' 项通过，0 项失败');
