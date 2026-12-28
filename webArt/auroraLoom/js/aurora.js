'use strict';
function curtains(){
 const textures=Boreal.spectra.map(([,rim,body,high,tip])=>{
  const sheet=document.createElement('canvas');sheet.width=5;sheet.height=1024;
  const c=sheet.getContext('2d'),g=c.createLinearGradient(0,0,0,1024);
  for(const [offset,color] of [[0,tip+'00'],[.27,tip+'16'],[.43,high+'2a'],[.65,body+'5f'],[.781,body+'ce'],[.806,rim+'e8'],[.818,body+'72'],[.841,body+'29'],[.91,body+'0a'],[1,body+'00']])g.addColorStop(offset,color);
  c.fillStyle=g;c.fillRect(0,0,5,1024);return sheet
 });
 const {sin,cos,max,min,hypot}=Math;
 let n,seed;
 return function(c,s,v,t,active,preview=false){
  const {w,scale}=v;
  if(s.seed!==seed){seed=s.seed;n=Boreal.noise(seed)}
  c.save();c.globalCompositeOperation='lighter';
  const px=max(preview?.94:.32,1.04/scale),ratio=min(1,w/1160);
  function stream(x,y,u,ink,fade,alt,spread,shift){
   const z=u*7.8+shift;
   const X=x+ratio*(51*spread*sin(z+.23*t)+38*spread*n(z*.97,.17*t)+1.35*n(z*4,.12*t));
   const Y=y+spread*(38*sin(z*.94+t*.29)+20*n(z*1.65,t*.28))+4*n(z*6.2,t*.32)+6*sin(z*.55-t*.56);
   const b=z*5-.55*t;
   const bright=.69+.39*n(z*2,t*.42)+.26*n(b,t*.26)+.22*n(b*3,t*.39)+.32*n(b*18,t*.52)+.18*n(b*58,t*.68);
   const reach=alt*(.91+.17*n(z*2,.24*t)+.15*n(b*3,t*.28)+.07*n(b*21,.3*t));
   const shear=(X-w*.48)*.00062-.105;
   c.setTransform(scale,0,scale*shear,scale,scale*X,scale*Y);
   c.globalAlpha=Boreal.clamp(fade*max(.01,bright)*s.strength*.01);
   c.drawImage(textures[ink],-px*2.18,-reach*.806,px*4.36,reach)
  }
  if(!active&&s.curtains){
   for(let layer=0;layer<3;layer++){
    const base=layer===0?426:layer===1?291:142;
    const step=px/(w*1.21);
    const shift=layer*18+seed*.348;
    for(let i=-.13;i<1.14;i+=step){
     const x=w*i;
     const y=base+(layer===2?141:92)*sin(i*5.3+layer*1.84+s.id*2+.8+.13*t)+49*cos(i*8.2+layer*2.1-.095*t);
     const f=.63+.34*n(i*6+shift,t*.14);
     stream(x,y,i,layer===0&&s.id!==0?2:s.ink,f*[.201,.297,.19][layer],layer===0?284:491,1,shift)
    }
   }
  }
  for(const l of active?[active]:s.lines){
   const points=l.points;
   let len=0;
   const lengths=points.map((p,i)=>{
    if(i)len+=hypot((p[0]-points[i-1][0])*w,(p[1]-points[i-1][1])*900);return len
   });
   let i=1;
   for(let d=0;d<len;d+=max(px,len/6500)){
    while(i<points.length-1&&lengths[i]<d)i++;
    const a=points[i-1],b=points[i],f=(d-lengths[i-1])/max(.001,lengths[i]-lengths[i-1]);
    const x=w*(a[0]+(b[0]-a[0])*f),y=900*(a[1]+(b[1]-a[1])*f);
    stream(x,y,d/1333,l.ink,min(1,d/48,(len-d)/48)*.26,372,.32,18+points[0][0]*15)
   }
  }
  c.restore()
 }
}
function water(ctx,src,v,t,drops){
 const {scale,w,shore}=v,{cos,sin,min,max}=Math;
 const W=src.width,top=src.height,h=ctx.canvas.height-top;
 ctx.save();ctx.resetTransform();ctx.imageSmoothingEnabled=true;
 for(let i=0;i<h;i++){
  const y=i/scale,f=i/h;
  let k=sin(81*y+34*cos(y*.719)+t*1.7)*2.3+1.72*cos(y*1.7-t*3)+sin(.48*y+t*2)*3;
  const d=(.16+f**1.46)*k;
  const off=(.2+f)*sin(y*4+t*.93)*scale*5;
  const sample=min(src.height-1,max(0,Math.round((shore-y*1.83+d*2)*scale)-1));
  const shift=off-10*scale;
  ctx.drawImage(src,0,sample,W,1,shift,top+i,W+20*scale,1);
  // Re-sample the sky along the elliptical wavefronts at the point of contact.
  for(const drop of drops){
   const age=t-drop.time,radius=age*77,dy=(shore+y-drop.y*900)/.247;
   if(Math.abs(dy)>radius)continue;
   const cx=drop.x*W,half=Math.sqrt(radius*radius-dy*dy)*scale;
   const stride=Math.max(2,Math.ceil(3*scale));
   for(let j=Math.max(0,Math.floor(cx-half));j<Math.min(W,cx+half);j+=stride){
    const dx=(j-cx)/scale,dist=Math.sqrt(dx*dx+dy*dy),depth=radius-dist;
    if(depth>67)continue;
    const delta=Math.sin(depth*.49)*dy/(1+dist)*Math.exp(-.035*depth-age*.76)*21;
    const row=Boreal.clamp(sample+Math.round(delta*scale),0,top-1);
    const width=Math.min(W-j,stride);
    ctx.drawImage(src,(j-shift)*W/(W+20*scale),row,width,1,j,top+i,width,1)
   }
  }
 }
 ctx.setTransform(scale,0,0,scale,0,0);
 const g=ctx.createLinearGradient(0,shore,0,900);
 g.addColorStop(0,'#05152943');g.addColorStop(.36,'#04122465');g.addColorStop(1,'#020d234d');
 ctx.fillStyle=g;ctx.fillRect(0,shore,w,300);
 const rand=Boreal.random(4555);
 for(let i=0;i<w*.7;i++){
  const x=rand(0,w),y=rand(0,277);
  ctx.globalAlpha=.05+.066*sin(i+t*.7)**2;
  ctx.fillStyle='#65b8d9';ctx.fillRect(x,shore+y,rand(1,14),.38+rand()*.44)
 }
 ctx.restore();
 for(const drop of drops)surfaceRipple(ctx,v,t,drop)
}

