'use strict';
const $=s=>document.querySelector(s);
const canvas=$('#pot'),dialog=$('dialog'),content=$('#content');
const app=(()=>{try{return createStudio(canvas);}catch(e){$('#error').hidden=false;throw e;}})();
let messageTimer;
function say(text){
  clearTimeout(messageTimer);$('#toast').textContent=text;$('#toast').hidden=false;
  messageTimer=setTimeout(()=>$('#toast').hidden=true,2300);
}
function read(key){
  try{return JSON.parse(localStorage.getItem('taoran.'+key));}catch{return null;}
}
function write(key,data){
  try{localStorage.setItem('taoran.'+key,JSON.stringify(data));return true;}
  catch{say('本机存储不可用，请导出作品');return false;}
}
const draft=read('draft'),saved=read('collection');
const book=Clay.journal(Clay.valid(draft)?draft:Clay.make());
let shelf=Array.isArray(saved)?saved.filter(s=>s&&Clay.valid(s.model)&&typeof s.thumb==='string'&&s.thumb.startsWith('data:image/jpeg;base64,')):[];
function button(parent,text,action){
  const el=document.createElement('button');el.textContent=text;el.onclick=action;parent.append(el);return el;
}
function icon(viewBox,body){return '<svg aria-hidden="true" viewBox="'+viewBox+'">'+body+'</svg>';}
function silhouette(i){
  const {profile,height}=Clay.make(i);
  const coords=profile.map((r,j)=>[r,14-j*height/Clay.N]);
  const path=coords.map(([x,y])=>[x,y]).concat(coords.reverse().map(([x,y])=>[-x,y]));
  return icon('-17 -16 34 32','<path d="M'+path.map(p=>p.join(' ')).join('L')+'Z"/>');
}
const signs=[
  '<circle cx="36" cy="12" r="6" fill="#c68f4d"/><path fill="#92b2a4" d="M0 21 8 15 13 18 22 9 29 18 34 15 40 21 56 11V48H0Z"/><path fill="#557f73" d="M0 26 12 22 20 28 31 20 40 27 49 20 56 22V48H0Z"/><path fill="#254942" d="M0 27 8 30 16 28 31 38 39 33 46 34 56 29V48H0Z"/>',
  '<g stroke="currentColor"><path d="M18 52 9-5m6 32L37 9M4 25l10-8m12 38 7-39"/><g fill="#467567">'+Array.from({length:10},(_,j)=>'<path d="M0 0Q7 -5 17 5Q7 4 0 0" transform="translate('+(j<6?j*4+17:29)+' '+(j<6?24-j*2:j*5-3)+') rotate('+(j%2?20:-70)+')"/>').join('')+'</g></g>',
  '<rect width="56" height="48" fill="#36506c"/><circle cx="33" cy="20" r="13" fill="#d6a75c"/><path fill="#fff9ea" d="m4 41 18-16-11-9 2-11 9 9 5 9 16-9-13 12-3 11-17 6 12-13Z"/><path stroke="#d16c49" d="m42 15 4-2"/>',
  '<g fill="#e2e6d6" stroke="#386761">'+Array.from({length:20},(_,i)=>'<g transform="translate('+(i%4*20-Math.floor(i/4)%2*10)+' '+(15+Math.floor(i/4)*9)+')">'+[14,10,6,2].map(r=>'<circle r="'+r+'"/>').join('')+'</g>').join('')+'</g>',
  '<circle stroke="#a9a698" cx="28" cy="24" r="10"/><path stroke="#a9a698" d="m21 31 14-14"/>'
];
const forms=Clay.forms.map(([name],i)=>{
  const b=button($('#forms'),name,()=>{const a=book.value;commit({...a,...shape(i)});app.home();});
  b.insertAdjacentHTML('afterbegin',silhouette(i));return b;
});
function shape(i){
  const {height,profile}=Clay.make(i);return {form:i,height,profile};
}
const colors=Clay.glazes.map(([name,c],i)=>{
  const b=button($('#glazes'),'',()=>commit({...book.value,glaze:i}));
  b.style.setProperty('--glaze',c);b.title=name;b.setAttribute('aria-label',name+'釉');return b;
});
const patterns=Clay.motifs.map((name,i)=>{
  const b=button($('#motifs'),name,()=>commit({...book.value,motif:i}));
  b.insertAdjacentHTML('afterbegin',icon('0 0 56 48',signs[i]));return b;
});
function range(el){
  el.style.setProperty('--progress',100*(+el.value-el.min)/(el.max-el.min)+'%');
  el.nextElementSibling.textContent=el.value+(el.id==='height'?' cm':' %');
}
function pressed(el,on){el.setAttribute('aria-pressed',String(on));}
function caption(a){
  $('#size').textContent='高 '+a.height+' cm  ·  直径 '+(2*Clay.dims(a).radius).toFixed(1)+' cm';
}
function sync(){
  const a=book.value;
  $('#undo').disabled=!book.canUndo;$('#redo').disabled=!book.canRedo;
  $('#height').value=a.height;range($('#height'));range($('#brush'));
  for(const [buttons,index] of [[forms,a.form],[colors,a.glaze],[patterns,a.motif]])buttons.forEach((el,i)=>pressed(el,i===index));
  $('#mark').value=a.mark;$('#seal').textContent=a.mark;
  $('#color').textContent=Clay.glazes[a.glaze][0];
  $('#repaint').hidden=a.motif!==0&&a.motif!==1;
  $('.caption h2').textContent=Clay.forms[a.form][0];
  $('#summary').textContent=Clay.glazes[a.glaze][0]+'釉 · '+Clay.motifs[a.motif]+(a.motif===4?'':'纹');
  caption(a);
}
function render(save=true){
  app.build(book.value);sync();
  if(save)write('draft',book.value);
}
function commit(next){if(book.change(next))render();else render(false);}
$('#undo').onclick=()=>{book.undo();render();};
$('#redo').onclick=()=>{book.redo();render();};
$('#restore').onclick=()=>{commit({...book.value,...shape(book.value.form)});app.home();};
$('#repaint').onclick=()=>commit({...book.value,seed:book.value.seed+1});
$('#random').onclick=()=>{
  const rand=n=>Math.floor(Math.random()*n);
  const a=Clay.make((book.value.form+1+rand(4))%5,rand(6),rand(5));
  a.mark=book.value.mark;a.seed=rand(1e6);
  a.profile=Clay.pull(a.profile,.28+Math.random()*.52,Math.random()*3-1.5,.16);
  commit(a);app.home();
};
$('#height').oninput=e=>{
  const a={...book.value,height:+e.target.value};app.build(a);caption(a);range(e.target);
};
$('#height').onchange=e=>commit({...book.value,height:+e.target.value});
$('#brush').oninput=e=>range(e.target);
let markTimer;
function markChange(){
  clearTimeout(markTimer);
  if($('#mark').value!==book.value.mark)commit({...book.value,mark:$('#mark').value});
}
$('#mark').oninput=e=>{
  $('#seal').textContent=e.target.value;
  clearTimeout(markTimer);if(!e.isComposing)markTimer=setTimeout(markChange,350);
};
$('#mark').onchange=markChange;
$('#mark').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)e.target.blur();};
let sculpt=true,spinning=false,last=0,raf;
function setMode(active){
  sculpt=active;pressed($('#sculpt'),active);pressed($('#look'),!active);
  $('.tip').textContent=active?'左右拖动器身塑形 · 拖动空白处旋转':'拖动旋转视角 · 滚轮或双指缩放';
  app.guide();
}
$('#sculpt').onclick=()=>setMode(true);$('#look').onclick=()=>setMode(false);
function tick(t){
  if(!dialog.open&&t-last>=30){app.spin(Math.min(75,t-last)*.00056);last=t;}
  raf=requestAnimationFrame(tick);
}
function turn(on){
  spinning=on;cancelAnimationFrame(raf);
  pressed($('#turn'),on);$('#turn use').setAttribute('href',on?'#stop':'#spin');
  $('#turn').title=on?'暂停旋转 (空格)':'自动旋转 (空格)';
  $('#turn').setAttribute('aria-label',on?'暂停旋转':'自动旋转');
  if(on){app.guide();last=performance.now();raf=requestAnimationFrame(tick);}
}
$('#turn').onclick=()=>turn(!spinning);
$('#reset').onclick=()=>{turn(false);app.home();};
let gesture,preview;
const pointers=new Map();
const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y);};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
  if(e.button!==0&&e.button!==2)return;
  turn(false);canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size>1){
    if(preview){commit(preview);preview=null;}
    app.guide();gesture={kind:'zoom'};return;
  }
  const hit=sculpt&&!e.shiftKey&&e.button===0?app.hit(e.clientX,e.clientY):null;
  gesture=hit?{kind:'pull',start:e.clientX,...hit}:{kind:'rotate'};
  if(hit)app.guide(hit.y);
};
canvas.onpointermove=e=>{
  const p=pointers.get(e.pointerId);
  if(!p){
    if(e.pointerType==='touch')return;
    const hit=sculpt&&!spinning&&!e.shiftKey&&app.hit(e.clientX,e.clientY);
    canvas.style.cursor=hit?'ew-resize':'grab';app.guide(hit?hit.y:undefined);return;
  }
  const dx=e.clientX-p.x,dy=e.clientY-p.y,old=pointers.size===2?distance():0;
  p.x=e.clientX;p.y=e.clientY;
  if(gesture.kind==='zoom'){
    if(pointers.size===2&&old)app.magnify(distance()/old);return;
  }
  if(gesture.kind==='rotate'){app.orbit(dx,dy);return;}
  const delta=(e.clientX-gesture.start)*gesture.dir/gesture.scale;
  if(Math.abs(delta)<.008&&!preview)return;
  const profile=Clay.pull(book.value.profile,gesture.t,delta,+$('#brush').value/100);
  preview={...book.value,profile};
  app.build(preview,false);caption(preview);
};
function finish(e){
  if(!pointers.delete(e.pointerId))return;
  if(!pointers.size){
    if(preview){
      if(e.type==='pointercancel')render(false);
      else commit(preview);
    }
    preview=gesture=null;app.guide();
  }
}
canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=finish;
canvas.onpointerleave=()=>{if(!gesture)app.guide();};
canvas.onwheel=e=>{e.preventDefault();if(!gesture){app.guide();app.magnify(Math.exp(Clay.clamp(-e.deltaY,-140,140)*.0015));}};
function openSheet(title,gallery=false){
  app.guide();content.replaceChildren();$('.heading h2').textContent=title;
  $('#warning').hidden=true;
  dialog.classList.toggle('gallery',gallery);dialog.showModal();
}
function info(text){
  const el=document.createElement('p');el.textContent=text;content.append(el);return el;
}
$('#save').onclick=()=>{
  const a=book.value;
  if(shelf.some(it=>JSON.stringify(it.model)===JSON.stringify(a)))return say('这件作品已在藏品架上');
  if(shelf.length>=36)return say('藏品架已满，请先移除一件作品');
  const item={model:a,thumb:app.photo(320,360).toDataURL('image/jpeg',.87)};
  const next=[item,...shelf];
  if(write('collection',next)){shelf=next;say('已收入藏品架');}
};
function gallery(){
  content.replaceChildren();
  if(!shelf.length){info('架上还没有作品。回到制器台，点击「收入藏品架」就能把喜欢的器物保存在这里。');return;}
  info('本机收藏 · '+shelf.length+' / 36　点击作品可继续编辑');
  const box=document.createElement('div');box.className='galleryGrid';content.append(box);
  for(const item of shelf){
    const a=item.model,name=Clay.glazes[a.glaze][0]+' · '+Clay.forms[a.form][0];
    const article=document.createElement('article');box.append(article);
    const tile=button(article,'',()=>{dialog.close();turn(false);commit(a);app.home();});
    const img=new Image();img.src=item.thumb;img.alt=name;tile.append(img);
    const row=document.createElement('div');row.className='cardRow';row.textContent=name;article.append(row);
    const remove=button(row,'移除',()=>{
      if(remove.textContent==='移除'){
        remove.textContent='确认移除';setTimeout(()=>remove.textContent='移除',3000);return;
      }
      const next=shelf.filter(v=>v!==item);
      if(write('collection',next)){shelf=next;gallery();}
    });
  }
}
$('#shelf').onclick=()=>{openSheet('藏品架',true);gallery();};
$('#import').onclick=()=>$('#loadFile').click();
$('#loadFile').onchange=async e=>{
  const file=e.target.files[0];
  if(!file)return;
  e.target.value='';
  try{
    if(file.size>65536)throw Error();
    const next=Clay.parse(await file.text());
    if(!dialog.open||!dialog.classList.contains('gallery'))return;
    dialog.close();turn(false);commit(next);app.home();
  }catch{
    $('#warning').textContent='无法导入，请选择由陶然制器导出的 JSON 工程。';
    $('#warning').hidden=false;
  }
};
$('#dismiss').onclick=()=>dialog.close();
dialog.onclick=e=>{
  const r=dialog.getBoundingClientRect();
  if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
};
function download(data,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
$('#export').onclick=()=>{
  openSheet('导出作品');
  const a=book.value,name=Clay.glazes[a.glaze][0]+'·'+Clay.forms[a.form][0];
  info(name+'　'+a.height+' cm');
  for(const [format,title,description] of [
    ['png','作品照 PNG','2400 × 3000 像素，保留当前角度与转台'],
    ['glb','三维模型 GLB','含器型、内壁和釉面贴图，按实际尺寸导出'],
    ['json','可编辑工程 JSON','可在藏品架导入，继续修改器型和纹饰']
  ]){
    const el=button(content,'',async()=>{
      el.disabled=true;
      try{
        const file=format==='json'?new Blob([Clay.serialize(a)],{type:'application/json'}):
          format==='png'?await new Promise(r=>app.photo(2400,3000).toBlob(r)):await exportVessel(a,app.art);
        if(!file)throw Error('导出失败');
        download(file,name+'.'+format);dialog.close();
      }catch(err){console.error(err);dialog.close();say('导出失败，请尝试重新打开页面');}
      finally{el.disabled=false;}
    });
    el.className='download';el.id=format;
    el.innerHTML='<div><strong>'+title+'</strong><small>'+description+'</small></div><svg><use href="#next"/></svg>';
  }
};
window.onkeydown=e=>{
  if(dialog.open||e.isComposing||gesture||e.target.matches('input'))return;
  if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){
    e.preventDefault();$(e.shiftKey||e.key.toLowerCase()==='y'?'#redo':'#undo').click();
  }else if(e.key===' '&&!e.repeat){
    e.preventDefault();$('#turn').click();
  }
};
new ResizeObserver(()=>app.resize()).observe(canvas);
render(false);
