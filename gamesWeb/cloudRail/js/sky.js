'use strict';
// Layer the cloud banks behind the orthographic scene.
function sky(T,chapter){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 canvas.width=1800;canvas.height=1080;
 let s=4247;function rand(){s=Math.imul(s,1664525)+1013904223>>>0;return s/4294967296}
 const colors=[
 ['#45a9df','#abdff6','#7ab8e1','#fffdf3','#cbe8ff','#99cdee'],
 ['#778ac9','#ffce9b','#ffa986','#fff0c9','#ffcfab','#e4998a'],
 ['#3c5798','#9adce2','#93bced','#f9fcff','#ccdefb','#9db3ec']
 ][chapter];
 const fade=ctx.createLinearGradient(0,0,0,1080);
 for(let i=0;i<3;i++)fade.addColorStop(i/2,colors[i]);
 ctx.fillStyle=fade;ctx.fillRect(0,0,1800,1080);
 function puff(x,y,r,h,a,b){
  const g=ctx.createLinearGradient(0,y-h,0,y+h);
  g.addColorStop(0,a);g.addColorStop(1,b);ctx.fillStyle=g;
  ctx.beginPath();ctx.ellipse(x,y,r,h,0,0,Math.PI*2);ctx.fill()
 }
 function bank(x,y,k){
  const parts=[];
  for(let i=0;i<45;i++){
   const t=rand()*2-1,r=k*(.08+.19*rand())*(1.1-.6*Math.abs(t));
   parts.push([x+t*k,y-k*(.37+rand()*.2)*(1-Math.abs(t)),r])
  }
  ctx.save();ctx.shadowColor=colors[3];ctx.shadowBlur=12;
  for(let [a,b,r] of parts)puff(a,b,r*1.38,r,colors[3],colors[4]);
  ctx.shadowBlur=0;
  for(let [a,b,r] of parts)puff(a+k*.04,b+k*.077,r*1.4,r,colors[4],colors[5]);
  for(let i=0;i<16;i++)puff(x+(rand()-.5)*k*1.55,y+k*(rand()*.1-.12),k*.35,k*.066,colors[4],colors[5]);
  ctx.restore()
 }
 ctx.globalAlpha=.28;
 for(let i=0;i<31;i++)puff(rand()*1800,rand()*800,rand()*166,1+rand()*2,'#fff','#fff');
 ctx.globalAlpha=.32;
 for(let i=0;i<14;i++)bank(rand()*1920,240+rand()*490,110+rand()*270);
 ctx.globalAlpha=1;
 for(let [x,y,k] of [[-15,500,385],[1510,636,425],[875,897,569],[340,887,460],[1755,422,303],[1790,928,488],[10,1110,570],[1190,1210,522],[1656,1226,389],[520,1330,648]])bank(x,y,k);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;return texture
}
