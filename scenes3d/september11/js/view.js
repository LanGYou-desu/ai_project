'use strict';
function createWorld(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
  const camera=new THREE.PerspectiveCamera(31,1,.8,5500);
  const film=new THREE.WebGLRenderTarget(1,1,{samples:4});
  const shadow=new THREE.WebGLRenderTarget(2048,2048);
  shadow.depthTexture=new THREE.DepthTexture(2048,2048);
  const sun=new THREE.OrthographicCamera(-990,990,740,-740,5,5200);
  sun.layers.set(1);
  const U={
    scale:{value:new THREE.Vector2()},clock:{value:0},damage:{value:new THREE.Vector2()},
    shoreAngle:{value:0},film:{value:film.texture},horizon:{value:0},shore:{value:0},
    shade:{value:shadow.depthTexture},lightMatrix:{value:new THREE.Matrix4()}
  };
  const post=Optics.compose(U),depth=new THREE.MeshDepthMaterial();
  function newYork(city){
    const mat=Optics.surfaces(U);
    const towers=[0,1].map(i=>Manhattan.tradeCenter(Optics.surfaces(U),i));
    const skyline=Manhattan.skyline(mat);
    city.add(skyline,...towers);
    for(const obj of [skyline,...towers])obj.layers.enable(1);
    const updateCity=Motion.create(city,mat,towers);
    const updatePier=harbor(city,mat);
    return {
      towers,update(t,cam,view){updateCity(t,cam);updatePier(t,view)},
      views:[
        [0,57,1780,-44,156,0,890,.48],
        [-135,340,670,0,332,0,414,.56],
        [585,230,1580,-20,150,0,911,.48],
        [-38,590,324,-12,380,0,237,.86],
        [166,27,381,224,2,320,44,.95]
      ]
    };
  }
  const locations=[];
  function location(id){
    if(!locations[id]){
      const scene=new THREE.Scene();
      const data=[newYork,arlington,somerset][id](scene,U);
      Optics.sky(scene,U);
      locations[id]={...data,scene};
    }
    return locations[id];
  }
  let width,height,site=0,index=0,angle=0,lift=0,zoom=1,shadowKey='';
  function cast({scene,towers=[]}){
    const dropped=towers.reduce((sum,obj)=>sum+Math.round(obj.userData.drop*25),0);
    const key=site+'-'+dropped;
    if(key===shadowKey)return;
    shadowKey=key;
    const span=site===0?990:560;
    sun.left=-span;sun.right=span;sun.top=span*.83;sun.bottom=-sun.top;
    if(site===0)sun.position.set(2300,1426,-414);
    else sun.position.set(1300,1079,533);
    sun.lookAt(0,0,0);sun.updateProjectionMatrix();sun.updateMatrixWorld();
    U.lightMatrix.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse);
    for(const obj of towers)obj.scale.y=1-Math.round(obj.userData.drop*25)/25;
    scene.overrideMaterial=depth;
    renderer.setRenderTarget(shadow);renderer.render(scene,sun);
    scene.overrideMaterial=null;
    for(const obj of towers)obj.scale.y=1;
  }
  function resize(){
    if(!innerWidth||!innerHeight)return;
    width=innerWidth;height=innerHeight;
    const ratio=Math.min(devicePixelRatio,1.65,Math.sqrt(3150000/(width*height)));
    renderer.setDrawingBufferSize(width,height,ratio);
    film.setSize(canvas.width,canvas.height);
    camera.aspect=width/height;
  }
  function draw(t){
    if(width!==innerWidth||height!==innerHeight)resize();
    const loc=location(site);
    const [x,y,z,X,Y,Z,size,minAspect]=loc.views[index];
    const theta=Math.atan2(x-X,z-Z)+angle,radius=Math.hypot(x-X,z-Z);
    camera.position.set(X+radius*Math.sin(theta),y,Z+radius*Math.cos(theta));
    const span=size*zoom*Math.max(1,minAspect/camera.aspect);
    const target=Y+lift;
    const slope=Math.atan2(target-y,radius);
    camera.fov=2*Math.atan(span/(2*radius))*180/Math.PI;
    camera.lookAt(X,target,Z);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    const horizon=.5-Math.tan(slope)*radius/span;
    const skyScale=span/(site?radius*.63:915);
    U.scale.value.set(skyScale*camera.aspect,skyScale);
    U.horizon.value=horizon;
    if(site||index===3){
      U.shore.value=-10;U.shoreAngle.value=0;
    }else{
      const shoreDistance=Math.max(1,(camera.position.z-290)/Math.cos(theta));
      U.shore.value=.5-Math.tan(slope+Math.atan2(y,shoreDistance))*radius/span;
      U.shoreAngle.value=-Math.sin(theta)*y/shoreDistance*camera.aspect;
    }
    U.damage.value.set(Chronicle.tower(t,0).hit,Chronicle.tower(t,1).hit);U.clock.value=t;
    loc.update(t,camera,index);cast(loc);
    renderer.setRenderTarget(film);renderer.render(loc.scene,camera);
    renderer.setRenderTarget(null);renderer.render(post,camera);
  }
  const clamp=Chronicle.clamp;
  return {
    draw,
    select(i,id=0){site=id;index=i;angle=lift=0;zoom=1},
    orbit(dx,dy){
      angle=clamp(angle-dx/width*.65,-.43,.43);
      const size=location(site).views[index][6];
      lift=clamp(lift+dy/height*size*zoom,-size*.35,size*.46);
    },
    scale(k){zoom=clamp(zoom*k,.45,1.36)}
  };
}
