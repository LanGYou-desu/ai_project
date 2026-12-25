'use strict';
// Orthographic depth is linear in camera space. Estimate ambient shade at two radii.
function lens(T,renderer){
 const rt=new T.WebGLRenderTarget(1,1);rt.samples=4;rt.depthTexture=new T.DepthTexture(1,1);
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1),stage=new T.Scene();
 const uniforms={pic:{value:rt.texture},depth:{value:rt.depthTexture},scale:{value:new T.Vector2()}};
 const mat=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 varying vec2 v;uniform sampler2D pic,depth;uniform vec2 scale;
 float z(vec2 p){return texture2D(depth,p).r*109.9;}
 void main(){
  float d=z(v);vec3 p=vec3(v*scale,-d);
  vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
  float a=6.28*fract(dot(gl_FragCoord.xy,vec2(.769,.453)));
  float dark=0.;
  for(int i=0;i<18;i++){
   a+=2.39996;
   float t=(float(i)+1.)/18.;
   vec2 u=v+(.035+t*t*.55)*vec2(cos(a),sin(a))/scale;
   vec3 delta=vec3((u-v)*scale,d-z(u));
   float len=length(delta);
   dark+=max(0.,dot(normal,delta)-.012)/max(len,.01)*(1.-smoothstep(.15,.83,len));
  }
  vec3 c=texture2D(pic,v).rgb;
  c*=1.-min(.64,dark*.112);
  c=pow(max(c,vec3(.0)),vec3(.45))*vec3(1.04,1.024,1.01)+vec3(.008,.009,.025);
  float b=smoothstep(.36,.74,length(v-.5));
  c*=1.-b*.27;
  c=mix(vec3(dot(c,vec3(.21,.72,.07))),c,1.09);
  gl_FragColor=vec4(c,1.);
 }`
 });
 stage.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
 return (scene,cam)=>{
  if(!renderer.capabilities.isWebGL2){renderer.render(scene,cam);return}
  rt.setSize(renderer.domElement.width,renderer.domElement.height);
  uniforms.scale.value.set(cam.right-cam.left,cam.top-cam.bottom);
  renderer.setRenderTarget(rt);renderer.render(scene,cam);
  renderer.setRenderTarget(null);renderer.render(stage,camera)
 }
}
