'use strict';
function Landscape(canvas){
 const T=THREE,{PI,sin,cos,abs}=Math,tau=PI*2;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(61,1,.035,6400);
 const sky=document.getElementById('sky'),w=Workshop(T,document.getElementById('atlas'),sky);
 const {group,box,tube,oval,rod,plain,mesh,mat,flag,batch,iron,blue,black,red,gold,ivory,brass,oak,teal,rust}=w;
 const dome=new T.Texture(sky);dome.colorSpace=T.SRGBColorSpace;dome.needsUpdate=true;dome.wrapS=T.RepeatWrapping;
 const salt=w.swatch(0);salt.anisotropy=8;
 const mirror=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
 const reflected=new T.PerspectiveCamera(),mirrorVP=new T.Matrix4();
 const u={mirror:{value:mirror.texture},mirrorVP:{value:mirrorVP},fine:{value:1},dome:{value:dome},salt:{value:salt},t:{value:0},haze:{value:new T.Color()},tint:{value:new T.Color()},density:{value:.001},sea:{value:0},overcast:{value:0}};
 const vert=`varying vec3 wp;
 void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
 const lib=`uniform sampler2D dome,salt,mirror;
 uniform mat4 mirrorVP;uniform float fine;
 uniform float t,density,sea,overcast;
 uniform vec3 tint,haze;
 varying vec3 wp;
 vec3 projectedReflection(vec3 env,vec2 offset){
  vec4 coord=mirrorVP*vec4(wp,1.);
  vec2 uv=.5+.5*coord.xy/coord.w+offset;
  vec4 object=texture2D(mirror,uv);
  float fade=smoothstep(.0,.048,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
  return env*(1.-object.a*fade)+object.rgb*fade;
 }
 vec3 sky(vec3 d){
  float h=asin(clamp(d.y,-1.,1.))*.99;
  float x=.5+atan(d.x,-d.z)/6.283185;
  vec3 c=texture2D(dome,vec2(x,.015+h)).rgb;
  if(abs(x-.5)>.46)c=mix(c,texture2D(dome,vec2(1.-x,.015+h)).rgb,smoothstep(.46,.5,abs(x-.5))*.5);
  c=mix(c,vec3(.006,.036,.05),smoothstep(.72,1.1,h));
  float glare=pow(max(dot(d,normalize(vec3(.075,.118,-1.))),0.),220.);
  vec3 sunColor=c*tint*1.13+vec3(1.,.57,.24)*glare;
  sunColor=mix(sunColor,sunColor*vec3(.53,.81,1.22),smoothstep(.21,.69,h));
  vec3 stormColor=vec3(.38,.54,.66)*(.14+dot(c,vec3(.48,.49,.3)));
  return mix(haze,mix(sunColor,stormColor,overcast),smoothstep(-.04,.098,h)*(1.-clamp((density-.001)*72.,0.,.85)));
 }
 float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(17.81,61.49)))*1844.52);}
 float noise(vec2 p){
  vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
  return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);
 }`;
 const end=`
 #include <colorspace_fragment>
 }`;
 function shader(code,opts={}){
  return new T.ShaderMaterial({uniforms:u,vertexShader:vert,fragmentShader:lib+'void main(){vec3 d=normalize(wp-cameraPosition);'+code+end,...opts})
 }
 const skyMesh=mesh(scene,new T.SphereGeometry(4850,48,28),shader('gl_FragColor=vec4(sky(d),1.);',{side:T.BackSide,depthWrite:false}),0,0,0);
 skyMesh.renderOrder=-10;skyMesh.castShadow=false;
 const ground=mesh(scene,new T.PlaneGeometry(9600,9600),shader(`
  float dist=length(wp-cameraPosition);
  vec2 p=wp.xz;
  vec3 col;
  if(sea<.5){
   float m=noise(p*.046)+.43*noise(p*.21)+.26*noise(p*.53);
   vec2 uv=p*.054+.076*m;
   vec3 crust=texture2D(salt,uv).rgb;
   vec3 deposit=texture2D(salt,p*.014).rgb;
   float grit=texture2D(salt,p*.47).r;
   float ridge=(texture2D(salt,uv+vec2(.0013,-.0028)).r-crust.r);
   float stria=noise(p*vec2(.09,1.27)+m*.72);
   float cracks=smoothstep(.53,.8,crust.r);
   vec3 grain=mix(vec3(.23,.13,.074),vec3(.92,.9,.86),smoothstep(.04,1.17,m));
   col=grain*(.27*deposit+.54*crust+.11*grit+.14*stria+ridge*.88+.11*cracks);
   float spec=pow(max(0.,dot(d,normalize(vec3(.075,-.124,-1.)))),86.);
   float wetness=smoothstep(.75,.93,overcast)*smoothstep(.24,.89,m);
   col=max(col,vec3(.012))*mix(tint,vec3(.73,.81,.93),.55);
   col+=vec3(.89,.56,.245)*spec*(.22+grit*.77)*(.9-overcast*.85);
   if(overcast>.7){
    vec3 puddle=sky(reflect(d,normalize(vec3(.064*ridge,1.,.03*stria))));
    if(fine>.5)puddle=projectedReflection(puddle,vec2(.036*ridge,.041*(stria-.5)));
    col=mix(col,puddle,wetness*.83);
   }
   col+=.052*noise(vec2(p.x*.013+t*.33,p.y*.14))*tint;
  }else{
   // Two crossed swells and short, wind-driven capillary waves.
   vec2 drift=vec2(.54,-.41)*t;
   vec2 q=p*vec2(.58,1.3);
   float ripple=noise(q+drift)-.5;
   float ripple2=noise(q*2.2-drift*1.8)-.5;
   float farFade=1.-smoothstep(25.,175.,dist);
   vec2 slope=vec2(.016*sin(.72*p.x+.43*p.y-t)+.015*cos(.34*p.x+.8*t),
                   .018*sin(.76*p.y+.19*p.x+1.4*t)+.014*cos(1.21*p.y-.42*p.x-t));
   slope+=vec2(.037*ripple2+.048*ripple,.068*ripple+.046*ripple2)*farFade;
   slope+=vec2(noise(q*5.2+drift)-.5,noise(q*vec2(1.8,4.8)-drift)-.5)*.049*farFade;
   vec3 N=normalize(vec3(slope.x,1.,slope.y));
   vec3 r=reflect(d,N);
   float f=pow(1.-clamp(dot(-d,N),0.,1.),5.);
   vec3 env=sky(r);
   if(fine>.5)env=projectedReflection(env,vec2(slope.x,-slope.y)*.84);
   vec3 deep=mix(vec3(.008,.078,.096),vec3(.023,.24,.27),.42+ripple);
   col=mix(deep,env,.084+.79*f);
   col+=pow(max(0.,dot(r,normalize(vec3(.075,.124,-1.)))),1800.)*vec3(2.1,1.5,.8);
  }
  float fog=1.-exp(-pow(dist*density,2.));
  gl_FragColor=vec4(mix(col,haze,fog),1.);
 `),0,0,0);
 ground.rotation.x=-PI/2;ground.castShadow=false;
 const hemi=new T.HemisphereLight(0xfff4dd,0xd5aea0,1.14),sun=new T.DirectionalLight(0xffdbad,2.35);
 scene.add(hemi,sun,sun.target);
 sun.position.set(160,155,-220);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-225,right:225,top:225,bottom:-225,near:2,far:940});
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.16;sun.shadow.bias=-.00035;
 // Shadow-only overlay leaves the ground shader independent of the Three.js light chunks.
 const receiver=mesh(scene,new T.PlaneGeometry(1400,1400),new T.ShadowMaterial({opacity:.4,transparent:true,depthWrite:false}),0,.011,0);
 receiver.castShadow=false;receiver.rotation.x=-PI/2;
 const inside=new T.Scene(),dry=group(scene),wet=group(scene),cab=Cabin(T,w,inside),tide=Tide(T,w,wet);
 // A 3 m shadow volume resolves hardware and ropes even on a 2.8 km course.
 const key=new T.DirectionalLight(0xffd69e,2.9);
 const ambient=new T.HemisphereLight(0xc9e7f8,0xffc691,1.18);
 const edge=new T.DirectionalLight(0xd0eaff,.68);
 edge.position.set(-4,3,2);
 key.castShadow=true;
 Object.assign(key.shadow.camera,{left:-2,right:2,bottom:-2,top:2,near:.2,far:12});
 key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.003;key.shadow.bias=-.0002;
 inside.add(key,key.target,ambient,edge);
 cab.car.traverse(o=>{if(o.material?.transparent)o.castShadow=false});
 renderer.autoClear=false;
 const blur=w.paint(128,128,c=>{
  const grad=c.createRadialGradient(64,64,2,64,64,64);
  for(const [at,v] of [[0,1],[.45,.68],[.84,.12],[1,0]])grad.addColorStop(at,'rgba(255,255,255,'+v+')');
  c.fillStyle=grad;c.fillRect(0,0,128,128)
 });
 const shadow=new T.MeshBasicMaterial({map:blur,color:0x29160f,transparent:true,opacity:.78,depthWrite:false});
 const sand=shadow.clone();sand.color.set(0x774227);sand.opacity=.87;
 const flat=new T.PlaneGeometry(1,1);
 function shade(p,a,m,x,z){const o=mesh(p,flat,m,a.x,.03,-a.z,x,z,1);o.rotation.order='YXZ';o.rotation.set(-PI/2,a.angle||0,0);o.castShadow=false;return o}
 const dustMat= new T.SpriteMaterial({map:blur,color:0xffdfb4,transparent:true,opacity:.17,depthWrite:false});
 const dust=Array.from({length:100},()=>{const o=new T.Sprite(dustMat);dry.add(o);return o});
 const whirl=Array.from({length:5},()=>Array.from({length:22},()=>{
  const o=new T.Sprite(dustMat);dry.add(o);return o
 }));
 const rider=w.sailer(dry);rider.rotation.y=-.66;rider.scale.setScalar(1.65);
 const smoke=Array.from({length:22},()=>{
  const o=new T.Sprite(new T.SpriteMaterial({map:blur,color:0xe14916,transparent:true,depthWrite:false}));
  dry.add(o);return o
 });
 const flock=group(dry);
 for(let i=0;i<21;i++){
  const b=group(flock,i*3-30,3*sin(i*4),abs(i-9)*3+cos(i)*5);
  for(let s of [-1,1])rod(b,black,[0,0,0],[s*1.32,.39,.24],.082)
 }
 batch(flock);
 let env,anim,course,quality=true;
 const rockMap=w.swatch(1,78,3),stone=new T.DodecahedronGeometry(1,1),stoneMat=mat(0xaf8568,w.swatch(0)),cliff=mat(0xb8947b,w.swatch(1,2,2));
 const chips=new T.IcosahedronGeometry(1,0);
 const keep=new Set([chips,stone,flat,stoneMat,cliff,shadow,sand,...Object.values(w)]);
 for(const sceneRoot of [scene,inside])sceneRoot.traverse(o=>{if(o.geometry)keep.add(o.geometry);if(o.material)keep.add(o.material)});
 const rainGeometry=new T.BufferGeometry(),rainPos=new T.BufferAttribute(new Float32Array(650*6),3);
 rainGeometry.setAttribute('position',rainPos);
 const rain=new T.LineSegments(rainGeometry,new T.LineBasicMaterial({color:0xe1efff,transparent:true,opacity:.25,depthWrite:false}));
 rain.frustumCulled=false;dry.add(rain);
 function build(c){
  if(env){
   env.traverse(o=>{
    if(o.isInstancedMesh)o.dispose();
    if(o.geometry&&!keep.has(o.geometry))o.geometry.dispose();
    if(o.material&&!keep.has(o.material))o.material.dispose()
   });env.removeFromParent()
  }
  rider.position.set(c.lost.x,0,-c.lost.z);
  course=c;env=group(dry);anim=[];
  const rand=Course.random(95+c.n),mounds=group(env);
  // A serrated, stratified horizon beyond the driveable salt pan.
  u.overcast.value=[0,.15,.62,.92,.1,.27][c.n];
  const ridgeMat=mat(0xd1b8ad,rockMap,1,{fog:false,side:T.DoubleSide});
  ridgeMat.onBeforeCompile=sh=>{
   sh.uniforms.mist=u.haze;
   sh.fragmentShader='uniform vec3 mist;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',
    'outgoingLight=mix(outgoingLight,mist,clamp(.35+length(vViewPosition)*.00011-.25*smoothstep(0.,240.,vViewPosition.y*-1.),.21,.93));\n#include <opaque_fragment>');
  };
  for(let layer=0;layer<2;layer++){
   const g=new T.PlaneGeometry(1,1,1152,16),p=g.attributes.position;
   const phase=rand()*7;
   for(let j=0;j<=1152;j++){
    const a=j*tau/1152;
    const radius=(2340+layer*570)/Math.max(abs(cos(a)),abs(sin(a)));
    const h=(149+layer*142)*(1+sin(7*a+phase)*.31+cos(a*21+phase)*.19+sin(a*70)*.075+.038*rand()+.022*cos(a*217));
    for(let i=0;i<=16;i++){
     const r=i/16,d=radius-r*(380+sin(a*59)*92+125*rand());
     p.setXYZ(i*1153+j,sin(a)*d,h*(1-r)**1.7-14+rand()*12,cos(a)*d)
    }
   }
   g.computeVertexNormals();const o=mesh(env,g,ridgeMat,0,0,0);o.castShadow=false
  }
  for(let j=0;j<180;j++){
   const a=j*2.4,d=1630+rand()*440,x=sin(a)*d,z=cos(a)*d;
   const h=(22+rand()*52)*(1+.57*sin(7*a+c.n));
   mesh(mounds,stone,cliff,x,-h*.47,z,215,h,211).rotation.y=a
  }
  // Local groups keep the distant rubble out of the shadow and camera frusta.
  const cells=new Map();
  function tile(x,z){
   const id=Math.floor(x/512)+','+Math.floor(z/512);
   if(!cells.has(id))cells.set(id,group(env));
   return cells.get(id)
  }
  for(let i=0;i<1600;i++){
   const x=rand()*3000-1500,z=rand()*3000-1500,r=.16+rand()*.77;
   mesh(tile(x,z),chips,stoneMat,x,-.1,z,r,r*.42,r*.7)
  }
  for(const a of c.rocks){
   const field=tile(a.x,a.z);
   for(let i=0;i<6;i++){
    const r=a.r*(i===0?.83:rand()*.46);
    mesh(field,i===0?stone:chips,i%2?cliff:stoneMat,a.x+(i?cos(i)*a.r*.59:0),-.2,-a.z+(i?sin(i)*a.r*.59:0),r,r*(.45+rand()),r*.97).rotation.y=i
   }
   shade(field,a,shadow,a.r*3,a.r*2.7)
  }
  for(const cell of cells.values()){
   batch(cell);
   cell.traverse(o=>{if(o.material?.transparent||o.geometry===chips)o.castShadow=false})
  }
  for(const a of c.pits)shade(mounds,a,sand,a.r*2.76,a.r*2.71);
  for(const a of c.sites){
   w.site(env,a,c.n,anim);
   shade(mounds,a,shadow,a.type==='liner'?276:92,a.type==='liner'?74:86)
  }
  for(const [j,g] of c.gates.entries()){
   const f=group(mounds,g.x,0,-g.z);f.rotation.y=g.angle;
   for(const s of [-1,1]){
    tube(f,iron,s*31,8,0,.36,16);
    tube(f,blue,s*31,13,0,.52,5);
    flag(f,s*31,16,0,6,3,blue)
   }
  }
  const q=group(mounds,c.note.x,0,-c.note.z);
  tube(q,red,3,9,0,.2,18);flag(q,3,18,0,7,4,w.glow);
  tube(q,red,0,1.6,0,1.07,3.2);oval(q,red,0,3.16,0,1.07,.5,1.07);
  tube(q,gold,0,2.2,0,1.1,.45);tube(q,black,0,.2,0,1.2,.42);
  batch(mounds);mounds.traverse(o=>{if(o.material?.transparent)o.castShadow=false});
  const a=Post.areas[c.n];
  u.tint.value.set(a[5]);u.haze.value.set(a[6]);sun.color.set(a[5]);scene.fog=new T.FogExp2(a[6],.001)
 }
 function resize(hq=quality){
  quality=hq;
  u.fine.value=+hq;
  const ratio=Math.min(devicePixelRatio,hq?1.6:.78, (hq?2000:1140)/innerWidth);
  renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);
  mirror.setSize(hq?Math.ceil(innerWidth*ratio*.63):1,hq?Math.ceil(innerHeight*ratio*.63):1);
  renderer.shadowMap.enabled=hq;receiver.visible=hq;
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 }
 const proj=new T.Vector3();
 function project(x,y,z){
  proj.set(x,y,-z).project(cam);
  return {x:(1+proj.x)*innerWidth/2,y:(1-proj.y)*innerHeight/2,front:proj.z<1&&proj.z>-1}
 }
 function draw(s,v,look,id,still){
  const ocean=id!==null,t=v.time;
  dry.visible=cab.car.visible=!ocean;wet.visible=ocean;receiver.visible=quality&&!ocean;
  const d=ocean?.0016:([.00105,.00145,.00112,.0024,.00154,.001][s.n]+v.slip*.007);
  scene.fog.density=u.density.value=d;
  sun.intensity=2.3-u.overcast.value*1.1;hemi.intensity=.99+u.overcast.value*.2;u.t.value=t;u.sea.value=+ocean;
  const bob=still||ocean?0:.00044*abs(v.v)*sin(t*12)+.04*v.hit*sin(t*37);
  cam.position.set(ocean?0:s.x,ocean?3:1.79+bob,ocean?0:-s.z);
  cam.rotation.order='YXZ';
  cam.rotation.set((ocean?.13:-.084)+look.pitch,-(ocean?0:s.h)-look.yaw,still||ocean?0:-v.v*v.steer*.00075);
  cam.fov=(ocean?52:61)+(innerWidth<innerHeight?12:0)+(v.boost&&!ocean&&!still?4:0);
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  skyMesh.position.copy(cam.position);
  sun.target.position.copy(cam.position);sun.position.copy(cam.position).add(new T.Vector3(188,203,-260));receiver.position.set(s.x,.011,-s.z);
  if(ocean){
   tide.pose(id,t);
  }else{
   cab.car.position.copy(cam.position);cab.car.rotation.set(0,-s.h,still?0:-v.steer*.02,'YXZ');
   const visible=!s.rescued[s.n]&&Course.dist(s,course.lost)<360;
   rider.visible=visible;
   smoke.forEach((o,i)=>{
    o.visible=visible;
    if(!visible)return;
    const r=(i/22+t*.104)%1;
    o.position.set(course.lost.x+r*r*27+sin(r*32+t)*r*3,3+52*r,-course.lost.z+cos(r*26+t)*r*3);
    o.scale.setScalar(4+22*r);o.material.opacity=.48*(1-r)
   });
   rain.visible=s.n===3;
   if(rain.visible){
    rain.position.copy(cam.position);
    for(let i=0;i<650;i++){
     const x=i*31.83%38-19,y=14-(i*6.49+t*21)%15,z=i*3.763%38-19;
     rainPos.setXYZ(2*i,x,y,z);rainPos.setXYZ(2*i+1,x+.09,y-.61,z+.12)
    }
    rainPos.needsUpdate=true
   }
   cab.update(s,v,t);anim.forEach(f=>f(t));
   flock.position.set(200*sin(t*.08),45+sin(t*.6)*4,-490+170*cos(t*.08));
   flock.rotation.y=t*.08;
   dust.forEach((o,i)=>{
    const x=(i*413+t*9)%900-450,z=(i*731)%900-450;
    o.position.set(s.x+x,3+sin(i*9)*3,-s.z+z);o.scale.set(164,10+6*sin(i*4),1)
   });
   const storms=Course.storms(s.n,t);
   whirl.forEach((list,i)=>list.forEach((o,j)=>{
    const b=storms[i];o.visible=!!b;
    if(!b)return;
    o.position.set(b.x+cos(t*.54+j*2)*58,j*4,-b.z+sin(t*.54+j*2)*58);o.scale.set(201,122,1)
   }))
  }
  if((ocean||s.n===3)&&quality){
   // The mirrored pass skips the sky and the shadow plane; both are shaded on the surface.
   receiver.visible=false;
   reflected.copy(cam);reflected.position.y*=-1;reflected.rotation.x*=-1;
   reflected.updateMatrixWorld();
   mirrorVP.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse);
   ground.visible=skyMesh.visible=false;
   renderer.setRenderTarget(mirror);
   renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,reflected);
   renderer.setRenderTarget(null);renderer.setClearColor(0,1);
   renderer.shadowMap.autoUpdate=false;receiver.visible=!ocean;
   ground.visible=skyMesh.visible=true
  }
  renderer.clear();renderer.render(scene,cam);
  renderer.shadowMap.autoUpdate=true;
  if(!ocean){
   key.target.position.copy(cab.car.position);
   key.position.copy(key.target.position).add(new T.Vector3(2.6,2.8,-3.8));
   key.color.copy(sun.color);key.intensity=3.5-2.7*u.overcast.value;
   renderer.clearDepth();renderer.render(inside,cam)
  }
  if(ocean)return tide.forms.map((o,i)=>project(o.position.x,o.position.y+tide.centers[i],-o.position.z))
 }
 return {build,draw,project,resize}
}
