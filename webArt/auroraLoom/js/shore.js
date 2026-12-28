'use strict';
function forest(canvas,s,v){
 const {w,shore,scale,portrait}=v,c=canvas.getContext('2d');
 const {sin,cos,min,max,abs,floor,PI,exp}=Math;
 const r=Boreal.random(s.id*413+221),n=Boreal.noise(441+81*s.id);
 c.setTransform(scale,0,0,scale,0,0);
 function rect(color,x,y,a,b){c.fillStyle=color;c.fillRect(x,y,a,b)}
 function path(color,...p){
  c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=color;c.fill()
 }
 function pine(x,y,h,col,snow=0){
  const d=r(.123,.242)*h,lean=r(-.047,.047)*h;
  rect(col,x-.011*h,y-h*.92,h*.022,h*.94);
  for(let side of [-1,1]){
   const points=[x,y,x+lean,y-h];
   const levels=h<18?6:18;
   for(let j=1;j<=levels;j++){
    const t=j/(levels+1),p=x+lean*(1-t),a=p+side*d*(t+.11)*r(.59,1.1),b=y-h*(1-t*.869);
    points.push(p+(a-p)*.49,b-h*.051,a,b+h*r(-.01,.06),p+(a-p)*.34,b+h*.016)
   }
   path(col,...points)
  }
  if(snow&&h>21){
   for(let j=0;j<h*1.25;j++){
    const t=r(.08,.83),dx=d*t*r(-.9,.83),u=x+dx+lean*(1-t),q=y-h+t*h+abs(dx)*.56;
    path(snow,u,q,u+h*.039,q+h*.024,u-h*.047,q+h*.022)
   }
  }
 }
 const mist=c.createLinearGradient(0,359,0,shore);
 mist.addColorStop(0,'#41639300');mist.addColorStop(.74,['#3e77ac62','#79579c64','#5383ba62'][s.id]);
 mist.addColorStop(1,'#182b50');rect(mist,0,359,w,shore-359);
 const tones=[['#254772','#102e4c','#0b2038'],['#443862','#29244a','#161931'],['#274576','#11294b','#0b2039']][s.id];
 for(let j=0;j<3;j++){
  const level=x=>shore-14-(2-j)*34+18*n(x*.005,31+j)+9*n(x*.013,j+84)+sin(x*.007+j*4)*19-abs(x/w-.5)*max(0,111-j*24);
  const points=[-2,shore+3];
  for(let x=-2;x<w+3;x+=2)points.push(x,min(shore,level(x)));
  const slope=c.createLinearGradient(0,shore-158+j*37,0,shore-j*10);
  slope.addColorStop(0,tones[j]);slope.addColorStop(1,tones[j]+'a0');
  path(slope,...points,w+3,shore+2);
  for(let i=0;i<w*.83;i++){
   const x=r(0,w),z=level(x);pine(x,z+4,r(3,9+j*8),tones[j])
  }
 }
 const factor=min(1,w/1070+.29),center=w*(portrait?[.667,.33,.54][s.id]:Boreal.locations[s.id].x);
 const ground=x=>shore-4-13*exp(-(((x-center)/(factor*225))**2))-8*abs(n(x*.006,1))-n(x*.116,3)*1.74;
 for(let x=0;x<w;x+=.85)rect('#060f23',x,ground(x),1.35,60);
 const dark='#080f21';
 function lamp(x,y,d){
  c.save();c.globalCompositeOperation='lighter';
  halo(c,x,y,d*5,'#ff4b154b');halo(c,x,y,d*1.91,'#ff93187a');
  rect('#fff1a8',x-d*.47,y-d*.48,d,d*.91);c.restore()
 }
 for(let j=0;j<w/11;j++){
  const x=r(0,w);
  if(n(x*.016,17)>.03)lamp(x,ground(x)-r(0,6),r(.48,1.7))
 }
 for(let i=0;i<w*.24;i++){
  const x=r(0,w);
  const d=abs(x-center)/factor;
  const h=d<207?r(24,110):r(4,42)*max(.11,abs(x/w-.5)*2.53);
  pine(x,ground(x)+6,h,dark,'#40618d51')
 }
 function cabin(x,k,tower=false){
  const y=ground(x)+3;
  c.save();c.translate(x,y);c.scale(k,k);
  if(tower){
   rect('#18253b',-15,-92,31,95);rect('#0b1325',-18,-96,10,100);
   path('#09162b',-26,-92,0,-157,23,-92);
   path('#7293ba',-26,-92,0,-157,-10,-95);
   rect('#15152a',-1,-168,2,16);rect('#202034',-6,-164,12,2);
   lamp(0,-81,6);rect('#f2af60',-2,-80,4,10)
  }
  rect('#352c37',-51,-36,68,39);rect('#131929',17,-36,34,39);
  path('#26334a',-51,-35,-17,-70,18,-35);
  path('#0a1326',-18,-70,24,-70,57,-33,15,-33);
  for(let j=0;j<12;j++)rect('#040f1e88',-51,-33+j*3,102,1.16);
  rect('#111b2c',26,-64,8,23);rect('#6686af',25,-65,10,2);
  path('#6288b4',-21,-72,25,-72,59,-36,18,-36);
  for(let j=0;j<140;j++){
   const a=r(0,1);rect('#b6d5ef52',r(-20,21)+a*35,-72+34*a,r(.41,4),r(.45,2))
  }
  path('#0b172a',-60,-35,-18,-75,24,-35,21,-29,-18,-65,-57,-31);
  path('#afcce3',-60,-35,-18,-75,23,-36,18,-36,-18,-69,-54,-35);
  rect('#111320',-22,-24,12,27);
  function windowAt(a,b,width){
   rect(dark,a-2,b-2,width+4,width+5);
   lamp(a+width/2,b+width/2,width);
   rect('#652818',a+width*.46,b,1.3,width);
   rect('#652818',a,b+width*.44,width,1.1)
  }
  windowAt(-45,-25,13);windowAt(-6,-25,13);windowAt(-22,-51,9);
  windowAt(24,-23,8);windowAt(39,-23,8);lamp(-16,-15,3);
  path('#93b4ce',-73,1,-23,-3,62,1,-19,4);
  c.restore()
 }
 const houses=s.id===0?[[-122,.53],[-62,.45],[0,1],[83,.68],[148,.47]]:s.id===1?[[0,.91],[78,.45]]:[[-105,.59],[-66,.41],[0,.84],[65,.69],[122,.46]];
 for(let j=0;j<2500;j++){
  const x=center+r(-200,190)*factor,z=ground(x);
  const t=r();rect(t>.6?'#426388':'#648baf',x,z+3+t*6,r(.25,6),r(.35,1.1))
 }
 for(const [a,h] of houses)cabin(center+a*factor,h*factor,s.id===2&&a===0);
 for(const a of (s.id===0?[-170,-92,56,115,174]:s.id===1?[-104,-60,115]:[-148,-36,45,150])){
  const x=center+a*factor;pine(x,ground(x)+8,r(20,64)*factor,'#051322','#5b749052')
 }
 const end=center+(s.id===1?109:-36)*factor;
 for(let i=0;i<27;i++){
  const x=end+i*factor*1.9,y=shore-5+i*.13;
  rect('#1d1d28',x,y,2.5*factor,5);rect('#afc8d6',x,y,1.7*factor,.85);
  if(i%8===0){rect('#090d18',x,y-4,1.9*factor,10);if(i===24||i===0)lamp(x,y-5,1.7)}
 }
 for(const sign of [-1,1]){
  const span=w*(s.id===2?.061:.119);
  for(let j=0;j<span;j+=3){
   const d=r(0,span),x=sign<0?d:w-d;
   pine(x,shore+1,(1-d/span)*r(69,205)+16,'#040e1d','#42689942')
  }
 }
 for(let j=0;j<w*.13;j++){
  const x=r(0,w),z=r(1,7);rect('#081224',x,shore-z,r(1,14),z)
 }
 if(s.id===2){
  // Winter birch stands silhouetted against the valley on the opposite shore.
  function limb(x,y,a,len,width,level){
   const X=x+len*sin(a),Y=y-len*cos(a);
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+X)*.5+r(-.08,.08)*len,(y+Y)*.5,X,Y);
   c.strokeStyle='#050f24';c.lineWidth=width+.5;c.stroke();
   if(width>1){
    c.strokeStyle='#8297ae';c.lineWidth=width*.63;c.stroke();
    for(let i=0;i<5;i++){
     const d=r();rect('#10213b',x+(X-x)*d-width*.5,y+(Y-y)*d,width*r(.4,1),r(.55,1.8))
    }
   }
   if(level>0){
    limb(X,Y,a*.67+r(-.24,.24),len*.76,width*.75,level-1);
    limb(X,Y,a+r(.3,.85),len*.71,width*.47,level-1);
    if(level>1)limb(X,Y,a-r(.26,.86),len*.68,width*.5,level-1)
   }
  }
  for(const side of [0,1])for(let i=0;i<7;i++){
   const x=w*(side?r(.888,.998):r(.016,.126));
   limb(x,shore,r(-.25,.25),r(16,56),r(1.6,4.4),5)
  }
 }
 rect('#040c1a',0,shore-2,w,2);
}
