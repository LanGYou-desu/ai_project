'use strict';
const Club=(()=>{
 const chapters=[
  ['开门球','父亲把球房钥匙留在了收银台。明早要交房，今晚我最后一次开灯。','找回球桌下的铜牌。上面刻着母亲的名字，和这家球房的开业日期。','clear',3,[[0,-5,-2.5],[1,4,2]]],
  ['蓝色粉笔','柜子里有半盒蓝粉笔。盒盖上，母亲画了两个箭头。','第一张比赛合影里，母亲举着奖杯，父亲低着头，替她擦球杆。','clear',5,[[0,-4,0],[2,4,2.55],[10,4,-2.55]]],
  ['留到最后','收音机里夹着一张旧计分单。末尾写着「八号留到最后」。','母亲赢下这场决赛的奖金，正好够付第一年房租。','black',6,[[0,-6,1],[8,4,-1.9],[3,3.5,3.25]]],
  ['迟到的人','老周拄着伞进来。他记得，母亲从不让迟到的学生直接打目标球。','「那几年我们没人付得起台费。她让我们用扫地抵。」','bank',5,[[0,-5,-2],[4,6.3,2.2]]],
  ['白线两边','老周摆出三颗球。小时候，我总觉得他能隔着桌布读懂母亲的心思。','他把一封发黄的信递给我。信封上印着省队的队徽。','clear',7,[[0,-6,.5],[5,-1,3.2],[13,6,-2.7],[9,4,2.42]]],
  ['入选通知','信纸薄得透光。母亲当年入选了省队，报到那天却留在了店里。','父亲在信背后写着「我会看好店，你放心去」。那她为什么留下？','order',8,[[0,-4,-1],[2,4,2.6],[6,-6,2.9],[11,6,-3]]],
  ['旧沙发','沙发弹簧坏了。我掀开坐垫，里面藏着十七张小学生的借杆证。','背面是母亲的课表。每个星期三，她都带孩子们去外地打比赛。','clear',8,[[0,-5,-.2],[7,-2,3.4],[9,3.4,2.4],[14,7,-2.1],[6,-6,-3.4]]],
  ['空心墙','墙后面传来敲击声。隔壁修车的阿绣说，这里以前还有一扇门。','门框上密密麻麻全是身高刻度。最高那条写着我的小名。','bank',5,[[0,5,2.8],[12,-5.7,-2.4]]],
  ['另一间教室','门后是间没有窗的教室。黑板上还留着母亲的字，「角度，比力气重要」。','阿绣指着角落的奖状。第一支市女子少年队，就在这间屋里成立。','black',9,[[0,-5,-1],[8,2,.1],[1,6,2.7],[4,-2,-3.1],[12,-6,2.65]]],
  ['雨夜来客','快到午夜，老学生们推门进来。她们按第一次上场的号码排好了球。','母亲没有去做职业球员。她把那封通知退回去，改签了一份教练合同。','order',9,[[0,-6,0],[1,6,-2.8],[3,-4,3.75],[7,-6,-2.42],[15,6,2.75]]],
  ['拆灯之前','吊灯闪了两下。阿绣放下工具，想再打一场她们当年的毕业赛。','她递给我一把新钥匙。街对面的社区活动室，还缺一张好球桌。','clear',10,[[0,-4.6,0],[2,4.1,1.05],[10,4.1,-1.05],[5,6.8,3.1],[13,6.8,-3.1],[6,-6,-3.3]]],
  ['午夜清台','父亲终于回来了。他扛着两把扳手，站在那扇旧门前问我，想把桌子搬到哪里？','最后一颗球沿着袋网滚进回球槽。清晨的第一班电车开过，旧招牌熄灭了。','black',12,[[0,-5.5,0],[8,1,0],[2,-5,3.22],[4,5,-3.15],[7,6.1,2.2],[10,-2,-3.15],[15,-1.08,3.4]]]
 ].map(([title,intro,after,rule,limit,layout],id)=>({id,title,intro,after,rule,limit,layout}));
 const endings=[
  ['新教室的第一课','我们拆下桌腿，抬着台面穿过空荡荡的马路。下个星期三，我在社区活动室支起了黑板。来上课的第一个孩子问我，能不能教她打反弹球。'],
  ['流动球房','阿绣把货车开到门口。我和父亲沿着母亲的旧赛程，带着球桌去了一座又一座小镇。每到一站，我们就往门框上加一道新的身高刻度。']
 ];
 const labels={clear:'在杆数内清空所有目标球',order:'按号码从小到大依次进袋',bank:'母球先碰库边，再击球入袋',black:'清空彩球，最后打进黑 8'};
 function judge(c,shot,before,used){
  const drops=shot.drops.filter(Boolean),left=before.filter(n=>!drops.includes(n)).length;
  function lost(msg){return {phase:'lost',msg}}
  if(c.rule==='black'&&drops.includes(8)&&(left||drops.at(-1)!==8))return lost('黑 8 提前落袋');
  if(c.rule==='order'&&drops.some((n,i)=>n!==[...before].sort((a,b)=>a-b)[i]))return lost('进袋顺序不符');
  if(c.rule==='bank'&&drops.length&&!shot.railBefore)return lost('母球尚未碰库就击中了目标球');
  if(!left)return shot.drops.includes(0)?lost('收尾时母球落袋'):{phase:'won',msg:c.after};
  if(used>=c.limit)return lost('本局杆数已用尽');
  return {phase:'play',hand:shot.drops.includes(0),msg:drops.length?'进袋　'+drops.join(' · ')+' 号':'换个角度试试'}
 }
 const side=id=>id===8?0:id<8?1:2;
 const groupName=['自由球桌','全色','花色'];
 function turn(match,shot,before){
  const p=match.player,other=1-p,team=match.groups[p];
  const black=team&&!before.some(n=>side(n)===team);
  const foul=shot.drops.includes(0)?'母球落袋':!shot.first?'未击中目标球':
   (black?shot.first!==8:shot.first===8||team&&team!==side(shot.first))?'首碰球不符':'';
  if(shot.drops.includes(8)){
   const ok=black&&!foul;
   return {phase:'end',winner:ok?p:other,msg:ok?'黑 8 合法入袋':foul||'黑 8 提前入袋'}
  }
  if(!team&&!foul&&shot.drops.length){
   match.groups[p]=side(shot.drops[0]);match.groups[other]=3-match.groups[p]
  }
  const again=!foul&&shot.drops.some(n=>side(n)===match.groups[p]);
  if(!again)match.player=other;
  return {phase:'play',hand:!!foul,msg:foul||('玩家 '+(match.player+1)+(again?' 继续出杆':' 上场'))}
 }
 const fresh=()=>({best:chapters.map(()=>0),end:-1});
 function load(raw){
  try{
   const p=JSON.parse(raw);
   if(!Array.isArray(p.best)||p.best.length!==chapters.length||!p.best.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=chapters[i].limit&&(!i||!v||p.best[i-1]))||![-1,0,1].includes(p.end)||p.end!==-1&&!p.best.at(-1))return fresh();
   return {best:p.best,end:p.end}
  }catch{return fresh()}
 }
 return {chapters,endings,labels,judge,side,groupName,turn,fresh,load}
})();
if(typeof module!=='undefined')module.exports=Club;
