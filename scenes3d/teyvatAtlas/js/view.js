'use strict';
function createView(canvas){
  const T=THREE,scene=new T.Scene();
  const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const camera=new T.OrthographicCamera(-1,1,1,-1,1,5000);
  const sun=new T.DirectionalLight('#fff2d4',2.31);
  sun.position.set(-460,810,387);sun.castShadow=true;
  const size=Math.min(4096,renderer.capabilities.maxTextureSize);
  sun.shadow.mapSize.set(size,size);
  sun.shadow.bias=-.00007;sun.shadow.normalBias=.13;
  scene.add(sun,new T.HemisphereLight('#dcefff','#cabbd9',1.72));
  const cube=new T.BoxGeometry(1,1,1),material=new T.MeshLambertMaterial();
  const temp=new T.Object3D(),color=new T.Color();
  const state={x:0,z:0,tilt:1,angle:0,zoom:1,y:0};
  let model,scale;
  const bath=new T.ShaderMaterial({
    uniforms:{field:{value:null},extent:{value:new T.Vector2()},ocean:{value:new T.Color()},shore:{value:new T.Color()},detail:{value:1}},
    vertexShader:`varying vec2 pos;
      void main(){pos=(modelMatrix*vec4(position,1.)).xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 pos;
    uniform sampler2D field;uniform vec2 extent;uniform vec3 ocean,shore;uniform float detail;
    float line(float p,float width){return 1.-smoothstep(0.,width,abs(p));}
    void main(){
      vec2 coords=(pos+.5+floor(extent*.5))/extent;
      float d=texture2D(field,clamp(coords,0.,1.)).r*255./4.;
      vec3 water=mix(ocean,shore,.77*exp(-d*.065)+.12*exp(-d*.018));
      water+=line(d-1.,1.2)*vec3(.34,.39,.30);
      float bands=line(d-4.,.78)+line(d-9.,.94)+line(d-16.,1.12);
      water+=vec3(.24,.56,.62)*bands*.085;
      vec2 grid=abs(mod(pos+25.,50.)-25.);
      float k=clamp(1./detail,.1,1.);
      water+=vec3(.6,.81,1.)*(max(line(grid.x,k),line(grid.y,k))*.026+line(grid.x,k*3.6)*line(grid.y,k*3.6)*.09);
      vec2 uv=pos/vec2(7.,4.);
      float n=fract(sin(dot(floor(uv),vec2(17.12,24.93)))*324.99);
      vec2 local=fract(uv)-vec2(.32+.36*fract(21.*n),.22+.56*fract(7.*n));
      water+=step(.83,n)*line(local.y,.063)*line(local.x,.3)*vec3(.46,.74,.84)*(.34*exp(-.042*d)+.04);
      gl_FragColor=vec4(water,1.);
      #include <colorspace_fragment>
    }`
  });
  const plane=new T.Mesh(new T.PlaneGeometry(12000,12000),bath);
  plane.rotation.x=-Math.PI/2;scene.add(plane);
  function field({w:width,h:height,grid}){
    const w=width+132,h=height+132;
    const data=new Uint8Array(w*h).fill(255);
    for(let i=0;i<grid.length;i++)if(grid[i])data[(Math.floor(i/width)+66)*w+i%width+66]=0;
    for(const sign of [1,-1]){
      for(let k=0;k<data.length;k++){
        const i=sign===1?k:data.length-1-k;
        const j=i-sign*w;
        data[i]=Math.min(data[i],(data[i-sign]??255)+4,(data[j]??255)+4,(data[j-1]??255)+6,(data[j+1]??255)+6);
      }
    }
    const t=new T.DataTexture(data,w,h,T.RedFormat);
    t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;
    return t;
  }
  function load(m){
    model=m;
    for(const old of [...scene.children])if(old.isInstancedMesh){scene.remove(old);old.dispose();}
    const {w,h,id,blocks}=m;
    const batches=new Map();
    for(const block of blocks){
      const key=Math.floor(block[0]/32)+','+Math.floor(block[2]/32);
      if(!batches.has(key))batches.set(key,[]);
      batches.get(key).push(block);
    }
    for(const batch of batches.values()){
      const mesh=new T.InstancedMesh(cube,material,batch.length);
      batch.forEach(([x,y,z,a,b,c,col],i)=>{
        temp.position.set(x,y+b/2,z);temp.scale.set(a,b,c);temp.updateMatrix();
        mesh.setMatrixAt(i,temp.matrix);mesh.setColorAt(i,color.setHex(col));
      });
      mesh.receiveShadow=mesh.castShadow=true;scene.add(mesh);
    }
    const u=bath.uniforms;
    u.field.value?.dispose();u.field.value=field(m);u.extent.value.set(w+132,h+132);
    u.ocean.value.setHex([0x0e405f,0x141e3c,0x201d36,0x154775,0x391c2b,0x5385a5,0x1d2244][id]);
    u.shore.value.setHex([0x46ccd0,0x368794,0x785358,0x36c6d5,0xef5f21,0xc2e9ee,0x807ac7][id]);
    const r=Math.hypot(w,h)*.54;
    Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:2200});
    sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;
    home();
  }
  function home(){
    Object.assign(state,{x:0,z:0,y:model.id?6:1,angle:0,tilt:model.id?.88:.91,zoom:1});
    draw();
  }
  function draw(){
    const {x,z,y,angle,tilt,zoom}=state;
    const avail=innerHeight-(innerHeight<510?84:148);
    const pad=innerWidth<680?32:118;
    scale=Math.min((innerWidth-pad)/model.w,avail/(model.h*.799))*zoom;
    const w=innerWidth/scale*.5,h=innerHeight/scale*.5;
    Object.assign(camera,{left:-w,right:w,bottom:-h,top:h});
    bath.uniforms.detail.value=scale;
    const dist=1650,dx=Math.sin(angle),dz=Math.cos(angle);
    camera.position.set(x+dist*dx*Math.cos(tilt),y+dist*Math.sin(tilt),z+dist*dz*Math.cos(tilt));
    camera.lookAt(x,y,z);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    renderer.render(scene,camera);
  }
  function focus(p){
    state.x=p.x;state.z=p.z;state.y=p.y+4;state.tilt=.67;
    state.angle=({'蒙德城':-.72,'至冬宫':-.63,'璃月港':.57})[p.name]??.31;
    const span=p.level===0?58:p.level===1?74:102;
    state.zoom=Math.max(1,Math.min(innerWidth,innerHeight)/span/(scale/state.zoom));draw();
  }
  function project(x,y,z){
    const v=new T.Vector3(x,y,z).project(camera);
    return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2];
  }
  function resize(){
    if(!innerWidth||!innerHeight)return;
    renderer.setDrawingBufferSize(innerWidth,innerHeight,Math.min(devicePixelRatio,2,2800/Math.max(innerWidth,innerHeight)));if(model)draw();
  }
  resize();
  return {load,draw,home,focus,project,resize,state,get scale(){return scale;}};
}
