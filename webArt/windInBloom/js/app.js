'use strict';
const $=id=>document.getElementById(id);
const canvas=$('art'),render=exhibition(),plates=[...document.querySelectorAll('.plates button')];
const pictures=plates.map(b=>b.firstElementChild);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let scene=Atelier.parse(location.hash),focus=Atelier.scenes[scene].focus.slice(),zoom=1;
let time=0,wind=[],paused=reduce.matches,pure=false,ready=false,dirty=true,drag=null;
const picker=$('picker'),veil=$('veil');
let drive=0,acceleration=0,transition=null;
let timer,lastGust=-1,previousX=0,stamp=0,last=0;
function tell(message,delay=2200){
 clearTimeout(timer);$('tip').textContent=message;$('tip').hidden=!message;
 if(message)timer=setTimeout(()=>tell(''),delay)
}
function lens(){
 return Atelier.camera(innerWidth,innerHeight,focus,zoom)
}
function refresh(){
 if(!ready)return;
 const camera=Atelier.framing(innerWidth,innerHeight,lens(),canvas.width,canvas.height);
 render(canvas,pictures[scene],scene,camera,time,wind,drive);
 dirty=false
}
function resize(){
 if(!innerWidth||!innerHeight)return;
 const ratio=Math.max(1,Math.min(devicePixelRatio,3,Math.sqrt(14745600/(innerWidth*innerHeight))));
 const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
 if(canvas.width!==w)canvas.width=w;
 if(canvas.height!==h)canvas.height=h;
 dirty=true;refresh()
}
function frame(now){
 if(!paused&&!picker.open&&ready&&now-last>=1000/40){
  const dt=Math.min(.1,(now-last)/1000);last=now;
  time+=dt;drive+=acceleration*dt;acceleration*=Math.exp(-dt*.86);
  wind=wind.filter(w=>time-w.t<2.8);dirty=true
 }
 if(dirty)refresh();
 requestAnimationFrame(frame)
}
function buttons(){
 const play=paused?'继续动态':'暂停动态',scale=zoom===1?'放大取景':'还原取景';
 for(const [id,label,key] of [['pause',play,'P'],['zoom',scale,'Z']]){
  $(id).title=label+' ('+key+')';$(id).setAttribute('aria-label',label)
 }
 $('pause').querySelector('path').setAttribute('d',paused?'M7 4 20 12 7 20Z':'M8 5v14M16 5v14');
 $('zoom').querySelector('path').setAttribute('d','m15 15 5 5M7 10h6'+(zoom===1?'M10 7v6':''))
}
async function select(index,first=false){
 const id=++stamp;
 if(picker.open)picker.close();
 try{await pictures[index].decode()}catch{
  if(id===stamp){tell('画作加载失败，请使用完整的 index.html 文件。',6000)}
  return
 }
 if(id!==stamp)return;
 if(!first&&ready&&!reduce.matches){
  transition?.cancel();
  veil.width=canvas.width;veil.height=canvas.height;
  veil.getContext('2d').drawImage(canvas,0,0);
  transition=veil.animate([{opacity:1},{opacity:0}],{duration:625,easing:'ease-in-out'});
  transition.onfinish=()=>{veil.width=veil.height=1;transition=null}
 }
 scene=index;drive=0;acceleration=0;drag=null;
 const info=Atelier.scenes[index];focus=info.focus.slice();time=0;zoom=1;wind=[];lastGust=-1;
 $('number').textContent='0'+(scene+1);$('season').textContent=info.season;
 $('name').textContent=info.name;$('english').textContent=info.en;
 canvas.setAttribute('aria-label',info.name+'，移动指针起风，拖动画面取景，双击放大或还原');
 plates.forEach((b,i)=>b.setAttribute('aria-pressed',i===scene));
 document.title=info.name+' · 风过花野';
 ready=true;buttons();refresh();
}
function change(i){
 const id=Atelier.scenes[Atelier.wrap(i)].id;
 if(location.hash==='#'+id)select(Atelier.wrap(i));else location.hash=id
}
addEventListener('hashchange',()=>select(Atelier.parse(location.hash)));
plates.forEach((b,i)=>b.onclick=()=>change(i));
function zoomAt(x,y){
 if(zoom===1){
  const point=lens().point(x,y);
  focus=[point[0]/Atelier.width,point[1]/Atelier.height];zoom=1.64
 }else{zoom=1;focus=Atelier.scenes[scene].focus.slice()}
 buttons();dirty=true
}
$('zoom').onclick=()=>zoomAt(innerWidth*.5,innerHeight*.5);
$('pause').onclick=()=>{paused=!paused;last=performance.now();buttons()};
function hide(){
 pure=!pure;document.body.classList.toggle('pure',pure);$('gallery').inert=pure;
 if(pure)canvas.focus();tell(pure?'轻点画面或按 H 恢复界面':'',1600)
}
$('hide').onclick=hide;
let frozen,busy=false;
function exportFrame(){
 return {scene,time,drive,wind:wind.slice(),w:innerWidth,h:innerHeight,view:lens()}
}
function compose(target,f,full,preview=false){
 const [w,h]=Atelier.output(f.w,f.h,full);
 const factor=preview?Math.min(460/w,320/h):1;
 target.width=Math.round(w*factor);target.height=Math.round(h*factor);
 const camera=full?{x:0,y:0,scale:target.width/Atelier.width,sy:target.height/Atelier.height}
  :Atelier.framing(f.w,f.h,f.view,target.width,target.height);
 render(target,pictures[f.scene],f.scene,camera,f.time,f.wind,f.drive,!preview);
 return w+' × '+h
}
function openPicker(){
 if(!ready||busy)return;
 frozen=exportFrame();
 for(const type of ['full','crop']){
  $(type).querySelector('span').textContent=compose($(type+'Sample'),frozen,type==='full',true)
 }
 picker.showModal()
}
async function save(f,full=false){
 if(!ready||busy)return;
 busy=true;
 const out=document.createElement('canvas');
 tell('正在渲染高清画面…',15000);
 try{
  await new Promise(resolve=>setTimeout(resolve,40));
  const size=compose(out,f,full);
  const name='windInBloom-'+Atelier.scenes[f.scene].id+'-'+(full?'full-':'crop-')+out.width+'x'+out.height+'.png';
  const blob=await new Promise(resolve=>out.toBlob(resolve,'image/png'));
  if(!blob)throw new Error('PNG');
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  tell('已导出 '+size+' PNG')
 }catch(e){
  tell(e.name==='SecurityError'?'请用打包后的 index.html 导出画面。':'导出失败，请检查浏览器可用内存。',5000)
 }finally{busy=false;out.width=out.height=1}
}
$('download').onclick=openPicker;
$('dismiss').onclick=()=>picker.close();
picker.onclose=()=>{last=performance.now()};
picker.onclick=e=>{
 const box=picker.getBoundingClientRect();
 if(e.target===picker&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))picker.close()
};
for(const type of ['full','crop'])$(type).onclick=()=>{picker.close();save(frozen,type==='full')};
function gust(e,press=false){
 if(paused||!ready||!press&&time-lastGust<.072)return;
 const [x,y]=lens().point(e.clientX,e.clientY);
 const v=e.clientX<previousX?-1:1;
 wind.push({x,y,v,t:time,n:press?12:2});
 if(wind.length>38)wind.shift();
 if(scene===1&&Math.hypot(x-364,y-277)<334)acceleration=Math.min(4,acceleration+(press?2.7:.62));
 previousX=e.clientX;lastGust=time
}
canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 canvas.setPointerCapture(e.pointerId);
 drag={x:e.clientX,y:e.clientY,view:lens(),moved:false};
 if(!pure)gust(e,true)
};
canvas.onpointermove=e=>{
 if(!e.isPrimary)return;
 if(drag){
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)>5)drag.moved=true;
  if(drag.moved){
   canvas.classList.add('drag');
   const [x,y]=drag.view.point(innerWidth/2-dx,innerHeight/2-dy);
   focus=[x/Atelier.width,y/Atelier.height];dirty=true
  }
 }
 gust(e)
};
canvas.onpointerup=e=>{
 if(e.isPrimary&&pure&&drag&&!drag.moved)hide()
};
canvas.onlostpointercapture=()=>{drag=null;canvas.classList.remove('drag')};
canvas.ondblclick=e=>zoomAt(e.clientX,e.clientY);
addEventListener('keydown',e=>{
 if(picker.open||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
 const key=e.key.toLowerCase();
 if(key==='arrowright'||key==='arrowleft'){e.preventDefault();change(Atelier.parse(location.hash)+(key==='arrowright'?1:-1))}
 if(key==='p'||(e.code==='Space'&&!e.target.closest('button'))){e.preventDefault();$('pause').click()}
 if(key==='h'||(pure&&key==='escape'))hide();
 if(key==='z')$('zoom').click();
 if(key==='s')save(exportFrame(),e.shiftKey);
 if(key==='f'){
  if(document.fullscreenElement)document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(()=>tell('浏览器未允许全屏'))
 }
});
addEventListener('resize',resize);
reduce.onchange=e=>{if(e.matches){paused=true;buttons()}};
resize();select(scene,true);requestAnimationFrame(frame);
