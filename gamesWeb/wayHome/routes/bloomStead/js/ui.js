'use strict';
const $=id=>document.getElementById(id);
const icon=(type,size=19)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+({
 help:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M9 9a3 3 0 1 1 4 3l-1 2m0 3v.2',save:'M3 3h14l4 4v14H3zM7 3v6h9V3M7 21v-7h10v7',close:'M5 5l14 14M19 5 5 19',go:'M3 12h17m-7-7 7 7-7 7',gem:'M2 9l5-6h10l5 6-10 12zM2 9h20M12 21 8 9l4-6 4 6z',coin:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M15 8H10a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8m4-10v12',star:'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',sun:'M18 12a6 6 0 1 0-12 0 6 6 0 1 0 12 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',leaf:'M4 17Q0 4 21 3q1 22-15 16m-3 3L16 9',sword:'M4 20l4-4m-4-4 8 8m-6-6L17 3l5-1-1 5-11 11',rail:'M6 2h12q2 0 2 3v11q0 2-2 2H6q-2 0-2-2V5q0-3 2-3M4 11h16m-8-9v9m-4 4h1m6 0h1M8 18l-4 4m12-4 4 4',book:'M12 5Q8 3 2 4v15q5-1 10 1 5-2 10-1V4q-6-1-10 1v15',bolt:'M14 1 4 14h7l-1 9 10-14h-7z',heart:'M12 21 3 12C-2 4 7-1 12 6c5-7 14-2 9 6Z',shield:'M12 2 3 6q0 12 9 16 9-4 9-16z',pin:'M12 22Q4 14 4 9a8 8 0 0 1 16 0q0 5-8 13M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
})[type]+'"/></svg>';
const btn=(txt,cmd,arg='',cls='',off=false)=>'<button class="'+cls+'" data-do="'+cmd+'" data-v="'+arg+'" '+(off?'disabled':'')+'>'+txt+'</button>';
const row=(a,b)=>'<div class="row"><div>'+a+'</div>'+b+'</div>';
const stat=(i,val,label)=>'<span class="stat">'+icon(i,22)+'<span><small>'+label+'</small><b>'+val+'</b></span></span>';
let s=Game.start(),writable=true,imported,timeout;
const key=Game.id+'.v1';
const store=window.parent!==window&&window.parent.wayHomeStore||localStorage;
try{const raw=store.getItem(key);if(raw)s=Game.load(JSON.parse(raw))}catch{writable=false}
function save(){if(writable)try{store.setItem(key,JSON.stringify(s))}catch{writable=false}}
function notify(t){
 clearTimeout(timeout);$('notice').textContent=t;$('notice').className='open';
 timeout=setTimeout(()=>$('notice').className='',2550)
}
function popup(title,html){
 $('dialog').innerHTML='<div class="top"><h2>'+title+'</h2>'+btn(icon('close'),'close')+'</div><section>'+html+'</section>';
 if(!$('dialog').open)$('dialog').showModal();
 $('dialog').scrollTop=0;
}
function play(cmd,v){
 try{
  const next=JSON.parse(JSON.stringify(s)),message=Game.move(next,cmd,v);
  s=next;save();if(message)notify(message);return true
 }catch(e){notify(e.message);return false}
}
function files(){
 popup('本地存档','<p>'+(writable?'这里管理本路线。要备份全部路线和共同终章，请返回归途，在存档管理里导出总存档。':'浏览器存储不可用或旧档未能读取，请导出进度。')+'</p><div class="actions">'+btn('导出存档','out')+btn('载入存档','in')+'</div><hr>'+btn('重新开始','reset','','muted'))
}
function init(){
 $('tools').innerHTML=btn(icon('help')+'<span>玩法</span>','help')+btn(icon('save')+'<span>存档</span>','files');
 $('file').onchange=async()=>{
  let f=$('file').files[0];if(!f)return;
  try{
   if(f.size>250000)throw Error();
   imported=Game.load(JSON.parse(await f.text()));
   popup('载入进度','<p>载入后将覆盖当前进度。</p>'+btn('确认载入','replace','','primary'))
  }catch{popup('无法载入','<p>该文件不是有效的本游戏存档，原进度已保留。</p>')}
  $('file').value=''
 };
 $('dialog').addEventListener('click',e=>{if(e.target===$('dialog'))$('dialog').close()});
 document.addEventListener('click',e=>{
  let el=e.target.closest('[data-do]');if(!el)return;
  let cmd=el.dataset.do,v=el.dataset.v;if(/^-?\d+$/.test(v))v=+v;
  switch(cmd){
   case 'files':files();break;
   case 'close':$('dialog').close();break;
   case 'out':{
    const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));link.download=Game.id+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);break
   }
   case 'in':$('file').click();break;
   case 'reset':imported=Game.start();popup('重新开始','<p>将重置本路线和对应信物，其他路线保留。确认重新开始吗？</p>'+btn('确认重开','replace','','primary'));break;
   case 'replace':s=imported;writable=true;save();$('dialog').close();handle('restore');break;
   default:handle(cmd,v)
  }
 });
 handle('restore');if(!writable)notify('自动保存不可用，请手动导出存档')
}

