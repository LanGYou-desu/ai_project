'use strict';
function harbor(canvas){
 const T=THREE,renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
 const render=lens(T,renderer);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,7,-7,.1,110);
 const M=miniatures(T),{group,stone,box,drum,merge,rand}=M,pi=Math.PI;
 const sea=makeOcean(T,scene);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const sunlight=new T.DirectionalLight(0xffe6bf,2.36);sunlight.position.set(-8,17,6);sunlight.castShadow=true;
 const shadowSize=typeof matchMedia==='function'&&matchMedia('(max-width: 760px)').matches?1024:2048;
 sunlight.shadow.mapSize.set(shadowSize,shadowSize);sunlight.shadow.normalBias=.012;sunlight.shadow.bias=-.00021;
 Object.assign(sunlight.shadow.camera,{left:-11,right:11,bottom:-10,top:10,near:.1,far:45});sunlight.shadow.camera.updateProjectionMatrix();
 const sky=new T.HemisphereLight(0xdaf4ff,0xffcb9f,1.8);scene.add(sky,sunlight);
 const fill=new T.DirectionalLight(0xbbecff,.72);fill.position.set(4,5,-8);scene.add(fill);
 const ground=group(scene),lands=[],targets=[],boats=[],birds=[];
 const cos=Math.cos,sin=Math.sin;
 const greens=[0x9cbd50,0xaac85d,0xb6ca64,0x9bbd51,0x90b550];
 const gray=[0x647473,0x948875,0x616864,0xb3ae8e,0x74837d];
 const pick=new T.MeshBasicMaterial({visible:false,side:T.DoubleSide});
 function tier(g,y0,y1,r0,r1,color){
  const m=drum(g,color,0,(y0+y1)*.5,0,r0,y1-y0,r1,6);
  return m
 }
 function dotMeadow(g){
  for(let i=0;i<56;i++){
   const a=rand()*pi*2,r=Math.sqrt(rand())*1.11;
   const x=r*cos(a),z=r*sin(a);
   const c=i%4?0x759d39:i%3?0xfff5ce:0xffba28;
   box(g,c,x,.027,z,.03,.035+rand()*.063,.027).rotation.z=rand()*.62
  }
 }
 for(const s of Haven.sites){
  M.seed(79698+s.id*217);
  const g=group(ground,s.x,0,s.z);
  tier(g,-.17,.112,1.59,1.48,0xe2b47c);
  tier(g,.102,s.height-.116,1.36,1.335,0x91856d);
  tier(g,s.height-.128,s.height,1.351,1.323,greens[s.id%5]);
  const top=group(g,0,s.height,0);dotMeadow(top);
  if(s.ridge)for(let i=0;i<16;i++){
   const a=i*2*pi/16;
   stone(g,gray[Math.floor(rand()*5)],cos(a)*1.106,s.height*.57,sin(a)*1.106,.25,.32*s.height,.25)
  }
  const road=['-2,1','-1,1','0,1','0,0','0,-1','0,2','-1,3','1,0','1,-1','1,-2','2,-3'];
  const bend=road.indexOf(s.k);
  if(bend>=0)for(const j of s.near){
   const n=Haven.sites[j],d=road.indexOf(n.k);
   if(d<0||!(Math.abs(d-bend)===1||d+bend===8||d+bend===10))continue;
   const route=group(top,0,.009,0,-Math.atan2(n.z-s.z,n.x-s.x));
   for(let i=0;i<8;i++){
    const h=Math.max(0,n.height-s.height)*Math.max(0,(i-4)/6);
    box(route,i%3?0xd8bd80:0xe2cd92,.112+.151*i,h*.5,0,.179,h+.033,.266+rand()*.145)
   }
  }
  if(s.coast){
   for(let j=0;j<6;j++){
    const a=j*pi/3;
    if(Haven.sites.some(t=>Math.hypot(t.x-s.x-2.356*cos(a),t.z-s.z-2.356*sin(a))<.1))continue;
    for(let i=0;i<8;i++){
     const delta=(i/7-.5)*1.27,wide=rand()*.23+.136,d=1.153+rand()*.119;
     const x=cos(a)*d-sin(a)*delta,z=sin(a)*d+cos(a)*delta;
     stone(g,gray[Math.floor(rand()*5)],x,s.height*.354,z,wide,s.height*(.326+rand()*.23),wide*.874);
     if(i%3===0)stone(g,0xd8bf99,x*1.31,.047,z*1.31,wide*.883,.129,wide*.87)
    }
   }
  }
  const target=new T.Mesh(new T.CylinderGeometry(1.34,1.34,.035,6),pick);
  target.position.set(s.x,s.height,s.z);target.userData.id=s.id;targets.push(target);scene.add(target);
  lands.push({root:group(scene,s.x,s.height,s.z),signature:'',s})
 }
 merge(ground);
 const offshore=group(scene);
 for(const [x,z,h] of [[-8.4,3.7,.63],[7.4,2.9,.97],[-7.85,-3.7,.81],[4.5,-8,.55],[-3.6,7.31,.39],[8.65,-3.22,.52]]){
  const g=group(offshore,x,0,z);
  stone(g,0x626c62,0,0,0,.7,h,.61);
  for(let k=0;k<8;k++)stone(g,gray[k%5],rand()*1.74-.84,0,rand()*1.76-.81,rand()*.406+.13,h*rand()*.579,.33)
 }
 merge(offshore);
 function path(g,board,s){
  for(const id of s.near){
   if(!board[id])continue;
   const n=Haven.sites[id],dx=n.x-s.x,dz=n.z-s.z;
   const way=group(g,0,0,0,-Math.atan2(dz,dx));
   for(let i=0;i<3;i++){
    const h=Math.max(0,(n.height-s.height)*(i===2?.41:i===1?.12:0));
    box(way,0xe3cb93,.67+i*.208,h*.5+.021,0,.2,.049+h,.347).rotation.y=(rand()-.5)*.17
   }
  }
 }
 function populate(item,board){
  const {s,root}=item,b=board[s.id],type=b?.type,lv=b?.lv;
  const sig=[type,lv,...s.near.map(i=>!!board[i])].join(':');
  if(item.signature===sig)return;
  item.signature=sig;item.rotor=null;item.boat=null;
  root.traverse(o=>{if(o.geometry)o.geometry.dispose()});root.clear();
  M.seed(6500+71*s.id);
  const g=group(root);
  if(!type){
   if(s.grove){
    for(let j=0;j<6;j++){
     const a=j*2.4,r=j===0?0:.77;
     M.pine(g,r*cos(a),r*sin(a),.75+rand()*.91)
    }
   }else{
    if(s.id%3!==1&&s.k!=='0,2')M.bush(g,-.62,-.4,.47+rand()*.51);
    for(let j=0;j<4;j++)stone(g,0x7fa941,.57+j*.087,.07,.45-j*.133,.158,.146,.17)
   }
  }else{
   path(g,board,s);
   if(type==='tower')M.tower(g,lv);
   if(type==='home'){
    M.hut(g,0,-.157,.947,s.id%2?0xba3c23:0xd94c28,s.id%3?0xffedc1:0xf7c264,(rand()-.5)*.48);
    M.fence(g,-.829,.758,3);M.fence(g,.282,.758,3);M.bush(g,.797,.12,.871);
    if(lv===2)M.hut(g,-.638,.338,.565,0x325268)
   }
   if(type==='farm')M.farm(g,lv);
   if(type==='yard')M.yard(g,lv);
   if(type==='dock'){
    const a=s.edge*pi/3,rot=pi/2-a;
    M.dock(group(g,0,0,0,rot),lv);
    const boat=group(root,cos(a)*2.26-sin(a)*1.092,.079-s.height,sin(a)*2.26+cos(a)*1.092,rot);
    M.boat(boat);boat.scale.setScalar(.578);item.boat=boat
   }
   if(type==='mill'){
    M.mill(g,lv);
    item.rotor=group(root,0,1.513,.687);M.sails(item.rotor)
   }
  }
  for(let i=0;i<5;i++){
   const a=i*2.293+rand()*.24;
   stone(g,i%2?0x65a042:0x78aa3d,cos(a)*.993,.078,sin(a)*.993,.177,.138,.163)
  }
  merge(g)
 }
 function makeBoat(x,z,rot,scale,tint){
  const b=group(scene,x,0,z,rot);M.boat(b,tint);b.scale.setScalar(scale);
  boats.push({b,x,z})
 }
 makeBoat(6.3,5.24,-2.21,.787,0xa92b23);makeBoat(-6,-5.7,.42,.67,0x316799);
 for(let i=0;i<6;i++){
  const b=group(scene);
  for(const sign of [-1,1]){
   const a=group(b);M.beam(a,0xfffbe7,[0,0,0],[.196*sign,.088,0],.032);M.beam(a,0xfffbe7,[.196*sign,.088,0],[.36*sign,.04,.042],.021);
   merge(a,false)
  }
  birds.push(b)
 }
 // Residents stroll along the front of settled plots.
 const people=[];
 for(let i=0;i<20;i++){
  const g=group(scene),body=group(g);
  const clothes=[0xc8522b,0xffb424,0x337b9b,0xf7eece,0x288a76][i%5];
  drum(body,clothes,0,.203,0,.075,.166,.065,8);
  drum(body,0xf6c18b,0,.344,.007,.069,.119,.079,9);
  drum(body,i%2?0x332925:0x593623,0,.407,0,.087,.069,.074,9);
  if(i%3===0){
   drum(body,0xffc65c,0,.423,0,.128,.023,.12);
   drum(body,0xf6ba41,0,.462,0,.078,.066,.071)
  }
  for(const j of [-1,1])box(body,clothes,.077*j,.202,0,.039,.13,.043);
  merge(body,false);
  const feet=[];
  for(const j of [-1,1]){
   const foot=group(g,.037*j,.152,0);
   box(foot,0x253646,0,-.072,0,.048,.139,.048);
   box(foot,0x432817,0,-.124,.013,.052,.045,.07);
   merge(foot,false);feet.push(foot)
  }
  people.push({g,feet})
 }
 const towerSite=Haven.sites[Haven.tower],beacon=group(scene,towerSite.x,towerSite.height+3.78,towerSite.z);
 const light=new T.PointLight(0xffad42,0,5);beacon.add(light);
 const ray=new T.Mesh(new T.CylinderGeometry(1.1,.18,6,32,1,true),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(1.,.78,.27,.17*pow(1.-v.y,2.));}'
 }));
 ray.rotation.z=-pi/2;ray.position.x=3;beacon.add(ray);
 const outline=new T.Mesh(new T.RingGeometry(1.209,1.304,6,1,pi/6),new T.MeshBasicMaterial({color:0xfff2a1,side:T.DoubleSide}));
 outline.rotation.x=-pi/2;outline.visible=false;scene.add(outline);
 // Window light and weather are independent of the saved simulation.
 const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;
 const ctx=glowCanvas.getContext('2d'),gr=ctx.createRadialGradient(64,64,0,64,64,64);
 for(const [p,c] of [[0,'#ffeda5ed'],[.2,'#ffba5872'],[.6,'#ff8c221b'],[1,'#ff800000']])gr.addColorStop(p,c);
 ctx.fillStyle=gr;ctx.fillRect(0,0,128,128);
 const glowMaterial=new T.SpriteMaterial({map:new T.CanvasTexture(glowCanvas),depthWrite:false,blending:T.AdditiveBlending,opacity:.83});
 const windows=Haven.sites.map(s=>{
  const blob=new T.Sprite(glowMaterial);scene.add(blob);
  blob.position.set(s.x+.39,s.height+.49,s.z+.45);blob.scale.setScalar(1.64);return blob
 });
 const beamGlow=new T.Sprite(glowMaterial);beamGlow.scale.setScalar(3.1);beamGlow.position.z=.45;beacon.add(beamGlow);
 const cloud=new T.BufferGeometry(),drops=[];
 for(let i=0;i<2200;i++){
  const x=rand()*36-18,z=rand()*32-16,y=rand()*18;
  drops.push(x,y,z,x+.058,y-.23,z+.026)
 }
 cloud.setAttribute('position',new T.Float32BufferAttribute(drops,3));
 const rain=new T.LineSegments(cloud,new T.LineBasicMaterial({color:0xe2f7ff,transparent:true,opacity:.42,depthWrite:false}));scene.add(rain);
 const cursor=new T.Raycaster();
 let panelOpen=false,width=0,height=0,yaw=.41,elevation=.704,zoom=1,night=false,mode='game',activity=0;
 const pins=[];
 const pin=document.createElement('canvas');pin.width=pin.height=96;
 const pc=pin.getContext('2d');
 pc.beginPath();pc.arc(48,48,40,0,2*pi);pc.fillStyle='#0a5b55ea';pc.fill();
 pc.strokeStyle='#ffffdc';pc.lineWidth=4;pc.stroke();
 pc.beginPath();pc.lineWidth=9;pc.lineCap='round';
 pc.moveTo(30,48);pc.lineTo(66,48);pc.moveTo(48,30);pc.lineTo(48,66);pc.stroke();
 const texture=new T.CanvasTexture(pin);texture.colorSpace=T.SRGBColorSpace;
 const pinMat=new T.SpriteMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false});
 for(const s of Haven.sites){
  const g=new T.Sprite(pinMat);scene.add(g);g.position.set(s.x,s.height+.17,s.z);
  g.userData.id=s.id;g.renderOrder=14;
  pins.push(g)
 }
 function pose(){
  const aspect=width/height,portrait=aspect<1.055;
  const span=mode==='photo'?Math.max(14.85,19/aspect):portrait?Math.max(panelOpen?26:22,18/aspect):Math.max(17.55,24.8/aspect);
  const h=span*.5/zoom;
  for(const pin of pins)pin.scale.setScalar(HavenClamp(2*h*29/height,.55,1.13));
  camera.left=-h*aspect;camera.right=h*aspect;camera.top=h;camera.bottom=-h;
  camera.position.set(35*sin(yaw)*cos(elevation),35*sin(elevation)+1,35*cos(yaw)*cos(elevation));
  camera.lookAt(0,1,0);
  camera.setViewOffset(width,height,mode==='photo'||portrait?0:-.101*width,mode==='photo'?0:portrait?(panelOpen?.109:-.009)*height:.035*height,width,height);
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function resize(){
  width=canvas.clientWidth;height=canvas.clientHeight;
  renderer.setPixelRatio(Math.min(Math.max(1.22,devicePixelRatio),2,Math.sqrt(2620000/width/height)));
  renderer.setSize(width,height,false);pose()
 }
 function sync(s,selected=-1,tool='',newMode='game',dusk=night){
  mode=newMode;night=dusk;
  panelOpen=selected>=0||tool!=='';
  M.night.value=night?1:0;
  const storm=!s.free&&Haven.storms.includes(s.day);
  for(const item of lands){
   populate(item,s.board);
   const i=item.s.id;pins[i].visible=i!==selected&&mode==='game'&&tool!==''&&!s.board[i]&&!Haven.quote(s,i,tool).error
  }
  outline.visible=selected>=0&&mode==='game';
  if(outline.visible){const p=Haven.sites[selected];outline.position.set(p.x,p.height+.072,p.z)}
  rain.visible=storm;
  for(const site of Haven.sites)windows[site.id].visible=night&&s.board[site.id]?.type==='home';
  beamGlow.visible=s.board[Haven.tower].lv===3;
  const settled=Haven.sites.filter(a=>['home','yard','farm','dock'].includes(s.board[a.id]?.type));
  people.forEach((o,i)=>{
   o.g.visible=!storm&&!night&&i<settled.length&&(s.free||i<Math.ceil(s.pop/2));
   if(o.g.visible){o.site=settled[i];o.dock=s.board[o.site.id].type==='dock'}
  });
  sea.dusk.value=Number(night);sea.storm.value=Number(storm);
  sunlight.intensity=night?.51:storm?1.42:2.36;sky.intensity=night?.68:1.8;fill.intensity=night?.57:.72;
  sunlight.color.setHex(night?0xffac6a:0xffe6bf);sky.color.setHex(night?0x7097fc:0xdaf4ff);
  const lv=s.board[Haven.tower].lv;ray.visible=lv===3;light.intensity=lv*1.88;
  renderer.shadowMap.needsUpdate=true;pose();activity=performance.now()+500
 }
 function frame(t){
  if(rain.visible){
   const pos=cloud.attributes.position;
   for(let i=0;i<pos.count;i+=2){
    const v=(drops[i*3+1]+18-t*8%18)%18-2;
    pos.setY(i,v);pos.setY(i+1,v-.23)
   }
   pos.needsUpdate=true
  }
  sea.time.value=t;beacon.rotation.y=t*1.07;
  for(const item of lands){
   if(item.rotor)item.rotor.rotation.z=t*(sea.storm.value?2.72:.82);
   if(item.boat){item.boat.position.y=.081-item.s.height+.042*sin(t*2.25);item.boat.rotation.z=.047*sin(t*1.38)}
  }
  boats.forEach(({b,x,z},i)=>{
   b.position.set(x+sin(t*.28+i)*.37,.088+sin(t*1.91+i)*.056,z+sin(t*.346)*.47);b.rotation.z=.059*sin(t*1.41+i)
  });
  people.forEach(({g,site,feet,dock},i)=>{
   if(!g.visible)return;
   const phase=t*.77+i*7.21,walk=.39*sin(phase);
   const a=dock?site.edge*pi/3:pi/2;
   const r=dock?1.24+walk:.928,w=dock?-.21:walk;
   g.position.set(site.x+r*cos(a)+w*sin(a),site.height+(dock?.14:.063)+.013*Math.abs(sin(phase*7)),site.z+r*sin(a)-w*cos(a));
   g.rotation.y=(dock?pi/2-a:pi*.5)+(cos(phase)>0?0:pi);
   feet[0].rotation.x=.43*sin(phase*7);feet[1].rotation.x=-feet[0].rotation.x
  });
  birds.forEach((o,i)=>{
   const a=t*.167+i*.252,r=6.79+i*.37;
   o.position.set(r*cos(a),3.97+.34*sin(t+i),r*sin(a));o.rotation.y=-a;
   o.children[0].rotation.z=.31*cos(4*t+i);o.children[1].rotation.z=-o.children[0].rotation.z
  });
  render(scene,camera)
 }
 function hit(x,y){
  scene.updateMatrixWorld();
  cursor.setFromCamera(new T.Vector2(x/width*2-1,1-y/height*2),camera);
  const marker=cursor.intersectObjects(pins.filter(o=>o.visible),false)[0];
  if(marker)return marker.object.userData.id;
  const objects=lands.map(o=>o.root).concat(targets);
  const inter=cursor.intersectObjects(objects,true);
  if(!inter.length)return -1;
  let o=inter[0].object;
  while(o.parent&&o.parent!==scene)o=o.parent;
  return o.userData.id??lands.findIndex(i=>i.root===o)
 }
 function overhead(){yaw=0;elevation=1.46;zoom=.93;pose()}
 function project(id){
  const p=Haven.sites[id],q=new T.Vector3(p.x,p.height+.17,p.z).project(camera);
  return [(q.x+1)*width/2,(1-q.y)*height/2]
 }
 function orbit(dx,dy=0){yaw-=dx;elevation=HavenClamp(elevation+dy,.38,1.47);pose();activity=performance.now()+500}
 function HavenClamp(v,a,b){return Math.max(a,Math.min(v,b))}
 function scale(f){zoom=HavenClamp(zoom*f,.68,1.94);pose();activity=performance.now()+500}
 function reset(){zoom=1;yaw=.41;elevation=.704;pose();activity=performance.now()+500}
 let last=-1;
 function draw(t){
  if(!document.hidden&&t-last>(t<activity?15:40)){last=t;frame(t*.001)}
  requestAnimationFrame(draw)
 }
 resize();addEventListener('resize',resize);requestAnimationFrame(draw);
 return {sync,frame,hit,project,orbit,scale,reset,overhead,stats:()=>({mode,night,zoom})}
}
