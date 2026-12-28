'use strict';
// Pack all surfaces in one sRGB atlas. glTF UVs start at the top left.
async function exportVessel(a,art){
  const m=Clay.mesh(a),count=m.side.length;
  const atlas=document.createElement('canvas');
  atlas.width=art.width;atlas.height=art.height+128;
  const ctx=atlas.getContext('2d');
  ctx.fillStyle=Clay.glazes[a.glaze][1];ctx.fillRect(0,0,atlas.width,atlas.height);
  ctx.drawImage(art,0,0);
  ctx.fillStyle='#b28862';ctx.fillRect(0,atlas.height-64,atlas.width,64);
  const image=new Uint8Array(await (await new Promise(resolve=>atlas.toBlob(resolve))).arrayBuffer());
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<count;i++){
    const v=m.side[i]>0?(1-m.uv[2*i+1])*(art.height-1)+.5:art.height+(m.side[i]<0?96:32);
    m.uv[i*2+1]=v/atlas.height;
    for(let j=0;j<3;j++){
      const n=i*3+j;
      m.pos[n]/=100;
      min[j]=Math.min(m.pos[n],min[j]);max[j]=Math.max(m.pos[n],max[j]);
    }
  }
  const doc={asset:{version:'2.0',generator:'Taoran Studio'},scene:0,scenes:[{nodes:[0]}],
    nodes:[{name:Clay.forms[a.form][0],mesh:0}],
    meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,TEXCOORD_0:2},indices:3,material:0}]}],
    materials:[{name:Clay.glazes[a.glaze][0],pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:.49-Clay.glazes[a.glaze][5]*.31}}],
    images:[{bufferView:4,mimeType:'image/png'}],textures:[{source:0,sampler:0}],samplers:[{wrapS:10497,wrapT:33071}],
    buffers:[],bufferViews:[],accessors:[]};
  const chunks=[m.pos,m.normal,m.uv,m.index,image];
  let size=0;
  chunks.forEach((chunk,i)=>{
    const view={buffer:0,byteOffset:size,byteLength:chunk.byteLength};
    if(i<4){
      view.target=i===3?34963:34962;
      const acc={bufferView:i,componentType:i===3?(chunk.BYTES_PER_ELEMENT===2?5123:5125):5126,count:i===3?chunk.length:count,type:['VEC3','VEC3','VEC2','SCALAR'][i]};
      if(i===0)Object.assign(acc,{min,max});
      doc.accessors.push(acc);
    }
    doc.bufferViews.push(view);size+=(chunk.byteLength+3)&~3;
  });
  doc.buffers.push({byteLength:size});
  const json=new TextEncoder().encode(JSON.stringify(doc)),padded=(json.length+3)&~3;
  const file=new Uint8Array(28+padded+size);
  new Uint32Array(file.buffer,0,5).set([0x46546c67,2,file.length,padded,0x4e4f534a]);
  file.fill(32,20,20+padded);file.set(json,20);
  new Uint32Array(file.buffer,20+padded,2).set([size,0x004e4942]);
  chunks.forEach((chunk,i)=>file.set(new Uint8Array(chunk.buffer),28+padded+doc.bufferViews[i].byteOffset));
  return new Blob([file],{type:'model/gltf-binary'});
}
