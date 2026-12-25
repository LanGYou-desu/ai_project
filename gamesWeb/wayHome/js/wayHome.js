'use strict';
(()=>{
 const C=Crossing,A=makeArchive(C,engines),$=id=>document.getElementById(id);
 const cards=[...document.querySelectorAll('.cover')],home=document.querySelector('main'),frame=document.querySelector('iframe');
 const dialog=$('paper'),inside=$('inside');
 let book=A.blank(),pending=null,blocked=false,selected=-1;
 const warn=msg=>{$('error').textContent=msg};
 function persist(){
  if(blocked)return;
  try{localStorage.setItem(A.key,JSON.stringify(book))}
  catch{warn('浏览器无法保存，请在返回后导出总存档。')}
 }
 try{
  const data=localStorage.getItem(A.key);
  if(data)book=A.unpack(book,JSON.parse(data))[0];
  else for(const [i,k] of A.legacy.entries()){
   const raw=localStorage.getItem(k);
   if(raw)try{book.routes[C.ids[i]]=A.verify(i,JSON.parse(raw))}catch{}
  }
  if(!data&&Object.keys(book.routes).length)persist();
 }catch{blocked=true;warn('本地档案暂时无法读取，已暂停自动写入。请导入备份或导出当前进度。')}
 window.wayHomeStore={
  getItem(k){
   const i=A.legacy.indexOf(k);
   return i===selected?JSON.stringify(book.routes[C.ids[i]])||null:null
  },
  setItem(k,raw){
   const i=A.legacy.indexOf(k);
   if(i<0||i!==selected)throw Error('路线未开启');
   book.routes[C.ids[i]]=A.verify(i,JSON.parse(raw));persist()
  }
 };
 const action=(cmd,text,i='',type='action',off=false)=>'<button data-action="'+cmd+'" data-k="'+i+'" class="'+type+'" '+(off?'disabled':'')+'>'+text+'</button>';
 function render(){
  const paths=A.paths(book);
  let count=0;
  cards.forEach((button,i)=>{
   const n=paths[i].length;
   if(n===8)count++;
   button.querySelector('strong').textContent=book.routes[C.ids[i]]?'继续路线':'开启路线';
   button.querySelector('progress').value=n;
   button.querySelector('.progress span').textContent=n===8?'已完结':n+' / 8'
  });
  const a=A.active(book);
  $('gather').innerHTML='<div><small>共同终章　'+count+' / 4</small><b>借来的十分钟</b></div><div class="badges">'+C.pieces.map((x,i)=>'<span class="'+(paths[i].length===8?'found':'')+'">'+x+'</span>').join('')+'</div><div>'+(a?(a.state.ending!=null?'回看结局':a.state.step||a.state.marks.length?'继续终章':'进入终章'):'查看信物')+'　→</div>';
 }
 function show(){
  selected=C.ids.indexOf(location.hash.slice(1));const on=selected>=0;
  dialog.close();home.hidden=on;$('desk').hidden=!on;
  frame.srcdoc=on?new TextDecoder().decode(Uint8Array.from(atob($(C.ids[selected]).textContent),v=>v.charCodeAt(0))):'';
  if(!on)render();
 }
 function page(i,label,title,html){
  const src=cards[i].querySelector('img').src;
  inside.innerHTML='<div class="photo" style="background-image:linear-gradient(20deg,#092132de,transparent 75%),url('+src+')">'+action('close','×','','')+'<small>'+label+'</small><h2>'+title+'</h2></div><div class="body">'+html+'</div>';
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0
 }
 const pieces=()=>A.paths(book).map((p,i)=>'<div class="item"><b>'+C.pieces[i]+'</b>　'+C.names[i]+' · '+(p.length===8?C.ends[i][C.outcome(p)]+'<small>'+C.fragments[i]+'</small>':p.length+'/8 章')+'</div>').join('');
 function archive(){
  page(0,'归途 · 存档管理','旅行档案','<p>四条路线、全部决定和共同终章一起自动保存。换设备或移动游戏前请导出总存档。</p>'+pieces()+'<div class="row">'+action('export','导出总存档')+action('import','导入总存档或旧单篇','','')+'</div><small>路线内的存档菜单仅管理该路线。</small>')
 }
 function guide(){
  page(2,'序章 · 风栖站','失物招领','<p>七年前的暴雨夜，风栖站的钟从 21:17 一下跳到了 21:27。有人说火车倒着开过桥，有人说海上升起七盏灯。只有陆叔记得，那晚车上还坐着一个带着钟舌的女孩。</p><p>今天，他在行李房捡到一张车票。正面只有半个月牙，背面写着一句话。</p><p class="tip">“等你们都平安到家，能不能也来接我一次？”</p><p>在四条路线的章节栏查看任务。每条路线任意达成一个结局，就能找回一件信物，拼出最后十分钟。</p>'+action('close','回到车站'))
 }
 function final(){
  const a=A.active(book);
  if(!a)return page(3,'共同终章 · 信物册','借来的十分钟','<p>找齐四件信物后，这张票才能带你回到七年前。各线结局会改变重逢时的人物来信和沿途线索。</p>'+pieces()+'<div class="row">'+action('close','继续旅程')+action('save','导入已有进度','','')+'</div>');
  const {state:s,scenes,choices}=a;
  if(s.ending!==null){
   const end=C.resolution(choices,s.ending);
   return page(s.ending?2:0,'归途 · 全篇完',end.title,'<p>'+end.text+'</p>'+end.letters.map(x=>'<p class="item">'+x+'</p>').join('')+'<div class="row">'+action('close','返回车站')+action('askReplay','重玩共同终章','','')+'</div>')
  }
  if(s.step===4){
   return page(0,'风栖站 · 21:27','最后一张底片','<p>站钟往前走了一格。十二个人往两边挪了挪，空出一个位置。弥灯有些犹豫，她的师父还在雪城，隔着车窗冲她摆手。</p><p>绫的相机里只剩最后一张底片。林青把车门打开，说今晚还来得及多开一站。</p><div class="keys">'+action('end','请师父来站台',0)+action('end','全班坐车去雪城',1)+'</div>')
  }
  const c=scenes[s.step],solved=C.solved(scenes,s);
  let body='<p>'+c.body+'</p>';
  if(solved)body+='<p class="tip">'+c.answer+'</p>'+action('next',s.step===3?'把车票递给她':'继续　→');
  else{
   body+='<p class="tip">'+c.hint+'</p>';
   if(s.step===2){
    body+='<div class="water">'+Array.from({length:16},(_,i)=>action('mark',s.marks.includes(i)?C.distance(i,c.solution[0]):'＋',i,'',s.marks.includes(i))).join('')+'</div>';
   }else{
    body+='<div class="slots">'+c.solution.map((_,i)=>'<b>'+(c.labels[s.marks[i]]||'·')+'</b>').join('')+'</div><div class="keys">'+c.labels.map((v,i)=>action('mark',v,i,'action',s.step!==3&&s.marks.includes(i))).join('')+'</div>'
   }
   body+='<div id="mistake" role="status"></div>';
   if(s.marks.length)body+=action('clear','重置本步','','')
  }
  page(c.i,'终章　'+(s.step+1)+' / 4　·　'+c.place,c.title,body)
 }
 $('input').onchange=async()=>{
  const f=$('input').files[0];$('input').value='';if(!f)return;
  try{
   if(f.size>2000000)throw Error();
   const [next,desc]=A.unpack(book,JSON.parse(await f.text()));
   pending=next;
   page(2,'档案管理','确认载入','<p>将覆盖'+desc+'。此操作无法撤销。</p><div class="row">'+action('save','取消','','')+action('confirm','确认载入')+'</div>')
  }catch{pending=null;page(2,'档案管理','无法载入','<p>需要有效的《归途》总存档或原版单篇 JSON。现有数据未更改。</p>'+action('save','返回'))}
 };
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b){if(e.target===dialog)dialog.close();return}
  if(b.dataset.route){location.hash=b.dataset.route;return}
  if(b.id==='back'){location.hash='';return}
  const cmd=b.dataset.action;
  switch(cmd){
   case 'save':return archive();
   case 'close':return dialog.close();
   case 'guide':return guide();
   case 'final':return final();
   case 'export':{
    const link=document.createElement('a');link.download='wayHome.json';link.href=URL.createObjectURL(new Blob([JSON.stringify(book)],{type:'application/json'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);return
   }
   case 'import':return $('input').click();
   case 'confirm':if(pending){book=pending;pending=null;blocked=false;warn('');persist();render();dialog.close()}return;
   case 'askReplay':return page(2,'归途','重新登车','<p>只重置本次共同终章，保留四条路线及信物。</p><div class="row">'+action('final','取消','','')+action('again','确认重玩')+'</div>');
   default:{
    const a=A.active(book);if(!a)return;
    const err=C.act(a.scenes,a.state,cmd,Number(b.dataset.k));
    if(err){$('mistake').textContent=err;return}
    book.journeys[a.sig]=a.state;persist();render();final()
   }
  }
 });
 window.addEventListener('hashchange',show);show()
})();
