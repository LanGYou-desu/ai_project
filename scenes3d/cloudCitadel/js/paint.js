'use strict';
function paint(T,renderer,scene,cam){
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:4});
 const size=3072,shadow=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size)});
 const light=new T.OrthographicCamera(-449,449,414,-414,1,1500);
 light.position.set(-564,664,275);light.lookAt(0,90,0);light.updateMatrixWorld();
 const shadowVP=new T.Matrix4().multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse);
 const bloom=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
 const U={glowMap:{value:bloom.texture},eyeHeight:{value:0},shadowMapCity:{value:shadow.depthTexture},sunView:{value:shadowVP},clock:{value:0},night:{value:0},dawn:{value:0},mist:{value:1},viewport:{value:new T.Vector2()},
   skyRotation:{value:new T.Matrix3()},screen:{value:new T.Vector2()},picture:{value:target.texture},depth:{value:target.depthTexture}};
 const noise=`
 uniform float clock,night,dawn,mist;
 float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
 }
 float noise2(vec2 p){
  vec2 q=floor(p),d=fract(p);d=d*d*(3.-2.*d);
  return mix(mix(hash(q),hash(q+vec2(1,0)),d.x),mix(hash(q+vec2(0,1)),hash(q+1.),d.x),d.y);
 }
 float fbm(vec2 p){return noise2(p)*.5+noise2(p*2.14)*.27+noise2(p*4.3)*.15+noise2(p*9.1)*.08;}
 vec3 tone(vec3 normal,vec3 morning,vec3 moon){return mix(mix(normal,morning,dawn),moon,night);}
 vec3 haze(){return tone(vec3(1.,.854,.694),vec3(.755,.902,.914),vec3(.177,.293,.427));}
 vec3 fogBank(){return tone(vec3(1.,.896,.762),vec3(.94,.987,1.),vec3(.255,.389,.56));}
 `;
 const surface=new T.ShaderMaterial({uniforms:U,vertexShader:`
  uniform mat4 sunView;
  attribute vec4 pigment;
  varying vec4 dye;
  varying vec3 p,n,shadowPos;
  void main(){
   float i=mod(pigment.a,8.);
   vec3 axis=i<2.?vec3(1,0,0):i<4.?vec3(0,1,0):vec3(0,0,1);
   n=mat3(modelMatrix)*axis*(mod(i,2.)*2.-1.);
   dye=vec4(pigment.rgb/255.,floor(pigment.a/8.));
   p=(modelMatrix*vec4(position,1.)).xyz;
   shadowPos=(sunView*vec4(p+n*.38,1.)).xyz*.5+.5;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,fragmentShader:noise+`
  varying vec3 p,n,shadowPos;
  varying vec4 dye;
  uniform sampler2D shadowMapCity;
  float shade(){
   float s=0.;
   for(int i=0;i<4;i++){
    vec2 offset=vec2(mod(float(i),2.),floor(float(i)/2.))-.5;
    s+=step(shadowPos.z-.00009,texture2D(shadowMapCity,shadowPos.xy+offset/3072.).r);
   }
   return s*.25;
  }
  void main(){
   float d=length(p-cameraPosition);
   float facing=max(0.,dot(normalize(n),normalize(vec3(-564.,574.,275.))));
   float sun=facing>0.?shade()*sqrt(facing):0.;
   vec3 base=dye.rgb;
   float nl=n.y*.14+n.z*.045-n.x*.04;
   vec3 ambient=tone(vec3(.51,.58,.69),vec3(.55,.64,.72),vec3(.144,.299,.50))+nl*(1.-night*.51);
   vec3 direct=tone(vec3(.81,.617,.37),vec3(.68,.599,.46),vec3(.246,.345,.46));
   vec3 block=floor(p-n*.015);
   float grain=hash(block.xz+block.y*vec2(.28,.61));
   vec3 c=base*(ambient+sun*direct)*(.946+.084*grain);
   if(dye.a>.5){
    if(dye.a<2.5){
     float k=hash(floor((block.xz+floor(block.y/5.)*7.)/4.));
     vec3 glow=dye.a<1.5?vec3(1.,.59+k*.26,.217):vec3(1.,.24,.045);
     c=mix(c,glow,(dye.a<1.5?.41+.22*k:.74)+night*.47);
    }else{
     float foam=fbm(vec2(p.x*.28,p.y*.048+clock*1.8));
     c=mix(vec3(.053,.511,.603),vec3(.894,.99,1.),smoothstep(.16,.829,foam))*(1.-night*.53);
    }
   }
   float h=clamp((142.-p.y)/170.,0.,1.);
   float f=1.-exp(-max(0.,d-165.)*(.00037+.00036*h)*(.8+mist*.2));
   c=mix(c,haze(),f);
   if(p.y<128.){
    float a=fbm(p.xz*.012+vec2(clock*.014,.05));
    float cloud=(1.-smoothstep(19.+a*26.,47.+a*61.,p.y))*mist;
    c=mix(c,mix(haze()*vec3(.73,.829,.915),fogBank(),a),cloud);
   }
   gl_FragColor=vec4(c,1.);
  }`});
 const quad=new T.PlaneGeometry(2,2),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
 function screen(fs){
  const s=new T.Scene();
  s.add(new T.Mesh(quad,new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:noise+fs})));return s
 }
 const sky=screen(`
 varying vec2 v;
 uniform mat3 skyRotation;
 uniform vec2 screen;
 void main(){
  vec3 ray=normalize(skyRotation*vec3((v-.5)*screen,-1.));
  float h=ray.y;
  vec3 sun=normalize(vec3(-.81,.084,-1.));
  float dist=length(ray-sun);
  vec3 high=tone(vec3(.156,.553,.716),vec3(.15,.555,.802),vec3(.012,.034,.145));
  vec3 c=mix(haze(),high,smoothstep(-.058,.238,h));
  vec2 q=ray.xz/(max(.0,h)+.09);
  float cloud=fbm(q*.88+clock*.004);
  c=mix(c,fogBank(),smoothstep(.46,.77,cloud)*.40);
  c+=tone(vec3(.69,.275,.096),vec3(.8,.84,.66),vec3(.27,.5,1.))*(.39*exp(-dist*5.)+.38*exp(-dist*15.));
  c=mix(c,vec3(1.,1.,.904),1.-smoothstep(.038,.040,dist));
  float star=hash(floor(ray.xy*960.));
  if(star>.9982)c+=night*vec3(.88)*smoothstep(.0,.25,h);
  vec2 q2=normalize(ray.xz);
  for(int i=0;i<4;i++){
   float k=float(i);
   vec2 a=q2*(6.+k*3.)+k*27.;
   float ridge=pow(fbm(a),2.)*(.36-k*.03)-.102-k*.042;
   float top=ridge-h;
   vec3 col=tone(vec3(.047,.337,.425),vec3(.133,.4,.455),vec3(.063,.129,.232));
   col=mix(haze(),col,.224+k*.149);
   col=mix(col,haze(),smoothstep(.006,.133,top)*.74);
   c=mix(c,col,smoothstep(-.002,.002,top));
  }
  vec2 coord=ray.xz*max(45.,cameraPosition.y-32.)/max(.014,-h)+cameraPosition.xz;
  float sea=fbm(coord*.009+clock*.013);
  vec3 clouds=mix(haze()*vec3(.71,.81,.9),fogBank(),smoothstep(.19,.78,sea));
  c=mix(c,clouds,smoothstep(.055,.32,-h+.034*sea)*(.72+.28*mist));
  gl_FragColor=vec4(c,1.);
 }`);
 const blur=screen(`
 varying vec2 v;
 uniform sampler2D picture;
 uniform vec2 viewport;
 void main(){
  vec3 g=vec3(0.);
  for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){
   vec3 b=texture2D(picture,v+vec2(float(x),float(y))*1.15/viewport).rgb;
   g+=vec3(1.,.55,.19)*smoothstep(.54,.93,b.r)*smoothstep(.12,.48,b.r-b.b);
  }
  gl_FragColor=vec4(g*.04,1.);
 }`);
 const post=screen(`
 varying vec2 v;
 uniform sampler2D picture,depth,glowMap;
 uniform float eyeHeight;
 uniform mat3 skyRotation;
 uniform vec2 screen,viewport;
 float z(vec2 p){return .7/(1.-texture2D(depth,p).r*(1.-.7/2600.));}
 vec3 P(vec2 p){float d=z(p);return vec3((p-.5)*screen*d,-d);}
 void main(){
  vec3 p=P(v),c=texture2D(picture,v).rgb;
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  float occ=0.,a=hash(gl_FragCoord.xy)*6.28;
  vec3 glow=vec3(0.);
  float height=eyeHeight+(skyRotation*p).y;
  for(int i=0;i<12;i++){
   float k=(float(i)+.7)/12.;a+=2.4;
   vec2 dir=vec2(cos(a),sin(a));
   if(p.z>-1220.){
    vec3 delta=P(v+dir*(.52+k*k*12.)/(-p.z*screen))-p;
    float d=length(delta);
    occ+=max(0.,dot(n,delta)-.14)/max(.1,d)*(1.-smoothstep(2.,15.,d));
   }
   if(night>.01)glow+=texture2D(glowMap,v+dir*(1.+k*k*17.)/viewport).rgb;
  }
  float clear=mix(1.,smoothstep(32.,89.,height),mist);
  c=c*(1.-min(.47,occ*.073)*clear)+glow*.215*night;
  c=(c-.45)*1.095+.45;
  c=mix(vec3(dot(c,vec3(.25,.66,.09))),c,1.127);
  c*=1.-.232*smoothstep(.33,.78,length(v-.5));
  gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)*.012,1.);
 }`);
 function bake(){
  const mat=new T.MeshBasicMaterial();scene.overrideMaterial=mat;
  renderer.setRenderTarget(shadow);renderer.clear();renderer.render(scene,light);
  renderer.setRenderTarget(null);scene.overrideMaterial=null;mat.dispose();renderer.autoClear=false
 }
 function draw(t){
  const w=renderer.domElement.width,h=renderer.domElement.height;
  target.setSize(w,h);U.eyeHeight.value=cam.position.y;
  cam.updateMatrixWorld();
  U.clock.value=t;U.viewport.value.set(w,h);
  const sy=Math.tan(cam.fov*Math.PI/360)*2;
  U.screen.value.set(cam.aspect*sy,sy);U.skyRotation.value.setFromMatrix4(cam.matrixWorld);
  renderer.setRenderTarget(target);renderer.clear();renderer.render(sky,ortho);renderer.render(scene,cam);
  if(U.night.value>.01){bloom.setSize(Math.ceil(w/5),Math.ceil(h/5));renderer.setRenderTarget(bloom);renderer.render(blur,ortho)}
  renderer.setRenderTarget(null);renderer.clear();renderer.render(post,ortho)
 }
 return {surface,U,draw,bake}
}
