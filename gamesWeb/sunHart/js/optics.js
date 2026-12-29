'use strict';
// In high quality the whole world is resolved in linear light before drawing the lantern and UI.
function Optics(T,renderer,camera){
 const supported=renderer.capabilities.isWebGL2&&renderer.extensions.has('EXT_color_buffer_float');
 if(!supported)return null;
 const hdr=new T.WebGLRenderTarget(1,1,{
  type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
  samples:Math.min(4,renderer.capabilities.maxSamples)
 });
 const glow=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
 const blur=glow.clone();
 const quad=new T.Mesh(new T.PlaneGeometry(2,2)),lens=new T.OrthographicCamera(-1,1,1,-1,0,2);
 quad.frustumCulled=false;
 const uniforms={
  colorTex:{value:hdr.texture},depthTex:{value:hdr.depthTexture},lightTex:{value:glow.texture},
  texel:{value:new T.Vector2()},stepUV:{value:new T.Vector2()},direction:{value:new T.Vector2()},
  limits:{value:new T.Vector2(camera.near,camera.far)},star:{value:new T.Vector3()},dusk:{value:0}
 };
 function pass(fragmentShader){
  return new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`varying vec2 v;
    uniform sampler2D colorTex,depthTex,lightTex;
    uniform vec2 texel,stepUV,limits,direction;
    uniform vec3 star;
    uniform float dusk;
    float luminance(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
    float depthAt(vec2 p){
     return (limits.x*limits.y)/(limits.y*(1.-texture2D(depthTex,p).r)+limits.x*texture2D(depthTex,p).r);
    }
   `+fragmentShader})
 }
 const extract=pass(`
  void main(){
   vec3 light=vec3(0.);
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 uv=v+vec2(float(x),float(y))*texel*1.64;
    vec3 c=texture2D(colorTex,uv).rgb;
    light+=min(c,vec3(5.))*smoothstep(.47,1.16,luminance(c));
   }
   vec2 delta=star.xy-v;
   float shafts=0.;
   if(star.z>0.){
    float r=length(delta*vec2(texel.y/texel.x,1.));
    float jitter=fract(sin(dot(gl_FragCoord.xy,vec2(12.31,78.246)))*4278.);
    for(int i=0;i<14;i++){
     vec2 p=v+delta*(float(i)+jitter)*.057;
     shafts+=smoothstep(160.,640.,depthAt(p))*(1.-float(i)*.057);
    }
    shafts*=.016*exp(-6.8*r)*star.z;
   }
   gl_FragColor=vec4(light/9.,shafts);
  }`);
 const diffuse=pass(`
  void main(){
   vec2 d=direction*stepUV;
   vec4 sum=texture2D(lightTex,v)*.16;
   for(int i=1;i<=5;i++){
    float n=float(i);
    sum+=(texture2D(lightTex,v+d*n)+texture2D(lightTex,v-d*n))*(.151-.022*n);
   }
   gl_FragColor=sum;
  }`);
 const compose=pass(`
  float contact(vec2 uv,float d){
   float a=d-depthAt(v+uv),b=d-depthAt(v-uv);
   float bias=.0065+.001*d;
   float horizon=max(0.,min(max(a,b),a+b)-bias);
   return smoothstep(.0,.09,horizon)*(1.-smoothstep(.24,1.55,horizon));
  }
  void main(){
   vec3 color=texture2D(colorTex,v).rgb;
   float d=depthAt(v);
   if(d<42.){
    float r=clamp(.17/(d*texel.y),2.,18.);
    vec2 delta=texel*r;
    float o=contact(delta*vec2(.31,.0),d)+contact(delta*vec2(.0,.31),d)
     +contact(delta*vec2(.62,.62),d)+contact(delta*vec2(.62,-.62),d)
     +contact(delta*vec2(1.24,.33),d)+contact(delta*vec2(-.33,1.24),d);
    color*=1.-o*.105*(1.-smoothstep(26.,42.,d));
   }
   vec4 halo=texture2D(lightTex,v);
   color+=halo.rgb*(.17+.32*dusk);
   color+=halo.a*mix(vec3(.88,.55,.23),vec3(.092,.28,.47),dusk);
   // Soft shoulder in the sunlit clouds. Cool shadows retain their blue light.
   float L=luminance(color);
   color=mix(vec3(L),color,1.065);
   color*=mix(vec3(.92,1.02,1.12),vec3(1.08,1.,.945),smoothstep(.035,.49,L));
   color=max(vec3(0.),color*1.11-.004);
   vec3 hi=max(color-.59,vec3(0.));
   color=min(vec3(.59),color)+.41*(1.-exp(-hi/.41));
   vec2 q=v-.5;
   color*=1.-.51*dot(q,q);
   gl_FragColor=vec4(color,1.);
   #include <colorspace_fragment>
   gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.;
  }`);
 const buffer=new T.Vector2();
 function resize(active){
  renderer.getDrawingBufferSize(buffer);
  const width=active?buffer.x:1,height=active?buffer.y:1;
  hdr.setSize(width,height);
  glow.setSize(Math.ceil(width/5),Math.ceil(height/5));
  blur.setSize(glow.width,glow.height);
  uniforms.texel.value.set(1/width,1/height);
  uniforms.stepUV.value.set(1/glow.width,1/glow.height)
 }
 function renderTo(out,material){
  quad.material=material;renderer.setRenderTarget(out);renderer.render(quad,lens)
 }
 function finish(position,dark){
  const star=uniforms.star.value.copy(position).project(camera);
  star.set(.5+.5*star.x,.5+.5*star.y,star.z<1?T.MathUtils.clamp(5.5-5*Math.max(Math.abs(star.x),Math.abs(star.y)),0,1):0);
  uniforms.dusk.value=dark;
  renderTo(glow,extract);
  uniforms.lightTex.value=glow.texture;uniforms.direction.value.set(1.12,0);renderTo(blur,diffuse);
  uniforms.lightTex.value=blur.texture;uniforms.direction.value.set(0,1.12);renderTo(glow,diffuse);
  uniforms.lightTex.value=glow.texture;renderTo(null,compose)
 }
 return {resize,finish,hdr}
}
