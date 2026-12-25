'use strict';
const $=selector=>document.querySelector(selector);
const canvas=$('#track');
const app=(()=>{
  try{return ride(canvas);}
  catch(error){$('#error').hidden=false;throw error;}
})();
const {state}=app;
const menu=$('#menu'),photo=$('#photo'),guide=$('#guide');
const clocks=['晴昼','落日','星夜'],shots=[...Line.shotNames,'自动运镜'];
const stops=Line.stations.map(({name},index)=>button($('nav'),name,()=>{
  app.show(index);draw();
}));
const lenses=shots.map((name,index)=>button(menu,name,()=>selectShot(index)));

function button(parent,name,action){
  const el=document.createElement('button');
  el.textContent=name;el.onclick=action;parent.appendChild(el);return el;
}
function setIcon(selector,id,label,shortcut){
  const el=$(selector);
  el.querySelector('use').setAttribute('href','#'+id);
  el.setAttribute('aria-label',label);el.title=label+' ('+shortcut+')';
}
function panel(open){
  menu.hidden=!open;
  $('#switch').setAttribute('aria-expanded',String(open));
}
function selectShot(i){
  state.auto=i===4;
  if(!state.auto)state.shot=i;
  app.center();panel(false);draw();
}
function sync(){
  const active=Line.section(state.s),camera=state.auto?4:state.shot;
  stops.forEach((el,i)=>el.setAttribute('aria-current',String(i===active)));
  lenses.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===camera)));
  $('#switch span').textContent=shots[camera];
  $('#speed').textContent=state.speed+'×';
  setIcon('#time',['sun','sunset','moon'][state.light],clocks[state.light]+' · 切换至'+clocks[(state.light+1)%3],'T');
  setIcon('#toggle',state.playing?'pause':'play',state.playing?'暂停':'播放','空格');
}
let mode=0,previous=0;
function draw(dt=0){
  const last=Line.section(state.s);
  mode=app.render(dt);
  if(!dt||last!==Line.section(state.s))sync();
}
function frame(now){
  const dt=(now-previous)/1000;
  if(dt>=1/60-.001){
    previous=now;
    if(state.playing&&!photo.open&&!guide.open&&!document.hidden)draw(Math.min(.1,dt));
  }
  requestAnimationFrame(frame);
}
$('#toggle').onclick=()=>{state.playing=!state.playing;sync();};
$('#speed').onclick=()=>{state.speed=state.speed===2 ? .5 : state.speed*2;sync();};
$('#switch').onclick=()=>panel(menu.hidden);
$('#time').onclick=()=>{app.light((state.light+1)%3);draw();};
$('#help').onclick=()=>guide.showModal();
$('#clean').onclick=()=>{
  panel(false);
  const clean=document.body.classList.toggle('clean');
  setIcon('#clean',clean?'shrink':'expand',clean?'显示界面':'隐藏界面','H');
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.shots'))panel(false);});
for(const btn of document.querySelectorAll('.dismiss'))btn.onclick=()=>btn.closest('dialog').close();
for(const dialog of [photo,guide]){
  dialog.onclick=e=>{
    const rect=dialog.getBoundingClientRect();
    if(e.target===dialog&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))dialog.close();
  };
  dialog.onclose=()=>{app.resize();draw();};
}
window.addEventListener('resize',()=>{if(!photo.open){app.resize();draw();}});
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||photo.open||guide.open)return;
  const k=e.key.toLowerCase();
  if(k==='escape'){
    panel(false);if(document.body.classList.contains('clean'))$('#clean').click();
  }else if('1234'.includes(k)&&k.length===1)stops[Number(k)-1].click();
  else if(k==='c')selectShot(((state.auto?4:state.shot)+1)%5);
  else {
    const action={' ':'#toggle',h:'#clean',t:'#time',p:'#snap','?':'#help'}[k];
    if(!action)return;
    $(action).click();
  }
  e.preventDefault();
});

// A drag takes over the active shot without a cut, even in automatic mode.
const pointers=new Map(),clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y);};
function manual(){if(state.auto){state.shot=mode;state.auto=false;}}
function zoom(factor){
  manual();state.zoom=clamp(state.zoom*factor,.62,1.36);draw();
}
let lastTap=0,moved=false;
canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  moved=pointers.size>1;
};
canvas.onpointermove=e=>{
  const p=pointers.get(e.pointerId);if(!p)return;
  const x=e.clientX,y=e.clientY,dx=x-p.x,dy=y-p.y;
  if(!moved&&Math.hypot(dx,dy)<3)return;
  moved=true;
  const prev=pointers.size===2?distance():0;
  pointers.set(e.pointerId,{x,y});
  if(pointers.size===2){zoom(prev/Math.max(1,distance()));return;}
  manual();
  const maxYaw=[innerWidth<innerHeight ? .48 : .9,.72,.76,.92][mode];
  state.yaw=clamp(state.yaw+dx*.004,-maxYaw,maxYaw);
  state.pitch=clamp(state.pitch+dy*.003,[-.095,-.32,-.36,-.16][mode],[.88,.32,.36,.4][mode]);
  draw();
};
canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
canvas.onpointerup=e=>{
  if(!pointers.delete(e.pointerId)||moved){lastTap=0;return;}
  if(lastTap&&e.timeStamp-lastTap<340){app.center();draw();lastTap=0;}
  else lastTap=e.timeStamp;
};
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-160,160)*.0014));};

// Render a clean frame and a print version with a station cancellation mark.
const printCanvas=$('#print');
let photoName;
function postcard(){
  const station=Line.section(state.s),place=Line.stations[station];
  photoName='山线慢车-'+place.name+'-'+clocks[state.light];
  const w=canvas.width,h=canvas.height,k=Math.min(w/960,h/480);
  const c=printCanvas.getContext('2d');
  printCanvas.width=w+Math.round(k*46);printCanvas.height=h+Math.round(k*156);
  c.fillStyle='#fff9e9';c.fillRect(0,0,printCanvas.width,printCanvas.height);
  c.drawImage(canvas,Math.round(k*23),Math.round(k*23));
  c.translate(32*k,h+23*k);c.scale(k,k);
  c.fillStyle='#21463c';c.font='bold 36px "Microsoft YaHei", sans-serif';
  c.fillText(place.name,0,61);c.font='bold 16px Arial';c.fillText(place.en.toUpperCase(),2,92);
  c.textAlign='right';c.font='bold 22px "Microsoft YaHei", sans-serif';
  c.fillText('山 线 慢 车',w/k-155,58);c.font='bold 15px Arial';c.fillText('A L P I N E   L O O P',w/k-155,89);
  c.translate(w/k-70,60);c.rotate(-.22);c.strokeStyle=c.fillStyle='#bf4630';
  for(const r of [47,52]){
    c.lineWidth=r===52?3:1;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
  }
  c.lineWidth=3;c.beginPath();c.moveTo(-32,6);c.lineTo(-8,-25);c.lineTo(16,6);c.moveTo(4,-10);
  c.lineTo(13,-20);c.lineTo(32,6);c.lineTo(-32,6);c.stroke();
  c.textAlign='center';c.font='bold 17px Arial';c.fillText('Nº 0'+(station+1),0,29);
  photo.showModal();
}
function save(source,tag){
  const name=photoName+tag+'.png';
  source.toBlob(blob=>{
    if(!blob)return;
    const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  });
}
$('#snap').onclick=postcard;
$('#raw').onclick=()=>save(canvas,'');
$('#card').onclick=()=>save(printCanvas,'-明信片');
draw();requestAnimationFrame(frame);
