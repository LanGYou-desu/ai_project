'use strict';
const T=THREE,canvas=document.getElementById('world'),scene=new T.Scene(),cam=new T.PerspectiveCamera(39,innerWidth/innerHeight,.7,2600);
const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',preserveDrawingBuffer:true});
const painter=paint(T,renderer,scene,cam);
function attach(parent,pos,col,idx){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
  g.setAttribute('pigment',new T.BufferAttribute(col,4));g.setIndex(new T.BufferAttribute(idx,1));
  parent.add(new T.Mesh(g,painter.surface))
}
function init(){
 const world=voxelField(),count=buildCitadel(world);
 const stats=world.mesh((...args)=>attach(scene,...args));
 window.info={...count,...stats};
 painter.bake()
}
function look(x,y,z,a,b,c,fov=39){
 cam.position.set(x,y,z);cam.lookAt(a,b,c);cam.fov=fov;cam.updateProjectionMatrix()
}
function resize(){
    if(!innerWidth||!innerHeight)return;
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
 renderer.setDrawingBufferSize(innerWidth,innerHeight,Math.min(devicePixelRatio,1.8,Math.sqrt(2100000/(innerWidth*innerHeight))))
}
init();resize();addEventListener('resize',resize);
const update=controls();let time=0;
const animate=floatWorld(T,scene,painter,cam,attach);
function frame(ms){update(Math.min(.3,ms/1000-time));time=ms/1000;animate(time);painter.draw(ms/1000);requestAnimationFrame(frame)}
frame(0);window.cityReady=true;document.getElementById('loading').remove();
