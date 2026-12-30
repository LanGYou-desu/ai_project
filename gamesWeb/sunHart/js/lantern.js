'use strict';
// Camera-space astrolabe. Distinct concentric races let the crystal and the dial move independently.
function Lantern(T,w,near){
 const {group,mat,flat,mesh,box,gem,oval,limb,rod,tube,bake,aura,bronze,gold,iron,chased}=w;
 const {sin,cos,PI}=Math,tau=2*PI;
 const enamel=mat(0x123442,null,{specular:0x74bac6,shininess:57});
 const brass=mat(0xe79b3e,null,{specular:0xffeeac,shininess:52,emissive:0x291000});
 const grip=mat(0x532d22,w.wild(1,2,3));
 const lamp=group(near),casework=group(lamp);
 const enamelLight=flat(0xffda67);
 const band=(p,m,r,width,z=0)=>mesh(p,new T.TorusGeometry(r,width,10,88),m,0,0,z);
 const field=group(casework,0,.005,0);
 rod(casework,grip,[.017,-.29,.026],[0,-.118,0],.029,.022);
 for(let j=0;j<7;j++){
  tube(casework,j%2?enamel:brass,0,-.146+j*.007,0,.026+sin(j*.51)*.009,.007)
 }
 band(field,chased,.087,.0107);
 band(field,brass,.096,.0026,.0045);
 band(field,enamel,.086,.007,.007);
 band(field,gold,.078,.0027,.007);
 for(let j=0;j<60;j++){
  const u=j*tau/60,k=group(field);k.rotation.z=u;
  box(k,j%5?brass:gold,0,.086,.014,.0014,j%5?.0052:.013,.0018);
  if(j%5===0){
   gem(k,brass,0,.096,.011,.006,.01,.005);
   gem(k,enamelLight,0,.096,.015,.0022,.004,.002)
  }
 }
 for(const s of [-1,1]){
  // Hammered antlers, with a raised gold vein running up each tine.
  const paths=[
   [[0,-.113,0],[.074,-.079,0],[.114,.004,0],[.102,.076,0],[.118,.133,0],[.151,.176,-.01]],
   [[.108,-.021,0],[.142,.01,0],[.168,.057,0],[.197,.074,0]],
   [[.104,.077,0],[.072,.114,0],[.064,.147,0],[.082,.177,-.012]],
   [[.133,.154,0],[.118,.18,0],[.121,.203,0]],
   [[.15,.026,0],[.143,.056,0],[.155,.092,-.01]]
  ];
  paths.forEach((a,j)=>{
   const r=j===0?.015:j<3?.008:.005;
   limb(casework,chased,a.map(([x,y,z])=>[s*x,y,z]),r,.00065,14);
   limb(casework,brass,a.map(([x,y,z],i)=>[s*x,y,z+.99*r*(1-i/a.length)]),r*.23,.00058,7)
  });
  for(let j=0;j<4;j++){
   const k=group(casework,s*(.103+j*.002),j*.008-.021,.002);
   k.rotation.z=-s*.29;
   tube(k,j%2?enamel:brass,0,0,0,.015-j*.0008,.0054)
  }
  for(let j=0;j<5;j++){
   const k=group(casework,s*(.014+.012*j),-.101+j*.006,.018);
   k.rotation.z=-(.3+j*.114)*s;
   gem(k,brass,0,0,0,.0062,.022,.0046);
   gem(k,enamel,0,0,.003,.0036,.016,.003)
  }
 }
 bake(casework);
 const cage=group(lamp,0,.005,0),track=group(cage);
 band(track,brass,.069,.0026);
 band(track,chased,.058,.0022).rotation.y=PI/2;
 for(let j=0;j<8;j++){
  const a=group(track);a.rotation.z=j*tau/8;
  gem(a,brass,0,.062,0,.0058,.01,.005);
  gem(a,enamelLight,0,.062,.004,.0025,.005,.003)
 }
 bake(track);
 const jewel=group(lamp,0,.005,.009),spark=mat(0xff9a24,null,{flatShading:true,specular:0xfffbe0,shininess:16,emissive:0x9c3505});
 const prism=new T.LatheGeometry([[0,-.052],[.021,-.013],[.022,.009],[.011,.033],[0,.054]].map(([x,y])=>new T.Vector2(x,y)),7);
 mesh(jewel,prism,spark);
 for(let j=0;j<7;j++){
  const k=group(jewel);k.rotation.y=j*tau/7;
  limb(k,enamelLight,[[0,-.051,0],[0,-.012,.0214],[0,.009,.0224],[0,.03,.012],[0,.053,0]],.00092,.00055,5)
 }
 bake(jewel);
 const shine=aura(lamp,0xffb84e,0,.005,.047,.196,.89);
 const sparks=new T.PointLight(0xffc464,.013,.32);near.add(sparks);
 return (t,bob,kick,aspect,dark)=>{
  lamp.position.set(.555*aspect*.84*.775,-.326+bob*.36+.006*sin(t*2.1)+kick,-.86);
  lamp.rotation.set(.105+kick,.02,.147+.022*sin(t*.9));
  lamp.scale.setScalar(Math.min(.97,aspect*.82));
  jewel.rotation.y=t*1.06;jewel.position.y=.005+.003*sin(2.6*t);
  spark.color.set(dark?0x368bdd:0xff9921);spark.emissive.set(dark?0x03588a:0xbe4e05);
  enamelLight.color.set(dark?0x8efaff:0xffe997);
  cage.rotation.set(.39*sin(t*.82),.78*sin(t*.62),t*.29);
  shine.material.color.set(dark?0x58ecff:0xffba32);
  shine.material.opacity=.69+kick*6+.08*sin(3.2*t);
  sparks.position.copy(lamp.position);sparks.position.z+=.082;
  sparks.color.copy(shine.material.color)
 }
}
