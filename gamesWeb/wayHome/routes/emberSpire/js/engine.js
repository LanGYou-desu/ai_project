'use strict';
const Game=(()=>{
const id='emberSpire';
const ok=(v,msg='无效操作')=>{if(!v)throw Error(msg)},int=(v,max=1e12,min=0)=>Number.isSafeInteger(v)&&v>=min&&v<=max,arr=(a,n,test)=>Array.isArray(a)&&a.length===n&&a.every(test),check=(s,list)=>list.split(' ').forEach(k=>ok(int(s[k])));
// Name, energy, effect, icon
const cards=[
 ['斩击',1,'造成 7 点伤害','sword'],['铁壁',1,'获得 7 点护甲','shield'],['火种',1,'打出 4 伤害，附加 4 灼烧','sun'],['重劈',2,'造成 17 点伤害','sword'],
 ['疾步',0,'获得 3 护甲，抽 1 张牌','bolt'],['破绽',1,'打出 5 伤害，易伤 2 回合','pin'],['反震',1,'造成当前护甲 + 4 的伤害','shield'],['焰爆',2,'造成 12 + 灼烧 × 3 的伤害','sun'],
 ['战歌',1,'本场战斗力量 +3，抽 1 张','star'],['汲取',2,'造成 11 伤害，回复 6 生命','heart'],['双刃',1,'连续两次造成 5 点伤害','sword'],['薪火',1,'叠加 6 灼烧，获得 4 护甲','sun'],
 ['应变',0,'失去 3 生命，恢复 1 能量','bolt'],['磐石',2,'获得 19 点护甲','shield'],['流星',1,'造成 9 伤害，抽 1 张牌','star'],['霜封',1,'获得 6 护甲，敌方攻击 −5','gem']
];
const foes=['空壳骑士','噬梦蝠','荒原巨像','提灯幽魂','熔冠之王'];
const perks=['锻造剑锋','淬炼铠甲','守望余火','晨星坠饰'],caps=[5,6,6,2],relics=['熔铁徽记','不灭薪芯','琉璃心脏','落雷徽章','旅者指环','余温吊坠'];
const effects=['攻击力量 +2','开战附加 5 灼烧','最大生命 +16 并回满','每回合能量 +1','每回合多抽 1 张','每场胜利多恢复 6 生命'];
const has=(s,k)=>Number(s.relics.includes(k));
const max=s=>64+8*s.lv[2]+16*has(s,2),price=(s,k)=>[12,9,8,50][k]*(s.lv[k]+1);
function random(s,n){s.rng=(Math.imul(1664525,s.rng)+1013904223)>>>0;return Math.floor(s.rng/4294967296*n)}
function shuffle(s,list){
 for(let i=list.length-1;i>0;i--){const j=random(s,i+1);[list[i],list[j]]=[list[j],list[i]]}return list
}
function draw(s,n){
 while(n--&&s.hand.length<8){
  if(!s.pile.length)s.pile=shuffle(s,s.discard.splice(0));
  if(!s.pile.length)return;
  s.hand.push(s.pile.pop())
 }
}
function turn(s){
 s.turn++;s.armor=2*s.lv[1];s.energy=3+has(s,3)+Number(s.turn===1)*s.lv[3];s.chill=0;draw(s,5+has(s,4));
}
function spawn(s){
 s.foe=s.floor%5===0?4:(s.floor-1+Math.floor((s.floor-1)/5))%4;
 const boss=s.foe===4;
 s.enemyMax=s.enemy=Math.floor((26+4*s.floor+Math.floor(s.floor*s.floor*.045))*(boss?1.45:1));
 s.stage='fight';s.turn=0;s.burn=has(s,1)*5;s.vuln=0;s.power=s.lv[0]+2*has(s,0);
 s.discard=[];s.hand=[];s.pile=shuffle(s,[...s.deck]);s.options=[];
 if(s.floor===1&&s.runs===1)s.pile=[1,0,1,3,0,2,1,0,1,0];
 turn(s)
}
function begin(s){
 s.floor=1;s.deck=[0,0,0,0,1,1,1,1,2,3];s.relics=[];s.hp=max(s);spawn(s)
}
function start(){
 const s={id,rng:198,lv:[0,0,0,0],runs:1,best:0,embers:0,wins:0,known:[0,1,2,3]};
 begin(s);return s
}
function intent(s){
 const pattern=[[1,1.4,0],[.8,.8,1.5],[0,1.7,1],[1.2,0,1.4],[1.3,1,0,2]][s.foe];
 const scale=pattern[(s.turn-1)%pattern.length];
 const king=s.foe===4?(Math.floor(s.floor/5)-1)%4:-1;
 const extra=king===1&&s.turn%4===2?5:king===3&&scale?4:0;
 const heal=king===2?14:6;
 const damage=Math.max(0,extra+Math.round((7+s.floor*.78+Math.floor((s.turn-1)/4)*3)*scale)-s.chill);
 return {damage,title:!scale?'汲魂 · 回复 '+heal:damage?'攻击 '+damage:'攻击已抵消',heal:!scale?heal:0}
}
function resolve(s){
 if(s.hp<=0){s.stage='fallen';s.hp=0;return '火光熄灭，本次最深抵达第 '+s.floor+' 层'}
 if(s.enemy>0)return;
 s.enemy=0;s.wins++;s.best=Math.max(s.best,s.floor);
 const bonus=3+Math.ceil(s.floor/3)+(s.floor%5===0?10:0);
 s.embers+=bonus;s.hp=Math.min(max(s),s.hp+4+has(s,5)*6);
 const remaining=relics.map((_,i)=>i).filter(i=>!has(s,i));
 s.stage=s.floor%5===0&&remaining.length?'relic':'loot';
 s.options=shuffle(s,s.stage==='relic'?remaining:cards.map((_,i)=>i).slice(2)).slice(0,3);
 return '胜利，带回 '+bonus+' 余烬'
}
function move(s,cmd,k){
 if(cmd==='retire'){ok(s.stage!=='fallen');s.stage='fallen';return}
 if(s.stage==='fallen'){
  if(cmd==='again'){s.runs++;begin(s);return}
  ok(cmd==='forge'&&int(k,3)&&s.lv[k]<caps[k]&&s.embers>=price(s,k));s.embers-=price(s,k);s.lv[k]++;return
 }
 if(s.stage!=='fight'){
  if(cmd==='pick'){
   ok(s.options.includes(k));
   if(s.stage==='relic'){s.relics.push(k);if(k===2)s.hp=max(s)}
   else{s.deck.push(k);if(!s.known.includes(k))s.known.push(k)}
  }else if(cmd==='rest')s.hp=Math.min(max(s),s.hp+18);
  else{ok(cmd==='trim'&&int(k,s.deck.length-1)&&s.deck.length>6&&s.deck.some((x,i)=>k!==i&&[0,2,3,5,6,7,9,10,11,14].includes(x)));s.deck.splice(k,1)}
  s.floor++;spawn(s);return
 }
 if(cmd==='end'){
  const {damage,heal}=intent(s);
  s.enemy-=s.burn;s.burn=Math.max(0,s.burn-1);
  if(s.enemy<=0)return resolve(s);
  const loss=Math.max(0,damage-s.armor);
  s.hp=Math.max(0,s.hp-loss);s.enemy=Math.min(s.enemyMax,s.enemy+heal);s.vuln=Math.max(0,s.vuln-1);
  if(!s.hp)return resolve(s);
  s.discard.push(...s.hand);s.hand=[];turn(s);
  return heal?'敌方汲魂，回复 6':loss?'受到 '+loss+' 点伤害':'完全格挡'
 }
 ok(cmd==='card'&&int(k,s.hand.length-1));
 const i=s.hand[k],cost=cards[i][1];ok(s.energy>=cost,'能量不足，请结束回合');
 s.energy-=cost;s.hand.splice(k,1);
 const hit=n=>{s.enemy-=Math.floor((n+s.power)*(s.vuln>0?1.5:1))};
 switch(i){
  case 0:hit(7);break;
  case 1:s.armor+=7;break;
  case 2:hit(4);s.burn+=4;break;
  case 3:hit(17);break;
  case 4:s.armor+=3;draw(s,1);break;
  case 5:hit(5);s.vuln+=2;break;
  case 6:hit(s.armor+4);break;
  case 7:hit(12+s.burn*3);break;
  case 8:s.power+=3;draw(s,1);break;
  case 9:hit(11);s.hp=Math.min(max(s),s.hp+6);break;
  case 10:hit(5);hit(5);break;
  case 11:s.burn+=6;s.armor+=4;break;
  case 12:s.hp-=3;s.energy++;break;
  case 13:s.armor+=19;break;
  case 14:hit(9);draw(s,1);break;
  case 15:s.armor+=6;s.chill+=5;break
 }
 s.discard.push(i);return resolve(s)
}
function load(s){
 ok(s.id===id&&['fight','loot','relic','fallen'].includes(s.stage));
 check(s,'rng runs best embers wins floor foe enemyMax enemy turn energy power armor chill hp vuln burn');
 ok(s.turn>0&&s.floor>0&&s.foe<5&&s.enemyMax>=s.enemy&&s.enemyMax>0&&arr(s.lv,4,(x,i)=>int(x,caps[i])));
 for(const k of ['discard','hand','pile','deck','relics','options','known'])ok(Array.isArray(s[k])&&s[k].length<5000&&s[k].every(x=>int(x,k==='relics'||k==='options'&&s.stage==='relic'?5:15)));
 ok(s.deck.length>=6&&s.hand.length<=8&&s.options.length<=3&&s.hp<=max(s)&&s.deck.slice().sort().join()===s.hand.concat(s.pile,s.discard).sort().join());
 ok(s.stage!=='fight'||s.hp>0&&s.enemy>0);return s
}
return {draw,id,cards,foes,perks,caps,price,max,start,move,load,relics,effects,intent};
})();
if(typeof module!=='undefined'){
 require('./story.js')(Game);module.exports=Game;
}else installStory(Game);
