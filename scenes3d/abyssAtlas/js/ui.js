'use strict';
const $=id=>document.getElementById(id);
const icons={
 map:'M2 5 9 2 15 5 22 2V19L15 22 9 19 2 22ZM9 2V19M15 5V22',
 play:'M6 3 21 12 6 21Z',pause:'M8 4V20M16 4V20',
 book:'M12 6Q8 3 2 4V19Q8 18 12 21Q16 18 22 19V4Q16 3 12 6V21',
 photo:'M3 6H7L9 3H15L17 6H21Q22 6 22 8V19Q22 20 20 20H4Q2 20 2 18V8Q2 6 3 6M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9A3 3 0 1 1 13 12Q12 12 12 14M12 17v.4',
 hide:'M3 3 21 21M9 5Q17 3 23 12L19 16M5 7 1 12Q7 21 16 18M9 9A4 4 0 0 0 15 15',
 eye:'M1 12Q12-3 23 12Q12 27 1 12 M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 left:'M15 5 8 12 15 19',right:'M9 5 16 12 9 19',close:'M6 6 18 18M18 6 6 18',
 plus:'M4 12H20M12 4V20',minus:'M4 12H20',
 reset:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1V6M12 18V23M1 12H6M18 12H23M12 12v.1'
};
function icon(key){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[key]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const order=[0,1,2,3,4,5,6,9,7],canvas=$('world'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;

function button(host,name,fn,html=name){
 const el=document.createElement('button');el.title=name;el.setAttribute('aria-label',name);el.innerHTML=html;
 el.onclick=fn;$(host).append(el);return el;
}
let layer=-1,spot=0,prior=0,priorSpot=0,entry=0,tour=false,elapsed=0,sim=0,last=0;
let axial=false,depth=0,descending=false;
let view,cam,orbit=new T.Spherical(),focus=V(),transition;
const keys=new Set(),touches=new Map();
const opened=()=>$('journal').open||$('guide').open;
function orbitSize(){return layer===8?max(1,.25/cam.aspect):1}
function updateCamera(){
 cam.position.setFromSpherical(orbit).multiplyScalar(orbitSize()).add(focus);cam.lookAt(focus);
 const m=Math.round(-cam.position.y);$('depthNow').textContent=(m<0?'洞口上方 ':'深度 ')+abs(m).toLocaleString('en-US')+' m';
 $('probe').value=max(0,m);
 if(layer===8&&$('marks').children.length){
    cam.updateMatrixWorld();
    [...$('marks').children].forEach((mark,i)=>{
      const edge=V(-shaftRadius(boundaries[i])-50,-boundaries[i],0).project(cam);
      mark.style.left=(edge.x+1)*50+'%';mark.style.top=(1-edge.y)*50+'%';
      mark.hidden=abs(edge.y)>.94||abs(edge.x)>.92||edge.z>1;
    });
 }
}
function gotoSpot(next,idx=0,auto=false){
 if(!auto)stop();
 const zone=zoneAt(next,idx);
 const changed=axial||layer!==next||zoneAt(layer,spot)!==zone;
 axial=false;descending=false;document.body.classList.remove("axial");$("dive").textContent="中轴下潜";
 if(layer!==8&&next===8){prior=layer;priorSpot=spot}
 if(changed)view.load(zone);
 layer=next;spot=idx;elapsed=0;transition=null;
 const g=guide[layer],[label,x,y,z,a,b,c]=g.views[spot];
 const end=toWorld(V(a,b,c),zone),desired=new T.Spherical().setFromVector3(toWorld(V(x,y,z),zone).sub(end));
 if(reduced||changed||layer===8){
   focus=end;orbit=desired;
 }else{
   const delta=desired.theta-orbit.theta;
   desired.theta=orbit.theta+Math.atan2(sin(delta),cos(delta));
   transition={start:performance.now(),from:focus.clone(),old:orbit.clone(),end,desired};
 }
 document.body.classList.toggle('section',layer===8);
 $('map').classList.toggle('on',layer===8);
 $('map').querySelector('span').textContent=layer===8?'返回场景':'纵剖面';
 $('name').textContent=g.name;$('rank').textContent=g.tag+(segmentNames[zone]?' · '+segmentNames[zone]:'');$('depth').textContent=g.depth+' m';
 $('summary').textContent=g.description||'';$('viewName').textContent=label;
 if(zone===19)$('summary').textContent='第五营地下方，岩层沿一道斜长的亮口翻卷。穿过被称为「眼」的入口，便是雨中的第七层。';
 if(layer===7&&zone===7)$('summary').textContent='官方剖面描绘了交错的环带。这里用想象补全它们的走向，更深处的地形与确切位置仍然未知。';
 $('dots').replaceChildren();
 g.views.forEach(([text],i)=>button('dots',text,()=>gotoSpot(layer,i),'').classList.toggle('active',spot===i));
 for(const host of ['rail','scale'])Array.from($(host).children).forEach((btn,i)=>{
   const current=order[i]===(layer===8?prior:layer);
   btn.classList.toggle('active',current);btn.setAttribute('aria-current',String(current));
 });
 updateCamera();view.draw(sim);
 if(changed&&!reduced)canvas.animate([{opacity:.26},{opacity:1}],{duration:510,easing:'ease-out'});
 document.body.dataset.ready=String(layer);
}
function change(d){
 const i=order.indexOf(layer===8?prior:layer);gotoSpot(order[clamp(i+d,0,order.length-1)]);
}
function moveSpot(d){
 if(axial){gotoSpot(layer);return}
 if(layer===8)return;
 const n=guide[layer].views.length;gotoSpot(layer,(spot+d+n)%n);
}
function engage(on){
 tour=on;elapsed=0;
 $('tour').classList.toggle('running',on);$('tour').setAttribute('aria-pressed',String(on));
 $('tour').querySelector('span').textContent=on?'暂停下潜':'自动下潜';
 $('tour').querySelector('i').innerHTML=icon(on?'pause':'play');
 $('tour').setAttribute('aria-label',on?'暂停下潜':'自动下潜');
}
function stop(){if(tour)engage(false);transition=null;descending=false}
function toggleTour(){
 if(tour)return stop();
 if(axial){descending=true;engage(true);return}
 if(layer===8||layer===7&&spot===guide[7].views.length-1)gotoSpot(0);else gotoSpot(layer,spot);
 engage(true);
}
let returnDepth=null;
function toggleMap(){
 if(layer===8){
   if(returnDepth!==null)locate(returnDepth);else gotoSpot(prior,priorSpot);
 }else{ returnDepth=axial?depth:null;gotoSpot(8) }
}
function regionalSpot(i,d){
 let nearest=0,best=Infinity;
 guide[i].views.forEach((v,j)=>{
   const delta=abs(zones[zoneAt(i,j)].origin.y+d);
   if(delta<best){best=delta;nearest=j}
 });
 return nearest;
}
function locate(d){
   depth=clamp(d,0,19400);
   $('probe').value=depth;
   if(!axial){
      stop();view.dive();axial=true;document.body.classList.remove('section');document.body.classList.add('axial');
      $('map').classList.remove('on');$('map').querySelector('span').textContent='纵剖面';
      $('dive').textContent='进入本层';orbit.setFromVector3(V(0,224,54));
   }
   const ray=V().setFromSpherical(orbit);
   focus.set(0,-depth,0).sub(ray);
   const next=depth>15000&&depth<15500?9:levelAt(depth);
   if(next!==layer||!$('rank').textContent.includes('中轴')){
     layer=next;spot=0;
     $('rank').textContent=guide[next].tag+' · 中轴';
     $('depth').textContent=guide[next].depth+' m';$('name').textContent=guide[next].name;
     [...$('rail').children].forEach((b,i)=>b.classList.toggle('active',order[i]===next));
     document.body.dataset.ready=String(next);
   }
   updateCamera();
}
function zoom(f){
 stop();orbit.radius=clamp(orbit.radius*f,layer===8?260:1.5,layer===8?37000:2400);
}
function pan(x,y){
 const size=orbit.radius*orbitSize()*.78/innerHeight;
 focus.addScaledVector(V().setFromMatrixColumn(cam.matrixWorld,0),x*size);
 focus.addScaledVector(V().setFromMatrixColumn(cam.matrixWorld,1),y*size);
}
function navigate(now){
 const dt=min(.12,(now-last)*.001);last=now;
 if(opened())return;
 if(!reduced||tour)sim+=dt;
 if(transition){
   const t=clamp((now-transition.start)/980,0,1),u=t*t*(3-2*t),{from,old,end,desired}=transition;
   focus.lerpVectors(from,end,u);
   for(let k of ['radius','theta','phi'])orbit[k]=mix(old[k],desired[k],u);
   if(t>=1)transition=null;
 }
 if(descending){
   locate(depth+dt*132);
   if(depth>=19400)stop();
 }else if(tour&&!transition){
   elapsed+=dt;
   if(!reduced)orbit.theta+=.016*dt;
   if(elapsed>7){
     const i=order.indexOf(layer);
     if(spot+1<guide[layer].views.length)gotoSpot(layer,spot+1,true);
     else if(i<order.length-1)gotoSpot(order[i+1],0,true);
     else stop();
   }
 }
 if(keys.size){
   const step=max(orbit.radius*.37,4)*dt*(keys.has('shift')?2.7:1);
   const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
   focus.addScaledVector(polar(1,orbit.theta),step*axis('s','w'));
   focus.addScaledVector(polar(1,orbit.theta+PI/2),step*axis('d','a'));
   focus.y+=step*axis('e','q');
 }
 updateCamera();view.draw(sim);
}
function frame(now){navigate(now);requestAnimationFrame(frame)}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 stop();canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e);
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>touches.delete(e.pointerId);
canvas.onpointermove=e=>{
 const p=touches.get(e.pointerId);if(!p)return;
 const dx=e.clientX-p.clientX,dy=e.clientY-p.clientY;
 if(touches.size===2){
   const q=[...touches.values()].find(v=>v!==p);
   const dist=b=>max(1,Math.hypot(b.clientX-q.clientX,b.clientY-q.clientY));
   zoom(dist(p)/dist(e));pan(-dx/2,dy/2);
 }else if(e.buttons===2||e.shiftKey)pan(-dx,dy);
 else{
   orbit.theta-=dx*.0052;orbit.phi=clamp(orbit.phi-dy*.0052,.018,PI-.018);
 }
 touches.set(e.pointerId,e);
};
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.0013,-.38,.38)))};
function save(){
 view.draw(sim);
 const a=document.createElement('a');a.download='奈落图志-'+guide[layer].name+'-'+guide[layer].views[spot][0]+'.png';
 a.href=canvas.toDataURL('image/png');a.click();
}
function read(i){
 entry=i;
 const g=guide[order[i]];
 $('entry').textContent=g.tag+'  /  '+g.depth+' m';
 $('title').textContent=g.name;$('record').textContent=g.note;
 $('curse').textContent='上升负荷　'+g.burden;
 $('locations').replaceChildren();
 g.views.forEach(([name],j)=>{
    const z=zoneAt(order[i],j);
    const part=segmentNames[z]?.split(' · ')[0]||g.tag;
    const btn=button('locations',name,()=>{$('journal').close();gotoSpot(order[i],j)},'<span>'+part+'</span>'+name);
    btn.classList.toggle('chosen',order[i]===layer&&spot===j);
 });
 $('sources').innerHTML=g.refs.map(([title,href])=>'<a href="'+href+'" rel="noreferrer" target="_blank">'+title+' ↗</a>').join('　');
}
boundaries.forEach((d,i)=>button('marks',guide[i+1].tag,()=>gotoSpot(i+1),d.toLocaleString('en-US')+' m'));
for(let i of order){
 const g=guide[i];
 button('rail',g.name,()=>{if(layer===i&&!axial)actions.book();else gotoSpot(i)},'<span>'+g.name+'</span><b></b>');
 button('scale',g.name,()=>gotoSpot(i),'<i>'+(i===9?'Ⅵ⁺':roman[i])+'</i><b>'+g.name+'</b><span>'+(i===9?'≈15,200':levels[i].toLocaleString('en-US'))+' m</span>');
}
$('probe').oninput=e=>{stop();locate(Number(e.target.value))};
$('dive').onclick=()=>{if(axial)gotoSpot(layer,regionalSpot(layer,depth));else locate(max(0,-zones[zoneAt(layer,spot)].origin.y))};
const actions={
 in:()=>zoom(.8),out:()=>zoom(1.25),prev:()=>moveSpot(-1),next:()=>moveSpot(1),
 reset:()=>gotoSpot(layer,spot),map:toggleMap,back:toggleMap,tour:toggleTour,photo:save,
 hide:()=>document.body.classList.add('clean'),show:()=>document.body.classList.remove('clean'),
 help:()=>{stop();keys.clear();$('guide').showModal()},
 book:()=>{stop();keys.clear();read(order.indexOf(layer));$('journal').showModal()},
 before:()=>read((entry+order.length-1)%order.length),after:()=>read((entry+1)%order.length),
 enter:()=>{$('journal').close();gotoSpot(order[entry])}
};
$('viewName').onclick=actions.book;
for(let [id,f] of Object.entries(actions)){
 $(id).onclick=f;
 if(!$(id).getAttribute('aria-label')&&$(id).textContent.trim())$(id).setAttribute('aria-label',$(id).textContent.trim());
}
for(let dialog of document.querySelectorAll('dialog')){
 dialog.querySelector('.close').onclick=()=>dialog.close();
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
}
window.onkeydown=e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||opened())return;
 if(e.target===$('probe')&&e.key.startsWith('Arrow'))return;
 const k=e.key.toLowerCase();
 if(['w','a','s','d','q','e','shift'].includes(k)){stop();keys.add(k);return}
 if(e.repeat)return;
 const fn={arrowup:()=>change(-1),arrowdown:()=>change(1),arrowleft:actions.prev,arrowright:actions.next,
  m:toggleMap,h:()=>document.body.classList.toggle('clean'),r:actions.reset,'?':actions.help,
  ' ':toggleTour,p:save,escape:()=>{if(document.body.classList.contains('clean'))actions.show();else if(layer===8)toggleMap();else stop()}}[k];
 if(fn){e.preventDefault();fn()}
 else if(/^[0-7]$/.test(k))gotoSpot(k==='6'&&layer===6?9:Number(k));
};
window.onkeyup=e=>keys.delete(e.key.toLowerCase());
window.onblur=()=>{keys.clear();touches.clear()};
try{
 view=landscape(canvas);cam=view.camera;
 window.onresize=()=>{view.resize();updateCamera();view.draw(sim)};
 gotoSpot(0);$('loading').remove();requestAnimationFrame(frame);
}catch(error){
 $('loading').textContent='无法绘制场景，请使用开启硬件加速、支持 WebGL 2 的浏览器。';throw error;
}
