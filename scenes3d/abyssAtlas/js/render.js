function landscape(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  const camera=new T.PerspectiveCamera(43,1,.24,53000);
  const scene=new T.Scene(),world=new T.Group();
  const sun=V(-.64,1,.36).normalize();
  const depthSize=min(renderer.capabilities.maxTextureSize,innerWidth<700?1536:3072);
  const target=new T.WebGLRenderTarget(depthSize,depthSize);
  target.depthTexture=new T.DepthTexture(depthSize,depthSize);
  const sunCam=new T.OrthographicCamera(-107,107,107,-107,1,420);
  const clay=new T.MeshBasicMaterial({side:T.DoubleSide});
  const data=new Uint8Array(256*256);
  seed=23;for(let i=0;i<data.length;i++)data[i]=rand(0,256);
  const grain=new T.DataTexture(data,256,256,T.RedFormat);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;
  grain.generateMipmaps=true;grain.needsUpdate=true;
  const canyon=terrain(scene,grain);
  const uniforms={};
  const set=(name,v)=>uniforms[name]?uniforms[name].value=v:uniforms[name]={value:v};
  for(let [name,v] of Object.entries({time:0,origin:V(),unit:1,sun,sunDepth:target.depthTexture,grain,texel:1/depthSize,sunMatrix:new T.Matrix4()}))set(name,v);
  const material=(vs,fs,opts={})=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,side:T.DoubleSide,uniforms,...opts});
  const solid=material(solidVS,solidFS);
  const veil=material(fogVS,fogFS,{transparent:true,depthWrite:false,forceSinglePass:true});
  const dome=new T.Mesh(new T.SphereGeometry(46000,32,20),material(solidVS,skyFS,{side:T.BackSide,depthWrite:false}));
  dome.renderOrder=-10;scene.add(world,dome);
  const points=material(`
    uniform float time,layer;attribute float scale; varying float light;
    void main(){
      vec3 p=position;
      p.x+=sin(p.z+time*.28)*1.5;
      if(layer==11.)p.y-=time*scale*16.;
      p.y=mod(p.y+(layer==5.?-1.:1.)*time*scale*1.6+160.,96.)-52.;
      vec4 m=modelViewMatrix*vec4(p,1.);
      light=(.66+.34*sin(time*1.4+p.z))*smoothstep(-138.,-32.,m.z/length(modelMatrix[0].xyz));
      gl_PointSize=clamp((layer==11.?689.:220.)*scale*length(modelMatrix[0].xyz)/-m.z,1.,layer==11.?28.:10.);
      gl_Position=projectionMatrix*m;
    }`,`
    varying float light;uniform float layer;
    void main(){vec2 q=gl_PointCoord-.5;if(layer==11.)q.x=(q.x+.15*q.y)*11.;float r=length(q);
    gl_FragColor=vec4(1.,.96,.79,light*(1.-smoothstep(.05,.5,r)));}`,
    {transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  let blocks=[],actors=[],active=-1,cut=false,diving=false;
  function load(index){
    cut=index===8;diving=false;
    if(cut){world.visible=false;set('layer',8);set('sky',V(...rgb(palettes[8][0])));return}
    world.visible=true;
    set('layer',index);
    if(active===index&&uniforms.sky){
      const [sky,horizon,deep]=palettes[index];for(let [key,c] of Object.entries({sky,horizon,deep}))set(key,V(...rgb(c)));
      return;
    }
    const {origin,unit}=zones[index];
    set('unit',unit);set('origin',origin);
    active=index;world.position.set(0,0,0);world.scale.setScalar(1);
    world.children.forEach(o=>{o.geometry.dispose();if(o.isInstancedMesh)o.dispose()});
    for(const {near,far} of blocks){near.dispose();far.dispose()}
    world.clear();blocks=[];
    const {geometry,movers,haze,instances}=model(index);
    const [sky,horizon,deep,mistColor,reach,base,shade]=palettes[index];
    for(let [key,c] of Object.entries({sky,horizon,deep,mistColor}))set(key,V(...rgb(c)));
    for(let [key,val] of Object.entries({reach,base,shade,layer:index}))set(key,val);
    sun.set(index===0?-.74:-.42,1,index===0?.28:.25).normalize();
    sunCam.position.copy(sun).multiplyScalar(201);
    sunCam.lookAt(0,0,0);sunCam.updateMatrixWorld();
    uniforms.sunMatrix.value.multiplyMatrices(sunCam.projectionMatrix,sunCam.matrixWorldInverse);
    const terrain=new T.Mesh(geometry,solid);
    world.add(terrain);
    for(const {near,far,cells} of instances.values())for(const transforms of cells.values()){
      const o=new T.InstancedMesh(far,solid,transforms.length);
      transforms.forEach((m,i)=>o.setMatrixAt(i,m));o.computeBoundingSphere();
      o.boundingSphere.radius+=.6;
      blocks.push({o,near,far,center:toWorld(o.boundingSphere.center,index)});
      world.add(o);
    }
    dome.visible=false;canyon.group.visible=false;scene.overrideMaterial=clay;
    renderer.setRenderTarget(target);renderer.render(scene,sunCam);renderer.setRenderTarget(null);
    scene.overrideMaterial=null;dome.visible=true;canyon.group.visible=true;
    world.position.copy(origin);world.scale.setScalar(unit);
    actors=movers.map(({position,geometry,animate})=>{
      const o=new T.Mesh(geometry,solid);o.position.copy(position);world.add(o);
      return t=>animate(o,t);
    });
    if(haze.length)world.add(new T.Mesh(fogGeometry(haze),veil));
    if(index!==8){
      const geo=new T.BufferGeometry(),p=[],s=[];
      for(let i=0;i<(index===0?600:index===11?6300:1050);i++){
        p.push(rand(-58,58),rand(-53,44),rand(-56,56));s.push(rand(.25,1));
      }
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('scale',new T.Float32BufferAttribute(s,1));
      world.add(new T.Points(geo,points));
    }
  }
  function draw(time){
    const d=-camera.position.y;
    if(diving){
      let nearest=-1,dist=Infinity;
      for(let i=0;i<zones.length;i++){
        if(i===8)continue;
        let k=camera.position.distanceTo(zones[i].origin)/zones[i].unit;
        if(k<dist){nearest=i;dist=k}
      }
      if(active!==nearest&&dist<50){load(nearest);diving=true}
      world.visible=nearest===active&&dist<48;
      set('layer',levelAt(d));set('sky',V(...rgb(atmosphere[levelAt(d)])));
      set('horizon',V(...rgb(atmosphere[levelAt(d)])));
      set('deep',V(...rgb(atmosphere[levelAt(d)])));
    }
    camera.near=cut?4:diving?1:.23;camera.updateProjectionMatrix();
    canyon.update(camera.position,time,cut,diving?-1:active);
    uniforms.time.value=time;dome.position.copy(camera.position);
    for(const {o,near,far,center} of blocks)o.geometry=camera.position.distanceToSquared(center)<375*375?near:far;
    for(const f of actors)f(time);
    renderer.render(scene,camera);
  }
  function resize(){
    if(!innerWidth||!innerHeight)return;
    renderer.setDrawingBufferSize(innerWidth,innerHeight,min(devicePixelRatio,1.8,sqrt(3200000/(innerWidth*innerHeight))));
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  }
  function dive(){cut=false;diving=true}
  resize();return {camera,load,draw,resize,renderer,dive,canyon};
}