function meteor(c,v,t,id,point=null){
 const {w,scale}=v;
 const age=point?t-point.time:(t+2.5*id+8)%14;
 if(age>1.56)return;
 c.save();c.setTransform(scale,0,0,scale,0,0);
 const x=point?w*(point.x-(age-.32)*.28):w*(.82-age*.36),y=point?point.y*900+(age-.32)*188:10+196*age;
 const g=c.createLinearGradient(x,y,x+w*.13,y-70);
 g.addColorStop(0,'#ffffeb');g.addColorStop(.17,'#c3ffffad');g.addColorStop(1,'#6dcaff00');
 c.globalAlpha=Math.sin(Math.PI*age/1.56);c.strokeStyle=g;c.lineWidth=1.37;
 c.beginPath();c.moveTo(x,y);c.lineTo(x+w*.13,y-70);c.stroke();halo(c,x,y,11,'#c5faffb9');c.restore()
}
function surfaceRipple(ctx,v,time,d){
 const age=time-d.time;
 if(age<0||age>=3.5)return;
 const {w,scale,shore}=v,r=age*77,cx=d.x*w,cy=d.y*900;
 ctx.save();ctx.setTransform(scale,0,0,scale,0,0);
 ctx.beginPath();ctx.rect(0,shore,w,900-shore);ctx.clip();
 const fade=Math.exp(-age*.78);
 for(let i=0;i<6;i++){
  const R=r-i*13;if(R<1)break;
  ctx.beginPath();ctx.ellipse(cx,cy,R,R*.247,0,0,Math.PI*2);
  ctx.globalAlpha=fade*.36;ctx.strokeStyle='#cbfeff';ctx.lineWidth=2;ctx.stroke();
  ctx.beginPath();ctx.ellipse(cx,cy,R-1,(R-1)*.247,0,0,Math.PI*2);
  ctx.strokeStyle='#06143d';ctx.lineWidth=1.6;ctx.stroke()
 }
 ctx.restore()
}
