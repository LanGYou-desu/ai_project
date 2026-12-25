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
  s=next;save();if(Array.isArray(message))return message;if(message)notify(message);return true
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

const G=Game,label=i=>G.stops[i][2];
let tab=0,line=0,inspect=false,animation=0;
function station(p){
 const lines=s.lines.map((l,i)=>l.includes(p)?G.names[i]:'').filter(Boolean).join('、');
 const table=G.routes(s);
 popup(label(p)+'站 · 候车 '+s.wait[p].length+' 人','<p>'+(lines||'暂未接入线路')+'</p>'+[...new Set(s.wait[p])].map(q=>row('往 '+label(q)+' · '+s.wait[p].filter(k=>k===q).length+' 人',Number.isFinite(table[p][q])?table[p][q]+' 站':'暂不可达')).join('')+'<small>超过 '+G.limit(s)+' 人未能上车时，超出部分会在收班时离开。</small>')
}
const refreshJournal=mountJournal(Game,()=>s,next=>{s=next;save();render()});
function render(){
 refreshJournal();
 const n=G.count(s),q=G.focus(s),report=s.report;
 $('stats').innerHTML=stat('sun','第 '+s.day+' 天','运营日历')+stat('coin',s.cash,'建设金')+stat('rail',s.done,'累计客运')+stat('star',s.stars,'周奖章');
 City.paint(s,line);
 $('zone').innerHTML=icon('pin')+G.seasons[s.area]+' · '+n+' 站';
 $('mode').innerHTML=inspect?'客流模式 · 点站查看去向':'编辑 '+G.names[line]+' · 点站增删';
 $('stops').innerHTML=G.stops.slice(0,n).map(([x,y,t],p)=>{
  const r=s.lines.findIndex(l=>l.includes(p)),color=s.lines[line].includes(p)?G.colors[line]:r===-1?'#929b99':G.colors[r];
  return '<button data-do="station" data-v="'+p+'" style="left:'+x/10+'%;top:'+y/7.2+'%;--line:'+color+'"><span class="dot '+(s.wait[p].length>G.limit(s)?'warn':'')+'">'+G.queue(s,p)+'</span><span class="label">'+(q===p?'★ ':'')+t+'</span></button>'
 }).join('');
 $('controls').innerHTML='<div><b>候车 '+G.all(s)+' 人 · 每班 '+G.capacity(s)+' 座</b><small>'+(q>=0?label(q)+'站举办活动，客流集中':'今日每线运行 '+G.steps(s)+' 站')+'</small></div>'+btn('运行一天 '+icon('go'),'run','','primary');
 $('tabs').innerHTML=['调度','扩建','报表'].map((x,i)=>btn(x,'tab',i,tab===i?'on':'')).join('');
 let body='';
 if(tab===0){
  body='<h2>线路调度</h2><small>箭头指向行驶方向，末站自动接回首站。</small>'+G.names.slice(0,G.active(s)).map((x,i)=>'<button class="line '+(i===line?'on':'')+'" style="--line:'+G.colors[i]+'" data-do="line" data-v="'+i+'"><span class="badge">'+(i+1)+'</span><div><b>'+x+'</b><small>'+s.lines[i].length+' 站 · '+(s.lines[i].length<2?'等待连线':'从'+label(s.lines[i][s.pos[i]])+'发车')+'</small></div></button>').join('');
  body+='<div class="route">'+(s.lines[line].length?s.lines[line].map(label).join(' → ')+(s.lines[line].length>1?' ↻':''):'点击地图上的车站添加到线路')+'</div><div class="actions">'+btn('反向','reverse',line)+btn('清线','clear',line)+btn(inspect?'返回编辑':'查看客流','inspect')+'</div><hr><h3>上日运营</h3>'+(report?'<p>送达 '+report.delivered+' 人'+(report.served?' · 专票送达':'')+' · 流失 '+report.lost+' 人 · 收入 '+(report.earned+report.prize+(report.extra||0))+'</p>':'<p>首班车已就绪，点击「运行一天」发车。</p>')
 }else if(tab===1){
  body='<h2>基础设施</h2>'+G.stats.map((t,i)=>row('<b>'+t+' '+s.lv[i]+'/'+G.caps[i]+'</b><small>'+['每列增加 2 座','每日多行驶 1 站','各站增容 5 人'][i]+'</small>',s.lv[i]===G.caps[i]?'已满级':btn('升级 '+G.price(s,i),'build',i,'',s.cash<G.price(s,i)))).join('')+'<h3>城市拓展</h3>'+(s.area===4?'<p>全域已开放</p>':'<p>'+G.seasons[s.area+1]+' · 新增 3 站'+(s.area<3?'及一条线路':'')+'</p><small>累计客运 '+s.done+' / '+G.need(s)+' 人</small>'+btn('开通 '+G.expand(s),'expand','','primary',s.cash<G.expand(s)||s.done<G.need(s)))
 }else{
  const dist=G.routes(s);
  body='<h2>客流分析</h2><small>历史流失 '+s.lost+' 人 · 周纪录 '+s.record+' 人</small>'+(report?'<p>昨日各线乘车人次（含换乘）</p>'+G.names.slice(0,G.active(s)).map((x,i)=>row(x,report.uses[i])).join(''):'')+'<h3>各站候车</h3>'+s.wait.slice(0,n).map((w,i)=>row(label(i)+' · '+w.length+' 人<small>其中不可达 '+w.filter(q=>!Number.isFinite(dist[i][q])).length+' 人</small>',btn('详情','detail',i))).join('')
 }
 const panel=$('panel'),top=panel.scrollTop;
 panel.innerHTML=body+'<div class="week"><b>本周送达　'+s.week+' / '+G.goal(s)+'</b><progress max="'+G.goal(s)+'" value="'+s.week+'"></progress><small>第 '+Math.ceil(s.day/7)+' 周，剩余 '+(7-(s.day-1)%7)+' 天 · 达标奖励 '+(120*(s.area+1))+'</small></div>';panel.scrollTop=top
}
function handle(cmd,v){
 if(animation){
  cancelAnimationFrame(animation);animation=0;render();
  if(cmd==='skip')return
 }
 if(cmd==='help')return popup('行车指南','<p>两条线路已经接好，点「运行一天」让列车运行。站点数字是候车人数。选中线路，依次点击车站来添加或删除停靠点。编辑后从首站发车。</p><p>每条线是单向环线，2 到 7 站共用一列车。乘客只会上能缩短最少剩余站数的车，每移动一站就可以换乘。点「查看客流」再点站能查目的地。</p><p>候车超过站台容量的乘客会在收班时离开。每天有 12 建设金补贴，每送达一人另有收入。按周结算奖励。拓展城区会提高票价和当周目标，带来新站和新线路。</p>');
 if(cmd==='restore'){tab=line=0;inspect=false}
 if(cmd==='detail'||cmd==='station'&&inspect)return station(v);
 if(cmd==='tab'){tab=v;$('panel').scrollTop=0}
 if(cmd==='line'){line=v;inspect=false}
 if(cmd==='inspect')inspect=!inspect;
 if(cmd==='station'){if(!play('edit',[line,v]))return;tab=0}
 if(cmd==='clear')return popup('清空'+G.names[v],'保留所有车站与候车乘客。<hr>'+btn('确认清线','empty',v,'primary'));
 if(cmd==='empty'){$('dialog').close();play('clear',v)}
 if(['reverse','expand','build'].includes(cmd))play(cmd,v);
 if(cmd==='run'){
  const trace=play(cmd);
  if(!trace)return;
  const finish=()=>{animation=0;render();notify((s.report.served?'专票已送达 · ':'')+'送达 '+s.report.delivered+' 人 · 收入 '+(s.report.earned+s.report.prize+(s.report.extra||0))+(s.report.prize?' · 荣获周奖章':''))};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return finish();
  const start=performance.now();
  $('controls').innerHTML='<b>列车运行中</b>'+btn('跳过动画','skip');
  function tick(t){
   const f=Math.max(0,(t-start)/270);if(f>=trace.length)return finish();
   City.paint(s,line,trace[Math.floor(f)],f%1);animation=requestAnimationFrame(tick)
  }
  animation=requestAnimationFrame(tick);return
 }
 render()
}
$('brand').insertAdjacentHTML("afterbegin",icon("rail"));init();
