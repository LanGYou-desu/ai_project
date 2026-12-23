'use strict';
const assert=require('node:assert/strict');
const {height,stages,origin,points,start,weather,walk,supply,advance}=require('../js/engine');
let count=0;
const check=(ok,msg)=>{assert.ok(ok,msg);count++};
check(stages.length===6);
check(height(...origin(0))===3579);
check(height(...origin(5))===3740);
check(height(2*30.82,6*25.67)===3761);
for(let i=0;i<6;i++){
  const g=start(i,true),a=points(i);
  check(g.i===i&&a.length===3);
  check(height(g.x,g.z)>3000);
  check(a.every(p=>height(p.x,p.z)>3000));
  check(weather(g)>0&&weather(g)<1.5);
}
function hike(intel,search,last){
  const g=start();
  for(let i=0;i<6;i++){
    for(const j of search?[0,1,2]:[0,2]){
      const p=points(i)[j];
      let spins=0;
      while(Math.hypot(g.x-p.x,g.z-p.z)>4){
        g.yaw=Math.atan2(p.x-g.x,g.z-p.z);
        walk(g,{forward:1,right:0,fast:g.stamina>25,brace:weather(g)>.85},.05);
        if(g.heat<32&&g.tea)supply(g,true);
        if(g.stamina<25&&g.food)supply(g,false);
        if(++spins>4000||g.over)throw Error('Cannot finish '+i+' '+JSON.stringify(g));
      }
      if(j===1)g.found.push(i);
      check(g.heat>0);
    }
    advance(g,i===5?last:intel);
    check(g.i===Math.min(i+1,5));
  }
  check(g.walked>1400);return g.over;
}
check(hike(true,true,true)==='两个回音');
check(hike(false,false,true)==='未结的呼号');
check(hike(false,false,false)==='护送归队');
const g=start(3);g.heat=1;
walk(g,{forward:0,right:0},10);check(g.over==='失温撤离');
const a=start(1,true);
for(let i=0;i<100;i++)walk(a,{forward:1,right:0,fast:true},1);
check(a.heat===100&&a.stamina===100&&a.walked>300);
check(!supply(a,true));
const b=start();b.heat=25;b.stamina=10;
check(supply(b,true)&&b.tea===2&&b.heat===57);
check(supply(b,false)&&b.food===2&&b.stamina===100);
b.food=0;check(!supply(b,false));
const wind=start(3),shelter=start(3);
wind.clock=shelter.clock=2.5;
walk(wind,{forward:0,right:0,brace:false},.1);
walk(shelter,{forward:0,right:0,brace:true},.1);
check(wind.x>shelter.x&&wind.heat<shelter.heat);
const free=start(0,true);
walk(free,{forward:1,right:0,fast:true},.5);
check(free.walked>5);
const low=start(5);low.heat=4;advance(low,true);
check(low.over==='失温撤离');
console.log(count+' 项通过，0 项失败');
