'use strict';
// A distant hill town with terraced roofs, a lantern dome and a pilgrimage viaduct.
function Citadel(T,w){
 const {group,mesh,box,tube,cone,oval,rod,gem,limb,mat,flat,bake,gold,bronze,tile,marble,stone}=w;
 const {PI,sin,cos}=Math,tau=2*PI;
 // Cut lancets and masonry in one repeating facade to keep distant houses inexpensive.
 const facade=w.paint(768,512,c=>{
  const rand=Trail.random(949);
  for(let i=0;i<32;i++)for(let j=-1;j<32;j++){
   const a=171+rand()*61;
   c.fillStyle='rgb('+a+','+(a*.94)+','+(a*.8)+')';c.fillRect(j*24+(i%2)*12,16*i,23,15)
  }
  for(let i=0;i<16;i++)for(let j=0;j<3;j++){
   const x=24+i*48,y=j*157+14;
   c.fillStyle='#725839';c.fillRect(x-19,y+132,38,7);
   c.beginPath();c.moveTo(x-12,y+131);c.lineTo(x-12,y+45);c.lineTo(x,y+18);c.lineTo(x+12,y+45);c.lineTo(x+12,y+131);c.closePath();
   c.lineWidth=6;c.strokeStyle='#fcdeac';c.stroke();c.fillStyle=rand()<.27?'#ffe7ab':'#25323e';c.fill();
   c.fillStyle='#896030';c.fillRect(x-1,y+42,2,86)
  }
 });
 const facadeMat=mat(0xffeecd,facade,{bumpMap:facade,bumpScale:.12});
 const lit=flat(0xffda80),slate=mat(0x35515a);
 const pillars=new T.CylinderGeometry(1,1,1,20);w.shared.add(pillars);
 function tower(g,x,y,z,r,h,dome=false,fine=false){
  const f=group(g,x,y,z);
  mesh(f,pillars,facadeMat,0,h*.47,0,r,h*.94,r);
  for(const a of [.15,.89,.949])tube(f,a===.89?bronze:stone,0,a*h,0,r*1.127,.05*h);
  if(dome){
   oval(f,tile,0,h*.987,0,1.22*r,1.42*r,1.22*r);
   for(let j=0;j<12;j++){
    const a=j*tau/12;
    limb(f,gold,[[1.24*r*sin(a),h,1.24*r*cos(a)],[.98*r*sin(a),h+.86*r,.98*r*cos(a)],[0,h+1.46*r,0]],.037*r,.04*r,5)
   }
   tube(f,stone,0,h+1.45*r,0,.28*r,.59*r);
   cone(f,gold,0,h+2.02*r,0,r*.32,r*.89)
  }else{
   cone(f,tile,0,h*1.135,0,r*1.32,h*.407);
   cone(f,gold,0,h*1.371,0,r*.13,h*.17)
  }
  if(fine)for(let j=0;j<8;j++){
   const a=j*PI/4,X=sin(a)*r,Z=cos(a)*r;
   rod(f,marble,[1.17*X,0,1.17*Z],[X,.96*h,Z],r*.12,r*.058);
   gem(f,lit,1.12*X,.829*h,1.12*Z,r*.077,h*.054,r*.077);
   cone(f,gold,1.12*X,h,1.12*Z,r*.125,h*.206)
  }
 }
 function build(parent,n,cliff,waterfall){
  const rnd=Trail.random(121+n*611);
  const city=group(parent,-81,-3,-196);
  cliff(city,34,rnd);
  for(let j=0;j<3;j++){
   const r=34-j*7;
   mesh(city,pillars,facadeMat,0,3.3+j*6,0,r,7,r);
   tube(city,marble,0,6.6+j*6,0,r+.55,.8);
   tube(city,tile,0,7+j*6,0,r+.57,.39);
   for(let i=0;i<23;i++){
    const a=i*tau/23+j*.34,x=r*sin(a),z=r*cos(a);
    if(i%4===0)tower(city,x,j*6,z,1.65,8+rnd()*6);
    else{
     const k=group(city,x*.92,7+j*6,z*.92);k.rotation.y=a;
     const h=2.5+rnd()*5;
     box(k,stone,0,h/2,0,r*.215,h,4);
     for(const s of [-1,1])box(k,tile,0,h,s*1.15,r*.232,.4,3.36).rotation.x=.59*s
    }
   }
  }
  tower(city,0,19,0,7,30+n*.75,true,true);
  for(let j=0;j<8;j++){
   const a=j*tau/8+.18;
   tower(city,14*sin(a),18,14*cos(a),1.8+rnd()*.9,11+14*rnd(),j%3===1,true)
  }
  for(let j=0;j<3;j++)waterfall(city,-9+j*8,32,3.6);
  const causeway=group(city,-28,0,0);causeway.rotation.y=PI*.233;
  const archway=new T.TorusGeometry(9.2,1.28,6,22,PI);
  for(let j=0;j<8;j++){
   const x=-18*j;
   box(causeway,stone,x,5,0,18.08,2.5,5);
   box(causeway,tile,x,6.35,0,18.08,.68,5.5);
   box(causeway,stone,x-9,-17,0,3.81,42,5.3);
   mesh(causeway,archway,stone,x,-4.54,0);
   if(j%3===0)tower(causeway,x-9,6.5,0,2.38,8+6*rnd());
   for(let k=-2;k<=2;k++){
    box(causeway,bronze,x+k*3.6,7,2.33,.51,1.85,.53);
    gem(causeway,lit,x+k*3.6,8.15,2.33,.31,.56,.31)
   }
  }
  bake(city);city.traverse(o=>o.castShadow=false);
  return city
 }
 return {build,tower}
}
