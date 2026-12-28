'use strict';
// Geometry and light helpers. Static batches keep the number of draw calls small.
const T=THREE, V=(...a)=>new T.Vector3(...a), pi=Math.PI;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(56,1,.04,12000);
const renderer=new T.WebGLRenderer({canvas:document.querySelector('#view'),antialias:true,alpha:false});
// Adapt only the interactive WebGL buffer. The DOM, maps and exported
// panoramas retain their own fixed resolution. Ignore pauses and loading.
let renderScale=1,elapsedFrames=0,elapsedMs=0;
function paceRenderer(ms){
  if(document.hidden||ms<1||ms>1000)return;
  elapsedFrames++;elapsedMs+=ms;
  if(elapsedFrames<14||elapsedMs<1100)return;
  const cost=elapsedMs/elapsedFrames;
  elapsedFrames=elapsedMs=0;
  const next=cost>55?Math.max(.67,renderScale-.17):cost<23?Math.min(1,renderScale+.085):renderScale;
  if(Math.abs(next-renderScale)>.001){renderScale=next;resize()}
}
function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,1950/innerWidth,Math.sqrt(2600000/Math.max(1,innerWidth*innerHeight)))*renderScale);
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize',resize);
resize();
function seeded(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
function place(p,obj,x=0,y=0,z=0){
  p.add(obj); obj.position.set(x,y,z); return obj;
}
const group=(p,...a)=>place(p,new T.Group(),...a);
const mats=new Map();
function paint(hex){
  if(typeof hex==='object') return hex;
  if(!mats.has(hex))mats.set(hex,new T.MeshStandardMaterial({color:hex,roughness:.77}));
  return mats.get(hex);
}
const neon=color=>new T.MeshBasicMaterial({color});
const mesh=(p,geom,c,...a)=>place(p,new T.Mesh(geom,paint(c)),...a);
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,24,16);
function block(p,c,x,y,z,w,h,d){
  const o=mesh(p,cube,c,x,y,z);o.scale.set(w,h,d);return o;
}
function oval(p,c,x,y,z,w,h,d){
  const o=mesh(p,sphere,c,x,y,z);o.scale.set(w,h,d);return o;
}
const unitRod=new T.CylinderGeometry(1,1,1,16);
function rod(p,c,a,b,r,t=r){
  const d=V(...b).sub(V(...a)),length=d.length();
  const geo=t===r?unitRod:new T.CylinderGeometry(t,r,length,16);
  const o=mesh(p,geo,c,...V(...a).lerp(V(...b),.5).toArray());
  if(geo===unitRod)o.scale.set(r,length,r);
  o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;
}
function cable(p,c,r,...a){
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(a.map(v=>V(...v))),a.length*6,r,7,false),c);
}
// Rounded stitched fabric with variable widths and depths by height.
function shell(p,c,x,y,z,rows,sides=24){
  const points=[],ids=[];
  rows.forEach(([h,w,d,dz=0],i)=>{
    for(let j=0;j<sides;j++){
      let a=2*pi*j/sides,k=i*sides+j,l=i*sides+(j+1)%sides;
      const round=v=>Math.sign(v)*Math.pow(Math.abs(v),.72);
      points.push(round(Math.sin(a))*w,h,round(Math.cos(a))*d+dz);
      if(i)ids.push(k-sides,l-sides,k,k,l-sides,l);
    }
  });
  return mesh(p,geometry(points,ids),c,x,y,z);
}
function geometry(pos,indices,colors){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  if(indices)geo.setIndex(indices);
  if(colors)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();return geo;
}
function texture(n,draw){
  const can=document.createElement('canvas');can.width=can.height=n;
  draw(can.getContext('2d'),n);return new T.CanvasTexture(can);
}
const soft=texture(128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  for(const [p,a] of [[0,1],[.13,.69],[.42,.2],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')');
  c.fillStyle=g;c.fillRect(0,0,128,128);
});
function halo(p,c,x,y,z,w,opacity=.8){
  const o=place(p,new T.Sprite(new T.SpriteMaterial({color:c,map:soft,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity})),x,y,z);
  o.scale.set(w,w,1);return o;
}
function particles(n,size,c){
  const geo=new T.BufferGeometry(),a=new T.BufferAttribute(new Float32Array(n*3),3);
  geo.setAttribute('position',a);
  const obj=place(scene,new T.Points(geo,new T.PointsMaterial({color:c,size,map:soft,opacity:.83,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
  obj.frustumCulled=false;return {a,obj};
}
function label(p,word,x,y,z,width){
  const map=texture(256,(c,n)=>{
    c.fillStyle='white';c.font='bold 48px Arial';c.textAlign='center';c.fillText(word,128,147);
  });
  const tag=mesh(p,new T.PlaneGeometry(width,width),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z);
  return tag;
}
function clearGroup(p){
  const dispose=new Set(),shared=new Set(mats.values());
  p.traverse(o=>{
    if(o.geometry&&o.geometry!==cube&&o.geometry!==sphere&&o.geometry!==unitRod&&!o.isSprite)dispose.add(o.geometry);
    if(o.material&&!shared.has(o.material)){
      dispose.add(o.material);
      if(o.material.map&&o.material.map!==soft)dispose.add(o.material.map);
    }
  });
  dispose.forEach(x=>x.dispose());p.clear();
}
function projected(position){
  const v=position.clone().project(camera);
  return {x:(v.x+1)*innerWidth/2,y:(1-v.y)*innerHeight/2,visible:v.z<1&&v.z>0};
}

