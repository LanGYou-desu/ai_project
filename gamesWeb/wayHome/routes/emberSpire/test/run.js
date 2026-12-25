'use strict';
const assert=require('node:assert/strict'),g=require('../js/engine');
let total=0;
function test(title,fn){
 const s=g.start(),act=(cmd,v)=>g.move(s,cmd,v);
 fn(s,act);assert.deepEqual(g.load(JSON.parse(JSON.stringify(s))),s);
 console.log('✓',title);total++
}
test('存档区分作品并拒绝缺失字段',(s)=>{
 assert.throws(()=>g.load({...s,id:'other'}));
 assert.throws(()=>g.load({...s,lv:null}))
});
test('第一回合的能量和伤害',(s,a)=>{a('card',0);assert.equal(s.enemy,23);a('card',0);a('card',0);assert.throws(()=>a('card',0));a('end');assert.equal(s.hp,63);assert.equal(s.hand.length,5);assert.equal(s.armor,0)});
test('灼烧先于敌方出手结算',(s,a)=>{s.enemy=4;s.burn=4;a('end');assert.equal(s.stage,'loot');assert.equal(s.hp,64);assert.equal(s.wins,1);assert.throws(()=>a('pick',99));a('pick',s.options[0]);assert.equal(s.deck.length,11)});
test('弃牌洗回与确定性读档',(s,a)=>{a('end');const b=g.load(JSON.parse(JSON.stringify(s)));a('end');g.move(b,'end');assert.deepEqual(b,s)});
test('败北与营火的永久强化',(s,a)=>{s.hp=1;s.embers=12;a('end');assert.equal(s.stage,'fallen');a('forge',0);a('again');assert.equal(s.power,1);assert.equal(s.runs,2);assert.equal(s.embers,0)});
test('战后精简卡组',(s,a)=>{s.enemy=1;a('card',0);a('trim',0);assert.equal(s.deck.length,9);assert.equal(s.floor,2)});
test('无效手牌拒绝恢复',(s)=>{assert.throws(()=>g.load({...s,hand:[7,0,0,0]}))});
test('全部卡牌均可打出并恢复',(s)=>{
 for(let k=0;k<16;k++){
  const b=g.start();b.hand[0]=k;b.deck[0]=k;g.move(b,'card',0);g.load(b)
 }
});
test('多次远征积累永久强化并击败守王',(s,a)=>{
 for(let step=0;step<8000&&s.best<20;step++){
  if(s.stage==='fallen'){
   for(let k of [1,0,2,3])while(s.lv[k]<g.caps[k]&&s.embers>=g.price(s,k))a('forge',k);
   a('again')
  }else if(s.stage!=='fight'){
   if(s.stage==='relic')a('pick',[3,0,5,2,1,4].find(i=>s.options.includes(i)));
   else if(s.hp<g.max(s)*.6)a('rest');
   else{
    let j=[6,10,9,14,5,11,4,7].find(i=>s.options.includes(i));
    if(j!=null)a('pick',j);else if(s.deck.length>7&&s.deck.includes(0))a('trim',s.deck.indexOf(0));else a('rest')
   }
  }else{
   const defend=g.intent(s).damage>s.armor+3&&s.enemy>12;
   const k=[4,5,...(defend?[11,1]:[]),6,10,9,14,2,11,7,0,3,1].find(i=>s.hand.includes(i)&&g.cards[i][1]<=s.energy);
   if(k==null)a('end');else a('card',s.hand.indexOf(k))
  }
  g.load(s)
 }
 console.log('远征',s.runs,'次，累计胜场',s.wins,'，最高击破',s.best);assert.ok(s.best>=20)
});
const readState=s=>g.load(JSON.parse(JSON.stringify(s)));
test('旧档升级不丢进度，异常故事数据拒绝载入',(s,a)=>{
 a('card',0);
 const old={...s};delete old.story;
 assert.deepEqual(readState(old),{...s,story:g.start().story});
 assert.throws(()=>readState({...s,story:{...s.story,path:[3]}}));
 assert.throws(()=>a('story',['choose',0]));
});
const endings=new Set(), journeys=[];
for(const route of [0,1,2])test('从开局以正式操作走完故事 · 路线 '+route,(s,a)=>{
 function choose(){
  while(g.book.scenes[s.story.path.length]?.ready(s)){
   a('story',['choose',route===2?s.story.path.length%2:route]);assert.deepEqual(readState(s),s);
  }
 }
 for(let step=0;step<8000&&s.best<20;step++){
  if(s.stage==='fallen'){
   for(let k of [1,0,2,3])while(s.lv[k]<g.caps[k]&&s.embers>=g.price(s,k))a('forge',k);
   a('again')
  }else if(s.stage!=='fight'){
   if(s.stage==='relic')a('pick',[3,0,5,2,1,4].find(i=>s.options.includes(i)));
   else if(s.hp<g.max(s)*.6)a('rest');
   else{
    let j=[6,10,9,14,5,11,4,7].find(i=>s.options.includes(i));
    if(j!=null)a('pick',j);else if(s.deck.length>7&&s.deck.includes(0))a('trim',s.deck.indexOf(0));else a('rest')
   }
  }else{
   if(s.story.charge>=3&&!s.story.cast)a('story',['rune',s.story.uses.includes(0)?s.story.uses.indexOf(0):2]);
   const defend=g.intent(s).damage>s.armor+3&&s.enemy>12;
   const k=[4,5,...(defend?[11,1]:[]),6,10,9,14,2,11,7,0,3,1].find(i=>s.hand.includes(i)&&g.cards[i][1]<=s.energy);
   if(k==null)a('end');else a('card',s.hand.indexOf(k))
  }
  g.load(s);choose()
 }

 assert.equal(s.story.path.length,8);
 assert.throws(()=>a('story',['choose',1]));
 const [title]=g.book.epilogue(s);
 console.log('达成结局',title);endings.add(title);journeys.push(JSON.parse(JSON.stringify(s)));
});
assert.equal(endings.size,3);
if(require.main===module)console.log(total+' 项通过，0 项失败');


module.exports={journeys,total:total};
