'use strict';
// Export the same exterior quads as the viewer, grouped into independently selectable chunks.
const fs=require('node:fs');
const voxelField=require('./js/voxel'),buildCitadel=require('./js/citadel');
function glb(field){
 const doc={asset:{version:'2.0',generator:'Cloud Citadel'},scene:0,scenes:[{nodes:[]}],nodes:[],
  meshes:[],materials:[{name:'Painted stone and timber',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.9}}],
  buffers:[{byteLength:0}],bufferViews:[],accessors:[]};
 const binary=[];
 function add(data,componentType,count,type,extra={}){
  const byteLength=data.byteLength,bufferView=doc.bufferViews.length;
  doc.bufferViews.push({buffer:0,byteOffset:doc.buffers[0].byteLength,byteLength,target:type==='SCALAR'?34963:34962});
  doc.buffers[0].byteLength+=byteLength;
  binary.push(Buffer.from(data.buffer,data.byteOffset,byteLength));
  return doc.accessors.push({bufferView,componentType,count,type,...extra})-1
 }
 const linear=Uint8Array.from({length:256},(_,i)=>Math.round(255*(i<11?i/3294.6:Math.pow((i/255+.055)/1.055,2.4))));
 field.mesh((pos,col,tri)=>{
  const min=[Infinity,Infinity,Infinity],max=min.map(v=>-v);
  for(let i=0;i<pos.length;i++){
   const j=i%3;min[j]=Math.min(min[j],pos[i]);max[j]=Math.max(max[j],pos[i])
  }
  for(let j=0;j<col.length;j++)col[j]=j%4===3?255:linear[col[j]];
  const POSITION=add(Float32Array.from(pos),5126,pos.length/3,'VEC3',{min,max});
  const COLOR_0=add(col,5121,pos.length/3,'VEC4',{normalized:true});
  const indices=add(tri,tri.BYTES_PER_ELEMENT===2?5123:5125,tri.length,'SCALAR');
  const mesh=doc.meshes.length;
  doc.scenes[0].nodes.push(mesh);doc.nodes.push({mesh,name:'district_'+mesh});
  doc.meshes.push({primitives:[{attributes:{POSITION,COLOR_0},indices,material:0}]})
 });
 const json=Buffer.from(JSON.stringify(doc)),pad=(4-json.length%4)%4,binLength=doc.buffers[0].byteLength;
 const header=Buffer.alloc(20),chunk=Buffer.alloc(8);
 header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+pad+binLength,8);
 header.writeUInt32LE(json.length+pad,12);header.write('JSON',16);
 chunk.writeUInt32LE(binLength);chunk.write('BIN',4);
 return Buffer.concat([header,json,Buffer.alloc(pad,32),chunk,...binary])
}
if(require.main===module){
 const field=voxelField();buildCitadel(field);
 const out=process.argv[2]||'cloudCitadel.glb';
 fs.writeFileSync(out,glb(field),{flag:'wx'});console.log(out,field.stats.quads,'quads')
}
module.exports=glb;
