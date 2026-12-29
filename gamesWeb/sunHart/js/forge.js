'use strict';
function Forge(T){
 const {sin,cos,PI}=Math,TAU=PI*2,source=document.querySelector('#relics');
 const {Group,Mesh,Vector3}=T;
 const put=(p,o,x=0,y=0,z=0)=>{p.add(o);o.position.set(x,y,z);return o};
 const group=(p,...v)=>put(p,new Group(),...v);
 function paint(w,h,fn){
  const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
 }
 function square(i,x=1,y=1){
  const t=paint(512,512,c=>{
   const w=source.width/2;
   c.drawImage(source,i%2*w+4,Math.floor(i/2)*w+4,w-8,w-8,0,0,512,512)
  });
  t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.repeat.set(x,y);return t
 }
 const mat=(color,map=null,opt={})=>new T.MeshPhongMaterial({color,map,shininess:9,specular:0x252324,...opt});
 const flat=(color,opt={})=>new T.MeshBasicMaterial({color,...opt});
 const ashlar=square(0),mineral=square(1,3,1),filigree=square(3,2,1);
 const stone=mat(0xebe0ca,ashlar,{bumpMap:ashlar,bumpScale:.07}),rock=mat(0xaaa7a9,mineral,{bumpMap:mineral,bumpScale:.12}),
 marble=mat(0xffedd7),iron=mat(0x25242a),bronze=mat(0xab7334,filigree,{shininess:38,specular:0xc98a45}),
 gold=mat(0xffc564,null,{shininess:56,specular:0xffe9bd,emissive:0x392006}),tile=mat(0x24535b,mineral),
 cloth=mat(0xb72f1a,null,{side:T.DoubleSide}),bark=mat(0x674536,mineral),
 sun=flat(0xffe69a),moon=flat(0x84f5ff),fire=flat(0xff7033),voidMat=mat(0x131624),snow=mat(0xfff8e6);
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,12),orb=new T.SphereGeometry(1,16,10),
 needle=new T.ConeGeometry(1,1,8),chunk=new T.DodecahedronGeometry(1,0),band=new T.TorusGeometry(1,.05,6,32);
 function mesh(p,g,m,x=0,y=0,z=0,a=1,b=1,c=1){
  const o=put(p,new Mesh(g,m),x,y,z);o.scale.set(a,b,c);o.castShadow=o.receiveShadow=!m.transparent;return o
 }
 const box=(p,m,x,y,z,a,b,c)=>mesh(p,cube,m,x,y,z,a,b,c);
 const tube=(p,m,x,y,z,r,h)=>mesh(p,cyl,m,x,y,z,r,h,r);
 const oval=(p,m,x,y,z,a,b,c)=>mesh(p,orb,m,x,y,z,a,b,c);
 const gem=(p,m,x,y,z,a,b,c)=>mesh(p,chunk,m,x,y,z,a,b,c);
 const cone=(p,m,x,y,z,r,h)=>mesh(p,needle,m,x,y,z,r,h,r);
 const ring=(p,m,x,y,z,r)=>mesh(p,band,m,x,y,z,r,r,r);
 function rod(p,m,a,b,r,end=r){
  const u=new Vector3(...a),v=new Vector3(...b),q=u.clone().lerp(v,.5);
  const obj=mesh(p,end===r?cyl:new T.CylinderGeometry(end/r,1,1,8),m,q.x,q.y,q.z,r,v.distanceTo(u),r);
  obj.quaternion.setFromUnitVectors(new Vector3(0,1,0),v.sub(u).normalize());return obj
 }
 function surface(p,m,w,h,fn){
  const g=new T.PlaneGeometry(1,1,w,h),a=g.attributes.position;
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++)a.setXYZ(j*(w+1)+i,...fn(i/w,j/h));
  g.computeVertexNormals();return mesh(p,g,m)
 }
 function limb(p,m,path,r0,r1=.018,n=8){
  const curve=new T.CatmullRomCurve3(path.map(a=>new Vector3(...a))),N=path.length*3,frames=curve.computeFrenetFrames(N,false);
  return surface(p,m,n,N,(u,v)=>{
   const i=Math.round(v*N),r=r1+(r0-r1)*(1-v)**.8;
   return curve.getPointAt(v).addScaledVector(frames.normals[i],r*cos(u*TAU)).addScaledVector(frames.binormals[i],-r*sin(u*TAU)).toArray()
  })
 }
 // Merge static architecture in local coordinates, leaving independently animated groups outside.
 function bake(root){
  const sets=new Map();
  root.updateWorldMatrix(true,true);
  const inv=root.matrixWorld.clone().invert();
  root.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh)return;
   if(!sets.has(o.material))sets.set(o.material,[]);sets.get(o.material).push(o)
  });
  for(const [m,list] of sets){
   if(list.length<2)continue;
   const size=list.reduce((n,o)=>n+o.geometry.attributes.position.count,0);
   const pos=new Float32Array(size*3),normal=new Float32Array(size*3),uv=new Float32Array(size*2),ix=[];
   const t=new T.Matrix4(),nm=new T.Matrix3(),v=new Vector3();
   let start=0;
   for(const o of list){
    const {attributes:a,index}=o.geometry;
    t.multiplyMatrices(inv,o.matrixWorld);nm.getNormalMatrix(t);
    for(let i=0;i<a.position.count;i++){
     const j=i+start;
     v.fromBufferAttribute(a.position,i).applyMatrix4(t).toArray(pos,j*3);
     v.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm).toArray(normal,j*3);
     uv[2*j]=a.uv.getX(i);uv[2*j+1]=a.uv.getY(i)
    }
    if(index)for(let i=0;i<index.count;i++)ix.push(index.getX(i)+start);
    else for(let i=0;i<a.position.count;i++)ix.push(start+i);
    start+=a.position.count;o.removeFromParent()
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(normal,3));
   g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(ix);mesh(root,g,m)
  }
  // Remove empty transform nodes left by batching instead of updating them every frame.
  const groups=[];root.traverse(o=>{if(o!==root&&o.isGroup)groups.push(o)});
  for(const g of groups.reverse())if(!g.children.length)g.removeFromParent();
  return root
 }
 const shared=new Set([cube,cyl,orb,needle,chunk,band]);
 const haloTex=paint(128,128,g=>{
  const a=g.createRadialGradient(64,64,0,64,64,64);
  for(const [k,v] of [[0,1],[.12,.64],[.34,.19],[.67,.044],[1,0]])a.addColorStop(k,'rgba(255,255,255,'+v+')');
  g.fillStyle=a;g.fillRect(0,0,128,128)
 });
 function aura(p,color,x,y,z,size,power=.76){
  const m=new T.SpriteMaterial({map:haloTex,color,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:power,fog:false});
  const o=put(p,new T.Sprite(m),x,y,z);o.scale.set(size,size,1);return o
 }
 function spire(p,x,y,z,r,h,rich=false){
  const o=group(p,x,y,z);
  tube(o,stone,0,h*.42,0,r*.83,h*.84);
  for(let i=0;i<3;i++)tube(o,i===1?bronze:marble,0,h*(.78+.035*i),0,r*(.94+i*.057),h*.041);
  cone(o,tile,0,h*1.08,0,r*1.13,h*.46);
  cone(o,gold,0,h*1.345,0,r*.2,h*.21);
  if(rich)for(let i=0;i<8;i++){
   const f=group(o);f.rotation.y=i*PI/4;
   box(f,voidMat,0,h*.58,r*.808,r*.32,h*.26,.08);
   box(f,sun,0,h*.61,r*.843,r*.08,h*.16,.08);
   tube(f,marble,r*.43,h*.41,r*.74,r*.13,h*.84);
   cone(f,gold,r*.43,h*.9,r*.74,r*.15,h*.22)
  }
 }
 function column(p,x,z,h,r=.5){
  tube(p,stone,x,h/2,z,r,h);
  if(h>3){
   for(const y of [1.02,h-1]){
    tube(p,bronze,x,y,z,r*1.064,.167);
    for(const sign of [-1,1])tube(p,gold,x,y+sign*.092,z,r*1.086,.021)
   }
   for(let j=0;j<8;j++){
    const a=j*PI/4;
    gem(p,gold,x+sin(a)*r*1.07,h-1,z+cos(a)*r*1.07,.061,.176,.061)
   }
  }
  for(const [y,f,d] of [[.22,1.56,.44],[.55,1.27,.23],[.78,1.1,.12],[h-.61,1.14,.24],[h-.35,1.35,.17],[h-.13,1.48,.28]]){
   tube(p,d===.44||d===.28?marble:bronze,x,y,z,r*f,d)
  }
  for(let j=0;j<6;j++)tube(p,marble,x+cos(j*PI/3)*r,h*.5,z+sin(j*PI/3)*r,r*.091,h-.98)
 }
 function arch(p,x,y,z,r,h,rich=false){
  const g=group(p,x,y,z);
  for(const side of [-1,1]){
   column(g,r*side,0,h,r*.129);
   const arc=[[r*side,h,0],[r*side*.91,h+r*.61,0],[r*side*.57,h+r*1.08,0],[0,h+r*1.55,0]];
   limb(g,stone,arc,r*.2,r*.144);
   if(rich){
    limb(g,gold,arc.map(([a,b])=>[a,b,r*.17]),r*.042,r*.036);
    cone(g,tile,side*r,h+.55*r,0,r*.21,r*1.22);
    rod(g,bronze,[side*r,h,0],[side*r*.52,h+r*.9,0],r*.035);
    ring(g,bronze,side*r*.67,h+r*.65,0,.115*r)
   }
  }
  gem(g,gold,0,h+1.55*r,0,r*.145,r*.34,r*.146);
  if(rich){
   ring(g,bronze,0,h+.82*r,0,.39*r);
   for(let i=0;i<8;i++)ring(g,gold,.24*r*cos(i*PI/4),h+.82*r+.24*r*sin(i*PI/4),0,.15*r)
  }
  return g
 }
 const damask=paint(512,1024,c=>{
  const rand=Trail.random(89),red=c.createLinearGradient(0,0,512,0);
  for(const [u,k] of [[0,'#3d0609'],[.24,'#a6150c'],[.4,'#b82714'],[.63,'#8d100e'],[.91,'#c13013'],[1,'#701315']])red.addColorStop(u,k);
  c.fillStyle=red;c.fillRect(0,0,512,1024);
  for(let i=0;i<1024;i++){
   c.fillStyle=i%2?'#f4965612':'#1e060926';c.fillRect(i*.5,0,1,1024);c.fillRect(0,i,512,1)
  }
  for(let i=0;i<8000;i++){
   c.fillStyle=rand()<.5?'#f4965618':'#18050823';c.fillRect(rand()*512,rand()*1024,1,rand()*16)
  }
  c.strokeStyle=c.fillStyle='#ffe0a0';
  function sign(x,y,a,b){c.beginPath();c.moveTo(x,y-b);c.lineTo(x+a,y);c.lineTo(x,y+b);c.lineTo(x-a,y);c.closePath();c.fill()}
  for(const s of [-1,1]){
   for(let i=0;i<27;i++)sign(256+s*210,18+i*38,8,12);
   for(const d of [193,227])c.fillRect(256+s*d,0,3,1012);
   c.lineWidth=9;c.beginPath();c.moveTo(256,576);c.bezierCurveTo(256+s*105,451,256+s*113,409,256+s*79,364);
   c.bezierCurveTo(256+s*31,310,256+s*172,255,256+s*126,160);c.stroke();
   c.lineWidth=6;c.beginPath();c.moveTo(256+s*96,294);c.quadraticCurveTo(256+s*163,282,256+s*166,198);c.stroke();
   c.beginPath();c.moveTo(256+s*87,429);c.quadraticCurveTo(256+s*176,332,256+s*158,302);c.stroke();
   for(let j=0;j<4;j++)sign(256+s*(126-j*28),526+j*53,6,23)
  }
  sign(256,528,13,131);sign(256,735,16,54);sign(256,843,6,15);
  for(const r of [24,41,62]){
   c.lineWidth=r===24?12:3;c.beginPath();c.arc(256,262,r,0,TAU);c.stroke()
  }
  for(let i=0;i<24;i++)sign(256+74*sin(i*TAU/24),262+74*cos(i*TAU/24),2,5)
 });
 const silk=mat(0xffffff,damask,{side:T.DoubleSide,bumpMap:damask,bumpScale:.012,shininess:16,specular:0x633729});
 function banner(p,x,y,z,r=1){
  const f=group(p,x,y,z);
  rod(f,gold,[-1.4*r,0,0],[1.4*r,0,0],.056*r);
  const fn=(u,v)=>[(u*2-1)*r+v*v*.48*r,-r*(v*4.1+v**8*(.98-Math.abs(2*u-1)*.93)),r*(.24+v*.37+.114*sin(u*18+v*3)+.14*sin(v*6))];
  surface(f,silk,32,30,fn);
  for(const u of [0,1]){
   limb(f,bronze,Array.from({length:15},(_,i)=>fn(u,i/14)),r*.018,r*.019,4);
   const s=u*2-1;
   gem(f,gold,1.43*r*s,0,0,.19*r,.104*r,.104*r);
   for(let j=0;j<2;j++){
    const x=(.83-.56*j)*s*r;
    rod(f,bronze,[x,.01,0],[x,-.089,.28*r],.042*r)
   }
  }
  for(let j=0;j<=24;j++){
   const [x,y,z]=fn(j/24,1);
   rod(f,j%2?gold:bronze,[x,y,z],[x+.033*r,y-(.08+j%3*.049)*r,z],.016*r,.006*r)
  }
 }
 return {shared,put,group,mesh,paint,square,mat,flat,box,tube,oval,gem,cone,rod,limb,ring,surface,bake,aura,column,arch,banner,spire,stone,rock,marble,bronze,gold,iron,tile,cloth,bark,sun,moon,fire,voidMat,snow,haloTex}
}
