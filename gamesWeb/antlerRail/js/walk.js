'use strict';
function Walk({read,keys,btn,save,play,say,panel,toast,ping,start}){
 const B=Boroughs,R=Rail,W=World.stops,root=document.querySelector('#walk'),canvas=document.querySelector('#world'),c=canvas.getContext('2d');
 let goal,near,cam,face=1,stride=0,points=[],active=-1;
 // Footprint of the open square within each illustration, in 1024 × 512 local coordinates.
 const bounds=[
 [95,278,917,461],[113,241,900,469],[126,228,915,467],[114,240,908,459],[131,220,898,472],[85,222,940,450],[117,282,902,461],[117,215,913,468],[121,243,919,453],
 [107,234,908,472],[108,227,937,447],[101,228,926,467],[111,225,906,456],[120,227,917,449],[144,233,886,455],[123,239,899,470],[128,242,903,459],[93,220,924,453],[110,220,920,470],[132,261,889,462],[110,218,914,445]];
 const sprites=B.hosts;
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const limit=Paint.clamp;
 const art=i=>Paint.art('yard'+Math.floor(i/3));
 const row=p=>B.rows[p.id];
 function populate(){
  const p=read(),id=p.id,s=p.street,r=row(p),[left,top,right,bottom]=bounds[id];
  const leftHost=[0,2,5,7,10,13,14,18,19].includes(id);
  const hx=leftHost?330+id*7%86:677-id*9%74;
  points=[
   {k:'host',x:hx,y:top+21+(id*21)%56,n:sprites[id],label:r.host+' · '+r.game},
   {k:'post',x:leftHost?760:267,y:top+75+(id*37)%80,n:B.letter[id][2],label:(B.hasMail(p,id)?'递信 · ':'')+B.letter[id][3]},
   {k:'path',x:right-52,y:top+69,label:'巷口 ›'},
   {k:'find',x:[220,792,616,400,697,574,331][id%7],y:bottom-18-(id*13)%38,label:'拾取'},
   {k:'exit',x:left+55,y:bottom-42,label:'‹ 月台'}
  ];
  if(Math.abs(points[3].x-points[1].x)<78)points[3].x=leftHost?420:620;
  if(Math.abs(points[2].x-points[1].x)<96)points[1].x-=86;
  active=id;goal=null;near=null;
  s.x=limit(s.x,left,right);s.y=limit(s.y,top,bottom);
  root.innerHTML='<div class="borough"><strong>'+r.name+'</strong><small>'+W[id].name+'　·　'+r.architecture+'</small></div><div class="walknav">'+btn('album','风俗册')+btn('leave','回月台')+'</div><div class="walklabels"></div><div class="walkrail">'+btn('walk-host',r.game)+btn('walk-post',B.hasMail(p,id)?'投递来信':'问邮')+btn('walk-find',p.relics.includes(id)?'遗珍 ✓':'寻宝')+btn('walk-path','穿巷 ›')+'</div><div class="interact"></div>';
  root.querySelector('.walklabels').innerHTML=points.map(q=>q.k==='find'?'<i></i>':btn('walk-'+q.k,q.label,q.k==='host'?'local':'')).join('');
 }
 function enter(){
   const p=read();p.street={x:512,y:367};R.add(p.explored,p.id);save();play();
 }
 function resume(){
   const p=read();root.hidden=!p.street;
   if(p.street){populate();document.getElementById('loading').hidden=true;art(p.id)}
   else active=-1;
 }
 function leave(){
  const p=read();p.street=null;active=-1;save();play();
 }
 function route(){
   const p=read(),dest=B.next(p.id),prev=B.before(p.id);
   const link=i=>R.lock(p,i)?'<p>封路　'+R.lock(p,i)+'</p>':btn('alley-'+i,'前往'+B.rows[i].name+'　·　'+W[i].name);
   panel('alley','穿街小径','<p>沿行邮员的旧路步行，穿过相邻街区。留意街区里的「递信」标志。</p><div class="rows">'+link(dest)+link(prev)+btn('close','留下走走')+'</div>');
 }
 function cross(i){
  const p=read();
  if(![B.next(p.id),B.before(p.id)].includes(i)||!R.arrive(p,i))return;
  enter();
 }
 function visit(k){
  goal=null;
  const p=read(),i=p.id,r=row(p),src=B.before(i),dest=B.next(i),j=B.ring(i);
  if(k==='host')return say([[sprites[i],r.custom,r.host]],null,[[p.badges.includes(i)?'再试一次':'参加'+r.game,start],['随便逛逛',()=>{}]]);
  if(k==='path')return route();
  if(k==='exit')return leave();
  if(k==='find'){
    R.add(p.relics,i);save();ping(850,.35);
    const a=[[-1,r.lore,'街巷遗珍 · '+r.relic]];
    if(p.relics.length===21)a.push([0,'我给这二十一件小东西做了一个匣子。底下铺了层泥，好让它们知道自己还在家。']);
    return say(a);
  }
  if(k==='post'&&B.hasMail(p,i)){
    const received=i===10?[-1,'幼鹿小心地衔起'+B.gifts[src]+'，沿着水印一步一步走向描光人。','鹿影浅滩']:[B.letter[i][2],'是从'+B.rows[src].name+'来的'+B.gifts[src]+'。我去请收信人。',B.letter[i][3]];
    const a=[received,[-1,B.receipts[src],r.name+' · 回执']];
    R.add(p.delivered,src);
    if(B.rings[j].every(v=>p.delivered.includes(v)))a.push([20,'三封信都送到了。这条旧路又能印进邮册了。请收好一枚联邮章。','岑 · 行邮员']);
    if(B.complete(p)===7)a.push([20,'我曾经把一整节装满人的车厢编成零号。以为换一个数字，事情就能过去。','岑 · 行邮员'],[20,'今晚我挨站念了所有人的名字。明早的第一封信，我想用自己的名字寄。','岑 · 行邮员'],[0,'那就寄给我吧。我明天也上早班。']);
    save();return say(a);
  }
  const where=R.lock(p,dest)?'另一座尚未通行的街区':B.rows[dest].name;
  const message=p.delivered.includes(i)?'这封信有了回执。风俗册里能看到这条邮路还有哪些地方等着人去。':p.badges.includes(i)?'你的信要送去'+where+'。到巷口，沿小径就能找到路。':'跟'+r.host+'学一次'+r.game+'，就可以带上一封去'+where+'的信。';
  say([[points[1].n,B.letter[i][4],B.letter[i][3]],[-1,message,'行邮提示']]);
 }
 function win(){
   const p=read(),i=p.id,r=row(p),first=!p.badges.includes(i),d=B.next(i);
   if(first){R.add(p.badges,i);p.sparks+=3;save()}
   ping(910,.4);
   const a=[[-1,r.after,r.name+' · '+r.game]];
   if(first)a.push([-1,'获得「'+r.game+'」风俗章与 3 颗星火。带着'+B.gifts[i]+'，去'+(R.lock(p,d)?'尚未通行的街区':B.rows[d].name)+'找当地收信人。','风俗册 · '+p.badges.length+' / 21']);
   say(a);
 }
 function album(){
   const p=read(),i=p.id,r=row(p);
   const stamp=id=>{
    if(R.lock(p,id))return '<small>◇ 未明街区</small>';
    const l=B.rows[id],target=B.next(id),sent=p.delivered.includes(id);
    return '<details '+(i===id?'open':'')+'><summary>'+(p.badges.includes(id)?'✦ ':'◇ ')+W[id].name+' · '+l.name+'</summary><p>'+l.architecture+'　/　'+l.game+'</p>'+
     (p.explored.includes(id)?'<p>'+l.custom+'</p>':'')+(p.relics.includes(id)?'<p>遗珍「'+l.relic+'」　'+l.lore+'</p>':'')+
     (p.badges.includes(id)?'<p>'+(sent?'已投递':('待送往'+(R.lock(p,target)?'未明街区':B.rows[target].name)))+'　·　'+B.gifts[id]+'</p>':'')+(sent?'<p>回执　'+B.receipts[id]+'</p>':'')+'</details>';
   };
   panel('album','行邮风俗册','<p>风俗章 '+p.badges.length+'/21　遗珍 '+p.relics.length+'/21　邮路 '+B.complete(p)+'/7</p><div class="entries">'+B.rings.map((a,j)=>'<section><h3>邮路 '+(j+1)+'　·　'+a.filter(id=>p.delivered.includes(id)).length+' / 3</h3>'+a.map(stamp).join('')+'</section>').join('')+'</div>'+btn('close','回到'+r.name));
 }
 function aim(k,fromMap=false){
  const p=read(),q=points.find(v=>v.k===k);
  if(!q)return;
  if(!fromMap&&k==='find'&&!p.relics.includes(p.id)&&dist(p.street,q)>90){
    const dx=q.x-p.street.x,dy=q.y-p.street.y;
    return toast('寻找地面闪光　·　'+(Math.abs(dy)>25?dy>0?'南':'北':'')+(Math.abs(dx)>25?dx>0?'东':'西':''));
  }
  if(dist(p.street,q)<65)return visit(k);
  const gap=q.n?48:8,d=dist(p.street,q);
  goal={x:q.x+(p.street.x-q.x)*gap/d,y:q.y+(p.street.y-q.y)*gap/d,k};
 }
 function click(x,y){
   if(!cam)return;
   const t={x:x/cam.z+cam.x,y:y/cam.z+cam.y};
   const q=points.find(a=>Math.abs(a.x-t.x)<32&&t.y>a.y-(a.n?86:28)&&t.y<a.y+21);
   if(q)return aim(q.k,true);
   const [l,u,r,b]=bounds[read().id];goal={x:limit(t.x,l,r),y:limit(t.y,u,b)};
 }
 function key(k){
   if(k==='escape'||k==='b')return leave();
   if(k==='j')return album();
   if(k==='g')return aim('host');
   if(k==='shift')return keys.add(k);
   if(['e','enter',' '].includes(k))return near?visit(near.k):toast('靠近人物或闪光处调查');
   if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'].includes(k)){keys.add(k);goal=null}
 }
 function tick(dt,t,moving){
  const p=read(),id=p.id,s=p.street,im=art(id);
  if(active!==id)populate();
  const w=innerWidth,h=innerHeight,ratio=canvas.width/w,z=Math.max(w/1024,h/512);
  const viewW=w/z,viewH=h/z,[l,u,r,b]=bounds[id];
  const down=(a,b)=>Number(keys.has(a)||keys.has(b));
  let dx=0,dy=0;
  if(moving){
   dx=down('d','arrowright')-down('a','arrowleft');dy=down('s','arrowdown')-down('w','arrowup');
   if(goal){dx=goal.x-s.x;dy=goal.y-s.y}
   const len=Math.hypot(dx,dy),step=dt*(keys.has('shift')?310:202);
   if(goal&&len<=step+1){
     const dest=goal;goal=null;s.x=dest.x;s.y=dest.y;
     if(dest.k)visit(dest.k);dx=dy=0;
   }else if(len){
     s.x=limit(s.x+dx/len*step,l,r);s.y=limit(s.y+dy/len*step,u,b);stride+=step;if(dx)face=Math.sign(dx);
   }
  }
  const x=limit(s.x-viewW/2,0,1024-viewW),y=limit(s.y-viewH*.63,0,512-viewH);cam={x,y,z};
  c.setTransform(z*ratio,0,0,z*ratio,-Math.round(x*z*ratio),-Math.round(y*z*ratio));
  c.imageSmoothingEnabled=false;
  if(!im.naturalWidth){c.fillStyle='#173339';c.fillRect(0,0,1024,512);return}
  const sy=Math.floor(im.height/3);
  c.drawImage(im,3,sy*(id%3)+4,im.width-6,sy-8,0,0,1024,512);
  const actors=points.filter(a=>a.n).map(q=>({...q,look:q.x>s.x}));
  const guest=([0,4,5,10,12,16,17].includes(id)?23:6+id%14);
  if(guest!==sprites[id]&&guest!==points[1].n&&id%3!==2&&id!==6){
    const gx=points[0].x<512?l+155:r-155,gy=b-52;
    if(points.every(q=>dist(q,{x:gx,y:gy})>=76))actors.push({x:gx,y:gy,n:guest,look:gx>512,visitor:true});
  }
  actors.push({x:s.x,y:s.y,n:dx||dy?[1,2,3,2][Math.floor(stride/22)%4]:0,hero:true,look:face<0});
  for(const a of actors.sort((a,b)=>a.y-b.y)){
   if(id===16){
    const v=a.y+Math.sin(t*2+a.x)*1.5;
    c.lineWidth=1;c.strokeStyle='#d5fcffb8';c.beginPath();c.ellipse(a.x,a.y,48+Math.sin(t*3)*5,12,0,0,7);c.stroke();
    c.fillStyle='#226451';c.beginPath();c.ellipse(a.x,v+3,41,12,0,0,7);c.fill();
    c.fillStyle='#8bc24a';c.beginPath();c.ellipse(a.x,v,41,12,0,.58,6.27);c.lineTo(a.x,v);c.fill();
    for(let k=0;k<9;k++){
      const theta=k*.67+.67;c.beginPath();c.moveTo(a.x,v);c.lineTo(a.x+37*Math.cos(theta),v+10*Math.sin(theta));c.strokeStyle='#a5ee7d';c.stroke();
    }
   }
   c.fillStyle='#271c397a';c.beginPath();c.ellipse(a.x,a.y,19,4,0,0,Math.PI*2);c.fill();
   Paint.crop(a.n,c,a.x,a.y,Math.round((a.n===23?50:a.visitor?68:78)*(a.hero && a.n ? .94 : 1)),a.look);
  }
  for(const a of points.filter(q=>!q.n)){
    if(a.k==='find'&&p.relics.includes(id))continue;
    const v=6+Math.sin(t*4)*3;c.fillStyle=a.k==='find'?'#ffe369':'#fffde2';
    c.fillRect(a.x-v,a.y-4,2*v,3);c.fillRect(a.x-1,a.y-4-v,3,2*v);
  }
  // Local weather and luminous insects sit in front of the architecture.
  c.globalAlpha=.75;
  for(let k=0;k<40;k++){
   const frost=id===5||id===17,fire=[2,8,14].includes(id);
   const px=(k*397+t*(frost?23:7)+Math.sin(t+k)*8)%1024,py=((k*73+t*(fire?-24:frost?39:13))%512+512)%512;
   if(frost||fire||[0,4,10,13,16,20].includes(id)){
    c.fillStyle=frost?'#f8ffff':fire?(id===8?'#91fbff':'#ffb531'):id===13?'#e4fa6a':'#ffcccc';
    c.fillRect(px,py,frost?2:4,2);
   }else if([3,6,7,9,15,18,19].includes(id)){
    const b=2+Math.sin(t*2+k)*2;c.fillStyle='#ffedb6';
    c.fillRect(px-b,py,2*b,1);c.fillRect(px,py-b,1,2*b);
   }
  }
  c.globalAlpha=1;
  if(!moving||root.hidden)return;
  near=points.filter(q=>(q.k!=='find'||!p.relics.includes(id))&&dist(s,q)<68).sort((a,b)=>dist(s,a)-dist(s,b))[0];
  const label=root.querySelector('.interact'),content=near?btn('walk-'+near.k,'E　'+near.label):'';
  if(label.dataset.text!==content){label.innerHTML=content;label.dataset.text=content}
  const marks=root.querySelector('.walklabels').children;
  points.forEach((a,i)=>{
   const px=(a.x-x)*z,py=(a.y-y-(a.n?82:17))*z;
   marks[i].style.left=px+'px';marks[i].style.top=py+'px';marks[i].hidden=a===near||px<12||px>w-12;
  });
 }
 return {resume,enter,leave,tick,key,click,aim,album,cross,win};
}
