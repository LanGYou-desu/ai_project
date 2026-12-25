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

const G=Game;
function card(i,k,pick=false){
 const [n,cost,desc,raw]=G.cards[i],type=raw;
 const hue=['shield','gem'].includes(type)?['#234768','#97d9ff']:['sun','heart'].includes(type)?['#77312e','#ffab59']:['sword'].includes(type)?['#633643','#ffae96']:['#46406f','#c3b6ff'];
 return '<button class="card" style="--hue:'+hue[0]+';--lit:'+hue[1]+'" data-do="'+(pick?'pick':'card')+'" data-v="'+k+'" '+(!pick&&cost>s.energy?'disabled':'')+'><b class="cost">'+cost+'</b><span class="seal">'+icon(type,37)+'</span><b class="name">'+n+'</b><small>'+desc+'</small></button>'
}
function hp(n,x,y,hint){return '<div class="hp"><b>'+n+'<em>'+x+' / '+y+'</em></b><span><i style="width:'+x/y*100+'%"></i></span><small>'+hint+'</small></div>'}
const refreshJournal=mountJournal(Game,()=>s,next=>{s=next;save();render()});
function render(){
 refreshJournal();
 $('stats').innerHTML=stat('star','第 '+s.floor+' 层','最高击破 '+s.best)+stat('gem',s.embers,'余烬')+stat('sword',s.wins,'累计胜场');
 $('trail').innerHTML='<b>'+['落日城垣','紫雾回廊','寒星圣所','熔火王座'][Math.floor((s.floor-1)/5)%4]+' · '+(Math.floor((s.floor-1)/20)+1)+' 周目</b><div class="path">'+Array.from({length:5},(_,i)=>'<i class="'+(i===(s.floor-1)%5?'now':'')+'"></i>').join('')+'</div><div class="actions">'+btn('牌组 '+s.deck.length,'deck')+btn('遗物 '+s.relics.length,'relics')+btn('营火','camp')+'</div>';
 Spire.paint(s);
 $('health').innerHTML=hp('守火人',s.hp,G.max(s),'护甲 '+s.armor+'　力量 '+s.power)+hp(G.foes[s.foe],s.enemy,s.enemyMax,(s.enemy?G.intent(s).title:'已击破')+(s.burn?' · 灼烧 '+s.burn:'')+(s.vuln?' · 易伤 '+s.vuln:''));
 let bar='',hand='';
 if(s.stage==='fight'){
  bar='<div class="actions"><strong>'+icon('bolt',23)+s.energy+' 能量</strong><span>第 '+s.turn+' 回合</span></div><div class="actions"><small>抽牌堆 '+s.pile.length+'　弃牌堆 '+s.discard.length+'</small>'+btn('结束回合 '+icon('go'),'end','','primary')+'</div>';
  hand=s.hand.map((v,i)=>card(v,i)).join('')||'<p>手牌已用完，结束回合重新抽取。</p>'
 }else if(s.stage==='fallen'){
  bar='<h2>营火 · 第 '+s.runs+' 次远征</h2>'+btn('再次出发','again','','primary');
  hand='<div class="result">余烬与永久强化会保留。点击下方项目强化下一次远征。</div>'+G.perks.map((n,i)=>btn('<b>'+n+' '+s.lv[i]+'</b><small>'+['力量 +1','每回合护甲 +2','生命上限 +8','第一回合能量 +1'][i]+'</small>'+(s.lv[i]===G.caps[i]?'已满级':G.price(s,i)+' 余烬'),'forge',i,'card',s.lv[i]===G.caps[i]||s.embers<G.price(s,i))).join('')
 }else{
  const relic=s.stage==='relic';
  bar='<b class="badge">'+(relic?'挑选一件遗物':'选择一张新牌')+'</b><div class="actions">'+btn('休整 +18','rest')+btn('移除一张牌','remove','','',s.deck.length<=6)+'</div>';
  hand=s.options.map(i=>relic?btn(icon('gem',34)+'<b>'+G.relics[i]+'</b><small>'+G.effects[i]+'</small>','pick',i,'card'):card(i,i,true)).join('')
 }
 $('bar').innerHTML=bar;$('hand').innerHTML=hand;
 document.querySelectorAll('button.card:not([style])').forEach(el=>{el.style.setProperty('--lit','#b58052');el.style.setProperty('--hue','#5f3b30')})
}
function handle(cmd,v){
 if(cmd==='help')return popup('攀塔手册','<p>点击手牌出招，左上角是能量花费。敌人血条下显示本回合行动。结束回合时先结算灼烧，再由敌方行动。剩余手牌弃掉，下回合重抽，牌堆用完后洗回弃牌。</p><p>护甲只挡本回合伤害。力量增加每一击伤害，易伤使伤害乘 1.5。灼烧逐回合减 1。每击败一名敌人恢复 4 生命并获得余烬。</p><p>战后可选择新牌、休整或精简牌组。每 5 层遇到守王，20 层进入下一周目。倒下或主动撤离后，可在营火永久强化。牌组和遗物仅当次有效。</p>');
 if(cmd==='deck'||cmd==='remove'){
  const drop=cmd==='remove';
  return popup(drop?'移除后直接进入下一层':'牌组 · 已收录 '+s.known.length+' / 16',s.deck.map((i,j)=>row('<b>'+G.cards[i][0]+'</b><small>'+G.cards[i][2]+'</small>',drop?btn('移除','trim',j):G.cards[i][1]+' 能量')).join(''))
 }
 if(cmd==='relics')return popup('遗物陈列',G.relics.map((n,i)=>row(n+'<small>'+G.effects[i]+'</small>',s.relics.includes(i)?'已持有':'未获得')).join(''));
 if(cmd==='camp')return popup('营火 · 累计 '+s.runs+' 次远征',G.perks.map((n,i)=>row(n,'等级 '+s.lv[i]+' / '+G.caps[i])).join('')+(s.stage!=='fallen'?'<p>撤离后保留余烬和永久强化，本次牌组、遗物和塔层将重置。</p>'+btn('确认撤离并强化','retire','','primary'):'已回到营火'));
 $('dialog').close();
 if(cmd!=='restore'&&!play(cmd,v))return;render();
 if(cmd==='card'||cmd==='end')$('battle').animate([{filter:'brightness(1.23)'},{filter:'none'}],{duration:180})
}
$('brand').insertAdjacentHTML("afterbegin",icon("sword"));init();
