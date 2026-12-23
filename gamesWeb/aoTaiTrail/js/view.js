'use strict';
let eyes=true,panoramic=false,lens=65;
const bearing=$('bearing').getContext('2d');
const bearingNames=['北','东北','东','东南','南','西南','西','西北'];
function drawHeading(){
  const degrees=(90+g.yaw*180/pi)%360;
  bearing.clearRect(0,0,660,94);
  bearing.textAlign='center';
  for(let a=Math.floor(degrees/5)*5-50;a<=degrees+50;a+=5){
    const x=330+(a-degrees)*6.7;
    bearing.globalAlpha=1-smoothEdge(Math.abs(x-330)/330);
    bearing.fillStyle=a%360===0?'#ffbf68':'white';
    bearing.fillRect(x,50,2,a%15===0?17:8);
    if(a%15===0){
      const d=((a%360)+360)%360;
      bearing.font=d%45?'18px Consolas':'bold 21px Microsoft YaHei';
      bearing.fillText(d%45?d:bearingNames[d/45],x,38);
    }
  }
  bearing.globalAlpha=1;bearing.fillStyle='#ffc376';
  bearing.beginPath();bearing.moveTo(330,64);bearing.lineTo(320,79);bearing.lineTo(340,79);bearing.fill();
}
function smoothEdge(t){return ecology.smooth(.59,1,t)}
function fieldOfView(fov){
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
}
function switchPanorama(){
  if(home||blocked())return;
  document.activeElement?.blur();
  panoramic=!panoramic;
  lastMouse=null;if(!panoramic)resumeMouse();
  document.body.classList.toggle('panorama',panoramic);
  $('photoBar').hidden=!panoramic;
  keys.clear();
  if(document.pointerLockElement)document.exitPointerLock();
  if(panoramic)toast('移动鼠标环视 · 滚轮变焦 · P 返回徒步');
  else $('toast').hidden=true;
}
$('pano').onclick=switchPanorama;$('leavePhoto').onclick=switchPanorama;
$('capture').onclick=()=>{
  // Six faces at one simulation time. Resample on the GPU. readPixels reads
  // the bottom row first, so invert latitude while writing the target.
  if(!panoramic)return;
  frame(clock.value,0);
  const w=3072,h=w/2;
  const cubeMap=new T.WebGLCubeRenderTarget(1024);
  const capture=new T.CubeCamera(.05,12000,cubeMap);
  const target=new T.WebGLRenderTarget(w,h,{depthBuffer:false});
  const pass=new T.Scene(),quad=new T.PlaneGeometry(2,2);
  const mat=new T.ShaderMaterial({
    uniforms:{env:{value:cubeMap.texture},yaw:{value:g.yaw}},
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      uniform samplerCube env;uniform float yaw;varying vec2 st;
      void main(){
        float a=(st.x-.5)*6.28318531+yaw,b=(.5-st.y)*3.14159265;
        gl_FragColor=textureCube(env,vec3(sin(a)*cos(b),sin(b),-cos(a)*cos(b)));
      }`
  });
  const previous=renderer.getRenderTarget();
  try{
    capture.position.copy(camera.position);capture.update(renderer,scene);
    mesh(pass,quad,mat).frustumCulled=false;
    renderer.setRenderTarget(target);
    renderer.render(pass,new T.OrthographicCamera(-1,1,1,-1,0,2));
    const pixels=new Uint8Array(w*h*4);
    renderer.readRenderTargetPixels(target,0,0,w,h,pixels);
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer),w,h),0,0);
    canvas.toBlob(blob=>{
      if(!blob){toast('浏览器无法导出此图');return}
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);link.download='鳌太线-360-'+Math.round(height(g.x,g.z))+'m.jpg';
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),20000);
    },'image/jpeg',.955);
  }catch(e){console.error(e);toast('显存不足，未能保存全景图')}
  finally{renderer.setRenderTarget(previous);cubeMap.dispose();target.dispose();quad.dispose();mat.dispose()}
};
function focusOn(goal){
  if(dist(goal)<1)return;
  g.yaw=compass(goal);
  const d=Math.max(1,dist(goal));
  pitch=clamp(-Math.atan2(height(goal.x,goal.z)-height(g.x,g.z),d)+.075,-1.1,1.13);
}
function eyeFrame(t,motion,brace){
  const stride=Math.min(1,motion/3.8),phase=g.walked*4.26;
  const bob=panoramic?0:stride*.026*Math.cos(phase*2)+.003*Math.sin(t*1.8);
  fieldOfView(lens);
  const h=height(g.x,g.z);
  camera.position.set(g.x,h+1.64+bob-(brace?.14:0),g.z);
  camera.rotation.set(-pitch,-g.yaw,0,'YXZ');
  drawHeading();
}
function visitSpot(index){
  const spot=ecology.vistas[index];
  const state=Object.assign(start(spot.i,true),{x:spot.x,z:spot.z,yaw:spot.yaw,spot:index});
  state.waypoint={x:spot.x,z:spot.z,title:spot.name};
  enter(state);
  const lake=ecology.tarns[index-3];
  if(lake){
    g.yaw=compass(lake);
    pitch=Math.atan2(height(g.x,g.z)+1.64-lake.level,dist(lake));
  }else pitch=.084;
}
function landscapeMenu(){
  panel('自由探索　/　植被与湖泊','选择观景点','同一片山地的五个海拔样区。草地、裸岩与林地参考卫星地表分类，林木高度是群落估计。',
    [...ecology.vistas.map((p,i)=>[p.name+'　·　'+Math.round(height(p.x,p.z))+' m',()=>visitSpot(i),'']),['返回',explore]],explore);
}

