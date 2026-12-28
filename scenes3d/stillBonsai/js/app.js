'use strict';
function controls(art){
 const el=id=>document.getElementById(id);
 const seasons=['春 · 新芽','夏 · 浓荫','秋 · 丹枫','冬 · 霜枝'];
 const colors=['#28565b','#294777','#ded9c4','#9b4936'];
 const key='stillBonsai.v1',branches=art.mapleTree.branches;
 let cached;
 try{cached=JSON.parse(localStorage.getItem(key))}catch{}
 const model=bonsaiState(branches.length,cached);
 let editing=false,selected=-1,timer,spinning=false,busy=false;
 function note(msg){
  clearTimeout(timer);notice.textContent=msg;
  timer=setTimeout(()=>notice.textContent='',2300)
 }
 function update(){
  branches.forEach((b,i)=>{
   b.g.visible=model.has(i);
   b.leaves.material.emissive.set(i===selected?0xffba38:0x140400);
   b.limbMesh.material.emissive.set(i===selected?0xff9036:0)
  });
  el('guide').textContent=selected<0?(branches.some((_,i)=>model.has(i))?'轻点枝叶选中一枝，再点「剪下」':'已剪完全部侧枝，可撤销或还原'):'将剪下高亮的整枝 · 点空白取消';
  el('cut').disabled=selected<0;el('undo').disabled=!model.canUndo;
  el('redo').disabled=!model.canRedo;el('restore').disabled=!model.cut
 }
 function sync(){
  selected=-1;update();
  el('label').textContent=seasons[model.season];
  for(const [name,index] of [['seasons',model.season],['colors',model.glaze]]){
   Array.from(el(name).children).forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
  }
  el('glaze').firstElementChild.style.backgroundColor=colors[model.glaze];
  art.pot.glaze.color.set(colors[model.glaze]);art.season(model.season);art.change();
  try{localStorage.setItem(key,JSON.stringify(model.snapshot()))}catch{}
 }
 function palette(show=false){
  el('colors').hidden=!show;el('glaze').setAttribute('aria-expanded',show)
 }
 function mode(on){
  palette();stop();editing=on;selected=-1;
  document.body.classList.toggle('trimming',on);
  el('defaultBar').hidden=on;el('editing').hidden=el('guide').hidden=!on;
  update();art.draw()
 }
 function clean(on){
  mode(false);document.body.classList.toggle('clean',on);note(on?'轻点画面或按 H 返回':'')
 }
 const ray=new THREE.Raycaster();
 function select(x,y){
  ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},art.camera);
  const candidates=[];
  for(const b of branches)if(b.g.visible){
   if(b.leaves.visible)candidates.push(b.leaves);
   candidates.push(b.limbMesh)
  }
  const hit=ray.intersectObjects(candidates,false)[0];
  const i=hit?branches.findIndex(b=>b.g===hit.object.parent):-1;
  selected=selected===i?-1:i;update();art.draw()
 }
 Array.from(el('seasons').children).forEach((b,i)=>b.onclick=()=>{palette();model.seasonTo(i);sync()});
 Array.from(el('colors').children).forEach((b,i)=>{
  b.firstElementChild.style.backgroundColor=colors[i];
  b.onclick=()=>{model.glazeTo(i);palette();sync()}
 });
 el('glaze').onclick=()=>palette(el('colors').hidden);
 el('trim').onclick=()=>mode(true);el('done').onclick=()=>mode(false);
 el('cut').onclick=()=>{model.prune(selected);sync()};
 for(const [button,action] of [['undo','undo'],['redo','redo'],['restore','reset']]){
  el(button).onclick=()=>{model[action]();sync()}
 }
 let last,raf;
 function turn(time){
  if(!spinning)return;
  art.orbit(-Math.min(100,time-last)*.00019,0);last=time;
  raf=requestAnimationFrame(turn)
 }
 function stop(){spinning=false;cancelAnimationFrame(raf);el('spin').setAttribute('aria-pressed',false)}
 function spin(){
  if(spinning)return stop();
  if(editing)mode(false);
  spinning=true;el('spin').setAttribute('aria-pressed',true);
  last=performance.now();raf=requestAnimationFrame(turn)
 }
 el('spin').onclick=spin;
 el('home').onclick=()=>{stop();art.home()};
 el('hide').onclick=()=>{const was=spinning;clean(true);if(was)spin()};
 el('save').onclick=async()=>{
  if(busy)return;
  busy=true;stop();palette();selected=-1;update();
  el('save').disabled=true;notice.textContent='正在渲染 5K 画面…';clearTimeout(timer);
  try{
   await new Promise(resolve=>setTimeout(resolve,60));
   const print=art.print(),blob=await new Promise(resolve=>print.toBlob(resolve,'image/png'));
   if(!blob)throw Error('PNG');
   const url=URL.createObjectURL(blob),a=document.createElement('a');
   a.download='stillBonsai-'+['spring','summer','autumn','winter'][model.season]+'-5K.png';
   a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);note('已生成 '+print.width+' × '+print.height+' PNG')
  }catch(e){note('导出未完成，请关闭其他占用显存的页面后重试');console.error(e)}
  finally{busy=false;el('save').disabled=false}
 };
 const touches=new Map();
 let moved=false,origin;
 function pair(){
  const [a,b]=touches.values();
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,r:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 canvas.addEventListener('pointerdown',e=>{
  stop();palette();
  canvas.setPointerCapture(e.pointerId);
  origin={x:e.clientX,y:e.clientY};touches.set(e.pointerId,origin);moved=touches.size>1
 });
 canvas.addEventListener('pointermove',e=>{
  const a=touches.get(e.pointerId);if(!a)return;
  const x=e.clientX,y=e.clientY;
  if(!moved&&Math.hypot(x-origin.x,y-origin.y)<4)return;
  moved=true;
  if(touches.size>=2){
   const before=pair();touches.set(e.pointerId,{x,y});const after=pair();
   art.magnify(after.r/before.r,after.x,after.y);art.pan(after.x-before.x,after.y-before.y)
  }else{
   touches.set(e.pointerId,{x,y});
   if(e.buttons===2||e.shiftKey)art.pan(x-a.x,y-a.y);
   else art.orbit((x-a.x)*.008,(y-a.y)*.006)
  }
 });
 canvas.addEventListener('pointerup',e=>{
  if(!touches.delete(e.pointerId)||moved||e.button!==0)return;
  if(document.body.classList.contains('clean'))clean(false);
  else if(editing)select(e.clientX,e.clientY)
 });
 canvas.onlostpointercapture=e=>touches.delete(e.pointerId);
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.addEventListener('wheel',e=>{
  e.preventDefault();stop();
  art.magnify(Math.exp(-Math.max(-300,Math.min(300,e.deltaY*(e.deltaMode?18:1)))*.0013),e.clientX,e.clientY)
 },{passive:false});
 addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const k=e.key.toLowerCase();
  if(k==='r')el('home').click();
  if(k===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();spin()}
  if(k==='h')clean(!document.body.classList.contains('clean'));
  if(k==='escape'){
   if(selected!==-1){selected=-1;update();art.draw()}else clean(false)
  }
 });
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();notice.textContent='正在恢复画面…'});
 canvas.addEventListener('webglcontextrestored',()=>{art.change();note('')});
 art.size();sync();note('');
 return {model,select}
}
const ui=art&&controls(art);
