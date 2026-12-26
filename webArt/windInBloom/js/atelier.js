'use strict';
const Atelier=(()=>{
 const width=1672,height=941;
 const scenes=[
  {id:'poppies',name:'六月红坡',en:'Poppy Hills',season:'晴昼',focus:[.667,.564],palette:['#da3116','#ff5e1e','#f8d593','#fff9dc']},
  {id:'lavender',name:'紫穗长谷',en:'Lavender Vale',season:'薄暮',focus:[.218,.435],palette:['#df92c4','#b590d1','#ffce7e','#ffcfa3']},
  {id:'daisies',name:'白花海岬',en:'Daisy Point',season:'月夜',focus:[.754,.327],palette:['#e1eaf3','#b4cadd','#ffd178','#d3efff']}
 ];
 function random(seed){
  return (lo=0,hi=1)=>{
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   return lo+seed/4294967296*(hi-lo)
  }
 }
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
 const wrap=n=>((n%scenes.length)+scenes.length)%scenes.length;
 function camera(w,h,focus,zoom){
  const scale=Math.max(w/width,h/height)*clamp(zoom,1,2.5);
  const x=clamp(w/2-focus[0]*width*scale,w-width*scale,0);
  const y=clamp(h/2-focus[1]*height*scale,h-height*scale,0);
  return {x,y,scale,point:(a,b)=>[(a-x)/scale,(b-y)/scale]}
 }
 function parse(hash){
  const n=scenes.findIndex(s=>s.id===hash.slice(1));return n===-1?0:n
 }
 function gust(wind,x,y,time){
  let force=0;
  for(const w of wind){
   const age=time-w.t;if(age<0||age>=2.8)continue;
   const d=(x-w.x-w.v*age*127)/220,r=(y-w.y)/151;
   force+=w.v*Math.exp(-d*d-r*r-age*1.25)*Math.sin(3.55*age)
  }
  return clamp(force,-1,1)
 }
 // Preserve the framing in CSS coordinates even across fractional display scales.
 function output(w,h,full=false){
  if(full)return [5120,2880];
  const factor=Math.min(5120/Math.max(w,h),Math.sqrt(14745600/(w*h)));
  return [Math.max(1,Math.round(w*factor)),Math.max(1,Math.round(h*factor))]
 }
 function framing(w,h,view,dw,dh){
  return {x:view.x*dw/w,y:view.y*dh/h,scale:view.scale*dw/w,sy:view.scale*dh/h}
 }
 return {scenes,width,height,clamp,random,wrap,camera,parse,gust,output,framing}
})();
if(typeof module!=='undefined')module.exports=Atelier;
