'use strict';
function controls(){
 const $=id=>document.getElementById(id),{sites,pose,eye,move,orbit,zoom,framing,clamp}=Outlook;
 const icons={
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  moon:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
  dawn:'M2 17h20M6 21h12M7 14a5 5 0 1 1 10 0M12 3v3M3 7l2 2m16-2-2 2',
  mist:'M3 11a4 4 0 0 1 4-4 6 6 0 0 1 11 1 4 4 0 0 1 3 6M2 14h15M6 18h16M3 21h9',
  camera:'M3 6h4l2-3h6l2 3h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  home:'M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M13 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
  book:'M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4Q17 3 12 6v15',
  hide:'M9 3v6H3M15 3v6h6M9 21v-6H3m12 6v-6h6',
  show:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  previous:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
  play:'M7 4l13 8-13 8Z',pause:'M8 5v14m8-14v14',
  close:'M5 5l14 14M19 5 5 19',
  map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15'
 };
 const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
 function btn(act,title,icon=act,txt='',cls=''){
  return '<button class="'+cls+'" title="'+title+'" aria-label="'+title+'" data-act="'+act+'">'+svg(icon)+txt+'</button>'
 }
 const periods=['夕照','月夜','晴岚'],keys=new Set(),fingers=new Map(),dlg=$('dialog');
 let index=0,p=pose(0),hour=0,auto=false,elapsed=0,mist=true,toastTimer;
 function note(msg){
  $('toast').textContent=msg;$('toast').classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('on'),2300)
 }
 function menu(){
  $('tools').innerHTML=btn('time','切换时辰',['sun','moon','dawn'][hour],periods[hour],'wide')+
   btn('mist',mist?'收起云雾':'显示云雾','mist','',mist?'':'off')+btn('camera','保存无界面照片')+btn('book','游览手册');
  $('caption').innerHTML='<button data-act="map" title="打开观景图"><span><small>景　0'+(index+1)+'　 /　06</small><strong>'+sites[index][0]+'</strong></span>'+svg('map')+'</button>';
  $('route').innerHTML=btn('previous','上一景')+'<div>'+sites.map(([name],i)=>'<button class="mark '+(i===index?'active':'')+'" data-act="'+i+'" aria-label="'+name+'" title="'+name+'"><i></i></button>').join('')+'</div>'+btn('next','下一景');
  $('play').innerHTML=btn('home','视角归位')+btn('auto',auto?'暂停巡游':'自动巡游',auto?'pause':'play',auto?'暂停巡游':'自动巡游','wide gold')+btn('hide','隐藏界面');
  $('reveal').innerHTML=svg('show')
 }
 function stop(){
  if(auto){auto=false;menu()}
 }
 function jump(i){
  index=(i+sites.length)%sites.length;p=pose(index);elapsed=0;
  $('veil').animate([{opacity:.64},{opacity:0}],{duration:590,easing:'ease-out'});
  menu()
 }
 function sheet(map){
  const nav=sites.map(([name,desc],i)=>'<button data-act="'+i+'"><b>0'+(i+1)+'　'+name+'</b><span>'+desc+'</span></button>').join('');
  dlg.innerHTML='<div class="heading"><h2>'+(map?'六景图':'游览手册')+'</h2>'+btn('close','关闭')+'</div>'+
   (map?'<article>'+nav+'</article>':'<p>拖动环顾山城，滚轮拉近或拉远。右键拖动可平移。触屏上单指转动，双指缩放或平移。</p><p>用 W A S D 自由移动，E 上升，Q 下降。按住 Shift 加速。镜头可以穿过建筑，按 R 回到当前景点。</p><p>按 1–6 换景，空格开启或暂停巡游。按 T 切换时辰，M 开关云雾，H 隐藏界面，P 保存照片。</p><p>点左下方的景名可以查看六景图。照片只保存在本机，不包含界面。</p><button data-act="map" class="go">打开六景图</button>');
  if(!dlg.open)dlg.showModal();dlg.scrollTop=0
 }
 function snapshot(){
  const name=sites[index][0]+'-'+periods[hour]+'.png';
  canvas.toBlob(blob=>{
   if(!blob){note('未能保存照片');return}
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),30000);note('已导出　'+name)
  })
 }
 function act(k){
  if(k==='book'||k==='map'){sheet(k==='map');return}
  if(dlg.open)dlg.close();
  if(k==='close')return;
  if(k==='time'){hour=(hour+1)%3;menu();return}
  if(k==='mist'){mist=!mist;menu();return}
  if(k==='camera'){snapshot();return}
  if(k==='hide'){
   $('ui').hidden=!$('ui').hidden;$('reveal').hidden=!$('ui').hidden;
   if($('ui').hidden)note('按 H 或点右上角恢复界面');return
  }
  if(k==='auto'){
   auto=!auto;elapsed=0;if(auto)p=pose(index);menu();return
  }
  stop();
  if(k==='home')jump(index);
  if(k==='next'||k==='previous')jump(index+(k==='next'?1:-1));
  if(/^[0-5]$/.test(k))jump(+k)
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)act(b.dataset.act)});
 dlg.addEventListener('click',e=>{if(e.target!==dlg)return;const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('wheel',e=>{e.preventDefault();stop();zoom(p,Math.exp(clamp(e.deltaY*.0011,-.53,.53)))},{passive:false});
 canvas.addEventListener('pointerdown',e=>{
  stop();canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY])
 });
 for(let type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>fingers.delete(e.pointerId));
 canvas.addEventListener('pointermove',e=>{
  const pt=fingers.get(e.pointerId);if(!pt)return;
  const x=e.clientX,y=e.clientY,dx=x-pt[0],dy=y-pt[1];
  if(fingers.size>1||e.buttons===2||e.shiftKey){
   const scale=2*p.radius*Math.tan(cam.fov*Math.PI/360)/innerHeight/fingers.size;
   if(fingers.size===2){
    const other=[...fingers.values()].find(v=>v!==pt);
    const dist=(a,b)=>Math.max(1,Math.hypot(other[0]-a,other[1]-b));
    zoom(p,dist(...pt)/dist(x,y))
   }
   move(p,-dy*scale*Math.sin(p.pitch),-dx*scale,dy*scale*Math.cos(p.pitch))
  }else orbit(p,-dx*.005,dy*.0047);
  fingers.set(e.pointerId,[x,y])
 });
 const commands={t:'time',m:'mist',p:'camera',h:'hide',r:'home',' ':'auto',arrowright:'next',arrowleft:'previous','?':'book'};
 addEventListener('keydown',e=>{
  if(dlg.open||e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.key.toLowerCase();
  if(k in commands||/^[1-6]$/.test(k)){
   e.preventDefault();if(!e.repeat)act(commands[k]??String(+k-1));return
  }
  if(k==='escape'&&$('ui').hidden)act('hide');
  if(['w','a','s','d','e','q','shift'].includes(k)){stop();keys.add(k)}
 });
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>{keys.clear();fingers.clear()});
 menu();
 return dt=>{
  const k=key=>Number(keys.has(key));
  if(keys.size&&!dlg.open){
   const s=dt*clamp(p.radius*.36,17,112)*(k('shift')?2.8:1);
   move(p,(k('w')-k('s'))*s,(k('d')-k('a'))*s,(k('e')-k('q'))*s)
  }
  if(auto&&!dlg.open){
   elapsed+=dt;
   if(elapsed>=12)jump(index+1);
   const q=elapsed/12;
   p=pose(index);p.yaw+=Math.sin(q*Math.PI*.75)*(index===0?.27:.21);
   p.radius*=1-.115*q;p.pitch+=.044*q
  }
  const mix=1-Math.exp(-dt*4.5);
  for(const [name,value] of [['night',+(hour===1)],['dawn',+(hour===2)],['mist',Number(mist)]]){
   const v=painter.U[name];v.value+=(value-v.value)*mix
  }
  const [x,y,z]=eye(p);
  look(x,Math.max(6,y),z,p.x,p.y,p.z,framing(p,cam.aspect))
 }
}
