'use strict';
function Fair({panel,btn,read,play,ping,win}){
 const B=Boroughs;
 let id,tier,type,state,elapsed;
 const $=s=>document.querySelector(s),dirs=['↑','→','↓','←'];
 const instructions={
   heat:'看准游标进入金色区域再落手，成功三次。失手可重试。',
   flight:'用左右键或按钮移到亮起的航道，穿过五面旗。错过一面也能继续。',
   echo:'记住亮起的图案，依次按回去。可以反复观看。',
   slide:'用方向键或按钮滑到右下方的金星。碰到障碍或边沿才会停住。',
   pairs:'翻开两张相同的牌，找齐所有搭档。',
   pour:'先点来源，再点去处。每次倒到器皿满或水倒完，任意一杯达到指定刻度即可。',
   thread:'从发光的线头出发，每次连接上下左右相邻的一格，走过所有空格，不能折返。'
 };
 const symbols=[['杏','炭','饼','炉'],['鲤','风','舟','旗'],['铸','火','钟','铜'],['星','云','夜','月'],['芽','雨','苔','叶'],['霜','雪','冰','风'],['牡','羽','扇','蝶','歌','帷'],['印','勺','瓶','书'],['海','贝','石','潮'],['蜡','针','声','纹','匣','鼓'],['鹿','泉','月','尘'],['针','线','扣','革'],['蜜','花','蜂','糖'],['竹','溪','林','笛'],['轴','芯','齿','轮'],['书','印','页','笺'],['藕','瓣','叶','莲'],['影','雪','灯','旗'],['狐','鹤','鹿','猫','兔','狼'],['茶','汽','炉','杯'],['东','西','夜','晨']];
 function start(){
   id=read().id;tier=B.variant(id);type=B.hot(id);elapsed=0;
   const cards=symbols[id].slice(0,4+tier);
   state={round:0,lap:0,lane:1,match:[],open:[],sequence:[],at:0,position:0,trail:[[0,3,15][tier]],source:-1,message:''};
   if(type==='pairs'){
     state.cards=[...cards,...cards];
     for(let i=state.cards.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[state.cards[i],state.cards[j]]=[state.cards[j],state.cards[i]]}
   }
   if(type==='echo')state.sequence=Array.from({length:4+tier},()=>Math.floor(Math.random()*4));
   if(type==='pour')state.v=[B.pours[tier][0][0],0,0];
   draw();
 }
 const tile=(i,t,c='')=>btn('fair-'+i,t,c);
 const aim=()=>[.29,.72,.49,.35,.79][(state.round+tier)%5];
 const lane=()=>[0,2,1,2,0,1,0,1,2][(state.lap+id)%9];
 const beat=()=>.5+.47*Math.sin(elapsed*(2.45+tier*.35));
 function draw(){
   const s=state;let body='';
   if(type==='heat')body='<div class="gauge"><i style="left:'+(aim()*100)+'%"></i><b></b></div>'+tile(0,['打开炉门','落针','斟茶'][tier],'primary');
   if(type==='flight')body='<div class="race"><i>⚑</i><b>◆</b></div><div class="bar">'+tile(0,'◀ 左移')+tile(1,'右移 ▶')+'</div>';
   if(type==='echo')body='<div class="bar pads">'+symbols[id].map((v,i)=>tile(i,v)).join('')+'</div>'+tile(8,'再看一遍');
   if(type==='pairs')body='<div class="cards">'+s.cards.map((v,i)=>tile(i,s.match.includes(i)||s.open.includes(i)?v:'✦',s.match.includes(i)?'won':s.open.includes(i)?'selected':'')).join('')+'</div>';
   if(type==='slide')body='<div class="fgrid ice">'+B.lanes[tier].join('').split('').map((v,i)=>'<b class="'+(v==='#'?'rock':'')+'">'+(i===s.position?'◆':i===24?'★':'')+'</b>').join('')+'</div><div class="bar">'+dirs.map((v,i)=>tile(i,v)).join('')+'</div>';
   if(type==='pour'){
    const [cap,target]=B.pours[tier];
    body='<b>目标　'+target+' 格</b><div class="cups">'+s.v.map((v,i)=>tile(i,'<i style="height:'+v*100/cap[i]+'%"></i><b>'+v+' / '+cap[i]+'</b>',i===s.source?'active':'')).join('')+'</div>';
   }
   if(type==='thread')body='<div class="fgrid stitch">'+Array.from({length:16},(_,i)=>tile(i,s.trail.includes(i)?s.trail.indexOf(i)+1:'✧',s.trail.at(-1)===i?'selected':s.trail.includes(i)?'won':'')).join('')+'</div>'+tile(16,'撤一步');
   panel('fair',B.rows[id].game,'<p>'+instructions[type]+'</p><div class="playfield">'+body+'<div id="score"></div></div><div class="bar">'+btn('restart','重新开始')+btn('close','回到街区')+'</div>');tick(0);
 }
 function tick(dt){
   const s=state;elapsed+=dt;
   if(type==='heat')$('.gauge b').style.left=beat()*100+'%';
   if(type==='flight'){
     const duration=1.64-tier*.16;
     if(elapsed>=duration){
       if(s.lane===lane()){ping(880,.22);if(++s.round===5)return win()}
       else ping(185,.15);
       elapsed=0;s.lap++;
     }
     const flag=$('.race i');
     flag.style.left=(lane()+.5)*100/3+'%';flag.style.top=elapsed/duration*85+'%';
     $('.race b').style.left=(s.lane+.5)*100/3+'%';
   }
   if(type==='echo'){
     const n=Math.floor(elapsed/.73),on=elapsed%.73<.52;
     document.querySelectorAll('.pads button').forEach((b,i)=>b.classList.toggle('selected',on&&s.sequence[n]===i));
     s.message=n<s.sequence.length?'请先看一遍':'轮到你了　'+s.at+' / '+s.sequence.length;
   }
   const score=$('#score');
   const info=['heat','flight'].includes(type)?'已完成　'+s.round+' / '+(type==='heat'?3:5):s.message;
   if(score&&score.textContent!==info)score.textContent=info;
 }
 function act(i){
  const s=state;
  if(type==='heat'){
    if(Math.abs(beat()-aim())<=.126){ping(740,.13);if(++s.round===3)return win();draw()}
    else {ping(187,.14);$('.gauge').animate([{opacity:.2},{opacity:1}],260)}
    return;
  }
  if(type==='flight'){s.lane=Paint.clamp(s.lane+(i?1:-1),0,2);return}
  if(type==='echo'){
    if(i===8){elapsed=0;s.at=0;return}
    if(i>=4||elapsed<s.sequence.length*.73)return;
    if(i===s.sequence[s.at]){
      $('.pads').children[i].animate([{background:'#f4b261'},{background:'#1b4844'}],260);
      if(++s.at===s.sequence.length)return win();
    }else{ping(185);s.at=0;elapsed=0}
    return;
  }
  if(type==='pairs'){
    if(s.open.includes(i)||s.match.includes(i))return;
    if(s.open.length===2)s.open=[];
    s.open.push(i);
    if(s.open.length===2&&s.cards[i]===s.cards[s.open[0]]){
      s.match.push(...s.open);s.open=[];ping(820,.16);if(s.match.length===s.cards.length)return win()
    }
  }
  if(type==='pour'){
    if(s.source===-1)s.source=i;
    else{
     s.v=B.transfer(s.v,B.pours[tier][0],s.source,i);s.source=-1;
     if(s.v.includes(B.pours[tier][1]))return win();
    }
  }
  if(type==='slide'){
    s.position=B.move(B.lanes[tier],s.position,i);
    if(s.position===24)return win();
  }
  if(type==='thread'){
    const prev=s.trail.at(-1);
    if(i===16){if(s.trail.length>1)s.trail.pop()}
    else if(!s.trail.includes(i)&&Math.abs(i%4-prev%4)+Math.abs((i>>2)-(prev>>2))===1)s.trail.push(i);
    if(s.trail.length===16)return win();
  }
  draw();
 }
 function key(k){
   if(type==='heat'&&['e',' ','enter'].includes(k))act(0);
   if(type==='flight'&&['d','a','arrowleft','arrowright'].includes(k))act(['a','arrowleft'].includes(k)?0:1);
   if(type==='slide'){
    const d=['arrowup','arrowright','arrowdown','arrowleft','w','d','s','a'].indexOf(k);if(d>=0)act(d%4);
   }
   if(type==='echo'&&/^[1-4]$/.test(k))act(Number(k)-1);
 }
 return {start,tick,act,key};
}
