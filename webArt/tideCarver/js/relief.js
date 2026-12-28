'use strict';
function relief(grid,state,canvas,view){
 const {max,min,abs,floor,sqrt,sin,cos}=Math,{sample,grain,clamp}=Coast;
 const noise=grain(state.seed+13),r=Coast.random(state.seed+73);
 const w=canvas.width,h=canvas.height;
 const step=view.width/w,pad=Math.ceil(15/step)+2,pitch=w+2*pad;
 const ctx=canvas.getContext('2d',{alpha:false});

 const palette=[
  [-165,4,24,58],[-117,4,45,81],[-82,4,68,97],[-59,2,102,124],[-41,3,143,151],
  [-26,23,180,178],[-17,75,209,194],[-9,135,228,207],[-4,192,239,213],
  [-1,224,233,197],[.6,242,213,152],[4,255,238,189],[8,242,225,169],[10,218,190,115],
  [13,156,164,65],[19,97,142,53],[28,41,109,53],[47,24,85,44],[69,23,74,52],[95,41,82,51],[150,91,109,67]
 ];
 const ink=new Float32Array(4096*3);
 for(let i=0;i<4096;i++){
  const v=i*.1-200;let a=0;
  while(a<palette.length-2&&palette[a+1][0]<v)a++;
  const b=palette[a],c=palette[a+1],t=clamp((v-b[0])/(c[0]-b[0]));
  for(let j=0;j<3;j++)ink[i*3+j]=b[j+1]+(c[j+1]-b[j+1])*t
 }
 const tileSize=min(384,h),size=(tileSize+pad*2)*pitch;
 const high=new Float32Array(size),raw=new Float32Array(size),grainMap=new Float32Array(size);
 const offsets=[1.6,4,8,13].map(k=>(floor(k/step)||1)*pitch+(floor(.73*k/step)||1));
 const {x:x0,y:y0}=view;
 function tile(top){
  const rows=min(tileSize,h-top),im=ctx.createImageData(w,rows),pixels=im.data;
  for(let j=-pad;j<rows+pad;j++){
   const y=y0+(top+j+.5)*step;
   for(let i=-pad;i<w+pad;i++){
    const x=x0+(i+.5)*step,k=(j+pad)*pitch+i+pad;
    const a=noise(x*.079,y*.079),b=noise(.173*x,.173*y),d=noise(.383*x,.383*y);
    const small=noise(x*.94,y*.94),fine=noise(x*2.36,y*2.36);
    const z=sample(grid,x,y)-state.tide+3.6*a+1.92*b+.88*d+.39*small+.19*fine;
    const canopy=clamp((z-10+b*2)*.28),t=clamp((b*.38+d*.46+small*.17+fine*.11+.65));
    const leaf=sqrt(t)*6.4;
    high[k]=max(0,z-13)*.55+canopy*(4.5+leaf+2.1*a+b+.5*small)+.12*max(0,z);
    raw[k]=z;grainMap[k]=a*.8+b+.68*d+.35*small+.14*fine
   }
  }
  let index=0;
  for(let j=0;j<rows;j++){
   const y=y0+(top+j+.5)*step;
   for(let i=0,k=(j+pad)*pitch+pad;i<w;i++,k++){
    const x=x0+(i+.5)*step,z=raw[k],m=grainMap[k],canopy=clamp((z-9)*.21);
    let v=z,lum=1,fog=0,add=0,shade=0;
    const g=r()-.5;
    if(z<0){
     const a=noise(x*.028+y*.016,y*.027),b=noise(x*.108,y*.111);
     const coral=clamp(1-abs(z+31)/38);
     v+=coral*(a*12+m*4+9*b-8);
     const ripple=noise(.58*x+.21*y,.71*y-x*.61);
     const cross=noise(x*.14+y*.37,y*1.51-x*.44);
     const fleck=clamp((ripple+cross-1.11)*1.73);
     const swell=sin(z*1.23+a*3+m*.61);
     const surf=clamp(1+z/12);
     fog=surf*(clamp((swell-.39+g*.41)*2)*.58+clamp(1+z/2)*.91);
     fog+=clamp(1-abs(z+40)*.11)*clamp((swell+m-.5)*.62)*.32;
     lum+=.027*m+.061*ripple+.042*cross;
     const glint=clamp(1-abs(x-y*.59-431)/413);
     add=fleck*(8+67*glint*glint)+ripple*3;
     
    }else{
     const slope=(high[k+1]-high[k-1]+high[k+pitch]-high[k-pitch])/(4*step);
     const dx=(high[k+1]-high[k-1])/(2*step),dy=(high[k+pitch]-high[k-pitch])/(2*step);
     const light=(.79+1.08*slope)/sqrt(1+dx*dx+dy*dy);
     let shadow=0;
     for(let q=0;q<4;q++)shadow=max(shadow,(high[k-offsets[q]]-high[k])/[2,4,8,13][q]-.55);
     shade=clamp(shadow)*.69;
     const hill=noise(x*.016,y*.016);
     lum+=canopy*((light-.48)*.78+hill*.21+.18*m);
     add+=canopy*max(0,light-.33)*(15+6*m);
     v+=canopy*(hill*12+m*2);
     if(z>58&&hill+m*.25>.54){
      v=61;add+=clamp((hill+.25*m-.54)*4)*(66+22*m)
     }
    }
    const ix=clamp(floor(v*10+2000),0,4095)*3;
    const texture=g*(z<0?7:16)+add;
    const l=lum*(1-shade)*(1-clamp(fog)),f=clamp(fog)*242;
    pixels[index++]=ink[ix]*l+texture+f+canopy*max(0,lum-1)*69;
    pixels[index++]=ink[ix+1]*l+texture+f+shade*8;
    pixels[index++]=ink[ix+2]*l+texture*.84+f+shade*19;
    pixels[index++]=255
   }
  }
  ctx.putImageData(im,0,top)
 }
 return {tile,tileSize}
}
