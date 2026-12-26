'use strict';
function makeWorld(canvas,image){
  const T=THREE;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(68,1,.036,45);
  const mirror=new T.WebGLRenderTarget(512,288);
  const atlas=new T.Texture(image);
  atlas.needsUpdate=true;atlas.anisotropy=8;
  const {texture,regions}=lettering(T);
  const U={};
  for(const [key,value] of Object.entries({atlas,signs:texture,mirrorMap:null,time:0,alarm:0,
      flip:1,lightOn:0,pulse:1,exposure:1,panic:0,res:new T.Vector2(),beam:new T.Vector3()}))
    U[key]={value};
  const mat=new T.ShaderMaterial({...shading,uniforms:U,side:T.DoubleSide});
  const batch=()=>models(T,mat,regions);
  const floorModel=batch(),visitor=batch();
  floorModel.sheet(0,0,-10.5,3.1,21,2,0,-Math.PI/2,0,[0,0,1,7]);
  figure(visitor);
  const floor=floorModel.finish(),ghost=visitor.finish();
  scene.add(floor,ghost);
  let room,kind;
  function change(a){
    if(a===kind)return;
    if(room){scene.remove(room);room.geometry.dispose();}
    const b=batch();corridor(b,a);
    room=b.finish();scene.add(room);
    kind=a;U.alarm.value=+(a==='dark');
  }
  function resize(){
    camera.aspect=innerWidth/innerHeight;
    camera.fov=camera.aspect<1?81:68;
    camera.updateProjectionMatrix();
    const scale=Math.min(devicePixelRatio,1.6,Math.sqrt(2073600/(innerWidth*innerHeight)));
    renderer.setSize(Math.round(innerWidth*scale),Math.round(innerHeight*scale),false);
    renderer.getDrawingBufferSize(U.res.value);
    mirror.setSize(Math.ceil(U.res.value.x*.48),Math.ceil(U.res.value.y*.48));
  }
  resize();window.addEventListener('resize',resize);
  function draw(p,t,settings){
    camera.position.set(p.x,1.56+p.bob,p.z);
    camera.rotation.set(p.pitch,p.yaw,p.bob*.28,'YXZ');
    camera.getWorldDirection(U.beam.value);
    ghost.visible=p.moving;
    ghost.position.set(p.gx,.012*Math.sin(t*6.),p.gz);
    ghost.rotation.z=.038*Math.sin(t*4.3);
    ghost.rotation.y=Math.atan2(p.x-p.gx,p.z-p.gz);
    U.time.value=t;U.lightOn.value=+p.torch;
    U.exposure.value=settings.brightness;
    U.pulse.value=settings.steady?1:(t%8.1<.21?.56+.41*Math.cos(t*59):1);
    U.panic.value=p.danger;
    // Reflect the geometry through the plane. The floor must never sample its own target.
    renderer.setRenderTarget(mirror);
    U.mirrorMap.value=null;
    U.flip.value=scene.scale.y=-1;floor.visible=false;
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    U.flip.value=scene.scale.y=1;floor.visible=true;
    U.mirrorMap.value=mirror.texture;
    renderer.render(scene,camera);
  }
  return {change,draw};
}
