'use strict';
const Coast=(()=>{
 const {floor,min,max,sqrt,abs,cos,sin}=Math;
 const edge=grain(9921);
 const clamp=(v,a=0,b=1)=>min(b,max(a,v));
 function random(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 }
 function grain(seed){
  const r=random(seed),v=Float32Array.from({length:65536},()=>r()*2-1);
  return (x,y)=>{
   const a=floor(x),b=floor(y);
   let u=x-a,t=y-b;u*=u*(3-2*u);t*=t*(3-2*t);
   const l=a&255,h=(a+1)&255,j=(b&255)<<8,k=((b+1)&255)<<8;
   return (1-t)*(v[j+l]*(1-u)+v[j+h]*u)+t*(v[k+l]*(1-u)+v[k+h]*u)
  }
 }
 const charts=[
  {name:'弦月环礁',en:'Crescent Reef',seed:2618,parts:[
   [418,344,256,151,-.76],[609,213,244,99,-.21],[813,171,161,66,.12],
   [354,535,161,83,1.1],[522,669,218,103,.45],[728,728,175,59,-.02],
   [981,705,94,42,-.4],[1123,623,69,29,-.35],[1204,463,110,52,-1.18],
   [1132,285,163,86,.51],[1008,218,53,45,0],[1370,398,31,23,0],
   [773,443,70,36,-.44],[822,399,28,17,0]]},
  {name:'潮声海峡',en:'The Narrows',seed:931,parts:[
   [77,593,358,262,-.34],[354,406,279,121,-.56],[609,220,244,98,-.9],
   [732,37,190,114,-.54],[1465,281,318,264,.57],[1189,487,239,136,-.62],
   [998,708,224,96,-.98],[855,922,269,121,-.74],[825,369,71,42,-.6],
   [720,488,82,27,-.97],[577,626,58,30,-.3],[514,647,33,20,.2]]},
  {name:'鲸落群岛',en:'Whale Keys',seed:775,parts:[
   [164,238,105,54,-.6],[385,308,159,119,.2],[651,427,217,135,.57],
   [842,582,154,68,.58],[1044,688,102,53,.43],[1278,748,132,36,.35],
   [1178,235,225,97,.16],[1044,335,85,38,-.97],[1340,354,136,44,.82],
   [297,637,105,49,-.55],[451,691,61,27,.66],[817,216,45,26,-.18]]}
 ];
 function base(chart,seed){
  const n=grain(seed),r=random(seed+91),fixed=seed===charts[chart].seed;
  const parts=charts[chart].parts.map(([x,y,a,b,t])=>{
   if(!fixed){x+=r()*125-62;y+=r()*102-51;a*=.71+r()*.55;b*=.76+r()*.54;t+=r()*.9-.45}
   return {x,y,a,b,c:cos(t),s:sin(t)}
  });
  const data=new Float32Array(801*451);
  for(let j=0;j<=450;j++)for(let i=0;i<=800;i++){
   const x=i*2,y=j*2;
   const u=x+39*n(x*.006,y*.006)+14*n(x*.019,y*.019);
   const v=y+35*n(x*.006+45,y*.006)+17*n(x*.023,y*.023+14);
   let z=-160;
   for(const p of parts){
    const dx=u-p.x,dy=v-p.y;
    const a=dx*p.c+dy*p.s,b=dx*p.s-dy*p.c;
    const d=sqrt(a*a/(p.a*p.a)+b*b/(p.b*p.b));
    const h=(1-d)*(d>1?p.b*.82:p.b*.69+16);
    if(h>z-23){const f=max(0,1-abs(h-z)/23);z=max(h,z)+5.75*f*f}
   }
   data[j*801+i]=z+10*n(u/60,v/60)+6*n(u/22,v/22)
  }
  return data
 }
 function sample(grid,x,y){
  const u=clamp(x*.5,0,799.999),v=clamp(y*.5,0,449.999);
  const a=floor(u),b=floor(v),i=a+b*801,t=u-a,s=v-b;
  return (grid[i]*(1-t)+grid[i+1]*t)*(1-s)+(grid[i+801]*(1-t)+grid[i+802]*t)*s
 }
 // A stroke is a continuous strip with round caps. Its height is independent of pointer sampling rate.
 function segment(data,stroke,from,to){
  const [x,y]=from,[a,b]=to,dx=a-x,dy=b-y,l=dx*dx+dy*dy||1;
  const r=stroke.r,up=stroke.sign>0;
  for(let j=max(0,floor((min(y,b)-r)/2));j<=min(450,(max(y,b)+r)/2);j++){
   for(let i=max(0,floor((min(x,a)-r)/2));i<=min(800,(max(x,a)+r)/2);i++){
    const u=i*2-x,v=j*2-y,k=clamp((u*dx+v*dy)/l);
    const dist=sqrt((u-k*dx)**2+(v-k*dy)**2);
    const d=dist/r+.151*edge(i*.069,j*.069)+.093*edge(i*.029,j*.029)+.046*edge(i*.17,j*.17);
    if(d>=1.04||dist>=r)continue;
    const falloff=max(0,d-.65);
    const id=j*801+i,h=stroke.sign*(r*(.67-d)*.89-1240*falloff**2);
    data[id]=up?max(h,data[id]):min(h,data[id])
   }
  }
 }
 function apply(data,stroke){
  const p=stroke.points;
  for(let i=0;i<p.length;i++)segment(data,stroke,p[max(i-1,0)],p[i]);
  return data
 }
 function build(s){
  const data=base(s.chart,s.seed);
  for(const stroke of s.strokes)apply(data,stroke);
  return data
 }
 function create(chart=0){return {chart,seed:charts[chart].seed,tide:0,strokes:[],ports:null}}
 function restore(o){
  if(!o||!Number.isInteger(o.chart)||!charts[o.chart]||!Number.isInteger(o.seed)||o.seed<0||o.seed>999999||
   !Number.isInteger(o.tide)||abs(o.tide)>24||!Array.isArray(o.strokes)||o.strokes.length>150)return null;
  let total=0;
  for(const s of o.strokes){
   if(!s||![1,-1].includes(s.sign)||![48,90,146].includes(s.r)||!Array.isArray(s.points)||!s.points.length)return null;
   total+=s.points.length;if(total>6000)return null;
   for(const p of s.points)if(!Array.isArray(p)||p.length!==2||!p.every((a,i)=>Number.isInteger(a)&&a>=0&&a<=[1600,900][i]))return null
  }
  const ports=o.ports??null;
  if(ports!==null&&(!Array.isArray(ports)||ports.length!==2||!ports.every(p=>Array.isArray(p)&&p.length===2&&p.every((a,i)=>Number.isInteger(a)&&a>=0&&a<=[1600,900][i]))))return null;
  return {chart:o.chart,seed:o.seed,tide:o.tide,strokes:o.strokes,ports}
 }
 function camera(w,h){
  const turn=h>w;
  const a=turn?h:w,b=turn?w:h;
  const scale=max(a/1600,b/900);
  const width=a/scale,height=b/scale;
  const x=(1600-width)/2,y=(900-height)/2;
  return {turn,x,y,scale,width,height,point:(u,v)=>turn?[x+v/scale,y+(w-u)/scale]:[x+u/scale,y+v/scale]}
 }
 return {base,build,grain,sample,create,apply,segment,random,clamp,restore,charts,camera}
})();
if(typeof module!=='undefined')module.exports=Coast;
