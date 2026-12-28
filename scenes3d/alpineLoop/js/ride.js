'use strict';
function ride(canvas){
  const T=THREE;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.09,460);
  const sun=new T.DirectionalLight('#fff3d7',2.02),hemi=new T.HemisphereLight('#fffdff','#dfc5aa',1.89);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-63,right:63,top:63,bottom:-63,near:1,far:260});
  sun.shadow.normalBias=.037;sun.shadow.bias=-.0003;
  sun.shadow.autoUpdate=false;
  scene.add(sun,hemi,sun.target);
  const land=createScenery(scene),train=createTrain(scene,land.batch);
  const cabin=createCabin(land.batch);
  const sky=new T.Mesh(new T.SphereGeometry(425,36,24),new T.ShaderMaterial({
    depthWrite:false,side:T.BackSide,
    uniforms:{topColor:{value:new T.Color()},horizon:{value:new T.Color()},night:{value:0}},
    vertexShader:`varying vec3 direction;
      void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 direction;
      uniform vec3 topColor,horizon;
      uniform float night;
      void main(){
        vec3 v=normalize(direction);
        vec3 rgb=mix(horizon,topColor,smoothstep(0.,.38,v.y));
        vec2 grid=vec2(atan(v.x,v.z),asin(v.y))*165.;
        float star=step(.988,fract(sin(dot(floor(grid),vec2(14.26,36.15)))*356.2));
        rgb+=night*star*(1.-smoothstep(.08,.28,length(fract(grid)-.5)));
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder=-1;
  scene.add(sky);
  const state={s:0,speed:1,playing:true,shot:0,auto:false,light:0,zoom:1,yaw:0,pitch:0};
  let time=0,aspect,old=-100;
  const skies=[
    ['#48b5ed','#bfecff','#fff6dd','#b8dbed'],
    ['#797aba','#ffad76','#ffda97','#ffb78c'],
    ['#121933','#304e84','#5a72a1','#415887']
  ];
  function light(i){
    state.light=i;
    const palette=skies[i];
    scene.fog=new T.FogExp2(palette[3],[.00365,.004,.0053][i]);
    sun.color.set(['#fff2d2','#ffb375','#93b5ff'][i]);sun.intensity=[2.06,2.68,.94][i];
    hemi.color.set(['#fffcfb','#ffdfed','#9fb8ff'][i]);
    hemi.groundColor.set(['#d8d9ff','#dda1ac','#887cd7'][i]);
    hemi.intensity=[1.83,1.26,.79][i];
    sky.material.uniforms.topColor.value.set(palette[0]);
    sky.material.uniforms.horizon.value.set(palette[1]);
    sky.material.uniforms.night.value=i===2?1:0;
    land.light(i);train.light(i);old=-100;
  }
  function resize(){
    if(!innerWidth||!innerHeight)return;
    const w=innerWidth,h=innerHeight;
    renderer.setDrawingBufferSize(w,h,Math.min(devicePixelRatio,1.75,2250/Math.max(w,h)));
    aspect=camera.aspect=w/h;
  }
  function cameraAt(s,mode){
    const portrait=aspect<1;
    const p=Line.point(s);
    let eye,look,fov;
    if(mode===0){
      const d=portrait?Math.min(1.72,1.07/aspect):1;
      const a=(portrait?1.09:.57)+state.yaw;
      const dist=Math.min(57,55*d*state.zoom);
      const elev=.145+state.pitch;
      const x=Math.sin(a)*Math.cos(elev)*dist,z=Math.cos(a)*Math.cos(elev)*dist;
      eye=[p.x+p.dx*x+p.nx*z,16.3+Math.sin(elev)*dist,p.z+p.dz*x+p.nz*z];
      const lead=portrait?3.5:0;
      look=[p.x+p.dx*lead,16.3,p.z+p.dz*lead];
      fov=2*Math.atan(Math.tan(Math.PI/9)*55*d*state.zoom/dist)*180/Math.PI;
    }else if(mode===1){
      const v=Line.point(s+5.29);
      const a=v.yaw-.17+state.yaw;
      eye=[v.x-v.nx*.72,15.48+.019*Math.sin(time*8),v.z-v.nz*.72];
      look=[eye[0]-Math.sin(a)*10,14.15+state.pitch*8,eye[2]-Math.cos(a)*10];
      fov=64*state.zoom;
    }else if(mode===2){
      const v=Line.point(s+21.5),a=v.yaw-state.yaw;
      eye=[v.x,15.53+.024*Math.sin(time*7),v.z];
      look=[v.x+Math.cos(a)*10,14.27+state.pitch*9,v.z-Math.sin(a)*10];
      fov=68*state.zoom;
    }else{
      const span=Line.sector/4;
      const mark=Math.round(s/span)*span,delta=s-mark;
      const v=Line.point(mark+12,13*state.zoom);
      eye=[v.x,16.1+state.pitch*18,v.z];
      const a=Line.point(mark+delta*.78+state.yaw*8);
      look=[a.x,14.72,a.z];fov=58;
    }
    camera.fov=fov;camera.position.set(...eye);camera.lookAt(...look);camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
    if(Math.abs(old-s)>.55){
      old=s;
      sun.target.position.set(p.x,7,p.z);
      sun.position.set(p.x+60,[97,41,76][state.light],p.z+46);
      sun.shadow.needsUpdate=true;
    }
  }
  function render(dt){
    if(state.playing){
      time+=dt*state.speed;
      state.s=Line.advance(state.s,4*state.speed,dt);
    }
    const mode=state.auto?Line.director(state.s):state.shot;
    land.animate(time,state.s);train.position(state.s,mode);
    cameraAt(state.s,mode);
    renderer.render(scene,camera);
    cabin(renderer,mode,aspect,state.light,time);
    return mode;
  }
  function center(){Object.assign(state,{yaw:0,pitch:0,zoom:1});}
  function show(index){state.s=index*Line.sector;center();}
  light(0);resize();
  return {state,render,resize,center,show,light,skies};
}
