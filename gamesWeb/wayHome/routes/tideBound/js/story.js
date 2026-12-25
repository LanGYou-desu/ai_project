'use strict';
// Standalone campaign. A missing journal indicates a pre-campaign save.
function installStory(G){
 const requireThat=(x,msg='故事进度不正确')=>{if(!x)throw Error(msg)};
 const num=(x,limit=1e12)=>Number.isSafeInteger(x)&&x>=0&&x<=limit;
 const list=(a,n,max)=>Array.isArray(a)&&a.length===n&&a.every(x=>num(x,max));
 const branch=(s,i)=>s.story.path[i],progress=s=>s.story.path.length;
 const command=(label,key,value,disabled=false)=>'<button data-story="'+key+'" data-value="'+value+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
 const entry=(a,b)=>'<div class="journal-entry"><div>'+a+'</div>'+b+'</div>';
 const sum=a=>a.reduce((x,y)=>x+y,0);
 // A scene carries its own objective, readiness check and two decisions.
 const scene=(title,role,text,target,ready,left,right)=>({title,role,text,target,ready,choices:[left,right]});
 const title='灯塔以西',activity='测深甲板';
 const initial=()=>({salvage:[0,0,0,0],sites:[0,0,0,0],probes:[[],[],[],[]]});
 const names=['锈蚀的引水铃','蜡封账簿','破裂的棱镜','星砂灯芯'];
 const validate=(s,b)=>{
  requireThat(list(b.salvage,4)&&list(b.sites,4,s.legs)&&Array.isArray(b.probes)&&b.probes.length===4);
  b.probes.forEach(a=>requireThat(Array.isArray(a)&&a.length<=16&&a.every(x=>num(x,15))&&new Set(a).size===a.length))
 };
 const target=(s,r)=>Math.floor((.5+.5*Math.sin(911+r*316+s.story.salvage[r]*127))*15.999);
 const distance=(a,b)=>Math.abs(a%4-b%4)+Math.abs(Math.floor(a/4)-Math.floor(b/4));
 function action(s,key,i){
  const b=s.story,r=G.region(s.port),a=b.probes[r];
  requireThat(key==='probe'&&num(i,15)&&!a.includes(i));
  requireThat(!b.salvage[r]||b.sites[r]<s.legs,'完成一次航行再来测深');
  if(i===target(s,r)){
   const gold=[85,310,850,2100][r]+(branch(s,2)===1?120:0);
   s.gold+=gold;s.rep+=b.salvage[r]?2:8;b.salvage[r]++;b.sites[r]=s.legs;b.probes[r]=[];
   return '打捞到'+names[r]+'，获得 '+gold+' 金。新坐标在下次出航后开放。'
  }
  a.push(i);
  if(a.length%4===0){
   const fee=[9,26,60,120][r];
   if(s.gold>=fee){s.gold-=fee;return '换用新绳，支出 '+fee+' 金。已保留测量记录。'}
   return '港务员借出一条旧绳，免去费用。'
  }
  return '探针数字为距目标的横向格数加纵向格数。'
 }
 function after(){}
 function view(s){
  const b=s.story,r=G.region(s.port),a=b.probes[r],goal=target(s,r),done=b.salvage[r]&&b.sites[r]===s.legs;
  return '<b>'+G.seas[r]+' · '+G.ports[s.port]+'</b><p>点海格放下探针。数字是与沉物相差的横格数加纵格数。每四次落空换一条绳，费用 '+[9,26,60,120][r]+' 金。测量记录按海域保留。</p>'+
   (done?'<div class="keepsake">已收回沉物，出航后可继续打捞。</div>':'<div class="sonar">'+Array.from({length:16},(_,j)=>command(a.includes(j)?distance(j,goal):'＋','probe',j,a.includes(j))).join('')+'</div>')+
   '<small>每个海域首次成功 +8 声望，重复 +2。每次航行可解锁下一处沉物。</small>'+
   names.map((v,i)=>entry(G.seas[i]+'<small>'+(b.salvage[i]?v:'未见沉物')+'</small>',b.salvage[i]+' 件')).join('')
 }
 const gold=n=>s=>s.gold+=n,rep=n=>s=>s.rep+=n;
 const scenes=[
  scene('无人应答','领航员岚','夜里三点，晴帆港的船全都朝西鸣笛。西边没有港，只有一座熄灭了七年的灯塔。岚递给你一封未寄出的海难报告，落款是你失踪的船长姐姐。','完成一趟航行，在白鸥群岛的测深甲板打捞引水铃。',s=>s.legs>=1&&s.story.salvage[0]>0,
   ['把铃挂在自己的船头','领航员加入，航行费用每次减少 5 金。',()=>{}],['交给港口的寻亲会','获得 12 声望。',rep(12)]),
  scene('失船名录','报务员禾生',s=>(branch(s,0)?'引水铃响了三声，船坞里有人回了三声。':'寻亲会有人认出了铃上的缺口。')+'那晚西灯塔熄灭后，七艘船凭这只铃进了港。失船名录上却把它们全划掉了。谁在替活人领赔偿？','拜访白鸥群岛全部五港，并完成 2 份委托。',s=>s.seen.slice(0,5).every(Boolean)&&s.done>=2,
   ['为幸存的船员垫付旅费','获赠一批旧货架，货舱永久 +3。',()=>{}],['让他们秘密登船作证','商会提供 450 金办案费。',gold(450)]),
  scene('蜡印朝内','会计师沙娜','账簿浮上来的时候，海水只打湿了封皮。赔款被记在一项名为“西线改道”的工程上。付款栏盖着姐姐的印章，印文却是反的。','到琥珀海岸完成一次打捞，建立至少一间商栈。',s=>s.story.salvage[1]>0&&s.stores.some(Boolean),
   ['公开账页请各港辨认','声望增加 25。',rep(25)],['把蜡印交给打捞工会','此后每次打捞多得 120 金。',()=>{}]),
  scene('不在图上的航路','领航员岚','倒过来看，那些印章连成了一条航线。西灯塔原来的光束正对新生的暗礁。那天有人主动灭了灯，摇着引水铃，把七艘船带到安全水域。','累计完成 6 份委托，至少升级一次旗舰。',s=>s.done>=6&&s.ship>=1,
   ['教所有领航员辨认暗礁','船员为你节省一天跨海航程。',()=>{}],['募资建造新浮标','收到 1800 金。',gold(1800)]),
  scene('冰下之眼','守塔人梅洛','灯灭后，保险行害怕暗礁消息传开，买走了航路，把沿岸小船赶进冰峡。你姐姐带着证人去北海拆下旧棱镜。她说要把它转过来，让光照着礁石。','在雾凇北海打捞棱镜，并在当地船坞完成任意一次遗迹考察。',s=>s.story.salvage[2]>0&&s.found.slice(10,15).some(Boolean),
   ['给夜航的船刻一份星图','声望增加 35。',rep(35)],['分送棱镜样片给各地工匠','工匠支付 3500 金。',gold(3500)]),
  scene('白旗分船','报务员禾生',s=>(branch(s,2)?'打捞工会的人帮我接上了一根海底电缆。':'辨认账页的船员找到了失联的报务站。')+'报务室收到了七封证词，唯独缺姐姐的。电码里夹着一段你们小时候敲碗的节奏，来自星落环礁。','在商会建造分船，设置航线并让它跑完 2 趟。',s=>sum(s.fleet.map(v=>v.runs))>=2,
   ['把分船借给寻亲会','收到 50 声望。',rep(50)],['请船长们联名递交证词','公证行退还 6000 金。',gold(6000)]),
  scene('星砂之夜','姐姐澜','我在新礁上住了七年。有人拿我的旧印章伪造账册，我一回去，守灯的七家人就没了证据。现在七艘船都回来了。你看，海上那七点火光，就是他们。','在星落环礁打捞星砂灯芯，累计到访至少 16 港。',s=>s.story.salvage[3]>0&&G.count(s.seen)>=16,
   ['用灯芯修复西塔','获得 65 声望。',rep(65)],['把灯芯分给七艘船','收到 9500 金。',gold(9500)]),
  scene('晴帆港听证会','会计师沙娜','蜡印、证词和测深图都已入档。保险行被判退回七年航路费。码头上，澜把最后一把钥匙放进你掌心。往后由谁守这条水道，轮到你投票了。','拜访全部 20 港，完成至少 12 份委托，最后回到晴帆港。',s=>s.port===0&&s.seen.every(Boolean)&&s.done>=12,
   ['由沿岸居民轮守灯塔','收回航路费 18000 金。',gold(18000)],['让领航船队巡游四海','收回航路费 18000 金。',gold(18000)])
 ];
 const endings=[
  ['西塔长明','你把钥匙交到第一位轮值者手里。澜在塔下开了一家小食铺，给夜班人留一锅热汤。每次船进港，她都会在门框上添一笔。这一次，你也在岸上。'],
  ['七盏行灯','七艘船各领了一段海路。新水道在海图上像一道开口的环。澜坐回你身边，脚下的引水铃轻轻一响。你们决定沿着这道环，去看一看图外的海。'],
  ['一半是海，一半是家','码头的人守塔，出海的人巡航。每到换季，两边便交换名册。你和澜在同一张表上轮值，七年来第一次，有了一起过年的假期。']
 ];

 const replies=[
 [
  "岚把绳结留在了你伸手就能摸到的位置。她说遇上浓雾，先听，别急着看。",
  "寻亲会的墙上贴着七张旧船照。每张船照的角落，都能看见同一只铜铃。"
 ],
 [
  "船员们合力从仓库抬出一排货架。最底下一层还藏着琥珀海岸的通行证。",
  "最后一位证人提着一只湿透的箱子，里面只有一枚沾了蜡的船钉。"
 ],
 [
  "抄本沿航线传开，三个港口分别来信，说印章的缺口不在那一边。",
  "工会用热水浸开蜡印，在夹层里剥出半张海图。"
 ],
 [
  "岚教年轻领航员拿两颗星定位。第二天清晨，第一艘小船独自通过了暗礁。",
  "浮标下水的那一晚，冰峡里也亮起了一点回应的光。"
 ],
 [
  "北海的渔船把星图缝在帆角。每当风起，航线就在头顶展开。",
  "工匠隔着样片看太阳。映在桌上的光斑里，有一串短促的电码。"
 ],
 [
  "寻亲会给分船升起白旗。第三天，海平线上升起了同样的旗。",
  "公证员点清七份签字，打开封存的档案。里面有一封没有寄出的家书。"
 ],
 [
  "旧塔的光重新扫过海面，这次停在了暗礁上。岚在日志里写下第一组安全坐标。",
  "七盏灯同时亮了。澜用勺子敲了敲碗，这回你坐在她对面答了两声。"
 ],
 [
  "守灯排班表的第一行，是你和澜并排写下的名字。",
  "澜把船帆上的旧补丁拆了。补丁底下，是你们年幼时画的一条长长的航线。"
 ]
];
 const measure=s=>[s.legs+' 次航行 · 引水铃 '+s.story.salvage[0]+'/1',sum(s.seen.slice(0,5))+'/5 港 · 委托 '+s.done+'/2','商栈 '+G.count(s.stores)+' 间 · 账簿 '+s.story.salvage[1]+'/1',s.done+'/6 份委托 · 换船 '+s.ship+' 次','北海遗珍 '+sum(s.found.slice(10,15))+' 件 · 棱镜 '+s.story.salvage[2]+'/1',sum(s.fleet.map(v=>v.runs))+'/2 趟分船',sum(s.seen)+'/16 港 · 灯芯 '+s.story.salvage[3]+'/1',sum(s.seen)+'/20 港 · 委托 '+s.done+'/12'][progress(s)];
 const ship=typeof G.fresh==='function';
 const first=ship?'fresh':'start',read=ship?'restore':'load',apply=ship?'act':'move';
 const init=G[first],load=G[read],move=G[apply];
 const epilogue=s=>{
  const n=sum(s.story.path);
  return endings[n<=2?0:n>=6?1:2]
 };
 function verify(s){
  const b=s.story;
  requireThat(b&&b.v===1&&Array.isArray(b.path)&&b.path.length<=scenes.length&&b.path.every(x=>num(x,1)));
  validate(s,b);return s
 }
 function attach(s){
  if(s.story===undefined)s.story={v:1,path:[],...initial()};
  return verify(s)
 }
 G[first]=(...args)=>attach(init(...args));
 G[read]=arg=>attach(load(arg));
 G[apply]=(s,cmd,arg,...rest)=>{
  if(cmd!=='story'){
   const value=move(s,cmd,arg,...rest);
   after(s,cmd,arg);return value
  }
  requireThat(!ship||s.event<0,'先完成海上见闻');
  const [key,i]=arg,b=s.story,n=progress(s);
  if(key==='choose'){
   const c=scenes[n];
   requireThat(c&&num(i,1)&&c.ready(s),'请先完成本章目标');
   c.choices[i][2](s);b.path.push(i);
   return c.choices[i][1]
  }
  return action(s,key,i)
 };
 G.book={measure,replies,title,activity,scenes,epilogue,view,progress,verify};
}
if(typeof module!=='undefined')module.exports=installStory;
