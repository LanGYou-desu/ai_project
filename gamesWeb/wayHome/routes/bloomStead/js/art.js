'use strict';
const Garden=(()=>{
let c,seed;
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
function shape(path,fill,stroke,w=1){
 const p=new Path2D(path);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
}
function oval(x,y,w,h,col,a=0){c.beginPath();c.ellipse(x,y,w,h,a,0,7);c.fillStyle=col;c.fill()}
function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function grad(y,h,...cols){const g=c.createLinearGradient(0,y,0,h);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g}
function flower(x,y,k,z){
 const [,p,m]=Game.plants[k];c.save();c.translate(x,y);c.scale(z,z);
 shape('M0 0 Q-4 -12 1 -29',null,'#385e37',2.8);
 for(let j=0;j<4;j++){const a=j%2?1:-1;oval(a*6-1,-5-j*4,9,3.8,j%2?'#6c9b39':'#96bc48',a*-.65)}
 if(k===2){
  for(let j=0;j<8;j++)oval(j%2?2:-2,-20-j*3,3.5,5,j%3?p:m,j%2?.5:-.5)
 }else{
  c.translate(1,-28);c.rotate(x);const n=k===3?5:8;
  for(let i=0;i<n;i++){c.rotate(6.283/n);oval(0,-6,k===3?6:4,7,p)}
  oval(0,0,5.5,5.5,m);oval(-1,-2,2,1.2,'#fff8b6')
 }
 c.restore()
}
function bush(x,y,r,k){
 oval(x,y,r,r*.54,'#2f6b4e');
 for(let i=0;i<23;i++){
  let a=rnd()*6.28,d=rnd()*.9;
  oval(x+Math.cos(a)*d*r,y-r*.2+Math.sin(a)*r*.43*d,r*.27,r*.27,['#3f8150','#559449','#79a63f','#91b649'][i%4])
 }
 for(let i=0;i<10;i++)oval(x+(rnd()-.5)*r*1.7,y-(rnd()*.75)*r,3,3,k%2?'#fff7bc':'#ff9c73')
}
function tree(x,y,r,p){
 box(x-r*.1,y-r*1.6,r*.21,r*1.6,'#875736');
 for(let i=0;i<10;i++)oval(x+(rnd()-.5)*r*1.3,y-r*(1.22+rnd()*1.4),r*.64,r*.78,p[i%3])
}
function mill(){
 c.save();c.translate(777,207);
 shape('M-41 8L-22 -96H22L44 10Z','#fff1c3','#a67448',3);
 shape('M12 -95L22 -96L44 10H18Z','#e3af72');
 shape('M-35 -90L-6 -131H9L36 -90Z','#bd5640','#903f32',4);
 box(-32,-87,65,7,'#854630');box(-7,-49,14,20,'#41707a');box(-5,-47,4,16,'#95dad2');
 oval(0,-14,12,14,'#864b36');box(-12,-14,24,23,'#864b36');
 c.translate(0,-85);c.rotate(.54);
 for(let i=0;i<4;i++){
  c.rotate(Math.PI/2);box(-3,0,6,87,'#815039');box(0,19,15,66,'#fff9d5');
  for(let j=19;j<=86;j+=11)box(0,j,16,2,'#c29158')
 }
 oval(0,0,10,10,'#9a5437');oval(0,0,5,5,'#ffcb63');c.restore()
}
function scene(s){
 const q=Game.season(s),p=[['#336749','#58934e','#a2c84e'],['#176750','#31845d','#83b653'],['#b4502e','#e2863b','#ffbf49'],['#56828a','#81b4b0','#d2ebda']][q];
 box(0,0,1000,760,grad(0,220,['#72c8dd','#66bcdf','#ffb577','#97bfd2'][q],'#fff5c9'));
 oval(590,89,69,69,'#fff0ac66');oval(590,89,48,48,'#fff7ce');
 for(let j=0;j<6;j++){const x=rnd()*1060,y=25+rnd()*85;for(let i=0;i<7;i++)oval(x+i*20,y,29,10+Math.sin(i*.5)*18,'#fffdf1aa')}
 shape('M0 160Q112 44 189 105T334 105Q430 23 560 136Q750 45 840 135L1000 67V260H0Z','#86baba');
 shape('M0 127Q135 92 310 180Q500 94 631 163T1000 122V275H0Z','#589992');
 shape('M0 128Q135 181 306 162T625 184Q833 113 1000 168V340H0Z','#91b854');
 for(let i=0;i<76;i++){const x=rnd()*1000;oval(x,173+19*Math.sin(x/100),6+rnd()*11,13+rnd()*26,'#497d56')}
 box(0,191,1000,569,grad(190,760,'#b9d96b',q===3?'#c7ded1':'#72ab49'));
 shape('M-10 220Q253 140 532 211T1010 181V273Q728 300 513 235T-10 277Z','#ccdc76');
 shape('M0 245Q250 154 556 226T1020 196',null,'#eaf193',8);
 mill();
 for(let i=0;i<8;i++){tree(80+i*37,238+rnd()*20,31+rnd()*26,p);tree(885+i*27,239,30+rnd()*45,p)}
 c.save();c.translate(277,195);box(-62,-39,127,66,'#ffdfa2');box(-6,-44,79,71,'#fff3c2');
 box(-44,-89,13,48,'#ab5e46');
 shape('M-79 -35L-47 -82H30L-4 -35Z','#e87543','#aa4a32',4);
 shape('M-11 -36L32 -81L79 -35Z','#ffe1a7','#b85136',6);
 for(let x of [-48,-25,45]){box(x,-25,15,22,'#a2653f');box(x+2,-23,11,18,'#75baba');box(x+6,-23,2,18,'#f8eba9')}
 box(9,-12,22,39,'#975032');oval(20,-12,11,9,'#975032');oval(33,-50,8,8,'#487b80');c.restore();
 shape('M320 220Q570 205 607 301L858 688Q572 744 40 647L161 270Z','#f6ce82');
 for(let i=0;i<680;i++){
  const x=rnd()*1000,y=242+rnd()*515;oval(x,y,3+rnd()*5,1.6,i%3?'#ffffff32':'#ffdf85aa',rnd()*3)
 }
 for(let i=0;i<23;i++){
  const x=i*47;box(x,240,48,8,'#b16c3d');box(x,239,48,5,'#ffe4a0');box(x,259,48,7,'#ce8d53');box(x,258,48,4,'#fff0be');
  box(x,230,12,47,'#b46b40');box(x,228,9,44,'#fff0be')
 }
 for(let i=0;i<9;i++){bush(i*46,227,27+rnd()*22,i);bush(886+i*24,236,25+rnd()*35,i)}
 for(let i=0;i<9;i++){bush(36-i*3,296+i*65,46+rnd()*38,i);bush(965+i*3,305+i*66,54+rnd()*28,i)}
 for(let i=0;i<25;i++)bush(i*47,760+rnd()*35,45+rnd()*56,i);
 for(let i=0;i<46;i++)flower(rnd()*1000,763+rnd()*40,i%4,1+rnd());
 for(let i=0;i<5;i++){c.save();c.translate(394+i*22,80+Math.sin(i)*14);shape('M0 0q4 -4 10 1q4 -7 10 -5',null,'#466e6a',2);c.restore()}
}
const pos=i=>[500+(i%4-1.5)*(173+Math.floor(i/4)*21),338+Math.floor(i/4)*133];
function paint(s){
 c=document.getElementById('land').getContext('2d');seed=152;scene(s);
 for(let i=0;i<12;i++){
  const [x,y]=pos(i),b=s.beds[i],locked=i>=Game.size(s);
  c.save();c.translate(x,y);c.scale(1+Math.floor(i/4)*.12,1);
  for(let j=0;j<3;j++){
   c.fillStyle=locked?['#739b48','#c6d772','#a1be5e'][j]:['#96512e','#ffdb8a','#934f31'][j];
   c.beginPath();c.roundRect(-83+j*5,-45-j*2+j*j*2,166-j*10,99-j*8,15);c.fill()
  }
  if(!locked){
   for(let a=0;a<3;a++){oval(0,-14+a*26,71,14,b?.[2]?'#70402f':'#bc7441');oval(0,-17+a*26,66,9,b?.[2]?'#875439':'#d98c4e')}
   if(b){
    const stage=b[1]/Game.plants[b[0]][3];
    for(let j=0;j<12;j++){
     const X=-55+(j%4)*35+rnd()*9,Y=-1+Math.floor(j/4)*26;
     oval(X,Y,17,7,'#6a421f66');
     if(stage===1)flower(X,Y,b[0],1.18+rnd()*.36);
     else{for(let k=0;k<5;k++)oval(X+(k-2)*3,Y-7-stage*6,4+stage*3,9+stage*10,k%2?'#377649':'#91bd46',(k-2)*.54);
      if(stage>.48)oval(X,Y-26,6,9,Game.plants[b[0]][1])}
    }
   }
  }else for(let j=0;j<28;j++)oval(rnd()*138-69,rnd()*71-20,3,6,j%2?'#719b46':'#d7e881',rnd()*3);
  c.restore()
 }
 if(Game.weather(s)==='小雨'){box(0,0,1000,760,'#455f9b32');for(let i=0;i<220;i++){let x=rnd()*1000,y=rnd()*760;shape('M'+x+' '+y+'l-6 16',null,'#e1f8ff99',2)}}
}
function sample(el,k){c=el.getContext('2d');flower(24,46,k,1.05)}
return {paint,pos,sample};
})();
