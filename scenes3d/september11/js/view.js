'use strict';
function createWorld(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
  const city=new THREE.Scene(),camera=new THREE.PerspectiveCamera(31,1,2,5500);
  const film=new THREE.WebGLRenderTarget(1,1,{samples:4});
  const shadow=new THREE.WebGLRenderTarget(2048,2048);
  shadow.depthTexture=new THREE.DepthTexture(2048,2048);
  const sun=new THREE.OrthographicCamera(-990,990,740,-740,5,5200);
  sun.position.set(2300,1426,-414);sun.lookAt(0,0,0);sun.updateMatrixWorld();
  const U={
    scale:{value:new THREE.Vector2()},clock:{value:0},damage:{value:new THREE.Vector2()},
    shoreAngle:{value:0},film:{value:film.texture},horizon:{value:0},shore:{value:0},
    shade:{value:shadow.depthTexture},lightMatrix:{value:new THREE.Matrix4().multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse)}
  };
  const material=Optics.surfaces(U),post=Optics.compose(U);
  const towers=[0,1].map(i=>Manhattan.tradeCenter(Optics.surfaces(U),i));
  const skyline=Manhattan.skyline(material);
  city.add(skyline,...towers);
  // Keep moving particles, aircraft and the backdrop out of the shadow pass.
  sun.layers.set(1);
  for(const obj of [skyline,...towers])obj.layers.enable(1);
  const depth=new THREE.MeshDepthMaterial();
  function cast(){
    city.overrideMaterial=depth;
    renderer.setRenderTarget(shadow);renderer.render(city,sun);
    city.overrideMaterial=null;
  }
  cast();
  Optics.sky(city,U);
  const update=Motion.create(city,material,towers);
  const presets=[
    [0,57,1780,-44,156,890],
    [-135,340,670,0,332,414],
    [585,230,1580,-20,150,911],
    [-38,590,324,-12,380,237]
  ];
  let width,height,index=0,angle=0,lift=0,zoom=1,priorDrop=0;
  function resize(){
    width=innerWidth;height=innerHeight;
    const ratio=Math.min(devicePixelRatio,1.65,Math.sqrt(3150000/(width*height)));
    renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);
    film.setSize(canvas.width,canvas.height);
    camera.aspect=width/height;
  }
  function draw(t){
    if(width!==innerWidth||height!==innerHeight)resize();
    const [x,y,z,X,Y,size]=presets[index];
    const theta=Math.atan2(x,z)+angle,radius=Math.hypot(x,z);
    camera.position.set(radius*Math.sin(theta),y,radius*Math.cos(theta));
    const span=size*zoom*Math.max(1,[.48,.56,.48,.86][index]/camera.aspect);
    const target=Y+lift;
    const dist=Math.hypot(camera.position.x-X,camera.position.z);
    const slope=Math.atan2(target-y,dist);
    camera.fov=2*Math.atan(span/(2*dist))*180/Math.PI;
    camera.lookAt(X,target,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    const horizon=.5-Math.tan(slope)*dist/span;
    U.scale.value.set(span*camera.aspect/915,span/915);
    U.horizon.value=horizon;
    const shoreDistance=Math.max(1,dist*(1-290/camera.position.z));
    U.shore.value=.5-Math.tan(slope+Math.atan2(y,shoreDistance))*dist/span;
    U.shoreAngle.value=-(camera.position.x-X)/dist*y/shoreDistance*camera.aspect;
    if(index===3){U.shore.value=-4;U.shoreAngle.value=0}
    U.damage.value.set(Chronicle.tower(t,0).hit,Chronicle.tower(t,1).hit);U.clock.value=t;
    update(t,camera);
    const dropped=towers.reduce((sum,obj)=>sum+Math.round(obj.userData.drop*25),0);
    if(priorDrop!==dropped){
      for(const obj of towers)obj.scale.y=1-Math.round(obj.userData.drop*25)/25;
      cast();
      for(const obj of towers)obj.scale.y=1;
      priorDrop=dropped;
    }
    renderer.setRenderTarget(film);renderer.render(city,camera);
    renderer.setRenderTarget(null);renderer.render(post,camera);
  }
  const clamp=Chronicle.clamp;
  return {
    draw,
    select(i){index=i;angle=lift=0;zoom=1},
    orbit(dx,dy){
      angle=clamp(angle-dx/width*.65,-.43,.43);
      lift=clamp(lift+dy/height*presets[index][5]*zoom,-135,210);
    },
    scale(k){zoom=clamp(zoom*k,.45,1.36)}
  };
}
