'use strict';
// Pixel painter. Islands are built in scanlines, from the tidal shelf up to the tree canopy.
const Chart=(()=>{
let c,seed=1;
const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const rnd=n=>Math.floor(R()*n);
function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function line(x,y,u,v,col,w=1){
 let n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
 for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,col)
}
function oval(x,y,w,h,col){
 for(let i=-Math.floor(h);i<=h;i++){const k=Math.round(w*Math.sqrt(1-i*i/h/h));box(x-k,y+i,k*2+1,1,col)}
}
function poly(points,col){
 const ys=points.map(p=>p[1]);
 for(let y=Math.floor(Math.min(...ys));y<Math.max(...ys);y++){
  const xs=[];
  points.forEach(([x1,y1],i)=>{const [x2,y2]=points[(i+1)%points.length];if((y1>y)!==(y2>y))xs.push(x1+(x2-x1)*(y-y1)/(y2-y1))});
  xs.sort((a,b)=>a-b);
  for(let i=0;i<xs.length;i+=2)box(xs[i],y,Math.max(1,Math.round(xs[i+1])-Math.round(xs[i])),1,col)
 }
}
function grad(y,h,colors){
 const g=c.createLinearGradient(0,y,0,y+h);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g
}
const coast=[
 ['#174766','#167393','#1b91a3','#36b6b5','#79daca','#e3fce0','#ffd58d','#ffffc0','#529556','#9cc953','#e1e675','#185649','#328455','#85bd47'],
 ['#253e68','#306590','#448aaa','#52b0b3','#9ed8bd','#fff6c2','#edac60','#ffdf92','#bd6841','#ed9957','#ffca70','#455e42','#588552','#b4bb55'],
 ['#223658','#29557c','#4485a1','#6faec0','#a9e0e8','#f0ffff','#87b2ce','#e7ffff','#7095b0','#c7e6ed','#ffffff','#264366','#3d7681','#afd0db'],
 ['#232956','#3e4c87','#5563a0','#278dab','#56ccca','#e7fce8','#ffb199','#ffe1b8','#488070','#83c092','#cfea92','#333e63','#8e588e','#ff99a4']
];
const dark='#432d31',wood='#985032',sun='#ffba54',cream='#fff5ce',red='#be3f2d';
function pine(x,y,h,p,palm=false){
 box(x-1,y-h,2,h,'#603f32');
 if(palm){
  for(let j=-2;j<=2;j++){
   for(let i=0;i<=6;i++){const X=x+j*i*.66,Y=y-h+Math.pow(i-3,2)*.4-2+(j%2)*2;box(X,Y,3,3,p[11]);box(X,Y-1,2,2,p[13])}
  }return
 }
 for(let q=2;q>=0;q--){
  const yy=y-h+q*h*.2,t=Math.ceil(h*.45);
  for(let j=0;j<t;j++){
   const w=Math.floor(j*.58);box(x-w,yy+j,w*2+1,1,p[11]);box(x-w,yy+j,w+1,1,p[12]);if(j%3!==2)box(x-w,yy+j,1+w*.55,1,p[13])
  }
 }
}
function flag(x,y,n=8){
 box(x,y,1,n,dark);box(x,y,1,1,'#ffe798');box(x+1,y+1,6,3,red);box(x+1,y+1,6,1,'#ff8851');box(x+6,y+2,3,2,'#fa5236')
}
function house(x,y,h,t=0){
 const w=Math.floor(h*.72),top=y-h;
 box(x-w-1,top,2*w+3,h+1,dark);
 box(x-w,top,2*w+1,h,'#c87a44');box(x-w,top,w+1,h,'#ffe6a0');
 box(x-w+1,top+2,2,h-2,'#fff7ca');
 box(x-2,y-5,3,5,'#6d4334');box(x+3,y-5,2,3,'#663a31');box(x+3,y-5,1,2,sun);
 if(h>11){box(x-w,top+5,w*2+1,1,'#8d452b');for(let i=-w+2;i<w;i+=4){box(x+i,top+1,2,3,'#63352c');box(x+i,top+1,1,2,'#ffba42')}}
 box(x+3,top-7,2,7,'#7c4531');box(x+2,top-7,4,1,cream);
 for(let j=0;j<=w;j++){
  const a=Math.round((w-j)*.68);
  box(x-w-2+a,top-w+j,2*w+5-2*a,1,dark);
  if(j&&j<w){box(x-w-1+a,top-w+j,2*w+3-2*a,1,t?'#214560':'#a33327');box(x-w-1+a,top-w+j,w+3,1,t?'#3e8490':j%3?'#ef632e':'#ce4426');box(x-w-1+a,top-w+j,2,1,t?'#7ac7bd':'#ffb54c')}
 }
}
function tower(x,y,h,mill){
 let t=y-h;
 for(let i=0;i<h;i++){
  const w=Math.floor(3+i/h*3);
  box(x-w-1,t+i,w*2+3,1,dark);
  const stripe=!mill&&Math.floor(i/6)%2;
  box(x-w,t+i,w*2+1,1,stripe?'#a5382a':'#c98f67');box(x-w,t+i,w+2,1,stripe?'#f35737':cream)
 }
 box(x-2,y-5,3,5,dark);box(x-1,t+7,2,3,dark);
 box(x-6,t,13,2,dark);box(x-4,t-5,9,5,dark);box(x-3,t-5,6,4,'#ffa723');box(x-2,t-5,3,4,cream);
 for(let i=0;i<6;i++){box(x-i,t-11+i,2*i+1,1,'#8b3525');box(x-i,t-11+i,i+1,1,'#fa6732')}
 if(mill){
  for(let i=0;i<4;i++){
   const a=.58+i*Math.PI/2,u=Math.cos(a),v=Math.sin(a);
   line(x,t+2,x+u*15,t+2+v*15,dark,2);
   line(x+u*5-v,t+2+v*5+u,x+u*14-v,t+2+v*14+u,cream,3)
  }
  box(x-1,t+1,4,4,wood)
 }else flag(x,t-20,10)
}
function peak(x,y,h,p,snow){
 for(let i=0;i<h;i++){
  const v=i/h,w=Math.round(i*.83+Math.sin(v*13)*i*.13+R()*1.5),a=Math.round(Math.sin(i/5)*2-w*.28);
  box(x-w,y-h+i,2*w+1,1,'#31465a');
  box(x-w,y-h+i,w+a+1,1,snow?'#7595b0':'#8d7660');
  box(x-w,y-h+i,w*.4+1,1,snow?'#afcfe2':'#c0a261');
  if(v<.29+R()*.08){box(x-w,y-h+i,w+1,1,'#fff9db');box(x,y-h+i,w,1,'#b5c6ca')}
  if(v>.53){box(x-w,y-h+i,w*.3,1,p[8]);box(x+w*.65,y-h+i,w*.35,1,p[11])}
 }
}
function island(x,y,w,h,r,id){
 const p=coast[r],shift=R()*6,rad=a=>1+.11*Math.cos(3*a+shift)+.09*Math.sin(5*a+shift)+.042*Math.sin(a*9-shift)+.023*Math.sin(17*a);
 const path=[];
 for(let a=0;a<6.283;a+=.024)path.push([Math.cos(a)*rad(a),Math.sin(a)*rad(a)]);
 const layer=(d,dy,col)=>poly(path.map(([u,v])=>[x+u*(w+d),y+v*(h+d*.67)+dy]),col);
 for(let j=0;j<4;j++)layer((24-j*5)*Math.min(1,.24+w*.045),4,[p[2],p[3],p[4],p[3]][j]);
 for(let i=0;i<w*4;i++){
  const a=R()*6.28,d=R()*25+2;
  box(x+Math.cos(a)*rad(a)*(w+d),y+Math.sin(a)*rad(a)*(h+d*.67)+4,1+rnd(5),1,R()>.5?'#ffffff73':'#0f719357')
 }
 layer(5,4,p[5]);layer(4,4,p[6]);layer(2,3,p[7]);
 if(w<10){layer(0,2,p[8]);layer(-1,0,p[9]);return}
 const cliff=id===1||id===4?10:5;
 for(let i=cliff;i>0;i--)layer(-3,i,[dark,'#704838','#995837','#bd8045','#dea459'][Math.min(4,cliff-i)]);
 layer(-3,0,p[8]);layer(-5,-1,p[9]);
 for(let j=0;j<110;j++){
  const a=R()*6.28,d=R()*.86;box(x+Math.cos(a)*w*d,y+Math.sin(a)*h*d,1+rnd(4),1,R()>.36?p[10]:p[8])
 }
 if(id<0){pine(x,y,10,p,r===1);return}
 if(id===1||id===3||r===2||r===1&&id===0){peak(x+7,y-8,h+15,p,r===2);peak(x-9,y-6,h+5,p,r===2)}
 for(let i=0;i<25;i++){
  const a=R()*6.28,u=Math.round(Math.cos(a)*(w*.5+R()*w*.28)),v=Math.sin(a)*h*.56;
  if(Math.abs(u)>w*.48||v<-5)pine(x+u,y+v,8+rnd(12),p,r===1||id===3&&r!==2)
 }
 const side=id===2||id===3?-1:1;
 for(let i=0;i<w+5;i++){
  box(x+i*side,y+7,1,6,i%3?'#bf7841':wood);box(x+i*side,y+7,1,1,'#ffca7c');
  if(i%7===0){box(x+i*side,y+6,2,3,dark);box(x+i*side,y+5,2,1,cream);box(x+i*side,y+11,2,3,dark)}
 }
 house(x-10,y+2,10,r===2);house(x+9,y+4,9,1);
 if(id===0){house(x,y-4,16);flag(x-1,y-41,12);tower(x-18,y+2,16,false);house(x+18,y+5,10);house(x-4,y+8,9,1)}
 if(id===2||id===4)tower(x+2,y+3,23,id===(r%2?4:2));
 if(r===1){house(x-19,y+4,12,1);house(x+17,y+5,11,1)}
 if(r===3){
  for(const dx of [-22,20]){
   const hue=dx>0?'#cf76e8':'#79edff';
   poly([[x+dx-5,y-10],[x+dx,y-20],[x+dx+5,y-10],[x+dx,y+3]],hue);
   line(x+dx,y-18,x+dx-3,y-10,cream)
  }
 }
 if(id===1||id===3){house(x,y+7,11,r===2);flag(x-2,y-22,11)}
}
function boat(x,y,tier,dir){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir,1);
 oval(0,2,17,3,'#16657d');box(-20,0,41,1,'#ddfff1');box(-15,4,12,1,'#8fe7d4');
 for(let i=0;i<7;i++){
  box(-17+Math.floor(i*.55),i-7,35-i*1.7,1,dark);
  if(i===2||i===4)box(-16+i*.5,i-7,31-i*1.55,1,i===2?'#ffb343':'#b25d2f')
 }
 line(10,-6,22,-11,wood,2);line(0,-32,20,-11,dark);line(-12,-23,-17,-7,dark);
 for(let j=0;j<3;j++){
  const X=[-11,0,10][j],H=[22,32+tier,19][j],W=[9,15,8][j];
  box(X,-H,2,H-6,dark);flag(X,-H-4,6);
  for(let i=0;i<H-9;i++){
   const b=Math.sin(i/(H-9)*3.14),left=X-Math.floor(W*.53)+Math.round(b*2);
   box(left-1,i-H+2,W+2,1,'#7d482f');box(left,i-H+2,W,1,j===1?'#ffdc8a':'#e5ab66');
   box(left+2,i-H+2,W-3,1,j===1||tier<2?'#fff9db':'#f95b35');
   if(i===0||i===H-10)box(left-2,i-H+2,W+4,1,'#9c5029')
  }
 }
 oval(3,-20,4,4,'#dc4627');box(3,-23,1,7,'#ffe089');box(0,-20,7,1,'#ffe089');
 for(let i=-12;i<14;i+=5)box(i,-4,2,2,dark);
 c.restore()
}
function cloud(x,y,w){
 for(let j=0;j<9;j++){
  const xx=x+(j-4)*w/5,h=w*(.12+Math.sin(j*.39)*.14)*(.5+R()*.8);
  oval(xx,y-h/2,h*1.6,h,'#adced1');oval(xx,y-h/2-2,h*1.45,h,'#fff9de')
 }
}
const layouts=[
 [[.411,.49],[.166,.302],[.677,.225],[.837,.577],[.498,.796]],
 [[.22,.57],[.422,.237],[.817,.32],[.79,.742],[.495,.747]],
 [[.33,.30],[.16,.61],[.73,.214],[.80,.573],[.50,.79]],
 [[.466,.23],[.17,.429],[.841,.37],[.716,.766],[.393,.691]]
];
function paint(canvas,r){
 const w=canvas.width,h=canvas.height;
 c=canvas.getContext('2d');seed=10922+r;
 const p=coast[r];box(0,0,w,h,grad(0,h,[p[0],p[1],p[2],p[1],p[0]]));
 for(let j=0;j<210;j++){
  const x=rnd(w),y=rnd(h);oval(x,y,22+rnd(49),4+rnd(21),R()<.5?'#a5f7ef08':'#0028510b')
 }
 for(let j=0;j<w*h/46;j++){
  const x=rnd(w),y=rnd(h);
  box(x,y,1+rnd(6),1,R()<.45?'#09295230':'#b6fff434');
  if(j%11===0){box(x,y,3,1,'#95e0de96');box(x-3,y+1,3,1,'#95e0de96');box(x+3,y+1,3,1,'#95e0de96')}
 }
 for(let x=0;x<w;x+=55)box(x,0,1,h,'#b3fcff0a');
 for(let y=0;y<h;y+=55)box(0,y,w,1,'#b3fcff0a');
 const points=layouts[r].map(([x,y])=>[Math.round(x*w),Math.round(y*h)]);
 for(const [x,y,z] of [[-.015,.56,28],[.066,.69,9],[.223,.71,14],[.278,.768,5],[.375,.158,9],[.415,.198,4],[.93,.23,15],[1,.30,8],[.75,.90,7],[.70,.865,3],[.583,.537,5],[.043,.165,6],[.94,.812,5]])if(points.every(([u,v])=>Math.hypot(x*w-u,y*h-v)>z+48))island(x*w,y*h,z,z*.55,r,-1);
 const docks=points.map(([x,y],i)=>{
  const z=Math.min(w/11,h/8.5)*(i===0?1.13:.92);
  island(x,y,z,z*.52,r,i);return [Math.round(x+(z+10)*(i===2||i===3?-1:1)),y+14]
 });
 return {points,docks}
}
function move(canvas,base,data,s,r,to,f){
 c=canvas.getContext('2d');c.drawImage(base,0,0);
 const w=canvas.width,h=canvas.height;
 seed=729;
 for(let j=0;j<200;j++){
  const x=rnd(w),y=rnd(h),k=Math.sin(f*.002+j*18);
  if(k>.32){box(x,y,1+2*k,1,'#eaffff99');if(k>.985)box(x+1,y-1,1,3,'#fffed9')}
 }
 const home=Tide.region(s.port)===r;
 const start=home?data.docks[s.port%5]:[0,h*.5];
 if(to!=null){
  const end=data.docks[to%5],dx=end[0]-start[0],dy=end[1]-start[1],n=Math.hypot(dx,dy);
  for(let k=0;k<n;k+=7){
   let t=(k+f/120%7)/n;
   if(t>1)continue;
   const x=start[0]+dx*t,y=start[1]+dy*t-Math.sin(t*Math.PI)*n*.135;
   box(x,y,3,3,'#53331294');box(x,y,3,2,'#ffed92')
  }
 }
 if(home)boat(start[0],start[1]+Math.sin(f/500),s.ship,[2,3].includes(s.port%5)?-1:1);
 for(let j=0;j<12;j++){
  const x=(w*R()+f*.006)%w,y=h*R()+Math.sin(j*7+f*.002)*2;
  const t=Math.round(Math.sin(j+f*.008));
  line(x-3,y+t,x,y+1,cream);line(x,y+1,x+3,y+t,cream)
 }
 c.globalAlpha=.73;
 for(const [x,y,z] of [[.01,.07,39],[.89,.03,46],[1,.76,37],[.32,.99,50],[.01,.82,33]])cloud(w*x+Math.sin(f*.0002+x*12)*10,h*y,z);
 c.globalAlpha=1
}
function vista(canvas,id){
 c=canvas.getContext('2d');seed=667+id;
 const r=Tide.region(id),p=coast[r],w=canvas.width,h=canvas.height;
 box(0,0,w,h,grad(0,h,[['#408bad','#fab059','#6986b6','#795499'][r],['#b8e4dc','#ffe59e','#d3eaf1','#ffb684'][r],'#fff1b1']));
 oval(56,36,15,15,'#fff5b9');
 cloud(9,30,24);cloud(123,25,27);cloud(82,42,18);
 for(let i=0;i<w;i++){
  const y=51+Math.sin(i*.08)*4+Math.sin(i*.21)*2+rnd(3);
  box(i,y,1,24,'#689298');box(i,58+Math.sin(i*.1)*3+rnd(4),1,15,'#396979')
 }
 box(0,65,w,36,grad(65,36,[p[3],p[0]]));
 for(let i=0;i<250;i++){const x=rnd(w),y=65+rnd(30);box(x,y,1+rnd(8),1,Math.abs(x-52)<rnd(26)?'#ffeeae':'#a6dacc66')}
 peak(211,61,44,p,r===2);
 for(let i=0;i<26;i++)pine(129+rnd(100),62+rnd(6),11+rnd(22),p,r===1);
 box(124,64,108,10,wood);box(95,69,45,3,dark);
 for(let x=97;x<146;x+=6)box(x,69,2,8,dark);
 for(let i=0;i<8;i++)house(131+12*i,66+rnd(4),10+rnd(12),i%3===2);
 tower(159,65,38,id%5===2);house(183,73,21);house(209,74,16,1);
 boat(102,77,0,1);
 for(let i=0;i<6;i++){let x=50+rnd(46),y=12+rnd(17);line(x-2,y,x,y+1,dark);line(x,y+1,x+2,y-1,dark)}
}
return {paint,move,vista}
})();
