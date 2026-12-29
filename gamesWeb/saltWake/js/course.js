'use strict';
const Course=(()=>{
const P=typeof module!=='undefined'?require('./letters.js'):Post;
const {sin,cos,abs,PI,hypot}=Math, TAU=PI*2, limit=1390;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const wrap=v=>Math.atan2(sin(v),cos(v));
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const layouts=[
 [[39,-480],[-690,375],[730,750],[-800,-570]],
 [[-135,-180],[850,265],[-730,930],[900,-650]],
 [[285,-340],[-1030,80],[430,1080],[-440,790]],
 [[-380,-590],[915,-190],[-340,1010],[1040,790]],
 [[-455,-240],[1060,740],[-1050,810],[990,-660]],
 [[560,-315],[-970,345],[650,880],[-1000,-780]]
];
function chart(n){
 const rand=random(431+n*567);
 const sites=layouts[n].slice(0,3).map(([x,z],i)=>{
  const id=n*3+i,[type,name]=P.letters[id];
  return {id,type,name,x,z,angle:i?rand()*PI:n===0?.76:-.48,r:type==='liner'?145:105}
 });
 const [x,z]=layouts[n][3],note={x,z,name:'旧邮筒',r:34};
 const gates=Array.from({length:8},(_,i)=>{
  const a=(i/8)*TAU+n*.8+.31;
  return {x:sin(a)*(640+rand()*200),z:-cos(a)*(630+rand()*250),angle:-a,name:'风标 '+(i+1),r:37}
 });
 for(const g of gates)while([...sites,note].some(s=>dist(g,s)<s.r+45)){g.x*=.87;g.z*=.87}
 const pits=[],rocks=[];
 for(let i=0;i<280;i++){
  const a={x:(rand()-.5)*2800,z:(rand()-.5)*2800,r:i<20?65+rand()*70:2+rand()*9};
  if([note,...sites,...gates,{x:0,z:-760,r:125}].some(o=>dist(o,a)<o.r+a.r+20))continue;
  if(i<20){if(n)pits.push(a)}else rocks.push(a)
 }
 const beacon=[[813,-363],[-857,-487],[-294,934],[330,838],[78,-1041],[1188,232]][n];
 const lost={x:beacon[0],z:beacon[1]};
 return {sites,note,gates,pits,rocks,n,lost};
}
function radio(s,c){
 const d=dist(s,c.lost),offset=wrap(bearing(s,c.lost)-s.h);
 return {d,offset,power:Math.round(100*Math.max(0,Math.cos(offset))**4/(1+d/1850)),range:Math.ceil(d/50)*50};
}
function storms(n,t){
 return Array.from({length:n<2?0:n===2?3:5},(_,i)=>({x:930*sin(t*.057+i*2+n),z:1020*cos(t*.032+i*4),r:140}))
}
function fresh(){
 return {version:1,n:0,answers:Array(18).fill(null),notes:Array(6).fill(false),times:Array(6).fill(0),rescued:Array(6).fill(false),locks:0,km:0,x:0,z:-760,h:0,ending:-1}
}
function load(data){
 try{
  let s=JSON.parse(data);
  if(!s.rescued)s.rescued=Array(6).fill(false);
  if(s.version===1&&Number.isInteger(s.n)&&s.n>=0&&s.n<6&&Number.isInteger(s.locks)&&s.locks>=s.n&&s.locks<=6&&
   [s.x,s.z,s.km,s.h].every(Number.isFinite)&&abs(s.x)<=limit&&abs(s.z)<=limit&&
   s.answers.length===18&&s.answers.every((v,i)=>v===0||v===1||(v===null&&i>=s.locks*3))&&
   s.rescued.length===6&&s.rescued.every(v=>typeof v==='boolean')&&s.notes.length===6&&s.notes.every(v=>typeof v==='boolean')&&s.times.length===6&&s.times.every(Number.isFinite)&&[-1,0,1,2].includes(s.ending))return s;
 }catch{}
 return null
}
function vehicle(){return {v:0,steer:0,wind:0,charge:1,time:0,racing:false,race:0,gate:0,trim:0,slip:0,auto:false,hit:0}}
function reset(s){s.x=0;s.z=-760;s.h=0}
function done(s){return !s.answers.slice(3*s.n,3*s.n+3).includes(null)}
function vote(s){return +(s.answers.filter(v=>v===0).length>=9)}
function next(s,c){return c.sites.find(o=>s.answers[o.id]===null)||(!s.notes[s.n]?c.note:null)}
function advance(s,v,c,k,dt){
 v.time+=dt;v.hit=Math.max(0,v.hit-dt);
 v.wind=P.areas[s.n][4]+.36*sin(v.time*.23)+(.2+s.n*.14)*sin(v.time*.07);
 let boost=k.boost&&v.charge>.01,drag=c.pits.some(a=>dist(a,s)<a.r);
 v.slip=storms(s.n,v.time).some(a=>dist(a,s)<a.r)?1:0;
 v.trim=(1+cos(s.h-v.wind))*.5;
 v.charge=clamp(v.charge+dt*(boost?-.18:.025+s.rescued.filter(Boolean).length*.004+v.trim*.055),0,1);
 v.boost=boost;v.drag=drag;
 const cap=(21+v.trim*15+s.locks*1.35+s.times.filter(Boolean).length*.85+(boost?19:0))*(drag&&!boost?.46:1);
 const goal=k.brake?0:k.back?-10:k.up||v.auto||boost?cap:0;
 const accel=k.brake?48:boost?20:goal===0?5:13;
 v.v+=clamp(goal-v.v,-dt*accel,dt*accel);
 v.steer+=(k.turn-v.steer)*Math.min(1,dt*7);
 s.h=wrap(s.h+dt*(v.steer*(1.53-.014*abs(v.v))+(v.slip?.27:0)*sin(v.time*3)));
 const dx=sin(s.h)*v.v*dt,dz=cos(s.h)*v.v*dt;
 s.x+=dx;s.z+=dz;
 function bump(x,z,r){
  const d=hypot(s.x-x,s.z-z);
  if(d<r){
   const nx=d?(s.x-x)/d:1,nz=d?(s.z-z)/d:0;
   s.x=x+nx*r;s.z=z+nz*r;
   if(nx*dx+nz*dz<0){v.v*=.42;v.hit=.28}
  }
 }
 for(const a of c.rocks)bump(a.x,a.z,a.r*.88+1);
 for(const a of c.sites){
  const l=a.type==='liner'?78:a.type==='bone'?40:0;
  const u=clamp((s.x-a.x)*cos(a.angle)+(s.z-a.z)*sin(a.angle),-l,l);
  bump(a.x+u*cos(a.angle),a.z+u*sin(a.angle),a.type==='liner'?25:a.type==='tower'?11:24)
 }
 bump(c.note.x,c.note.z,2);if(!s.rescued[s.n])bump(c.lost.x,c.lost.z,3.4);
 if(abs(s.x)>limit||abs(s.z)>limit){s.x=clamp(s.x,-limit,limit);s.z=clamp(s.z,-limit,limit);v.v=0;v.auto=false;return 'edge'}
 s.km+=abs(v.v)*dt/1000;
 if(v.gate)v.race+=dt;
 if(v.racing&&dist(s,c.gates[v.gate])<37){
  if(++v.gate===8){
   s.times[s.n]=Math.min(v.race,s.times[s.n]||Infinity);
   v.gate=0;v.racing=false;return 'finish'
  }
  return 'gate'
 }
}
// A deterministic, solvable rotating pipe board. Bit order N E S W.
function rot(m){return (m<<1&15)|(m>>3)}
function board(n){
 const size=3+Math.floor(n/2),rand=random(400+n),tiles=Array(size*size).fill(0);
 let at=0;tiles[0]=8;
 const path=[0];
 for(let y=0;y<size;y++){
  const dir=y%2?-1:1;
  for(let x=1;x<size;x++)path.push(y*size+(dir>0?x:size-1-x));
  if(y<size-1)path.push(path.at(-1)+size)
 }
 // Vary the required spans by cutting across the serpentine at two bends.
 if(n%2)path.splice(1,2*(size-1));
 for(const b of path.slice(1)){
  const d=b-at===1?1:b-at===-1?3:2;
  tiles[at]|=1<<d;tiles[b]|=1<<((d+2)%4);at=b
 }
 tiles[at]|=4;
 const solution=tiles.map(m=>m|| (rand()>.5?3:5));
 return {size,out:at,solution,tiles:solution.map(m=>{
  for(let i=Math.floor(rand()*4);i>0;i--)m=rot(m);
  return m
 })}
}
function flow(b){
 const wet=new Set(),w=b.size,t=b.tiles;
 if(t[0]&8)wet.add(0);
 for(const i of wet){
  for(const [j,d] of [i-w,i+1,i+w,i-1].entries()){
   if((j===1&&i%w===w-1)||(j===3&&i%w===0))continue;
   if((t[i]&1<<j)&&(t[d]&1<<((j+2)%4)))wet.add(d)
  }
 }
 return {wet,solved:wet.has(b.out)&&!!(t[b.out]&4)}
}
return {clamp,wrap,dist,bearing,random,chart,storms,radio,fresh,load,vehicle,reset,done,vote,next,advance,board,flow,rot,TAU}
})();
if(typeof module!=='undefined')module.exports=Course;
