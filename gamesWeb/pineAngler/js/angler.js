'use strict';
function fishArt(f){
 const canvas=document.createElement('canvas');canvas.width=88;canvas.height=48;
 const c=canvas.getContext('2d'),{floor,abs,cos,sin,PI}=Math;
 function dye(a,n){
  return '#'+[16,8,0].map(i=>Fish.clamp(((a>>i)&255)+n,0,255).toString(16).padStart(2,'0')).join('')
 }
 function dot(x,y,k,w=1,h=1){c.fillStyle=k;c.fillRect(floor(x),floor(y),w,h)}
 const base=f.base,mark=f.mark,outline='#152836',b=dye(base,0),m=dye(mark,0),rim=dye(mark,-32);
 const H=[8,12,8,11,10,9][f.rank],Y=24;
 let seed=21+f.id,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function fin(x,y,w,h,slant){
  for(let i=0;i<w;i++){
   const d=floor(abs(h)*(1-i/w)**.58);
   for(let j=0;j<=d;j++){
    dot(x+i+j*slant,y+j*Math.sign(h),i===0||j===d?outline:i%4?m:dye(mark,33),2)
   }
  }
 }
 fin(34,Y-H+3,23,f.rank===5?-13:-8,.53);fin(36,Y+H-2,9,8,.72);fin(51,Y+H-3,10,6,.63);
 const fork=f.id%3;
 for(let i=0;i<20;i++){
  const h=floor(3+i*.55),cut=floor(Math.max(0,(i-12)*(1.32-fork*.34)));
  for(let j=-h;j<=h;j++){
   if(abs(j)<cut)continue;
   dot(63+i,Y+j,abs(j)===h||i===19||abs(j)===cut&&cut?outline:(i+j)%5?m:dye(mark,32))
  }
 }
 for(let i=0;i<=61;i++){
  const t=i/61,span=H*(.25+.82*powSin(t)*(1.27-.61*t)),end=Y+floor(sin(t*5));
  const y0=floor(end-span),y1=floor(end+span);
  const bars=[0,3].includes(f.rank);
  for(let y=y0;y<=y1;y++){
   let k=(y-y0)/(y1-y0),col=dye(base,k<.33?-32:k<.71?0:40);
   if(i>14){
    if(bars&&k<.56+.22*cos(i*.6)&&i%8<3)col=m;
    if(!bars&&abs(k-.52)<.095)col=dye(mark,25);
    if((i+y)%4===0&&y%2===0&&rand()>.3)col=dye(base,36);
    if(rand()<.073&&k<.45)col=rim
   }
   if(k>.81)col='#ffe7b5';
   if(y===y0||y===y1||!i)col=outline;
   dot(i+7,y,col)
  }
  if(i<13)dot(7+i,y0+2,b);
 }
 function powSin(t){return Math.sqrt(Math.max(0,sin(t*PI)))}
 for(let y=-6;y<7;y++)dot(21+floor(2*cos(y*.37)),Y+y,rim);
 fin(24,25,7,7,1.35);
 dot(12,19,outline,6,6);dot(13,20,'#ffc04f',4,4);dot(13,20,outline,3,3);dot(13,20,'#ffffff');
 dot(6,25,outline,6,1);dot(8,28,'#ffe7b5',5,1);
 return canvas.toDataURL()
}
function tackle(lake){
 const {c,box,ring,disk}=lake,{floor,sin,cos,PI}=Math,clamp=Fish.clamp;
 function line(x,y,u,v,ink,thick=1){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
  for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,thick,thick,ink)
 }
 function ripple(t,x,y,strength){
  for(let i=0;i<3;i++){
   const q=(t*.65+i/3)%1;
   c.globalAlpha=(1-q)*.71;ring(x,y,q*strength+3,'#c6f7e6')
  }
  c.globalAlpha=1
 }
 function drops(t,x,y,k){
  for(let i=0;i<16;i++){
   const a=(t*1.6+i*.071)%1,side=i%2?1:-1;
   box(x+side*(6+i*1.5)*a,y-k*(5+i*1.43)*4*a*(1-a),1+i%2,2,'#d4f9f2')
  }
 }
 function draw(t,a,held,s,aim,sprites){
  const w=lake.w,h=lake.h;
  const phase=a?.phase||'idle',fight=phase==='fight',casting=phase==='cast',bite=phase==='bite';
  const ts=a?.t||0,age=casting?clamp(ts/.7,0,1):1;
  const pull=fight?a.tension/100:0;
  let mouth=null;
  let x=a?a.x*w:w*(aim?.x??.48),y=a?a.y*h:h*(aim?.y??Fish.waterY[s.zone]);
  const blink=bite?1:phase==='wait'?Math.max(0,sin(ts*6))**8:0;
  if(fight){
   x+=sin(ts*2.18)*w*.085*(1-a.progress*.007);y+=(h*.84-y)*a.progress*.009;
   y+=sin(ts*7)*2
  }
  if(!a){
   const f=sin(t*3);
   c.globalAlpha=.82;
   ring(x,y,13+f*2,'#ffefbc');ring(x,y,21+f*2,'#ffe5a2');
   box(x-1,y-1,3,3,'#fffbd8');
   for(let i of [-1,1]){box(x+i*26-2,y,5,1,'#fffbd5');box(x,y+i*10-2,1,5,'#fffbd5')}
   c.globalAlpha=1
  }else if(!casting){
   ripple(t,x,y,fight?44:24);
   if(fight && sprites[a.fish.id].naturalWidth){
    const leap=(ts+2.8)%4.7,up=leap<.83?sin(leap*PI/.83):0;
    const size=(w<380?38:53)+a.size*.27;
    mouth=y+4-up*size*.77;
    c.save();c.translate(x,mouth);
    c.scale(cos(ts*2.18)>0?-1:1,1);
    c.rotate(up*cos(leap*PI/.83)*1.28+.1*sin(ts*18));
    c.globalAlpha=.18+.82*up;
    c.drawImage(sprites[a.fish.id],-size*.13,-size*.28,size,size*.55);
    c.restore()
   }
   if(fight||bite){
    c.globalAlpha=.37;disk(x+8,y+2,17,4,'#07333d');c.globalAlpha=1;drops(ts,x,y,bite?.6:held?.98:.38)
   }
   if(phase==='wait'&&ts<.52)drops(ts,x,y,.5)
  }
  lake.front();
  // Segment taper and a quadratic bend pull the tip toward the moving fish.
  const scale=clamp(w/610,.68,1.33);
  const sx=w*.855,sy=h+10,wind=sin(t*1.7)*.007;
  const sweep=casting?sin(PI*age)*.23:0;
  const tx=w*(.617+wind+sweep-pull*.092),ty=h*(.428+wind-sweep+pull*.075-(fight?.09:0));
  const mx=w*(.722+sweep*.45),my=h*(.66-pull*.29-sweep*.44+wind);
  function point(k){
   const d=1-k;
   return [sx*d*d+mx*2*k*d+tx*k*k,sy*d*d+my*2*k*d+ty*k*k]
  }
  if(casting){x=tx+(x-tx)*age;y=ty+(y-ty)*age-44*sin(age*PI)}
  let tipX=tx,tipY=ty;
  if(a){
   const floatY=y-13+blink*5+sin(t*4),sag=fight?2:9;
   for(let i=0;i<36;i++){
    const q=(i+1)/36,u=tx+(x-tx)*q,v=ty+((mouth??(floatY-4))-ty)*q+sag*4*q*(1-q);
    line(tipX,tipY,u,v,'#fff9d9ce');tipX=u;tipY=v
   }
   if(!fight){
    box(x-1,floatY-6,2,10,'#182635');box(x-2,floatY,5,10,'#1e322f');
    box(x-1,floatY,3,7,'#fff4d6');box(x-1,floatY-5,2,5,'#ff5021');
    box(x-3,floatY+6,7,4,'#ef4526');box(x-2,floatY+10,5,2,'#eab751')
   }
  }else{
   line(tx,ty,tx-3,ty+h*.127,'#fffaddc9');
   box(tx-4,ty+h*.127,2,10,0x25323e);box(tx-5,ty+h*.127,4,5,0xf44828);box(tx-5,ty+h*.127+5,4,3,0xffebbd);
   line(tx-3,ty+h*.127+9,tx-3,ty+h*.127+16,0x142f41);
   box(tx-6,ty+h*.127+16,4,1,0x142f41);box(tx-6,ty+h*.127+14,1,2,0x142f41)
  }
  const ink=0x101c28,metal=0xf5b756;
  let prev=point(.16);prev[0]-=7;
  for(const k of [.26,.43,.6,.745,.866,.949,1]){
   const [u,v]=point(k),d=(1-k)*5+1;
   line(prev[0],prev[1],u-d-1,v,'#fff4bdc2');prev=[u-d-1,v];
   disk(u-d,v,d,d,ink);disk(u-d,v,d*.57,d*.57,0xbc9b57)
  }
  let [rx,ry]=point(.18);rx-=14*scale;ry+=6;
  line(rx,ry,sx-6,sy-24,ink,5);
  for(let j=0;j<4;j++)disk(rx-j*2,ry+j*2,(17-j)*scale,(15-j)*scale,[ink,0x556272,0xc68136,ink][j]);
  for(let j=0;j<5;j++)ring(rx-3,ry-5+j*2,12*scale,0xf5da8b);
  disk(rx-7,ry+5,10*scale,10*scale,ink);disk(rx-7,ry+5,7*scale,7*scale,0x4f6975);disk(rx-7,ry+5,3,3,metal);
  const rot=fight&&held?t*12:2.7;
  line(rx-7,ry+5,rx-7+22*cos(rot),ry+5+22*sin(rot),ink,4);
  disk(rx-7+22*cos(rot),ry+5+22*sin(rot),5,4,0x85442c);
  for(let j=0;j<3;j++)for(let i=0;i<=330;i++){
   const k=i/330,[u,v]=point(k),size=(k<.14?11:k<.23?7:4.7-k*3.9)*scale;
   const brass=[.14,.21,.255,.415,.59,.738,.86,.947,.98].some(pos=>Math.abs(pos-k)<.009);
   const col=k<.14?0xb66b37:k<.245?0x384350:brass?metal:s.gear[0]===3?0x2c735a:0x954128;
   const width=j===0?size+1:j===1?size*.72:size*.23;
   const off=j<2?-width:-size*.625;
   box(u+off,v-width,Math.max(1,width*2),Math.max(1,width*2),j===0?ink:j===1?col:brass?0xffe691:k<.14?0xe1a45d:0xe88a44)
  }
 }
 return draw
}

