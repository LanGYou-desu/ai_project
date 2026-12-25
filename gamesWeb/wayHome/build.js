'use strict';
const fs=require('node:fs'),path=require('node:path');
const games=[
 ['bloomStead','风栖花田','花园经营','春天寄存处','十二包花种在车站等了七年。培育新花、制作信笺，找回没能拍毕业照的孩子。','#306349'],
 ['emberSpire','烬塔行者','卡牌冒险','守火人的名字','钟楼里有一本写满同一个名字的册子。在战斗中点燃铭文，追查空甲里的记忆。','#9f4027'],
 ['ridgeLine','山城环线','铁路调度','末班车 21:17','循着一张旧月票重开夜班。沿途接送八组乘客，拼出山洪那晚缺失的十分钟。','#235e7c'],
 ['tideBound','逐潮商会','航海经营','灯塔以西','失踪的姐姐寄来海难报告。出航测深、打捞物证，解开七艘船同时失踪的秘密。','#185c72']
];
const cards=games.map(([id,name,genre,book,desc,col],i)=>{
 const dir=path.resolve(__dirname,'routes',id);
 const read=f=>fs.readFileSync(path.join(dir,f),'utf8').replace(/^\uFEFF/,'');
 const html=read('index.html').replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,f)=>'<style>'+read(f)+'</style>').replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>'<script>'+read(f)+'</script>');
 const svg=Buffer.from(require(path.join(dir,'js/landscape.js'))(0)).toString('base64');
 return `<button class="cover" data-route="${id}" style="--key:${col}"><div class="art"><img src="data:image/svg+xml;base64,${svg}" alt=""><div><small>0${i+1}　 /　 ${genre}</small><h2>${name}</h2></div></div><section><b>${book}</b><p>${desc}</p><div class="progress"><progress max="8" value="0"></progress><span>0 / 8</span><strong>开启路线</strong></div></section></button><script type="text/plain" id="${id}">${Buffer.from(html).toString('base64')}</script>`
}).join('');
const source=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/^\uFEFF/,'');
const validators=games.map(([id])=>{
 const read=f=>source('routes/'+id+'/js/'+f+'.js');
 return '(()=>{\n'+read('story')+'\n'+read('engine')+'\nreturn '+(id==='tideBound'?'Tide':'Game')+';})()';
});
const scripts=[source('js/crossing.js'),source('js/archive.js'),'const engines=['+validators.join(',\n')+'];',source('js/wayHome.js')].join('\n');
const output=source('shell.html').replace('__STYLE__',()=>source('css/wayHome.css'))
 .replace('__ROUTES__',()=>cards).replace('__SCRIPT__',()=>scripts);
const target=process.argv[2]||path.resolve(__dirname,'index.html');
fs.writeFileSync(target,output,{flag:process.argv[2]?'wx':'w'});
console.log(target,Buffer.byteLength(output),'bytes');
