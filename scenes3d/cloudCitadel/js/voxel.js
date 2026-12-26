'use strict';
// A one-cell air border allows each face to read its neighbour without branching.
function voxelField(width=640,depth=576,height=304){
 const W=width+2,D=depth+2,A=W*D,ox=width/2+1,oz=depth/2+1;
 const vox=new Uint8Array(A*(height+2)),ceil=new Uint16Array(A);
 const palette=[0,0xffce71,0xff4822,0x64c7cb],index=new Map(palette.map((v,i)=>[v,i]));
 const stats={cubes:0,faces:0,quads:0,chunks:0,clipped:0};
 function ink(c){
  if(index.has(c))return index.get(c);
  if(palette.length===256)throw Error('调色板已满');
  index.set(c,palette.length);palette.push(c);return palette.length-1
 }
 // Integer boxes are half-open. Air erases an earlier fill, including tunnel openings.
 function fill(x,y,z,w,h,d,c){
  if(w<=0||h<=0||d<=0)return;
  x=Math.floor(x)+ox;y=Math.floor(y)+1;z=Math.floor(z)+oz;
  const X=x+w,Y=y+h,Z=z+d;
  if(x<1||y<1||z<1||X>=W||Y>height+1||Z>=D){stats.clipped++;return}
  const k=ink(c);
  for(let j=z;j<Z;j++){
   const a=j*W+x;
   for(let i=a;i<a+w;i++)if(Y>ceil[i])ceil[i]=Y;
   for(let v=a+y*A,end=a+Y*A;v<end;v+=A)vox.fill(k,v,v+w)
  }
 }
 function get(x,y,z){
  if(x<-width/2||x>=width/2||z<-depth/2||z>=depth/2||y<0||y>=height)return 0;
  return palette[vox[(y+1)*A+(z+oz)*W+x+ox]]
 }
 // Greedily join coplanar exposed rectangles of equal material, bounded by a district.
 function mesh(send){
  const S=64,SS=S*S,marks=new Uint8Array(SS*(height+2));
  const ux=[0,0,0,0,1,1],uy=[1,1,0,0,0,0],uz=[0,0,1,1,0,0];
  const vx=[0,0,1,1,0,0],vy=[0,0,0,0,1,1],vz=[1,1,0,0,0,0];
  const step=[-1,1,-A,A,-W,W],du=[A,A,W,W,1,1],dv=[W,W,1,1,A,A];
  const mu=[SS,SS,S,S,1,1],mv=[S,S,1,1,SS,SS];
  stats.cubes=stats.faces=stats.quads=stats.chunks=0;
  for(let bx=1;bx<W-1;bx+=S)for(let bz=1;bz<D-1;bz+=S){
   const ex=Math.min(W-1,bx+S),ez=Math.min(D-1,bz+S);
   let maxY=1;
   for(let z=bz;z<ez;z++)for(let x=bx;x<ex;x++)maxY=Math.max(maxY,ceil[z*W+x]);
   if(maxY<2)continue;
   marks.fill(0,0,maxY*SS);
   const pos=[],colors=[],tri=[];
   for(let y=1;y<maxY;y++)for(let z=bz;z<ez;z++){
    let i=y*A+z*W+bx,j=y*SS+(z-bz)*S;
    for(let x=bx;x<ex;x++,i++,j++){
     const c=vox[i];if(!c)continue;
     stats.cubes++;
     if(vox[i-1]&&vox[i+1]&&vox[i-A]&&vox[i+A]&&vox[i-W]&&vox[i+W])continue;
     for(let f=0;f<6;f++){
      const bit=1<<f,delta=step[f];
      if(vox[i+delta]||marks[j]&bit)continue;
      const U=f<2?maxY-y:f<4?ez-z:ex-x,V=f<2?ez-z:f<4?ex-x:maxY-y;
      let u=1,v=1;
      for(;u<U;u++){
       const k=i+du[f]*u;
       if(vox[k]!==c||vox[k+delta]||marks[j+mu[f]*u]&bit)break
      }
      rows:for(;v<V;v++)for(let a=0;a<u;a++){
       const k=i+dv[f]*v+du[f]*a;
       if(vox[k]!==c||vox[k+delta]||marks[j+mv[f]*v+mu[f]*a]&bit)break rows
      }
      for(let b=0;b<v;b++)for(let a=0;a<u;a++)marks[j+b*mv[f]+a*mu[f]]|=bit;
      stats.faces+=u*v;stats.quads++;
      const X=x-ox+(f===1),Y=y-1+(f===3),Z=z-oz+(f===5),base=pos.length/3;
      const rgb=palette[c],tag=f+(c<=3?8*c:0);
      for(let n=0;n<4;n++){
       const a=n===1||n===2?u:0,b=n>=2?v:0;
       pos.push(X+ux[f]*a+vx[f]*b,Y+uy[f]*a+vy[f]*b,Z+uz[f]*a+vz[f]*b);
       colors.push(rgb>>16,rgb>>8&255,rgb&255,tag)
      }
      if(f%2)tri.push(base,base+1,base+2,base,base+2,base+3);
      else tri.push(base,base+2,base+1,base,base+3,base+2)
     }
    }
   }
   if(pos.length){
    send(new Int16Array(pos),new Uint8Array(colors),pos.length/3<65536?new Uint16Array(tri):new Uint32Array(tri));
    stats.chunks++
   }
  }
  return stats
 }
 return {fill,get,mesh,stats,palette}
}
if(typeof module!=='undefined')module.exports=voxelField;
