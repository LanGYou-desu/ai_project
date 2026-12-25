'use strict';
const fs=require('node:fs'),path=require('node:path');
const file=name=>path.join(__dirname,name);
const read=name=>fs.readFileSync(file(name),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
function bundle(){
 return read('shell.html')
 .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,src)=>'<style>'+read(src)+'</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,src)=>{
  const code=read(src).replace(/audio\/(cabin|ratchet)\.mp3/g,name=>'data:audio/mpeg;base64,'+fs.readFileSync(file(name)).toString('base64'));
  const license=src==='vendor/three.min.js'?'/*\n'+read('vendor/three-LICENSE.txt')+'\n*/\n':'';
  return '<script>'+license+code.replace(/<\/script/gi,()=>'<\\/script')+'\n</script>'
 });
}
if(require.main===module){
 const target=process.argv[2]||file('index.html');
 const html=bundle();
 fs.writeFileSync(target,html,{flag:process.argv[2]?'wx':'w'});
 console.log(target,Buffer.byteLength(html),'bytes')
}
module.exports=bundle;
