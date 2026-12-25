'use strict';
// Write a static, untextured GLB. Each part has local indices and linear vertex colours.
function glb(model){
  const regions=(typeof Atlas!=='undefined'?Atlas:require('./model.js')).areas;
  const {blocks,w,h,id}=model;
  const parts=new Map();
  for(const b of blocks){
    const ix=Math.round(b[0])+(w>>1),iz=Math.round(b[2])+(h>>1);
    const n=(model.grid[ix+iz*w]&31)||0;
    const name=regions[n]?.[0]||'海岸与附属建筑';
    if(!parts.has(name))parts.set(name,[]);
    parts.get(name).push(b);
  }
  const water=[0x287c99,0x172b53,0x332839,0x155774,0x612f35,0x6f9ea8,0x282951][id];
  parts.set('水面与底座',[[0,-2.05,0,w+16,2,h+16,water]]);
  const doc={asset:{version:'2.0',generator:'Teyvat Voxel Atlas'},scene:0,scenes:[{nodes:[]}],
    nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[],materials:[{pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:1}}]};
  const bin=new ArrayBuffer((blocks.length+1)*(8*16+36*4));
  let offset=0;
  function add(array,componentType,count,type,range={}){
    const index=doc.bufferViews.length;
    doc.bufferViews.push({buffer:0,byteOffset:array.byteOffset,byteLength:array.byteLength,target:type==='SCALAR'?34963:34962});
    doc.accessors.push({bufferView:index,componentType,count,type,...range});return index;
  }
  const faces=[0,2,1,1,2,3,4,5,6,5,7,6, 0,4,2,4,6,2,1,3,5,5,3,7, 0,1,4,4,1,5,2,6,3,3,6,7];
  const linear=Array.from({length:256},(_,i)=>Math.round(255*(i<=10?i/3294.6:((i/255+.055)/1.055)**2.4)));
  for(const [name,group] of parts){
    const count=group.length*8;
    const coords=new Float32Array(bin,offset,count*3);offset+=coords.byteLength;
    const colors=new Uint8Array(bin,offset,count*4);offset+=colors.byteLength;
    const indices=new Uint32Array(bin,offset,group.length*36);offset+=indices.byteLength;
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    group.forEach(([x,y,z,a,b,c,color],i)=>{
      for(let n=0;n<8;n++){
        const v=i*8+n;
        coords[3*v]=x+(n&1?a:-a)/2;coords[3*v+1]=y+(n&2?b:0);coords[3*v+2]=z+(n&4?c:-c)/2;
        for(let j=0;j<3;j++){
          const t=coords[3*v+j];min[j]=Math.min(min[j],t);max[j]=Math.max(max[j],t);
          colors[v*4+j]=linear[(color>>((2-j)*8))&255];
        }
        colors[v*4+3]=255;
      }
      for(let j=0;j<36;j++)indices[i*36+j]=i*8+faces[j];
    });
    const POSITION=add(coords,5126,count,'VEC3',{min,max});
    const COLOR_0=add(colors,5121,count,'VEC4',{normalized:true});
    const idx=add(indices,5125,indices.length,'SCALAR');
    doc.scenes[0].nodes.push(doc.nodes.length);
    doc.nodes.push({name,mesh:doc.meshes.length});
    doc.meshes.push({name,primitives:[{attributes:{POSITION,COLOR_0},indices:idx,material:0}]});
  }
  doc.buffers.push({byteLength:offset});
  const json=new TextEncoder().encode(JSON.stringify(doc)),n=(json.length+3)&~3;
  const result=new Uint8Array(28+n+offset);
  new Uint32Array(result.buffer,0,5).set([0x46546c67,2,result.length,n,0x4e4f534a]);
  result.fill(32,20,20+n);result.set(json,20);
  new Uint32Array(result.buffer,20+n,2).set([offset,0x004e4942]);
  result.set(new Uint8Array(bin),28+n);
  return result;
}
if(typeof module!=='undefined')module.exports=glb;
