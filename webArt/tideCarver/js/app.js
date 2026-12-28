'use strict';
const $=id=>document.getElementById(id);
const icons={
 prev:'M15 5 8 12l7 7',next:'m9 5 7 7-7 7',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2.2m0 3v.1',
 pause:'M8 5v14M16 5v14',play:'M6 4 20 12 6 20Z',
 hide:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 save:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 hill:'M2 19 10 5l5 8 3-5 5 11ZM7 11l3 2 3-2',
 wave:'M2 6q2 3 5 0t5 0 5 0 5 0M2 12q2 3 5 0t5 0 5 0 5 0M2 18q2 3 5 0t5 0 5 0 5 0',
 route:'M7 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M22 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M7 6h10a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h10',
 undo:'M9 4 3 10l6 6M4 10h9q8 0 8 10',redo:'M15 4l6 6-6 6M20 10h-9q-8 0-8 10',
 new:'M3 6h3c6 0 6 12 12 12h3m-4-4 4 4-4 4M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-4-4 4 4-4 4'
};
function icon(el,id){
 el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[id]+'"/></svg>';
 if(el.title)el.setAttribute('aria-label',el.title)
}
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
const land=$('land'),water=$('water'),c=water.getContext('2d'),book=$('book');
const make=()=>document.createElement('canvas'),surface=make(),key='tideCarver.1';
const historyBack=[],historyNext=[],sketches=Coast.charts.map((_,i)=>Coast.create(i));
let index=0,storageOK=true;
try{
 const data=JSON.parse(localStorage.getItem(key));
 if(data?.charts?.length===3){
  data.charts.forEach((v,i)=>{const a=Coast.restore(v);if(a?.chart===i)sketches[i]=a});
  if(Number.isInteger(data.index)&&sketches[data.index])index=data.index
 }
}catch{storageOK=false}
let state=sketches[index],grid,view,sea,clock=0,last=0,jobId=0;
let tool=1,size=1,stroke=null,hover=null,port=null,paused=matchMedia('(prefers-reduced-motion:reduce)').matches,clean=false;
let tideStart=null,toastTimer,busy=false,paintNeeded=true;
const radii=[48,90,146];
function notify(msg,ms=2400){
 clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').hidden=!msg;
 if(ms)toastTimer=setTimeout(()=>notify('',0),ms)
}
function persist(){
 sketches[index]=state;
 try{localStorage.setItem(key,JSON.stringify({index,charts:sketches}))}
 catch{storageOK=false}
 if(!storageOK)notify('自动保存不可用，请用操作手册中的导出海图保存。')
}
function controls(){
 $('name').textContent=Coast.charts[index].name;
 $('count').textContent='0'+(index+1)+' / 03　·　'+String(state.seed).padStart(6,'0');
 $('tide').value=state.tide;$('level').textContent=(state.tide>0?'+':'')+state.tide;
 $('undo').disabled=!historyBack.length;$('redo').disabled=!historyNext.length;
 $('size').disabled=tool===0;$('size').querySelector('span').textContent='小中大'[size];
 const dot=$('size').querySelector('i');dot.style.width=dot.style.height=(7+size*4)+'px';
 document.querySelectorAll('[data-tool]').forEach(el=>el.setAttribute('aria-pressed',+el.dataset.tool===tool));
 $('pause').title=paused?'继续动态':'暂停动态';icon($('pause'),paused?'play':'pause');
 $('guide').textContent=tool===0?(port?'点选另一处深水作为终点':sea?.track?'点选深水，重新设定起点':'航线不通，请点选深水设定起点'):'';
 paintNeeded=true
}
function setTool(v){tool=v;port=null;controls()}
function transform(ctx,w,h,v){
 const s=(v.turn?h:w)/v.width;
 if(v.turn)ctx.setTransform(0,s,-s,0,w+v.y*s,-v.x*s);
 else ctx.setTransform(s,0,0,s,-v.x*s,-v.y*s)
}
function copySurface(target,src,v){
 const out=target.getContext('2d',{alpha:false});
 out.resetTransform();
 if(v.turn){out.translate(target.width,0);out.rotate(Math.PI*.5)}
 out.drawImage(src,0,0,v.turn?target.height:target.width,v.turn?target.width:target.height)
}
function repaint(){
 const serial=++jobId;
 const w=view.turn?land.height:land.width,h=view.turn?land.width:land.height;
 surface.width=w;surface.height=h;
 const job=relief(grid,state,surface,view);
 let row=0;
 function band(){
  if(serial!==jobId)return;
  job.tile(row);row+=job.tileSize;
  if(row<h)requestAnimationFrame(band);
  else{copySurface(land,surface,view);land.dataset.ready=String(serial);paintNeeded=true}
 }
 band()
}
function change(next,remember=true,rebuild=true){
 if(remember){
  historyBack.push(state);historyNext.length=0;
  if(historyBack.length>40)historyBack.shift()
 }
 state=next;port=null;stroke=null;tideStart=null;hover=null;
 if(rebuild)grid=Coast.build(state);
 sea=ocean(grid,state);controls();persist();repaint();
 if(!sea.track&&tool!==0)notify('船只停航 · 尝试涨潮、开海或更换航线')
}
function revisit(stack,opposite){
 if(!stack.length||stroke||tideStart)return;
 opposite.push(state);change(stack.pop(),false)
}
function init(){
 grid=Coast.build(state);
 if(!state.ports)state={...state,ports:Voyage.suggest(grid,state)};
 sea=ocean(grid,state);controls();resize();persist()
}
function switchChart(n){
 if(stroke||tideStart||busy)return;
 index=(index+n+3)%3;state=sketches[index];port=null;
 historyBack.length=historyNext.length=0;clock=0;init()
}
function resize(){
 view=Coast.camera(innerWidth,innerHeight);
 const scale=Math.min(devicePixelRatio,Math.sqrt(8400000/(innerWidth*innerHeight)));
 for(const el of [water,land]){
  el.width=Math.round(innerWidth*scale);el.height=Math.round(innerHeight*scale)
 }
 paintNeeded=true;repaint()
}
function ring(x,y,r,col,ctx=c){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.lineWidth=2/view.scale;ctx.strokeStyle=col;ctx.stroke()
}
function draw(){
 paintNeeded=false;
 c.resetTransform();c.clearRect(0,0,water.width,water.height);
 transform(c,water.width,water.height,view);
 sea.draw(c,clock,!clean&&tool===0);
 if(clean)return;
 if(tool===0){
  for(const p of port?[port]:state.ports||[]){
   ring(...p,12/view.scale,'#fff');c.fillStyle='#ffbb46';c.fill()
  }
 }
 if(stroke){
  c.lineWidth=stroke.r*1.34;c.lineCap='round';c.lineJoin='round';
  c.strokeStyle=stroke.sign>0?'#ffe0869e':'#32e5ff9e';c.beginPath();
  stroke.points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.stroke()
 }
 if(hover&&tool){
  ring(...hover,radii[size]*.67,'#00213280');ring(...hover,radii[size]*.67-1.6/view.scale,'#fffcde')
 }
}
function frame(now){
 if(now-last>=1000/34){
  if(!paused&&!book.open&&!busy){clock+=Math.min(.12,(now-last)/1000);paintNeeded=true}
  last=now
 }
 if(paintNeeded)draw();
 requestAnimationFrame(frame)
}
function point(e){return view.point(e.clientX,e.clientY).map((v,i)=>Coast.clamp(Math.round(v),0,i?900:1600))}
water.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||busy||tideStart)return;
 if(clean){hide();return}
 const p=point(e);
 if(!tool){
  if(!Voyage.open(grid,state.tide,...p))return notify('这里水太浅，请选择蓝色深水区');
  if(!port){port=p;controls();return}
  const ports=[port,p];
  if(!Voyage.route(grid,state.tide,ports))return notify('无法通行，请换一个更远或更深的终点');
  change({...state,ports},true,false);notify('航线已更新');clock=0;return
 }
 water.setPointerCapture(e.pointerId);
 stroke={sign:tool,r:radii[size],points:[p]};hover=p;paintNeeded=true
};
water.onpointermove=e=>{
 if(!e.isPrimary)return;
 hover=point(e);paintNeeded=true;
 if(stroke){
  const [x,y]=stroke.points.at(-1);
  if(Math.hypot(x-hover[0],y-hover[1])>5)stroke.points.push(hover)
 }
};
water.onpointerleave=()=>{hover=null;paintNeeded=true};
water.onpointercancel=()=>{stroke=null;hover=null;paintNeeded=true};
water.onpointerup=e=>{
 if(!stroke||!e.isPrimary)return;
 stroke.points.push(point(e));
 const next={...state,strokes:[...state.strokes,stroke]};
 if(!Coast.restore(next)){notify('已达到笔画上限，请导出海图后换一座岛。');stroke=null;paintNeeded=true;return}
 Coast.apply(grid,stroke);
 if(e.pointerType==='touch')hover=null;
 change(next,true,false)
};
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>setTool(+b.dataset.tool));
$('size').onclick=()=>{size=(size+1)%3;controls()};
$('undo').onclick=()=>revisit(historyBack,historyNext);
$('redo').onclick=()=>revisit(historyNext,historyBack);
$('prev').onclick=()=>switchChart(-1);$('next').onclick=()=>switchChart(1);
$('new').onclick=()=>{
 const next={...Coast.create(index),seed:Math.floor(Math.random()*999999)};
 const data=Coast.build(next);next.ports=Voyage.suggest(data,next);grid=data;change(next,true,false)
};
let timer;
$('tide').oninput=e=>{
 if(!tideStart)tideStart=state;
 state={...state,tide:+e.target.value};controls();clearTimeout(timer);
 timer=setTimeout(()=>{sea=ocean(grid,state);repaint();controls()},80)
};
$('tide').onchange=()=>{
 if(!tideStart)return;
 clearTimeout(timer);const next=state;state=tideStart;change(next,true,false)
};
function hide(){
 clean=!clean;$('ui').inert=clean;document.body.classList.toggle('clean',clean);hover=null;
 notify(clean?'轻点或按 H 恢复界面':'',1400);paintNeeded=true
}
$('hide').onclick=hide;
$('pause').onclick=()=>{paused=!paused;controls()};
$('help').onclick=()=>book.showModal();
$('close').onclick=()=>book.close();
$('reset').onclick=()=>{
 const next=Coast.create(index);grid=Coast.build(next);next.ports=Voyage.suggest(grid,next);
 change(next,true,false);book.close()
};
function download(blob,name){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('backup').onclick=()=>{
 download(new Blob([JSON.stringify(state)],{type:'application/json'}),'tideCarver-'+state.seed+'.json');book.close()
};
$('load').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 book.close();
 try{
  if(file.size>260000)throw Error();
  const next=Coast.restore(JSON.parse(await file.text()));if(!next)throw Error();
  if(index!==next.chart)switchChart(next.chart-index);
  change(next);notify('已载入海图')
 }catch{notify('无法读取这份海图')}
};
async function save(){
 if(busy||stroke)return;
 busy=true;$('save').disabled=true;
 const chart=state,field=grid.slice(),moment=clock,layer=sea,turn=view.turn;
 const out=make();out.width=5120;out.height=2880;
 try{
  const job=relief(field,chart,out,{x:0,y:0,width:1600});
  for(let j=0;j<out.height;j+=job.tileSize){
   notify('绘制 5K 海图　'+Math.floor(j/out.height*100)+'%',0);
   await new Promise(requestAnimationFrame);job.tile(j)
  }
  const ctx=out.getContext('2d');ctx.setTransform(3.2,0,0,3.2,0,0);layer.draw(ctx,moment,false);
  let dest=out;
  if(turn){dest=make();dest.width=2880;dest.height=5120;copySurface(dest,out,{turn:true})}
  notify('正在编码 PNG…',0);
  const blob=await new Promise(resolve=>dest.toBlob(resolve,'image/png'));
  if(!blob)throw Error();
  download(blob,'tideCarver-'+chart.seed+'-'+dest.width+'x'+dest.height+'.png');
  notify('完整海图已导出');dest.width=1
 }catch{notify('无法导出，请检查浏览器内存')}
 finally{out.width=1;busy=false;$('save').disabled=false}
}
$('save').onclick=save;
addEventListener('keydown',e=>{
 if(book.open||e.repeat||stroke||e.altKey)return;
 const key=e.key.toLowerCase();
 if(e.ctrlKey||e.metaKey){
  if(key==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
  return
 }
 if(key==='h'||(clean&&key==='escape'))hide();
 if(key==='s')save();
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();$('pause').click()}
 if(clean||e.target.tagName==='INPUT')return;
 if(key==='arrowleft')switchChart(-1);
 if(key==='arrowright')switchChart(1);
 if(key==='escape'){port=null;setTool(1)}
});
addEventListener('resize',resize);
init();requestAnimationFrame(frame);
