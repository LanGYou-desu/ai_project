'use strict';
const Optics=(()=>{
  const noise=`
  float hash(vec2 p){
    vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  float noise2(vec2 p){
    vec2 f=fract(p),i=floor(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float fbm(vec2 p){
    float s=0.;
    float a=.52;
    for(int i=0;i<5;i++){
      s+=a*noise2(p);p=mat2(1.7,-1.19,1.19,1.7)*p+11.;a*=.49;
    }
    return s;
  }`;
  const screen=`varying vec2 v;
  void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
  function sky(scene,U){
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      uniforms:U,depthTest:false,depthWrite:false,vertexShader:screen,
      fragmentShader:noise+`
      varying vec2 v;
      uniform float clock,horizon;
      uniform vec2 scale;
      void main(){
        vec2 p=(v-vec2(.5,horizon))*scale;
        float h=max(.0,p.y);
        vec3 air=mix(vec3(.92,.885,.798),vec3(.498,.697,.846),1.-exp(-h*5.1));
        air=mix(air,vec3(.125,.346,.594),smoothstep(.06,.83,h));
        float sun=length((p-vec2(.94,.26))*vec2(.78,1.));
        air+=vec3(.25,.172,.086)*exp(-sun*1.65);
        vec2 uv=p*vec2(3.,17.)+vec2(clock*.002,42.);
        float vapor=fbm(uv+2.7*fbm(uv*.41));
        air=mix(air,vec3(1.,.98,.94),.24*smoothstep(.51,.84,vapor)*smoothstep(.05,.27,h));
        air+=.025*(fbm(uv*vec2(.8,3.))-.5);
        gl_FragColor=vec4(air,0.);
      }`
    }));
    mesh.frustumCulled=false;mesh.renderOrder=-100;scene.add(mesh);
  }
  function surfaces(U){
    return new THREE.ShaderMaterial({uniforms:{...U,limits:{value:new THREE.Vector2(-10,2000)}},
      vertexShader:`
        attribute vec3 tint;
        attribute vec2 kind;
        varying vec2 u,k;
        varying vec3 n,c,p,local;
        varying vec4 sunPos;
        uniform mat4 lightMatrix;
        void main(){
          local=position;u=uv;k=kind;c=tint;n=mat3(modelMatrix)*normal;
          vec4 w=modelMatrix*vec4(position,1.);
          p=w.xyz;sunPos=lightMatrix*w;
          gl_Position=projectionMatrix*viewMatrix*w;
        }`,
      fragmentShader:noise+`
        varying vec2 u,k;
        varying vec3 n,c,p,local;
        varying vec4 sunPos;
        uniform sampler2D shade;
        uniform float clock;
        uniform vec2 damage,limits;
        void main(){
          float y=p.y;
          if(y<0. || local.y<limits.x || local.y>limits.y)discard;
          vec3 N=normalize(n);
          vec3 L=normalize(vec3(1.,.62,-.18));
          float light=max(0.,dot(N,L));
          vec3 q=sunPos.xyz*.5+.5;
          float shadow=1.;
          if(max(abs(q.x-.5),abs(q.y-.5))<.5 && light>0.){
            shadow=.0;
            for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
              float d=texture2D(shade,q.xy+vec2(float(i),float(j))/2048.).r;
              shadow+=step(q.z-.0008,d)/9.;
            }
          }
          vec3 color=c;
          float id=k.y;
          float spec=.0;
          if(k.x>12.5){
            spec=step(.17,sin(clock*16.+p.x*.44));
          }else if(k.x>7.5){
            vec2 grid=abs(mod(p.xz-vec2(0.,215.),vec2(74.,76.))-vec2(37.,38.));
            float street=min(grid.x,grid.y);
            color*=.67+.53*smoothstep(5.,6.,street)+.14*noise2(p.xz*.29);
            if(street<.32)color+=.21;
            if(street>3.6 && street<4.7 && hash(floor(p.xz/5.))>.54)color+=.22;
            if(p.z< -898. && p.z> -1310.){
              float w=noise2(p.xz*vec2(.09,.39)+clock*.28);
              color=vec3(.21,.37,.44)+.092*w;
            }
          }else if(k.x>.5 && abs(N.y)<.2){
            vec2 xy=u;
            float floors=xy.y/3.78;
            float cols=xy.x/(1.45+fract(id)*1.65);
            float row=floor(floors);
            float col=floor(cols);
            float windowID=hash(vec2(col,row+id));
            float strip=hash(vec2(row,id));
            float wall=0.;
            float panes=abs(fract(cols)-.5);
            float level=abs(fract(floors)-.5);
            float aa=max(.01,fwidth(cols)*.42);
            if(k.x<1.5){
              wall=smoothstep(.36-aa,.36+aa,panes);
              wall=max(wall,smoothstep(.22,.32,level));
              if(mod(col,6.)<1.)wall=max(wall,.4);
            }else{
              wall=max(smoothstep(.44-aa,.46+aa,panes),smoothstep(.35,.47,level));
              if(k.x<2.5 && mod(row,9.)<1.) wall+=.15;
            }
            vec3 reflected=vec3(.25,.39,.49)*(.51+windowID*.19+strip*.22+.33*smoothstep(10.,170.,y));
            reflected+=.067*noise2(vec2(cols*.16,floors*.08)+id);
            if(k.x>2.5 && k.x<3.5) reflected=mix(reflected,c,.46);
            if(k.x>3.5){
              // Closely spaced facade columns and paired mechanical levels.
              bool north=k.x<4.5 || (k.x>5.5 && k.x<6.5);
              xy=vec2(abs(local.x)>30.9?local.z:local.x,local.y);
              float height=north?417.:415.;
              floors=xy.y*110./height;
              cols=xy.x/1.016;
              float band=min(abs(floors-41.),abs(floors-75.));
              band=min(band,abs(floors-108.));
              float panel=hash(vec2(floor(cols/3.),floor(floors/3.)));
              float glassID=hash(floor(vec2(cols,floors)));
              float spandrel=1.-smoothstep(.08,.19,abs(fract(floors)-.5));
              reflected*=.52+.29*glassID+.13*panel+.18*spandrel;
              color*=.94+.05*panel+.045*hash(vec2(floor(cols*.4),id));
              // Blend subpixel fins and glass into the average metal reflectance.
              float farView=smoothstep(.26,1.03,length(vec2(dFdx(cols),dFdy(cols))));
              wall=mix(k.x>5.5?.95:.17,.614,farView);
              if(band<1.)wall*=.67;
              float hit=north?damage.x:damage.y;
              if(hit>=0.){
                vec2 d=vec2(xy.x,xy.y-(north?363.:306.));
                float bias=abs(local.x)>30.9?-.31:.18;
                float scar=abs(d.y+bias*d.x)*.07+abs(d.x)*.026+noise2(xy*.27)*.55;
                float streak=noise2(vec2(xy.x*.14,xy.y*.028))*.46;
                color*=1.-.69*smoothstep(-1.,14.,d.y)*(1.-smoothstep(0.,52.,d.y))*smoothstep(.12,.43,streak);
                color*=.19+.81*smoothstep(.74,1.7,scar);
                reflected*=.22+.78*smoothstep(.7,1.7,scar);
                float fire=noise2(xy*vec2(.59,.32)-clock*vec2(.9,1.7));
                spec=(1.-smoothstep(.48,1.1,scar))*smoothstep(.38,.85,fire)*(k.x>5.5?.32:1.);
              }
            }
            color=mix(reflected,color,clamp(wall,0.,1.));
            color*=.93+.08*windowID+.05*strip;
            if(windowID>.996 && y<190.) spec=.26*(1.-min(wall,1.));
          }
          float ambient=.56+.19*N.y+.11*N.x+.145*smoothstep(0.,220.,y);
          color*=ambient*vec3(.78,.88,1.04)+shadow*light*vec3(1.04,.87,.675);
          color+=spec*vec3(1.42,.52,.09);
          float haze=clamp((150.-p.z)*.00034+.06+.078*exp(-max(y,0.)/65.),.025,.78);
          color=mix(color,vec3(.75,.801,.84),haze);
          color=mix(color,vec3(.93,.90,.835),smoothstep(850.,2750.,-p.z));
          gl_FragColor=vec4(color,1.);
        }`
    });
  }
  function compose(U){
    const post=new THREE.Scene();
    post.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      uniforms:U,vertexShader:screen,depthTest:false,depthWrite:false,
      fragmentShader:noise+`
        varying vec2 v;
        uniform sampler2D film;
        uniform float clock,horizon,shore,shoreAngle;
        uniform vec2 scale;
        void main(){
          vec3 color=texture2D(film,v).rgb;
          float dy=horizon-v.y;
          if(v.y<mix(horizon,shore+shoreAngle*(v.x-.5),.64)){
            float line=shore+shoreAngle*(v.x-.5);
            vec2 p=vec2((v.x-.5)*scale.x*1.6,1.)/max(.012,dy*scale.y);
            float t=clock*.45;
            vec2 uv=p*vec2(3.5,8.);
            float w=.54*noise2(uv+vec2(t,t))+.29*noise2(uv*2.7-vec2(t,2.*t))+.17*noise2(uv*7.+t);
            float r=noise2(uv*vec2(1.4,3.)+t);
            vec2 pos=vec2(v.x+(w-.5)*(.011+dy*.21),line+abs(line-v.y)*(.66+w*.61)+(r-.5)*(.021+dy*.31));
            vec3 reflection=texture2D(film,pos).rgb;
            vec3 water=mix(vec3(.083,.201,.268),vec3(.48,.631,.727),w);
            water=mix(water,reflection,.56-.29*smoothstep(.01,.38,dy));
            water+=vec3(1.,.9,.7)*smoothstep(.697,.85,w)*(.28+v.x*v.x);
            water+=vec3(.11,.082,.048)*pow(v.x,3.);
            // Preserve vessels and wharves in front of the river.
            color=mix(water,color,texture2D(film,v).a);
          }
          color=(color-.43)*1.079+.415;
          color*=1.025-.24*dot(v-.5,v-.5);
          color+=.036*(hash(gl_FragCoord.xy)-.5);
          gl_FragColor=vec4(color,1.);
        }`
    })));
    post.children[0].frustumCulled=false;
    return post;
  }
  return {sky,surfaces,compose,noise};
})();
