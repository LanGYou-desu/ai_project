'use strict';
// A high-resolution paper surface for the artwork. Only cover the painted backdrop.
// Reconstruct luma contrast at the source texel scale, keeping flat gradients smooth.
// Use strips to bound working memory, including on portrait displays.
function printSurface(c,scale){
 const {width:w,height:h}=c.canvas;
 const pitch=Math.max(1,Math.min(5,Math.round(.74*scale)));
 const step=w*pitch;
 const luma=new Uint16Array(w*(128+pitch*2));
 const carry=new Uint16Array(step);
 let rng=1932817;
 for(let y=0;y<h;y+=128){
  const n=Math.min(128,h-y);
  const tile=c.getImageData(0,y-pitch,w,n+2*pitch),rgba=tile.data;
  for(let i=0,j=0;i<rgba.length;i+=4,j++)
   luma[j]=rgba[i]*3+rgba[i+1]*6+rgba[i+2];
  if(y>0)luma.set(carry);
  if(n>=pitch)carry.set(luma.subarray(n*w,n*w+step));
  for(let j=step;j<step+n*w;j++){
   const m=luma[j],x=j%w;
   const a=luma[j-pitch],b=luma[j+pitch],u=luma[j-step],v=luma[j+step];
   const sharp=(m*4-a-b-u-v)*.015;
   rng=(Math.imul(rng,1664525)+1013904223)>>>0;
   const grain=((rng>>>24)+(rng>>>16&255)-255)*.017;
   const interior=x>=pitch&&x<w-pitch&&(y>0||j>=step*2)&&(y+n<h||j<n*w);
   const delta=grain+(interior?sharp/(1+.053*Math.abs(sharp)):0);
   const k=j*4;
   rgba[k]+=delta;rgba[k+1]+=delta;rgba[k+2]+=delta
  }
  c.putImageData(tile,0,y-pitch,0,pitch,w,n)
 }
}