let tab=0,seed=0;
const G=Game,P=G.plants;
const refreshJournal=mountJournal(Game,()=>s,next=>{s=next;save();render()});
function render(){
 refreshJournal();
 $('stats').innerHTML=stat('sun','春夏秋冬'[G.season(s)]+' '+((s.day-1)%12+1)+' 日','第 '+Math.ceil(s.day/48)+' 年')+stat('leaf',G.weather(s),'天气')+stat('gem',s.water+' / '+(s.story.path[0]===0?4:3),'水壶')+stat('coin',s.cash,'花币');
 Garden.paint(s);
 $('plots').innerHTML=s.beds.map((b,i)=>{
  const [x,y]=Garden.pos(i),ripe=G.mature(s,i);
  return '<button data-do="plot" data-v="'+i+'" style="left:'+x/10+'%;top:'+y/7.6+'%"><span class="'+(ripe?'ok':'')+'">'+(i>=G.size(s)?'待开垦':!b?'＋ 播种':ripe?'采摘':(b[2]?'已浇水':(P[b[0]][3]-b[1])+' 格'))+'</span></button>'
 }).join('');
 $('strip').innerHTML=btn(icon('leaf')+'一键采摘 '+G.ready(s),'gather','','',!G.ready(s))+btn('种满空地','fill',seed,'',s.beds.slice(0,G.size(s)).every(Boolean))+btn('明天'+icon('go'),'day','','primary');
 $('tabs').innerHTML=['种植','育种','花铺','建设'].map((n,i)=>btn(n,'tab',i,i===tab?'on':'')).join('');
 const jobs=[0,1,2].map((i)=>{
  const j=G.demand(s,i);
  return row('<b>'+P[j.k][0]+' × '+j.qty+'</b><small>'+['山谷花店','镇上旅社','车站书摊'][i]+' · 持有 '+s.store[j.k]+'</small>',btn('交付 +'+j.pay,'order',i,'',s.store[j.k]<j.qty))
 }).join('');
 const hint='<div class="hint"><b>年度花展　'+s.annual+' / '+G.quota(s)+' 单</b><br>今年还剩 '+(48-(s.day-1)%48)+' 天。达标获得奖章和 500 花币。<br>累计奖章 '+s.medals+' 枚 · 已完成 '+s.orders+' 单</div>';
 const pane=$('content'),top=pane.scrollTop;
 if(tab===0)pane.innerHTML='<h2>种子篮</h2><small>选种后点空地播种，点幼苗浇水。</small><div class="seeds">'+P.map(([n,,,d],i)=>s.open[i]?btn('<canvas width="48" height="50" data-seed="'+i+'"></canvas><span><b>'+n+'</b><small>'+d+' 格 · '+(i%4===G.season(s)?'当季':'常规')+'</small></span>','seed',i,i===seed?'on':''):'').join('')+'</div><h3>今日花单</h3>'+jobs+'<div class="hint"><b>花田手记</b><br>种子可以反复使用。'+(G.weather(s)==='小雨'?'今天有雨，全田自动浇水。':'每天生长 1 格，浇水能额外生长 1 格。')+'当季花多收 1 枝。</div>';
 if(tab===1)pane.innerHTML='<h2>育种手册　'+s.open.reduce((a,b)=>a+b)+'/12</h2><p>两种亲本各需 4 枝，培育后永久获得种子。</p>'+P.slice(4).map(([n,,,,,a,b],j)=>row('<b>'+n+'</b><small>'+P[a][0]+' '+s.store[a]+'/4<br>'+P[b][0]+' '+s.store[b]+'/4</small>',s.open[j+4]?'已育成':btn('培育 '+(j+4)*18,'cross',j+4,'',s.store[a]<4||s.store[b]<4||s.cash<(j+4)*18))).join('');
 if(tab===2)pane.innerHTML='<h2>花束订单</h2>'+jobs+'<h3>鲜花库存</h3>'+P.map(([n,,,,p],i)=>s.open[i]?row(n+' × '+s.store[i]+'<small>累计采摘 '+s.picked[i]+' 枝</small>',btn('全卖 +'+p*s.store[i],'sell',i,'',!s.store[i])):'').join('')+hint;
 if(tab===3)pane.innerHTML='<h2>农场建设</h2>'+G.buildings.map((n,i)=>row('<b>'+n+' '+s.lv[i]+'/'+G.caps[i]+'</b><small>'+['每级增加两块地','每级每朵留田盛花每天产 2 币','每 3 / 2 / 1 天多长一格，满级增产','每级自动浇灌前 3 块地'][i]+'</small>',s.lv[i]===G.caps[i]?'已完成':btn('升级 '+G.cost(s,i),'build',i,'',s.cash<G.cost(s,i)))).join('')+hint;
 pane.scrollTop=top;document.querySelectorAll('[data-seed]').forEach(el=>Garden.sample(el,+el.dataset.seed))
}
function handle(cmd,v){
 if(cmd==='help')return popup('花田日历','<p>点盛花采摘，把鲜花交给订单或在花铺出售。种子免费，收割后可立刻播种。点「明天」推进时间。</p><p>每季 12 天，每年 48 天。每天自然生长一格，雨水、浇水和灌溉合计最多再加一格。作物不会枯萎。</p><p>每种亲本留四枝，能在育种页培育新品。建设蜂箱后，未采摘的盛花每天持续产生收益。集齐 12 种花后还可以挑战每年的花展。</p>');
 if(cmd==='restore'){seed=0;tab=0}
 else if(cmd==='tab'){tab=v;$('content').scrollTop=0}
 else if(cmd==='seed')seed=v;
 else if(cmd==='plot'&&v>=G.size(s)){tab=3;$('content').scrollTop=0}
 else if(!play(cmd==='plot'?'bed':cmd,cmd==='plot'?[v,seed]:v))return;
 render()
}
$('brand').insertAdjacentHTML("afterbegin",icon("leaf"));init();
