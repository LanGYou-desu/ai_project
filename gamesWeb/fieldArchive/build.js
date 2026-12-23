'use strict';
const fs=require('node:fs'),path=require('node:path');
const games=['aoTaiTrail','caveEcho'];
const editions={};
for(const id of games){
  require('../'+id+'/build.js');
  editions[id]=fs.readFileSync(path.join(__dirname,'..',id,id+'.html'),'utf8');
}
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8')
  .replace(/url\((ridge|deep)\.jpg\)/g,(_,image)=>'url(data:image/jpeg;base64,'+fs.readFileSync(path.join(__dirname,image+'.jpg')).toString('base64')+')')
  .replace('const editions=null;',()=> 'const editions='+JSON.stringify(editions).replace(/</g,'\\u003c')+';');
fs.writeFileSync(path.join(__dirname,'fieldArchive.html'),html);
console.log('fieldArchive.html',Buffer.byteLength(html),'bytes');
