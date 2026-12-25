'use strict';
function createSky(T,scene,id,dust){
 const palettes=[
  ['15263f','cb795f','ffe2b7','edaa7c','ffd59e','483036'],
  ['0e334e','87afb8','ffe9c7','d9af8a','fff4dc','363644'],
  ['291f30','b75b38','ffb169','d68656','ffb46d','502927'],
  ['090e2b','586b98','e5ccdb','a797b0','b5deff','242c4d'],
  ['28162d','bf4d4d','ffbe72','f8835c','ffa67c','4c243e'],
  ['030c20','283e72','faa178','bd7c75','ffa57a','1d233f']
 ];
 const colors=palettes[id].map(h=>new T.Vector3(...h.match(/../g).map(s=>parseInt(s,16)/255)));
 const [top,low,horizon,haze,sun,shade]=colors;
 const uniforms={tex:{value:dust},top:{value:top},low:{value:low},horizon:{value:horizon},sun:{value:sun},shade:{value:shade},phase:{value:id}};
 const sky=new T.Mesh(new T.SphereGeometry(2900,48,32),new T.ShaderMaterial({
  uniforms,side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
  varying vec3 ray;
  uniform vec3 top,low,horizon,sun,shade;
  uniform sampler2D tex;
  uniform float phase;
  float field(vec2 p){return texture2D(tex,p).r;}
  float star(vec2 p){
   vec2 a=floor(p);
   float h=fract(sin(dot(a,vec2(52.51,94.07)))*3145.72);
   return smoothstep(.995,1.,h)*(1.-smoothstep(.02,.31,length(fract(p)-.5)));
  }
  void main(){
   vec3 d=normalize(ray);
   vec2 uv=d.xy/max(.01,-d.z);
   float h=max(d.y,0.);
   vec3 col=mix(horizon,low,smoothstep(-.025,.22,h));
   col=mix(col,top,1.-exp(-3.75*h));
   col+=star(uv*127.)*smoothstep(.04,.59,h)*.85;
   vec3 center=normalize(vec3(.365-.047*phase,.272,-1.));
   vec3 normal=normalize(vec3(-.31,1.,.235));
   vec3 light=normalize(vec3(.94,.43,-.12));
   float radius=.207;
   float t=dot(d,center);
   float q=radius*radius-1.+t*t;
   float front=2.;
   if(q>0.&&t>0.){
    front=t-sqrt(q);
    vec3 n=(front*d-center)/radius;
    float ht=dot(n,normal);
    float b=ht*.36+.008*field(n.xy*.42)+.005*field(n.xy*.133);
    float bands=field(vec2(.03,b))*.50+field(vec2(.06,b*3.))*.35+field(vec2(.09,b*10.))*.15;
    vec3 base=mix(vec3(.32,.225,.23),sun*1.15,smoothstep(.2,.74,bands));
    float day=smoothstep(-.23,1.,dot(n,light));
    vec3 planet=mix(top*.47,base,day);
    planet+=mix(low,sun,.56)*pow(1.+dot(n,d),4.)*.52;
    col=mix(col,planet,smoothstep(.0,.18,h)*.77+.11);
   }
   float plane=dot(center,normal)/dot(d,normal);
   vec3 rel=plane*d-center;
   float r=length(rel)/radius;
   if(plane>0.&&plane<front&&r>1.19&&r<2.48){
    float a=(.13+.68*field(vec2(.48,r*.58))+.062*sin(r*286.))*(1.-smoothstep(2.23,2.48,r))*smoothstep(1.19,1.37,r);
    a*=1.-.86*smoothstep(1.95,1.97,r)*(1.-smoothstep(1.998,2.01,r));
    float shadow=dot(rel,light)<0.?smoothstep(.8,1.,length(cross(rel,light))/radius):1.;
    col=mix(col,mix(top,sun,shadow),a*.88*smoothstep(0.,.21,h));
   }
   vec2 cloud=d.xz/(h+.055)*vec2(.068,.105);
   float mist=field(cloud)*.73+field(cloud*3.8)*.27;
   col=mix(col,mix(low,horizon,.64),.43*smoothstep(.52,.82,mist)*smoothstep(-.01,.09,d.y)*(1.-smoothstep(.13,.46,h)));
   vec3 lamp=normalize(vec3(.684,.165+.03*cos(phase*2.),-1.));
   float l=length(lamp-d);
   col+=sun*(.17*exp(-2.*l)+.47*exp(-10.*l)+.6*exp(-49.*l)+.8*(1.-smoothstep(.018,.019,l)));
   gl_FragColor=vec4(col,1.);
  }`
 }));
 sky.renderOrder=-5;scene.add(sky);
 scene.fog=new T.FogExp2('#'+palettes[id][3],.00205);
 return {sky,uniforms,colors,haze}
}
