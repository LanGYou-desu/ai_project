'use strict';
const $=id=>document.getElementById(id),canvas=$('world'),ui=$('ui'),modal=$('dialog'),key='cloudRail.1';
const paths={
 train:'M5 16V6Q5 3 8 3H16Q19 3 19 6V16Q19 18 16 18H8Q5 18 5 16ZM5 12H19M5 7H19M12 7V12M8 15h1m6 0h1M8 18l-3 3M16 18l3 3M7 20h10',
 reset:'M3 5v6h6M3 11a9 9 0 1 1 2 7',
 undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',
 hint:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4M12 17v-6l2-2m-2 2-2-2',
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16M15 5v16',
 help:'M12 2a10 10 0 1 1-10 10A10 10 0 0 1 12 2ZM9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3M12 17h.01',
 top:'M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
 volume:'M3 9h4l5-5v16l-5-5H3ZM16 9q3 3 0 6M19 5q6 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m-6 0 6-6',
 go:'M4 12h16M14 6l6 6-6 6',close:'M6 6l12 12M6 18 18 6',
 lock:'M6 10h12v10H6ZM8 10V7a4 4 0 1 1 8 0v3',
 star:'M12 2l3.1 6.35 7 1.02-5.08 4.94 1.2 6.98L12 18l-6.22 3.29 1.2-6.98L1.9 9.37l7-1.02Z',
 tick:'M4 12l5 5L20 6'
};
const svg=id=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[id]+'"/></svg>';
const pad=n=>String(n).padStart(2,'0');
const btn=(cmd,label,icon=cmd,disabled=false,word='')=>'<button title="'+label+'" aria-label="'+label+'" data-cmd="'+cmd+'" '+(disabled?'disabled':'')+'>'+svg(icon)+word+'</button>';
let store=true,data,view,l,r,route,fast=false,busy=false,topView=false,focus=-1,toastTimer,ctx;
try{data=Rail.restore(JSON.parse(localStorage.getItem(key)))}catch{store=false;data=Rail.restore()}
function save(){
 try{localStorage.setItem(key,JSON.stringify(data))}catch{if(store)notice('本地存档不可用，请勿关闭页面');store=false}
}
function notice(msg){
 clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').classList.add('show');
 toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2350)
}
function tone(freq,duration=.14,delay=0,type='sine',vol=.06){
 if(data.muted||!window.AudioContext)return;
 try{
  ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume();
  const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime+delay;
  o.type=type;o.frequency.value=freq;v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(vol,t+.014);
  v.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(v).connect(ctx.destination);o.start(t);o.stop(t+duration)
 }catch{}
}
function ring(){
 [523.25,659.25,784,1046.5].forEach((f,i)=>tone(f,.66,.114*i))
}
function select(id){focus=id;view.select(id)}
function update(){
 route=Rail.trace(l,r);view.light(route.ready);save();
 const msg=busy?'列车行驶中':route.ready?'线路接通，可以发车了':route.linked?'还有信件没有经过，试试绕道':
  l.n===0?'点击圆盘旋转铁轨，连通列车与车站':l.n===1?'沿铁轨找断点，每次顺时针转动 90°':
  l.n===5?'十字轨只能直行，同一格可以经过两次':l.n>=10?'同色齿轮一起转，记得经过所有信件':'让列车经过所有金色信件，再驶入车站';
 const brand='<div class="brand"><b>'+svg('train')+'</b><div>云上列车<small>CLOUD RAIL</small></div></div>';
 ui.innerHTML='<header>'+brand+'<nav>'+btn('top',topView?'恢复斜视':'俯视轨道')+btn('map','线路图','map',busy)+btn('volume',data.muted?'开启声音':'关闭声音',data.muted?'mute':'volume')+btn('help','乘车指南','help',busy)+'</nav></header>'+
 '<section><div class="prompt '+(route.ready?'ready':'')+'">'+(route.ready?svg('tick'):'')+msg+'</div>'+
 '<div class="ticket"><div class="place"><strong>'+pad(l.n+1)+'</strong><div><small>'+l.chapter+' · 第 '+(l.n%5+1)+' 站</small><h1>'+l.title+'</h1></div></div>'+
 '<div class="moves"><small>旋转次数</small><b>'+data.ops.length+'</b><span> / '+l.par+'</span></div>'+
 '<aside>'+btn('undo','撤销','undo',busy||!data.ops.length,'撤销')+btn('reset','重来','reset',busy,'重来')+btn('hint','提示','hint',busy||route.ready,'提示')+'</aside>'+
 '<button class="go '+(route.ready?'lit':'')+'" data-cmd="go" '+(busy&&fast?'disabled':'')+'>'+(busy?(fast?'快进中':'快进'):'发车 '+svg('go'))+'</button></div></section>'
}
function openLevel(n,reset=true){
 clearTimeout(toastTimer);$('toast').classList.remove('show');
 if(reset){data.ops=[];data.hint=false}
 data.n=n;l=Rail.level(n);busy=topView=false;
 r=data.ops.reduce((a,id)=>Rail.turn(l,a,id),l.initial);
 view.load(l,r);select(-1);update()
}
function turn(id){
 if(busy||!l.tiles[id])return;
 if(l.tiles[id].kind==='X'){notice('十字轨固定，列车从对面驶出');return}
 select(-1);r=Rail.turn(l,r,id);data.ops.push(id);view.rotate(r);update();
 tone(223,.109,0,'triangle');tone(736,.078,.036,'triangle',.039);
 if(route.ready)ring()
}
function show(title,sub,content,actions,close='close'){
 modal.innerHTML='<div class="heading"><div><small>'+sub+'</small><h2>'+title+'</h2></div>'+btn(close,'关闭','close')+'</div>'+content+'<footer>'+actions+'</footer>';
 if(!modal.open)modal.showModal()
}
const action=(cmd,title)=>'<button data-cmd="'+cmd+'">'+title+'</button>';
function stars(n){return '<div class="stars">'+[1,2,3].map(i=>'<i class="'+(i<=n?'gold':'')+'">'+svg('star')+'</i>').join('')+'</div>'}
function map(){
 const total=data.best.reduce((s,a)=>s+a,0);
 let html='';
 for(let j=0;j<3;j++){
  html+='<h3>'+Rail.chapters[j]+'</h3><div class="levels">';
  for(let i=j*5;i<j*5+5;i++){
   html+='<button title="'+Rail.titles[i]+'" data-cmd="level '+i+'" '+(i>data.best.length?'disabled':'')+' class="'+(i===l.n?'current':'')+'">'+
    (i>data.best.length?svg('lock'):pad(i+1)+stars(data.best[i]||0))+'</button>'
  }
  html+='</div>'
 }
 show('线路图','已到达 '+data.best.length+' / 15　 ·　星章 '+total+' / 45',html+(store?'':'<p>浏览器存储不可用，进度仅在本页有效。</p>'),
 (data.best.length?action('journal','旅途手记'):'')+action('close','回到列车'))
}
function journal(){
 show('旅途手记','云上邮路　 / 　'+data.best.length+' 封',data.best.map((_,i)=>{
  const v=Rail.level(i);return '<h3>'+pad(i+1)+'　'+v.title+'</h3><p>'+v.note+'</p>'
 }).join(''),action('map','线路图')+action('close','继续旅行'));modal.scrollTop=0
}
function help(){
 show('乘车指南','CLOUD RAIL　 / 　01 — 15',
 '<p>十五年前，一列邮车被困在山谷里。今天你要重开这条线路，送完剩下的信，寻找失联的母亲。</p>'+
 '<h3>旋转与发车</h3><p>点圆盘顺时针旋转 90°。从车头出发，沿途经过所有金色信件，连到钟楼车站再发车。不必用上全部轨道。十字轨只能直行，同色齿轮会一起转动。</p>'+
 '<h3>每站三枚星章</h3><p>送达、步数不超过目标、未使用提示各得一枚。提示会标出下一块要转的圆盘。重来可以重新挑战三枚星章。</p>'+
 '<p>方向键选轨，空格旋转，Z 撤销，H 提示，V 俯视，回车发车。切换车站后仅保留成绩和手记。</p>',action('close','知道了'))
}
function arrive(){
 busy=false;
 const starsWon=Rail.stars(l,data.ops.length,data.hint),last=l.n===14;
 data.best[l.n]=Math.max(starsWon,data.best[l.n]||0);save();
 ring();update();
 show(last?'回家的汽笛':l.title+' · 到站',last?'终章　 / 　十五站全线通车':'旅途手记　 / 　'+pad(l.n+1),
 '<div class="reward">'+stars(starsWon)+'</div><p>'+l.note+'</p><small>旋转 '+data.ops.length+' / '+l.par+' 次　 ·　'+(data.hint?'使用过提示':'独立完成')+'</small>',
 action('reset','再玩一次')+action(last?'journal':'next',last?'回顾旅程':'下一站 '+svg('go')),'reset')
}
let pulse;
function command(cmd){
 const [c,arg]=cmd.split(' ');
 if(c==='volume'){data.muted=!data.muted;tone(730);update();return}
 if(c==='top'){topView=view.overhead();update();return}
 if(busy&&c==='go'){fast=true;view.express();update()}
 if(busy)return;
 if(c==='map'){map();return}
 if(c==='help'){help();return}
 if(c==='journal'){if(modal.querySelector('.reward'))openLevel(l.n);journal();return}
 if(c==='level'&&+arg!==l.n&&data.ops.length&&!route.ready){
  show('换乘到'+Rail.titles[+arg]+'？','线路图','<p>本站未完成的旋转记录将被清除，已获得的星章会保留。</p>',action('map','返回')+action('switch '+arg,'确认换乘'));return
 }
 modal.close();
 switch(c){
  case 'next':openLevel(l.n+1);break;
  case 'switch':case 'level':if(+arg!==l.n)openLevel(+arg);break;
  case 'undo':
   if(!data.ops.length)break;
   data.ops.pop();select(-1);r=data.ops.reduce((a,id)=>Rail.turn(l,a,id),l.initial);
   view.rotate(r);tone(188);update();break;
  case 'reset':openLevel(l.n);break;
  case 'hint':
   if(route.ready)break;
   data.hint=true;select(Rail.solve(l,r)[0]);tone(660);notice('旋转橙色标记的圆盘');update();break;
  case 'go':
   if(!route.ready){
    notice(route.linked?'线路还没经过所有信件':'轨道还没接通，从车头沿线检查');tone(146,.27);break
   }
   fast=false;busy=true;select(-1);update();tone(522,.9);tone(659,.84,.08);
   pulse=setInterval(()=>tone(95,.14,0,'triangle',.037),176);
   view.depart(route.path,()=>{clearInterval(pulse);arrive()});break
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b)command(b.dataset.cmd)});
modal.addEventListener('cancel',e=>{if(modal.querySelector('.reward')){e.preventDefault();command('reset')}});
canvas.addEventListener('pointermove',e=>{
 if(!view||busy)return;
 const id=view.pick(e.clientX,e.clientY);
 view.hover(id);canvas.style.cursor=id<0?'default':'pointer'
});
canvas.addEventListener('pointerleave',()=>view?.hover(-1));
canvas.addEventListener('click',e=>{if(view)turn(view.pick(e.clientX,e.clientY))});
document.addEventListener('keydown',e=>{
 if(!view||modal.open||busy||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.target.closest('button')&&['Enter',' '].includes(e.key))return;
 const k=e.key.toLowerCase(),cmd={z:'undo',v:'top',h:'hint',enter:'go',escape:'map'}[k];
 if(cmd){command(cmd);e.preventDefault();return}
 if(k===' '){e.preventDefault();const id=focus;turn(id);select(id);return}
 let a=['arrowright','arrowdown','arrowleft','arrowup'].indexOf(k);
 if(a<0)return;
 if(innerWidth/innerHeight<.85)a=(a+1)%4;
 e.preventDefault();
 const t=l.tiles[focus],first=l.tiles.find(v=>v.period>1);
 if(!t){select(first.id);return}
 const score=v=>{
  const x=v.x-t.x,z=v.z-t.z,b=x*Rail.dx[a]+z*Rail.dz[a];
  return b>0?b+Math.abs(x*Rail.dz[a]-z*Rail.dx[a])*3:Infinity
 };
 const next=l.tiles.filter(v=>v.period>1&&isFinite(score(v))).sort((u,v)=>score(u)-score(v))[0];
 if(next)select(next.id)
});
try{
 view=railway(canvas);openLevel(data.n,false);
 addEventListener('resize',view.resize);
 function loop(t){view.frame(t);requestAnimationFrame(loop)}loop(0);
 if(!store)notice('请开启浏览器存储以自动保存进度')
}catch(e){ui.textContent='无法载入列车，请尝试开启硬件加速并使用支持 WebGL 2 的新版 Edge 或 Chrome。';console.error(e)}
