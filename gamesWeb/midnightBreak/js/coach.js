'use strict';
function findLine(table,rule,P){
 const cue=table.balls[0],balls=table.balls.filter(b=>!b.gone&&b.id),all=balls.map(b=>b.id).sort((a,b)=>a-b);
 const eligible=balls.filter(b=>rule==='order'?b.id===all[0]:rule==='black'?b.id!==8||all.length===1:true);
 const lines=[];
 for(const o of eligible)for(const p of P.pockets){
  const dx=p.x-o.x,dy=p.y-o.y,d=Math.hypot(dx,dy),x=o.x-P.D*dx/d,y=o.y-P.D*dy/d;
  const options=rule==='bank'?[]:[[x,y,1,1,0]];
  for(const i of [-1,1]){
   options.push([2*i*(P.W-P.R)-x,y,-1,1,1],[x,2*i*(P.H-P.R)-y,1,-1,1])
  }
  for(const [tx,ty,xf,yf,bank] of options){
   const a=Math.atan2(ty-cue.y,tx-cue.x),range=Math.hypot(tx-cue.x,ty-cue.y);
   const dot=(dx*xf*Math.cos(a)+dy*yf*Math.sin(a))/d;
   if(dot<.26)continue;
   const velocity=Math.sqrt(11.8*(range+(d+1)/(dot*dot)))*(bank?1.15:1);
   const power=P.clamp(Math.ceil((velocity-3.2)/.32)/100,.23,.94);
   lines.push({a,power,id:o.id,cost:range+d/dot+bank*28-dot*6})
  }
 }
 lines.sort((a,b)=>a.cost-b.cost);
 for(let i=0;i<lines.length;i++){
  const l=lines[i],info=P.trace(table,l.a);
  if(info.hit!==l.id)continue;
  for(const add of [.04,.16,-.025,.29]){
   const check=P.make(table.balls.filter(b=>!b.gone).map(b=>[b.id,b.x,b.y]));
   const power=Math.min(1,Math.round((l.power+add)*100)/100);
   P.simulate(check,l.a,power);
   if(check.drops.length!==1||check.drops[0]!==l.id||rule==='bank'&&!check.railBefore)continue;
   return {angle:l.a,power,id:l.id}
  }
 }
 return null
}
if(typeof module!=='undefined')module.exports=findLine;
