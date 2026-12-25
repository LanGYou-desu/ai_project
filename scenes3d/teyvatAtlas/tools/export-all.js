'use strict';
const fs=require('node:fs');
const path=require('node:path');
const data=require('../data/world.js');
const atlas=require('../js/model.js');
const glb=require('../js/export.js');

const dir=path.resolve(process.argv[2]||'GLB');
fs.mkdirSync(dir,{recursive:true});
const files=data.map(m=>path.join(dir,m.name+'.glb'));
const existing=files.find(f=>fs.existsSync(f));
if(existing)throw new Error('文件已存在，请指定另一个导出目录 '+existing);

data.forEach((layer,index)=>{
  const model=atlas.make(layer,index);
  fs.writeFileSync(files[index],glb(model),{flag:'wx'});
  console.log(layer.name,model.blocks.length,'个方块');
});
