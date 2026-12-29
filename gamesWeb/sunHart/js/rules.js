'use strict';
const Trail=(()=>{
 const {sin,cos,abs,PI,hypot}=Math;
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const wrap=a=>Math.atan2(sin(a),cos(a));
 const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
 const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
 function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
 const paths=[
  [1,3,5],[2,6,7],[3,5,6],[2,4,7],[3,6,5],[2,5,7],[2,3,7]
 ];
 const titles=['旅火台','风阶','西廊','东廊','天心台','昏枝','晨枝','祈祷台','遗忘枝','王座'];
 const elements=['钟','树','沙','镜','焰','冠','角'];
 function region(n){
  const rand=random(289+n*137),side=n%2?1:-1;
  const nodes=[[0,0],[0,44],[-47,66],[47,66],[0,99],[-50,129],[50,129],[0,163],[side*100,117],[0,216]].map(([x,z],i)=>{
   const shift=i<2?0:13;
   const site=paths[n].indexOf(i);
   return {i,x:x+shift*(rand()-.5)*2,z:z+shift*(rand()-.5),y:i===0?0:Math.round(rand()*(i===1?2:6))+Math.floor(z/34),r:i===0?17:i===9?18:11+rand()*3,site,
    title:titles[i],phase:site<0?null:site===0&&n===0?0:(site+n)%2,enemy:n>0&&i>0&&i<8&&(site===1||site===2||n>=3&&i===4||n>=5&&i===1)}
  });
  let pairs=[[0,1],[1,2],[1,3],[2,4],[3,4],[2,5],[3,6],[4,5],[4,6],[5,7],[6,7],[7,9],[side===1?6:5,8]];
  if(n>0)pairs=pairs.filter((a,i)=>![n%2?7:8,n%2?6:5,n%3?4:3].includes(i));
  if(n===2||n===4)pairs.push([4,7]);
  if(n===5||n===6)pairs.push([side===1?3:2,8]);
  const edges=pairs.map(([a,b],i)=>{
   const A=nodes[a],B=nodes[b],len=dist(A,B);
   const phase=i===0&&n===0?0:b===8?1:(a+b+i+n+Math.round(rand()))%2;
   const dir=angle(A,B);
   return {a,b,A,B,phase,len,dir,dx:sin(dir),dz:cos(dir),width:2.4-(n>3?.32:0)}
  });
  return {n,nodes,edges}
 }
 function bridgeHeight(e,t){
  const u=clamp((t-e.A.r+1)/(e.len-e.A.r-e.B.r+2),0,1);
  return e.A.y+(e.B.y-e.A.y)*u+sin(u*PI)*1.65
 }
 function ground(c,pt,phase){
  for(const node of c.nodes)if(dist(node,pt)<=node.r)return {y:node.y,node};
  for(const e of c.edges){
   if(e.phase!==phase)continue;
   const x=pt.x-e.A.x,z=pt.z-e.A.z,t=x*e.dx+z*e.dz;
   if(t>0&&t<e.len&&abs(x*e.dz-z*e.dx)<e.width)return {y:bridgeHeight(e,t),edge:e}
  }
  return null
 }
 function route(c,start,end){
  const q=[[start]],seen=new Set([start]);
  for(const a of q){
   const i=a.at(-1);
   if(i===end)return a;
   for(const e of c.edges){
    const k=e.a===i?e.b:e.b===i?e.a:-1;
    if(k!==-1&&!seen.has(k)){seen.add(k);q.push([...a,k])}
   }
  }
  return []
 }
 function fresh(){
  return {v:1,n:0,x:0,z:-7,h:0,pitch:.147,phase:0,hp:5,home:0,ending:-1,
   log:Array.from({length:7},()=>({talk:false,shards:0,rescue:false,choice:-1,visited:1,kills:0}))}
 }
 const entry=s=>s.log[s.n];
 const count=m=>m.toString(2).split('1').length-1;
 const open=s=>Math.min(6,s.log.filter(g=>g.choice!==-1).length);
 function ready(s){const a=entry(s);return a.talk&&a.shards===7}
 function endings(s){
  const free=s.log.slice(0,6).filter(g=>g.choice===1).length;
  return [0,1,2].filter(i=>i===0||i===1&&free>=3||i===2&&s.log.every(g=>g.rescue))
 }
 function read(data){
  try{
   const s=JSON.parse(data),valid=x=>Number.isInteger(x)&&x>=0&&x<=1023;
   if(s.v!==1||s.log.length!==7||!valid(s.n)||s.n>6||!valid(s.home)||s.home>=10||![0,1].includes(s.phase)||!valid(s.hp)||s.hp<1||s.hp>5||![-1,0,1,2].includes(s.ending))return null;
   for(const [i,g] of s.log.entries()){
    if(!valid(g.visited)||!valid(g.kills)||!valid(g.shards)||g.shards>7||typeof g.talk!=='boolean'||typeof g.rescue!=='boolean'||![-1,0,1,2].includes(g.choice))return null;
    if(!(g.visited&1)||i<6&&g.choice===2)return null;
    if(g.choice>=0&&(!g.talk||g.shards!==7||i>0&&s.log[i-1].choice===-1))return null
   }
   if(s.log[6].choice!==s.ending||s.ending!==-1&&!endings(s).includes(s.ending))return null;
   if(s.n>open(s)||![s.x,s.z,s.h,s.pitch].every(Number.isFinite)||!ground(region(s.n),s,s.phase))return null;
   return s
  }catch{return null}
 }
 function warp(s,c,i){
  const node=c.nodes[i];s.x=node.x;s.z=node.z-5;s.h=0;s.pitch=0;s.home=i;s.hp=5;
  entry(s).visited|=1<<i
 }
 function travel(s,n){
  if(!Number.isInteger(n)||n<0||n>open(s))return;
  s.n=n;s.phase=0;warp(s,region(n),0);s.z=-7;s.pitch=.147
 }
 function goal(s,c){
  const log=entry(s);
  if(!log.talk)return 0;
  for(let i=0;i<3;i++)if(!(log.shards&1<<i))return c.nodes.find(n=>n.site===i).i;
  return 9
 }
 // At an intersection the compass chooses the next reachable bridge, not a straight line through the abyss.
 function guide(s,c,to){
  const {node,edge}=ground(c,s,s.phase);
  let i=node?.i,from=i,e;
  if(edge){
   const left=route(c,edge.a,to),right=route(c,edge.b,to);
   i=left.length<right.length?edge.a:edge.b;e=edge
  }else if(i!==to){
   i=route(c,i,to)[1];e=c.edges.find(a=>a.a===from&&a.b===i||a.b===from&&a.a===i)
  }
  const target=c.nodes[i],here=i===from;
  const phase=here?(i===8?1:target.phase):e.phase;
  const mark=here&&i===0?{...target,x:target.x-1.8,z:target.z+2}:target;
  return {i,mark,here,phase,change:phase!==null&&s.phase!==phase,dir:wrap(angle(s,mark)-s.h),d:dist(mark,s)}
 }
 function move(s,c,forward,right,amount){
  const len=Math.max(1,hypot(forward,right)),u=amount/len;
  const dx=(forward*sin(s.h)+right*cos(s.h))*u,dz=(forward*cos(s.h)-right*sin(s.h))*u;
  const current=ground(c,s,s.phase);
  let x=s.x+dx,z=s.z+dz;
  if(current.edge){
   // Slide along the parapet instead of walking off it.
   const e=current.edge;
   const lateral=(x-e.A.x)*e.dz-(z-e.A.z)*e.dx;
   const push=lateral-clamp(lateral,-e.width+.18,e.width-.18);
   x-=e.dz*push;z+=e.dx*push
  }
  let floor=ground(c,{x,z},s.phase);
  if(!floor)return false;
  if(floor.node){
   const m=floor.node;
   if(dist(m,{x,z})<1.18&&m.i!==0)return false;
   if(s.home!==m.i){s.home=m.i;entry(s).visited|=1<<m.i}
  }
  s.x=x;s.z=z;return true
 }
 // Seven handcrafted trials share three rule sets. Solutions are used by the hint system.
 const strokes=[[0,1,2,0,3,2],[0,1,2,3,0,2,4,0],[0,1,2,3,4,0,2,4,1,3,0]];
 const rings=[[1,0,2,1],[2,1,1,0,2],[0,2,1,2,1,1]];
 const proverbs=[
  ['钟响之前，先有降生。埋葬在钟声之后。',['降生','鸣钟','埋葬']],
  ['先收集雨，再播种。等开花，才许剪枝。',['接雨','播种','开花','剪枝']],
  ['铸钉紧随许愿，封存晚于铸钉。命名最迟，遗忘发生在封存之后。',['许愿','铸钉','封存','遗忘','命名']]
 ];
 function turn(a,i){
  for(const k of [i,(i+1)%a.length])a[k]=(a[k]+1)%3;
  return a
 }
 function trial(n){
  const kind=['words','line','wheel','line','wheel','words','line'][n];
  if(kind==='words'){
   const [clue,solution]=proverbs[n?2:0];return {kind,clue,solution,options:solution.slice(1).reverse().concat(solution[0]),path:[]}
  }
  if(kind==='wheel'){
   const steps=rings[n===2?0:2],a=steps.map(()=>0);
   steps.forEach((x,i)=>{for(let j=0;j<x;j++)turn(a,i)});
   return {kind,a,steps:steps.map(x=>(3-x)%3)}
  }
  const path=strokes[n===1?0:n===3?1:2];
  return {kind,path:[],points:Math.max(...path)+1,edges:path.slice(1).map((b,i)=>[path[i],b])}
 }
 const edgeCode=(i,j)=>Math.min(i,j)*10+Math.max(i,j);
 function used(p){return p.path.slice(1).map((v,i)=>edgeCode(v,p.path[i]))}
 function solve(p){
  if(p.kind==='wheel')return p.a.every(x=>x===0);
  if(p.kind==='words')return p.path.join(',')===p.solution.join(',');
  return used(p).length===p.edges.length
 }
 function play(p,i){
  if(p.kind==='wheel'){turn(p.a,i);p.steps[i]=(p.steps[i]+2)%3;return true}
  if(p.kind==='words'){if(p.path.includes(p.options[i]))return false;p.path.push(p.options[i]);return true}
  if(!p.path.length){p.path.push(i);return true}
  const code=edgeCode(p.path.at(-1),i);
  if(!p.edges.some(e=>edgeCode(...e)===code)||used(p).includes(code))return false;
  p.path.push(i);return true
 }
 function tip(p){
  if(p.kind==='words'){
   if(p.path.some((w,i)=>w!==p.solution[i]))p.path=[];
   return p.options.indexOf(p.solution[p.path.length])
  }
  if(p.kind==='wheel')return p.steps.findIndex(x=>x>0);
  function next(path){
   const visited=used({path});
   if(visited.length===p.edges.length)return [];
   for(let i=0;i<p.points;i++){
    const k=edgeCode(path.at(-1),i);
    if(path.length&&(visited.includes(k)||!p.edges.some(e=>edgeCode(...e)===k)))continue;
    const tail=next([...path,i]);if(tail)return [i,...tail]
   }
  }
  let rest=next(p.path);
  if(!rest){p.path=[];rest=next([])}
  return rest[0]
 }
 return {region,route,ground,guide,move,goal,bridgeHeight,ready,travel,warp,fresh,read,entry,open,endings,count,angle,dist,wrap,random,clamp,trial,solve,play,tip,used,edgeCode,elements}
})();
if(typeof module!=='undefined')module.exports=Trail;
