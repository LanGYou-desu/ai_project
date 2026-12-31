'use strict';
const O=require('../js/ocean');

// Steering only, with a short look-ahead to skirt reefs. No teleportation or health edits.
function pilot(g){
  const {p,mode}=g;
  let detour=null;
  while(!g.result&&g.time<240){
    const goal=O.next(g),d=O.dist(p,goal);
    const strike=!O.ready(g)&&(mode==='web'||mode==='boss'||mode==='hunt');
    const charge=strike&&(mode==='web'||goal.stun>0);
    const dash=charge&&d<190;
    let pulse=d<=p.radius&&(!strike||mode!=='web'&&!charge&&!(goal.immune>0));
    if(!strike||d>400)pulse||=g.shots.some(q=>O.dist(p,q)<p.radius*.8)||g.foes.some(o=>o.stun<=0&&O.dist(p,o)<p.radius*.8);
    if(detour&&(g.time>detour.until||O.dist(p,detour)<66))detour=null;
    if(!detour){
      const a=O.angle(p,goal);
      for(const o of g.reefs){
        const dx=o.x-p.x,dy=o.y-p.y;
        const forward=dx*Math.cos(a)+dy*Math.sin(a);
        const side=dy*Math.cos(a)-dx*Math.sin(a);
        if(forward>0&&forward<Math.min(320,d)&&Math.abs(side)<o.r+30){
          const n=(side>0?1:-1)*(o.r+125);
          detour={x:o.x+Math.sin(a)*n,y:o.y-Math.cos(a)*n,until:g.time+2};break;
        }
      }
    }
    const dest=detour||goal;
    const k=mode==='boss'&&!O.ready(g)&&d<130?0:1/45;
    const input={x:(dest.x-p.x)*k,y:(dest.y-p.y)*k,dash,pulse};
    for(let i=0;i<4;i++)O.step(g,input,1/100);
    g.events.length=0;
  }
  return g.result;
}
module.exports=pilot;
if(require.main===module){
  for(const dark of [false,true]){
    let duration=0;
    for(let id=0;id<36;id++){
      const s=O.fresh();s.easy=true;
      const g=O.create(s,id,dark);pilot(g);duration+=g.time;
      if(g.result!=='won')console.log(dark,id,g.mode,g.result,O.count(g),g.time|0,g.p.x|0,g.p.y|0,O.next(g).x|0,O.next(g).y|0);
    }
    console.log('simulation seconds',duration);
  }
}
