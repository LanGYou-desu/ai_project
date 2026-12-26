// Pigments are authored in display space. A single static sun pass gives soft contact shadows.
const palettes=[
// zenith, horizon, bottom, mist, extinction distance, deep falloff, shadow strength
[0x65b4cc,0xffebc6,0x111c36,0xfff4de,310,65,.46],
[0x82cabe,0xfff6c3,0x0a484a,0xe7ffe8,119,72,.43],
[0x251934,0xb28099,0x281d38,0xffaba9,89,59,.39],
[0xe8b496,0xe3b390,0xd9e1dd,0xffe5c5,93,112,.44],
[0x65adc3,0xd5f4f1,0x559493,0xedfff2,117,80,.39],
[0x111329,0x48547b,0x081031,0xb6c4ff,142,66,.54],
[0xf9c662,0xffeda2,0x8b4236,0xffe69b,124,88,.41],
[0x30283f,0xe3a2a0,0xfffddc,0xffe1d8,122,87,.39],
[0x1d2527,0x1e2727,0x10171a,0xeeeeee,420,400,.28],
[0x486877,0xf0c091,0xfde7b5,0xffefda,108,62,.46]];
const shaderCommon=`
varying vec3 wp;
uniform sampler2D grain;
uniform vec3 origin;
uniform float unit;
#define localEye ((cameraPosition-origin)/unit)
uniform float time,layer,reach,base,shade;
uniform vec3 sky,horizon,deep,mistColor,sun;
float noise2(vec2 p){return texture2D(grain,p/256.).r;}
float fbm(vec2 p){
 return .52*noise2(p)+.25*noise2(p*2.17)+.155*noise2(p*4.36)+.075*noise2(p*9.8);
}
float paper(){return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;}
vec3 misted(vec3 color,vec3 p){
  if(layer==8.)return color;
  float d=distance(localEye,p)/reach;
  float f=smoothstep(.14,1.65,d);
  vec3 air=mix(horizon,sky,smoothstep(-.06,.62,normalize(p-localEye).y));
  float abyss=smoothstep(.01,1.,-p.y/base);
  color=mix(color,air,f*.94);
  color=mix(color,deep,abyss);
  return color;
}
`;
const solidVS=`
attribute vec4 pigment;
uniform vec3 origin;uniform float unit;
varying vec4 paint; varying vec3 wp,smoothed;
void main(){
 paint=pigment;
 smoothed=mat3(modelMatrix)*normal;
 vec4 p=vec4(position,1.);
 #ifdef USE_INSTANCING
 smoothed=mat3(instanceMatrix)*smoothed;
 p=instanceMatrix*p;
 #endif
 vec4 q=modelMatrix*p;wp=(q.xyz-origin)/unit;
 gl_Position=projectionMatrix*viewMatrix*q;
}`;
const solidFS=shaderCommon+`
varying vec4 paint;varying vec3 smoothed;
uniform mat4 sunMatrix;
uniform sampler2D sunDepth;
uniform float texel;
float visibility(vec3 norm){
 vec3 c=(sunMatrix*vec4(wp+norm*.075,1.)).xyz*.5+.5;
 if(any(greaterThan(abs(c-.5),vec3(.499))))return 1.;
 float v=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   float z=textureLod(sunDepth,c.xy+vec2(float(i),float(j))*texel,0.).x;
   v+=step(c.z-.00042,z);
 }
 return v/9.;
}
void main(){
 vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
 vec3 eye=normalize(localEye-wp);
 vec3 c=paint.rgb;
 int k=int(paint.a+.5);
 vec2 pos=wp.xz+wp.y*vec2(.58,1.03);
 float fleck=fbm(pos*2.);
 float wash=fbm(pos*.27);
 if((k==1||k==2||k==6)&&length(smoothed)>.001){
   vec3 sn=normalize(smoothed);
   if(dot(sn,n)<0.)sn=-sn;
   n=normalize(mix(n,sn,k==1?.59:.88));
 }
 float v=visibility(n);
 float ndl=dot(sun,n);
 float diff=smoothstep(-.15,.15,ndl)*(.23+.77*max(0.,ndl));
 float lit=diff*(.18+.82*v);
 float hemi=.5+.5*n.y;
 float intensity=1.-shade+.16*hemi+.43*lit-.13*(1.-v);
 c*=mix(vec3(.78,.87,1.02),vec3(1.12,1.024,.92),lit)*intensity;
 if(layer==2.||layer==5.||layer==7.)c*=vec3(.87,.91,1.08);
 if(k==1){
   vec2 cliff=vec2(wp.x+wp.z*.73,wp.y*.3);
   float rock=fbm(cliff*.75+wash*.26);
   c*=.73+wash*.28+fleck*.18+.18*rock;
   c+=.029*floor(6.*rock-2.5);
   float strata=fbm(vec2((wp.x+wp.z*.77)*5.,wp.y*.66)+wash);
   c+=.074*(strata-.5)+.045*smoothstep(.64,.67,strata);
   c*=1.-.13*smoothstep(.9,.995,cos(wp.y*2.3+strata*14.+wash*17.));
   if(layer==10.||layer==13.)c+=vec3(.05,.14,.022)*smoothstep(.53,.68,wash+.26*(fleck-.5));
   if(layer==0.||layer==1.)c=mix(c,c*vec3(.68,1.04,.57),smoothstep(.55,.72,wash+n.y*.09));
 }else if(k==2){
   c*=.71+.34*wash+.3*fleck;
   c+=vec3(.19,.18,.035)*smoothstep(.52,.7,fleck)*hemi;
   c+=.087*smoothstep(.64,.69,fbm(pos*8.7));
 }else if(k==3){
   vec2 p=wp.xz*vec2(.52,2.7);
   float w=fbm(p+vec2(time*.3,time*.6)+fbm(p*.3-time*.4)*2.);
   c=mix(paint.rgb*.72,horizon,.06+.56*pow(1.-abs(eye.y),3.)+.17*w);
   c*=.75+.27*v;
   c+=vec3(.49,.54,.53)*smoothstep(.62,.73,w);
 }else if(k==4||k==7){
   float y=wp.y*(k==4?1.:-1.)+time*9.;
   float runoff=fbm(vec2((wp.x+wp.z)*4.,y*.35));
   c=paint.rgb*(.63+.62*runoff);
 }else if(k==5)c=paint.rgb*1.14;
 else if(k==6)c+=pow(1.-abs(dot(n,eye)),2.)*vec3(.21,.45,.59);
 else c*=.9+.2*fleck;
 if(layer==1.||layer==4.||layer==6.||layer==10.||layer==13.||layer==17.){
   float shaft=fbm((wp.xz-wp.y*sun.xz/sun.y)*vec2(.3,.065)+time*.013);
   c+=vec3(1.,.92,.58)*smoothstep(.52,.78,shaft)*.2;
 }
 if(layer==13.)c*=vec3(.76,1.16,.9);
 if(layer==11.)c+=vec3(.14,.1,.089)*smoothstep(.81,.94,.5+.5*sin(fleck*8.+wash*55.+wp.y*3.));
 if(layer==0.)c=mix(c,c*vec3(.5,.73,.96),smoothstep(0.,29.,-wp.y));
 if(layer==5.){
   float r=length(wp.xz);
   if(k==3&&r<9.)c=vec3(.43,.33,.72)*(.68+.6*fleck)+.11*sin(r*5.+atan(wp.x,wp.z)*3.+time);
   if(k!=5)c+=vec3(.49,.42,.86)*exp(-.051*r)*(.28+.72*hemi);
   if(wp.y>24.&&r<30.)c+=vec3(.25,.14,.62)*exp(-abs(wp.y-26.)*.55);
 }
 if(layer==7.){
   float tide=smoothstep(-5.,72.,-wp.y);
   c+=vec3(1.,.73,.52)*(.15+.51*tide)*(.34+.66*max(0.,-n.y));
   c+=vec3(.16,.08,.06)*smoothstep(.79,.98,.5+.5*cos(wash*54.+wp.y*1.8));
 }
 if(layer==19.){
   float glow=1.-smoothstep(-25.,6.,wp.z);
   c+=vec3(.78,.71,.57)*glow*glow;
   c+=.10*smoothstep(.88,.99,cos(wash*35.+wp.z*1.4+fleck*5.));
 }
 c=misted(c,wp);
 if(layer==5.){
   vec3 ray=normalize(wp-localEye);
   float t=clamp(dot(-localEye.xz,ray.xz)/max(.001,dot(ray.xz,ray.xz)),0.,length(wp-localEye));
   vec3 q=localEye+t*ray;
   c+=vec3(.58,.41,1.)*exp(-length(q.xz)*.68)*smoothstep(1.,5.,q.y)*(1.-smoothstep(26.,28.,q.y));
 }
 gl_FragColor=vec4(c+.027*paper(),1.);
}`;
const skyFS=shaderCommon+`
void main(){
 vec3 ray=normalize(wp-localEye);
 vec3 c=mix(horizon,sky,smoothstep(-.04,.46,ray.y));
 float cloud=fbm(ray.xz*3./(abs(ray.y)+.1)+time*.019);
 c=mix(c,mistColor,.33*smoothstep(.42,.68,cloud));
 c=mix(c,deep,smoothstep(.0,.29,-ray.y));
 if(layer==0.){
    float bank=fbm(ray.xz*2.65/(max(.04,ray.y)+.026)+time*.007)+.32*fbm(ray.xz*3./(max(.03,ray.y)+.02));
    c=mix(vec3(.32,.68,.88)+.38*exp(-6.*max(0.,ray.y)),vec3(1.,.95,.84),smoothstep(.64,.805,bank));
    vec3 ocean=mix(vec3(.23,.52,.67),vec3(.8,.92,.9),smoothstep(-.25,.0,ray.y));
    ocean+=.12*fbm(ray.xz*vec2(7.,140.)+time*.06);
    c=mix(ocean,c,smoothstep(-.06,.03,ray.y));
    vec3 p=localEye+ray*((-65.-localEye.y)/min(ray.y,-.001));
    if(ray.y<0.&&length(p.xz)<80.)c=deep;
  }
 if(layer==8.)c=sky+vec3(.095,.092,.066)*max(0.,-ray.z)*max(0.,1.-1.25*length(ray.xy));
 gl_FragColor=vec4(c+paper()*.026,1.);
}`;
const fogVS=`
attribute vec4 veil;
varying vec3 wp,st;
uniform float time;
void main(){
 wp=position;
 st=vec3(uv,veil.z);
 vec4 mv=modelViewMatrix*vec4(position,1.);
 mv.xy+=(uv-.5)*veil.xy*length(modelMatrix[0].xyz);
 mv.x+=sin(veil.w+time*.13)*2.;
 st.x+=veil.w;
 gl_Position=projectionMatrix*mv;
}`;
const fogFS=shaderCommon+`
varying vec3 st;
void main(){
 vec2 p=vec2(fract(st.x),st.y);
 float f=fbm(st.xy*vec2(6.,3.)-vec2(time*.12,0.));
 float a=(1.-smoothstep(.15,.54,length(p-.5)+.38*(f-.5)))*smoothstep(.25,.67,f)*st.z;
 gl_FragColor=vec4(mix(mistColor,deep,smoothstep(.0,base,-wp.y)*.82),a*smoothstep(2.,19.,distance(localEye,wp)));
}`;
function fogGeometry(haze){
  const geo=new T.BufferGeometry(),p=[],uv=[],data=[],idx=[];
  for(let [q,w,h,a,t] of haze){
    let i=p.length/3;
    for(let [x,y] of [[0,0],[0,1],[1,1],[1,0]]){
      p.push(...q.toArray());uv.push(x,y);data.push(w,h,a,floor(t));
    }
    idx.push(i,i+1,i+2,i+2,i+3,i);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('veil',new T.Float32BufferAttribute(data,4));
  geo.setIndex(idx);return geo;
}
palettes.push(
 [0x629595,0xfff9c8,0x153b2d,0xd1f6a2,83,62,.46],
 [0x68869d,0xffebd9,0x895c79,0xffecde,74,61,.36],
 [0x131628,0x9faccc,0x0a1638,0xcbe5ff,126,67,.54],
 [0x387662,0x8dcd69,0x073736,0x9be869,48,47,.47],
 [0x93cddd,0xffedb9,0x183939,0xfaded3,96,75,.48],
 [0x6d96a6,0xffebba,0x3f6358,0xe6efdd,103,68,.39],
 [0x183e39,0x51a792,0x254f44,0x7bdcca,64,43,.46],
 [0x97cdcb,0xe9fbff,0x559493,0xe4ffff,103,78,.41]);
palettes.push([0x8e493b,0xffd293,0x633944,0xf7d998,52,51,.33]);
palettes.push([0xfff1de,0xfffff5,0xffebcd,0xffe3ca,87,76,.3]);
