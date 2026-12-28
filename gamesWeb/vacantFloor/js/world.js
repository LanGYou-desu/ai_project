'use strict';
// A weak starter makes the two tubes dip and recover at slightly different times.
// Use elapsed seconds so the recovery doesn't depend on the frame rate.
function tubeLevel(phase){
  const ramp=u=>{
    u=Math.min(1,Math.max(0,u));
    return u*u*(3-2*u);
  };
  const dip=(start,low,end)=>ramp((phase-start)/(low-start))-ramp((phase-low)/(end-low));
  return 1-.81*dip(0,.055,.16)-.67*dip(.22,.29,.46);
}

function makeWorld(canvas,image,lite=false){
  const T=THREE;
  const renderer=new T.WebGLRenderer({canvas,antialias:!lite,powerPreference:lite?'default':'high-performance'});
  const gl=renderer.getContext();
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(68,1,.036,45);
  const mirror=new T.WebGLRenderTarget(512,288);
  const atlas=new T.Texture(image);
  atlas.needsUpdate=true;atlas.anisotropy=8;
  const {texture,regions}=lettering(T);
  const U={};
  for(const [key,value] of Object.entries({atlas,signs:texture,mirrorMap:null,reflections:true,time:0,alarm:0,
      flip:1,lightOn:0,tubes:new T.Vector2(1,1),exposure:1,panic:0,res:new T.Vector2(),beam:new T.Vector3()}))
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
  let lastWidth,lastHeight,lastRatio,lastLow;
  function resize(low){
    // Never clear a paused canvas on a resize event. Resize immediately before
    // drawing, and ignore the temporary zero viewport of a minimized window.
    if(!innerWidth||!innerHeight)return;
    if(innerWidth===lastWidth&&innerHeight===lastHeight&&devicePixelRatio===lastRatio&&low===lastLow)return;
    camera.aspect=innerWidth/innerHeight;
    camera.fov=camera.aspect<1?81:68;
    camera.updateProjectionMatrix();
    const budget=low?960*540:1600*900;
    const scale=Math.min(devicePixelRatio,low?1:1.6,Math.sqrt(budget/(innerWidth*innerHeight)));
    renderer.setSize(Math.max(1,Math.round(innerWidth*scale)),Math.max(1,Math.round(innerHeight*scale)),false);
    renderer.getDrawingBufferSize(U.res.value);
    if(low)mirror.dispose();
    else mirror.setSize(Math.ceil(U.res.value.x*.48),Math.ceil(U.res.value.y*.48));
    lastWidth=innerWidth;lastHeight=innerHeight;lastRatio=devicePixelRatio;lastLow=low;
  }
  function draw(p,t,settings){
    if(gl.isContextLost())return;
    resize(!!settings.lite);
    camera.position.set(p.x,1.56+p.bob,p.z);
    camera.rotation.set(p.pitch,p.yaw,p.bob*.28,'YXZ');
    camera.getWorldDirection(U.beam.value);
    ghost.visible=p.moving;
    ghost.position.set(p.gx,.012*Math.sin(t*6.),p.gz);
    ghost.rotation.z=.038*Math.sin(t*4.3);
    ghost.rotation.y=Math.atan2(p.x-p.gx,p.z-p.gz);
    U.time.value=t;U.lightOn.value=+p.torch;
    U.exposure.value=settings.brightness;
    const phase=t%8.1-4;
    if(settings.steady)U.tubes.value.set(1,1);
    else U.tubes.value.set(tubeLevel(phase),tubeLevel(phase-.055));
    U.panic.value=p.danger;
    // Reflect the geometry through the plane. The floor must never sample its own target.
    U.reflections.value=!settings.lite;
    U.mirrorMap.value=null;
    if(!settings.lite){
      renderer.setRenderTarget(mirror);
      U.flip.value=scene.scale.y=-1;floor.visible=false;
      try{renderer.render(scene,camera);}
      finally{
        renderer.setRenderTarget(null);
        U.flip.value=scene.scale.y=1;floor.visible=true;
      }
      U.mirrorMap.value=mirror.texture;
    }
    renderer.render(scene,camera);
  }
  const sample=new Uint8Array(8*8*4);
  function blank(){
    if(gl.isContextLost())return true;
    if(gl.drawingBufferWidth<8||gl.drawingBufferHeight<8)return false;
    // Even shadowed surfaces contain grain. Only an entirely empty patch is
    // suspect. Read immediately after the main pass, before browser compositing.
    gl.readPixels((gl.drawingBufferWidth>>1)-4,(gl.drawingBufferHeight>>1)-4,8,8,gl.RGBA,gl.UNSIGNED_BYTE,sample);
    for(let i=0;i<sample.length;i+=4)if(sample[i]|sample[i+1]|sample[i+2])return false;
    return true;
  }
  function dispose(){
    for(const mesh of scene.children)mesh.geometry.dispose();
    atlas.dispose();texture.dispose();mirror.dispose();mat.dispose();renderer.dispose();
    if(!gl.isContextLost())renderer.forceContextLoss();
  }
  return {change,draw,blank,dispose};
}
