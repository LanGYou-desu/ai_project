'use strict';
function seascape(scene, skyImage) {
  const T = THREE,
    sky = new T.Texture(skyImage);
  sky.needsUpdate = true;
  const rainSky = new T.Texture(document.getElementById('stormclouds'));
  rainSky.needsUpdate = true;
  const uniforms = {
    surf: { value: null },
    ocean: { value: seaNormals(T) },
    squall: { value: rainSky },
    mirrorMap: { value: null },
    mirrorOn: { value: 0 },
    mirrorMatrix: { value: new T.Matrix4() },
    clouds: { value: sky },
    launch: { value: new T.Vector4() },
    underway: { value: 0 },
    clock: { value: 0 },
    sun: { value: 0 },
    mist: { value: 0 },
    night: { value: 0 },
    storm: { value: 0 },
    flash: { value: 0 },
    lamp: { value: new T.Vector3() },
    swell: { value: 1 },
    boats: { value: Array.from({ length: 6 }, () => new T.Vector3()) },
  };
  const vertexShader = `
 varying vec3 wp;
 void main(){
   wp=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`;
  const shared = `
 varying vec3 wp;
 uniform sampler2D clouds,squall,ocean,mirrorMap,surf;
 uniform mat4 mirrorMatrix;uniform float mirrorOn;uniform vec4 launch;uniform float underway;
 uniform float clock,sun,night,mist,storm,flash,swell;
 uniform vec3 lamp, boats[6];
 float hash(vec2 p){
   vec3 p3=fract(vec3(p.xyx)*.1031);
   p3+=dot(p3,p3.yzx+33.33);
   return fract((p3.x+p3.y)*p3.z);
 }
 vec3 lightDir(){return normalize(vec3(sin(sun),.095,-cos(sun)));}
 vec3 air(vec3 d){
   float x=fract(.5+(atan(d.x,-d.z)-sun)/6.2831853+clock*.00007);
   float y=.026+.68*asin(clamp(d.y,0.,1.));
   vec3 col=texture2D(clouds,vec2(x,y)).rgb;
   col=mix(col,texture2D(clouds,vec2(.999,y)).rgb,1.-smoothstep(0.,.045,x));
   col=mix(col,vec3(.02,.065,.125),smoothstep(.69,1.,y));
   float front=max(storm,night*.93);
   float t=clamp(.021+y*1.43,0.,1.);
   vec3 dark=texture2D(squall,vec2(x,t)).rgb;
   dark=mix(dark,texture2D(squall,vec2(.999,t)).rgb,1.-smoothstep(.0,.054,x));
   col=mix(col,dark,front);
   float l=dot(col,vec3(.3,.55,.15));
   col=mix(col,vec3(.58,.8,1.)*l,storm*.72);
   col=mix(col,vec3(.48,.68,.89)*l,night*.53);
   float a=length(d-lightDir());
   col+=mix(vec3(1.,.68,.27),vec3(.52,.8,1.),night)*(.085/(.4+14.*a)+.6*exp(-a*45.)+1.-smoothstep(.012,.014,a))*(1.-storm*.91);
   col+=vec3(.25,.32,.45)*night*exp(-a*12.)*(1.-storm);
   col=mix(col,vec3(.59,.67,.71),mist*exp(-max(0.,d.y)*4.));
   return col+vec3(.58,.73,1.)*flash;
 }
 `;
  const dome = new T.Mesh(
    new T.SphereGeometry(2200, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader,
      fragmentShader:
        shared +
        `
   void main(){
     vec3 d=normalize(wp-cameraPosition);
     vec3 col=air(d);
     vec2 p=d.xz/max(.05,.1+d.y)*360.;
     float star=smoothstep(.996,1.,hash(floor(p)))*(1.-smoothstep(.0,.24,length(fract(p)-.5)));
     col+=star*night*smoothstep(.07,.6,d.y);
     gl_FragColor=vec4(col,1.);
   }`,
    }),
  );
  dome.renderOrder = 11;
  scene.add(dome);
  // A quadratic distribution keeps the wave mesh dense under the balcony.
  const grid = new T.PlaneGeometry(2, 2, 154, 154);
  grid.rotateX(-Math.PI / 2);
  const pos = grid.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const spread = (x) => x * (48 + Math.abs(x) ** 2 * 1350);
    pos.setXYZ(i, spread(pos.getX(i)), -22, spread(pos.getZ(i)));
  }
  const water = new T.Mesh(
    grid,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
 uniform float clock,swell,underway;uniform vec4 launch;
 varying vec3 wp;varying vec2 slope;
 void main(){
   wp=position;wp.xz+=underway*launch.xy;
   vec2 p=wp.xz;
   wp.y+=swell*(.28*sin(dot(p,vec2(.19,.24))+clock*1.28)+.14*sin(dot(p,vec2(-.44,.2))+clock*1.53)+.09*sin(p.y*.82-clock*2.));
   slope=swell*(.28*vec2(.19,.24)*cos(dot(p,vec2(.19,.24))+clock*1.28)+.14*vec2(-.44,.2)*cos(dot(p,vec2(-.44,.2))+clock*1.53)+vec2(0.,.074)*cos(p.y*.82-clock*2.));
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,
      fragmentShader:
        shared +
        `
 varying vec2 slope;
 void main(){
   vec2 p=wp.xz;
   vec3 eye=wp-cameraPosition;
   float dist=length(eye);
   vec3 d=eye/dist;
   vec2 flow=clock*vec2(.008,.021);
   vec4 sw=texture2D(ocean,p*vec2(.018,.029)+flow);
   vec4 crossSea=texture2D(ocean,mat2(.82,.57,-.57,.82)*p*.071-flow);
   vec4 detail=texture2D(ocean,p*vec2(.12,.19)+flow.yx*1.7);
   float w=.74*sw.b+.42*crossSea.b+.21*detail.b;
   vec2 grad=(sw.rg-.5)*.38+(crossSea.rg-.5)*.235+(detail.rg-.5)*.14;
   vec2 dn=grad*swell-slope;
   vec3 n=normalize(vec3(dn.x,1.,dn.y));
   vec3 r=reflect(d,n);
   r.y=abs(r.y);
   vec3 sky=air(normalize(r));
   float fr=.15+.85*pow(clamp(1.-dot(n,-d),0.,1.),4.);
   vec3 base=vec3(.012,.092,.123)*(.49+w+max(wp.y+22.,0.)*.38)*(1.-night*.56);
   vec4 proj=mirrorMatrix*vec4(p.x,-22.,p.y,1.);
   vec2 uv=proj.xy/max(.001,proj.w);
   vec2 offset=vec2(dn.x*.054,dn.y*.18+grad.x*.12);
   uv+=offset*(.48+min(.68,23./dist))*(1.+storm*.6);
   vec4 hit=texture2D(mirrorMap,uv);
   float valid=mirrorOn*step(.01,proj.w)*step(max(abs(uv.x-.5),abs(uv.y-.5)),.5);
   float border=max(abs(uv.x-.5),abs(uv.y-.5));
   float occlusion=hit.a*valid*(1.-smoothstep(.44,.5,border));
   sky=mix(sky,sqrt(max(hit.rgb,vec3(0.))),occlusion*.86);
   vec3 col=mix(base,sky*vec3(.76,.88,.98),fr);
   float spec=max(0.,dot(normalize(r),lightDir()));
   col+=mix(vec3(1.,.63,.28),vec3(.34,.56,.9),night)*pow(spec,510.)*1.24*(1.-storm*.85)*(1.-occlusion);
   float crest=w+(wp.y+22.)*.23;
   float wash=texture2D(surf,.5+(p+grad*2.9)/384.).r;
   float curl=.5+.5*sin(12.*wash-2.6*clock+sw.b*6.);
   float lace=texture2D(ocean,p*.28-.04*clock).b;
   float foam=smoothstep(.99,1.17,crest)*smoothstep(.37,.63,detail.a+lace*.23);
   float breaks=smoothstep(.29,.97,wash+.31*curl+crossSea.b*.26-.17);
   foam+=breaks*smoothstep(.35,.79,lace+detail.a*.19)*1.17*(.47+.66*crossSea.b);
   col=mix(col,vec3(.77,.86,.88)*(1.-night*.44),clamp(foam*(.73+.25*storm),0.,.9));
   for(int i=0;i<6;i++){
     vec2 b=boats[i].xy;
     vec2 rel=p-b;
     if(dot(rel,rel)>13225.)continue;
     float along=length(b)-length(p);
     float side=length(normalize(p-cameraPosition.xz)-normalize(b-cameraPosition.xz))*length(p-cameraPosition.xz);
     float glow=exp(-side*.19-abs(along-10.)*.047)*step(-2.,along);
     col+=vec3(1.,.55,.18)*glow*max(0.,grad.y+.09)*1.18;
     vec2 axis=normalize(b);
     vec2 k=vec2(dot(p-b,vec2(-axis.y,axis.x))/boats[i].z,dot(p-b,axis)/4.);
     col*=1.-.56*exp(-dot(k,k)*.72);
     float line=abs(k.y)-1.04+max(0.,abs(k.x)-.62)*1.9;
     float fringe=1.-smoothstep(.06,.59,abs(line+.26*grad.x));
     col+=vec3(.39,.51,.53)*fringe*smoothstep(.38,.88,w+.13*detail.a)*(1.-smoothstep(.85,1.15,abs(k.x)));
     col+=vec3(.28,.36,.4)*exp(-abs(k.x-1.)*7.-abs(k.y))*(.2+w);
     col+=vec3(.34,.48,.49)*smoothstep(.48,.97,w)*exp(-dot(k,k)*.61);
   }
   if(underway>.5){
      vec2 bow=vec2(sin(launch.z),-cos(launch.z));
      vec2 v=p-launch.xy;
      float astern=4.-dot(v,bow),side=abs(dot(v,vec2(-bow.y,bow.x)));
      float edge=side-.9-astern*.31;
      float spray=exp(-abs(edge)*2.1)*smoothstep(.01,2.,astern)*exp(-abs(astern)*.08);
      col+=vec3(.64,.78,.81)*spray*abs(launch.w)*.14*smoothstep(.23,.77,w);
      vec2 centre=-launch.xy/max(.001,length(launch.xy));
      float across=length(centre-normalize(v))*length(v);
      col+=vec3(1.,.65,.28)*exp(-across*.42)*max(0.,grad.y+.22)*.73;
    }
    float shaft=dot(normalize(p),lamp.xy);
   col+=vec3(1.,.75,.41)*smoothstep(.996,1.,shaft)*lamp.z*(.09+w*.24);
   col=mix(col,vec3(.53,.63,.68),mist*smoothstep(70.,490.,dist));
   if(dist>240.)col=mix(col,air(normalize(vec3(d.x,0.,d.z)))*.88,smoothstep(240.,1360.,dist));
   gl_FragColor=vec4(col,1.);
 }`,
    }),
  );
  water.renderOrder = 10;
  scene.add(water);
  return uniforms;
}
