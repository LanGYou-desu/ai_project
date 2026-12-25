'use strict';
const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8').replace(/^\uFEFF/,'');
const html=read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>'<style>'+read(file)+'</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>{
    const license=file.includes('three.min')?'/*\n'+read('vendor/three-LICENSE.txt')+'\n*/\n':'';
    return '<script>'+license+read(file).replace(/<\/script/gi,'<\\/script')+'</script>';
  });
const file=process.argv[2]||'taoRan.html';
fs.writeFileSync(file,html,{flag:'wx'});
console.log('已生成 '+file);
