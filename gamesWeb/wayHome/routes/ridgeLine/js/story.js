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
 const title='末班车 21:17',activity='夜班专票';
 const initial=()=>({rides:Array(8).fill(0),ticket:null});
 const tickets=[
  ['学徒阿南',[0,1,3],85],['护士何婶',[4,2,0],130],['提琴手小羽',[6,1,5],220],['检票员周叔',[7,4,6],280],
  ['档案员',[8,10,9],400],['桥梁工程师',[11,2,13],620],['合唱团',[12,3,10,15],840],['老司机林青',[14,16,2,4],1200]
 ];
 const label=i=>G.stops[i][2];
 function validate(s,b){
  requireThat(list(b.rides,8));const t=b.ticket;if(t===null)return;
  requireThat(list(t,3)&&t[0]<8&&t[1]<G.count(s)&&t[2]>=1&&t[2]<tickets[t[0]][1].length&&tickets[t[0]][1].every(p=>p<G.count(s)))
 }
 function action(s,key,i){
  const b=s.story;
  if(key==='cancel'){requireThat(b.ticket);b.ticket=null;return '已取消本次预约，之后可重新发车。'}
  requireThat(key==='book'&&!b.ticket&&num(i,7)&&tickets[i][1].every(p=>p<G.count(s)));
  b.ticket=[i,tickets[i][1][0],1];return '已保留一席，线路接通后点「运行一天」。'
 }
 function after(){}
 // The reserved traveller uses the real train schedule. Advance once per simulation step.
 G.boardSpecial=(s,snapshot,dist)=>{
  const b=s.story,t=b.ticket;if(!t)return;
  const [id,at,step]=t,[,path,pay]=tickets[id],to=path[step];
  const train=snapshot.find(m=>m.p===at&&Number.isFinite(dist[at][to])&&dist[at][to]===1+dist[m.q][to]);
  if(!train)return;
  t[1]=train.q;
  if(t[1]===to)t[2]++;
  if(t[2]===path.length){
   b.rides[id]++;s.cash+=pay+(branch(s,2)===1?80:0);b.ticket=null
  }
 };
 function view(s){
  const b=s.story,t=b.ticket;
  let out='<p>每次可预约一名乘客。专座不占普通座位，按实际班次在最短路径上换乘，按顺序停靠清单中的站。可跨天续乘，完成后可重复接送。</p>';
  if(t){
   const [i,at,k]=t,[name,path]=tickets[i],dist=G.routes(s)[at][path[k]];
   out+='<div class="keepsake"><b>'+name+' · 目前在'+label(at)+'</b><p>下一站目标 '+label(path[k])+' · '+(Number.isFinite(dist)?'最少 '+dist+' 站，等待发车':'尚未接通，请调整线路')+'</p>'+command('取消预约','cancel',i)+'</div>'
  }
  return out+tickets.map(([who,path,pay],i)=>{
   const open=path.every(p=>p<G.count(s));
   return entry('<b>'+who+'</b> · +'+(pay+(branch(s,2)===1?80:0))+' 建设金<small>'+path.map(label).join(' → ')+'</small><small>已送达 '+b.rides[i]+' 次</small>',command(!open?'待拓展':t&&t[0]===i?'在途':'预约','book',i,!open||!!t))
  }).join('')
 }
 const grant=n=>s=>s.cash+=n;
 const ride=(s,i)=>s.story.rides[i]>0;
 const scenes=[
  scene('失效的月票','学徒阿南','外婆的月票上有个时间，21:17。那是花市最后一班车，七年前停了。她说只要书院的灯还亮，车就会等放学的人。今晚，能按她当年的路线送我一次吗？','打开夜班专票预约阿南，运行列车送他从松山经书院到花市。',s=>ride(s,0),
   ['先恢复夜校接送','所有站台容量永久 +3。',()=>{}],['先加挂一节车厢','每列车永久多 1 个座位。',()=>{}]),
  scene('车窗上的白十字','护士何婶',s=>(branch(s,0)?'新站台上终于有地方坐了。':'新车厢里还能放下我的出诊箱。')+'那晚停运前，林师傅开空车来南港，载了整整一车病人。可事故报告里写的却是“擅自离岗”。','预约并送达何婶，累计送达普通乘客 60 人。',s=>ride(s,1)&&s.done>=60,
   ['找出当晚的出诊单','诊所拨款 150 建设金。',grant(150)],['从旧报纸征集亲历者','征信补贴 120 建设金，周奖章 +1。',s=>{s.cash+=120;s.stars++}]),
  scene('雨中的小提琴','提琴手小羽','我在候车室拉琴的时候，山上的雨水已经漫过轨面。广播坏了，林师傅让我把同一段旋律拉上三遍。第三遍结束，最后一个孩子才上车。','拓展北门新区，接送小羽从北门经书院到西堤。',s=>ride(s,2),
   ['把旋律录成报站曲','日常补贴永久 +18 建设金。',()=>{}],['印一套纪念车票','此后专票奖励额外 +80。',()=>{}]),
  scene('空白的十分钟','检票员周叔','我把两张票根交给你。第一张在南港打孔，第二张在北门。中间少了十分钟。停电时我摸黑剪票，那一整段路都没有留下记录。','送达周叔，并至少升级过一次增开班次。',s=>ride(s,3)&&s.lv[1]>=1,
   ['请乘客在票根背面签名','得到 360 建设金。',grant(360)],['把剪票钳交给档案馆','得到 260 建设金与一枚周奖章。',s=>{s.cash+=260;s.stars++}]),
  scene('第七卷录音','档案员',s=>(branch(s,3)?'剪票钳的缺口对上了馆藏票根。':'二十一个签名里有一个是我父亲。')+'库房深处有段剧场录音。琴声后面，能听见司机向调度台呼叫了六次。他说，桥墩裂了，别再放车。','拓展至会展半岛，接送档案员，并累计送达 500 名普通乘客。',s=>ride(s,4)&&s.done>=500,
   ['把证词公布在各站','车站收到 650 建设金。',grant(650)],['召集老乘客复核录音','复核拨款 450 建设金及两枚周奖章。',s=>{s.cash+=450;s.stars+=2}]),
  scene('桥下的水尺','桥梁工程师','当年的水位线还留在桥墩上。最后一班车倒行回了北门，十分钟后桥面被冲垮。林青保住了整车人，却因没等到许可，交回了驾驶证。','开通西岸绿带，送达工程师，所有已开放站点之间均可到达。',s=>ride(s,5)&&G.routes(s).flat().every(Number.isFinite),
   ['保留水尺，扩建避险站台','站台容量额外 +5。',()=>{}],['重修夜班列车联络线','每天每条线多运行一站。',()=>{}]),
  scene('重新排练','合唱团','七年前那班车上的孩子长大了。他们想在新城合唱那晚的曲子，给林师傅送去一封邀请函。可这回，她愿意上车吗？','开通远山都会，接送合唱团依次经过公园、花市、剧场和新城。',s=>ride(s,6),
   ['请当年的乘客来接她','乘客筹集 1200 建设金。',grant(1200)],['邀请一线司机联名写信','车队得到 900 建设金与两枚周奖章。',s=>{s.cash+=900;s.stars+=2}]),
  scene('二十一点十七分','老司机林青','阿南把月票塞回我手里，说让我坐头一排。其实我从没坐过那一排。原来从乘客这里看出去，远处的灯会一盏接着一盏亮起来。','送达林青，17 站全网互通且历史最高周客运量达到 180 人。',s=>ride(s,7)&&s.record>=180&&G.routes(s).flat().every(Number.isFinite),
   ['让每个候车的人都能搭上末班车','获得 2000 建设金。',grant(2000)],['让夜班跨过山口，驶向新城','获得 2000 建设金。',grant(2000)])
 ];
 const endings=[
  ['等人的车','新的时刻表在 21:17 后面多了一行小字，夜校散课时可延迟五分钟。林青坐在长椅上给阿南削苹果。最后一个学生跑来时，司机替他打开了前门。'],
  ['越岭夜行','林青在新城下了车。山那边又有一座站亮起灯，阿南把第一张联程票交给她。录音里反复呼叫的那个人，终于听到整条线路回答“收到”。'],
  ['回声环线','新线绕城一圈，经过旧桥，又回到花市。每晚 21:17，列车播放一段小提琴。林青偶尔搭一站，偶尔坐完全程。月票再也没有过期。']
 ];

 const replies=[
 [
  "阿南在站台上摆了两张长凳。一张给等车的人，一张给值夜班的司机。",
  "阿南把第一张新票塞进月票夹。旧票的塑封里，露出一个白色十字。"
 ],
 [
  "出诊单背面记着七个床号，最下方写着“全员平安到院”。",
  "报纸送出去的当天，调度室收到十几通电话。有人在电话里拉起了琴。"
 ],
 [
  "车门合拢前响起第一小节。小羽站在月台上，跟着曲子轻轻打拍子。",
  "第一张票印坏了，日期倒了过来。周叔却说，这和当年的一张票一模一样。"
 ],
 [
  "签到第二十一人，笔尖把票根戳了一个小孔。老人连忙伸手去扶。",
  "档案员接过钳子，试着在纸上剪了一下。月牙形的缺口严丝合缝。"
 ],
 [
  "几张泛黄的证词贴上站台。人们第一次看到了失联列车的完整呼叫记录。",
  "老乘客把录音听了六遍，终于分辨出雨声里断续的倒车警铃。"
 ],
 [
  "一根红线穿过新站台的墙面。那是当年洪水停下的位置。",
  "新电台试音那天，值班员特意回答了六次“北门收到”。"
 ],
 [
  "一群成年人在她家门口排成两列。她愣了一会儿，开始照旧点名。",
  "邀请函上有五种颜色的签字。林青把信翻过来，写了个“好”。"
 ],
 [
  "夜校门口亮起一块小牌子。只要值日生还没合上门，调度室就能看见一盏绿灯。",
  "阿南在新城的站台挂好第一张时刻表，特意空出了一格，留给更远的地方。"
 ]
];
 const measure=s=>[s.story.rides[0]+'/1 趟',s.done+'/60 人',s.story.rides[2]+'/1 趟','增班 '+s.lv[1]+'/1 级',s.done+'/500 人',G.routes(s).flat().every(Number.isFinite)?'线路互通':'仍有断点',s.story.rides[6]+'/1 趟',s.record+'/180 人 · 周纪录'][progress(s)];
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
