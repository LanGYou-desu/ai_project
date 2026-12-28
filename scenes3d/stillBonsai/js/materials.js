'use strict';
function toolkit(T){
 const {sin,cos,floor,abs,min,max,PI}=Math,tau=2*PI;
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),color=k=>new T.Color(k);
 let seed=5015;
 const rand=(a=0,b=1)=>a+(b-a)*((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const pick=list=>list[floor(rand(0,list.length))];
 const table=Float32Array.from({length:65536},()=>rand(-1,1));
 function n(x,y){
  const i=floor(x),j=floor(y),a=i&255,b=(i+1)&255,p=(j&255)<<8,q=((j+1)&255)<<8;
  let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  return (1-v)*(table[p+a]*(1-u)+table[p+b]*u)+v*(table[q+a]*(1-u)+table[q+b]*u)
 }
 function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
 }
 const mat=(k,more={})=>new T.MeshStandardMaterial({color:k,roughness:.83,...more});
 function object(parent,geo,material,x=0,y=0,z=0){
  const q=new T.Mesh(geo,material);q.castShadow=true;q.receiveShadow=true;
  q.position.set(x,y,z);parent.add(q);return q
 }
 function texture(type,size){
  const data=new Uint8Array(size*size*4);
  for(let i=0;i<size;i++)for(let j=0;j<size;j++){
   const x=j/size,y=i/size,id=(i*size+j)*4;
   let v=0;
   if(type==='bark'){
    const u=x*76+n(9*x,6*y)*2+n(x*37,y*11)*.71+n(90*x,45*y)*.29;
    const fold=abs(n(u,y*14)),pore=abs(n(u*2.3,y*27));
    v=161+68*n(u*.4,y*4)+26*n(u*3,y*83)-108*Math.exp(-fold*7)-76*Math.exp(-pore*11)+rand(-25,25);
   }else if(type==='clay'){
    const t=n(x*55,y*15),f=n(x*172,y*32),g=n(x*335,y*66);
    v=204+20*t+13*f+12*g+rand(-16,16)+6*sin(y*339)+rand()**62*-119;
   }else{
    v=150+57*n(x*6,y*7)+32*n(x*22,y*23)+23*n(x*85,y*85)+rand(-39,39)
   }
   const q=max(8,min(255,v));
   data[id]=data[id+1]=data[id+2]=q;data[id+3]=255
  }
  const t=new T.DataTexture(data,size,size,T.RGBAFormat);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  t.generateMipmaps=true;t.needsUpdate=true;return t
 }
 const bark=texture('bark',768),clay=texture('clay',512),stone=texture('stone',384);
 const barkMat=mat(0xffffff,{map:bark,bumpMap:bark,bumpScale:.086,vertexColors:true,side:T.DoubleSide});
 const plain=mat(0xffffff,{vertexColors:true,side:T.DoubleSide});
 const metal=mat(0xd8a153,{metalness:.42,roughness:.37});
 function batch(){
  const pos=[],col=[],idx=[],uv=[];
  function vertex(p,k,u=0,v=0){
   pos.push(p.x,p.y,p.z);col.push(k.r,k.g,k.b);uv.push(u,v);return pos.length/3-1
  }
  function triangle(a,b,c,k){
   idx.push(vertex(a,k),vertex(b,k),vertex(c,k))
  }
  function quad(a,b,c,d){idx.push(a,b,d,b,c,d)}
  function finish(g,material=plain){
   const geo=new T.BufferGeometry();
   for(const [name,data,size] of [['position',pos,3],['color',col,3],['uv',uv,2]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
   geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
   return object(g,geo,material)
  }
  return {vertex,triangle,quad,finish}
 }
 function profile(g,points,m,ratio=1,sides=128){
  const geo=new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),sides);
  const o=object(g,geo,m);o.scale.z=ratio;return o
 }
 function drum(g,m,x,y,z,r,h,top=r,sides=24){
  return object(g,new T.CylinderGeometry(top,r,h,sides),m,x,y,z)
 }
 function stoneMesh(g,m,x,y,z,rx,ry,rz,detail=2){
  const geo=new T.DodecahedronGeometry(1,detail),p=geo.attributes.position;
  const a=rand(0,200),cols=[];
  for(let j=0;j<p.count;j++){
   const u=p.getX(j),v=p.getY(j),w=p.getZ(j);
   const q=n(u*2+v+a,w*2+v)*.23+n(u*5-v*3,w*4+a)*.082;
   const t=1+q;
   p.setXYZ(j,rx*(u*t-v*.14),ry*(v*t+.096*n(a+u*4,w*4)),rz*w*t);
   const k=max(.19,.68+.29*v+q*1.4+.14*n(20*w,14*v+a));
   cols.push(k,k,k)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
  const o=object(g,geo,m,x,y,z);o.rotation.y=a;return o
 }
 return {T,V,rand,pick,n,color,group,mat,object,batch,profile,drum,stoneMesh,plain,barkMat,metal,stone,clay,tau}
}
