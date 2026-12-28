'use strict';
function createStudio(canvas){
  const T=THREE;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-20,20,20,-20,.1,400);
  const uniforms={
    design:{value:null},base:{value:new T.Vector3()},tone:{value:new T.Vector3()},
    h:{value:27},gloss:{value:.5},guide:{value:-50},foot:{value:4},wide:{value:14}
  };
  const noise=`
    float hash(vec2 p){
      vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));
      h+=dot(h,h.yzx+19.19);
      return fract((h.x+h.y)*h.z);
    }
    float noise(vec2 p){
      vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),
        mix(hash(cell+vec2(0,1)),hash(cell+vec2(1,1)),f.x),f.y);
    }
    float sq(float t){return t*t;}
    float box(vec2 p,vec2 sz,float s){
      vec2 d=abs(p)-sz;
      return 1.-smoothstep(-s,s,max(d.x,d.y));
    }
  `;
  const vertexShader=`
    varying vec3 P,N;
    varying vec2 U;
    varying float layer;
    attribute float zone;
    void main(){
      P=position;N=normalMatrix*normal;U=uv;layer=zone;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
  `;
  const fragmentShader=`
    varying vec3 P,N;
    varying vec2 U;
    varying float layer;
    uniform sampler2D design;
    uniform vec3 base,tone;
    uniform float h,gloss,guide,foot;
    ${noise}
    void main(){
      vec2 q=vec2(U.x*60.,P.y);
      float body=step(.45,layer),inside=step(-.45,layer)-body;
      float clay=1.-step(-.45,layer);
      vec3 col=mix(base,texture2D(design,U).rgb,body);
      vec2 plane=vec2(P.x+P.z*.62,P.y);
      float pool=noise(plane*.78)+.54*noise(plane*2.14)+.21*noise(plane*5.6);
      float n=noise(plane*29.);
      float ripple=sin(P.y*34.+.6*sin(U.x*6.283)*cos(P.y*3.));
      float stain=max(0.,pool-.81);
      float shade=pow(1.-clamp(P.y/h,0.,1.),3.);
      col=mix(col,tone,(.10*stain+.044*shade)*(.8+gloss));
      col=mix(col,vec3(.70,.53,.38),clay);
      vec3 normal=normalize(N+vec3((n-.5)*.034,.012*ripple+.016*(pool-.8),0.));
      vec3 key=normalize(vec3(-.65,.76,.48));
      float diff=dot(normal,key);
      float light=.781+.234*diff+.05*normal.y+.078*max(0.,normal.z);
      light*=1.-.16*shade;
      light*=mix(1.,.33+.52*exp(-.21*(h-P.y)),inside);
      light*=.81+.19*smoothstep(0.,1.35,P.y);
      col=col*light*mix(vec3(1.,.966,.931),vec3(1.,1.,.994),max(0.,diff));
      vec3 R=reflect(vec3(0,0,-1),normal);
      vec2 uv=vec2(atan(R.x,R.z),asin(clamp(R.y,-1.,1.)));
      float rim=pow(1.-max(0.,normal.z),3.);
      float spec=exp(-sq((uv.x+.97)*2.2)-sq((uv.y-.52)*1.36))*.24;
      spec+=box(uv-vec2(-.93,.42),vec2(.22,.57),.15)*.17;
      spec+=box(uv-vec2(-1.18,.51),vec2(.044,.42),.044)*.28;
      spec+=box(uv-vec2(-1.02,.51),vec2(.08,.42),.048)*.20;
      spec+=box(uv-vec2(1.99,.42),vec2(.21,.82),.20)*.37;
      spec+=.10*exp(-sq((uv.x-1.64)*1.8)-sq(uv.y*.81));
      spec+=.09*smoothstep(.84,1.54,uv.y);
      col+=vec3(1.,.98,.93)*(spec*(gloss+.14)+.22*rim)*(1.-clay)*(1.-.7*inside);
      // Soft shoulder for highlights on pale porcelain.
      vec3 high=max(col-.89,0.);
      col=min(col,vec3(.89))+.11*(1.-exp(-high*8.));
      col+=vec3((n-.5)*.019+(pool-.87)*.026+.003*ripple);
      float guideWidth=max(fwidth(P.y),.013);
      float cursor=1.-smoothstep(.025,.025+guideWidth,abs(P.y-guide));
      col=mix(col,vec3(.98,.55,.16),cursor*body*.88);
      gl_FragColor=vec4(col,1.);
    }
  `;
  const vessel=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({uniforms,vertexShader,fragmentShader}));
  scene.add(vessel);
  const wheel=new T.Group();scene.add(wheel);
  function disc(radius,top,height,kind,topRadius=radius){
    const geom=new T.CylinderGeometry(topRadius,radius,height,192);
    geom.translate(0,top-height/2,0);
    const material=new T.ShaderMaterial({
      uniforms:{...uniforms,kind:{value:kind}},
      vertexShader:`varying vec3 P,N;
      void main(){
        P=position;N=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader:`varying vec3 P,N;
      uniform float kind,foot,wide;
      ${noise}
      void main(){
        float r=length(P.xz),alpha=atan(P.z,P.x);
        float x=r/wide;
        float grain=noise(P.xz*48.);
        vec3 color;
        if(kind<.5){
          color=vec3(.85,.787,.683);
          color+=.026*(noise(P.xz*290.)-.5)+.04*(grain-.5);
          color+=.023*(noise(P.xz)-.5)+.009*sin(r*38.+noise(P.xz*2.));
          float groove=0.;
          for(int i=0;i<5;i++){
            float y=.48+.105*float(i);
            groove+=1.-smoothstep(.0008,.0035,abs(x-y));
          }
          groove+=1.-smoothstep(.001,.004,abs(x-.955));
          color-=.094*groove;
          float castDist=length((P.xz-vec2(foot*.43,-foot*.44))/vec2(1.14,1.05));
          color*=1.-.30*exp(-sq(castDist/(foot*1.54)));
          color*=.56+.44*smoothstep(0.,foot*1.13,max(0.,r-foot));
        }else if(kind<1.5){
          float t=P.y*31.+2.2*sin(alpha*7.)+.8*sin(alpha*18.);
          float v=noise(vec2(alpha*8.,t*.45));
          color=mix(vec3(.37,.20,.105),vec3(.61,.39,.23),v*.77+.14*sin(t));
          color+=(grain-.5)*.025;
        }else{
          color=vec3(.76,.56,.32)+.22*cos(alpha*8.);
        }
        color*=.84+.22*dot(normalize(N),normalize(vec3(-.67,.84,.41)));
        gl_FragColor=vec4(color,1.);
      }`
    });
    wheel.add(new T.Mesh(geom,material));
  }
  disc(13.9,0,.21,0,13.68);disc(13.9,-.21,.75,0);
  disc(13.88,-.96,.1,2);disc(13.91,-1.06,.68,1);
  disc(13.69,-1.74,.21,1,13.91);disc(12.71,-1.95,.31,1);
  const shadow=new T.Mesh(new T.PlaneGeometry(114,114),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`varying vec2 V;void main(){V=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 V;uniform float wide;
    void main(){
      vec2 p=V/wide;
      float a=.52*exp(-pow(max(0.,length(p)-.88)*7.,2.));
      a+=.26*exp(-pow(length((p-vec2(.34,.05))*vec2(.73,.91)),2.));
      a+=.12*exp(-pow(length((p-vec2(.95,.2))*vec2(.6,1.1)),2.));
      gl_FragColor=vec4(.21,.14,.10,min(.92,a));
    }`
  }));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=-2.28;scene.add(shadow);
  let width,height,scale,cy,art,style,tilt=.223,zoom=1,model,space,angle=0;
  function draw(){
    renderer.render(scene,camera);
  }
  function layout(reset=false){
    const {height:h,radius,foot}=Clay.dims(model);
    const wide=Math.max(12.9,radius+2.75,Math.min(h*.535,15.1));
    uniforms.wide.value=wide;uniforms.foot.value=foot;uniforms.h.value=h;
    wheel.scale.set(wide/13.9,1,wide/13.9);
    const sin=Math.sin(tilt),cos=Math.cos(tilt);
    const high=model.profile.reduce((peak,r,i)=>Math.max(peak,(.58+(h-.78)*i/Clay.N)*cos+r*sin),h*cos);
    const top=Math.max(high+.2,wide*sin),bottom=-2.3*cos-wide*sin;
    if(reset){
      space=Math.max(18,top-bottom);
      cy=(top+bottom)*.5;
    }
    scale=Math.min((height-32)/space,(width-32)/(wide*2.36))*zoom;
    const w=width/(2*scale),v=height/(2*scale);
    camera.left=-w;camera.right=w;camera.top=v+cy;camera.bottom=-v+cy;
    camera.position.set(0,125*Math.sin(tilt),125*Math.cos(tilt));camera.lookAt(0,0,0);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();draw();
  }
  let buffers;
  function build(next,reset=true){
    model=next;
    const nextBuffers=Clay.mesh(model,160,buffers);
    if(nextBuffers===buffers){
      const g=vessel.geometry;
      g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;
      g.boundingSphere=g.boundingBox=null;
    }else{
      buffers=nextBuffers;
      const {pos,normal,uv,side,index}=buffers,g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
      g.setAttribute('normal',new T.BufferAttribute(normal,3).setUsage(T.DynamicDrawUsage));
      g.setAttribute('uv',new T.BufferAttribute(uv,2));
      g.setAttribute('zone',new T.BufferAttribute(side,1));
      g.setIndex(new T.BufferAttribute(index,1));
      vessel.geometry.dispose();vessel.geometry=g;
    }
    const key=[model.glaze,model.motif,model.seed,model.mark].join(':');
    if(key!==style){
      style=key;
      art=Porcelain.makeSurface(model);
      uniforms.design.value?.dispose();
      const tex=new T.CanvasTexture(art);tex.wrapS=T.RepeatWrapping;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      uniforms.design.value=tex;
      const [,base,mid,,,gloss]=Clay.glazes[model.glaze];
      for(const [name,color] of [['base',base],['tone',mid]]){
        const n=parseInt(color.slice(1),16);
        uniforms[name].value.set((n>>16)/255,(n>>8&255)/255,(n&255)/255);
      }
      uniforms.gloss.value=gloss;
    }
    layout(reset);
  }
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    renderer.setPixelRatio(Math.min(2.25,Math.max(1.35,devicePixelRatio),2304/Math.max(width,height)));
    renderer.setSize(width,height,false);if(model)layout(true);
  }
  function hit(x,y){
    const r=canvas.getBoundingClientRect();
    const X=(x-r.left-width/2)/scale,Y=(height/2-y+r.top)/scale+cy;
    const {height:h,footH,wall}=Clay.dims(model);
    // Intersect the mouse column with the front half of each projected ring.
    const H=h-footH-wall/2,cos=Math.cos(tilt),sin=Math.sin(tilt);
    let t=0,best=Infinity,prev=null;
    for(let i=Clay.N;i>=0;i--){
      const u=i/Clay.N,radius=model.profile[i],dx=Math.max(0,Math.abs(X)-radius);
      const dy=(footH+H*u)*cos-sin*Math.sqrt(Math.max(0,radius*radius-X*X))-Y;
      const e=dx*dx+dy*dy;
      if(e<best){t=u;best=e;}
      if(prev&&prev.dx===0&&dx===0&&prev.dy>=0&&dy<0){
        t=u-dy/(prev.dy-dy)/Clay.N;best=0;break;
      }
      prev={dx,dy};
    }
    if(best>(13/scale+.24)**2)return null;
    return {t,y:footH+t*H,dir:X<0?-1:1,scale};
  }
  function spin(value){angle+=value;vessel.rotation.y=angle;wheel.rotation.y=angle;draw();}
  function orbit(dx,dy){
    tilt=Clay.clamp(tilt+dy*.005,.045,1.42);
    angle+=dx*.009;vessel.rotation.y=angle;wheel.rotation.y=angle;layout(true);
  }
  function home(){
    vessel.rotation.y=wheel.rotation.y=angle=0;tilt=.223;zoom=1;layout(true);
  }
  function guide(y=-50){if(y!==uniforms.guide.value){uniforms.guide.value=y;draw();}}
  function magnify(k){zoom=Clay.clamp(zoom*k,.62,2.4);layout();}
  function photo(w,h){
    const oldRatio=renderer.getPixelRatio(),oldWidth=width,oldHeight=height,oldZoom=zoom;
    width=w;height=h;zoom=.86;renderer.setPixelRatio(1);renderer.setSize(w,h,false);
    guide();layout(true);
    const output=document.createElement('canvas');output.width=w;output.height=h;
    const c=output.getContext('2d');
    const grad=c.createLinearGradient(0,0,w,h);
    grad.addColorStop(0,'#fffcf4');grad.addColorStop(.68,'#ede7dc');grad.addColorStop(1,'#d9d0c1');
    c.fillStyle=grad;c.fillRect(0,0,w,h);c.drawImage(canvas,0,0);
    width=oldWidth;height=oldHeight;zoom=oldZoom;renderer.setPixelRatio(oldRatio);renderer.setSize(width,height,false);layout(true);
    return output;
  }
  resize();return {draw,build,resize,home,hit,spin,guide,orbit,magnify,photo,get art(){return art;}};
}
