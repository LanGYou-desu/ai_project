'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const T=require('../vendor/three.min.js'),state=require('../js/state'),bundle=require('../build');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const run=(file,name)=>new Function(read('js/'+file+'.js')+'\nreturn '+name)();
let count=0;
function check(ok,title){assert.ok(ok,title);count++}
const m=state(15,{season:-1,glaze:.5,cut:32768});
check(m.season===2&&m.glaze===0&&!m.cut,'忽略错误存档');
m.prune(-1);m.prune(15);m.prune(1.5);check(!m.cut&&!m.canUndo,'忽略无效枝号');
m.prune(14);m.prune(14);check(!m.has(14)&&m.has(13),'剪枝范围');
m.undo();check(!m.cut&&!m.canUndo&&m.canRedo,'不重复记录');
m.redo();check(m.cut===16384,'重做');
m.seasonTo(3);m.glazeTo(2);m.prune(0);m.reset();check(!m.cut&&m.glaze===2&&m.season===3,'还原保留配色');
m.undo();check(m.cut===16385,'可撤销还原');
m.prune(5);check(!m.canRedo,'新操作清空重做');
const restored=state(15,JSON.parse(JSON.stringify(m.snapshot())));
check(restored.cut===16417&&restored.season===3&&restored.glaze===2,'本地状态往返');
const kit=run('materials','toolkit')(T),root=new T.Group();
const base=run('garden','garden')(kit,root),tree=run('maple','maple')(kit,root,base);
check(base.ground(-.7,0)>base.ground(2.5,0),'根部隆起');
check(tree.branches.length===15,'可选侧枝数');
check(tree.branches.reduce((n,b)=>n+b.leaves.geometry.attributes.position.count/20,0)===14400,'五裂叶片数');
check(new Set(tree.branches.map(b=>b.leaves.material)).size===15,'独立高亮材质');
let valid=true;
root.traverse(o=>{
 if(!o.isMesh)return;
 for(const a of Object.values(o.geometry.attributes))valid=valid&&a.array.every(Number.isFinite);
 if(o.geometry.index)valid=valid&&o.geometry.index.array.every(i=>i<o.geometry.attributes.position.count)
});
check(valid,'几何坐标及索引范围');
const tones=[];
for(const season of [0,1,2]){
 tree.season(season);tones.push(tree.branches[0].leaves.geometry.attributes.color.getX(1))
}
check(new Set(tones).size===3,'三季叶色不同');
tree.season(3);
check(tree.branches.every(b=>!b.leaves.visible&&b.limbMesh.visible),'冬季保留枝架');
tree.season(2);check(tree.branches.every(b=>b.leaves.visible),'重新发叶');
const page=read('index.html').replace(/\r\n/g,'\n');
check(page===bundle(),'入口与源文件同步');
check(!/<script src=|<link rel="stylesheet"/.test(page),'单页自包含');
console.log(count+' 项通过，0 项失败');
