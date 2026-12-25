'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const H=require('../js/island'),bundle=require('../build'),route=require('./routes');
let count=0;
function test(title,run){run();count++;console.log('OK',title)}
const create=H.create;
function build(s,id,type){assert.equal(H.build(s,id,type),'')}
test('31 块地均有双向邻接，六个初始建筑',()=>{
 assert.equal(H.sites.length,31);assert.equal(create().board.filter(Boolean).length,6);
 for(const s of H.sites){
  assert.equal(s.coast,s.near.length<6);
  for(const j of s.near)assert(H.sites[j].near.includes(s.id))
 }
});
test('开局产量和人数',()=>assert.deepEqual(H.report(create()),{wood:5,food:5,charge:2,beds:8,need:3,storm:false}));
test('地块越界、重复施工与未知建筑不会扣料',()=>{
 const s=create();
 for(const [id,type] of [[-1,'farm'],[5,'tower'],[17,'farm'],[5,'__proto__'],[1,'toString'],[2.5,'yard']])assert(H.build(s,id,type));
 assert.deepEqual(s,create())
});
test('施工预览不改变游戏且与实际收益吻合',()=>{
 const s=create(),q=H.quote(s,16,'farm');assert.deepEqual(s,create());build(s,16,'farm');
 assert.deepEqual(q.after,H.report(s));assert.equal(s.wood,10);assert.equal(q.after.beds,9)
});
test('每日一次施工与休整奖励互斥',()=>{
 const s=create();build(s,16,'farm');assert(H.build(s,18,'farm'));
 assert.equal(H.advance(s).bonus,0);
 const t=create();assert.equal(H.advance(t).bonus,3);assert.equal(t.wood,22)
});
test('未处理来信时暂停结算与施工',()=>{
 const s=create();H.advance(s);const before=structuredClone(s);assert.equal(H.advance(s),undefined);assert(H.build(s,6,'farm'));
 assert.deepEqual(s,before);assert(!H.decide(s,4));assert(H.decide(s,1));assert(!H.decide(s,1))
});
test('每封信都存在无需资源的选择',()=>{
 for(const [i,note] of H.letters.entries()){
  const s={...create(),letter:i,wood:0,food:0,charge:0};
  const j=note.choices.findIndex(c=>H.afford(s,c[2]));assert(j>=0);assert(H.decide(s,j))
 }
});
test('资源不足时不能赊账',()=>{
 const s=create();assert(H.build(s,H.tower,'upgrade'));s.wood=0;assert(H.build(s,4,'home'));
 s.letter=0;assert(!H.decide(s,0));assert.equal(s.letter,0)
});
test('渔港只能落在海岸',()=>{
 const s=create();assert(H.build(s,16,'dock'));build(s,18,'dock');assert.equal(H.report(s).food,10)
});
test('风暴停航与升级避险',()=>{
 const s=create();s.day=5;assert.equal(H.report(s).food,0);build(s,30,'upgrade');assert.equal(H.report(s).food,3)
});
test('高地与平地风车产量不同',()=>{
 const a=create(),b=create();build(a,0,'mill');build(b,16,'mill');
 assert.equal(H.report(a).charge,4);assert.equal(H.report(b).charge,3)
});
test('菜园与风车协作，重复邻接不叠加',()=>{
 const s=create(true);build(s,6,'farm');assert.equal(H.report(s).food,10);build(s,5,'mill');assert.equal(H.report(s).food,10)
});
test('砍掉邻近树林会失去木料加成',()=>{
 const s=create();build(s,12,'farm');assert.equal(H.report(s).wood,4)
});
test('所有普通建筑只能升一次',()=>{
 for(const type of Object.keys(H.lots).filter(t=>t!=='tower')){
  const s=create(true);build(s,0,type);build(s,0,'upgrade');assert(H.build(s,0,'upgrade'))
 }
});
test('灯塔三次修复，每次扣足木料和电量',()=>{
 const s=Object.assign(create(),{wood:36,charge:24});
 for(let i=1;i<=3;i++){s.acted=false;build(s,H.tower,'upgrade');assert.equal(s.board[H.tower].lv,i)}
 assert.equal(s.wood+s.charge,0);s.acted=false;assert(H.build(s,H.tower,'upgrade'))
});
test('渡船到港，床位不足排队，有房即入住',()=>{
 const s=create();s.day=3;const info=H.advance(s);assert.equal(info.arrivals,4);assert.equal(s.waiting,4);
 build(s,6,'home');assert.equal(s.pop,12);assert.equal(s.waiting,0)
});
test('饥饿与次日恢复',()=>{
 const s=Object.assign(create(),{food:0,day:5});assert.equal(H.advance(s).displace,6);assert.equal(s.starved,1);assert.equal(s.pop,2);
 H.advance(s);assert.equal(s.pop,8);assert.equal(s.waiting,5)
});
test('自由建岛免成本并可拆除',()=>{
 const s=create(true);build(s,4,'home');build(s,4,'upgrade');build(s,4,'remove');
 assert.deepEqual(s,create(true));assert(!H.advance(s));assert(H.build(s,H.tower,'remove'));assert(H.build(create(),17,'remove'))
});
test('存档只重播合法指令',()=>{
 for(const ops of [null,'a',[null],[['choice',1]],[['build',40,'home']],[['day'],['day']],[['test']]])assert.throws(()=>H.replay(ops));
 const ops=[['build',6,'home'],['day'],['choice',1]];const s=H.replay(ops);assert.equal(s.wood,19);assert.equal(s.letter,-1);
 assert.equal(H.replay(ops.slice(0,-1)).letter,0)
});
for(const i of [0,1,2])test('完整路线　'+H.endings[i][0],()=>{
 const ops=route(i),s=H.replay(ops);assert.equal(s.end,i);assert.equal(s.day,18);
 assert.equal(s.pop+s.waiting,40);assert.equal(s.pop,[8,32,40][i]);assert.equal(H.advance(s),undefined);assert(H.build(s,14,'farm'));
 const last=H.replay(ops.slice(0,-1));assert.equal(last.end,-1);assert.equal(last.pop+last.waiting,34)
});
test('资源门槛影响圆满结局',()=>{
 const s=H.replay(route(2).slice(0,-1));s.charge=0;H.advance(s);assert.equal(s.end,1)
});
test('独立离线发行版、脚本语法与授权',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/\r\n/g,'\n');
 assert.ok(html===bundle(),'请执行 node build.js');assert.doesNotMatch(html,/<script src=|<link rel="stylesheet"/);
 assert.match(html,/The MIT License/);
 for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1])
});
console.log(count+' 项通过，0 项失败');
