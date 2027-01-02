'use strict';
function lagoon(T, scene, harbor) {
  const uniform = {
    time: { value: 0 },
    day: { value: 1 },
    sunset: { value: 0 },
    boats: { value: harbor.moorings.map(([x, z, c, a]) => new T.Vector4(x, z, Math.cos(a), Math.sin(a))) },
    shore: { value: harbor.shore.map((c) => new T.Vector3(...c)) },
  };
  const ocean = new T.Mesh(
    new T.PlaneGeometry(800, 800),
    new T.ShaderMaterial({
      uniforms: uniform,
      vertexShader: `
      varying vec3 point;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        point=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
      fragmentShader: `
      varying vec3 point;
      uniform float day,time,sunset;
      uniform vec4 boats[${harbor.moorings.length}];
      uniform vec3 shore[${harbor.shore.length}];
      float hash(vec2 p){
        vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=point.xz;
        float d=100.;
        for(int i=0;i<${harbor.shore.length};i++)d=min(d,length(p-shore[i].xy)-shore[i].z);
        float a=noise(p*vec2(.32,.96)+time*.23),b=noise(p*vec2(.69,3.3)-time*.39);
        float r=noise(p*.25+time*.05);
        vec3 sea=mix(vec3(.007,.245,.38),vec3(.052,.74,.64),clamp(1.-d/15.+(r-.5)*.51,0.,1.));
        sea*=.94+.1*a+.08*b;
        sea*=.58+.42*smoothstep(0.,1.85,d);
        float edge=sin((d+.51*a+.28*b)*5.3+time*1.52);
        float foam=(1.-smoothstep(.1,.39,d+.21*b))+.38*smoothstep(.86,1.,edge)*(1.-smoothstep(.1,3.2,d));
        float flash=smoothstep(1.53,1.79,a+b);
        sea+=vec3(.82,1.,.93)*(foam+flash*.8);
        if(p.y>10. && p.y<26. && abs(p.x)<19.){
          for(int i=0;i<${harbor.moorings.length};i++){
            vec4 hull=boats[i];vec2 q=p-hull.xy;
            vec2 local=vec2(q.x*hull.z-q.y*hull.w,q.x*hull.w+q.y*hull.z);
            float r=length(local*vec2(.93,.4))+.08*b;
            sea*=.55+.45*smoothstep(.86,1.57,r);
            sea+=vec3(.45,.75,.68)*smoothstep(.82,1.,sin(21.*r+time*2.2))*
                 (1.-smoothstep(1.,1.57,r))*smoothstep(.34,.8,a);
          }
        }
        float horizon=smoothstep(27.,112.,length(p));
        sea=mix(sea,vec3(.7,.929,.932),horizon);
        sea=mix(sea,sea*vec3(1.,.47,.41)+vec3(.27,.05,.067),sunset*.78);
        sea=mix(sea*vec3(.023,.074,.16)+vec3(.005,.01,.035),sea,day);
        float streak=(.2+.8*b)*smoothstep(.29,.87,a);
        float glow=exp(-.8*abs(abs(p.x)-9.+.79*(b-.5)))*exp(-.23*abs(p.y-17.));
        sea+=vec3(1.,.42,.078)*streak*glow*(1.-day);
        gl_FragColor=vec4(sea,1.);
        #include <colorspace_fragment>
      }`,
    })
  );
  ocean.rotation.x = -Math.PI / 2;
  scene.add(ocean);
  return uniform;
}
