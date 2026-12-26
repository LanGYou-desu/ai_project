'use strict';
function battlefield(canvas,overlay){
 const T=THREE,m=miniatures(T),renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 const render=lens(T,renderer),scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,110);
 const sun=new T.DirectionalLight(0xffe6c6,2.53),hemi=new T.HemisphereLight(0xfffaff,0xcab8bc,1.6);
 sun.position.set(-9,17,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-18,right:18,bottom:-16,top:16,near:.1,far:50});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=-.00021;sun.shadow.normalBias=.016;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const fill=new T.DirectionalLight(0xc9ecff,.96);fill.position.set(2,3,-6);
 scene.add(sun,hemi,fill);
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),v=new T.Vector3();
 const ctx=overlay.getContext('2d'),tau=Math.PI*2,templates={},mobs=new Map();
 let root,world,w,h,u,vertical,s,posts,effects=[],time=0,dirty=true;
 function resize(){
  w=innerWidth;h=innerHeight;vertical=w<h*.91;
  const ratio=Math.min(devicePixelRatio,2,Math.sqrt(2400000/(w*h)));
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
  overlay.width=w*ratio;overlay.height=h*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);
  const span=vertical?Math.max(13.3*h/w,29.5):Math.max(26.3*h/w,13.4);
  cam.position.set(...(vertical?[-22,35,0]:[-2,31,21]));cam.lookAt(0,.38,0);
  u=h/span;
  Object.assign(cam,{top:span/2,bottom:-span/2,left:-w/u/2,right:w/u/2});cam.updateProjectionMatrix();cam.updateMatrixWorld();
  dirty=true
 }
 function project(p,y=0){
  v.set(p.x,y,p.z).project(cam);return {x:w*(1+v.x)/2,y:h*(1-v.y)/2}
 }
 function ground(x,y){
  ray.setFromCamera({x:x/w*2-1,y:1-y/h*2},cam);
  ray.ray.intersectPlane(plane,v);return {x:v.x,z:v.z}
 }
 function pick(x,y){
  let near=-1,best=Infinity;
  s.pads.forEach((p,i)=>{
   for(const height of p.tower?[.35,1.27,2.2]:[.32]){
    const q=project(p,height),d=Math.hypot(q.x-x,q.y-y);
    if(d<Math.max(21,u*.99)&&d<best){near=i;best=d}
   }
  });
  return near
 }
 function load(state){
  s=state;
  if(root){
   root.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.material!==m.material)o.material.dispose()}});
   scene.remove(root)
  }
  for(const q of mobs.values())scene.remove(q);
  mobs.clear();effects=[];posts=[];
  root=m.group(scene);world=forest(T,root,m,s);
  sun.color.setHex([0xffe6c6,0xffdab3,0xffedd5][s.season]);
  dirty=true;resize()
 }
 function update(){
  s.pads.forEach((p,i)=>{
   const t=p.tower,b=posts[i],key=t&&t.type+'-'+t.lv;
   if((b?.key??null)!==key){
    dirty=true;
    if(b){b.mesh.geometry.dispose();root.remove(b.g);posts[i]=null}
    if(t){
     const g=m.group(root,p.x,0,p.z);m.tower(g,t);
     posts[i]={key,g,mesh:m.merge(g)}
    }
   }
   if(t)posts[i].g.rotation.y=t.dir??-.52
  });
  const visible=new Set();
  for(const e of s.enemies){
   let q=mobs.get(e.id);
   if(!q){
    if(!templates[e.type]){
     const g=new T.Group();m.enemy(g,e.type);m.merge(g);
     g.scale.setScalar(e.type===5?1.48:e.type===2?1:.86);templates[e.type]=g
    }
    q=templates[e.type].clone();mobs.set(e.id,q);scene.add(q)
   }
   visible.add(e.id);
   const y=Math.abs(e.x-6.6)<1.65?.23:.058;
   q.position.set(e.x,y+.13*Math.abs(Math.sin(e.d*4)),e.z);
   q.rotation.set(0,e.dir,.086*Math.sin(e.d*6),'YXZ')
  }
  for(const [id,q] of mobs)if(!visible.has(id)){scene.remove(q);mobs.delete(id);dirty=true}
 }
 function ring(p,r,c,fill){
  const a=project(p,.12);
  ctx.beginPath();ctx.ellipse(a.x,a.y,r*u,r*u*(vertical?.847:.827),0,0,tau);
  ctx.lineWidth=2;ctx.strokeStyle=c;ctx.stroke();ctx.fillStyle=fill;ctx.fill()
 }
 function label(a,text,c,size,dy=0){
  ctx.font='900 '+size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineWidth=3;ctx.strokeStyle='#242318a8';ctx.strokeText(text,a.x,a.y+dy);
  ctx.fillStyle=c;ctx.fillText(text,a.x,a.y+dy)
 }
 function effect(e){
  const f=e.age/e.duration,a=project(e,e.kind==='shot'&&!e.chain?2.06:.72);
  ctx.globalAlpha=Math.min(1,(1-f)*2);
  if(e.kind==='shot'){
   const b=project({x:e.toX,z:e.toZ},.66),c=Keep.towers[e.type].color;
   ctx.beginPath();ctx.moveTo(a.x,a.y);
   const n=e.type===3?9:1;
   for(let i=1;i<=n;i++){
    const off=i===n?0:u*.119*Math.sin(i*8+f*7);
    ctx.lineTo(a.x+(b.x-a.x)*i/n+off,b.y+(a.y-b.y)*(1-i/n)+off)
   }
   ctx.strokeStyle=c;ctx.lineWidth=e.type===0?2:5;ctx.stroke();
   ctx.strokeStyle='#fffbd9';ctx.lineWidth=1.4;ctx.stroke();
   ctx.beginPath();ctx.arc(b.x,b.y,(1-f)*u*(e.type===1?.38:.17),0,tau);ctx.fillStyle=c;ctx.fill()
  }else if(e.kind==='down'||e.kind==='heal'||e.kind==='leak'){
   label(a,e.kind==='down'?'+'+e.reward:e.kind==='heal'?'✚':'破防',e.kind==='down'?'#ffdc54':e.kind==='heal'?'#a4ffa0':'#ff805e',16,-f*u*1.47)
  }else if(e.kind==='fire'){
   ring(e,Keep.spells[0].r*Math.sqrt(f),'#fffbaa','#ff5e23a3');
   for(let i=0;i<33;i++){
    const ang=2.4*i,d=u*(.32+i%7*.42)*Math.sqrt(f);
    ctx.fillStyle=i%2?'#ff8626':'#fff376';
    ctx.beginPath();ctx.arc(a.x+Math.sin(ang)*d,a.y+Math.cos(ang)*d*.83-u*Math.sin(3*f),u*(1-f)*.23,0,tau);ctx.fill()
   }
  }else if(e.kind==='ice')ring(e,.95*f,'#c5ffff','#90ffff9a');
  ctx.globalAlpha=1
 }
 function draw(dt,selected,hover,aim){
  time+=dt;update();
  if(dirty||(s.phase==='active'&&dt>0)){
   world.glints.position.z=.11*Math.sin(time*2);render(scene,cam);dirty=false
  }
  ctx.clearRect(0,0,w,h);
  if(s.phase==='ready'){
   for(let d=1.6+(time*1.4)%2.4;d<s.road.length-1;d+=2.4){
    const a=project(s.road.at(d),.25),b=project(s.road.at(d+.11),.25);
    ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));ctx.scale(u,u);
    ctx.beginPath();ctx.moveTo(-.08,-.145);ctx.lineTo(.072,0);ctx.lineTo(-.08,.145);
    ctx.lineWidth=.084;ctx.strokeStyle='#fff8d5c0';ctx.stroke();ctx.restore()
   }
  }
  if(aim)ring(aim,Keep.spells[0].r,'#ffeb8b','#ff511955');
  s.pads.forEach((p,i)=>{
   const t=p.tower,active=i===selected||hover===i;
   if(active)ring(p,t?Keep.stats(t).range:1.07,'#fff8ad','#ffea7c38');
   if(!t){
    const a=project(p,.32);
    ctx.save();ctx.translate(a.x,a.y);ctx.scale(u,u*.86);
    ctx.fillStyle=active?'#ffb228':'#70472577';ctx.beginPath();ctx.arc(0,0,.66,0,tau);ctx.fill();
    ctx.fillStyle='#fff3ce';ctx.shadowBlur=4;ctx.shadowColor='#60310c';ctx.fillRect(-.342,-.081,.684,.162);ctx.fillRect(-.081,-.342,.162,.684);ctx.restore()
   }else{
    const a=project(p,.29);
    for(let j=0;j<t.lv;j++){
     ctx.beginPath();ctx.arc(a.x+(j-(t.lv-1)/2)*9,a.y+.63*u,3.6,0,tau);
     ctx.fillStyle='#ffce46';ctx.fill();ctx.lineWidth=1.6;ctx.strokeStyle='#683619';ctx.stroke()
    }
   }
  });
  for(const e of s.enemies){
   if(e.hp<=0)continue;
   const a=project(e,e.type===5?2.69:1.81),b=u*(e.type===5?1.52:.75);
   if(e.freeze||e.slow)ring(e,.57,'#bfffff','#76dcff77');
   ctx.fillStyle='#32162a';ctx.fillRect(a.x-b/2-1,a.y-1,b+2,6);
   ctx.fillStyle=e.freeze?'#73e9ff':'#ff5757';ctx.fillRect(a.x-b/2,a.y,b*e.hp/e.max,4)
  }
  for(const e of effects){effect(e);e.age+=dt}
  effects=effects.filter(e=>e.age<e.duration);
  if(s.season){
   ctx.fillStyle=s.season===2?'#ffffffe0':'#ffb230bd';
   for(let i=0;i<(s.season===2?94:22);i++){
    const t=time+i*137.31;
    const x=(i*176.483+Math.sin(t)*18+time*15)%w,y=(t*(18+i%7))%h;
    ctx.beginPath();ctx.ellipse(x,y,s.season===2?1.7:4,1.5,t,0,tau);ctx.fill()
   }
  }
  const start=project(s.road.at(0),1.11);
  for(let i=0;i<32;i++){
   const f=(i*.227+time*.418)%1;
   ctx.fillStyle='rgba(255,100,207,'+Math.sin(f*Math.PI)+')';
   ctx.fillRect(start.x+Math.cos(i*12.1+f)*u*.84,start.y+(.84-2.6*f)*u,3,3)
  }
 }
 function fx(events){for(const e of events)effects.push({...e,age:0,duration:e.kind==='shot'?.164:.73})}
 return {load,draw,project,ground,pick,resize,fx}
}
