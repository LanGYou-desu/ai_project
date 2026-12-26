'use strict';
// Lighting is evaluated in corridor coordinates for both the main and mirrored passes.
const shading = {
vertexShader:`
attribute vec3 tint;
attribute float surface;
varying vec3 p, n, dye;
varying vec2 st;
varying float kind;
uniform float flip;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  p=w.xyz; p.y*=flip;
  n=mat3(modelMatrix)*normal; n.y*=flip;
  st=uv; dye=tint; kind=surface;
  gl_Position=projectionMatrix*viewMatrix*w;
}`,
fragmentShader:`
varying vec3 p, n, dye;
varying vec2 st;
varying float kind;
uniform float time, flip, lightOn, alarm, exposure, panic;
uniform bool reflections;
uniform vec2 res, tubes;
uniform vec3 beam;
uniform sampler2D atlas, signs, mirrorMap;
float hash(vec2 a){
  vec3 h=fract(a.xyx*.1031);
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
float noise(vec2 a){
  vec2 b=floor(a),f=fract(a); f=f*f*(3.-2.*f);
  return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),
             mix(hash(b+vec2(0,1)),hash(b+1.),f.x),f.y);
}
vec3 tex(vec2 uv, vec2 cell){
  return texture2D(atlas,cell*.5+.004+.492*uv).rgb;
}
float pool(float x){return 1./(1.+x*x);}
float strip(float a,float w){return 1.-smoothstep(w,w+.045,abs(a));}
vec3 windowLight(vec2 uv, vec3 viewDir){
  // Rain runs on the outside of the glass, with the opposite block several metres behind it.
  vec2 k=uv*vec2(150.,4.);
  float r=hash(vec2(floor(k.x),0.));
  k.y+=time*(.35+2.*r);
  float rain=pow(noise(k),6.);
  float wet=noise(uv*vec2(87.,17.))+.45*noise(uv*271.);
  vec2 q=uv-viewDir.zy*5.+rain*.035;
  vec2 win=q*vec2(.51,.34);
  float mask=step(.35,fract(win.x))*step(.43,fract(win.y));
  float val=hash(floor(win));
  vec3 sky=vec3(.4,.64,.68)*(.36+.55*noise(uv*.46)+.4*wet+rain);
  sky*=.84+.16*mask;
  sky+=vec3(.37,.24,.13)*step(.94,val)*mask*(.2+wet);
  return sky*(.38+.62*smoothstep(.0,.24,min(p.y-.89,2.8-p.y)))*(.56+.48*noise(uv*.79));
}
void main(){
  float typeId=floor(kind+.5);
  vec3 v=cameraPosition-p;
  float d=length(v); v/=d;
  vec3 N=normalize(n);
  float face=max(.0,dot(v,N));
  vec3 base=dye;
  float ao=1.;
  vec2 a=p.xz;
  if(typeId==1.){
    base*=tex(vec2(fract(st.x),st.y),vec2(0,1));
  }else if(typeId==2.){
    base*=tex(fract(st),vec2(1,1));
  }else if(typeId==3.){
    base*=tex(fract(st),vec2(0,0));
  }else if(typeId==4.){
    base*=tex(fract(st),vec2(1,0));
  }else if(typeId==5.||typeId==8.){
    base*=texture2D(signs,st).rgb;
  }
  float z=p.z;
  float dz=mod(z+6.8,7.)-3.5;
  // Only the middle fixture is faulty. Keep the fill from the other lights
  // steady and feather the direct contribution towards the adjacent bays.
  float middle=1.-smoothstep(.65,3.5,abs(z+10.3));
  float outputLevel=(tubes.x+tubes.y)*.5;
  float illumination=mix(1.,outputLevel,.43*middle);
  vec3 ld=vec3(-p.x,2.84-p.y,-dz);
  float lamp=pool(length(ld)*.98)*illumination*(.41+max(.0,dot(normalize(ld),N))*1.95);
  vec3 color=mix(vec3(.72,1.,.94),vec3(1.5,.115,.052),alarm);
  vec3 irradiance=vec3(.072,.092,.106)+color*lamp*1.62;
  float windowX=mod(z+.45*p.x+.032,3.);
  float shade=1.-.64*strip(windowX-1.5,.124)-.34*strip(mod(windowX,.75)-.375,.032);
  float band=smoothstep(.1,.42,p.y-p.x*.52)*(1.-smoothstep(1.75,2.8,p.y-p.x*.52));
  irradiance+=vec3(.38,.63,.77)*(.09+band*.62*shade)*max(.0,dot(N,normalize(vec3(1.,.7,.4))))*(1.-.78*alarm)*(.3+.7*pool(dz*.65));
  // Area occlusion near corners, door frames, pipes and furniture.
  float edge=min(1.56-abs(p.x),min(-z,21.+z));
  if(abs(N.y)>.8) ao*=.45+.55*smoothstep(.0,.52,edge);
  if(abs(N.y)<.8) ao*=.42+.58*smoothstep(0.,.47,min(p.y,3.-p.y));
  if(typeId==1. && p.x<0.){
    float frame=abs(mod(z+5.7,4.8)-2.4);
    ao*=.45+.55*smoothstep(.54,.82,max(frame,p.y-1.81));
    ao*=1.-.53*strip(p.y-2.68,.07);
  }
  if(typeId==2.){
    ao*=1.-.75*pool(length((a-vec2(.86,-9.9))*vec2(2.7,2.7)));
    ao*=1.-.78*pool(length((a-vec2(-1.1,-11.7))*vec2(3.4,3.1)));
  }
  float aim=length(v+beam);
  float spot=lightOn*(1.-smoothstep(.09,.46,aim)+.11*strip(aim-.34,.006)+.16*pool(aim*2.5));
  float torch=spot*(.26+.74*face)*1.14*pool(d*.25);
  vec3 rgb=base*ao*(irradiance+torch*vec3(1.,.95,.81));
  if(typeId==4.||typeId==9.){
    float spec=pow(max(0.,dot(N,normalize(v+normalize(ld)))),18.);
    rgb+=color*spec*.28*mix(1.,outputLevel,middle)+vec3(.3,.4,.43)*torch*pow(face,16.)*.52;
  }
  if(typeId==6.) rgb=windowLight(p.zy,v)*(1.-.74*alarm)+vec3(.22)*torch*pow(face,27.);
  if(typeId==7.){
    float tube=z< -10.3?tubes.x:tubes.y;
    rgb=dye*color*1.56*mix(1.,tube,middle);
  }
  if(typeId==8.) rgb=base*1.16;
  if(typeId==2. && reflections){
    vec2 uv=gl_FragCoord.xy/res;
    float grit=noise(a*vec2(70.,46.))-.5;
    float wet=noise(a*2.5)+grit*.29;
    float ripples=sin(length(a-vec2(1.,-7.))*36.-time*4.);
    uv+=vec2(grit,noise(a*99.)-.5)*(.024-.016*wet)+.002*ripples;
    vec3 refl=texture2D(mirrorMap,uv).rgb;
    refl=(refl*2.+texture2D(mirrorMap,uv+vec2(.004,.009)).rgb+
          texture2D(mirrorMap,uv-vec2(.004,.009)).rgb)*.25;
    float fresnel=pow(1.-face,3.);
    rgb=mix(rgb,refl,(.14+.51*fresnel+.28*smoothstep(.33,.62,wet))*smoothstep(.04,.27,base.g));
  }
  float fog=1.-exp(-.026*d);
  rgb=mix(rgb,mix(vec3(.117,.233,.25),vec3(.35,.033,.015),alarm),fog);
  // A little light scatter around the fluorescent tubes.
  for(int i=0;i<3;i++){
    vec3 L=vec3(0.,2.83,-3.3-7.*float(i))-cameraPosition;
    float h=length(normalize(L)+v);
    rgb+=color*.26*pool(h*12.)*smoothstep(length(L)-.38,length(L)+.8,d)*(i==1?outputLevel:1.);
  }
  if(flip>0.){
    vec2 uv=gl_FragCoord.xy/res-.5;
    rgb*=exposure*(1.01-dot(uv,uv)*1.44);
    rgb*=1.-.42*panic;
    rgb+=panic*vec3(.6,.012,.0)*dot(uv,uv);
    rgb+=.039*(hash(gl_FragCoord.xy+fract(time)*174.)-.5);
  }
  gl_FragColor=vec4(rgb,1.);
}`
};
