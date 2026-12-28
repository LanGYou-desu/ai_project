'use strict';
const Voyage=(()=>{
 const {min,max,hypot,round,floor,cos,sin}=Math;
 const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
 const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 function open(grid,tide,x,y){return Coast.sample(grid,x,y)-tide< -12}
 function visible(grid,tide,a,b){
  const n=max(1,Math.ceil(dist(a,b)/3));
  for(let i=0;i<=n;i++){
   const [x,y]=mix(a,b,i/n);if(!open(grid,tide,x,y))return false
  }
  return true
 }
 function route(grid,tide,ports){
  if(!ports||dist(...ports)<32)return null;
  const [a,b]=ports;
  if(!open(grid,tide,...a)||!open(grid,tide,...b))return null;
  const width=201,count=width*113;
  const node=p=>round(p[0]/8)+width*min(112,round(p[1]/8));
  const point=i=>[i%width*8,floor(i/width)*8];
  const from=node(a),end=node(b),via=new Int32Array(count).fill(-1),cost=new Float32Array(count).fill(Infinity);
  // Dijkstra with a depth cost. Prefer deep channels over shortcuts through coral.
  const heap=[],settled=new Uint8Array(count);
  function push(id,d){
   let k=heap.length;
   while(k>0){
    const parent=(k-1)>>1;if(heap[parent][1]<=d)break;
    heap[k]=heap[parent];k=parent
   }
   heap[k]=[id,d]
  }
  function pop(){
   const head=heap[0],last=heap.pop();
   if(heap.length){
    let i=0;
    while(2*i+1<heap.length){
     let j=2*i+1;
     if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++;
     if(heap[j][1]>=last[1])break;
     heap[i]=heap[j];i=j
    }
    heap[i]=last
   }
   return head
  }
  cost[from]=0;push(from,0);
  while(heap.length){
   const [id,d]=pop();if(id===end)break;if(settled[id])continue;settled[id]=1;
   const [x,y]=point(id);
   for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
    const X=x+8*u,Y=y+8*v,k=id+u+v*width;
    if(X<0||X>1600||Y<0||Y>896||cost[k]<=d)continue;
    const z=Coast.sample(grid,X,Y)-tide;if(z>=-12)continue;
    const q=d+(u*v?1.414:1)*(1+Math.max(0,z+38)**2*.003);
    if(q>=cost[k])continue;
    cost[k]=q;via[k]=id;push(k,q)
   }
  }
  if(!isFinite(cost[end]))return null;
  const raw=[b];
  for(let j=via[end];j!==from&&j!==-1;j=via[j])raw.push(point(j));
  raw.push(a);raw.reverse();
  const path=[a];
  for(let i=0;i<raw.length-1;){
   let j=min(raw.length-1,i+18);
   while(j>i&&!visible(grid,tide,raw[i],raw[j]))j--;
   if(j===i)return null;
   path.push(raw[j]);i=j
  }
  const steps=[0];
  for(let j=1;j<path.length;j++)steps.push(steps[j-1]+dist(path[j-1],path[j]));
  const length=steps.at(-1);
  function at(d){
   d=Coast.clamp(d,0,length);let i=1;
   while(steps[i]<d&&i<steps.length-1)i++;
   return mix(path[i-1],path[i],(d-steps[i-1])/(steps[i]-steps[i-1]))
  }
  return {length,path,at}
 }
 function suggest(data,state){
  if(state.seed===Coast.charts[state.chart].seed)return [
   [[650,500],[1000,470]],[[545,719],[1062,172]],[[763,329],[1380,564]]
  ][state.chart];
  const r=Coast.random(state.seed+777);
  const pools=[];
  for(let j=0;j<200;j++){
   const x=round(162+1270*r()),y=round(107+686*r());
   const z=Coast.sample(data,x,y)-state.tide;
   if(z< -26&&z> -91)pools.push([x,y])
  }
  for(let i=0;i<min(pools.length-1,14);i++){
   const a=pools[i],b=pools.find(p=>dist(a,p)>490&&p[0]!==a[0]);
   if(b&&route(data,state.tide,[a,b]))return [a,b]
  }
  return null
 }
 function sail(c,track,t,guide){
  if(!track)return;
  if(guide){
   c.save();c.beginPath();track.path.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
   c.lineWidth=2;c.strokeStyle='#ffffffcb';c.setLineDash([7,8]);c.stroke();c.restore()
  }
  const d=(track.length*.417+t*25)%(2*track.length);
  const dir=d<track.length?1:-1,len=dir===1?d:2*track.length-d;
  const [x,y]=track.at(len),[x1,y1]=track.at(len+dir*10),[x0,y0]=track.at(len-dir*10);
  const r=Coast.random(448);
  for(let j=0;j<440;j++){
   const age=(j/440+t*.3)%1,q=len-dir*age*122;
   if(q<0||q>track.length)continue;
   const [u,v]=track.at(q),[u1,v1]=track.at(q+dir*3);
   const angle=Math.atan2(v1-v,u1-u),offset=(j%2?-1:1)*(2+age*(r()*14+9))*r();
   c.fillStyle='rgba(239,255,249,'+(.57*(1-age))+')';
   c.beginPath();c.arc(u+sin(angle)*offset,v-cos(angle)*offset,r()*1.47+.45,0,6.29);c.fill()
  }
  c.save();c.translate(x,y);c.rotate(Math.atan2(y1-y0,x1-x0));
  function hull(fill){
   c.fillStyle=fill;c.beginPath();c.moveTo(-15,-4);c.quadraticCurveTo(4,-7,18,0);
   c.quadraticCurveTo(5,7,-15,4);c.closePath();c.fill()
  }
  c.save();c.translate(5,5);hull('#00283fc0');c.restore();hull('#fff6db');
  c.fillStyle='#b16b39';c.fillRect(-13,-3,8,6);
  c.fillStyle='#19465e';c.fillRect(-6,-3.9,11,7.8);
  c.fillStyle='#ffffff';c.fillRect(-6,-3.2,8.5,6.4);
  c.fillStyle='#ff5729';c.fillRect(-12,-2.4,4,4.8);
  c.restore()
 }
 return {open,route,suggest,sail}
})();
if(typeof module!=='undefined')module.exports=Voyage;
