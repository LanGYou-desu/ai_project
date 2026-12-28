'use strict';
const canvas=document.getElementById('view'),notice=document.getElementById('notice');
function studio(T){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,4,-4,.1,70);
 const kit=toolkit(T),{V,group,object}=kit,stage=group(scene),pot=garden(kit,stage),mapleTree=maple(kit,stage,pot);
 const light=new T.DirectionalLight(0xfff1dc,2.73);
 light.position.set(-5,10,4);light.target.position.set(0,2.4,0);
 light.castShadow=true;
 Object.assign(light.shadow.camera,{left:-6.3,right:6.3,top:6.3,bottom:-6.3,near:.5,far:25});
 light.shadow.mapSize.set(2048,2048);light.shadow.bias=-.00021;light.shadow.normalBias=.012;
 const back=new T.DirectionalLight(0xffefd5,2.08);back.position.set(1,4,-5);
 scene.add(new T.HemisphereLight(0xfff9f1,0xceb8a3,2.01),light,light.target,back);
 const floor=object(scene,new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:.12,color:0x5b4533}));
 floor.material.onBeforeCompile=s=>{

  s.fragmentShader=s.fragmentShader.replace('getShadowMask() )','getShadowMask() ) * (1.-smoothstep(.055,.098,length(vFloorUV-.5)))');
  s.vertexShader='varying vec2 vFloorUV;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFloorUV=uv;');
  s.fragmentShader='varying vec2 vFloorUV;\n'+s.fragmentShader
 };
 floor.rotation.x=-Math.PI/2;floor.castShadow=false;
 function paper(shadow){
  const surface=document.createElement('canvas');surface.width=surface.height=shadow?256:2048;
  const ctx=surface.getContext('2d'),L=surface.width;
  const grad=ctx.createRadialGradient(L*(shadow?.5:.42),L*.5,0,L*.5,L*.5,L*(shadow?.5:.73));
  grad.addColorStop(0,shadow?'#251205cc':'#fffdf6');
  grad.addColorStop(.66,shadow?'#43210679':'#f4f0e6');
  grad.addColorStop(1,shadow?'#40240800':'#e3ded1');
  ctx.fillStyle=grad;ctx.fillRect(0,0,L,L);
  if(!shadow){
   const image=ctx.getImageData(0,0,L,L),d=image.data;
   for(let i=0;i<d.length;i+=4){
    const k=kit.rand(-3,3);for(let j=0;j<3;j++)d[i+j]+=k
   }
   ctx.putImageData(image,0,0)
  }
  const tex=new T.CanvasTexture(surface);tex.colorSpace=T.SRGBColorSpace;return tex
 }
 scene.background=paper(false);
 const ao=object(scene,new T.PlaneGeometry(7.35,5.1),new T.MeshBasicMaterial({map:paper(true),transparent:true,depthWrite:false}),0,.002,0);
 ao.rotation.x=-Math.PI/2;ao.castShadow=ao.receiveShadow=false;
 const target=V();
 const frost={value:0};
 // The snow line follows upward normals, including the ridges of the trunk.
 const materials=new Set();
 stage.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)materials.add(o.material)});
 for(const material of materials)material.onBeforeCompile=s=>{
  s.uniforms.frost=frost;
  s.vertexShader='varying vec3 vLocal;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal=position;');
  s.fragmentShader='varying vec3 vLocal; uniform float frost;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    vec3 nWorld=inverseTransformDirection(normal,viewMatrix);
    float fleck=.09*sin(vLocal.x*67.0+vLocal.z*42.)+.08*sin(vLocal.z*119.+vLocal.y*79.);
    float snow=smoothstep(.49,.8,nWorld.y+fleck)*frost*smoothstep(1.28,1.41,vLocal.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.8,.86),snow);
  `)
 };
 function season(i){
  frost.value=i===3?1:0;light.color.set(i===3?0xe8f1ff:0xfff1dc);
  back.color.set(i===3?0xddeaff:0xffefd5);mapleTree.season(i)
 }
 let yaw=-.04,pitch=.224,zoom=1,panX=0,panY=0;
 function frame(width,height,print=false){
  const ratio=width/height,extent=Math.max(print?8.7:9.58,9.9/ratio)/zoom;
  camera.top=extent/2;camera.bottom=-extent/2;camera.right=extent*ratio/2;camera.left=-camera.right;
  target.set(Math.cos(yaw)*panX,(print?3.39:2.99)+panY,-Math.sin(yaw)*panX);
  camera.updateProjectionMatrix()
 }
 function orbit(dx,dy){
  yaw=(yaw-dx)%(Math.PI*2);pitch=T.MathUtils.clamp(pitch+dy,.066,1.45);
  frame(innerWidth,innerHeight);draw()
 }
 function pan(dx,dy){
  const unit=2*camera.top/innerHeight;
  panX=T.MathUtils.clamp(panX-unit*dx,-4.2,4.2);
  panY=T.MathUtils.clamp(panY+unit*dy,-3.2,4.3);
  frame(innerWidth,innerHeight);draw()
 }
 function magnify(scale,x=innerWidth/2,y=innerHeight/2){
  const next=T.MathUtils.clamp(zoom*scale,.72,5);
  const shift=zoom/next-1;zoom=next;
  pan((x-innerWidth/2)*shift,(y-innerHeight/2)*shift)
 }
 function home(){yaw=-.04;pitch=.224;zoom=1;panX=panY=0;frame(innerWidth,innerHeight);draw()}
 function draw(){
  const c=18*Math.cos(pitch);
  camera.position.set(Math.sin(yaw)*c,18*Math.sin(pitch),Math.cos(yaw)*c).add(target);
  camera.lookAt(target);renderer.render(scene,camera)
 }
 function size(width=innerWidth,height=innerHeight,dpr=Math.min(devicePixelRatio,2)){
  renderer.setSize(Math.round(width*dpr),Math.round(height*dpr),false);
  frame(width,height);draw()
 }
 function change(){renderer.shadowMap.needsUpdate=true;draw()}
 // Orthographic tiles avoid allocating a multisampled 5K framebuffer.
 function print(){
  const portrait=innerWidth<innerHeight,w=portrait?2880:5120,h=portrait?5120:2880;
  const out=document.createElement('canvas');out.width=w;out.height=h;
  const context=out.getContext('2d'),bg=scene.background;
  const count=renderer.capabilities.maxTextureSize>=2560?2:4;
  try{
   renderer.setSize(w/count,h/count,false);frame(w,h,true);
   bg.repeat.set(1/count,1/count);
   for(let j=0;j<count;j++)for(let i=0;i<count;i++){
    const x=w*i/count,y=h*j/count;
    bg.offset.set(i/count,1-(j+1)/count);
    camera.setViewOffset(w,h,x,y,w/count,h/count);draw();
    context.drawImage(canvas,x,y)
   }
   if(renderer.getContext().isContextLost())throw Error('WebGL context lost');
  }finally{
   camera.clearViewOffset();bg.repeat.set(1,1);bg.offset.set(0,0);size()
  }
  return out
 }
 renderer.shadowMap.needsUpdate=true;
 addEventListener('resize',()=>size());
 return {renderer,scene,camera,draw,size,change,mapleTree,pot,season,orbit,magnify,pan,home,print}
}
let art;
try{art=studio(THREE)}catch(e){
 notice.textContent='无法启动 3D 画面，请开启浏览器硬件加速后重试。';throw e
}
