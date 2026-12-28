'use strict';
function poolView(canvas){
 const T=THREE,renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.1,110);
 scene.background=new T.Color(0x090e13);
 const M=workshop(T,renderer,scene),model=billiardRoom(T,scene,M);
 scene.add(new T.HemisphereLight(0xfff1d7,0xb6d0d8,.65));
 for(let side of [-1,1]){
  const bulb=new T.PointLight(0xfff1d9,77,28,2);bulb.position.set(5.17*side,.58,7.45);scene.add(bulb)
 }
 const key=new T.DirectionalLight(0xffeacf,0.78);key.position.set(-2,-5,9);scene.add(key);
 const back=new T.PointLight(0xff6731,83,12);back.position.set(-2,10,4);scene.add(back);
 const teal=new T.PointLight(0x50ffe8,14,10);teal.position.set(4,5,2);scene.add(teal);
 const ghost=new T.Mesh(new T.RingGeometry(Pool.R-.019,Pool.R,56),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.94}));
 scene.add(ghost);
 const aim=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({color:0xfff8e8,dashSize:.18,gapSize:.083}));
 const out=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffcf72}));
 scene.add(aim,out);
 const stage=new T.Scene(),quadcam=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType});rt.samples=4;rt.depthTexture=new T.DepthTexture(1,1);
 const uniforms={pic:{value:rt.texture},depth:{value:rt.depthTexture},pixel:{value:new T.Vector2()},focus:{value:3.45},blur:{value:1}};
 stage.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,
  vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 q;uniform sampler2D pic,depth;uniform vec2 pixel;uniform float blur,focus;
  void main(){
   float z=11./(110.-109.9*texture2D(depth,q).r);
   float r=blur*min(.017,.035*abs(1.-focus/z));
   vec3 c=texture2D(pic,q).rgb;
   float weight=1.;
   if(r>.0006){
    float a=0.;
    for(int i=1;i<=36;i++){
     a+=2.39996;
     vec2 p=vec2(cos(a)*pixel.x/pixel.y,sin(a))*sqrt(float(i)/36.);
     vec3 color=texture2D(pic,q+p*r).rgb;
     float w=1.+min(dot(color,vec3(.23,.64,.13))*1.6,4.);
     c+=color*w;weight+=w;
    }
    c/=weight;
   }
   c*=.83; c*=1.-smoothstep(.16,.78,length(q-.5))*.68;
   c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
   c=pow(clamp(c,0.,1.),vec3(.48))*vec3(1.,1.012,1.03)+vec3(.004,.009,.017);
   float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   gl_FragColor=vec4(c+(noise-.5)*.018,1.);
  }`
 })));
 // The rails, lamps and cloth remain stationary while the balls move.
 const backdrop=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType});
 backdrop.samples=4;
 const room=scene.children.filter(o=>!o.isLight&&o!==model.cue&&o!==aim&&o!==out&&o!==ghost&&!model.balls.some(b=>o===b.o||o===b.ao||o===b.shade));
 const wall=scene.background;
 let w=0,h=0,portrait=false,hero=true,top=false,dirty=true;
 const high=renderer.capabilities.isWebGL2&&renderer.extensions.has('EXT_color_buffer_float');
 if(!high)renderer.toneMapping=T.ACESFilmicToneMapping;
 function resize(){
  if(!canvas.clientWidth||!canvas.clientHeight)return;
  w=canvas.clientWidth;h=canvas.clientHeight;portrait=w<h;
  renderer.setDrawingBufferSize(w,h,Math.min(2,Math.max(1.12,devicePixelRatio),Math.sqrt(2850000/(w*h))));rt.setSize(canvas.width,canvas.height);
  if(high)backdrop.setSize(canvas.width,canvas.height);
  uniforms.pixel.value.set(1/canvas.width,1/canvas.height);
  pose()
 }
 function pose(){
  dirty=true;
  const aspect=w/h;
  camera.clearViewOffset();camera.aspect=aspect;camera.up.set(0,0,1);
  if(hero){
   camera.fov=31;
   const k=portrait?1.74:1;
   camera.position.set(.74*k,-2.22*k,.85*k);
   camera.lookAt(0,0,.26);
   camera.setViewOffset(w,h,portrait?0:-w*.153,portrait?h*.229:-h*.04,w,h);
   uniforms.focus.value=camera.position.distanceTo(new T.Vector3(0,0,.265))-.22
  }else{
   camera.fov=27;
   const factor=portrait?Math.max(13.65/.74,7.49/aspect):Math.max(7.23/.762,13.45/aspect);
   const d=factor/Math.tan(Math.PI*camera.fov/360),angle=top?.0001:.293;
   camera.up.set(portrait?1:0,portrait?0:1,0);
   camera.position.set(portrait?-d*Math.sin(angle):0,portrait?0:-d*Math.sin(angle),d*Math.cos(angle));
   camera.lookAt(0,0,0);camera.setViewOffset(w,h,0,.016*h,w,h)
  }
  camera.updateProjectionMatrix();camera.updateMatrixWorld();uniforms.blur.value=hero?1:0
 }
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,0,1),-Pool.R);
 function point(x,y){
  ray.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),camera);
  return ray.ray.intersectPlane(plane,new T.Vector3())
 }
 const cover=Pool.make([[8,0,0],[3,.5,.56],[9,-.462,.51],[2,-.14,1.19],[12,.76,-.24],[5,.69,1.26],[7,1.48,.82],[1,-1.48,1.66],[0,-1.65,-1.6],[6,-.86,1.55],[14,.23,1.75],[10,1.06,1.85]]);
 function line(o,points){
  o.geometry.dispose();o.geometry=new T.BufferGeometry().setFromPoints(points.map(([x,y])=>new T.Vector3(x,y,Pool.R+.006)));o.computeLineDistances()
 }
 function draw(t,opts={}){
  let hit=null;
  const next=!t;
  if(hero!==next||top!==!!opts.top){hero=next;top=!!opts.top;pose()}
  const curr=hero?cover:t;
  for(const {o,ao,shade} of model.balls)o.visible=ao.visible=shade.visible=false;
  if(high&&dirty){
   scene.background=wall;
   for(const o of room)o.visible=true;
   model.cue.visible=aim.visible=out.visible=ghost.visible=false;
   if(!hero){
    renderer.setRenderTarget(backdrop);renderer.render(scene,camera);
    renderer.setRenderTarget(null);scene.background=backdrop.texture;
    for(const o of room)o.visible=false
   }
   dirty=false
  }
  for(const b of curr.balls){
   const sinking=b.gone&&curr.moving&&curr.elapsed-b.sunkAt<.143&&b.hole>=0;
   if(b.gone&&!sinking)continue;
   const item=model.balls[b.id],{o,ao,shade}=item;
   o.geometry=hero?model.macro:model.small;o.visible=ao.visible=shade.visible=true;
   o.scale.setScalar(1);o.position.set(b.x,b.y,Pool.R);
   if(sinking){
    ao.visible=shade.visible=false;
    const p=Pool.pockets[b.hole],s=Pool.clamp((curr.elapsed-b.sunkAt)/.143,0,1);
    o.position.set(b.x+(p.x-b.x)*s,b.y+(p.y-b.y)*s,Pool.R+.105-s*s*.19);
    o.scale.setScalar(1-s*s);continue
   }
   ao.position.set(b.x+.049,b.y+.06,.008);shade.position.set(b.x,b.y,.009);
   if(hero){
    item.ref=null;o.rotation.set(b.id===8?1.41:1.25,b.id===8?.16:.33*Math.sin(b.id),b.id===8?.27:.65*Math.cos(b.id*3),'ZXY')
   }else if(item.ref!==b){
    o.rotation.set(0,0,portrait?Math.PI*.5:0);item.ref=b;item.rx=b.rollX;item.ry=b.rollY
   }else{
    const dx=b.rollX-item.rx,dy=b.rollY-item.ry;
    if(dx||dy)o.rotateOnWorldAxis(new T.Vector3(-dy,dx,0).normalize(),Math.hypot(dx,dy)/Pool.R);
    item.rx=b.rollX;item.ry=b.rollY
   }
  }
  model.cue.visible=aim.visible=ghost.visible=out.visible=false;
  if(!hero&&!t.moving&&!opts.hide){
   const c=t.balls[0],a=opts.angle||0,pull=.399+(opts.pull||0);
   model.cue.visible=true;model.cue.rotation.set(0,.053,a,'ZYX');model.cue.position.set(c.x-Math.cos(a)*pull,c.y-Math.sin(a)*pull,Pool.R);
   const result=Pool.trace(t,a);hit=result.hit;
   line(aim,result.path);aim.visible=true;
   ghost.position.set(...result.path.at(-1),Pool.R+.007);ghost.visible=true;
   if(result.guide){line(out,result.guide);out.visible=true}
  }
  renderer.setRenderTarget(high?rt:null);renderer.render(scene,camera);
  if(high){renderer.setRenderTarget(null);renderer.render(stage,quadcam)}
  return hit
 }
 resize();
 return {draw,resize,point,stats:()=>({hero,portrait,webgl:renderer.capabilities.isWebGL2})}
}
