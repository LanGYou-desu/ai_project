'use strict';
function garden(h,parent){
 const {T,V,rand,pick,n,color,group,mat,object,batch,profile,drum,stoneMesh,metal,stone,clay,tau}=h;
 const {sin,cos,exp,sqrt,max,min}=Math;
 const g=group(parent),ratio=.69;
 const wood=mat(0x502a20,{map:clay,roughness:.43}),edge=mat(0x301816);
 const glaze=mat(0x28565b,{map:clay,bumpMap:clay,bumpScale:.013,roughness:.25,metalness:.14});
 const slate=mat(0x838481,{map:stone,bumpMap:stone,bumpScale:.043,vertexColors:true});
 const granite=mat(0xc1bba8,{map:stone,bumpMap:stone,bumpScale:.05});
 const rim=(points,m)=>profile(g,points,m,ratio);
 // Carved feet, recessed apron, beaded rails and an oval top.
 for(let i=0;i<6;i++){
  const a=(i+.5)*tau/6,x=cos(a),z=sin(a);
  const foot=group(g,x*2.43,0,z*1.6);
  foot.rotation.y=-a;
  profile(foot,[[0,.003],[.125,.003],[.165,.025],[.154,.066],[.114,.084],[.136,.14],[.213,.2],[.22,.25],[0,.26]],wood,1.56,36);
  profile(foot,[[.123,.052],[.16,.055],[.16,.064],[.133,.068]],metal,1.56,36);
  const pad=group(g,x*1.83,0,z*1.23);
  pad.rotation.y=-a;
  profile(pad,[[0,.438],[.185,.438],[.194,.478],[.17,.5],[.216,.61],[0,.61]],glaze,1.62,36)
 }
 rim([[0,.17],[2.61,.17],[2.66,.195],[2.665,.215],[2.61,.256],[2.6,.29],[2.73,.35],[0,.35]],wood);
 rim([[2.647,.196],[2.68,.208],[2.68,.23],[2.65,.24]],edge);
 rim([[0,.29],[2.8,.29],[2.86,.316],[2.88,.342],[2.873,.391],[2.82,.428],[2.73,.443],[0,.443]],wood);
 rim([[2.87,.346],[2.883,.353],[2.883,.364],[2.87,.367]],metal);
 rim([[0,.544],[1.99,.544],[2.155,.562],[2.23,.6],[2.25,.647],[2.247,.68],[2.29,.726],[2.389,.802],[2.493,.978],[2.53,1.117],[2.525,1.154],[2.67,1.182],[2.698,1.206],[2.69,1.272],[2.648,1.296],[2.495,1.296],[2.464,1.26],[2.426,1.06],[0,1.06]],glaze);
 rim([[2.493,1.037],[2.518,1.042],[2.522,1.058],[2.49,1.06]],metal);
 rim([[2.524,1.118],[2.543,1.122],[2.543,1.13],[2.522,1.135]],metal);
 rim([[2.23,.602],[2.246,.613],[2.252,.629],[2.235,.631]],metal);
 const mound=(x,z)=>exp(-((x+.7)**2*1.3+z*z*1.45));
 function ground(x,z){
  const r=sqrt(x*x+z*z/(ratio*ratio))/2.505;
  return 1.236+max(0,1-r*r)*(.137+.308*mound(x,z)+.122*n(2*x,2*z)+.073*n(4*x,4*z)+.039*n(x*11,z*11)+.022*n(x*32,z*32))
 }
 const turf=batch(),blades=batch(),plants=batch();
 function grass(x,z){
  let k=color(0x62732b).lerp(color(0xb9b045),.42+.36*n(x*3,z*3)+.25*n(x*11,z*9));
  return k.multiplyScalar(.66+.21*n(x*18,z*18)+.22*n(47*x,z*47))
 }
 for(let i=0;i<=112;i++)for(let j=0;j<=280;j++){
  const a=j*tau/280,x=cos(a)*i/112*2.505,z=sin(a)*i/112*2.505*ratio;
  const u=turf.vertex(V(x,ground(x,z),z),grass(x,z),x*1.2,z*1.2);
  if(i&&j)turf.quad(u-282,u-281,u,u-1)
 }
 turf.finish(g,mat(0xffffff,{map:stone,bumpMap:stone,bumpScale:.028,vertexColors:true}));
 const spot=()=>{const r=sqrt(rand())*2.445,a=rand(0,tau);return [cos(a)*r,sin(a)*r*ratio]};
 for(let i=0;i<23200;i++){
  const [x,z]=spot(),p=V(x,ground(x,z)-.011,z),l=rand(.029,.076)*(1+.4*n(7*x,7*z));
  const k=grass(x,z).multiplyScalar(rand(.55,1.4)),a=rand(0,tau),d=V(cos(a)*.012,0,sin(a)*.012);
  blades.triangle(p.clone().add(d),p.clone().sub(d),p.clone().add(V(rand(-.024,.024),l,rand(-.024,.024))),k)
 }
 blades.finish(g);
 for(const [x,z,rx,ry,rz] of [[-.28,.17,.46,.46,.37],[-1.52,-.21,.47,.46,.33],[-1.8,-.02,.34,.24,.27],[-1.34,.56,.29,.22,.28],[.84,-.19,.35,.26,.24],[1.02,.03,.25,.175,.2],[1.85,.12,.22,.22,.175],[-.17,1.08,.28,.155,.2]]){
  stoneMesh(g,slate,x,ground(x,z),z,rx,ry,rz,3)
 }
 const chips=new T.InstancedMesh(new T.DodecahedronGeometry(1),mat(0xffffff),325);
 const temp=new T.Object3D();
 for(let i=0;i<chips.count;i++){
  const [x,z]=spot(),r=rand(.018,.095);
  temp.position.set(x,ground(x,z)+r*.12,z);
  temp.scale.set(r*1.18,r*.66,r*.89);temp.rotation.set(rand(),rand(0,6),rand());
  temp.updateMatrix();chips.setMatrixAt(i,temp.matrix);chips.setColorAt(i,color(pick([0x888270,0x9d967d,0x524f41,0xbdb8a0,0x686356])))
 }
 chips.castShadow=chips.receiveShadow=true;g.add(chips);
 for(let i=0;i<105;i++){
  const [x,z]=spot(),p=V(x,ground(x,z)-.024,z),l=rand(.071,.203);
  for(let j=0;j<11;j++){
   const a=j*2.4,r=rand(.3,1.2)*l,d=V(cos(a),0,sin(a)),side=V(-d.z,0,d.x).multiplyScalar(.017);
   const tip=p.clone().addScaledVector(d,r).add(V(0,l*1.36-r*.7,0));
   const mid=p.clone().lerp(tip,.55);mid.y+=.039;
   const k=color(pick([0x596429,0x879432,0xc2bb4d,0x627833]));
   for(const s of [-1,1])plants.triangle(p,mid.clone().addScaledVector(side,s),tip,k.multiplyScalar(.89))
  }
  if(i%4===0){
   const f=p.clone().add(V(.02,l*1.44,0));
   plants.triangle(p,p.clone().add(V(.018,0,0)),f,color(0x72822a));
   for(let j=0;j<5;j++){
    const a=j*tau/5;
    plants.triangle(f,f.clone().add(V(.04*cos(a),.017,.04*sin(a))),f.clone().add(V(.042*cos(a+.97),.026,.042*sin(a+.97))),color(0xfff2cc))
   }
  }
 }
 plants.finish(g);
 const lamp=group(g,1.52,ground(1.52,.39)-.053,.39);
 profile(lamp,[[.28,0],[.266,.075],[.209,.102],[.19,.16],[.11,.177],[.105,.33],[.16,.356],[.18,.378],[.248,.4],[.248,.445],[.213,.459],[.211,.48],[0,.48]],granite,1,8);
 const honey=new T.MeshBasicMaterial({color:0xffcf71});
 drum(lamp,honey,0,.61,0,.158,.27,.158,8);
 for(let i=0;i<6;i++){
  const a=i*tau/6;
  drum(lamp,granite,.173*cos(a),.61,.173*sin(a),.033,.27,.033,6)
 }
 profile(lamp,[[0,.735],[.204,.735],[.227,.78],[.352,.754],[.335,.807],[.215,.856],[.11,.934],[.099,.966],[.071,.98],[.083,1.028],[.059,1.081],[0,1.16]],granite,1,8);
 const light=new T.PointLight(0xffa638,.33,1.06);light.position.y=.61;lamp.add(light);
 return {glaze,ground,spot}
}
