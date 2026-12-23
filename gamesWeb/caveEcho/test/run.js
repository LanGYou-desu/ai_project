'use strict';
const assert=require('node:assert/strict');
const {resumeDive,soundFan,homeCost,traceDive,gasRate,waterRange,zone,caves,sample,dive,distance,aligned,turn,collect,use,swim,nav,chart,aim,fix,freeIds,volumeFor,hazard}=require('../js/engine');
let count=0;
function check(ok,msg){assert.ok(ok,msg);count++}
function pilot(g,stop){
  for(let j=0;j<8500&&!g.over&&!stop();j++){
    aim(g,fix(g).focus);
    swim(g,{f:1},.05);
  }
  check(stop()&&!g.death,JSON.stringify([g.id,g.track,g.pos,g.over,fix(g).focus]));
}
check(freeIds.length===7);
check(caves.length===5);
check(resumeDive(null)===null&&resumeDive({id:9,s:5})===null);
const modern=dive(6);
check(resumeDive(modern)===modern);
for(const [id,c] of caves.entries()){
  const s=c.lengths[c.sites[1]];
  const old={id,s,kit:2,next:1,proof:1,gas:63,dir:1,beacons:[1,s],passed:[s],log:['记录'],clouds:[{s,t:1,k:.6}]};
  const g=resumeDive(old);
  check(distance(g)<.001&&aligned(g));
  check(g.gas===63&&g.proof===1&&g.kit===2&&g.log[0]==='记录');
  check(g.passed[0]===1&&nav.dist(g.beacons[1],g.pos)<.001&&nav.dist(g.clouds[0].p,g.pos)<.001);
  const back=resumeDive({...old,dir:-1,next:3,s:s*.73});
  check(volumeFor(id).field(back.pos)>0&&back.dir===-1&&back.next===3);
  swim(back,{f:1},.05);
  check([...back.pos,back.gas,back.pitch,back.yaw].every(Number.isFinite));
}
for(const id of [0,1,2,3,4,5,6,7,8]){
  const n=chart(id),v=volumeFor(id);
  if(freeIds.includes(id)){
    check(n.nodes.every(a=>Number.isFinite(n.guide(a.p,n.start).length)));
    check(n.edges.every(e=>Array.from({length:51},(_,i)=>nav.add(e.a.p,e.dir,e.len*i/50)).every(p=>v.field(p)>Math.max(.135,v.step*.48))));
    check(n.nodes.filter(a=>a.links.length>2).length===({0:0,1:0,2:3,5:6,6:5,7:3,8:7})[id]);
    // Visit every mark from the entrance in isolation. No teleports,
    // station skips or gas resets on either leg.
    for(let i=0;i<n.marks.length;i++){
      const g=dive(id,0,true);g.track=i;
      pilot(g,()=>distance(g)<1);
      check(collect(g)&&g.seen.includes(i));
      turn(g);pilot(g,()=>g.over==='探洞归来');
    }
    const s=dive(id,0,true);
    const initial=soundFan(s);
    check(initial.rays.length===49&&initial.front>0);
    check(initial.rays.every(a=>a.d>=0&&a.d<=initial.range));
    check(homeCost(s).gas===0);
    const previous=[...s.pos];
    traceDive(s);s.pos=[...n.marks[0].node.p];traceDive(s);
    check(s.trail.length===2&&nav.dist(s.trail[0],previous)===0);
    const normalRate=gasRate(s),cost=homeCost(s);
    check(normalRate<gasRate(s,true)&&cost.gas>0);
    s.quiet=true;check(homeCost(s).seconds>cost.seconds);
    s.kit=2;check(gasRate(s)<normalRate);
    s.kit=0;s.pos=previous;s.quiet=false;
    const normal=waterRange(s);use(s,'KeyF');check(waterRange(s)>normal);
    s.silt=1;const glare=waterRange(s);use(s,'KeyF');check(waterRange(s)>glare);
    use(s,'KeyB');swim(s,{},.1);check(s.cell<100&&s.power===100);
    use(s,'KeyQ');use(s,'KeyQ');check(s.beacons.length===1);
    turn(s);swim(s,{},.05);check(s.echo>5&&s.marked===1);
  }
  if(id>=5)continue;
  const c=caves[id];
  check(c.path.length>=20);
  check(c.lengths.every((s,j)=>!j||s>c.lengths[j-1]));
  check(c.path.every((p,j)=>sample(c,c.lengths[j]).every((v,i)=>Math.abs(v-p[i])<.0001)));
  check(c.sites.length===3&&c.beats.length===3);
  for(const rich of [true,false]){
    const g=dive(id);
    check(!aligned(g)&&!collect(g,true));
    for(let i=0;i<3;i++){
      pilot(g,()=>aligned(g));check(collect(g,rich));
    }
    pilot(g,()=>g.over===(rich?'完整档案':'残缺档案'));
    check(g.gas>0&&g.crisis&&g.next===3&&g.log.length===3);
    check(g.proof===(rich?3:0));
  }
  const t=dive(id);turn(t);swim(t,{},.05);check(t.over==='提前撤回');
}
const g=dive(7);
use(g,'KeyX');check(g.echo===6&&g.power===94);
g.gas=32;use(g,'KeyR');use(g,'KeyR');check(g.gas===59&&!g.spare);
g.gas=.01;swim(g,{},.1);check(g.over==='气源耗尽'&&g.death);
const h=dive(7),p=[...h.pos];h.yaw=0;h.pitch=0;swim(h,{f:1},.1);
check(h.pos[2]<p[2]&&h.pos[0]===p[0]);h.pitch=-Math.PI/2;swim(h,{f:1},.1);check(h.pos[1]<p[1]);
const atRest=[...h.pos];swim(h,{},.1);check(!nav.dist(h.pos,atRest));
for(const [name,k,move] of [['撞岩重伤','injury',{f:1,fast:true}],['狭缝受困','snag',{f:1}],['浑水迷失','panic',{x:1}],['力竭昏迷','fatigue',{f:1,fast:true}]]){
  const g=dive(7);g.pos=[...chart(7).paths[7][6].node.p];g.pitch=Math.PI/2;
  if(k==='fatigue')g.fatigue=.999;
  let warned=false;
  for(let j=0;j<600&&!g.over;j++){
    if(hazard(g))warned=true;
    swim(g,move,.05);
  }
  check(warned&&g.over===name,[name,g.over,g[k],g.pos].join());
  const b=dive(7);b[k]=.8;swim(b,{},.5);check(b[k]<.8&&!b.over);
}
const probe=dive(7);const axial=soundFan(probe).front;
probe.yaw+=Math.PI/2;
check(soundFan(probe).front<axial);
probe.pitch=-Math.PI/2;
for(let i=0;i<12;i++)swim(probe,{f:1},.05);
check(probe.low&&probe.silt>0);
const mud=probe.silt;use(probe,'KeyZ');swim(probe,{f:1},.05);
check(!probe.low&&probe.silt<mud);
probe.power=0;probe.backup=true;use(probe,'KeyB');check(probe.backup);
console.log(count+' 项通过，0 项失败');
