'use strict';
// Wind bends each stem around its root. Flower heads follow the tangent at the tip.
function stems(scene){
 const R=Atelier.random(109+scene),plants=[];
 const colors=[
  ['#f5be5f','#ffd277','#be9136','#808142','#465b35'],
  ['#f5af78','#ffd591','#cd856c','#9a6a87','#3f345c'],
  ['#97b8b2','#4d868a','#7a989c','#337184','#193e59']
 ][scene];
 for(let j=0;j<220;j++){
  const x=R(0,1672);
  if(!scene&&x>726&&x<1091)continue;
  if(scene===2&&x>344&&x<1010&&R()<.78)continue;
  const y=R(929,1003),h=R(94,241)*(scene===2?.76:1);
  const kind=R(),col=colors[Math.floor(R(0,colors.length))];
  plants.push({x,y,h,kind,col,a:R(.09,.56),phase:R(0,6.3),width:R(.65,2.5)})
 }
 return (c,t,wind)=>{
  const {sin,cos}=Math;
  for(const {x,y,h,kind,col,a,phase,width} of plants){
   const s=.061*sin(2.4*t-x*.008)+.017*sin(3.7*t+phase)+.057*sin(1.19*t-x*.015);
   const lean=a+s+Atelier.gust(wind,x,y-h,t)*.43;
   const dx=sin(lean)*h,dy=cos(lean)*h;
   c.save();c.translate(x,y);
   c.strokeStyle=col;c.lineWidth=width*.67;
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(dx*.23,-dy*.62,dx,-dy);
   if(kind>.49){
    c.quadraticCurveTo(dx*.23-width*2,-dy*.57,-width*1.25,0);
    c.fillStyle=col;c.globalAlpha=.72;c.fill()
   }else c.stroke();
   if(kind<(scene===2?.126:.27)){
    c.translate(dx,-dy);c.rotate(lean*1.24);
    if(scene===2){
     c.scale(.8,.5);c.rotate(phase);
     for(let q=0;q<13;q++){
      c.rotate(.483);c.fillStyle=q%3?'#c9d7d6':'#9fb4ba';c.beginPath();c.ellipse(0,11,2.4,9,0,0,6.29);c.fill()
     }
     c.fillStyle='#f3bd68';c.beginPath();c.arc(0,0,4.8,0,6.29);c.fill()
    }else{
     const purple=scene===1&&kind>.05;
     for(let q=0;q<15;q++){
      const sign=q%2?1:-1,n=1-q/25;
      c.fillStyle=purple?['#7753a2','#a566a2','#ce88ad','#efacd5'][q%4]:q%3?colors[0]:colors[1];
      c.beginPath();c.ellipse(sign*2.6*n,-q*2.72,1.92*n,5.7*n,sign*.52,0,6.29);c.fill()
     }
    }
   }
   c.restore()
  }
 }
}
function swifts(c,t,id){
 const {sin,cos,min,max}=Math;
 const R=Atelier.random(13);
 for(let i=0;i<8;i++){
  const x=((t*50+832+R(-192,176))%2210)-240;
  const y=R(170,265)+62*sin(x*.004+i*.035)+14*cos(t*.9+i);
  const flap=sin(t*(8+i*.113)+i)*max(0,sin(t*.87+i))*.73;
  c.save();c.translate(x,y);c.rotate(.14*cos(t+i));
  const s=R(.44,1.03);c.scale(s,s);c.globalAlpha=.8;
  c.fillStyle=id===1?'#492c42':'#1c3445';
  c.beginPath();c.moveTo(-8,2);c.lineTo(-2,-.7);
  c.quadraticCurveTo(-5,-6-flap*5,-15,-7-flap*12);
  c.quadraticCurveTo(-7,-10-flap*9,1,-1.8);
  c.quadraticCurveTo(7,-9-flap*10,16,-6-flap*11);
  c.quadraticCurveTo(8,-6-flap*7,4,-.1);
  c.lineTo(7,1);c.lineTo(1,1.7);c.lineTo(-8,5);c.lineTo(-3,2);c.fill();c.restore()
 }
}
function airborne(c,t,index,wind){
 const {sin,cos,PI}=Math,p=Atelier.scenes[index].palette,R=Atelier.random(index+328);
 function petal(x,y,a,size,col){
  c.save();c.translate(x,y);c.rotate(a);c.scale(size,size*(.32+.68*cos(a*1.55)));
  c.fillStyle=col;c.beginPath();c.moveTo(-.9,0);c.bezierCurveTo(-.57,-.77,.56,-.85,1,-.13);
  c.quadraticCurveTo(.3,.58,-.9,0);c.fill();
  c.strokeStyle='#fff3be99';c.lineWidth=.095;c.stroke();c.restore()
 }
 for(let i=0;i<70;i++){
  const v=R(18,79),q=R(0,PI*2),a=q+t*v*.028;
  const x=((R(0,1892)+t*v)%1892)-110+32*sin(a*.71),y=R(index===2?686:484,923)+42*sin(a*.69);
  c.globalAlpha=.23+.46*(1+sin(a*.79))*.5;
  if(i%5===0)petal(x,y,a,v*.075,p[i%4]);
  else{shine(c,x,y,8,'#fff3ac73');c.fillStyle=p[3];c.beginPath();c.arc(x,y,R(.43,2),0,6.29);c.fill()}
 }
 for(const w of wind){
  const d=t-w.t;
  if(d<0||d>=2.8)continue;
  for(let i=0;i<w.n;i++){
   const a=w.t*111.61+i*52.71;
   const x=w.x+w.v*d*(114+cos(a)*92)+sin(a+d*3)*31;
   const y=w.y-d*(147+sin(a)*65)+56*d*d+cos(a+4*d)*22;
   c.globalAlpha=Math.min(1,d*11)*(1-d/2.8);
   petal(x,y,a+d*4,6+sin(a)*2.5,p[i%4])
  }
 }
 c.globalAlpha=1
}
function exhibition(){
 const rotor=millRotor(),fields=Atelier.scenes.map((_,i)=>stems(i));
 return function draw(canvas,picture,index,camera,time,wind,drive=0,print=false){
  const c=canvas.getContext('2d',{alpha:false,willReadFrequently:print});
  const {scale,x,y}=camera;
  c.setTransform(scale,0,0,camera.sy||scale,x,y);
  c.imageSmoothingQuality=scale>1?'high':'medium';
  c.drawImage(picture,0,0,Atelier.width,Atelier.height);
  if(print)printSurface(c,scale);
  c.imageSmoothingQuality='medium';
  if(index===1)rotor(c,time+drive);
  if(index===2)nightWatch(c,time);else swifts(c,time,index);
  fields[index](c,time,wind);airborne(c,time,index,wind);
  if(index===0){
   butterfly(c,time,434+162*Math.sin(time*.42),669-67*Math.sin(time*.82)+15*Math.sin(time*4.2),.96,wind);
   butterfly(c,time+12,1231+132*Math.sin(time*.83),646+38*Math.cos(time*1.71),.67,wind)
  }
 }
}
// Each butterfly has a pair of articulated forewings and smaller trailing wings.
function butterfly(c,t,x,y,r,wind){
 const {sin,cos,abs}=Math;
 const drift=Atelier.gust(wind,x,y,t);
 const turn=cos(t*.91);
 c.save();c.translate(x+drift*49,y-abs(drift)*72+3*sin(t*11));c.rotate(.77*turn);c.scale(r,r);
 c.strokeStyle='#3c2935';c.lineWidth=.66;
 for(const sign of [-1,1]){
  c.beginPath();c.moveTo(0,-4);c.quadraticCurveTo(2*sign,-9,6*sign,-10);c.stroke();
  c.save();c.scale(sign*(.53+.4*sin(t*17)+sign*.17*turn),1);
  c.fillStyle='#482535';c.beginPath();c.moveTo(0,-3);c.bezierCurveTo(6,-13,22,-20,21,-13);
  c.quadraticCurveTo(20,-4,12,1);c.bezierCurveTo(18,7,10,14,2,8);c.closePath();c.fill();
  for(let j=0;j<5;j++){
   c.fillStyle=j%2?'#ffa43b':'#ffd68a';
   c.beginPath();c.ellipse(7,-7+j*3,7-j*.53,1.71,-.75+j*.33,0,6.3);c.fill()
  }
  c.fillStyle='#ffedc0';
  for(let i=0;i<4;i++)c.fillRect(16-i*i*.41,-13+i*3,1.4,1.7);
  c.restore()
 }
 c.fillStyle='#271f32';c.beginPath();c.ellipse(0,1,1.29,6.33,0,0,6.29);c.fill();c.restore()
}
