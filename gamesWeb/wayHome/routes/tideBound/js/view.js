'use strict';
(()=>{
const $=x=>document.getElementById(x),G=Tide;
const paths={
 wheel:'M12 1v22M1 12h22M4 4l16 16M4 20L20 4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 anchor:'M12 7v14M7 10h10M2 14q10 15 20 0M2 18v-4l4 1m12 0 4-1v4M15 4a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15',
 book:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4Q16 3 12 6v15',
 gear:'M10 2h4l1 3 3 1 3-1 2 4-3 3 3 3-2 4-3-1-3 1-1 3h-4l-1-3-3-1-3 1-2-4 3-3-3-3 2-4 3 1 3-1zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 box:'M2 7l10-5 10 5v10l-10 5-10-5zM2 7l10 5 10-5M12 12v10M7 4l10 5v5',
 flag:'M5 22V3Q9 1 13 4T22 4l-2 5 2 5q-4 3-9 0T5 14',
 gem:'M2 9l5-6h10l5 6-10 12zM2 9h20M12 21 8 9l4-6 4 6z',
 coin:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 5l5 7-5 7-5-7z',
 sun:'M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
 right:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',close:'M5 5l14 14M19 5 5 19',
 market:'M3 10V7l2-4h14l2 4v3M3 8h18M3 10q3 4 6 0 3 4 6 0 3 4 6 0M5 12v9h14v-9m-9 9v-6h4v6',
 ship:'M2 15h20l-4 5H6zM12 2v13M10 4l-6 8h6zM14 3q5 3 6 9h-6z',
 scroll:'M3 8V5q0-2 3-2h13q3 0 3 3v2h-4M6 3v14M18 6v13q0 2-3 2H5q-3 0-3-4h12q0 4 3 3M9 8h5M9 12h5'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="'+paths[k]+'"/></svg>';
document.querySelectorAll('i').forEach(i=>i.innerHTML=icon(i.dataset.icon));
$('rose').innerHTML='<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="32" fill="none" stroke="currentColor"/><circle cx="50" cy="50" r="29" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="1 3"/>'+[0,45,90,135,180,225,270,315].map((a,i)=>'<g transform="rotate('+a+' 50 50)"><path fill="currentColor" d="M50 50L44 44 50 '+(i%2?23:9)+'Z"/><path stroke="currentColor" fill="none" d="M50 50L56 44 50 '+(i%2?23:9)+'Z"/></g>').join('')+'<text x="50" y="9" text-anchor="middle" font-family="Georgia" font-size="11" fill="currentColor">N</text></svg>';
const key='tidebound.save.v1',dialog=$('dialog'),canvas=$('sea'),base=document.createElement('canvas');
let s=G.fresh(),to=null,tab=0,area=0,art,lastArea=-1,toastTime,order,backup=null,io=true;
const store=window.parent!==window&&window.parent.wayHomeStore||localStorage;
try{const raw=store.getItem(key);if(raw)s=G.restore(raw)}catch{io=false}
area=G.region(s.port);
function save(){if(io)try{store.setItem(key,JSON.stringify(s))}catch{io=false}}
const number=n=>n.toLocaleString('en-US'),name=p=>G.ports[p],cash=n=>'<span class="money">'+number(n)+'</span> 金';
const btn=(label,cmd,arg='',cls='',lock=false)=>'<button class="action '+cls+'" data-do="'+cmd+'" data-arg="'+arg+'" '+(lock?'disabled':'')+'>'+label+'</button>';
const section=(t,u='')=>'<div class="section">'+t+'<small>'+u+'</small></div>';
const info=t=>'<div class="info">'+t+'</div>';
const line=(t,b='')=>'<div class="line"><div>'+t+'</div>'+b+'</div>';
const sign=n=>'<b class="'+(n>=0?'green':'rust')+'">'+(n>0?'+':'')+number(n)+'</b>';
const item=(i,t)=>'<div class="item"><canvas data-goods="'+i+'" width="22" height="22"></canvas><div><strong>'+G.names[i]+'</strong><small>'+t+'</small></div></div>';
function goods(){
 document.querySelectorAll('canvas[data-goods]').forEach(el=>{
  const ctx=el.getContext('2d'),i=+el.dataset.goods;
  const color=['#f9f4d7','#c7833e','#efbc60','#ff8d17','#51995a','#ac4c63','#b84323','#5c97b1','#faab1d','#bbcbd5','#fff3df','#958adc'][i];
  const rect=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)};
  const outline='#553932';
  rect(4,17,15,2,'#d5b98a');
  for(let j=0;j<14;j++){
   const w=Math.round([j<4?3:Math.min(7,j+2),7,j<4?3:6,Math.sqrt(Math.max(1,48-(j-7)**2)),j<4?3:6,6,j<4?3:6,j<3?3:Math.sqrt(40-(j-8)**2),7-Math.abs(j-7)*.7,j<6?5:8,Math.sqrt(Math.max(1,48-(j-7)**2)),7-Math.abs(j-7)*.65][i]);
   rect(10-w,4+j,2*w+1,1,outline);if(j&&j<13){rect(11-w,4+j,2*w-1,1,color);rect(11-w,4+j,w-1,1,'#ffffff45');rect(10+Math.floor(w*.5),4+j,Math.ceil(w*.5),1,'#58352644')}
  }
  if([0,2,4,6].includes(i)){rect(6,6,9,2,'#9c5a2e');rect(5,12,11,3,'#a97142');rect(6,12,9,1,'#f6c061')}
  if(i===1||i===5){rect(4,9,13,2,outline);rect(9,4,3,14,'#ebac50');rect(10,4,1,14,'#ffdf83')}
  if(i===3){rect(10,3,6,2,'#2f713f');rect(12,2,4,1,'#73a743')}
  rect(7,9,2,3,'#ffffffb0')
 })
}
function toast(t){
 clearTimeout(toastTime);$('toast').textContent=t;$('toast').className='show';
 toastTime=setTimeout(()=>$('toast').className='',3000)
}
function modal(title,html){
 $('inside').innerHTML='<div class="top between">'+title+(s.event<0?'<button aria-label="关闭" data-do="close">'+icon('close')+'</button>':'')+'</div><div class="body">'+html+'</div>';
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;goods()
}
let lastLabels;
function size(){
 const w=$('map').clientWidth,h=$('map').clientHeight,z=Math.max(1.1,Math.min(w/492,h/353));
 const W=Math.round(w/z),H=Math.round(h/z);
 if(!W||!H)return;
 if(W!==base.width||H!==base.height||area!==lastArea||!art){
  canvas.width=base.width=W;canvas.height=base.height=H;lastArea=area;
  art=Chart.paint(base,area)
 }
 const labels=art.points.map(([x,y],j)=>{
  const p=area*5+j,mark=s.jobs.some(k=>k.to===p);
  return '<button data-do="port" data-arg="'+p+'" class="port '+(p===s.port?'here':p===to?'selected':'')+'" style="left:'+x/W*100+'%;top:'+y/H*100+'%"><span>'+(p===s.port?icon('anchor'):'')+name(p)+(mark?'<em>!</em>':'')+'</span></button>'
 }).join('');
 const container=$('labels');
 if(labels!==lastLabels){container.innerHTML=labels;lastLabels=labels}
 Chart.move(canvas,base,art,s,area,to,0)
}
let frame=0;
function tick(t){
 if(art&&t-frame>=65&&!dialog.open&&!$('journal').open){Chart.move(canvas,base,art,s,area,to,t);frame=t}
 requestAnimationFrame(tick)
}
const date=d=>'第 '+G.year(d)+' 年 · '+'春夏秋冬'[G.season(d)]+' '+((d-1)%30+1)+' 日';
const refreshJournal=mountJournal(G,()=>s,next=>{s=next;save();render()});
function render(reset=false){
 refreshJournal();
 const c=G.chapters[s.chapter],ready=c&&c[2](s)>=c[3];
 $('stats').innerHTML=[['sun',date(s.day),'','log'],['coin','<b>'+number(s.gold)+'</b>','金币','guild'],['box',G.used(s)+' / '+G.capacity(s),'货舱','cargo'],['star',s.rep,'声望','guild']].map(([i,v,l,cmd])=>'<button data-do="'+cmd+'">'+icon(i)+v+' <small>'+l+'</small></button>').join('');
 $('area').innerHTML=icon('map')+G.seas[area]+icon('down');
 $('quest').className=ready?'ready':'';
 $('quest').innerHTML=icon('scroll')+'<div><small>'+(c?'第 '+(s.chapter+1)+' 章 · '+c[0]:'年度商会目标')+'</small><b>'+(ready?'领取奖励　+'+c[4]+' 金':c?(s.chapter===0?(s.cargo[0]?(s.port===2?'在市场卖出海盐':'前往风车湾出售海盐'):'出售任意 6 箱货物'):c[5]+'　'+c[2](s)+' / '+c[3]):'完成委托 '+s.yearly+' / '+G.quota(s.day))+'</b></div>'+icon('right');
 size();
 const p=to??s.port,scroll=$('panel').scrollTop;
 $('panel').innerHTML='<div class="hero"><canvas id="vista" width="222" height="96"></canvas><div><h2>'+name(p)+'</h2><span class="tag">'+icon(to===null?'anchor':'flag')+(to===null?'当前港口':s.seen[p]?'曾经到访':'首次抵达 +5')+'</span></div></div>'+
 (to!==null?destination(p):'<div class="tabs">'+['市场','委托','船坞'].map((v,i)=>'<button data-do="tab" class="'+(tab===i?'on':'')+'" data-arg="'+i+'">'+icon(['market','scroll','ship'][i])+v+(i===1&&s.jobs.length?' '+s.jobs.length:'')+'</button>').join('')+'</div><div class="pad">'+[market,jobs,dock][tab]()+'</div>');
 Chart.vista($('vista'),p);goods();$('panel').scrollTop=reset?0:scroll;
 if(s.event>=0)encounter();
}
const available=i=>Math.min(G.stock(s,i),G.capacity(s)-G.used(s),Math.floor(s.gold/G.price(s,s.port,i,true)));
const owned=()=>G.names.map((_,i)=>i).filter(i=>s.cargo[i]);
function market(){
 const p=s.port,m=G.markets[p],demand=G.festival(p,s.day);
 return section('本港特产','库存 '+(10-(s.day-1)%10)+' 天后刷新')+m.slice(0,2).map(i=>'<div class="line">'+item(i,'库存 '+G.stock(s,i)+' 箱')+'<div>'+cash(G.price(s,p,i,true))+'</div>'+btn('买入','buy',i,'',available(i)<1)+'</div>').join('')+
 section('随船货物','已用 '+G.used(s)+' / '+G.capacity(s))+
 (owned().map(i=>'<div class="line">'+item(i,'持有 '+s.cargo[i]+' 箱')+'<div>'+cash(G.price(s,p,i))+'<small>每箱 '+sign(G.price(s,p,i)-Math.round(s.basis[i]/s.cargo[i]))+'</small></div>'+btn('卖出','sell',i,'alt')+'</div>').join('')||'<p class="muted">货舱空着，试试买入本港特产。</p>')+
 info('<b class="rust">港口风声</b>　'+(s.legs===0&&s.cargo[0]?'风车湾急需海盐。点击海图上的「风车湾」查看航线。':name(p)+'高价收购'+G.names[m[2]]+'，本旬'+G.names[demand]+'涨价 26%。'))+
 '<div class="between"><button class="text" data-do="list">比较各港报价</button><button class="text" data-do="work">码头帮工 +'+(24+G.region(p)*15)+' 金 / 2 天</button></div>'
}
const jobTitle=j=>j.qty?'采购 '+j.qty+' 箱'+G.names[j.item]:j.load?'代运货物 · 占 '+j.load+' 舱':'传递信件 · 不占舱';
function jobs(){
 const jobCard=(j,active)=>info('<div class="between"><b>'+name(j.to)+' · '+jobTitle(j)+'</b>'+(active?'<button class="text" data-do="drop" data-arg="'+j.key+'">退回</button>':'')+'</div><p>'+cash(j.pay)+'　+'+j.rep+' 声望</p><div class="between"><small>限 '+(j.due-s.day)+' 天内送达</small>'+
 (active?(s.port===j.to?btn('交付','deliver',j.key,'',j.qty>0&&s.cargo[j.item]<j.qty):btn('查看航线','port',j.to,'alt')):btn('接取','accept',j.key,'',s.jobs.length>=3||G.used(s)+j.load>G.capacity(s)))+'</div>');
 return section('进行中',s.jobs.length+' / 3')+(s.jobs.map(j=>jobCard(j,true)).join('')||'<p class="muted">接下委托后，抵达目的港再来此处交付。</p>')+section('码头告示','每旬更新')+'<small>代运自动装船，采购需自备货物。逾期自动退回。</small>'+G.offers(s).map(j=>jobCard(j,false)).join('')
}
function dock(){
 const i=s.ship+1,n=s.stores[s.port],p=s.port;
 return section(G.ships[s.ship],'舱位 '+G.capacity(s))+(i<6?info('<b>'+G.ships[i]+' · 基础舱位 '+G.capacities[i]+'</b><p>需要 '+G.levels[i]+' 声望 · '+cash(G.costs[i])+'</p>'+btn('升级旗舰','ship','','block',s.rep<G.levels[i]||s.gold<G.costs[i])):'<p>旗舰已满级</p>')+
 G.mods.map((k,j)=>line('<b>'+k+' · '+s.mods[j]+' 级</b><small>'+['每级 +4 货舱','每 3 级缩短 1 天，含换船等级','每级提高卖价系数 1.2 个百分点'][j]+'</small>',s.mods[j]<5?btn(number(G.upgrade(s,j))+' 金','upgrade',j,'alt',s.gold<G.upgrade(s,j)):'已满级')).join('')+
 section('在地经营')+line('<b>商栈 · '+n+' 级</b><small>日收 '+G.rent(p,n)+' 金'+(n<3?' → '+G.rent(p,n+1)+' 金':'')+'</small>',n<3?btn('投资 '+number(G.invest(s)),'invest','','',s.gold<G.invest(s)):'已满级')+
 line('<b>遗迹考察</b><small>耗时 3 天 · +5 声望</small>',s.found[p]?btn('查看遗珍','album','','alt'):btn('考察 '+number(G.survey(s)),'survey','','',s.gold<G.survey(s)))
}
function fleet(){
 const slot=s.fleet.length;
 modal('商会分船', '<p>在两座建有商栈的港口之间开通自动航线。船长会选取利润更高的特产，按出发时的差价签单，到期自动收款续航。赔本时停运一轮。</p><p class="muted">每轮往返 10–22 天，两端商栈共同提升载货量。使用独立货源，不消耗旗舰库存。</p>'+
 s.fleet.map((v,i)=>{
  const t=v.route;
  return info('<b>分船 '+(i+1)+' · '+(t?name(t.from)+' → '+name(t.to):'待命')+'</b><p>'+(t?G.names[t.item]+' × '+t.units+'，'+(t.due-s.day)+' 天后回款 '+cash(t.profit):'请先选择起点和终点。')+'</p><div class="between"><small>累计 '+v.runs+' 趟 · '+number(v.earned)+' 金</small>'+btn('规划航线','plan',i,'alt')+'</div>')
 }).join('')+(slot<3?btn('建造分船 · '+G.vesselCap[slot]+' 舱 / '+number(G.vesselFees[slot])+' 金','fleet','','block',G.count(s.stores)<2||s.gold<G.vesselFees[slot]):'')+
 (G.count(s.stores)<2?'<small>至少需要在两座港口投资商栈。</small>':'')+btn('返回商会','guild','','block alt'))
}
function plan(slot,from){
 const ports=G.ports.map((_,i)=>i).filter(i=>s.stores[i]&&from!==i);
 modal(from==null?'选择装货港':name(from)+' · 选择目的港',
 (s.fleet[slot].route?'<p class="rust">改线会放弃本轮未收到的货款。</p>':'')+
 ports.map(p=>{
  if(from==null)return line(name(p)+' · '+G.markets[p].slice(0,2).map(i=>G.names[i]).join('、'),btn('装货','from',slot+'-'+p,'alt'));
  const t=G.freight(s,slot,from,p);
  return line('<b>'+name(p)+' · '+cash(t.profit)+'</b><small>'+G.names[t.item]+' × '+t.units+' · '+(t.due-s.day)+' 天</small>',btn('派遣','dispatch',[slot,from,p].join('-')))
 }).join('')+btn('取消','showFleet','','block alt'))
}
function forecast(p){
 const {days,fee,wind}=G.route(s,p),arrival=s.day+days;
 const fleetGain=G.settleFleet({...s,fleet:JSON.parse(JSON.stringify(s.fleet))},arrival);
 let net=G.income(s)*days+fleetGain-fee;
 const cargo=owned().map(i=>{const v=G.price(s,p,i,false,arrival),n=v*s.cargo[i]-s.basis[i];net+=n;return {i,v,n}});
 return {days,fee,wind,arrival,cargo,net}
}
function destination(p){
 const {days,fee,wind,arrival,cargo,net}=forecast(p);
 const late=s.jobs.filter(j=>j.due<arrival).length;
 return '<div class="pad">'+section(name(s.port)+' → '+name(p),wind+' · '+days+' 天')+
 '<p class="muted">'+date(arrival)+' 抵达，船费 '+fee+' 金</p>'+
 (late?'<p class="rust">出航会导致 '+late+' 份委托过期</p>':'')+
 btn(s.gold<fee?'金币不足，回港帮工':'扬帆出航　−'+fee+' 金',s.gold<fee?'home':'sail',p,'block')+
 btn('返回'+name(s.port),'home','','block alt')+
 section('抵港行情','每箱售价 / 总盈亏')+
 (cargo.map(({i,v,n})=>'<div class="line">'+item(i,'随船 '+s.cargo[i]+' 箱')+'<div>'+cash(v)+'</div>'+sign(n)+'</div>').join('')||'<p class="muted">未装载可出售的货物。</p>')+
 line('<b>预计净收益</b>','<span>'+sign(net)+' 金</span>')+'<small>假设抵港时全部卖出，含商栈、分船收入和船费。委托另计，抵港后需手动交易。</small>'+
 info('特产　'+G.markets[p].slice(0,2).map(i=>G.names[i]).join('、')+'<br>高价收购　'+G.names[G.markets[p][2]])+'</div>'
}

function encounter(){
 const e=G.events[s.event];
 modal('航海见闻 · '+e[0],'<p>'+e[1]+'</p>'+btn(e[2]+'　+'+e[4]+' 声望 / '+e[3]+' 天','choice',0,'block')+btn(e[5]+'　+'+e[6]*(G.region(s.port)+1)+' 金','choice',1,'block alt'))
}
function quest(){
 const c=G.chapters[s.chapter];
 if(!c)return guild();
 modal('第 '+(s.chapter+1)+' 章 · '+c[0],'<p>'+c[1]+'</p>'+info('<b>'+c[5]+'　'+c[2](s)+' / '+c[3]+'</b><p>奖励 '+cash(c[4])+' 和 5 声望</p>')+btn('领取奖励','claim','','block',c[2](s)<c[3])+section('商会历程')+G.chapters.map((q,i)=>line(i+1+'　'+q[0],i<s.chapter?'已达成':i===s.chapter?'进行中':'')).join(''))
}
function guild(){
 modal('逐潮商会',section(G.ships[s.ship],'航行 '+s.legs+' 次')+
 info('声望 '+s.rep+'　到访 '+G.count(s.seen)+' / 20 港　完成 '+s.done+' 份委托<br>金币 '+number(s.gold)+'　商栈日收 '+G.income(s)+' 金')+
 btn('管理分船　'+s.fleet.length+' / 3','showFleet','','block')+section('第 '+G.year(s.day)+' 年 · 年度授勋',s.yearly+' / '+G.quota(s.day)+' 份')+
 '<p>在本航年结束前完成 '+G.quota(s.day)+' 份委托，新年可得 '+number(1200*G.year(s.day))+' 金和 18 声望。</p><p class="muted">距结算 '+(120-(s.day-1)%120)+' 天，历年获勋 '+s.awards+' 次。往年最高 '+s.record+' 份。</p>'+
 section('海域通行证')+G.seas.map((x,i)=>line(x+' · '+G.gates[i]+' 声望',s.rep>=G.gates[i]?btn('查看海图','areaGo',i,'alt'):'未解锁')).join('')+
 section('商栈账本')+(s.stores.map((n,i)=>n?line(name(i)+' · '+n+' 级',G.rent(i,n)+' 金 / 天'):'').join('')||'<p class="muted">在船坞投资商栈，可增加本港库存与每日收入。</p>'))
}
function album(){
 modal('遗珍图鉴　'+G.count(s.found)+' / 20','<p>在各港船坞考察，集齐一片海域的五件遗珍，可永久获得该海域的收藏奖励。</p>'+G.seas.map((t,r)=>section(t,G.completed(s,r)?'已集齐':'')+'<b class="green">'+['货舱容量 +6','新委托报酬 +25%','航程缩短 1 天','卖价系数 +3 个百分点'][r]+'</b>'+G.relics.slice(5*r,5*r+5).map((v,i)=>{const p=5*r+i;return line(s.found[p]?'<b>'+v+' · '+name(p)+'</b><small>'+G.tales[p]+'</small>':name(p)+'　 ·　 ？',G.gates[r]<=s.rep?btn(p===s.port?'考察地':'查看','port',p,'alt'):'')}).join('')).join(''))
}
function cargo(){
 modal('随船货物　'+G.used(s)+' / '+G.capacity(s),'<p class="muted">账面成本含开局的六箱盐，交易后按平均成本计价。</p>'+owned().map(i=>line(item(i,s.cargo[i]+' 箱 · 总成本 '+s.basis[i]+' 金'),btn('在'+name(s.port)+'出售','sell',i,'alt'))).join('')+s.jobs.filter(j=>j.load).map(j=>line('代运至'+name(j.to),j.load+' 箱')).join('')+btn('比较各港报价','list','','block'))
}
function list(){
 const rows=G.ports.map((p,i)=>({i,p,...forecast(i)})).filter(q=>q.i!==s.port&&s.rep>=G.gates[G.region(q.i)]).sort((a,b)=>b.net-a.net);
 modal('航线比较','<p>按现有货物抵港全部卖出的净收益排序，计入船费、分船与商栈收入。</p>'+rows.map(q=>line('<b>'+q.p+'　'+sign(q.net)+' 金</b><small>'+q.wind+' · '+q.days+' 天 · 船费 '+q.fee+' 金'+(s.jobs.some(j=>j.to===q.i)?' · 有委托':'')+'</small>',btn('航线','port',q.i,'alt'))).join(''))
}
function trade(kind,i){
 const buy=kind==='buy',limit=buy?available(i):s.cargo[i];if(limit<1)return;
 order={kind,i,price:G.price(s,s.port,i,buy)};
 modal((buy?'购入':'出售')+' · '+G.names[i],item(i,'每箱 '+order.price+' 金，现有 '+s.cargo[i]+' 箱')+info('<div class="between">交易数量<b id="qty"></b></div><input aria-label="交易数量" type="range" id="slider" min="1" max="'+limit+'" value="'+(buy?1:limit)+'"><div class="between">'+btn('−','adjust',-1,'alt')+btn('最大','adjust',999,'alt')+btn('＋','adjust',1,'alt')+'</div>')+'<p id="balance"></p>'+btn('确定','confirm','','block'));
 $('slider').oninput=updateOrder;updateOrder()
}
function updateOrder(){
 const n=+$('slider').value,total=order.price*n,buy=order.kind==='buy',left=s.gold+(buy?-total:total);
 $('qty').textContent=n+' 箱';$('balance').innerHTML='合计 '+cash(total)+'，交易后余额 '+cash(left)+(left<20?'<br><small class="rust">建议预留船费，资金不足时可在码头帮工。</small>':'')
}
function settings(){
 modal('存档与帮助',section('我的航海档案')+'<p>'+(io?'这里管理海港路线。要备份全部路线和终章，请返回归途，在存档管理里导出总存档。':'本地存档不可用。请导出备份，检查浏览器的存储设置或导入有效存档。')+'</p><div class="row">'+btn('导出存档','export','','block')+btn('导入存档','import','','block alt')+'</div>'+
 section('第一次出海')+'<p>① 在晴帆港的「委托」接下去风车湾的代运。<br>② 点击海图上的风车湾，扬帆出航。<br>③ 在「市场」卖出海盐，在「委托」交付货物。点击左下角章节领取奖励。</p>'+
 section('经营提示')+'<p>每季 30 天，每年 4 季。航行、帮工、考察和部分见闻会推进日期。每 10 天补货并更新委托与行情。现实时间不影响存档。</p><p>到访新港、完成委托、投资和考察都能提升声望。点击海图左上海域名可远航。每 3 次航行会遇见一件海上逸事。</p><p class="muted">单人离线游戏，请在一个窗口游玩。建议定期导出存档。</p>'+btn('重新开始','reset','','alt block'))
}
function run(cmd,a,b){
 let t;
 try{t=G.act(s,cmd,a,b)}catch(e){if(dialog.open)dialog.close();toast(e.message);return}
 save();dialog.close();
 const sailing=cmd==='sail';
 if(sailing){to=null;area=G.region(s.port);tab=0}
 render(sailing);
 if(!dialog.open){
  toast(t+(io?'':' · 自动保存不可用'));
  if(cmd==='survey')modal('寻获 · '+G.relics[s.port],'<p>'+G.tales[s.port]+'</p>'+btn('查看收藏','album','','block'));
  if(sailing&&innerWidth<=820)window.scrollTo({top:0,behavior:'smooth'})
 }
}
function focusPort(p){
 dialog.close();area=G.region(p);to=p===s.port?null:p;tab=0;
 render(true);
 if(innerWidth<=820&&to!==null)$('panel').scrollIntoView({behavior:'smooth',block:'start'})
}
function replace(data){
 s=data;io=true;save();dialog.close();area=G.region(s.port);to=null;tab=0;render(true);
 if(!dialog.open)toast(io?'航海档案已载入':'本地保存不可用，请导出备份')
}
$('file').onchange=async()=>{
 const f=$('file').files[0];if(!f)return;
 try{
  if(f.size>100000)throw Error();
  backup=G.restore(await f.text());
  modal('导入存档','<p>'+date(backup.day)+' · '+name(backup.port)+' · '+number(backup.gold)+' 金</p><p>将覆盖当前航程，建议先导出备份。</p>'+btn('确认载入','load','','block')+btn('取消','save','','block alt'))
 }catch{modal('无法载入','<p>请使用本游戏导出的有效 JSON 存档。原有进度未更改。</p>')}
 $('file').value=''
};
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-do]');if(!el)return;
 const {do:cmd,arg}=el.dataset,n=Number(arg);
 switch(cmd){
  case 'close':dialog.close();break;
  case 'area':modal('选择海域',G.seas.map((v,i)=>line('<b>'+v+'</b><small>港口 '+G.count(s.seen.slice(5*i,5*i+5))+' / 5</small>',s.rep>=G.gates[i]?btn('航海图','areaGo',i,'alt'):G.gates[i]+' 声望')).join('')+'<p class="muted">目前声望 '+s.rep+'，在新海域点击港口可跨海航行。</p>');break;
  case 'areaGo':dialog.close();area=n;to=area===G.region(s.port)?null:n*5;tab=0;render(true);break;
  case 'port':focusPort(n);break;
  case 'home':focusPort(s.port);break;
  case 'tab':tab=n;render(true);break;
  case 'save':settings();break;
  case 'log':modal('航海日志','<div id="entries"></div>');s.log.forEach(m=>{const p=document.createElement('p');p.className='line';p.textContent=m;$('entries').appendChild(p)});break;
  case 'import':$('file').click();break;
  case 'export':{
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));a.download='逐潮商会-第'+s.day+'天.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);break
  }
  case 'load':replace(backup);break;
  case 'reset':modal('重启航程','<p>将重置海港路线和对应信物，其他路线保留。</p>'+btn('取消','save','','block alt')+btn('确认重新开始','new','','block warm'));break;
  case 'new':replace(G.fresh());break;
  case 'quest':quest();break;
  case 'guild':guild();break;
  case 'showFleet':fleet();break;
  case 'fleet':run(cmd);fleet();break;
  case 'plan':plan(n);break;
  case 'from':plan(...arg.split('-').map(Number));break;
  case 'dispatch':{const [k,...ends]=arg.split('-').map(Number);run(cmd,k,ends);fleet();break}
  case 'album':album();break;
  case 'cargo':cargo();break;
  case 'list':list();break;
  case 'buy':case 'sell':trade(cmd,n);break;
  case 'adjust':$('slider').value=+$('slider').value+n;updateOrder();break;
  case 'confirm':run(order.kind,order.i,+$('slider').value);break;
  case 'drop':case 'accept':case 'deliver':run(cmd,arg);break;
  default:run(cmd,n)
 }
});
dialog.addEventListener('cancel',e=>{if(s.event>=0)e.preventDefault()});
dialog.addEventListener('click',e=>{if(e.target===dialog&&s.event<0)dialog.close()});
render();new ResizeObserver(size).observe($('map'));
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(tick);
if(!io)toast('自动存档无法读取，请检查设置或导入存档')
})();
