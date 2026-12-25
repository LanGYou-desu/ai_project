'use strict';
function mountJournal(G,read,commit){
 const ribbon=document.getElementById('campaign'),panel=document.getElementById('journal');
 const {scenes,title,activity,epilogue,view,progress}=G.book;
 const action=G.act||G.move;
 let page='read',flash='',memory=0;
 const button=(text,cmd,key,style='')=>'<button data-story="'+cmd+'" data-value="'+key+'" class="'+style+'">'+text+'</button>';
 const text=(s,c)=>typeof c.text==='function'?c.text(s):c.text;
 const numeral=i=>'Ⅰ Ⅱ Ⅲ Ⅳ Ⅴ Ⅵ Ⅶ Ⅷ'.split(' ')[i];
 function update(){
  const s=read(),n=progress(s),c=scenes[n],ready=c?.ready(s),end=epilogue(s);
  const msg=c?(ready?'目标完成，决定下一步':c.target):end[0]+' · 可回看旅程';
  const extra=s.story.tray?.[1]<=s.day?' · 可收取':G.id==='emberSpire'?' · '+s.story.charge+'/6':s.story.ticket?' · 在途':'';
  ribbon.classList.toggle('complete',!!ready);
  ribbon.innerHTML=button('<span class="journal-seal">'+(c?numeral(n):'终')+'</span><strong>'+(c?c.title:end[0])+'</strong><span class="mission">'+msg+'</span><b>'+(ready?'做选择':c?'读故事':'终章')+' ›</b>','read',0,'chapterLink')+button(activity+extra,'work',0,'taskLink');
 }
 function show(){
  const s=read(),b=s.story,n=progress(s),index=page==='memory'?memory:n,c=scenes[index],end=epilogue(s),past=index<n;
  const head=page==='work'?activity:page==='log'?'旅程手记':c?c.title:end[0];
  const kicker=page==='work'||page==='log'?title:c?title+'　 /　'+numeral(index):title+'　 /　尾声';
  let html='<div class="letterhead">'+landscape(index)+'<div><small>'+kicker+'</small><h2>'+head+'</h2></div>'+button('×','exit',0,'dismiss')+'</div>';
  html+='<div class="journalNav">'+[['read',n===8?'尾声':'本章'],['work',activity],['log','手记 '+n+'/8']].map(([k,v])=>button(v,k,0,page===k?'picked':'')).join('')+'</div>';
  html+='<section class="pages">'+(flash?'<div role="status" class="receipt">'+flash+'</div>':'');
  if(page==='work')html+=view(s);
  else if(page==='log'){
   html+='<p>每次决定都会写进手记，八次选择共同决定结局。回看不会改变进度。</p>';
   html+=scenes.map((h,j)=>'<div class="journal-entry"><div><b>'+numeral(j)+'　'+(j<=n?h.title:'尚未抵达')+'</b>'+(j<n?'<small>'+h.choices[b.path[j]][0]+'</small>':'')+'</div>'+(j<n?button('回看','memory',j):j===n?button('继续','read',0):'')+'</div>').join('');
   if(n===8)html+=button('结局 · '+end[0],'read',0);
  }else if(c){
   html+='<h3>'+c.role+'</h3><p class="prose">'+text(s,c)+'</p>';
   if(past){
    const choice=c.choices[b.path[index]];
    html+='<blockquote>'+choice[0]+'<br>'+G.book.replies[index][b.path[index]]+'<br><small>'+choice[1]+'</small>'+'</blockquote>'+button('返回手记','log',0)
   }else if(!c.ready(s)){
    html+='<div class="keepsake"><strong>本章目标</strong><p>'+c.target+'</p><small>'+G.book.measure(s)+'</small></div><div class="journalFoot">'+button('回到游戏','exit',0)+button('打开'+activity,'work',0,'accent')+'</div>'
   }else{
    html+='<small>目标已达成 · 选择后立即保存</small>'+c.choices.map(([v,note],j)=>button('<strong>'+v+'</strong><small>'+note+'</small>','choose',j,'decision')).join('')
   }
  }else html+='<h3>终章 · '+end[0]+'</h3><p class="prose">'+end[1]+'</p><blockquote>已找回这条路线的信物。返回归途查看信物，四件集齐后可进入共同终章。</blockquote><div class="journalFoot">'+button('回看旅程','log',0)+button('继续游玩','exit',0,'accent')+'</div>';
  panel.innerHTML=html+'</section>';
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
 }
 function click(e){
  if(e.target===panel){panel.close();return}
  const el=e.target.closest('[data-story]');if(!el||el.disabled)return;
  const cmd=el.dataset.story,v=Number(el.dataset.value);
  if(cmd==='exit'){panel.close();return}
  flash='';
  if(['read','work','log','memory'].includes(cmd)){
   memory=v;page=cmd
  }else{
   try{
    const next=JSON.parse(JSON.stringify(read()));
    flash=action(next,'story',[cmd,v])||'';
    G.book.verify(next);commit(next);
    if(cmd==='rune'){panel.close();return}
    if(cmd==='choose'){page='read';flash=G.book.replies[progress(next)-1][v]+'<small>'+flash+'</small>'}
   }catch(err){flash=err.message}
  }
  show()
 }
 ribbon.addEventListener('click',click);panel.addEventListener('click',click);
 return update
}
