'use strict';
function makeOcean(T,scene){
 const n=512,bytes=new Uint8Array(n*n*4),span=23;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=((i+.5)/n-.5)*span,z=((j+.5)/n-.5)*span;
  let r=100;
  for(const s of Haven.sites){
   const a=Math.abs(s.x-x),b=Math.abs(s.z-z);
   r=Math.min(r,Math.max(a,.5*a+.866025*b)-Haven.size*.866)
  }
  const idx=4*(i+n*j);bytes[idx]=Math.min(255,Math.max(0,(r+.5)*70));bytes[idx+3]=255
 }
 const depth=new T.DataTexture(bytes,n,n);depth.magFilter=depth.minFilter=T.LinearFilter;depth.needsUpdate=true;
 const uniforms={time:{value:0},depth:{value:depth},dusk:{value:0},storm:{value:0}};
 const mat=new T.ShaderMaterial({uniforms,
 vertexShader:'varying vec2 st;void main(){vec4 p=modelMatrix*vec4(position,1.);st=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}',
 fragmentShader:`
 uniform sampler2D depth;
 uniform float time,dusk,storm;
 varying vec2 st;
 float h(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
 }
 void main(){
  vec2 a=st;
  float t=time*(1.+storm);
  float large=noise(a*.24+t*.025);
  float small=noise(a*2.+vec2(.29*t,.14*t));
  vec2 uv=a/23.+.5;
  float d=texture2D(depth,uv).r*3.64285-.5;
  d+=.22*(small-.5)+.07*sin(a.x*7.+a.y*9.+t*2.);
  float coast=1.-smoothstep(-.05,2.7,d);
  float clouds=noise(a*.123-t*.012);
  float deep=smoothstep(5.,18.,length(a)+large*3.);
  vec3 c=mix(vec3(.048,.654,.70),vec3(.028,.366,.551),deep);
  c=mix(c,vec3(.18,.825,.764),coast*.84);
  c+=.064*(large-.5)+.05*(small-.5)+.09*(clouds-.5);
  float caustic=noise(a*vec2(1.7,3.)+small*.55+t*.17);
  c+=coast*.068*smoothstep(.71,.84,caustic);
  float wave=.55+.26*sin(t*1.33+large*12.);
  float band=(1.-smoothstep(.014,.059,abs(d-wave)))*smoothstep(.32,.66,small);
  float foam=(1.-smoothstep(.14,.46,d))*(.68+.35*small)+band*.58;
  float g=noise(a*vec2(2.8,11.)+small*1.5+vec2(t*.38,-t));
  float spark=smoothstep(.874,.988,g)*(.42+.58*small);
  c+=spark*.64;
  float edge=abs(d-(.64+.19*sin(t*.9+small*1.5)));
  c+=.14*(1.-smoothstep(.024,.11,edge))*small;
  c=mix(c,vec3(.86,1.,.97),clamp(foam,0.,1.));
  c=mix(c,c*vec3(.79,.81,.95)+vec3(.02,.025,.035),storm);
  c=mix(c,c*vec3(.37,.33,.56)+vec3(.042,.043,.115),dusk);
  gl_FragColor=vec4(pow(max(c,vec3(.0)),vec3(2.2)),1.);
 }`
 });
 const sea=new T.Mesh(new T.PlaneGeometry(170,170),mat);sea.rotation.x=-Math.PI/2;scene.add(sea);
 return uniforms
}
