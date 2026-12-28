'use strict';
function ocean(grid,state){
 const r=Coast.random(state.seed+703),foam=[],shine=[];
 const {sin,cos,PI}=Math;
 const track=Voyage.route(grid,state.tide,state.ports);
 for(let i=0;i<38000;i++){
  const x=r()*1600,y=r()*900,z=Coast.sample(grid,x,y)-state.tide;
  if(z< -2&&z> -14){
   const a=Math.atan2(Coast.sample(grid,x,y+2)-Coast.sample(grid,x,y-2),Coast.sample(grid,x+2,y)-Coast.sample(grid,x-2,y));
   foam.push([x,y,a,z,r()*4])
  }else if(z< -14&&i<1630)shine.push([x,y,r()*7,r()*3,r()*1.7])
 }
 function draw(c,t,guide){
  c.fillStyle='#edffff';
  for(const [x,y,a,z,b] of foam){
   const f=(t*.31+b)%1,d=f*4.5;
   c.globalAlpha=.59*sin(f*PI)**2;
   c.beginPath();c.ellipse(x+cos(a)*d,y+sin(a)*d,.7,1.6+b,a,0,6.29);c.fill()
  }
  for(const [x,y,a,b,size] of shine){
   const f=sin(t*b+a);
   if(f<.7)continue;
   c.globalAlpha=f**14*.94;
   c.beginPath();c.ellipse(x+2*sin(t+a),y,size*1.9,.36+size*.24,-.42,0,6.29);c.fill()
  }
  c.globalAlpha=1;
  Voyage.sail(c,track,t,guide);
  for(let j=0;j<9;j++){
   const x=(t*22+985+j*17)%1840-130,y=350+108*sin(t*.18+j*.14)+38*sin(j*7.21);
   const a=sin(t*6+j*4)*2.6;
   for(let offset of [19,0]){
    c.save();c.translate(x+offset,y+offset);c.rotate(.28*sin(t*.34+j*.17));
    c.scale(.68,.68);c.fillStyle=offset?'#042a3a5e':'#fffff0';
    c.beginPath();c.moveTo(0,-2);c.lineTo(4,-9);c.lineTo(a,-14);
    c.lineTo(1,-9);c.lineTo(-3,-1);c.lineTo(-5,0);c.lineTo(-3,1);c.lineTo(1,9);c.lineTo(a,14);
    c.lineTo(4,9);c.lineTo(0,2);c.lineTo(5,0);c.fill();c.restore()
   }
  }
 }
 return {track,draw}
}
