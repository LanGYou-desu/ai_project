'use strict';
const $=id=>document.getElementById(id);
const art=$('art'),panel=$('panel'),key='auroraLoom.v1';
const icons={
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2.2m0 3v.1',
 pause:'M8 5v14M16 5v14',play:'M6 4 20 12 6 20Z',
 eye:'M1.5 12Q12-4 22.5 12 12 28 1.5 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 save:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 prev:'M15 5 8 12l7 7',next:'m9 5 7 7-7 7',
 undo:'M9 4 3 10l6 6M4 10h9q8 0 8 10',redo:'M15 4l6 6-6 6M20 10h-9q-8 0-8 10',
 wipe:'m3 13 10-10q1-1 2 0l6 6q1 1 0 2l-10 10H8l-5-5q-2-2 0-3Zm4-4 9 9m-6 3h11',
 trail:'M4 17A9 9 0 0 1 17 4M7 20A9 9 0 0 0 20 8M6 12a6 6 0 0 1 8-6m4 6a6 6 0 0 1-7 6M12 9q0 3 3 3-3 0-3 3 0-3-3-3 3 0 3-3Z',
 fresh:'M3 6h3c6 0 6 12 12 12h3m-4-4 4 4-4 4M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-4-4 4 4-4 4'
};
function icon(el,k){
 el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
 if(el.title)el.setAttribute('aria-label',el.title)
}
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
$('save').setAttribute('aria-label','导出 5K PNG');
art.setAttribute('aria-label','拖过星空绘制极光，点击夜空投放流星，点击湖面泛起涟漪');
const make=()=>document.createElement('canvas'),aurora=curtains();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let raw;
try{raw=JSON.parse(localStorage.getItem(key))}catch{}
const album=Boreal.album(raw),back=album.sheets.map(()=>[]),ahead=album.sheets.map(()=>[]);
let s=album.sheets[album.id],clean=false,paused=reduced.matches,busy=false,dirty=true;
let clock=0,last=0,drops=[],stars=[],gesture=null,layer,toast,dragStrength=null;
function note(text,ms=2300){
 clearTimeout(toast);$('note').textContent=text;$('note').hidden=!text;
 if(ms&&text)toast=setTimeout(()=>note('',0),ms)
}
function persist(){
 album.id=s.id;album.sheets[s.id]=s;
 try{localStorage.setItem(key,JSON.stringify(album))}catch{note('无法写入本地存档，当前作品可保存为 PNG。')}
}
function canvasLayer(width,height){
 const img=make();img.width=width;img.height=height;return img
}
// Cache the time-independent layers, then reflect the complete sky and shore.
function layers(w,h,state){
 const v=Boreal.dimensions(w,h),shore=Math.round(v.shore*v.scale);
 const sky=canvasLayer(w,shore),range=canvasLayer(w,shore),src=canvasLayer(w,shore);
 nightSky(sky,state,v);mountains(range,state,v);forest(range,state,v);
 return {v,sky,range,src}
}
function compose(target,surface,state,t,meteors,ripples,active=null){
 const {sky,range,src,v}=surface;
 const c=src.getContext('2d',{alpha:false});
 c.resetTransform();
 // Freeze the previous light while drawing. Only the live stroke needs resampling.
 const preview=target===art&&!paused;
 if(active){
  if(!surface.base){
   surface.base=canvasLayer(src.width,src.height);
   const b=surface.base.getContext('2d');
   b.drawImage(sky,0,0);aurora(b,state,v,t,null,preview)
  }
  c.drawImage(surface.base,0,0);
  aurora(c,state,v,t,active,true)
 }else{
  if(surface.base){surface.base.width=1;surface.base=null}
  c.drawImage(sky,0,0);aurora(c,state,v,t,null,preview)
 }
 meteor(c,v,t,state.id);
 for(const m of meteors)meteor(c,v,t,state.id,m);
 c.drawImage(range,0,0);
 const ctx=target.getContext('2d',{alpha:false});
 ctx.resetTransform();ctx.drawImage(src,0,0);water(ctx,src,v,t,ripples)
}
function draw(){
 compose(art,layer,s,clock,stars,drops,gesture?.line);dirty=false
}
function resize(){
 gesture=null;
 const ratio=Math.min(3,devicePixelRatio,Math.sqrt(8294400/(innerWidth*innerHeight)));
 art.width=Math.max(1,Math.round(innerWidth*ratio));art.height=Math.max(1,Math.round(innerHeight*ratio));
 layer=layers(art.width,art.height,s);draw()
}
function frame(now){
 if(now-last>=1000/30){
  if(!paused&&!gesture&&!panel.open&&!busy&&!document.hidden){
   clock+=Math.min(.1,Math.max(0,(now-last)/1000));dirty=true;
   drops=drops.filter(d=>clock-d.time<3.5);
   stars=stars.filter(d=>clock-d.time<1.56)
  }
  last=now
 }
 if(dirty)draw();
 requestAnimationFrame(frame)
}
function controls(){
 const location=Boreal.locations[s.id];
 $('title').textContent=location.name;
 $('label').textContent='0'+(s.id+1)+'　/　'+location.label;
 $('undo').disabled=!back[s.id].length;$('redo').disabled=!ahead[s.id].length;
 $('clear').disabled=!s.curtains&&!s.lines.length;
 $('trail').setAttribute('aria-pressed',s.trails);
 $('play').title=paused?'继续动态':'暂停动态';icon($('play'),paused?'play':'pause');
 $('strength').value=s.strength;$('power').textContent=s.strength+'%';
 [...$('colors').children].forEach((el,i)=>el.setAttribute('aria-pressed',s.ink===i));
 dirty=true
}
function set(next,remember=true){
 const old=s;
 if(remember){
  const history=back[old.id];history.push(old);if(history.length>32)history.shift();
  ahead[old.id].length=0
 }
 s=next;gesture=null;persist();controls();
 if(s.id!==old.id){
  stars=[];drops=[];clock=0;resize()
 }else if(s.trails!==old.trails)nightSky(layer.sky,s,layer.v)
}
function revisit(from,to){
 if(gesture||!from[s.id].length)return;
 to[s.id].push(s);set(from[s.id].pop(),false)
}
function move(n){
 if(gesture)return;
 set(album.sheets[(s.id+n+3)%3],false)
}
Boreal.spectra.forEach(([name,a,b,c],i)=>{
 const el=document.createElement('button');
 el.title=name;el.setAttribute('aria-label',name);el.style.cssText='--a:'+a+';--b:'+b+';--c:'+c;
 el.onclick=()=>{
  if(s.ink!==i)set({...s,ink:i});
  note(name+'　·　在星空中划一道光',1700)
 };
 $('colors').appendChild(el)
});
$('undo').onclick=()=>revisit(back,ahead);$('redo').onclick=()=>revisit(ahead,back);
$('next').onclick=()=>move(1);$('prev').onclick=()=>move(-1);
$('clear').onclick=()=>{
 set({...s,curtains:false,lines:[]});note('光幕已清空，拖过星空开始绘制')
};
$('fresh').onclick=()=>set({...s,seed:(s.seed+137+Math.floor(Math.random()*998000))%1000000,curtains:true,strength:s.strength||82});
$('trail').onclick=()=>set({...s,trails:!s.trails});
$('play').onclick=()=>{paused=!paused;last=performance.now();controls()};
$('help').onclick=()=>panel.showModal();
$('close').onclick=()=>panel.close();
function brightness(){
 if(!dragStrength)return;
 const next=s;s=dragStrength;dragStrength=null;
 if(next.strength!==s.strength)set(next)
}
$('strength').oninput=e=>{
 if(!dragStrength)dragStrength=s;
 s={...s,strength:Number(e.target.value)};controls()
};
$('strength').onchange=brightness;
panel.onclose=brightness;
$('reset').onclick=()=>{brightness();set(Boreal.create(s.id));panel.close()};
function hide(){
 clean=!clean;document.body.classList.toggle('clean',clean);$('ui').inert=clean;
 note(clean?'轻点画面或按 H 恢复界面':'',1300)
}
$('hide').onclick=hide;
function coords(e){
 return [Boreal.clamp(e.clientX/innerWidth),Boreal.clamp(e.clientY/innerHeight)]
}
function extend(e){
 const p=coords(e),a=gesture.points.at(-1);
 p[1]=Math.min(.56,p[1]);
 if(Math.hypot((p[0]-a[0])*innerWidth,(p[1]-a[1])*innerHeight)<3)return;
 gesture.points.push(p);
 if(gesture.points.length>600)gesture.points=gesture.points.filter((_,i)=>!(i%2));
 gesture.line={ink:s.ink,points:Boreal.line(gesture.points)};dirty=true
}
art.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||busy)return;
 if(clean){hide();return}
 const [x,y]=coords(e);
 if(y>=layer.v.shore/900){
  drops=[...drops.slice(-6),{x,y,time:clock-(paused?.65:.08)}];dirty=true;return
 }
 art.setPointerCapture(e.pointerId);
 gesture={id:e.pointerId,points:[[x,Math.min(y,.56)]]}
};
art.onpointermove=e=>{if(gesture?.id===e.pointerId)extend(e)};
art.onpointerup=e=>{
 if(gesture?.id!==e.pointerId)return;
 extend(e);
 const g=gesture;gesture=null;dirty=true;
 const [x,y]=g.points[0];
 if(!g.line?.points.length){
  stars=[...stars.slice(-5),{x,y:Math.min(y,.32),time:clock-.32}];return
 }
 if(s.lines.length===7){note('已画满七笔，可撤销或清空再画。');return}
 set({...s,lines:[...s.lines,g.line],strength:s.strength||82})
};
art.onlostpointercapture=art.onpointercancel=e=>{
 if(gesture?.id===e.pointerId){gesture=null;dirty=true}
};
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
async function save(){
 if(busy||gesture)return;
 const state=s,t=clock,meteors=stars.slice(),ripples=drops.slice();
 const [w,h]=Boreal.output(layer.v.portrait);
 busy=true;$('save').disabled=true;note('正在绘制 '+w+' × '+h+' 壁纸…',0);
 const print=canvasLayer(w,h);
 let data;
 try{
  await nextFrame();await nextFrame();
  data=layers(w,h,state);
  compose(print,data,state,t,meteors,ripples);
  note('正在生成 PNG…',0);
  const blob=await new Promise(resolve=>print.toBlob(resolve,'image/png'));
  if(!blob)throw Error('PNG');
  const link=document.createElement('a'),url=URL.createObjectURL(blob);
  link.href=url;link.download='auroraLoom-0'+(state.id+1)+'-'+w+'x'+h+'.png';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);note('已导出 '+w+' × '+h+' PNG')
 }catch(e){console.error(e);note('导出失败，请检查可用内存。')}
 finally{
  if(data)for(const image of [data.sky,data.range,data.src])image.width=1;
  print.width=1;busy=false;$('save').disabled=false;last=performance.now()
 }
}
$('save').onclick=save;
addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||panel.open||gesture)return;
 const k=e.key.toLowerCase();
 if(e.ctrlKey||e.metaKey){
  if(k==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
  return
 }
 if(k==='h'||(clean&&k==='escape'))hide();
 if(k==='s')save();
 if(k==='p')$('play').click();
 if(k==='arrowright'||k==='arrowleft'){e.preventDefault();move(k==='arrowright'?1:-1)}
});
let resizeTimer;
addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(resize,115)});
reduced.onchange=e=>{if(e.matches){paused=true;controls()}};
controls();resize();requestAnimationFrame(frame);
if(!raw)note('拖过星空画极光，点一下湖面试试',3900);
