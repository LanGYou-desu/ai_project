'use strict';
const $=s=>document.querySelector(s);
const canvas=$('#atlas'),dialog=$('dialog'),nav=$('nav'),pins=$('#pins');
const view=(()=>{try{return createView(canvas);}catch(e){$('#error').hidden=false;throw e;}})();
const state=view.state,clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const keys=Object.keys(Atlas.areas).slice(0,8).map(Number);
const paths=[
  'M3 8h12a3 3 0 1 0-3-3M5 12h14a3 3 0 1 0-3-3M2 16h11a3 3 0 1 1-3 3',
  'm12 2 9 6-4 11-11 2-4-10zm0 0 1 9 8-3m-8 3 4 8m-4-8-7 10m7-10H2',
  'M13 2 4 14h7l-1 8 10-13h-8zm-6 1L3 7m14 14 4-5',
  'M4 20 17 7M6 18C1 6 13 5 21 3c-2 8-1 18-15 15ZM11 13l-1-4m4 2 4 1',
  'M12 2c-2 5-8 9-8 13a8 8 0 0 0 16 0c0-4-6-9-8-13Zm-4 13c0 2 2 4 4 4',
  'M12 2c0 6-8 7-8 13 0 9 16 9 16-1 0-3-2-5-3-6l-2 4c1-5-1-8-3-10Zm0 10c0 3-7 6 0 10 6-4 1-8 0-10Z',
  'M18 20A10 10 0 0 1 10 2a10 10 0 0 0 8 18Zm0-17 1 4 3 1-3 1-1 4-1-4-3-1 3-1Z',
  'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-2-1-4m12 14-1-4 4-2M3 13l4 2-1 4M18 5l-1 4 4 2'
];
let model,selected=null,labels=true;
function add(parent,name,fn){
  const el=document.createElement('button');el.textContent=name;el.onclick=fn;parent.append(el);return el;
}
function dock(){
  nav.replaceChildren();
  if(model.id===0)keys.forEach((n,i)=>{
    const [name,place]=Atlas.areas[n];
    const el=add(nav,name,()=>display(0,place));
    el.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24"><path d="'+paths[i]+'"/></svg>');
    el.style.setProperty('--color',['#6ee7ce','#ffd078','#c6a4fd','#aed878','#7ddaff','#ff8c64','#a0c8ff','#a7ebff'][i]);
    el.classList.toggle('active',selected?.region===n);
  });
  else{
    add(nav,'‹ 大陆',()=>display(0));
    for(const p of model.points.filter(p=>p.name!==WorldData[model.id].name)){
      const el=add(nav,p.name,()=>display(model.id,p.name));el.classList.toggle('active',selected===p);
    }
  }
}
function display(id,name){
  if(!model||id!==model.id){
    model=Atlas.make(WorldData[id],id);
    view.load(model);
    $('#maps span').textContent=id?WorldData[id].name:'提瓦特大陆';
  }
  selected=model.points.find(p=>p.name===name);
  if(selected){
    view.focus(selected);
    $('#focus h2').textContent=selected.name;
    const region=Atlas.areas[selected.region][0];
    $('#focus small').textContent=[...new Set([region,selected.parent].filter(s=>s&&s!==selected.name))].join(' · ')||'提瓦特';
  }else view.home();
  $('#focus').hidden=!selected;
  nav.classList.toggle('other',!!model.id);
  dock();annotate();
}
function annotate(){
  $('#north svg').style.transform='rotate('+state.angle+'rad)';
  pins.replaceChildren();if(!labels)return;
  const small=innerWidth<650;
  const boxes=[...document.querySelectorAll('.actions,.logo,#tools,nav,#focus:not([hidden])')].map(el=>el.getBoundingClientRect());
  const wide=!model.id&&state.zoom<1.83;
  const candidates=model.points.filter(p=>p===selected||(model.id?p.name!==WorldData[model.id].name:p.level===0)||
    (wide&&!small&&['新基捷城','如翼之峰','赤王陵','悠悠度假村'].includes(p.name))||
    p.level===1&&state.zoom>=1.83||p.level===2&&state.zoom>=2.25||state.zoom>=3.5);
  candidates.sort((p,q)=>p===selected?-1:q===selected?1:p.level-q.level);
  for(const p of candidates){
    const [x,y]=view.project(p.x,p.y,p.z);
    const below=wide&&small&&[2,4,11].includes(p.region);
    if(selected&&!wide&&Math.abs(x-innerWidth/2)<Math.min(innerWidth*.28,view.scale*13)&&Math.abs(y-innerHeight/2)<Math.min(innerHeight*.37,view.scale*17))continue;
    if(x<0||x>innerWidth||y<0||y>innerHeight)continue;
    const major=!p.level&&wide;
    const label=major?Atlas.areas[p.region][0]:p.name;
    const width=label.length*(major?(small?17:25):15)+(major?12:6);
    const height=major?32:23;
    let lead=wide?(major?33:22):Math.min(p.level===0?260:175,view.scale*(p.level===0?19:p.level===1?11:3)+15);
    if(wide&&small)lead=below&&p.region===2?33:17;
    if(x-width/2<2||x+width/2>innerWidth-2)continue;
    lead=Math.min(lead,y-height-7);
    if(lead<10)continue;
    const rect={left:x-width/2,right:x+width/2,top:y-lead-height,bottom:y-lead+3};
    if(!(wide&&small&&major)&&boxes.some(a=>rect.right>a.left-3&&rect.left<a.right+3&&rect.top<a.bottom+4&&rect.bottom>a.top-4))continue;
    boxes.push({...rect,bottom:y+5});
    const el=add(pins,'',()=>display(model.id,p.name));
    const span=document.createElement('span');span.textContent=label;
    el.append(span,document.createElement('i'));
    el.title=p.name;el.className='pin'+(major?' major':p.level>1?' fine':'')+(p===selected?' selected':'')+(below?' below':'');
    el.style.cssText='left:'+x+'px;top:'+y+'px;--lead:'+lead+'px';
  }
}
let pending=false;
function redraw(){
  if(pending)return;
  pending=true;
  requestAnimationFrame(()=>{pending=false;view.draw();annotate();});
}
function pan(dx,dy){
  const a=Math.cos(state.angle),b=Math.sin(state.angle),t=dy/Math.sin(state.tilt);
  state.x=clamp(state.x-(a*dx+b*t)/view.scale,-model.w/2,model.w/2);
  state.z=clamp(state.z-(-b*dx+a*t)/view.scale,-model.h/2,model.h/2);
}
function rotate(dx,dy){
  state.angle-=dx*.006;state.tilt=clamp(state.tilt+dy*.006,.29,1.566);
}
function zoom(k,x=innerWidth/2,y=innerHeight/2){
  const prior=state.zoom;
  state.zoom=clamp(prior*k,.63,Math.max(24,prior*46/view.scale));
  const ratio=prior/state.zoom-1;
  pan((x-innerWidth/2)*ratio,(y-innerHeight/2)*ratio);redraw();
}
const drag=new Map();
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  drag.set(e.pointerId,{x:e.clientX,y:e.clientY,orbit:e.button===2||e.shiftKey});
};
canvas.onlostpointercapture=e=>drag.delete(e.pointerId);
canvas.onpointermove=e=>{
  const v=drag.get(e.pointerId);if(!v)return;
  const dx=e.clientX-v.x,dy=e.clientY-v.y;
  if(drag.size===2){
    const other=[...drag.values()].find(a=>a!==v);
    const a=other.x-v.x,b=other.y-v.y;
    const l=Math.max(1,Math.hypot(a,b));
    zoom(Math.max(1,Math.hypot(a-dx,b-dy))/l,(other.x+v.x)/2,(other.y+v.y)/2);
    state.angle+=Math.atan2(b-dy,a-dx)-Math.atan2(b,a);
    state.tilt=clamp(state.tilt+dy*.003,.29,1.566);
  }else if(v.orbit)rotate(dx,dy);
  else pan(dx,dy);
  v.x=e.clientX;v.y=e.clientY;redraw();
};
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(-e.deltaY,-170,170)*.0023),e.clientX,e.clientY);};
canvas.ondblclick=e=>zoom(1.72,e.clientX,e.clientY);
$('#plus').onclick=()=>zoom(1.44);
$('#minus').onclick=()=>zoom(1/1.44);
$('#home').onclick=$('#focus button').onclick=()=>display(model.id);
$('#north').onclick=()=>{state.angle=0;state.tilt=1.566;redraw();};
$('#labels').onclick=()=>{labels=!labels;$('#labels').setAttribute('aria-pressed',labels);annotate();};
const list=$('#results'),query=$('#query'),filters=$('#filters');
let filter=0;
function row(name,meta,fn){
  const el=add(list,name,()=>{dialog.close();fn();});
  const sub=document.createElement('span');sub.textContent=meta;el.append(sub);
}
function search(){
  list.replaceChildren();
  const text=query.value.trim();
  filters.firstElementChild.textContent=text?'全部':'分区';
  const matches=[];
  WorldData.forEach((d,id)=>{
    if(id&&filter<=0&&text===d.name&&!d.points.some(p=>p[0]===text)){
      matches.push({name:d.name,group:d.name,id,score:0});
    }
    for(const [name,,,region,parent] of d.points){
      const group=id?d.name:Atlas.areas[region][0];
      if(filter && (filter===-1?!id:id||region!==filter))continue;
      if(text){
        if(![name,parent,group].some(s=>s.includes(text)))continue;
      }else if(!filter&&(id||parent))continue;
      const score=text?(text===name?0:name.includes(text)?1:2):0;
      matches.push({name,group,parent,id,score});
    }
  });
  for(const {name,parent,group,id} of matches.sort((a,b)=>a.score-b.score)){
    const openLayer=id&&name===WorldData[id].name;
    row(name,openLayer?'全景':parent&&parent!==group?group+' · '+parent:group,()=>display(id,openLayer?undefined:name));
  }
  $('header h2').textContent=(text||filter?'地点':'地表分区')+' · '+matches.length;
  if(!list.childElementCount)list.textContent='没有找到该地名，请尝试更短的关键词。';
  list.scrollTop=0;
}
for(const n of [0,...keys,-1]){
  const el=add(filters,n===0?'分区':n===-1?'独立地图':Atlas.areas[n][0],()=>{
    filter=n;
    for(const btn of filters.children)btn.setAttribute('aria-pressed',String(el===btn));
    search();
  });
}
function sheet(type){
  list.replaceChildren();filters.hidden=query.hidden=type!=='search';
  $('header h2').textContent={maps:'地图目录',search:'查找地点',help:'阅图指南',export:'导出模型'}[type];
  if(type==='search'){query.value='';filters.firstElementChild.click();}
  else if(type==='maps')WorldData.forEach((d,i)=>row(i?d.name:'提瓦特大陆',(i===model.id?'当前 · ':'')+d.points.length+' 地名',()=>display(i)));
  else if(type==='help'){
    list.innerHTML='<p><b>浏览地形</b><br>拖动平移，滚轮或双指缩放。右键或按住 Shift 拖动可旋转和倾斜，触屏可双指扭转或上下滑动。</p><p><b>查找地名</b><br>按 / 搜索全部地图。点地名或底栏可查看近景，Home 回到全景，L 隐藏标注。点罗盘切换正北俯视。</p><p><b>关于图志</b><br>非官方静态体素二创。位置参考 7.3.0 公开地图快照，地貌和建筑按观赏比例重构，不能用作精确导航。六张独立地图可在右上角切换。</p>';
  }else{
    list.innerHTML='<p>将「'+WorldData[model.id].name+'」完整保存为静态 GLB 模型，包含 '+model.blocks.length.toLocaleString()+' 个方块，不含界面和地名。可在 Blender 中导入。</p>';
    row('保存 GLB','本层完整模型',()=>{
      const file=new Blob([glb(model)],{type:'model/gltf-binary'});
      download(file,WorldData[model.id].name+'.glb');
    });
    row('保存 PNG','当前角度 · 无标注',()=>canvas.toBlob(blob=>download(blob,(selected?.name||WorldData[model.id].name)+'.png')));
  }
  dialog.showModal();if(type==='search')query.focus();
}
function download(blob,name){
  const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
query.oninput=search;
query.onkeydown=e=>{
  if(!e.isComposing&&e.key==='Enter'){e.preventDefault();list.querySelector('button')?.click();}
};
for(const type of ['maps','search','help','export'])$('#'+type).onclick=()=>sheet(type);
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{
  const r=dialog.getBoundingClientRect();
  if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
};
window.onresize=()=>{view.resize();annotate();};
window.onkeydown=e=>{
  if(dialog.open||e.metaKey||e.ctrlKey||e.altKey)return;
  const action={'/':'search',l:'labels',Home:'home',Escape:'home','+':'plus','=':'plus','-':'minus','?':'help'}[e.key];
  if(action){e.preventDefault();$('#'+action).click();}
};
display(0);
