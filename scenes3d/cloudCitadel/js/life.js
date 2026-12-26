'use strict';
function floatWorld(T,scene,painter,cam,attach){
 const {sin,cos,PI}=Math;
 let state=1657;
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 // A small separate voxel grid travels as a single rigid airship.
 const junk=voxelField(80,28,64),f=junk.fill;
 const timber=0x482833,gold=0xf3ae39,red=0xc93419;
 for(let i=-28;i<=28;i++){
  const r=Math.abs(i),h=Math.floor((r/29)**3*6),d=7-Math.floor((r/28)**3*6);
  for(let y=0;y<=6;y++){
   let w=Math.max(0,d-Math.floor((6-y)*.5));
   f(i,y+h,-w,1,1,2*w+1,y===4?gold:y===5?red:timber)
  }
  if(i%3===0)for(let s of [-1,1])f(i,h+6,s*d,1,2,1,gold)
 }
 f(-29,12,0,14,1,1,gold);f(21,10,0,15,1,1,timber);
 for(const [x,h,w] of [[-15,31,12],[2,45,18],[19,30,10]]){
  f(x,6,0,1,h,1,timber);f(x-1,h+6,0,3,1,1,gold);f(x-10,h+4,0,10,2,1,red);
  for(let j=0;j<h-10;j++){
   const breadth=w-Math.floor((j/(h-10))**2*(w-5));
   const a=x-Math.floor(.65*breadth),z=Math.round(2*sin(PI*j/(h-10)));
   f(a,j+13,z,breadth,1,1,j%5===0?0x9d4624:j%5===1?0xf7b143:0xffeaba);
   f(a,j+13,z,1,1,1,red);f(x,j+13,z+1,1,1,1,timber)
  }
 }
 for(let i=-18;i<=18;i+=6)for(let s of [-1,1])f(i,6,s*7,2,3,2,0xff4822);
 const ship=new T.Group();junk.mesh((...args)=>attach(ship,...args));
 const ships=[ship,ship.clone(),ship.clone()];scene.add(...ships);
 const birds=[];
 const dark=new T.MeshBasicMaterial({color:0x273537}),bone=new T.MeshBasicMaterial({color:0xffeee3});
 const cube=new T.BoxGeometry();
 function bar(g,x,y,z,w,h,d,c){
  const m=new T.Mesh(cube,c);m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m)
 }
 const flock=new T.Group();scene.add(flock);
 for(let i=0;i<15;i++){
  const g=new T.Group();flock.add(g);
  g.position.set(-i*3+random()*10,random()*17,(i%2?1:-1)*i*4);
  const wings=[];
  bar(g,0,0,0,4,.73,.85,bone);bar(g,2,0,0,1,.7,.8,dark);
  for(let s of [-1,1]){
   const wing=new T.Group();g.add(wing);wings.push(wing);
   bar(wing,0,0,1.5*s,1.53,.45,3,bone);bar(wing,-.43,0,3.65*s,1.28,.48,1.4,dark)
  }
  birds.push(wings)
 }
 const lights=new T.Group(),balloons=[];
 scene.add(lights);
 const ember=new T.MeshBasicMaterial({color:0xffad37});
 for(let i=0;i<72;i++){
  const m=new T.Mesh(cube,ember);m.scale.set(1.4,2.2,1.4);lights.add(m);
  m.position.set((random()-.5)*624,0,(random()-.4)*492);
  balloons.push([m,random()*248])
 }
 const clouds=[];
 const form=new T.PlaneGeometry(1,1);
 const veil=new T.ShaderMaterial({uniforms:painter.U,transparent:true,depthWrite:false,
 vertexShader:`varying vec2 v;varying float dist;
 void main(){
  v=uv;
  vec4 p=modelViewMatrix*vec4(position,1.);dist=-p.z;gl_Position=projectionMatrix*p;
 }`,
 fragmentShader:`
 uniform float night,dawn,mist,clock;varying vec2 v;varying float dist;
 float hash(vec2 p){vec3 q=fract(p.xyx*.113);q+=dot(q,q.yzx+19.23);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){
  vec2 q=floor(p),d=fract(p);d=d*d*(3.-2.*d);
  return mix(mix(hash(q),hash(q+vec2(1,0)),d.x),mix(hash(q+vec2(0,1)),hash(q+1.),d.x),d.y);
 }
 void main(){
  vec2 p=v*vec2(6.,3.)+vec2(clock*.048,0.);
  float f=noise(p)*.54+noise(p*2.05)*.28+noise(p*4.45)*.13+noise(p*9.2)*.05;
  float dens=1.-smoothstep(.42,1.,length((v-.5)*2.)+.45-f);
  vec3 col=mix(mix(vec3(1.,.936,.833),vec3(.98,1.,1.),dawn),vec3(.29,.43,.636),night);
  col*=.745+.22*f+.194*v.y;
  gl_FragColor=vec4(col,dens*.75*mist*smoothstep(100.,220.,dist));
 }`});
 for(let i=0;i<73;i++){
  const sprite=new T.Mesh(form,veil);
  const x=(random()-.5)*812;
  sprite.position.set(x,18+random()*40,i<22?294+random()*75:(random()-.5)*580);
  sprite.scale.set(120+random()*195,42+random()*77,1);
  scene.add(sprite);clouds.push([sprite,x])
 }
 return time=>{
  const t=time*.032;
  ships.forEach((g,i)=>{
   const a=t+i*2.1+.44;
   g.position.set(360*sin(a),[223,181,213][i]+8*sin(time*.25+i),332*cos(a));
   g.rotation.y=a;g.rotation.z=.036*cos(time*.47+i);
   g.scale.setScalar(i===0?.53:.68)
  });
  flock.position.set(293*sin(t*1.62-.3),225+28*cos(t*2),272*cos(t*1.62-.3));
  flock.rotation.y=t*1.62-.3;
  birds.forEach(([a,b],i)=>{a.rotation.x=sin(time*3.2+i*4)*.63;b.rotation.x=-a.rotation.x});
  lights.visible=painter.U.night.value>.48;
  if(lights.visible)balloons.forEach(([m,y])=>{m.position.y=65+(y+time*2.66)%248});
  clouds.forEach(([m,x],i)=>{m.quaternion.copy(cam.quaternion);m.position.x=x+sin(i+time*.035)*36})
 }
}
