'use strict';
// Draw the sky separately so that a snapshot can include it without any UI or camera preview.
function drawSky(canvas,index,night){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,u=Math.min(w,h);
  const random=Isles.random(872), high=night?'#102757':['#76caf5','#ffa177','#98caff'][index];
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,high);
  sky.addColorStop(.64,night?'#415995':['#c7f0fb','#ffe4ae','#ffe1e7'][index]);
  sky.addColorStop(1,night?'#9276a5':['#feedd0','#ffceae','#f7ddfb'][index]);
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  function glow(x,y,r,color,scale=1){
    c.save();c.translate(x,y);c.scale(1,scale);
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();
  }
  const small=w<h;
  if(night)for(let i=0;i<170;i++){
    const x=random()*w,y=random()*h*.75,r=(.7+random()**3*2)*u/760;
    c.fillStyle='#ffffdd';c.fillRect(x-r,y-r,r*2,r*2);
    if(i%7===0){c.fillRect(x-.5*r,y-3*r,r,6*r);c.fillRect(x-3*r,y-.5*r,6*r,r);}
  }
  const sx=w*(small?.77:.812),sy=h*(small?.208:.236),size=u*.008;
  glow(sx,sy,u*.23,night?'#ffedb564':'#fff7bcbb');
  for(let i=-7;i<=7;i++){
    const d=Math.round(Math.sqrt(55-i*i));
    c.fillStyle=night?'#fff6d2':i>3?'#fff3ae':'#fffac6';
    c.fillRect(sx-(d+.5)*size,sy+i*size,(d*2+1)*size,size+.55);
  }
  function cloud(cx,cy,scale,opacity){
    c.save();
    c.translate(cx*w,cy*h);
    const step=scale*u*.01;
    c.scale(step,step);
    c.globalAlpha=opacity;
    const fill=night?['#6779b3','#45598f','#3e5188']:['#fffeef','#fcffff','#e0f2fb'];
    for(const [x,y,a,b] of [[-14,0,28,2],[-10,-2,20,3],[-6,-4,10,4],[-4,-6,6,3],[5,-3,3,2],[16,0,3,1],[-18,2,7,1]]){
      c.fillStyle=fill[2];c.fillRect(x,y,a,b);
      c.fillStyle=fill[1];c.fillRect(x,y,a,b-.8);
      c.fillStyle=fill[0];c.fillRect(x,y,a,.52);
    }
    c.restore();
  }
  cloud(.109,.32,.89,.84);cloud(.3,.193,.47,.64);
  cloud(.873,.291,.68,.9);cloud(1,.548,1.2,.66);
  cloud(-.02,.625,1.6,.52);cloud(.21,.701,.47,.46);
  cloud(.83,.768,.55,.49);
  // Blocky gulls with a shallow V silhouette.
  function gull(x,y,scale) {
    c.save();c.translate(x*w,y*h);c.scale(scale*u*.0037,scale*u*.0037);
    c.fillStyle=night?'#c9ceff':'#4781a1';
    for(const side of [-1,1]){
      c.fillRect(side>0?0:-2,0,2,1);c.fillRect(side>0?1:-4,-1,3,1);c.fillRect(side>0?3:-6,-2,3,1);
    }
    c.restore();
  }
  gull(.236,.299,.84);gull(.263,.33,.52);gull(.195,.266,.52);gull(.764,.424,.62);gull(.793,.398,.39);
  glow(w*.5,h*(small?.687:.812),Math.min(w*.37,h*.385),night?'#1b254681':'#39759054',.13);
}
