'use strict';
const Boreal=(()=>{
 const {min,max,floor,cos,sin,hypot}=Math;
 const locations=[
  {name:'松湾灯火',label:'PINE COVE',seed:1617,x:.765,peaks:[[0,.44],[.119,.35],[.24,.493],[.32,.438],[.47,.568],[.598,.437],[.65,.471],[.824,.315],[1,.46]]},
  {name:'蓝冰峡谷',label:'ICE VALLEY',seed:452,x:.196,peaks:[[0,.28],[.176,.384],[.257,.505],[.333,.449],[.49,.558],[.63,.468],[.693,.351],[.751,.408],[.891,.258],[1,.367]]},
  {name:'白桦星屿',label:'STAR ISLE',seed:917,x:.554,peaks:[[0,.424],[.139,.375],[.28,.511],[.47,.453],[.54,.503],[.661,.39],[.749,.471],[.896,.43],[1,.375]]}
 ];
 const spectra=[
  ['翡翠','#71ffb7','#10db9f','#2393ef','#bd5af2'],
  ['紫罗兰','#f9aaef','#b567ed','#605aff','#3d97f7'],
  ['冰海','#bbfaff','#40d9ed','#396af9','#7b72f5'],
  ['蔷薇','#ffdd92','#ff777c','#d52bba','#893aff']
 ];
 const clamp=(v,l=0,h=1)=>max(l,min(h,v));
 function random(seed){
  return (l=0,h=1)=>{
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   return l+seed/4294967296*(h-l)
  }
 }
 function noise(seed){
  const r=random(seed),table=Float32Array.from({length:65536},()=>r(-1,1));
  return (x,y)=>{
   const i=floor(x),j=floor(y),a=i&255,b=(i+1)&255,c=(j&255)<<8,d=((j+1)&255)<<8;
   let u=x-i,v=y-j;
   u=u*u*(3-2*u);v=v*v*(3-2*v);
   return (1-v)*(table[c+a]*(1-u)+table[c+b]*u)+v*(table[d+a]*(1-u)+table[d+b]*u)
  }
 }
 function create(id=0){
  return {id,seed:locations[id].seed,ink:[0,1,2][id],strength:82,trails:false,curtains:true,lines:[]}
 }
 function restore(obj){
  const valid=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
  if(!obj||!valid(obj.id,3)||!valid(obj.seed,1000000)||!valid(obj.ink,4)||!valid(obj.strength,101)||
    typeof obj.trails!=='boolean'||typeof obj.curtains!=='boolean'||!Array.isArray(obj.lines)||obj.lines.length>7)return null;
  for(const l of obj.lines)if(!l||!valid(l.ink,4)||!Array.isArray(l.points)||l.points.length<2||l.points.length>512||
   !l.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(a=>Number.isFinite(a)&&a>=0&&a<=1)))return null;
  return obj
 }
 function dimensions(w,h){
  const portrait=h>w;
  return {w:900*w/h,h:900,scale:h/900,shore:portrait?633:620,portrait}
 }
 function line(points){
  const result=[],filtered=[];
  for(const p of points){
   const a=filtered.at(-1);
   if(!a||hypot(a[0]-p[0],a[1]-p[1])>.003)filtered.push(p)
  }
  if(filtered.length<2)return [];
  for(let i=0;i<filtered.length-1;i++){
   const [a,b,c,d]=[-1,0,1,2].map(j=>filtered[clamp(i+j,0,filtered.length-1)]);
   const count=Math.ceil(190*hypot(c[0]-b[0],c[1]-b[1]));
   for(let k=0;k<count;k++){
    const t=k/count;
    result.push([0,1].map(q=>clamp(b[q]+.5*t*(c[q]-a[q]+t*(2*a[q]-5*b[q]+4*c[q]-d[q]+t*(-a[q]+3*b[q]-3*c[q]+d[q]))))))
   }
  }
  result.push(filtered.at(-1));
  if(result.length<=512)return result;
  return Array.from({length:512},(_,i)=>result[Math.round(i*(result.length-1)/511)])
 }
 function profile(peaks,t){
  let i=1;while(i<peaks.length-1&&t>peaks[i][0])i++;
  const [x,y]=peaks[i-1],[u,v]=peaks[i];
  return y+(v-y)*clamp((t-x)/(u-x))
 }
 function album(raw){
  const sheets=locations.map((_,id)=>{
   const s=restore(raw?.sheets?.[id]);return s?.id===id?s:create(id)
  });
  const id=Number.isInteger(raw?.id)&&sheets[raw.id]?raw.id:0;
  return {id,sheets}
 }
 function output(portrait){return portrait?[2880,5120]:[5120,2880]}
 return {random,noise,clamp,locations,spectra,dimensions,create,restore,line,profile,album,output}
})();
if(typeof module!=='undefined')module.exports=Boreal;
