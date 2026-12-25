'use strict';
function makeView(canvas){
 const T=THREE,V=T.Vector3,renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
 const camera=new T.PerspectiveCamera(52,1,.21,3500),ship=makeAirframe(T),map=dustMap(T);
 let scene,sky,land,route,relays,worldId=-1,quality=1;
 const env=document.createElement('canvas');env.width=512;env.height=256;
 const ctx=env.getContext('2d'),gradient=ctx.createLinearGradient(0,0,0,256);
 for(const [y,c] of [[0,'#486292'],[.29,'#86adcf'],[.46,'#f4d8be'],[.51,'#6a3732'],[.74,'#4a2c28'],[1,'#221921']])gradient.addColorStop(y,c);
 ctx.fillStyle=gradient;ctx.fillRect(0,0,512,256);
 const field=new T.CanvasTexture(env);field.mapping=T.EquirectangularReflectionMapping;field.colorSpace=T.SRGBColorSpace;
 const speedDust=new T.BufferGeometry(),r=Flight.rng(194);
 const flecks=[];
 for(let i=0;i<934;i++)flecks.push((r()-.5)*70,(r()-.5)*55,r()*130);
 speedDust.setAttribute('position',new T.Float32BufferAttribute(flecks,3));
 const grains=new T.Points(speedDust,new T.PointsMaterial({color:0xffe7ca,size:.074,transparent:true,opacity:.37,depthWrite:false}));
 const key=new T.DirectionalLight(0xffdfa8,2.46);key.position.set(6,5,-5);
 const fill=new T.DirectionalLight(0xc7e7ff,1.41);fill.position.set(-4,4,3);
 const light=new T.HemisphereLight(0xffe4c6,0xc09677,1.07);
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  renderer.setPixelRatio(Math.min(quality?1.65:1,devicePixelRatio,Math.sqrt((quality?2300000:870000)/(w*h))));
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize);
 function change(f){
  if(worldId===f.id)return;
  if(scene){
   scene.remove(ship.hull,grains);
   scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()})
  }
  worldId=f.id;scene=new T.Scene();scene.environment=field;
  sky=createSky(T,scene,f.id,map);land=desert(T,scene,f.id,sky,map);
  scene.add(ship.hull,key,fill,light,grains);
  key.color.setHex([0xffdea8,0xfff0cd,0xffbd83,0xb4d6ff,0xff9263,0xffbe81][f.id]);
  relays=surveyStations(T,scene,f);
  route=markers(T,f);scene.add(route)
 }

 function draw(f,screen,t,angle=0){
  change(f);relays(f.s,t);land.update(f,screen==='inspect');
  const inFlight=screen==='flight'||screen==='paused'||screen==='result';
  const shipPos=new V(f.x,f.y,-f.s),a=camera.aspect;
  grains.position.set(f.x,f.y,-130+((t*2+f.s)%130)-f.s);
  grains.material.opacity=f.id===2?.71:.31;
  const bank=f.vx/43;
  ship.hull.position.copy(shipPos);
  ship.hull.rotation.set(.014+f.vy*.008+.006*Math.sin(3*t),-bank*.28,-bank*.48-.026*Math.cos(1.7*t),'YXZ');
  ship.hull.position.y+=.09*Math.sin(2*t);
  ship.run(t,inFlight?f.v/85:.29);
  if(inFlight){
   const scale=Math.max(1,1.04/a);
   camera.position.copy(shipPos).add(new V(-bank*2.11,4.21*scale,13.52*scale));
   camera.lookAt(shipPos.clone().add(new V(bank*1.2,1.34*scale+f.vy*.05,-14)));
   camera.rotateZ(-bank*.077);
   camera.fov=56+(f.v-40)*.12+24*Flight.smooth(1.04,.45,a);
  }else{
   const az=-.43+angle+.06*Math.sin(t*.26),r=Math.max(11.66,14.65/a);
   camera.position.copy(shipPos).add(new V(Math.sin(az)*r,2.47+Math.cos(.46*t)*.21,r*Math.cos(az)));
   camera.lookAt(shipPos.clone().add(new V(0,a<1.1?-2.25:1.78,0)));
   camera.rotateY(a<1.1||screen==='inspect'?0:.246);
   camera.fov=51
  }
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  sky.sky.position.copy(camera.position);
  route.visible=inFlight;
  if(inFlight)route.children.forEach(o=>{
   o.visible=o.userData.span>f.s-8&&o.userData.span<f.s+770;
   if(o.userData.risk)o.rotation.z=.74*t;
   else if(o.visible)o.rotation.z=t*.15
  });
  renderer.render(scene,camera)
 }
 function project(g){
  const v=new V(g.x,g.y,-g.s).project(camera);
  return {x:(v.x+1)*.5,y:(1-v.y)*.5}
 }
 return {draw,project,setQuality(v){quality=v;resize()},stats:()=>renderer.info.render}
}
function markers(T,f){
 const group=new T.Group();
 const basic=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity>=1,side:T.DoubleSide});
 const white=basic(0xfffbe2),dark=basic(0x383835);
 for(const a of [...f.gates,...f.hazards]){
  const g=new T.Group(),risk=a.blue===undefined,color=risk?0xff4025:a.blue?0x25eaff:0xffb330;
  g.userData={span:a.s,risk};g.position.set(a.x,a.y,-a.s);group.add(g);g.scale.setScalar(a.r);
  const bright=basic(color),thin=basic(color,.22);
  function mesh(geo,m){const o=new T.Mesh(geo,m);g.add(o);return o}
  mesh(new T.RingGeometry(.98,1,80),bright);mesh(new T.RingGeometry(.884,.979,80),thin);
  for(let i=0;i<6;i++){
   const angle=i*Math.PI/3;mesh(new T.RingGeometry(1.014,1.061,18,1,angle,.695),dark);
   mesh(new T.RingGeometry(1.021,1.053,18,1,angle,.591),white).position.z=.006;
   mesh(new T.RingGeometry(.955,1.09,3,1,angle+.825,.072),bright)
  }
  if(risk){
   mesh(new T.IcosahedronGeometry(.85,1),basic(color,.36));
   const cage=mesh(new T.IcosahedronGeometry(1,1),bright);cage.material.wireframe=true
  }
 }
 return group
}
