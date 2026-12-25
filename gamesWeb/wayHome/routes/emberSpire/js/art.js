'use strict';
const Spire=(()=>{
const c=document.getElementById('battle').getContext('2d');
let seed=1;
const rnd=n=>{seed=(seed*16807)%2147483647;return Math.floor(seed/2147483647*n)};
function rect(x,y,w,h,p){c.fillStyle=p;c.fillRect(Math.floor(x),Math.floor(y),Math.floor(w),Math.floor(h))}
function line(x,y,u,v,p,w=1){const n=Math.max(1,Math.abs(u-x),Math.abs(v-y));for(let i=0;i<=n;i++)rect(x+i/n*(u-x),y+i/n*(v-y),w,w,p)}
function disc(x,y,r,p,h=r){for(let j=-h;j<=h;j++){const w=Math.floor(r*Math.sqrt(1-j*j/h/h));rect(x-w,y+j,2*w+1,1,p)}}
const ink='#151222',light='#ffe8a5',red='#f94c2f',steel='#747494';
function spire(x,y,w,p,lit){
 rect(x-w,y,2*w,220,p);
 for(let j=0;j<w*3;j++){let v=Math.floor(j/3);rect(x-v,y-w*3+j,v*2+1,1,p)}
 rect(x-w-2,y,2*w+4,3,p);rect(x-1,y-w*3-7,1,15,p);
 for(let i=0;i<4;i++){rect(x-2,y+6+14*i,3,9,lit);rect(x-1,y+4+14*i,1,9,lit)}
}
function knight(){
 // backlit cloak and torn pennant
 for(let i=0;i<49;i++){
  let y=116+Math.sin(i*.17)*3-i*.2;
  rect(122-i,y,1,6-i*.07,'#92273a');rect(122-i,y,1,3-i*.04,red)
 }
 for(let i=0;i<31;i++){
  let x=115-i*.67-3*Math.sin(i*.31);
  rect(x,119+i,22+i*.28,1,'#78243a');
  rect(x,119+i,7,1,'#b83137');rect(x,119+i,2,1,'#ef472c')
 }
 for(let j of [0,15]){
  rect(114+j,139,10,13,ink);rect(115+j,141,7,7,steel);rect(120+j,140,3,8,'#bec3cb');rect(114+j,148,14,5,ink);rect(118+j,148,9,2,'#8490a4')
 }
 rect(114,118,22,24,ink);rect(116,122,18,15,'#42415f');rect(126,123,8,12,'#a9a6ae');rect(131,125,3,9,light);
 for(let j=0;j<3;j++)rect(118,127+j*4,14,1,ink);
 rect(114,138,22,3,'#bd7432');rect(126,137,5,5,'#ffd36d');
 disc(122,108,13,ink);disc(123,108,12,steel);disc(126,106,9,'#d4c6ad');
 rect(116,105,21,10,ink);rect(121,107,15,2,'#fff3a7');rect(129,103,3,13,'#b47835');rect(135,104,2,11,'#f2ba58');
 rect(124,95,4,10,'#ffc055');rect(114,101,22,3,'#dad5bc');
 for(let i=0;i<19;i++){rect(126-i,95-Math.sin(i*.18)*7,2,4,red)}
 rect(110,116,25,6,'#8e2536');rect(112,116,22,3,'#ff6534');
 disc(113,126,8,ink);disc(114,125,7,steel);rect(108,122,12,3,'#e2b86b');
 rect(107,130,10,10,ink);rect(109,131,6,6,'#858696');
 line(134,135,145,135,ink,5);rect(139,131,7,8,'#bf8344');
 line(143,134,172,105,ink,6);line(145,133,174,104,'#9ab6cb',4);line(146,132,175,103,'#fffcd7',2);
 line(141,126,152,137,'#7d4128',3);line(141,125,152,136,'#ffbf51',2)
}
function enemy(s){
 const z=s.foe;
 c.save();c.translate(383,152);
 const p=['#9c473b','#6951a0','#8c6159','#3e969e','#cb662e'][z],glow=['#ff6629','#ff63ba','#ffb342','#70fdf6','#ffae37'][z];
 if(z===1||z===4){
  for(const d of [-1,1])for(let j=0;j<47;j++){
   let v=-44-j*.65+Math.sin(j*.15)*4;
   rect(d*(j+8),v,1,30-Math.sin(j*.22)*6,ink);rect(d*(j+8),v+3,1,20-Math.sin(j*.22)*5,p);rect(d*(j+8),v+4,1,2,glow)
  }
 }
 if(z===3||z===1){
  for(let i=0;i<41;i++){rect(i-20,-45,1,23+Math.sin(i*.45)*6,p);rect(i-20,-45,1,19+Math.sin(i*.45)*6,ink)}
  disc(0,-44,20,ink);disc(-2,-46,15,p);disc(0,-42,14,ink);
  for(let i=-1;i<2;i+=2){line(i*11,-52,i*19,-70,p,4);rect(i*6-4,-46,7,4,glow)}
  if(z===3){line(-26,-58,-30,-5,'#aa7739',3);rect(-36,-49,11,15,ink);rect(-34,-46,7,9,glow)}
 }else{
  const bulk=z===2?9:z===4?5:0;
  for(let i of [-1,1]){
   rect(13*i-8,-22,16,23,ink);rect(13*i-10,-5,19,5,ink);rect(13*i-6,-14,12,8,p);
   disc(23*i,-33,10+bulk,ink,16+bulk);disc(24*i,-32,7+bulk,p,12);rect(24*i-8,-29,17,7,ink)
  }
  disc(0,-33,21+bulk,ink,25);disc(0,-34,15+bulk,p,19);
  for(let i=0;i<4;i++)rect(-16,-40+i*6,33,3,ink);
  for(let i of [-1,1]){
   disc(20*i,-46,13+bulk,ink);disc(20*i,-47,11+bulk,p);disc(21*i,-46,8+bulk,'#38263a');
   rect(20*i-11,-46,20,3,glow);line(i*25,-53,i*31,-67,ink,5)
  }
  disc(0,-56,16+bulk,ink);disc(-1,-57,13+bulk,p);
  rect(-17,-58,33,10,ink);rect(-15,-56,24,3,glow);rect(-12,-55,7,1,light);rect(-8,-60,4,14,ink);
  if(z!==2){for(const i of [-1,1]){line(i*9,-64,i*17,-75,ink,6);line(i*17,-74,i*14,-83,p,4)}}
  if(z===4){rect(-13,-74,26,7,glow);for(let i=-1;i<=1;i++)rect(i*10-2,-84,5,15,'#ffe585')}
  disc(-3,-32,7,ink);disc(-3,-32,5,glow);disc(-4,-33,2,light);
  if(z!==2){line(-28,-24,-55,-58,ink,8);line(-28,-24,-55,-58,p,6);line(-26,-23,-54,-58,glow,2);line(-40,-27,-28,-39,light,3)}
 }
 c.restore()
}
function paint(s){
 seed=902+s.floor;const r=Math.floor((s.floor-1)/5)%4;
 const [top,mid,sky,mtn]=[['#241a39','#97434a','#ff994c','#77334a'],['#1b1a38','#483a91','#cf81cd','#56376e'],['#122136','#225879','#74d4c8','#275375'],['#2b172a','#962138','#ef5240','#5e1934']][r];
 let g=c.createLinearGradient(0,0,0,178);[top,mid,sky,mid].forEach((p,i)=>g.addColorStop(i/3,p));rect(0,0,512,190,g);
 for(let j=0;j<190;j++)rect(rnd(512),rnd(75),1,1,'#fff8cc88');
 for(let j=0;j<85;j++)rect(rnd(512),rnd(112),rnd(75),rnd(3)+1,'#ffce8c17');
 const halo=c.createRadialGradient(256,65,23,256,65,103);halo.addColorStop(0,'#fff58a');halo.addColorStop(1,'#ff760000');rect(130,0,272,187,halo);
 disc(256,65,38,'#ffd55a66');disc(256,65,34,'#ffffb6');disc(256,65,31,top);
 for(let i=0;i<512;i++){const y=92+10*Math.sin(i/13)+Math.sin(i/35)*14+rnd(5);rect(i,y,1,160,mtn)}
 for(let i=0;i<35;i++)spire(rnd(512),104+rnd(21),2+rnd(6),mtn,sky);
 spire(254,76,11,'#381f36',sky);spire(234,97,7,'#492438',sky);spire(273,88,6,'#401f36',sky);
 for(let i=0;i<512;i++){const y=124+Math.sin(i/24)*13+rnd(4);rect(i,y,1,100,'#321f35')}
 for(let side of [0,1]){
  c.save();c.translate(side*512,0);c.scale(side?-1:1,1);
  for(let x of [0,38,69]){
   const y=x===69?65:0;
   rect(x,y,19,182,ink);rect(x+16,y,3,177,'#663041');rect(x-3,y,25,6,ink);
   for(let i=0;i<11;i++)rect(x+9,y+6+i*14,10,2,'#371f34')
  }
  for(let i=0;i<105;i++){let v=52*Math.exp(-i/37)+rnd(5);rect(i,0,1,v,ink);if(rnd(9)===0)rect(i,v-1,2,rnd(39),ink)}
  for(let i=0;i<25;i++)rect(rnd(65),130-rnd(40),rnd(25),85,ink);
  line(12,130,88,103,ink,4);
  c.restore()
 }
 rect(0,153,512,40,ink);
 for(let j=0;j<4;j++)for(let i=-10;i<530;i+=22){
  let x=i+j%2*10;
  rect(x,153+10*j,21,9,j?'#281e31':'#5a3640');
  rect(x,153+10*j,18,1,j?'#352538':'#e98556');
  rect(x+rnd(12),155+10*j,rnd(8),1,'#94514766')
 }
 for(let j=0;j<80;j++)rect(rnd(512),rnd(153),rnd(2)+1,rnd(3)+1,'#ffb653');
 disc(120,154,35,ink,3);disc(380,154,43,ink,3);knight();enemy(s)
}
return {paint}
})();
