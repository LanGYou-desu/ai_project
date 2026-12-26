'use strict';
function shine(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
// A linen sail is stretched over a pine ladder. Bake the wood grain and seams once.
function millRotor(){
 const sheet=document.createElement('canvas');
 sheet.width=sheet.height=1280;
 const c=sheet.getContext('2d'),R=Atelier.random(981);
 c.translate(640,640);c.scale(2,2);
 function stroke(col,width,x,y,a,b){
  c.lineWidth=width;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
 }
 function timber(a,b,x,y,width){
  stroke('#271820',width+1,a,b,x,y);stroke('#794529',width*.78,a,b-1,x,y-1);
  stroke('#de9759',width*.19,a,b-width*.35,x,y-width*.35)
 }
 for(let i=0;i<4;i++){
  c.rotate(Math.PI*.5);
  stroke('#4d3831',1.7,16,0,77,-43);
  stroke('#41202b',1.24,20,0,288,-52);
  for(let j=0;j<14;j++){
   const a=74+j*15,d=39+j*.84;
   c.beginPath();c.moveTo(a,-4);c.lineTo(a,-d);
   c.quadraticCurveTo(a+8,-d-4,a+15,-d-.84);c.lineTo(a+15,-4);c.closePath();
   const g=c.createLinearGradient(a,0,a+15,0);
   g.addColorStop(0,'#ba8052');g.addColorStop(.22,'#ffe4ad');g.addColorStop(.76,'#ecc284');g.addColorStop(1,'#bb875a');
   c.fillStyle=g;c.fill();
   for(let l=0;l<55;l++){
    const x=R(a,a+15),y=R(-d,-4);
    stroke(l%2?'#91391a42':'#fff6e966',R(.2,1.1),x,y,x+R(-3,3),y+R(-3,4))
   }
   timber(a,5,a,-d-6,2.35)
  }
  for(let j=1;j<=3;j++)stroke('#89513f',1.3,65,-j*13,291,-j*17);
  timber(284,7,284,-56,3);
  c.fillStyle='#422121';c.beginPath();c.moveTo(0,-13);c.lineTo(299,-4);c.lineTo(299,5);c.lineTo(0,13);c.fill();
  timber(2,0,294,0,10);
  for(let a of [28,35,65,71,178,268,287]){
   const w=13-a*.022;
   stroke('#261c20',5,a,-w,a,w);stroke('#de9256',1.2,a+2,-w,a+2,w)
  }
 }
 c.beginPath();c.arc(0,0,22,0,Math.PI*2);c.fillStyle='#311e25';c.fill();
 const g=c.createRadialGradient(5,-6,1,0,0,18);
 g.addColorStop(0,'#f8b973');g.addColorStop(.38,'#84522e');g.addColorStop(1,'#28171b');
 c.beginPath();c.arc(0,0,16,0,Math.PI*2);c.fillStyle=g;c.fill();
 const shadow=document.createElement('canvas');shadow.width=shadow.height=640;
 const ctx=shadow.getContext('2d');ctx.drawImage(sheet,0,0,640,640);
 ctx.globalCompositeOperation='source-in';ctx.fillStyle='#2e153976';ctx.fillRect(0,0,640,640);
 const form=new Path2D('M180 276 L356 80 530 278 521 350 538 510 477 614 209 589 Z');
 return function draw(c,t){
  const angle=-.64+.126*t;
  const radius=Atelier.clamp(c.canvas.width/c.getTransform().a/642,.61,.854);
  c.save();c.clip(form);
  c.translate(323,307);c.scale(.96*radius,1.026*radius);c.rotate(angle);
  c.drawImage(shadow,-320,-320,640,640);c.restore();
  c.save();c.translate(364,277);c.scale(.991*radius,radius);c.rotate(angle);
  c.drawImage(sheet,-320,-320,640,640);c.restore()
 }
}
function nightWatch(c,t){
 const {sin,cos,PI,pow,abs}=Math,R=Atelier.random(8432);
 c.save();c.globalCompositeOperation='screen';
 const swing=-sin(.53*t+.98);
 c.translate(1317,151);
 c.globalAlpha=(.23+.47*abs(swing))/14;
 const span=swing*1376;
 const g=c.createLinearGradient(0,0,span||1,0);
 g.addColorStop(0,'#ffcf7e88');g.addColorStop(.15,'#ffdfa749');g.addColorStop(1,'#fff0c000');
 c.fillStyle=g;
 for(let j=0;j<16;j++){
  const spread=abs(swing)*(.56+j*.06);
  c.beginPath();c.moveTo(0,-5);c.lineTo(span,-66*spread);c.lineTo(span,124*spread);c.lineTo(0,6);c.fill()
 }
 c.globalAlpha=.7+.3*cos(.85*t);shine(c,0,0,78,'#ff983188');shine(c,0,0,25,'#ffcb66c4');
 c.restore();
 for(let j=0;j<410;j++){
  const phase=R(0,2*PI),v=R(1.6,4.8),z=R(),y=454+340*z;
  const x=370+(R()+R()+R()-1.5)*(135+z*167);
  c.globalAlpha=.84*pow(.5+sin(t*v+phase)*.5,6);
  c.fillStyle='#ffeec5';
  c.beginPath();c.ellipse(x+sin(t+phase)*4,y+sin(phase+2*t)*.7,R(1,8),.48+z*.72,0,0,PI*2);c.fill()
 }
 for(let i=0;i<73;i++){
  const x=R(0,1672),y=R(0,300);
  if(x>1260&&x<1374)continue;
  c.globalAlpha=.89*pow(.5+.5*sin(t*R(.51,2.32)+i),3);
  shine(c,x,y,6,'#c8eaffac');c.fillStyle='#fffade';c.fillRect(x-.65,y-.65,1.5,1.5)
 }
 const a=(t+1.4)%21;
 if(a<1.2){
  const x=1150-580*a,y=28+194*a;
  const g=c.createLinearGradient(x,y,x+144,y-48);g.addColorStop(0,'#efffff');g.addColorStop(1,'#b5dfff00');
  c.globalAlpha=sin(a/1.2*PI);c.lineWidth=1.45;c.strokeStyle=g;
  c.beginPath();c.moveTo(x,y);c.lineTo(x+144,y-48);c.stroke();shine(c,x,y,8,'#ffffff')
 }
 c.globalAlpha=1
}
