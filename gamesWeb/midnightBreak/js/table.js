'use strict';
const Pool=(()=>{
 const W=11,H=5.5,R=.265,D=2*R,P=.56,step=1/240;
 const pockets=[],rails=[];
 for(const y of [-1,1]){
  for(const x of [-1,1]){
   pockets.push({x:x*W,y:y*H});
   const add=(x1,y1,x2,y2)=>rails.push([x*x1,y*y1,x*x2,y*y2]);
   add(.711,H,W-.83,H);add(.711,H,.49,H+.45);
   add(W-.83,H,W-.38,H+.48);add(W,H-.83,W+.48,H-.38)
  }
  pockets.push({x:0,y:y*(H+.196)});
  rails.push([y*W,-H+.83,y*W,H-.83])
 }
 const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
 const ball=(id,x,y)=>({id,x,y,vx:0,vy:0,gone:false,rollX:0,rollY:0});
 function rack(){
  const ids=[1,11,5,10,8,3,4,12,6,13,14,7,9,15,2],a=[ball(0,-5.5,0)];
  for(let j=0;j<5;j++)for(let k=0;k<=j;k++)a.push(ball(ids.shift(),5.3+j*.461,(k-j*.5)*.532));
  return a
 }
 function make(layout){
  return {balls:layout?layout.map(b=>ball(...b)):rack(),moving:false,elapsed:0,spin:0,events:[],first:null,railBefore:false,drops:[]}
 }
 function placeable(t,x,y){
  return Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x)<W-R&&Math.abs(y)<H-R&&
   pockets.every(p=>Math.hypot(x-p.x,y-p.y)>P+.09)&&
   !t.balls.some(b=>b.id&&!b.gone&&Math.hypot(x-b.x,y-b.y)<D+.005)
 }
 function replace(t,id=0){
  const b=t.balls.find(b=>b.id===id);
  for(let j=0;j<17;j++)for(let i=0;i<35;i++){
   const y=(j%2?1:-1)*Math.ceil(j/2)*.6,x=(id?1:-1)*(5.5-i*.59);
   if(placeable(t,x,y)){Object.assign(b,ball(id,x,y));return}
  }
 }
 function strike(t,angle,power,spin=0){
  if(t.moving||t.balls[0].gone||![angle,power,spin].every(Number.isFinite)||power<=0)return false;
  const b=t.balls[0],speed=3.2+clamp(power,0,1)*32;
  b.vx=Math.cos(angle)*speed;b.vy=Math.sin(angle)*speed;
  Object.assign(t,{moving:true,elapsed:0,spin:clamp(spin,-1,1),events:[],first:null,railBefore:false,drops:[]});
  return true
 }
 function pair(t,a,b){
  const x=b.x-a.x,y=b.y-a.y,sq=x*x+y*y;
  if(sq>D*D)return;
  const d=Math.sqrt(sq)||.00001,nx=x/d,ny=y/d,overlap=(D-d+.00001)*.5;
  a.x-=nx*overlap;a.y-=ny*overlap;b.x+=nx*overlap;b.y+=ny*overlap;
  const v=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
  if(v<=0)return;
  const k=v*.986;
  a.vx-=nx*k;a.vy-=ny*k;b.vx+=nx*k;b.vy+=ny*k;
  if(a.id===0&&t.first===null){
   t.first=b.id;
   const follow=t.spin*v*.31*Math.exp(-t.elapsed*1.2);
   a.vx+=nx*follow;a.vy+=ny*follow
  }
  if(v>.35)t.events.push(['hit',v,a.id,b.id])
 }
 function rail(t,b,[x,y,u,v]){
  const dx=u-x,dy=v-y;
  const near=clamp(((b.x-x)*dx+(b.y-y)*dy)/(dx*dx+dy*dy),0,1);
  const sx=b.x-x-near*dx,sy=b.y-y-near*dy,d2=sx*sx+sy*sy;
  if(d2>=R*R)return;
  const d=Math.sqrt(d2)||.00001,nx=sx/d,ny=sy/d;
  b.x+=nx*(R-d+.00001);b.y+=ny*(R-d+.00001);
  const dot=b.vx*nx+b.vy*ny;
  if(dot>=0)return;
  b.vx-=1.82*dot*nx;b.vy-=1.82*dot*ny;
  if(!b.id&&t.first===null)t.railBefore=true;
  if(dot<-.25)t.events.push(['rail',-dot,b.id])
 }
 function tick(t){
  if(!t.moving)return;
  t.elapsed+=step;
  for(const b of t.balls){
   if(b.gone)continue;
   const speed=Math.hypot(b.vx,b.vy);
   if(!speed)continue;
   b.x+=b.vx*step;b.y+=b.vy*step;b.rollX+=b.vx*step;b.rollY+=b.vy*step;
   const f=Math.max(0,1-(4.72+.154*speed)*step/speed);
   b.vx*=f;b.vy*=f;
   if(Math.abs(b.x)>W-.8||Math.abs(b.y)>H-.8){
    const hole=pockets.findIndex(p=>(b.x-p.x)**2+(b.y-p.y)**2<P*P);
    if(hole!==-1||Math.abs(b.x)>W+.32||Math.abs(b.y)>H+.32){
     b.gone=true;b.hole=hole;b.sunkAt=t.elapsed;b.vx=b.vy=0;t.drops.push(b.id);t.events.push(['sink',speed,b.id,hole]);continue
    }
    for(const edge of rails)rail(t,b,edge)
   }
  }
  for(let i=0;i<t.balls.length;i++){
   const a=t.balls[i];if(a.gone)continue;
   for(let j=i+1;j<t.balls.length;j++)if(!t.balls[j].gone)pair(t,a,t.balls[j])
  }
  t.moving=t.elapsed<14&&t.balls.some(b=>!b.gone&&(b.vx||b.vy));
  if(!t.moving)for(const b of t.balls)b.vx=b.vy=0
 }
 function simulate(t,angle,power,spin=0){
  if(!strike(t,angle,power,spin))return;
  while(t.moving)tick(t);return t
 }
 // The aiming aid uses the same cushion jaws and pocket mouths as the live shot.
 function trace(t,angle){
  const probe=make(t.balls.filter(b=>!b.gone).map(b=>[b.id,b.x,b.y]));
  strike(probe,angle,1);
  const b=probe.balls[0],path=[[b.x,b.y]];
  for(let j=0;j<395;j++){
   tick(probe);
   if(probe.first!==null||b.gone||probe.events.length){
    path.push([b.x,b.y]);
    if(probe.first!==null){
     const o=t.balls.find(o=>o.id===probe.first),theta=Math.atan2(o.y-b.y,o.x-b.x);
     return {path,hit:o.id,guide:[[o.x,o.y],[o.x+Math.cos(theta)*2.85,o.y+Math.sin(theta)*2.85]]}
    }
    if(b.gone||path.length===3)break;
    probe.events=[]
   }
  }
  return {path,hit:null}
 }
 return {W,H,R,D,P,pockets,rails,clamp,make,replace,placeable,strike,tick,simulate,trace,step}
})();
if(typeof module!=='undefined')module.exports=Pool;
