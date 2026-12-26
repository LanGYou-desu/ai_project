'use strict';
function railway(canvas){
 const T=THREE,renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 const render=lens(T,renderer),scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,110);
 const sun=new T.DirectionalLight(0xffe6c6,2.53),hemi=new T.HemisphereLight(0xfffaff,0xcab8bc,1.6);
 sun.position.set(-9,17,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-18,right:18,bottom:-16,top:16,near:.1,far:50});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=-.00021;sun.shadow.normalBias=.016;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const fill=new T.DirectionalLight(0xc9ecff,.96);fill.position.set(2,3,-6);
 scene.add(sun,hemi,fill);
 const {sin,cos,PI:pi}=Math,unit=2.52,R=unit/2,H=.24,steel=0x273a4c;
 const vec=(x,y,z)=>new T.Vector3(x,y,z),dir=i=>vec(Rail.dx[i],0,Rail.dz[i]);
 const ray=new T.Raycaster(),plane=new T.Plane(vec(0,1,0),-H);
 let lamp,root,l,rotors,mail,baskets,smoke,train,mill,halo,hover,selected,chapter,camSpan,camWidth,time=0,ride=null,top=false;
 const origin=()=>vec((l.w-1)*R-.62,0,(l.h-1)*R);
 const point=(x,z,h=0)=>vec(x*unit,h,z*unit).sub(origin());
 function load(level,rotations){
  if(root){
   root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
   scene.remove(root);scene.background.dispose()
  }
  l=level;chapter=Math.floor(l.n/5);top=false;
  const m=miniatures(T),{box,drum,group,beam,stone,merge,rand}=m;
  m.season(chapter);m.seed(53793+l.n);scene.background=sky(T,chapter);
  sun.color.set([0xffecd1,0xffcc8a,0xffdef4][chapter]);
  root=group(scene);const land=group(root);
  rotors=[];mail=[];baskets=[];smoke=[];train=[];hover=selected=-1;ride=mill=null;
  const grass=[[0x92bf44,0xa1c94e,0x98bc47],[0xe3a643,0xe7b849,0xeec155],[0xd3e9ee,0xeffaff,0xdce8fa]][chapter];
  const rock=[0x576277,0x465871,0x758086,0x8f8a81,0x656879];
  function island(g,depth=2){
   const color=grass[Math.floor(rand()*3)];
   box(g,0x756251,0,-.45,0,unit-.03,.524,unit-.03);
   box(g,color,0,-.151,0,unit-.008,.31,unit-.008);
   for(let i of [-1,1])for(let j of [-1,1]){
    const h=depth*(.59+rand()*.65);
    const a=group(g,i*.59,-.54,j*.59,rand()*.32);
    drum(a,rock[Math.floor(rand()*5)],0,-h/2,0,.31,h,.964,5);
    stone(a,rock[Math.floor(rand()*4)],.02,-h,-.03,.42,.3+rand()*.82,.42);
    for(let k=0;k<3;k++)stone(a,color,i*(.47+rand()*.13),-.266,j*(.35+rand()*.208),.197,rand()*.341,.2)
   }
   for(let i=0;i<68;i++){
    const x=rand()*2.28-1.14,z=rand()*2.28-1.14;
    if(Math.hypot(x,z)<1.17)continue;
    box(g,i%7===0?0xfff8b3:i%6===0?0xff8641:0x719536,x,.043,z,.045,.05+rand()*.095,.047).rotation.z=rand()*.63-.3
   }
  }
  function cell(x,z){
   const a=group(land);a.position.copy(point(x,z));return a
  }
  function track(g,curve=false){
   const count=curve?9:11;
   function at(t,a){
    return curve?[R-(R-a)*sin(t*pi/2),R-(R-a)*cos(t*pi/2)]:[(.5-t)*unit,a]
   }
   for(let i=0;i<count;i++){
    const t=(i+.5)/count,[x,z]=at(t,0);
    const tie=group(g,x,.088,z,curve?t*pi/2:0);
    box(tie,i%3?0x855137:0x9e6340,0,0,0,.146,.095,.947);
    for(const a of [-1,1])box(tie,0xe9bc72,0,.061,a*.405,.063,.032,.055)
   }
   for(const a of [-.292,.292]){
    const n=curve?20:1;
    for(let i=0;i<n;i++){
     const [x,z]=at((i+.5)/n,a);
     const p=group(g,x,.18,z,curve?(i+.5)/n*pi/2:0);
     const len=(curve?(R-a)*pi/2:unit)/n+.013;
     box(p,steel,0,0,0,len,.105,.097);box(p,0xbec6c7,0,.056,0,len,.023,.072)
    }
   }
  }
  let millCell;
  for(let z=0;z<l.h;z++)for(let x=0;x<l.w;x++){
   const base=cell(x,z),t=l.grid.get(x+','+z);
   island(base,2+Math.min(z,l.h-z-1,x,l.w-x-1)*1.88+rand()*.7);
   if(!t){
    if(!millCell&&z===0&&x<l.w-2){
     millCell=point(x,z);m.fence(base,-.93,.949,4);continue
    }
    for(let j=0;j<6;j++)m.pine(base,j%3*.706-.76+rand()*.3,Math.floor(j/3)*.93-.56+rand()*.26,(.84+rand()*1.55)*(z===l.h-1?.72:1));
    if(z===l.h-1)m.fence(base,-1,1,5);
    continue
   }
   const edge=t.gear===1?0x19849a:t.gear===2?0xd85328:t.kind==='X'?0x647283:0x997644;
   drum(base,edge,0,.036,0,1.238,.087,1.238,48);
   drum(base,t.kind==='X'?0x99b1b2:0xf3d59b,0,.086,0,1.144,.031,1.144,48);
   for(let i=0;i<8;i++){
    const a=(i+.5)*pi/4;
    drum(base,edge,1.059*cos(a),.105,1.059*sin(a),.034,.023,.034,6)
   }
   // Keep the sleeper deck and rails above the inset turntable.
   const turn=group(root);turn.position.copy(point(x,z,.065));
   track(turn,t.kind==='L');
   if(t.kind==='X')track(group(turn,0,.002,0,pi/2));
   if(t.gear){
    for(let i=0;i<16;i++){
     const a=pi*i/8;
     box(base,edge,1.215*cos(a),.059,1.215*sin(a),.115,.09,.177).rotation.y=-a
    }
   }
   merge(turn);turn.rotation.y=-rotations[t.id]*pi/2;
   rotors[t.id]={turn,target:turn.rotation.y};
   if(t.mail){
    const q=group(root);q.position.copy(point(x,z));
    const badge=group(q);
    box(badge,0xd47316,0,0,0,.843,.591,.122);box(badge,0xffdc58,0,0,.073,.786,.529,.048);
    for(const i of [-1,1])beam(badge,0x9d4b16,[0,-.074,.112],[.365*i,.222,.112],.034);
    stone(badge,0xc8391c,0,-.044,.15,.084,.082,.055);
    merge(q);mail.push({q,id:t.id})
   }
  }
  for(let j of [-2,-1,l.w,l.w+1]){
   const base=cell(j,j<0?l.start:l.end);
   island(base,1.65+rand());track(group(base,0,.065,0));
   if(j<0){
    m.fence(base,-1.04,.94,5);
    for(let i=0;i<3;i++)m.pine(base,-.979+i*.904,-.913,1.3+rand()*.8)
   }else{
    m.fence(base,-1.04,1,5);
    const p=cell(j,l.end-1);island(p,2.3);
    m.pine(p,j===l.w?-.79:.89,-.686,1.6+rand()*.7)
   }
  }
  m.station(group(cell(l.w,l.end),1.256,0,0));
  for(let i of [-1,1]){
   const signal=group(cell(i<0?-1:l.w,i<0?l.start:l.end),i<0?.99:-1,0,-.669);
   drum(signal,steel,0,.678,0,.058,1.34);
   for(let y of [.37,.816])drum(signal,0xffffff,0,y,0,.061,.199);
   box(signal,steel,0,1.393,0,.31,.496,.184);
   if(i<0){
    lamp=new T.Mesh(new T.CylinderGeometry(.115,.115,.09,12),new T.MeshBasicMaterial({color:0xff3024}));
    lamp.rotation.x=pi/2;lamp.position.copy(point(-1,l.start,1.4)).add(vec(.99,0,-.557));root.add(lamp)
   }else drum(signal,0x39f697,0,1.4,.112,.11,.084).rotation.x=pi/2
  }
  merge(land);
  if(millCell){
   const base=group(root);base.position.copy(millCell);
   const hub=m.mill(base);base.remove(hub);merge(base);merge(hub);
   base.add(hub);mill=hub
  }
  for(let i=0;i<2;i++){const q=group(root);m.engine(q,!!i);merge(q);train.push(q)}
  for(let i=0;i<8;i++){
   const q=group(root);stone(q,0xfffdf7,0,0,0,1,1,1,1);merge(q,false);smoke.push(q)
  }
  for(let i=0;i<3;i++){
   const q=group(root);m.balloon(q,[0xe23d29,0xf4a22a,0x218f9f][i]);merge(q,false);baskets.push(q)
  }
  halo=new T.Mesh(new T.RingGeometry(1.132,1.248,60),new T.MeshBasicMaterial({color:0xfffbac,side:T.DoubleSide}));
  halo.rotation.x=-pi/2;root.add(halo);
  renderer.shadowMap.needsUpdate=true;resize()
 }
 function resize(){
  const w=innerWidth,h=innerHeight,aspect=w/h;
  renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(2200000/(w*h))));
  renderer.setSize(w,h,false);
  const portrait=aspect<.85;
  const az=portrait?(top?-pi/2:-pi/2+Math.atan((l.start-l.end)/(l.w+2.8))):(top?0:l.end>l.start?.236:.442);
  const el=top?1.495:portrait?1.04:.719;
  const tex=scene.background;
  tex.repeat.set(Math.min(1,aspect*.6),Math.min(1,1.6667/aspect));
  tex.offset.set((1-tex.repeat.x)*.5,(1-tex.repeat.y)*.5);
  for(const {q} of mail){
   q.rotation.y=az;q.children[0].rotation.x=-el*.72
  }
  camera.position.set(50*cos(el)*sin(az),50*sin(el),50*cos(el)*cos(az));
  camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const pts=[];
  function fit(x,z,y){
   const a=point(x,z,y).applyMatrix4(camera.matrixWorldInverse);pts.push(a)
  }
  for(let x of [-.5,l.w-.5])for(let z of [-.5,l.h-.5]){fit(x,z,1.5);fit(x,z,-1.84)}
  if(portrait){fit(-2.5,l.start+.5,1.6);fit(l.w+1.5,l.end+.5,2);fit(-.5,0,1.34);fit(-2.5,l.start-.5,-2.3);fit(l.w+1.5,l.end-1.5,-2.3)}
  fit(-2.5,l.start+.5,-1.1);fit(-2.5,l.start-.5,2.1);fit(-.6,l.start+.5,-2.3);
  fit(l.w+1.5,l.end-1.5,1.45);fit(l.w+.32,l.end-.47,4.58);fit(l.w+1.5,l.end+.5,-1.95);
  const bound=new T.Box3().setFromPoints(pts),size=bound.getSize(vec()),mid=bound.getCenter(vec());
  const padTop=h<520?51:78,padBottom=h<=520?96:portrait?215:w<700?160:136;
  camSpan=Math.max(size.x/aspect*(aspect<1.2?1.037:1.14),size.y*h/Math.max(h*.52,h-padTop-padBottom)*1.035);
  camWidth=camSpan*aspect;
  const cy=mid.y-(padBottom-padTop)*.5*camSpan/h+(top||portrait?0:.38);
  Object.assign(camera,{left:mid.x-camWidth/2,right:mid.x+camWidth/2,top:cy+camSpan/2,bottom:cy-camSpan/2});
  camera.updateProjectionMatrix();
  for(let i=0;i<3;i++){
   const u=[.063,.941,.683][i],v=[.641,.718,.136][i];
   const q=baskets[i];q.position.copy(vec(u*2-1,1-v*2,.225).unproject(camera));
   q.userData.base=q.position.y;
   q.scale.setScalar(Math.min(camWidth,camSpan)*[.033,.036,.018][i]);
   q.visible=!top&&(aspect>1.37||(!portrait&&i===2))
  }
 }
 function pick(x,y){
  ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera);
  const p=ray.ray.intersectPlane(plane,vec()).add(origin());
  return l.grid.get(Math.round(p.x/unit)+','+Math.round(p.z/unit))?.id??-1
 }
 function project(id){
  const t=l.tiles[id],p=point(t.x,t.z,H).project(camera);
  return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2}
 }
 function depart(path,done){
  let distance=0;
  const pieces=path.map(t=>{
   const straight=t.entry===(t.out^2),len=straight?unit:R*pi/2;
   const a=dir(t.entry),b=dir(t.out),c=point(t.x,t.z,.314);
   distance+=len;
   return {id:t.id,end:distance,len,at(t){
    if(straight)return c.clone().addScaledVector(a,(1-2*t)*R);
    return c.clone().addScaledVector(a,R*(1-sin(t*pi/2))).addScaledVector(b,R*(1-cos(t*pi/2)))
   }}
  });
  ride={speed:1,d:-1.59,pieces,distance,done};renderer.shadowMap.needsUpdate=true
 }
 function along(d){
  if(d<=0)return point(-.5+d/unit,l.start,.314);
  if(d>=ride.distance)return point(l.w-.5+(d-ride.distance)/unit,l.end,.314);
  const p=ride.pieces.find(a=>a.end>=d);return p.at(1-(p.end-d)/p.len)
 }
 function frame(now){
  const t=now*.001,dt=Math.min(.09,t-time);time=t;
  if(mill)mill.rotation.z=.91+t*.53;
  for(let i=0;i<rotors.length;i++){
   const {turn,target}=rotors[i];
   if(turn.rotation.y!==target){
    const d=target-turn.rotation.y;
    turn.rotation.y=Math.abs(d)<.007?target:turn.rotation.y+d*(1-Math.exp(-19*dt));
    renderer.shadowMap.needsUpdate=true
   }
  }
  const active=l.tiles[selected>=0?selected:hover];
  halo.visible=!!active&&active.period>1&&!ride;
  if(halo.visible){
   halo.position.copy(point(active.x,active.z,.129));halo.material.color.set(selected>=0?0xffa007:0xfffbd1)
  }
  baskets.forEach((q,i)=>{q.position.y=q.userData.base+.29*sin(t*.51+i);q.rotation.y=t*.096;q.rotation.z=.065*sin(t*.61+i)});
  if(ride){
   ride.d=Math.min(ride.distance+2.83,ride.d+dt*4.84*ride.speed);renderer.shadowMap.needsUpdate=true;
   if(ride.d>=ride.distance+2.83&&ride.done){const done=ride.done;ride.done=null;done()}
  }
  mail.forEach(({q,id})=>{
   q.position.y=1.075+.1*sin(2*t+id);
   const p=ride?.pieces.find(a=>a.id===id);
   q.visible=!p||ride.d<p.end-p.len*.58
  });
  const d=ride?.d??-1.59;
  train.forEach((g,i)=>{
   const s=d-i*2.237;
   g.position.copy(along(s));
   const heading=along(s+.5).sub(along(s-.5));g.rotation.y=-Math.atan2(heading.z,heading.x)
  });
  smoke.forEach((q,i)=>{
   const a=(i/8+t*.58)%1,p=along(Math.max(-1.59,d+.67-(ride?4.85:0)*a));
   q.position.copy(p);q.position.x-=1.52*a*a;q.position.y+=1.84+a*1.84;
   q.position.z+=.094*sin(t*3+i);
   q.scale.setScalar((.09+.28*a)*Math.min(1,(1-a)*5))
  });
  render(scene,camera)
 }
 function rotate(r){
  for(let t of l.tiles){
   const o=rotors[t.id],prev=Math.round(-o.target/(pi/2));
   const delta=((r[t.id]-prev)%t.period+t.period)%t.period;
   o.target-=(delta===3?-1:delta)*pi/2
  }
 }
 return {load,resize,frame,pick,project,rotate,depart,select:id=>selected=id,hover:id=>hover=id,
  light:ready=>lamp.material.color.set(ready?0x1bff81:0xff3024),express:()=>{ride.speed=6},
  overhead:()=>{top=!top;resize();return top}}
}
