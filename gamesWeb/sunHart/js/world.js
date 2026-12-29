'use strict';
function Realm(canvas){
 const T=THREE,{sin,cos,PI}=Math;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
 renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const w=Forge(T),scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1,.073,1700);
 const optics=Optics(T,renderer,camera);
 const {mesh,group,rod,ring,gem,oval,gold,bronze,iron,sun,moon,aura,flat,box,bake}=w;
 const sky=new T.Texture(document.querySelector('#heaven'));sky.colorSpace=T.SRGBColorSpace;sky.needsUpdate=true;
 const uni={sky:{value:sky},night:{value:0},mist:{value:new T.Color()},hue:{value:new T.Color()},time:{value:0}};
 const dome=mesh(scene,new T.SphereGeometry(1280,48,30),new T.ShaderMaterial({
  uniforms:uni,depthWrite:false,side:T.BackSide,
  vertexShader:`varying vec3 line;
  void main(){line=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D sky;
  uniform float night,time;uniform vec3 mist,hue;varying vec3 line;
  void main(){
   vec3 d=normalize(line);
   float y=asin(d.y),x=fract(.56+atan(d.x,-d.z)/6.283185);
   vec2 uv=vec2(x,clamp(.453+y*.84,.015,.99));
   vec3 c=texture2D(sky,uv).rgb;
   c=mix(c,texture2D(sky,vec2(1.-x,uv.y)).rgb,.5*smoothstep(.46,.5,abs(x-.5)));
   c=mix(c,vec3(.003,.092,.159),smoothstep(.52,.92,y));
   vec3 dusk=mix(vec3(.008,.014,.063),vec3(.12,.34,.43),dot(c,vec3(.33)));
   vec2 cells=uv*vec2(1300.,410.);
   float stars=fract(sin(dot(floor(cells),vec2(11.137,72.711)))*3578.);
   float dotStar=step(.971,stars)*(1.-smoothstep(.0,.22,length(fract(cells)-.5)))*smoothstep(.01,.24,y);
   dusk+=dotStar*(.7+.3*sin(time*1.61+stars*1200.));
   float lights=.3+.065*sin(x*45.+time*.25)+.09*sin(x*21.);
   dusk+=vec3(.012,.22,.18)*exp(-abs(y-lights)*12.)*(.61+.39*sin(x*420.+y*5.-time*.42));
   c=mix(c*mix(vec3(1.),hue,.52),dusk,night);
   c=mix(c,mist,.24*(1.-smoothstep(0.,.27,abs(y))));
   c=mix(c,mist*.86,1.-smoothstep(-.73,-.24,y));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 }));
 dome.renderOrder=-20;dome.castShadow=false;
 const light=new T.DirectionalLight(0xffd4a5,2.48),fill=new T.HemisphereLight(0xe1f3ff,0xf3d9b1,1.39);
 const bounce=new T.DirectionalLight(0xffe2ba,1);
 bounce.position.set(-.84,.49,.67);
 light.castShadow=true;scene.add(light,fill,light.target,bounce);
 light.shadow.mapSize.set(2048,2048);light.shadow.normalBias=.024;light.shadow.bias=-.00018;
 Object.assign(light.shadow.camera,{left:-34,right:34,bottom:-34,top:34,near:2,far:320});
 scene.fog=new T.FogExp2(0xffddbc,.0021);
 const deer=SunHart(T,w,scene),land=Provinces(T,w,scene);
 const rand=Trail.random(191),pollen=new T.BufferGeometry(),positions=[];
 for(let i=0;i<920;i++)positions.push(rand()*72-36,rand()*30-12,rand()*72-36);
 pollen.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 const motes=new T.Points(pollen,new T.PointsMaterial({size:.165,map:w.haloTex,transparent:true,opacity:.92,depthWrite:false,blending:T.AdditiveBlending,color:0xffdc7b}));
 scene.add(motes);
 const clouds=[];
 const cloudMat=new T.SpriteMaterial({map:w.haloTex,color:0xffedcc,opacity:.36,transparent:true,depthWrite:false,fog:false});
 for(let i=0;i<89;i++){
  const o=new T.Sprite(cloudMat);scene.add(o);o.position.set(rand()*680-340,-54+rand()*45,rand()*660-471);
  o.scale.set(210+rand()*245,72+rand()*90,1);clouds.push(o)
 }
 // The lantern is drawn in camera space so it never intersects a pillar.
 const near=new T.Scene(),eye=new T.PerspectiveCamera(58,1,.01,6);
 const key=new T.DirectionalLight(0xffdea6,2.86);key.position.set(-2,3,1);near.add(key,new T.HemisphereLight(0xe4faff,0xcc8a5a,1.04));
 const lamp=group(near),shaft=group(lamp);
 const handle=w.mat(0x512617,w.square(3,2,4));
 rod(shaft,handle,[.056,-.41,.072],[0,-.113,0],.027);
 for(let j=0;j<7;j++)w.tube(shaft,j===0||j===6?gold:bronze,0,-.145+.008*j,0,.035,.008);
 for(const s of [-1,1]){
  w.limb(shaft,bronze,[[0,-.104,0],[.087*s,-.048,0],[.111*s,.032,0],[.095*s,.121,0],[.14*s,.183,0]],.018,.002);
  w.limb(shaft,gold,[[.107*s,.03,0],[.144*s,.051,0],[.17*s,.103,0]],.008,.001);
  w.limb(shaft,gold,[[.094*s,.11,0],[.073*s,.144,0],[.08*s,.163,0]],.007,.001);
  gem(shaft,gold,.107*s,-.011,0,.012,.023,.014)
 }
 ring(shaft,gold,0,.005,0,.091);ring(shaft,bronze,0,.005,0,.081);
 for(let i=0;i<24;i++){
  const a=PI*i/12;
  rod(shaft,gold,[.081*cos(a),.005+.081*sin(a),0],[.091*cos(a),.005+.091*sin(a),0],i%3?.0012:.0024)
 }
 for(let i=0;i<12;i++){
  const a=i*PI/6,b=group(shaft);b.rotation.z=a;
  gem(b,i%3?bronze:gold,0,.092,0,.0038,i%3?.007:.014,.004);
  if(!(i%3))gem(b,moon,0,.094,.003,.0016,.0048,.002)
 }
 for(let side of [-1,1]){
  w.limb(shaft,gold,[[side*.058,-.092,.011],[side*.097,-.052,.012],[side*.116,.017,.008],[side*.097,.085,.006]],.0034,.0013);
  for(let j=0;j<3;j++){
   const a=.31+j*.48;
   ring(shaft,bronze,side*(.115+.008*sin(a)),.036+.053*j,.001,.009-j*.0014).rotation.x=1.2
  }
 }
 bake(shaft);
 const wheel=group(lamp,0,.005,0);
 ring(wheel,bronze,0,0,0,.067);ring(wheel,gold,0,0,0,.055).rotation.y=1.13;
 const core=gem(lamp,sun,0,.005,0,.021,.05,.021),shine=aura(lamp,0xffb84e,0,0,.044,.36,.94);
 const sparks=new T.PointLight(0xffc464,.037,.53);near.add(sparks);
 const shot=mesh(scene,new T.CylinderGeometry(.04,.015,1,8),sun);shot.castShadow=false;
 renderer.autoClear=false;
 let phase=0,quality=true,level=0;
 const shadowOrigin=new T.Vector3(),offset=new T.Vector3(92,62,-78);
 let shadowPhase=-1;
 function build(c,s){
  shadowPhase=-1;level=c.n;phase=s.phase;pollen.attributes.position.copyArray(positions);pollen.attributes.position.needsUpdate=true;uni.hue.value.set(Saga.lands[c.n].tint);land.build(c)
 }
 function resize(high=quality){
  quality=high;shadowPhase=-1;
  renderer.setPixelRatio(Math.min(devicePixelRatio,high?1.4:.8,(high?1900:1100)/innerWidth));
  renderer.setSize(innerWidth,innerHeight,false);renderer.shadowMap.enabled=high;optics?.resize(high);
  for(const c of [eye,camera]){c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()}
 }
 const axis=new T.Vector3(0,1,0),dir=new T.Vector3();
 function draw(s,c,actors,t,walk,options,fx={}){
  const floor=Trail.ground(c,s,s.phase),bob=options.still?0:sin(walk)*.039;
  camera.position.set(s.x,floor.y+1.71+bob,-s.z);
  camera.rotation.set(s.pitch,-s.h,0,'YXZ');camera.updateMatrixWorld();
  dome.position.copy(camera.position);
  const dark=s.phase;
  phase+=(dark-phase)*.145;
  uni.night.value=phase;uni.time.value=t;
  uni.mist.value.set(level===3?0xd0e5f9:level===5?0xaeb9e7:0xffe9cb).lerp(new T.Color(0x354368),phase);
  scene.fog.color.copy(uni.mist.value);scene.fog.density=.00187+phase*.00065;
  fill.color.set(0xe2f6ff).lerp(new T.Color(0x98cdff),phase);
  fill.groundColor.set(0xba9c90).lerp(new T.Color(0x59538d),phase);
  fill.intensity=.97-.08*phase;light.intensity=3.51-1.7*phase;
  bounce.color.set(0xffdfbb).lerp(new T.Color(0x8dbffa),phase);
  bounce.intensity=.94-.47*phase;
  light.color.copy(uni.hue.value).lerp(new T.Color(0x8ee6ff),phase);
  // Near-field shadows are stable until a new area or phase enters the view.
  if(shadowPhase!==s.phase||shadowOrigin.distanceToSquared(camera.position)>36){
   shadowOrigin.copy(camera.position);shadowPhase=s.phase;
   light.target.position.copy(shadowOrigin);light.position.copy(shadowOrigin).add(offset);
   renderer.shadowMap.needsUpdate=true
  }
  const star=deer(t,dark);land.update(s,c,actors,t,quality);
  cloudMat.color.copy(uni.mist.value);
  motes.position.set(s.x+2*sin(t*.17),floor.y+sin(t*.53),-s.z+cos(t*.23));
  motes.material.color.set(level===4?0xff6822:level===3?0xffffff:dark||level===1||level===5?0x91faff:0xffd387);
  if([1,3,4].includes(level)){
   const attr=pollen.attributes.position,rate=level===1?2.7:level===4?1.5:0;
   for(let i=0;i<attr.count;i++)attr.setY(i,((positions[i*3+1]+12+t*rate)%30)-12);
   attr.needsUpdate=true
  }
  motes.material.size=level===3?.32:.18;
  shot.visible=fx.until>t;
  if(shot.visible){
   const from=camera.position.clone();from.y-=.23;
   dir.set(fx.x,fx.y,-fx.z).sub(from);shot.position.copy(from).addScaledVector(dir,.5);
   shot.scale.y=dir.length();shot.quaternion.setFromUnitVectors(axis,dir.normalize());shot.material=dark?moon:sun
  }
  if(quality&&optics)renderer.setRenderTarget(optics.hdr);
  renderer.clear();renderer.render(scene,camera);
  if(quality&&optics)optics.finish(star,phase);
  if(!options.clean){
   const kick=shot.visible?.082:0;
   lamp.position.set(.555*eye.aspect*.84*.81,-.33+bob*.36+.007*sin(t*2.1)+kick,-.86);
   lamp.rotation.set(.12+kick,0,.16+.024*sin(t*.9));
   lamp.scale.setScalar(Math.min(1,eye.aspect*.82));
   core.material=dark?moon:sun;core.rotation.y=t*1.83;
   wheel.rotation.y=t*.87;wheel.rotation.x=.52;
   shine.material.color.set(dark?0x52ecff:0xffb340);
   sparks.position.copy(lamp.position);sparks.position.z+=.061;sparks.color.copy(shine.material.color);
   renderer.clearDepth();renderer.render(near,eye)
  }
 }
 function project(x,y,z){
  const v=dir.set(x,y,-z).project(camera);
  return {x:(1+v.x)*innerWidth/2,y:(1-v.y)*innerHeight/2,front:v.z<1&&v.z>0}
 }
 return {build,draw,resize,project}
}
