'use strict';
// Coordinates in local scene units, Y is up. Angles run from +Z toward +X.
const T=THREE, V=(...v)=>new T.Vector3(...v), {PI,sin,cos,pow,sqrt,abs,max,min,floor}=Math, TAU=PI*2;
const polar=(r,a,y=0)=>V(r*sin(a),y,r*cos(a));
const plus=(p,x=0,y=0,z=0)=>V(p.x+x,p.y+y,p.z+z);
const radial=(p,r,a,y=0)=>polar(r,a,y).add(p);
const mix=(a,b,f)=>a+(b-a)*f;
let seed;
function rand(a=0,b=1){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return mix(a,b,seed/4294967296);
}
const pick=list=>list[floor(rand(0,list.length))];
const rgb=c=>typeof c==='number'?[(c>>16)/255,(c>>8&255)/255,(c&255)/255]:c;
const tint=(c,s)=>rgb(c).map(x=>x*s);
const blend=(a,b,x)=>rgb(a).map((v,i)=>mix(v,rgb(b)[i],x));
const ROCK=1,LEAF=2,WATER=3,FALL=4,LIGHT=5,ICE=6,UP=7;
let mesh, movers, haze, instances;
// Keep a detailed prototype and a cheaper silhouette for each kind of repeated building.
function prototypeMesh(draw){
 const old=mesh;mesh=new Batch();draw();const geometry=mesh.geometry();mesh=old;
 return geometry;
}
function instance(id,p,a,scale,draw){
 if(!instances.has(id))instances.set(id,{near:prototypeMesh(()=>draw(true)),far:prototypeMesh(()=>draw(false)),cells:new Map()});
 const cell=floor((Math.atan2(p.x,p.z)+PI)*12/PI);
 const {cells}=instances.get(id);
 if(!cells.has(cell))cells.set(cell,[]);
 const matrix=new T.Matrix4().makeRotationY(a).scale(scale).setPosition(p);
 cells.get(cell).push(matrix);
}
class Batch {
  constructor(){this.p=[];this.c=[];this.idx=[]}
  vert(p,c,k=0){
    this.p.push(p.x,p.y,p.z);
    const col=rgb(c); this.c.push(col[0],col[1],col[2],k);
    return this.p.length/3-1;
  }
  face(points,c,k=0){
    const i=this.vert(points[0],c,k);
    for(let j=1;j<points.length;j++){
      this.vert(points[j],c,k);
      if(j>1)this.idx.push(i,i+j-1,i+j);
    }
  }
  grid(n,m,fn,wrap=true){
    const off=this.p.length/3,w=wrap?n:n+1;
    for(let j=0;j<=m;j++)for(let i=0;i<w;i++){
      fn(i/n,j/m,i,j);
      if(j && i<n){
        let a=off+(j-1)*w+i,b=off+(j-1)*w+(i+1)%w;
        this.idx.push(a,b,a+w,b,b+w,a+w);
      }
    }
  }
  geometry(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    geo.setAttribute('pigment',new T.Float32BufferAttribute(this.c,4));
    geo.setIndex(this.idx); geo.computeVertexNormals();geo.computeBoundingSphere();
    return geo;
  }
}
function moving(position,make,animate){
  const old=mesh; mesh=new Batch();make();
  movers.push({position,geometry:mesh.geometry(),animate});
  mesh=old;
}
function box(p,w,h,d,c,a=0,k=0){
  let corners=[];
  for(let y of [-1,1])for(let [x,z] of [[-1,1],[1,1],[1,-1],[-1,-1]])
    corners.push(plus(p,(cos(a)*x*w+sin(a)*z*d)/2,y*h/2,(cos(a)*z*d-sin(a)*x*w)/2));
  for(let i=0;i<4;i++){
    let j=(i+1)%4;mesh.face([corners[i],corners[j],corners[j+4],corners[i+4]],c,k);
  }
  mesh.face(corners.slice(4),c,k);mesh.face(corners.slice(0,4),c,k);
}
// Profile rows are [height, radius, optional color, optional z radius].
function lathe(p,rows,c,n=12,k=0,a0=0){
  mesh.grid(n,rows.length-1,(u,v,i,j)=>{
    const [h,r,col=c,rz=r]=rows[j],a=a0+u*TAU;
    mesh.vert(plus(p,r*sin(a),h,rz*cos(a)),col,k);
  });
}
function drum(p,h,r,s,c,n=12,k=0,a=0){
  lathe(p,[[0,0],[0,r],[h,s],[h,0]],c,n,k,a);
}
function ell(p,x,y,z,c,n=8,k=0,rough=0){
  mesh.grid(n,max(4,floor(n*.57)),(u,v)=>{
    const t=(v-.5)*PI,r=cos(t)*(rough?rand(1-rough,1+rough):1);
    mesh.vert(plus(p,x*r*sin(u*TAU),sin(t)*y,z*r*cos(u*TAU)),tint(c,.66+.44*v),k);
  });
}
function tube(points,radius,c,n=6,k=0){
  let axis;
  mesh.grid(n,points.length-1,(u,v,i,j)=>{
    const dir=points[min(j+1,points.length-1)].clone().sub(points[max(j-1,0)]).normalize();
    if(!axis)axis=abs(dir.y)<.92?V(0,1,0):V(1,0,0);
    const side=V().crossVectors(dir,axis).normalize();
    axis=V().crossVectors(side,dir).normalize();
    const r=Array.isArray(radius)?radius[j]:radius;
    mesh.vert(points[j].clone().addScaledVector(axis,r*cos(u*TAU)).addScaledVector(side,r*sin(u*TAU)),c,k);
  });
}
function pole(p,q,r,c,s=r,n=6,k=0){tube([p,q],[r,s],c,n,k)}
function arc(p,rad,thick,c,a=0,from=0,to=TAU,k=0,ratio=1){
  const pts=[],count=Math.ceil((to-from)*6);
  for(let i=0;i<=count;i++){
    let t=mix(from,to,i/count);
    pts.push(radial(p,rad*cos(t),a+PI/2,rad*sin(t)*ratio));
  }
  tube(pts,thick,c,7,k);
}
function ring(p,r,w,c,k=0,n=36){
  tube(Array.from({length:n+1},(_,i)=>radial(p,r,TAU*i/n)),w,c,6,k);
}
function cable(p,q,sag,thick=.065,c=0x423a35){
  let points=[];
  for(let i=0;i<=20;i++)points.push(plus(p.clone().lerp(q,i/20),0,-sag*sin(i*PI/20)));
  tube(points,thick,c,4);
  return points;
}
function at(p,a){return (x,y,z)=>plus(p,x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a))}
function model(index){
  seed=37417+index*307;mesh=new Batch();movers=[];haze=[];instances=new Map();
  builders[index]();
  const geometry=mesh.geometry();
  mesh=null;
  return {geometry,movers,haze,instances};
}
const clamp=(x,a,b)=>max(a,min(x,b));