// Render a printable field sheet separately from the live lake.
function logbook(s,images){
 const page=document.createElement('canvas');page.width=1440;page.height=1700;
 const c=page.getContext('2d');c.imageSmoothingEnabled=false;
 function rect(x,y,w,h,ink){c.fillStyle=ink;c.fillRect(x,y,w,h)}
 function write(txt,x,y,size,ink,weight=600,align='left'){
  c.fillStyle=ink;c.font=weight+' '+size+'px "Microsoft YaHei",sans-serif';c.textAlign=align;c.fillText(txt,x,y)
 }
 const dark='#112f3b',mint='#95d9c2',ivory='#fff1cd',gold='#ffca5c';
 rect(0,0,1440,1700,dark);
 const known=Fish.kinds(s),total=s.records.reduce((a,b)=>a+b.count,0);
 write('P I N E   A N G L E R     /     F I E L D   N O T E S',64,67,22,gold);
 write('松湖垂钓 · 钓获手记',60,149,64,ivory);
 write(known+' / 18 种',1370,92,45,gold,700,'right');
 write('累计钓获 '+total+' 尾',1370,148,29,mint,500,'right');
 for(let i=0;i<3;i++){
  const y=205+i*467;
  const theme=['#8ad4bd','#ffae78','#99bff4'][i];
  rect(64,y-5,1312,2,'#396473');
  write('0'+(i+1)+'   '+Fish.lakes[i],64,y+53,36,theme);
  write(Fish.kinds(s,i)+' / 6',1372,y+53,28,theme,600,'right');
  for(let j=0;j<6;j++){
   const id=i*6+j,f=Fish.species[id],rec=s.records[id],x=64+442*(j%3),a=y+82+181*Math.floor(j/3);
   rect(x,a,426,164,'#1e4551');
   rect(x,a,5,164,rec.count?theme:'#41616d');
   if(!rec.count)c.globalAlpha=.15;
   c.drawImage(images[id],x+12,a+33,176,96);
   c.globalAlpha=1;
   write(f.name,x+196,a+55,28,ivory);
   write(rec.count?rec.best+' cm   ·   '+rec.count+' 尾':'尚未记录',x+196,a+98,23,rec.count?gold:'#a9bec3');
   write(Fish.zones[f.zone]+'   /   '+Fish.baits[f.bait],x+196,a+134,21,mint,500)
  }
 }
 rect(64,1605,1312,2,'#396473');
 write('看过，画过，放它回去。',64,1661,25,ivory,500);
 write(known===18?'全鱼种纪念':'护湖人的笔记',1374,1661,25,gold,700,'right');
 return page
}
