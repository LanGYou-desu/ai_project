'use strict';
// Produce an offline edition with no runtime dependency on the source tree.
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8').replace(/^\uFEFF/,'');
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>'<style>\n'+read(file)+'\n</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>{
    const license = file==='lib/three.min.js' ? '/*\n'+read('lib/THREE-LICENSE.txt')+'\n*/\n' : '';
    return '<script>\n'+license+read(file).replace(/<\/script/gi,'<\\/script')+'\n</script>';
  });
if (/<script src=|<link rel="stylesheet"/.test(html)) throw Error('Unbundled game resources');
fs.writeFileSync(path.join(__dirname,'aoTaiTrail.html'),html);
console.log('aoTaiTrail.html',Buffer.byteLength(html),'bytes');
