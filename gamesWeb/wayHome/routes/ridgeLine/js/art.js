'use strict';
const City=(()=>{
const c=document.getElementById('city').getContext('2d'),under=document.createElement('canvas');
under.width=1000;under.height=720;
const a=under.getContext('2d');
let seed=71;
const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function path(d,fill,stroke,w){
 const p=new Path2D(d);a.lineJoin='round';a.lineCap='round';if(fill){a.fillStyle=fill;a.fill(p)}
 if(stroke){a.strokeStyle=stroke;a.lineWidth=w;a.stroke(p)}
}
function box(x,y,w,h,col){a.fillStyle=col;a.fillRect(x,y,w,h)}
function oval(x,y,r,t,col){a.fillStyle=col;a.beginPath();a.ellipse(x,y,r,t,0,0,7);a.fill()}
function park(x,y,w,h){
 oval(x,y,w,h,'#b2d9ae');
 for(let i=0;i<w*.9;i++){
  const angle=R()*6.28,d=R()*.95,xx=x+Math.sin(angle)*w*d,yy=y+Math.cos(angle)*h*d;
  oval(xx+3,yy+4,5,5,'#549b7155');oval(xx,yy,5,6,i%3?'#81bd8c':'#65b58a')
 }
}
function tower(x,y,w,h,col){
 box(x+5,y-h+7,w,h,'#94784a23');box(x,y-h,w,h,col);box(x+w*.67,y-h,w*.33,h,'#43566644');box(x-2,y-h-4,w+4,6,'#fff8df');
 for(let i=0;i<h-12;i+=7)box(x+3,y-h+6+i,w*.48,3,'#55748377')
}
function town(x,y,k){
 oval(x,y,43,12,'#62756b27');
 tower(x-33,y-4,20,31,'#d8a06e');tower(x-9,y-4,23,45+k*4,'#99bec4');tower(x+16,y,17,25,'#dba474');
 if(k%2===0){
  path('M'+(x-36)+' '+(y-38)+'l13 -10 14 10Z','#b96a4f');
  box(x-5,y-60-k*4,3,13,'#627786')
 }
 oval(x-14,y-5,9,11,'#78b886');oval(x+24,y,10,9,'#559b7c')
}
function terrain(){
 box(0,0,1000,720,'#eee9d9');a.save();a.translate(450,350);a.rotate(-.27);
 for(let x=-730;x<700;x+=62)for(let y=-560;y<600;y+=43){
  const p=R();
  box(x,y,58,39,p>.89?'#bddbb1':'#dddaca');
  if(p<.89)for(let j=0;j<6;j++)box(x+3+j%3*18,y+3+Math.floor(j/3)*17,14,12,['#f7f0dd','#e7dfcc','#ece6d9'][Math.floor(R()*3)])
 }
 a.restore();
 for(const d of ['M-50 319Q222 198 480 361T1100 422','M-60 568C234 520 328 404 280 25','M149 750Q621 584 990 22','M616 -50Q644 200 769 269T1090 306','M9 169Q473 298 929 92','M374 -40Q471 324 425 720','M1000 640Q600 633 286 440T-40 460']){
  path(d,null,'#d8c9af',11);path(d,null,'#fffcef',8)
 }
 for(const [x,y,w,h] of [[50,35,177,112],[956,16,139,82],[3,669,195,140],[734,725,126,88],[335,259,83,55],[687,439,92,54],[105,380,66,34],[868,235,48,27],[512,82,65,34]])park(x,y,w,h);
 const water='M-60 417C119 484 200 298 340 401S526 480 592 313S770 226 840 366S982 558 1070 466';
 path(water,null,'#fdf8dc',95);path(water,null,'#80c4d2',84);path(water,null,'#a2dae0',68);
 path(water,null,'#bce9e9',56);
 for(const [x,y,t] of [[138,398,-.44],[331,395,.51],[493,449,-.69],[607,278,-1.04],[804,301,.98],[936,494,.6]]){
  a.save();a.translate(x,y);a.rotate(t);box(-11,-69,22,138,'#b6afa0');box(-8,-69,16,138,'#fff5da');box(-1,-69,2,138,'#d3b78f');a.restore()
 }
 for(const [x,y] of [[61,439],[255,370],[391,432],[548,401],[721,213],[865,420]]){
  oval(x,y,12,4,'#4c95a9');box(x-8,y-3,15,4,'white');box(x-4,y-6,6,5,'#db7655')
 }
 for(const [x,y,k] of [[319,206,0],[211,538,2],[530,567,1],[819,203,3],[863,565,2],[621,145,2],[358,628,2],[109,254,1],[737,372,0]])town(x,y,k);
 for(let i=0;i<12;i++){
  const x=R()*165,y=R()*100;
  path('M'+x+' '+y+'l24 -42 24 42Z','#629e80');path('M'+x+' '+y+'l24 -42 -4 42Z','#86bd8c');
  path('M'+(x+17)+' '+(y-29)+'l7 -13 7 13 -8 -3Z','#f6f1db')
 }
 a.fillStyle='#5c8789';a.font='italic 15px Georgia';a.fillText('River   Aster',166,382);
 a.fillStyle='#719579';a.fillText('WEST HILLS',30,645)
}
terrain();
function segment(i,p,q){
 let [x,y]=Game.stops[p],[u,v]=Game.stops[q];
 const length=Math.hypot(u-x,v-y),d=(i%2?1:-1)*(16+8*i);
 return {x,y,u,v,cx:(x+u)/2+(v-y)*d/length,cy:(y+v)/2-(u-x)*d/length}
}
function point(m,t){const w=1-t;
 return [m.x*w*w+2*m.cx*t*w+m.u*t*t,m.y*w*w+2*m.cy*t*w+m.v*t*t,Math.atan2(w*(m.cy-m.y)+t*(m.v-m.cy),w*(m.cx-m.x)+t*(m.u-m.cx))]
}
function paint(s,line,frame=null,t=0){
 c.drawImage(under,0,0);
 s.lines.forEach((l,i)=>{
  if(l.length<2)return;
  for(let j=0;j<l.length;j++){
   const m=segment(i,l[j],l[(j+1)%l.length]);
   c.beginPath();c.moveTo(m.x,m.y);c.quadraticCurveTo(m.cx,m.cy,m.u,m.v);
   c.lineWidth=i===line?15:13;c.strokeStyle='#fff9e9';c.stroke();
   c.lineWidth-=6;c.strokeStyle=Game.colors[i];c.stroke();
   const [x,y,r]=point(m,.62);c.save();c.translate(x,y);c.rotate(r);c.beginPath();c.moveTo(7,0);c.lineTo(-4,-4);c.lineTo(-4,4);c.fillStyle='white';c.fill();c.restore()
  }
 });
 s.lines.forEach((l,i)=>{
  if(l.length<2)return;
  const f=frame?.find(q=>q.i===i),m=segment(i,f?f.p:l[s.pos[i]],f?f.q:l[(s.pos[i]+1)%l.length]);
  const [x,y,r]=point(m,f?t:.29);
  c.save();c.translate(x,y);c.rotate(r);c.beginPath();c.roundRect(-26,-11,52,22,7);c.fillStyle='#fffdf3';c.fill();c.strokeStyle='#253949';c.lineWidth=3;c.stroke();
  for(let j=0;j<4;j++){c.fillStyle=Game.colors[i];c.fillRect(-20+j*11,-6,8,12)}
  c.restore()
 })
}
return {paint}
})();
