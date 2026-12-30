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
 function square(i,x=1,y=1,atlas=source){
  const t=paint(512,512,c=>{
   const w=atlas.naturalWidth/2;
   c.drawImage(atlas,i%2*w+4,Math.floor(i/2)*w+4,w-8,w-8,0,0,512,512)
  });
  t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.repeat.set(x,y);return t
 }
 const craft=(i,x,y)=>square(i,x,y,document.querySelector('#craft'));
 const wild=(i,x,y)=>square(i,x,y,document.querySelector('#wild'));
 const mat=(color,map=null,opt={})=>new T.MeshPhongMaterial({color,map,shininess:9,specular:0x252324,...opt});
 const flat=(color,opt={})=>new T.MeshBasicMaterial({color,...opt});
 const ashlar=square(0),mineral=square(1,3,1),filigree=craft(1,3,1),barkMap=wild(1,2,2),roof=craft(2,2,1),lime=craft(0,2,1);
 const stone=mat(0xebe0ca,ashlar,{bumpMap:ashlar,bumpScale:.07}),rock=mat(0xaaa7a9,mineral,{bumpMap:mineral,bumpScale:.12}),
 marble=mat(0xfff7e9,lime,{bumpMap:lime,bumpScale:.041}),iron=mat(0x25242a),bronze=mat(0xfbbd86,filigree,{bumpMap:filigree,bumpScale:.035,shininess:38,specular:0xc98a45}),
 gold=mat(0xffc564,null,{shininess:56,specular:0xffe9bd,emissive:0x392006}),tile=mat(0xa4cdd2,roof,{bumpMap:roof,bumpScale:.095}),
 cloth=mat(0xb72f1a,null,{side:T.DoubleSide}),bark=mat(0xe1bc93,barkMap,{bumpMap:barkMap,bumpScale:.18}),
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
 // Generate a second index buffer over the same vertex grid. Preserve UV
 // seams, end rows, winding and sharp boundaries. No second copy of vertices.
 const simpler=new WeakMap();
 function coarse(g){
  if(simpler.has(g))return simpler.get(g);
  const p=g.parameters;
  let nx,ny;
  if(g.type==='PlaneGeometry'||g.type==='SphereGeometry'){
   nx=p.widthSegments;ny=p.heightSegments
  }else if(g.type==='TorusGeometry'){
   nx=p.tubularSegments;ny=p.radialSegments
  }else return null;
  if(!g.index||nx<4||ny<4||nx+ny<10)return null;
  const grid=[],idx=g.index.array,w=nx+1;
  const dx=nx>25?3:nx>=6?2:1,dy=ny>25?3:ny>=6?2:1;
  const area=(a,b,c)=>(b%w-a%w)*(Math.floor(c/w)-Math.floor(a/w))-(c%w-a%w)*(Math.floor(b/w)-Math.floor(a/w));
  const positive=area(idx[0],idx[1],idx[2])>0;
  for(let y=0;y<ny;y+=dy)for(let x=0;x<nx;x+=dx){
   const a=y*w+x,b=a+Math.min(nx-x,dx),c=Math.min(y+dy,ny)*w+x,d=c+b-a;
   if(positive)grid.push(a,b,c,b,d,c);else grid.push(a,c,b,b,c,d)
  }
  simpler.set(g,grid);return grid
 }
 function detail(root,fine){
  root.traverse(o=>{
   if(!o.isMesh)return;
   const g=o.geometry,n=g.userData.full;
   if(n)g.setDrawRange(fine?0:n,fine?n:g.index.count-n)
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
   const pos=new Float32Array(size*3),normal=new Float32Array(size*3),uv=new Float32Array(size*2),ix=[],lod=[];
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
    const reduced=coarse(o.geometry);
    const count=index?index.count:a.position.count;
    for(let i=0;i<count;i++){
     const j=(index?index.array[i]:i)+start;
     ix.push(j);if(!reduced)lod.push(j)
    }
    if(reduced)for(const j of reduced)lod.push(j+start);
    start+=a.position.count;o.removeFromParent()
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(normal,3));
   g.setAttribute('uv',new T.BufferAttribute(uv,2));if(lod.length<ix.length*.91){
    g.userData.full=ix.length;
    g.setDrawRange(0,ix.length);g.setIndex(ix.concat(lod))
   }else g.setIndex(ix);
   mesh(root,g,m)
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
 const relief=craft(1,1,1);
 const chased=mat(0xffdfac,relief,{bumpMap:relief,bumpScale:.062,shininess:47,specular:0xe9a454});
 const glass=[0x1b8eb4,0x146061,0xcf732e].map(color=>mat(color,null,{emissive:color,emissiveIntensity:.36,side:T.DoubleSide,transparent:true,opacity:.77}));
 const fineRing=new T.TorusGeometry(1,.026,8,72);
 shared.add(fineRing);
 function rose(p,x,y,z,r){
  const g=group(p,x,y,z);g.scale.setScalar(r);
  for(const k of [1.04,.94,.31])mesh(g,fineRing,k===.94?gold:bronze,0,0,0,k,k,k);
  for(let j=0;j<12;j++){
   const q=group(g);q.rotation.z=TAU*j/12;
   const petal=(u,v)=>[(u-.5)*.282*sin(PI*v),.27+.66*v,-.031];
   surface(q,glass[j%3],4,10,petal);
   for(let side of [0,1])limb(q,gold,Array.from({length:6},(_,i)=>petal(side,i/5)),.019,.011,5);
   gem(q,j%2?gold:moon,0,.65,.012,.038,.134,.048);
   gem(q,chased,0,.99,.015,.062,.137,.069)
  }
  mesh(g,new T.CircleGeometry(.32,36),glass[0]);
  for(let j=0;j<8;j++){
   const q=group(g);q.rotation.z=TAU*j/8;
   gem(q,gold,0,.122,.045,.038,j%2?.116:.211,.061)
  }
  oval(g,sun,0,0,.061,.09,.09,.065)
 }
 function arch(p,x,y,z,r,h,rich=false){
  const g=group(p,x,y,z);
  for(const side of [-1,1]){
   const X=r*side;
   column(g,X,0,h,r*.129);
   const rail=(u,scale=1,z=0)=>[X*((1+cos(1.19*u)*scale)*1.59-2.18),h+r*1.67*scale*sin(1.19*u),r*z];
   const pts=(scale,z)=>Array.from({length:10},(_,j)=>rail(j/9,scale,z));
   limb(g,stone,pts(1,0),r*.149,r*.147);
   for(let j=0;j<13;j++){
    const a=(j+.5)*1.19/13,v=rail((j+.5)/13);
    const piece=group(g,...v);piece.rotation.z=side*Math.atan2(1.59*sin(a),1.67*cos(a));
    box(piece,j%4?marble:stone,0,0,0,r*.323,r*.141,r*.324);
    for(const s of [-1,1])gem(piece,j%3?bronze:gold,0,0,s*r*.169,r*.062,r*.044,r*.022)
   }
   if(!rich)continue;
   for(const f of [-1,1]){
    limb(g,bronze,pts(1.09,f*.149),r*.039,r*.039,6);
    limb(g,gold,pts(.928,f*.164),r*.017,r*.017,6)
   }
   const turret=group(g,X,h,0);
   tube(turret,chased,0,r*.067,0,r*.207,r*.153);
   cone(turret,tile,0,.435*r,0,r*.235,r*.632);
   cone(turret,gold,0,.85*r,0,.04*r,.31*r);
   for(let j=0;j<6;j++){
    const a=TAU*j/6;
    rod(turret,gold,[r*.221*sin(a),r*.177,r*.221*cos(a)],[0,r*.761,0],r*.009)
   }
   limb(g,bronze,[[X,h-r*.064,0],[X*.75,h+.31*r,0],[X*.51,h+.648*r,0],[X*.24,h+.696*r,0]],r*.046,r*.027);
   ring(g,gold,side*r*.673,h+r*.601,0,.142*r);
   for(const k of [-1,1]){
    const f=group(g,X,0,k*r*.138);
    for(let j=0;j<5;j++){
     const b=group(f);b.rotation.y=(j-2)*.32;
     gem(b,chased,0,h-r*.343,r*.026*k,r*.047,r*.19,r*.061)
    }
   }
  }
  gem(g,chased,0,h+1.55*r,0,r*.148,r*.34,r*.214);
  gem(g,moon,0,h+1.61*r,r*.208,r*.035,r*.103,r*.031);
  if(rich)rose(g,0,h+.852*r,0,r*.432);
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
 return {detail,chased,rose,craft,wild,shared,put,group,mesh,paint,square,mat,flat,box,tube,oval,gem,cone,rod,limb,ring,surface,bake,aura,column,arch,banner,spire,stone,rock,marble,bronze,gold,iron,tile,cloth,bark,sun,moon,fire,voidMat,snow,haloTex}
}
