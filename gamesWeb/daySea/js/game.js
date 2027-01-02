(()=>{
'use strict'
const $=q=>document.querySelector(q)
const {ports,sites,discover,nearest,guide,complete,label,range,vector,dist}=Sea
const {seals,fragments,favors,endings}=Lore
const icons={
 map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3zM9 2v17m6-14v17',
 journal:'M6 3h13v18H6c-3 0-3-4 0-4h13M4 19V5q0-2 2-2m3 5h6m-6 4h4',
 hold:'M2 11h20v9H2zm0 0V8l3-4h14l3 4v3M6 4v16m12-16v16m-7-9v3h2v-3',
 settings:'M10 2h4l.7 3 2 .9 2.7-1.3 2 3-2 2.5.1 3.1 2.2 2.1-2.1 3.5-3-1-2 1L14 22h-4l-.8-3.2-2-.9-2.7 1.3-2.2-3.6 2.1-2.4v-2.6L2.3 8.3l2.1-3.6L7.3 6l2-1zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 coin:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 5l5 7-5 7-5-7z',
 seal:'M12 1l8 6v10l-8 6-8-6V7zm0 0L8 9l4 14 4-14zm-8 6 4 2h8l4-2',
 star:'M12 1l3.8 7.2L23 12l-7.2 3.8L12 23l-3.8-7.2L1 12l7.2-3.8zM12 9l2 3-2 3-2-3z',
 wind:'M2 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M4 16h9a3 3 0 1 1-3 3',
 close:'M5 5l14 14M5 19L19 5',
 sail:'M12 2v15H3Q10 9 12 2ZM15 6l6 10h-6zM2 20h17l3-2'
}
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`
$('#crest').innerHTML=`<svg viewBox="0 0 80 80"><g stroke="#ffdb88"><circle cx="40" cy="40" r="37" fill="#0b2a39" stroke-width="2"/><circle cx="40" cy="40" r="33" fill="#174552"/><circle cx="40" cy="40" r="24" fill="#09283a"/>${Array.from({length:24},(_,i)=>'<path transform="rotate('+i*15+' 40 40)" fill="#edb863" d="M40 7l-1 5h2z"/>').join('')}${Array.from({length:8},(_,i)=>'<path transform="rotate('+i*45+' 40 40)" d="M35 34L40 '+(i%2?20:8)+' 45 34 40 40Z" fill="#ffdb88"/><path transform="rotate('+i*45+' 40 40)" d="M40 40V'+(i%2?20:8)+'L45 34Z" fill="#a46d31" stroke="none"/>').join('')}<circle cx="40" cy="40" r="8" fill="#ffda82"/><circle cx="40" cy="40" r="5" fill="#dc642f"/></g></svg>`
for(const k of ['coin','seal','star'])$('#'+k).innerHTML=icon(k)
$('nav').querySelectorAll('button').forEach(b=>b.innerHTML=icon(b.dataset.do)+'<small>'+b.title.split(' ')[0]+'</small>')
$('#boost').innerHTML=icon('wind')+'<span>乘风</span>'
$('#velocity span').innerHTML=icon('sail')
const key='daySea.save.1'
let s=Sea.fresh(),persistent=true
try{
 const raw=localStorage.getItem(key)
 if(raw){
   const valid=Sea.read(raw)
   if(valid)s=valid
   else localStorage.setItem(key+'.invalid',raw)
 }
}catch{persistent=false}
function save(){
 try{localStorage.setItem(key,JSON.stringify(s));persistent=true}catch{persistent=false}
}
let modal='',here,near,dest,selected,trial,boost=false,speed=0,angle=0,toastTimer,loaded=false,sceneTime=0
const down=new Set()
let scenic=false
function setScenic(on){
 scenic=on;$('#hud').hidden=on
 $('#ocean').classList.toggle('scenic',on)
}
function toast(msg){
 $('#toast').textContent=msg;$('#toast').classList.add('show')
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600)
}
function stop(){
 down.clear();boost=false;speed=0;dest=null
}
let audio
function surf(){
 if(!s.sound){audio?.suspend();return}
 if(!window.AudioContext)return
 if(audio){audio.resume();return}
 audio=new AudioContext()
 const noise=audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate)
 const ch=noise.getChannelData(0)
 for(let i=0;i<ch.length;i++)ch[i]=(Math.random()-.5)*(.09+.062*Math.sin(2*Math.PI*i/ch.length))
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter()
 filter.frequency.value=740;src.buffer=noise;src.loop=true;src.connect(filter).connect(audio.destination);src.start()
}
function btn(cmd,title,main=false,disabled=false){
 return `<button data-do="${cmd}" class="${main?'primary':''}" ${disabled?'disabled':''}>${title}</button>`
}
const tools=(...items)=>'<div class="tools">'+items.join('')+'</div>'
function panel(name,title,sub,html){
 stop();setScenic(false);modal=name
 $('#shade').hidden=false
 const wrap=$('#panel')
 wrap.className=name==='map'?'wide':name==='port'?'harbor':name==='vista'?'harbor landscape':''
 wrap.innerHTML=`<header><div><h2 id="heading">${title}</h2><small>${sub}</small></div><button data-do="close" class="close" aria-label="关闭">${icon('close')}</button></header><article>${html}</article>`
 wrap.scrollTop=0
 if(name==='port'||name==='vista'){
   const el=wrap.querySelector('header')
   const src=new URL('assets/ports-'+(1+Math.floor(here.id/3))+'.png',document.baseURI)
   el.style.setProperty('--panorama','url("'+src.href+'")')
   el.style.setProperty('--row',here.id%3)
   if(name==='port')el.insertAdjacentHTML('beforeend','<button class="expand" data-do="vista" aria-label="欣赏全景" title="欣赏全景"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg></button>')
 }
 save()
}
function close(){
 if(modal==='vista'){port();return}
 modal='';$('#shade').hidden=true;save()
}
const stats=()=>`已到访 ${s.visits.length} / 12 港　·　古契 ${s.keys.length} / 4　·　${s.gold} 枚日铢`
function point(p){
 if(!p)return
 s.pin=p.id
 close()
 if(dist(s,p)<=range(p))interact(p)
 else {dest=p;toast('已设航线 · '+label(p,s))}
}
function next(){
 const p=guide(s)
 return p?btn('go:'+p.id,'启航 · '+label(p,s),true):btn('close','回到海上',true)
}
function interact(p){
 if(!p||trial)return
 if(dist(s,p)>range(p)){point(p);return}
 here=p
 discover(s,p)
 if(s.pin===p.id&&complete(s,p))s.pin=guide(s)?.id??null
 if(p.type==='port')port()
 else if(p.type==='find'){
   const [title,text]=fragments[p.id-12]
   panel('find',title,`海上遗闻　${s.found.length} / 24　·　首次考察获 14 日铢`,
     '<blockquote>'+text+'</blockquote>'+tools(btn('journal:2','翻阅遗闻'),btn('close','收进日志',true)))
 }else{
   panel('whale','星鲸 · '+p.name,'逐鲸试航　·　已完成 '+s.races.length+' / 6',
    '<p>星鲸翻了个身，露出背上金色的星路。它在等你跟上来。</p><p>在 23 秒内依次穿过六道金环。按住 Shift 或点亮「乘风」提速，点击任务栏可自动驶向当前金环。</p><blockquote>各星鲸首次试航成功，可获得 60 日铢和永久航速加成。</blockquote>'+tools(btn('close','目送它离去'),btn('race','开始逐鲸',true)))
 }
}
function port(){
 const p=here,i=p.id,done=complete(s,p)
 const face=i<6?`<div class="portrait" style="background-image:url(assets/faces.png);background-position:${i%3*50}% ${i<3?0:100}%"></div>`:''
 let more='',action=''
 if(i===0){
   more='<blockquote>「小艇里还刻了四个名字。绯枝庭、砂仪城、冬盏峰、烬心炉。去找四港的守契人吧，顺序无妨。弥砂那孩子，从不让人白跑一趟。」</blockquote>'
   action=next()
 }else if(i<5){
   if(done){more='<blockquote>已取回 · '+seals[i][0]+'<br>'+seals[i][4]+'</blockquote>';action=next()}
   else action=btn('code','解读 · '+seals[i][0],true)
 }else if(i===5){
   if(!Sea.ready(s)){
     more='<blockquote>环下有一行缺字的契文。先去白帆港认领小艇，再带四枚古契回来。</blockquote>';action=next()
   }else action=btn('final',s.end===null?'走入金环':'重读终章',true)
 }else{
   const [from,title,reply]=favors[i-6]
   more='<blockquote>'+title+'　·　'+(done?'已完成<br>'+reply:'需要一份'+ports[from].goods+'，可在'+ports[from].name+'购得。酬谢 45 日铢。')+'</blockquote>'
   action=done?next():s.hold.includes(from)?btn('help','交付'+ports[from].goods,true):btn('go:'+from,'前往'+ports[from].name,true)
 }
 const after=Lore.aftermath[s.end]?.[i]
 if(after&&i===0)more=''
 panel('port',label(p,s),p.sea+'　·　特产 '+p.goods+'　·　'+s.gold+' 日铢',
   `<div class="row">${face}<div><em>${p.person}</em><p>${after||p.speech}</p></div></div>${more}`+
   '<details><summary>当地风俗</summary>'+p.custom+'</details>'+tools(action,btn('trade','港口集市'),btn('close','离港')))
}
let code
function puzzle(msg=''){
 const [title,question,alphabet]=seals[here.id]
 panel('code',title,here.name+'　·　点击转轮切换刻字',
   `<p>${question}</p><div class="rings">${code.map((n,i)=>'<button class="ring" data-do="turn:'+i+'">'+alphabet[n]+'</button>').join('')}</div><p class="muted">${msg||'从左到右排好三个字，再按下封印。'}</p>`+
   tools(btn('try','按下封印',true),btn('hint','查看提示'),btn('port','返回港口')))
}
function final(){
 const replay=s.end!==null
 const line=replay?'<h3>'+endings[s.end][3]+'</h3><p>'+endings[s.end][2]+'</p>':
 '<p>「你还是走路看脚尖。」你没认出眼前的银发女人，直到她蹲下去，像从前那样给你系上鞋带。</p><p>「我在这边教会了三拨孩子认星。现在轮到你教我了。外面的人，还怕黑吗？」</p><blockquote>长夜第九年，十二港借走内城的白昼。日轮每转一圈，井下就有人老去。三次换班的日子，都没人来。</blockquote>'
 panel('final',replay?'航程终章':'井的另一边','第十三城　·　弥砂',line+
 '<p class="muted">轮值见证需要 3 份人情与 8 份遗闻。现有 '+s.jobs.length+' 份人情、'+s.found.length+' 份遗闻。可继续探索，重返此地改写结局。</p>'+
 endings.map(([title,desc],i)=>`<button class="option" data-do="end:${i}" ${i===2&&!Sea.council(s)?'disabled':''}>${title}<small>${desc}</small></button>`).join('')+
 tools(btn('close','继续航行')))
}
function cargo(trade){
 const count=Sea.capacity(s)
 const contents=s.hold.map(id=>ports[id].goods+(trade?'（'+Sea.price(id,here.id)+'）':'')).join('、')
 const total=trade?s.hold.reduce((v,i)=>v+Sea.price(i,here.id),0):0
 panel(trade?'trade':'hold',trade?here.name+' · 集市':'赤翎号',stats(),
  '<h3>货舱　'+s.hold.length+' / '+count+'</h3><p>'+(contents||'舱内空空。到港后进入集市买入当地特产。')+'</p>'+
  (trade?tools(btn('buy','买入'+here.goods+' · 10',true,s.gold<10||s.hold.length>=count),btn('sell','整舱卖出 · '+total,false,!total)):'')+
  '<p class="muted">各港特产每份 10 日铢，运得越远卖价越高。整舱卖出会一并售出委托物资。</p>'+
  '<h3>船帆　'+['棉布','双桅','镀银','逐日'][s.level]+'</h3><p>逐鲸试航完成 '+s.races.length+' / 6，每次初胜都会永久提升航速。</p>'+
  (s.level<3?'<p class="muted">改装可增加两格货舱并提高航速。</p>':'<p>已完成全部改装。</p>')+
  tools(s.level<3?btn('upgrade','改装 · '+Sea.costs[s.level]+' 日铢',true,s.gold<Sea.costs[s.level]):'',trade?btn('port','返回港口'):btn('map','查看海图')))
}
function journal(tab=0){
 const tabs=['航程','人情','遗闻','风土','编年']
 const p=guide(s)
 let html=''
 if(tab===0){
   html='<h3>七天与二十三年</h3><p>姐姐弥砂失踪七天后，她的鞋从白帆港漂了回来。港里的灯塔长说，那双鞋足足补了二十三次。</p>'+
   (s.end!==null?'<blockquote>'+endings[s.end][3]+'<br>'+endings[s.end][2]+'</blockquote>':'')+
   '<p>先到白帆港认领小艇，再解开四港古契，去金环寻找姐姐。</p>'+
   ports.slice(0,6).map(q=>`<button class="option" data-do="go:${q.id}">${complete(s,q)?'✓':'◇'}　${label(q,s)}　${seals[q.id]?.[0]||''}<small>${s.keys.includes(q.id)?seals[q.id][4]:q===p?'建议下一站 · 点击启航':'点击设为航向'}</small></button>`).join('')
 }else if(tab===1){
   html='<p>完成居民委托，争取轮值见证。已完成 '+s.jobs.length+' / 6。</p>'+favors.map(([from,name,reply],i)=>{
     const q=ports[i+6],done=complete(s,q)
     return `<h3>${name} · ${q.name}</h3><p>${done?reply:q.speech}</p>`+
      (done?'<em>✓ 已完成</em>':tools(btn('go:'+from,'采购 · '+ports[from].goods),btn('go:'+q.id,'交付 · '+q.name,s.hold.includes(from))))
   }).join('')
 }else if(tab===2){
   html='<p>考察旧朝海碑和失事船骸，拾回失落的历史。已发现 '+s.found.length+' / 24。</p>'+
   s.found.map(id=>'<h3>'+fragments[id-12][0]+'</h3><p>'+fragments[id-12][1]+'</p>').join('')
   const q=nearest(s,sites.filter(p=>p.type==='find'&&!complete(s,p)))
   if(q)html+=tools(btn('go:'+q.id,'寻找最近的遗闻',true))
 }else if(tab===4){
   const count=Math.floor(s.found.length/3)
   html='<p>每三份遗闻可相互印证一段群岛史。已校订 '+count+' / 8。</p>'+
    Lore.history.map(([year,story,source],i)=>i<count?
      '<h3>'+year+'</h3><p>'+story+'</p><small>据 '+source+'</small>':
      '<p class="muted">◇　'+year.split(' · ')[0]+'　·　还需 '+((i+1)*3-s.found.length)+' 份遗闻</p>').join('')+
    tools(btn('journal:2','查阅海上遗闻',true))
 }else{
   html='<p>各港的风土将在靠港后收录。已到访 '+s.visits.length+' / 12。</p>'+
   s.visits.map(id=>'<h3>'+label(ports[id],s)+' · '+ports[id].person+'</h3><p>'+ports[id].custom+'</p>').join('')
 }
 panel('journal','航海日志',stats(),'<div class="tabs">'+tabs.map((t,i)=>'<button data-do="journal:'+i+'" class="'+(i===tab?'current':'')+'">'+t+'</button>').join('')+'</div>'+html)
}

function chart(id){
 const p=selected=sites[id]||sites[s.pin]||guide(s)||ports[0]
 const can=p.type==='port'&&s.visits.includes(p.id)
 panel('map','昼海全图','点击港口或标记选择航向　·　海图两端相接　·　已访港口可快速返航',
   '<canvas id="chart"></canvas><div id="legend"><b>'+label(p,s)+'　'+(dist(s,p)/1000).toFixed(2)+' km</b><span>✦ 遗闻　◉ 星鲸　✓ 已完成</span></div>'+
   tools(btn('go:'+p.id,'设定航线',true),can?btn('return:'+p.id,'快速返航'):'',btn('unpin','清除标记')))
 const el=$('#chart'),g=el.getContext('2d')
 const width=el.clientWidth,height=Math.min(innerHeight*.55,Math.max(width*.57,315))
 el.style.height=height+'px';el.width=width*2;el.height=height*2;g.scale(2,2)
 const xy=q=>[width*(.5+.94*q.x/Sea.W),height*(.5+.94*q.y/Sea.H)]
 const coords=sites.map(xy)
 View.chartSea(g,width,height)
 g.strokeStyle='#94e2d125';g.lineWidth=1
 for(let i=0;i<12;i++){g.beginPath();g.moveTo(i*width/12,0);g.lineTo(i*width/12,height);g.moveTo(0,i*height/9);g.lineTo(width,i*height/9);g.stroke()}
 g.textAlign='center';g.textBaseline='middle'
 const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()}
 for(const q of Sea.rocks){const [x,y]=xy(q);dot(x,y,q.w/100,'#60959a48')}
 const [sx,sy]=xy(s),[tx,ty]=coords[p.id]
 const delta=vector(s,p)
 g.setLineDash([4,5]);g.strokeStyle='#eace85'
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const x=sx+i*.94*width,y=sy+j*.94*height
   g.beginPath();g.moveTo(x,y);g.lineTo(x+delta.x*.94*width/Sea.W,y+delta.y*.94*height/Sea.H);g.stroke()
 }
 g.setLineDash([])
 for(const q of [...sites].reverse()){
   const [x,y]=coords[q.id]
   const done=complete(s,q)
   if(q.type==='port'){
     const r=Math.min(22,height/20,width/31)
     View.miniature(g,q,x,y,r)
     g.font='bold '+(width<520?11:14)+'px "Microsoft YaHei"'
     const text=label(q,s),ty=y+r+7
     g.strokeStyle='#062436';g.lineWidth=4;g.strokeText(text,x,ty);g.fillStyle='#ffedb6';g.fillText(text,x,ty)
   }
   if(q.type!=='port'||done){
     g.font='bold '+(width<480?13:16)+'px sans-serif'
     g.fillStyle=done?'#70bfaf':q.type==='whale'?'#70e1ff':'#fff5bd'
     const offset=q.type==='port'?10:0
     if(offset)dot(x+offset,y-offset,8,'#0a313d')
     g.fillText(done?'✓':q.type==='whale'?'◉':'✦',x+offset,y-offset)
   }
 }
 g.lineWidth=2;g.strokeStyle='#ffdb6c';g.beginPath();g.arc(tx,ty,p.type==='port'?Math.min(24,height/20+3,width/31+3):11,0,2*Math.PI);g.stroke()
 dot(sx,sy,6,'white');dot(sx,sy,4,'#fa573c')
 el.onclick=e=>{
   const box=el.getBoundingClientRect()
   let min=Infinity,best
   coords.forEach(([x,y],i)=>{
     const d=Math.hypot(x-e.clientX+box.left,y-e.clientY+box.top)
     if(d<min){min=d;best=i}
   })
   chart(best)
 }
}
function settings(){
 panel('settings','昼海行纪','灯历 317 年　·　赤翎号　·　'+(persistent?'浏览器自动存档':'存档不可用，请允许本地存储'),
  '<h3>航海指引</h3><p>点击海面驶向该处，点击地标自动靠近。靠近后再点地标或按 E 交互。方向键或 WASD 可随时接手，空格停船，按住 Shift 加速。</p><p>左下罗盘的白针指向顺风方向，金点指向目标。M 海图，J 日志，B 船舱，Esc 暂停。滚轮缩放。</p>'+
  (trial?'':'<p class="muted">按 H 隐藏航海界面，轻点海面或再按 H 恢复。</p>')+
  tools(btn('sound','海浪声 · '+(s.sound?'开':'关')),btn('minus','缩小'),btn('plus','放大'),trial?'':btn('scenic','观景模式'))+
  tools(btn('close','继续航行',true),trial?btn('cancel','退出逐鲸'):'',btn('reset','新航程')))
}
function command(cmd){
 const [op,raw]=cmd.split(':'),id=Number(raw)
 if(trial&&!['close','cancel','settings','sound','minus','plus','reset','erase'].includes(op)){
   close();dest=trial.points[0];toast('驶向下一道金环');return
 }
 switch(op){
   case 'close':close();break
   case 'go':point(sites[id]);break
   case 'unpin':s.pin=null;close();break
   case 'journal':journal(id||0);break
   case 'hold':cargo(false);break
   case 'map':chart();break
   case 'settings':settings();break
   case 'scenic':close();setScenic(true);break
   case 'vista':panel('vista',here.name,'','');break
   case 'sound':s.sound=!s.sound;surf();settings();break
   case 'minus':case 'plus':s.zoom=Math.min(1.45,Math.max(.65,s.zoom+(op==='plus'?.15:-.15)));settings();break
   case 'reset':panel('reset','要开始新航程吗？','这会覆盖本浏览器中原有的航海进度。',tools(btn('settings','保留存档',true),btn('erase','确认重新出发')));break
   case 'erase':s=Sea.fresh();trial=null;View.clear();surf();close();break
   case 'port':port();break
   case 'trade':cargo(true);break
   case 'buy':Sea.buy(s,here.id);cargo(true);break
   case 'sell':Sea.sell(s,here.id);cargo(true);break
   case 'upgrade':Sea.upgrade(s);cargo(modal==='trade');break
   case 'help':if(Sea.help(s,here.id)){s.pin=guide(s)?.id??null;port()}break
   case 'code':code=[0,0,0];puzzle();break
   case 'turn':code[id]=(code[id]+1)%3;puzzle();break
   case 'hint':puzzle(seals[here.id][5]);break
   case 'try':
     if(!Sea.claim(s,here.id,code))puzzle('封印没有松开。再核对一下刻字顺序。')
     else {s.pin=guide(s)?.id??null;port()}
     break
   case 'final':final();break
   case 'end':if(Sea.finish(s,id)){s.pin=guide(s)?.id??null;final();$('#panel').scrollTop=0}break
   case 'race':trial=Sea.race(here);close();break
   case 'cancel':trial=null;close();break
   case 'return':
     if(s.visits.includes(id)){
       s.x=ports[id].x;s.y=ports[id].y+ports[id].w*.43
       View.clear();close();interact(ports[id])
     }break
 }
}
function activate(){
 if(near)interact(near)
 else if(dest)dest=null
}
$('#act').onclick=activate
document.addEventListener('click',e=>{
 if(e.target===$('#shade'))close()
 const b=e.target.closest('[data-do]')
 if(b)command(b.dataset.do)
})
const boostButton=$('#boost')
boostButton.onclick=()=>{boost=!boost}
window.addEventListener('pointerdown',()=>{if(s.sound)surf()})
$('#ocean').addEventListener('pointerdown',e=>{
 if(!loaded||modal)return
 if(scenic){setScenic(false);return}
 const x=e.clientX,y=e.clientY
 if(trial){dest=trial.points[0];return}
 const p=View.pick(x,y)
 if(p){if(dist(s,p)<=range(p))interact(p);else point(p)}
 else dest=Sea.offshore(View.world(x,y))
})
addEventListener('wheel',e=>{
 if(!modal)s.zoom=Math.min(1.45,Math.max(.65,s.zoom-.1*Math.sign(e.deltaY)))
},{passive:true})
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 const k=e.key.toLowerCase()
 if(e.repeat||!loaded)return
 if(!modal&&!trial&&k==='h'){setScenic(!scenic);return}
 if(scenic&&k==='escape'){setScenic(false);return}
 if(s.sound)surf()
 if(k==='escape'){modal?close():settings();return}
 const shortcut={m:'map',j:'journal',b:'hold'}[k]
 if(shortcut){modal===shortcut?close():command(shortcut);return}
 if(modal)return
 if(k==='e'){activate();return}
 if(k===' '){e.preventDefault();stop();return}
 if(['w','a','s','d','arrowdown','arrowup','arrowleft','arrowright'].includes(k))dest=null
 down.add(k)
})
addEventListener('keyup',e=>down.delete(e.key.toLowerCase()))
addEventListener('blur',()=>{stop();save()})
addEventListener('pagehide',save)
addEventListener('resize',()=>{
 if(modal&&loaded)View.draw(s,sceneTime,0,angle,null,hud(),trial,false)
 if(modal==='map')chart(selected.id)
})
const held=(a,b)=>Number(down.has(a)||down.has(b))
function tick(dt){
 let x=held('d','arrowright')-held('a','arrowleft')
 let y=held('s','arrowdown')-held('w','arrowup')
 if(dest){
   const d=dist(s,dest)
   if(d<=(dest.type?range(dest)-22:Math.max(10,dt*720)))dest=null
   else {const v=vector(s,dest);x=v.x;y=v.y}
 }
 speed=Sea.move(s,x,y,boost||down.has('shift'),dt,!!dest)
 if(speed)angle=Math.atan2(y,x)
 if(trial){
   const before=trial.points.length
   const result=Sea.racing(s,trial,dt)
   if(before!==trial.points.length)dest=null
   if(result){toast(result>0?'逐鲸成功 · 星鲸记住了你':'星鲸潜入海底 · 可重新试航');trial=null;dest=null;save()}
 }
 near=trial?null:nearest(s,sites.filter(p=>dist(s,p)<=range(p)))
}
function text(sel,value){
 const el=$(sel)
 if(el.textContent!==String(value))el.textContent=value
}
function hud(){
 const h=(s.time/15+9)%24,d=Math.floor((s.time/15+9)/24)+1
 const fmt=v=>String(Math.floor(v)).padStart(2,'0')
 text('#region',nearest(s,ports).sea)
 text('#clock','第 '+d+' 日　'+fmt(h)+':'+fmt(h%1*60)+'　'+(s.end===0?'长夜':s.end===1?'永昼':h<5||h>=19?'星夜':h<8?'晨曦':h<16?'晴昼':'薄暮'))
 text('#money',s.gold);text('#got',s.keys.length+' / 4')
 text('#velocity b',(speed/18).toFixed(1))
 boostButton.classList.toggle('on',boost||down.has('shift'))
 const main=guide(s),p=sites[s.pin]||main
 text('#chapter',trial?'逐鲸试航　'+(6-trial.points.length)+' / 6':s.end!==null?'自由航行':!s.visits.includes(0)?'失踪的领航员':Sea.ready(s)?'井的另一边':'四港的古契')
 text('#goal',trial?'点击追踪 · '+trial.left.toFixed(1)+' 秒':!p?'群岛已尽数探访':p===near?'调查'+label(p,s):p===ports[0]&&!s.visits.includes(0)?'点击白帆港寻找线索':'前往'+label(p,s))
 const act=$('#act')
 act.hidden=!near&&!dest
 const title=near?(near.type==='port'?'停靠':near.type==='whale'?'追随':'调查')+' · '+label(near,s):'停止航行'
 if(act.dataset.title!==title){
   act.dataset.title=title;act.innerHTML='<kbd>'+(near?'E':'Space')+'</kbd>'+title
 }
 return trial?trial.points[0]:sites[s.pin]
}
let prev=0,saved=0
function frame(now){
 const dt=Math.min(.06,(now-prev)/1000);prev=now
 if(!modal&&!document.hidden){
   tick(dt);sceneTime+=dt
   View.draw(s,sceneTime,speed,angle,dest,scenic?null:hud(),trial,scenic)
   if(now-saved>4000){save();saved=now}
 }
 requestAnimationFrame(frame)
}
View.ready.then(()=>{
 prev=performance.now();frame(prev)
 loaded=true;$('#loading').hidden=true
 if(!persistent)toast('本地存档不可用')
}).catch(()=>{$('#loading').textContent='原画加载失败，请保留 assets 目录并刷新。'})
})()
