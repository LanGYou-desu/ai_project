'use strict';
function observatory(canvas){
 const T=THREE;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene();scene.background=new T.Color(0x141310);
 const camera=new T.PerspectiveCamera(38,1,.25,55);
 const M=atelier(T,renderer,scene),model=buildInstrument(T,scene,M);
 const key=new T.DirectionalLight(0xffe3b6,2.46);
 key.position.set(-4,4.1,7.5);key.castShadow=true;
 Object.assign(key.shadow.camera,{left:-6,right:6,bottom:-6,top:6,near:.1,far:23});key.shadow.camera.updateProjectionMatrix();
 const shadowSize=typeof matchMedia==='function'&&matchMedia('(max-width: 760px)').matches?1024:2048;
 key.shadow.mapSize.set(shadowSize,shadowSize);key.shadow.bias=-.00016;key.shadow.normalBias=.004;scene.add(key);
 const rim=new T.DirectionalLight(0x94d6ff,1.28);rim.position.set(-3,-2,2);scene.add(rim);
 scene.add(new T.HemisphereLight(0xffe0bf,0x7186b6,.48));
 const v=new T.Vector3(),plane=new T.Plane(new T.Vector3(0,0,1),0),ray=new T.Raycaster();
 let wake=0,night=false,dawn=false;
 const awaken=()=>wake=performance.now()+700;
 let az=-.12,tilt=.54,zoom=1,w=1,h=1,aspect=1,portrait=false,phase=0,dist=10.8,active=true,high=true,focus=false;
 function reset(top=false){awaken();az=0;tilt=top?.015:.54;zoom=1}
 function shift(){return focus||portrait?0:h<=530?.19:w<=1140?.155:.114}
 function lift(){return portrait&&!focus?.205:0}
 function pose(){
  const offset=shift();
  dist=(portrait?Math.max(focus?10.45:18.4,10.25/aspect):Math.max(10.45,(h<=530?15.2:w<=1140?13.8:12.9)/aspect))*zoom;
  const target=new T.Vector3(0,0,1.32);
  camera.position.set(dist*Math.sin(tilt)*Math.sin(az),-dist*Math.sin(tilt)*Math.cos(az),dist*Math.cos(tilt)).add(target);
  camera.up.set(-Math.sin(az)*Math.cos(tilt),Math.cos(az)*Math.cos(tilt),Math.sin(tilt));camera.lookAt(target);
  camera.setViewOffset(w,h,offset*w,lift()*h,w,h);camera.updateMatrixWorld();
 }
 const post=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType});
 target.depthTexture=new T.DepthTexture(1,1);target.samples=renderer.capabilities.isWebGL2?4:0;
 const uniforms={pic:{value:target.texture},zMap:{value:target.depthTexture},px:{value:new T.Vector2()},center:{value:new T.Vector2()},lens:{value:10},quality:{value:1}};
 const shader=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D pic,zMap;uniform vec2 px,center;uniform float lens,quality;varying vec2 q;
 void main(){
  float d=texture2D(zMap,q).x;
  float z=.25*55./(55.-54.75*d);
  vec2 off=q-center;
  // Horizon contact shading in view space. Skip distant samples and silhouettes.
  vec2 aspect=vec2(px.y/px.x,1.);
  vec3 pt=vec3(off*aspect*.68865*z,-z);
  vec3 norm=normalize(cross(dFdx(pt),dFdy(pt)));
  float ao=0.;
  if(quality>.5){
   float angle=fract(dot(gl_FragCoord.xy,vec2(.754877,.56984)))*6.283;
   for(int i=0;i<16;i++){
    float r=(float(i)+1.)/16.;
    vec2 u=q+vec2(cos(angle),sin(angle))*(.01+.22*r*r)/(.68865*z*aspect);
    float z2=.25*55./(55.-54.75*texture2D(zMap,u).x);
    vec3 v=vec3((u-center)*aspect*.68865*z2,-z2)-pt;
    float len=length(v);
    ao+=max(0.,dot(norm,v)-.003)/max(len,.001)*(1.-smoothstep(.07,.31,len));
    angle+=2.39996;
   }
  }
  float farField=smoothstep(.22,.49,length(off*vec2(px.y/px.x,1.)));
  float blur=quality*min(6.,farField*abs(z-lens)*1.4);
  vec3 col=texture2D(pic,q).rgb;
  if(blur>.32){
   float a=0.;
   for(int i=1;i<=16;i++){
    a+=2.39996;vec2 p=vec2(cos(a),sin(a))*sqrt(float(i)*.0625);
    col+=texture2D(pic,q+p*blur*px).rgb;
   }
   col/=17.;
  }
  vec2 v=q-.5;
  col*=1.-clamp(ao*.112,0.,.58);
  col*=1.-.74*smoothstep(.16,.72,length(v*vec2(1.06,1.)));
  col*=1.04;
  col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);
  col=pow(clamp(col,0.,1.),vec3(.48));
  col=col*vec3(1.02,1.,.982)+vec3(.004,.008,.017);
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  gl_FragColor=vec4(col+(noise-.5)*.016,1.);
 }`});
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
 let finalPass=true;
 function resize(){
  if(!canvas.clientWidth||!canvas.clientHeight)return;
  w=canvas.clientWidth;h=canvas.clientHeight;aspect=w/h;portrait=aspect<1.1;
  const ratio=Math.min(devicePixelRatio,high?1.7:1,Math.sqrt((high?3000000:1100000)/(w*h)));
  renderer.setDrawingBufferSize(w,h,ratio);
  const x=canvas.width,y=canvas.height;
  target.setSize(x,y);
  uniforms.px.value.set(1/x,1/y);pose()
 }
 function local(x,y,height){
  plane.constant=-height;ray.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),camera);ray.ray.intersectPlane(plane,v);return v.clone()
 }
 function orbit(dx,dy){awaken();az-=dx*.006;tilt=T.MathUtils.clamp(tilt+dy*.005,.012,1.12);pose()}
 function scale(f){awaken();zoom=T.MathUtils.clamp(zoom*f,.48,1.32);pose()}
 let last=0,locked=false;
 function frame(t){
  if(!active||document.hidden)return;
  const dt=Math.max(0,Math.min(.1,(t-last)/1000));last=t;
  const wasLocked=locked;
  locked=model.tick(t*.001,dt);pose();
  key.intensity=night?1.04:dawn?3.36:2.46;
  key.color.setHex(night?0x799fff:dawn?0xffcd94:0xffe3b6);
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=locked||wasLocked||t<wake||last===0;
  uniforms.lens.value=dist;
  uniforms.center.value.set(.5-shift(),.5+lift());
  uniforms.quality.value=high?1:0;
  renderer.setRenderTarget(finalPass?target:null);renderer.render(scene,camera);
  if(finalPass){renderer.setRenderTarget(null);renderer.render(post,ortho)}
 }
 if(!renderer.capabilities.isWebGL2||!renderer.extensions.has('EXT_color_buffer_float')){
  finalPass=false;renderer.toneMapping=T.ACESFilmicToneMapping
 }
 resize();window.addEventListener('resize',resize);
 function draw(t){
  const fps=locked||t<wake?(high?60:35):15;
  if(t-last>=1000/fps-1)frame(t);requestAnimationFrame(draw)
 }
 requestAnimationFrame(draw);
 return {model,orbit,reset,local,scale,frame,resize,get locked(){return locked},get stats(){let vertices=0,objects=0;scene.traverse(o=>{if(o.geometry&&o.isMesh){objects++;vertices+=(o.geometry.index?.count||o.geometry.attributes.position.count)*(o.count||1)}});return {objects,triangles:Math.round(vertices/3)}},
  quality(v){high=v;resize()},focus(v){focus=v;pose()},sync(s,instant){awaken();night=s.end===1;dawn=s.end===0;phase=s.chapter;model.sync(s,instant);if(instant)frame(performance.now())}}
}
