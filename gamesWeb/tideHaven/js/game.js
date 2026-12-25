'use strict';
const $=id=>document.getElementById(id),canvas=$('ocean'),ui=$('ui'),dialog=$('dialog');
const storeName='tideHaven.v1',types=['home','farm','yard','dock','mill'];
let view,s,ops=[],free=false,night=false,photo=false,selected=-1,tool='',timer,drag=null,storage=true;
const names={wood:'木料',food:'食物',charge:'电量',beds:'床位',pop:'居民'};
const num=n=>('0'+n).slice(-2),plus=n=>n>0?'+'+n:String(n);
const btn=(cmd,label,css='',off=false,title='')=>'<button data-cmd="'+cmd+'" class="'+css+'" '+(off?'disabled ':'')+(title?'title="'+title+'" aria-label="'+title+'"':'')+'>'+label+'</button>';
const icon=(cmd,title,id=cmd,off=false)=>btn(cmd,art(id),'icon',off,title);
const action=(cmd,title,off=false)=>btn(cmd,title+art('next'),'primary',off);
const steps=(a,n)=>'<div class="steps">'+Array.from({length:n},(_,i)=>'<i class="'+(i<a?'filled':'')+'"></i>').join('')+'</div>';
const chip=(k,v)=>'<span class="chip">'+art(k)+v+'</span>';
function say(text='',duration=3000){
 clearTimeout(timer);$('notice').textContent=text;
 if(text)timer=setTimeout(()=>$('notice').textContent='',duration)
}
function save(){
 try{
  localStorage.setItem(storeName+(free?'.free':'.story'),JSON.stringify(ops));
  localStorage.setItem(storeName+'.mode',free?'free':'story')
 }catch{storage=false;say('存档写入失败，进度仅在当前页面保留。')}
}
function restore(sandbox){
 free=sandbox;
 try{
  ops=JSON.parse(localStorage.getItem(storeName+(free?'.free':'.story'))||'[]');
  s=Haven.replay(ops,free)
 }catch{
  storage=false;ops=[];s=Haven.create(free);say('没有可用的存档，已载入初始岛屿。')
 }
 selected=-1;tool='';photo=false;night=s.end>=0;view.reset();render();
 if(s.letter!==-1)letter();else if(s.end!==-1)ending()
}
function sheet(title,html,buttons='',subtitle='TIDE HAVEN',required=false){
 say();dialog.dataset.required=required?'1':'0';
 dialog.innerHTML=(required?'':icon('close','关闭'))+'<small>'+subtitle+'</small><h2>'+title+'</h2>'+html+(buttons?'<div class="buttons">'+buttons+'</div>':'');
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0
}
function header(r){
 const logo='<div class="brand"><svg viewBox="0 0 60 60" aria-hidden="true"><path d="M25 40L28 20H39L42 40M22 20H44M27 19V12L33 7L39 12V19M33 7V3M19 13L5 8M46 14L57 9M6 41Q12 34 21 40T37 40T54 40M9 50Q16 44 23 49T39 49T51 49"/><path d="M30 28H39" stroke="#ffcf6d" stroke-width="5"/></svg><div>潮汐镇<small>TIDE HAVEN</small></div></div>';
 const bar=[['pop',s.pop,r.beds],['wood',s.wood,r.wood],['food',s.food,r.food-r.need],['charge',s.charge,r.charge]].map(([k,v,n])=>
  btn('ledger',art(k)+'<span><em>'+(free&&k==='pop'?'床位':names[k])+'</em><b>'+(free?(k==='pop'?r.beds:'∞'):v)+'</b></span><i class="'+(n<0?'bad':'')+'">'+(free?'':k==='pop'?'/ '+n:plus(n))+'</i>','stat',false,'查看'+names[k]+'明细')).join('');
 return '<header>'+logo+'<div class="resources">'+bar+'</div><nav>'+icon('journal','航海日志','book')+icon('photo','明信片模式','camera')+icon('menu','菜单与玩法')+'</nav></header>'
}
function mission(r){
 const lv=s.board[Haven.tower].lv;
 if(free)return '<section class="panel sandbox"><small>FREE BUILD</small><h2>自由建岛</h2><p>不受资源和天数限制。点击建筑可以升级或拆除。</p>'+btn('switch','回到故事','plain')+'</section>';
 const d=Math.ceil(s.day/3)*3;
 return '<section class="panel mission"><div class="day"><span>'+art(r.storm?'storm':'sun')+(r.storm?'风暴':'晴朗')+'</span>第 <b>'+num(s.day)+'</b> 天 <em>/ 18</em></div>'+
 '<div class="brief"><small>主线任务</small><h2>等一盏归航灯</h2><p>在第 18 天结束前，修好灯塔，接回至少 30 位居民。</p></div>'+
 btn('tower','<span>修复灯塔</span><b>'+lv+' / 3</b>'+steps(lv,3),'goal')+
 btn('ledger','<span>安置居民</span><b>'+s.pop+' / 30</b><div class="track"><i style="width:'+Math.min(100,s.pop/30*100)+'%"></i></div>','goal')+
 '<div class="sail">'+art('ship')+'<span>'+(s.end>=0?'最后一班船已抵达':s.waiting?'码头等候 '+s.waiting+' 人':(d===s.day?'今晚':(d-s.day)+' 天后')+'抵达 '+Haven.arrivals[d/3-1]+' 人')+'</span></div>'+
 (r.storm?'<p class="warn">风暴停航，渔港减产。</p>':Haven.storms.includes(s.day+1)?'<p class="warn">明日有风暴，请留足食物。</p>':'')+'</section>'
}
function changes(q,r){
 if(q.error)return '<p class="warn">'+q.error+'</p>';
 const diffs=['beds','wood','food','charge'].filter(k=>q.after[k]!==r[k]).map(k=>names[k]+(k==='beds'?'':' / 日')+' '+plus(q.after[k]-r[k]));
 return '<div class="impact">'+(diffs.join('　')||'灯塔修复进度 +1')+'</div>'
}
function inspector(r){
 const site=Haven.sites[selected],b=s.board[selected],name=site?(site.ridge?'高地':'草地')+(site.coast?' · 海岸':'')+(site.grove&&!b?' · 树林':''):'';
 let html=icon('cancel','收起','close');
 if(!site){
  const lot=Haven.lots[tool];
  html+='<small>建造指南</small><h2>'+lot.name+'</h2><p>'+lot.desc+'</p><strong>'+(s.wood<lot.cost&&!s.free?'木料不足，还差 '+(lot.cost-s.wood)+' 块。':'选择岛上标有 ＋ 的空地')+'</strong>'
 }else if(!b&&!tool){
  html+='<small>地块 '+num(selected+1)+'</small><h2>'+name+'</h2><p>'+(site.grove?'保留树林可为相邻木工坊增产。':'选择下方建筑，预览施工效果。')+'</p>'+
  (s.acted?'<p class="warn">今天已经施工。</p>':'<strong>从下方选择建筑</strong>')
 }else{
  const type=b?b.type:tool,lot=Haven.lots[type],q=Haven.quote(s,selected,b?'upgrade':type);
  const tower=type==='tower',max=b&&b.lv===(tower?3:2);
  html+='<small>'+name+'　'+num(selected+1)+'</small><h2>'+lot.name+(b?' <em>Lv. '+b.lv+'</em>':'')+'</h2>'+
  '<p>'+(b&&!max?lot.up:lot.desc)+'</p>';
  if(!max){
   html+=changes(q,r);
   const cost=free?'':chip('wood',tower?12:b?lot.cost+2:lot.cost)+(tower?chip('charge',8):'');
   html+=btn('build',(b?tower?'修复':'升级':'建造')+cost,'primary',!!q.error)
  }else html+='<strong>已达到最高等级</strong>';
  if(free&&b&&!tower)html+=btn('remove','拆除建筑','plain')
 }
 return '<section class="panel focus">'+html+'</section>'
}
function toolbar(){
 const items=types.map(k=>btn('select '+k,art(k)+'<div>'+Haven.lots[k].name+(free?'':'<small>'+art('wood')+Haven.lots[k].cost+'</small>')+'</div>',
  'tile'+(tool===k?' active':''),s.acted||s.end!==-1,Haven.lots[k].name)).join('');
 const day=s.end!==-1?btn('ending','查看结局'+art('next'),'finish'):free?btn('menu','自由建岛'+art('menu'),'finish'):
 btn('day','<span>'+(s.day===18?'迎接终夜':'结束今天')+'<small>'+(s.acted?'今日已施工':'休整额外得 3 木料')+'</small></span>'+art('next'),'finish');
 return '<footer><div class="tray">'+items+'</div>'+day+'</footer>'
}
function render(){
 document.body.className=photo?'photo':'';
 view.sync(s,selected,tool,photo?'photo':'game',night);
 const r=Haven.report(s);
 if(photo){
  ui.innerHTML='<div class="postcard">'+icon('night',night?'切换日景':'切换夜景',night?'sun':'moon')+btn('download',art('download')+' 保存明信片','secondary')+icon('photo','退出观景','close')+'</div>';
  return
 }
 ui.innerHTML=header(r)+(selected<0&&!tool?mission(r):inspector(r))+
  '<div class="camera">'+icon('undo','撤回上一步','undo',!ops.length)+icon('top','俯视地块','top')+icon('center','恢复视角','center')+icon('plus','拉近')+icon('minus','拉远')+'</div>'+
  '<div class="tip">拖动旋转　·　滚轮缩放</div>'+toolbar()
}
function chooseSite(id){
 if(photo)return;
 if(s.end!==-1){ending();return}
 if(id===-1){selected=-1;render();return}
 selected=id;
 if(s.board[id])tool='';
 render()
}
function build(remove=false){
 const op=remove?'remove':s.board[selected]?'upgrade':tool,id=selected;
 const error=Haven.build(s,id,op);
 if(error){say(error);return}
 ops.push(['build',id,op]);selected=-1;tool='';save();render();
 say(remove?'已拆除':Haven.lots[s.board[id].type].name+(op==='upgrade'?'已升级':'已建成'))
}
function letter(){
 const note=Haven.letters[s.letter];
 sheet(note.title,'<p>'+note.text+'</p><div class="balance">'+chip('wood',s.wood)+chip('food',s.food)+chip('charge',s.charge)+'</div>'+
  note.choices.map(([name,desc,changes],i)=>btn('choose '+i,name+'<span>'+desc+'</span>','option',!Haven.afford(s,changes))).join(''),
  '', '海岛来信　/　第 '+s.day+' 天',true)
}
function ending(){
 const [title,text]=Haven.endings[s.end];
 sheet(title,'<p>'+text+'</p><div class="balance">灯塔 '+s.board[Haven.tower].lv+' 级　·　安置 '+s.pop+' 人　·　缺粮 '+s.starved+' 天</div>'+
  '<p class="note">'+(s.end===2?'镇上每一户都亮起了灯。':'三级灯塔与 30 位居民可守住小镇。接回 40 人并保有 10 份食物和 8 格电，可达成圆满结局。')+'</p>',
  action('photo','拍一张明信片')+btn('restart','重新开始','secondary'),'第 18 天　/　结局 '+num(s.end+1))
}
function advance(){
 const info=Haven.advance(s);
 if(!info)return;
 ops.push(['day']);save();selected=-1;tool='';if(s.end!==-1)night=true;render();
 if(s.end>=0)ending();
 else if(s.letter>=0)letter();
 else say([info.arrivals?'渡船送来 '+info.arrivals+' 人':'',info.displace?info.displace+' 人因缺粮回到码头':'',info.bonus?'休整额外获得 3 木料':''].filter(Boolean).join('　')||'新的一天开始了')
}
function ledger(){
 const r=Haven.report(s);
 const line=(a,b)=>'<div class="line"><span>'+a+'</span><b>'+b+'</b></div>';
 sheet('小镇账本',line('已安置 / 总床位',s.pop+' / '+r.beds)+line('在码头等候',s.waiting+' 人')+
 line('每日木料','+'+r.wood)+line('今日产粮 / 消耗',r.food+' / '+r.need)+line('今日净食物',plus(r.food-r.need))+line('每日蓄电','+'+r.charge)+
 '<p class="note">每 3 位居民消耗 1 份食物，不足 3 人也算 1 份。每缺 1 份，就有 2 人暂回码头。床位和食物恢复后会重新入住。每天不施工，可额外获得 3 块木料。</p>',
 action('close','回到小镇'),'今日收支　/　DAY '+num(s.day))
}
function journal(){
 const answers=ops.filter(o=>o[0]==='choice');
 sheet('航海日志','<p>十八天后，秋季的最后一班渡船将驶过雾海。那时，镇上的灯塔必须重新亮起来。</p>'+
  Haven.letters.map((e,i)=>'<div class="log"><small>第 '+e.day+' 天</small><b>'+(answers[i]?e.title:'等待来信')+'</b>'+(answers[i]?'<p>'+e.text+'</p><strong>你选择了「'+e.choices[answers[i][1]][0]+'」</strong>':'')+'</div>').join(''),
  action('close','合上日志'),'归航计划　/　'+answers.length+' OF 6')
}
function menu(){
 sheet('小镇手册','<p>先选下方建筑，再点岛上的空地确认施工。点击已有建筑可升级。拖动岛屿旋转，滚轮或 ＋ / − 调整远近。地块被挡住时可切换俯视。</p>'+
 '<p>故事模式每天可以施工一次。每三天有渡船靠岸。第 5、10、15、18 天有风暴，普通渔港停产。</p><p>第 18 天结算时，修好三级灯塔并安置至少 30 人。安置全部 40 人、食物至少 10 份且电量至少 8 格，可达成圆满结局。</p>'+
 '<div class="note">'+(storage?'故事与自由建岛各自保存，可随时切换。':'浏览器存储不可用，关闭页面或切换模式后可能丢失进度。')+'</div>',
 action('switch',free?'回到故事':'自由建岛')+btn('restart','重置当前岛','secondary'),'TIDE HAVEN　/　指南')
}
function command(value){
 const [cmd,arg]=value.split(' ');
 if(dialog.open)dialog.close();
 say();
 switch(cmd){
  case 'select':
   tool=tool===arg?'':arg;
   if(s.board[selected])selected=-1;
   render();return;
  case 'build':build();return;
  case 'remove':build(true);return;
  case 'tower':chooseSite(Haven.tower);return;
  case 'cancel':selected=-1;tool='';render();return;
  case 'day':advance();return;
  case 'choose':
   if(Haven.decide(s,+arg)){ops.push(['choice',+arg]);save();render()}else letter();
   return;
  case 'undo':
   if(!ops.length)return;
   ops.pop();s=Haven.replay(ops,free);save();selected=-1;tool='';night=false;render();
   if(s.letter!==-1)letter();else say('已撤回上一步');
   return;
  case 'restart':
   sheet('重新开始？','<p>将清除当前'+(free?'自由岛屿':'故事')+'的建设记录，另一模式的进度会保留。</p>',
    action('new','确认重置')+btn('close','取消','secondary'));return;
  case 'new':
   ops=[];s=Haven.create(free);night=false;selected=-1;tool='';photo=false;save();view.reset();render();return;
  case 'switch':restore(!free);if(storage)save();return;
  case 'menu':menu();return;
  case 'journal':journal();return;
  case 'ledger':ledger();return;
  case 'ending':ending();return;
  case 'plus':view.scale(1.14);return;
  case 'minus':view.scale(1/1.14);return;
  case 'center':view.reset();return;
  case 'top':view.overhead();return;
  case 'night':night=!night;render();return;
  case 'photo':photo=!photo;selected=-1;tool='';view.reset();render();return;
  case 'download':{
   view.frame(performance.now()*.001);
   const a=document.createElement('a');a.download='tideHaven-'+(free?'island':num(s.day))+'.png';
   a.href=canvas.toDataURL('image/png');a.click();return
  }
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-cmd]');if(b&&!b.disabled)command(b.dataset.cmd)
});
dialog.addEventListener('cancel',e=>{if(dialog.dataset.required==='1')e.preventDefault()});
canvas.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;
 drag={x:e.clientX,y:e.clientY,d:0,id:e.pointerId};canvas.setPointerCapture(e.pointerId)
});
canvas.addEventListener('pointermove',e=>{
 if(!view)return;
 if(!drag){canvas.style.cursor=!photo&&view.hit(e.clientX,e.clientY)>=0?'pointer':'grab';return}
 if(drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.d+=Math.hypot(dx,dy);
 if(drag.d>4)view.orbit(dx*.006,dy*.005)
});
canvas.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(drag.d<=4)chooseSite(view.hit(e.clientX,e.clientY));drag=null
});
canvas.addEventListener('lostpointercapture',()=>drag=null);
canvas.addEventListener('wheel',e=>{e.preventDefault();view.scale(Math.exp(-e.deltaY*.001))},{passive:false});
document.addEventListener('keydown',e=>{
 if(!view||dialog.open||e.altKey||e.ctrlKey||e.metaKey)return;
 const k=e.key;
 if(k==='Escape')command(photo?'photo':tool||selected!==-1?'cancel':'menu');
 if(k==='ArrowLeft'||k==='ArrowRight')view.orbit(k==='ArrowLeft'?.13:-.13);
 if(k==='+'||k==='=')command('plus');if(k==='-')command('minus');
 if(photo||s.end!==-1)return;
 if(!s.acted&&/^[1-5]$/.test(k)&&!e.repeat)command('select '+types[+k-1]);
 if(k==='Tab')return;
 if(k.toLowerCase()==='z'&&!e.repeat)command('undo')
});
try{
 view=harbor(canvas);
 let sandbox=false;
 try{sandbox=localStorage.getItem(storeName+'.mode')==='free'}catch{storage=false}
 restore(sandbox);view.frame(0);$('loading').remove()
}catch(error){
 $('loading').textContent='无法载入小岛，请使用支持 WebGL 并开启硬件加速的新版 Edge 或 Chrome。';console.error(error)
}
