'use strict';
function Lens(root,btn,play){
 const v=Paint.view;
 let drag=null;
 function open(){
  Object.assign(v,{x:4096,y:2304,zoom:1});root.hidden=false;
  root.innerHTML='<div title="滚轮缩放 · 拖动平移 · H 返回">'+btn('minus','−','', 'aria-label="缩小"')+'<b>8192 × 4608</b>'+btn('plus','＋','','aria-label="放大"')+btn('pixel','1 ∶ 1')+btn('fit','全景')+btn('back','返回')+'</div>';
 }
 function limit(){
   const scale=Math.min(innerWidth/8192,innerHeight/4608)*v.zoom;
   const x=Math.min(4096,innerWidth/scale/2),y=Math.min(2304,innerHeight/scale/2);
   v.x=Paint.clamp(v.x,x,8192-x);v.y=Paint.clamp(v.y,y,4608-y);
 }
 function zoom(factor,x=innerWidth/2,y=innerHeight/2){
   const next=Paint.clamp(v.zoom*factor,1,Math.max(24,2/Math.min(innerWidth/8192,innerHeight/4608)));
   const dist=(1/v.zoom-1/next)/Math.min(innerWidth/8192,innerHeight/4608);
   v.x+=(x-innerWidth/2)*dist;v.y+=(y-innerHeight/2)*dist;
   v.zoom=next;limit();
 }
 function command(k){
   if(k==='plus'||k==='minus')return zoom(k==='plus'?1.65:1/1.65);
   if(k==='pixel')return zoom(1/(Paint.cam.scale*Math.min(devicePixelRatio||1,8192/innerWidth,4608/innerHeight)));
   if(k==='fit')return zoom(1/v.zoom);
   root.hidden=true;drag=null;play();
 }
 root.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.3:1/1.3,e.clientX,e.clientY)},{passive:false});
 root.onpointerdown=e=>{if(e.target!==root)return;root.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
 root.onpointermove=e=>{
   if(!drag)return;
   v.x-=(e.clientX-drag[0])/Paint.cam.scale;v.y-=(e.clientY-drag[1])/Paint.cam.scale;
   drag=[e.clientX,e.clientY];limit();
 };
 root.onpointerup=root.onpointercancel=()=>drag=null;
 root.ondblclick=e=>{if(e.target===root)zoom(1.9,e.clientX,e.clientY)};
 return {open,command};
}
