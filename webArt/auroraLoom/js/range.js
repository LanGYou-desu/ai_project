'use strict';
function nightSky(canvas,s,view){
 const {w,shore,scale}=view,{abs,floor,max,min,sin,cos,exp,PI}=Math;
 const W=canvas.width,H=canvas.height,c=canvas.getContext('2d'),pixels=c.createImageData(W,H);
 const n=Boreal.noise(5831+s.id*72),r=Boreal.random(721+s.id*58),grain=Boreal.random(4123);
 const colors=[[[3,6,25],[13,38,79],[29,119,142],[255,169,139]],
 [[5,3,22],[32,26,85],[95,72,153],[255,158,132]],
 [[2,7,21],[9,36,68],[40,101,167],[163,216,253]]][s.id];
 let idx=0;
 for(let j=0;j<H;j++){
  const y=j/scale,t=min(2.999,y/shore*3.17),a=floor(t),b=t-a;
  for(let i=0;i<W;i++){
   const x=i/scale,f=x/w;
   const g=n(x*.005,y*.005),v=n(x*.014+g,y*.014)+.48*n(x*.037,y*.037)+.26*n(x*.08,y*.08)+.16*n(x*.25,y*.25);
   const dx=(f-.75+(y/900)*.83)*min(1.2,w/950)+g*.036;
   const milky=max(0,(v+1.33)*exp(-dx*dx*61)-.86*(g+.59)*exp(-dx*dx*422));
   const gradient=.97+.13*g+.06*v-.28*(f-.5)**2;
   const dust=milky*(10+13*grain())+grain(-2,2);
   for(let k=0;k<3;k++)pixels.data[idx++]=(colors[a][k]*(1-b)+colors[a+1][k]*b)*gradient+dust*[.87,.8,1.36][k];
   pixels.data[idx++]=255
  }
 }
 c.putImageData(pixels,0,0);
 c.setTransform(scale,0,0,scale,0,0);
 for(let i=0;i<w*5;i++){
  const y=r(0,520),x=i<w*2?w*(.75-y/900*.83+(r()+r()-1)*.227):r(0,w);
  const radius=.19+r()**11*.96;
  c.globalAlpha=r(.33,1)*Math.min(1,1.64-y/345);
  c.fillStyle=['#f4fbff','#fdf0c7','#bbe6ff','#aecfff'][i%4];
  if(s.trails){
   const cx=w*.39,cy=162,angle=Math.atan2(y-cy,x-cx);
   c.strokeStyle=c.fillStyle;c.lineWidth=.29+radius*.51;
   c.globalAlpha*=.084+radius*.28;
   c.beginPath();c.arc(cx,cy,Math.hypot(x-cx,y-cy),angle-.24,angle);c.stroke()
  }
  if(s.trails)c.globalAlpha=Math.min(1,c.globalAlpha*2.3);
  c.beginPath();c.arc(x,y,radius,0,PI*2);c.fill();
  if(radius>1.11){
   halo(c,x,y,7,'#86bbff77');
   c.fillStyle='#ddf5ff';c.fillRect(x-.24,y-2.8,.48,5.6);c.fillRect(x-2.8,y-.24,5.6,.48)
  }
 }
 c.globalAlpha=1
}
function halo(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
// Project successive sections of a folded height field. The visible rock face
// at each pixel is the last section to cover it when travelling toward the lake.
function mountains(canvas,s,view){
 const {w,shore,scale,portrait}=view,W=canvas.width,H=canvas.height;
 const {sin,cos,abs,min,max,sqrt,round,floor}=Math,{clamp}=Boreal;
 const c=canvas.getContext('2d'),im=c.createImageData(W,H),px=im.data;
 const peaks=Boreal.locations[s.id].peaks,n=Boreal.noise(593+s.id*79);
 const zStep=.87/scale,prev=new Float32Array(W),row=new Float32Array(W),ridge=new Float32Array(W),offset=new Float32Array(W);
 const peakHeight=portrait?.65:.89;
 for(let i=0;i<W;i++){
  const x=i/scale;
  ridge[i]=shore-34-(shore-900*Boreal.profile(peaks,i/W)-34)*peakHeight+22*n(x/84,3)+9*n(x/31,9);
  offset[i]=72+18*n(x/70,33)+7*n(x*.04,56);prev[i]=shore
 }
 const ice=[[165,208,231],[194,184,236],[189,220,255]][s.id];
 const stone=[[27,51,84],[45,39,89],[27,48,85]][s.id];
 const random=Boreal.random(938);
 for(let z=0;z<502;z+=zStep){
  for(let i=0;i<W;i++){
   const x=i/scale,u=z-offset[i],q=x+.36*u*n(x*.007,z*.005)+9*n(x*.034,z*.013);
   let f=.0137,amp=40,height=0;
   for(let k=0;k<8;k++){
    height+=amp*(abs(n(q*f+4*k,z*f*.78))-.364);
    f*=2.09;amp*=.49
   }
   row[i]=ridge[i]+(u<0?-u*1.84:u*1.04)+height*peakHeight
  }
  for(let i=0;i<W;i++){
   const lo=prev[i],hi=row[i],a=round(lo*scale),b=min(H,round(hi*scale));
   if(b<=a||b<0||a>=H)continue;
   const x=i/scale,slope=(hi-lo)/zStep;
   const grad=(row[min(W-1,i+1)]-row[max(0,i-1)])*.5*scale;
   const dot=(.92-.69*grad+.38*(slope-1))/sqrt(1+grad*grad+slope*slope);
   const sun=clamp((dot+.04)*1.23);
   const snow=clamp((slope-abs(grad)*.44-.55)*1.49+.44*n(x*.19,z*.27)+.55-(hi-ridge[i])*.008);
   const fog=clamp((hi-399)/230)*.3;
   const amount=(.19+.74*sun)*(.07+.87*snow)*(.26+.74*clamp((606-hi)/225));
   const bloom=clamp(1-(hi-ridge[i])/125);
   const R=stone[0]*(.41+fog)+amount*ice[0]+sun*bloom*14;
   const G=stone[1]*(.42+fog)+amount*ice[1]+fog*13;
   const B=stone[2]*(.52+fog)+amount*ice[2]+fog*28;
   for(let y=max(0,a);y<b;y++){
    const j=(W*y+i)*4,g=random(-1,1)*(3+amount*13);
    px[j]=R+g;px[j+1]=G+g;px[j+2]=B+g;px[j+3]=255
   }
  }
  prev.set(row)
 }
 c.putImageData(im,0,0);c.setTransform(scale,0,0,scale,0,0);
 // A second distant ridge closes the passes between peaks.
 c.globalCompositeOperation='destination-over';
 c.beginPath();c.moveTo(0,shore+1);
 for(let x=0;x<w+2;x+=.69)c.lineTo(x,449+47*n(x/166,49)+23*n(x/37,5)+6*n(x*.16,4)+3*n(x*.66,3));
 c.lineTo(w,shore+1);c.closePath();c.fillStyle=['#437594','#795b9e','#426598'][s.id];c.fill();
 c.globalCompositeOperation='source-over'
}
