'use strict';
const avatar=diver();
let g,orbit=0,vertical=0,checkpoint=0,breath=0,raised=false,kit=0;
const kits=['均衡装具','长续航灯组','扩展气组'];
function centerView(){
  if(home||!g)return;
  aim(g,fix(g).focus);orbit=g.yaw;vertical=g.pitch;raised=false;
}
$('center').onclick=centerView;
function report(i,back){
  const c=caves[i];
  panel(c.date+'　/　'+c.name,'事故与测绘',c.history+'\n\n<b>选段</b>　'+c.zones.map(z=>z[1]).join(' → ')+
    '\n\n<small>测绘图经人工采点。迪翁泉采用纵剖面投影，鹰巢洞高依平面宽度估计。游戏中的记录器、对话、装备故障和任务均为创作，未标示真实事故坐标。</small>',[['返回',back]]);
}
function title(){
  document.body.classList.remove('wrist');
  screen(true);g=dive(2);g.s=152;assembleCover(g.id);
}
function choose(){
  const records=read('records',{});
  const full=Object.values(records).filter(v=>v===3).length;
  panel('洞潜档案　/　'+full+' / 05','选择潜点','三处洞穴，五条测绘选段。每条线有三件记录，读完后沿线返回。'+(full===5?'\n<b>全卷已修复 · 五份记录共同收入水下档案馆。</b>':''),
    [...caves.map((c,i)=>['<span>'+c.name+'<small>'+c.en+'</small></span><span>'+(records[i]!=null?records[i]+'/3 完整':'0'+(i+1))+'</span>',()=>brief(i),'route']),['返回首页',title]],title);
}
function brief(i){
  const c=caves[i];
  const gear=['双瓶背架 · 双灯 · 五枚线标','照明耗电降低 38% · 调查耗电不变','余气消耗降低 18% · 适合长距离调查'];
  panel(c.name+'　/　'+c.region,c.title,'<b>'+c.date+'</b>　'+c.history+'\n\n<b>模拟调查</b>　'+c.intro+
    '\n\n鼠标转向，W 朝视线游，G 看向下一转折。接近目标后按 E 读取，完成后自行游回起点。'+
    '\n<small>'+gear[kit]+'。时间、余气、能见度与装备均为游戏数值，不能用于现实潜水。</small>',
    [['开始潜水',()=>enter(dive(i,kit))],['切换装备　·　'+kits[kit],()=>{kit=(kit+1)%3;brief(i)}],['查看测绘选段',()=>report(i,()=>brief(i))],['重选潜点',choose]],choose);
}
function enter(state){
  kitView.reset();
  screen(false);g=state;orbit=g.yaw;vertical=g.pitch;raised=false;breath=0;checkpoint=g.clock+8;
  assembleWorld(g);
  save('save',g);
}
function wander(){
  const visited=read('visits',{});
  panel('自由探索　/　07','选择洞穴','测站可以任意顺序记录。每次回到起点后，带回的记录会合并保存。',
    [...freeIds.map(id=>{
      const n=chart(id),count=n.nodes.filter(a=>a.links.length>2).length;
      return ['<span>'+siteName(id)+'<small>'+allSites[id].region+'　·　'+(count?count+' 处分岔':'单线选段')+'</small></span><span>'+(visited[id]?.length||0)+' / '+n.marks.length+'</span>',()=>explore(id),'route'];
    }),['返回首页',title]],title);
}
function description(id){
  const c=allSites[id];
  const note=c.note||['采用雅各布井前五层选段。B 洞交点在本图范围之外。','采用迪翁泉纵剖面。原图没有平面方向，未添加横向岔道。','入口大厅连通上下游，在下游转向洛克伍德，或沿上游前往超级大厅。洞高按平面宽度估算。'][id];
  return note+'<small>'+(c.source?link(c.source,'原始洞图')+(c.film?'　'+link(c.film,'神秘园 · 魔鬼洞'):''):sources[id])+'</small>';
}
function newExploration(id){
  const state=dive(id,kit,true),history=read('visits',{})[id]||[];
  state.track=Math.max(0,chart(id).marks.findIndex((_,i)=>!history.includes(i)));enter(state);
}
function explore(id){
  const c=allSites[id],n=chart(id);
  panel(c.region+'　/　'+c.en,siteName(id),description(id)+'\n\n<b>可探索区域</b>　'+Object.keys(n.paths).map(k=>n.labels[k]).join(' · ')+
    '\n\n鼠标转向，W 朝视线游，E 记录，M 选测站，G 看向下一转折，T 返航。无需集齐。\n<small>岩壁轮廓与风险均为模拟，仅供游戏。</small>',
    [['开始探索',()=>newExploration(id)],['更换装备　·　'+kits[kit],()=>{kit=(kit+1)%3;explore(id)}],['调查手记　·　'+dispatches[id][0],()=>showDispatch(id)],['其他洞穴',wander]],wander);
}
function journal(plan=![1,5].includes(g.id),local=false){
  const n=chart(g.id),marks=objectives(g),prior=g.free?read('visits',{})[g.id]||[]:[];
  const toggle=()=>journal(!plan,local),back=()=>journal(plan,local);
  const name=g.free?siteName(g.id):caves[g.id].name;
  panel(name+'　/　'+zone(g),plan?'平面测线':'侧面投影','<canvas id="profile" width="720" height="270"></canvas>白色为自己和游迹，绿环为起点，亮黄为目标，青色为线标。'+
    '\n<b>'+targetOf(g).name+'　·　'+Math.ceil(fix(g).length)+' m</b>　'+kits[g.kit]+
    '\n记录 '+g.next+' / '+marks.length+'　主灯 '+Math.ceil(g.power)+'%　备灯 '+Math.ceil(g.cell)+'%\n'+g.log.join('\n'),
    [['继续潜水'],...(g.free&&g.dir>0?[['选择追踪测站',()=>selectPoint(back)]]:[]),[local?'显示全图':'放大附近',()=>journal(plan,!local)],
     ...([1,5,8].includes(g.id)?[]:[[plan?'侧面投影':'平面测线',toggle]]),['装备与操作',guide],
     ['测绘资料',()=>g.free?panel(name,'洞图选段',description(g.id),[['返回地图',back]],back):report(g.id,back)],...(g.dir>0?[['返航',retreat]]:[])]);
  const ctx=$('profile').getContext('2d');
  const flat=p=>plan?(g.id<5?[-p[2],p[0]]:[p[0],p[2]]):[g.id===7||g.id===6?p[0]:-p[2],-p[1]];
  const bounds=[0,1].map(k=>n.nodes.map(a=>flat(a.p)[k])).map(a=>[Math.min(...a),Math.max(...a)]);
  const [[l,r],[a,b]]=bounds,scale=local?6:Math.min(650/(r-l||1),214/(b-a||1));
  const [cx,cy]=local?flat(g.pos):[(r+l)/2,(a+b)/2];
  function xy(p){const [x,y]=flat(p);return [360+(x-cx)*scale,135+(y-cy)*scale]}
  ctx.fillStyle='#041820';ctx.fillRect(0,0,720,270);
  ctx.lineCap='round';ctx.font='bold 16px Consolas';
  function line(p,q,col,w){
    ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.stroke();
  }
  function dot(p,col,r){
    ctx.fillStyle=col;ctx.beginPath();ctx.arc(...xy(p),r,0,2*pi);ctx.fill();
  }
  for(const e of n.edges)line(xy(e.a.p),xy(e.b.p),n.palette[e.k],4);
  ctx.setLineDash([4,4]);
  for(let i=1;i<(g.trail?.length||0);i++)line(xy(g.trail[i-1]),xy(g.trail[i]),'#d7fffa',2);
  ctx.setLineDash([]);
  for(const node of n.nodes)if(node.links.length>2)dot(node.p,'#fff',4);
  for(const p of g.beacons)dot(p,'#49ffea',6);
  dot(n.start.p,'#47ffac',10);dot(n.start.p,'#05242a',6);
  marks.forEach(({node},i)=>{
    const chosen=node===targetOf(g).node;
    dot(node.p,chosen?'#ffbf44':(g.free?g.seen.includes(i):i<g.next)?'#507680':prior.includes(i)?'#99eee7':'#d58c4e',chosen?10:6);
    const [x,y]=xy(node.p);ctx.fillStyle='#fff';ctx.fillText(i+1,x+5,y-8);
  });
  const dir=[Math.sin(g.yaw)*Math.cos(g.pitch),Math.sin(g.pitch),-Math.cos(g.yaw)*Math.cos(g.pitch)];
  line(xy(g.pos),xy(nav.add(g.pos,dir,24/scale)),'white',3);dot(g.pos,'white',6);
  const m=scale>4?10:scale>1?25:50;
  line([20,248],[20+m*scale,248],'#a3cfd6',2);ctx.fillStyle='#a3cfd6';ctx.fillText(m+' m',20,237);
}
function selectPoint(back){
  const prior=read('visits',{})[g.id]||[];
  panel('追踪　/　自由探索','选择测站','只改变指示方向，不会限制行动。',objectives(g).map(({name,node},i)=>[(i+1)+'　'+name+'　·　'+Math.round(chart(g.id).guide(g.pos,node).length)+' m'+(g.seen.includes(i)?'　已记录':prior.includes(i)?'　已归档':''),()=>{g.track=i;back()}]),back);
}
function guide(){
  panel('潜水手册　/　操作','水下定向','<b>鼠标</b> 转头　<b>W S</b> 沿视线进退　<b>A D</b> 横移　<b>空格 / C</b> 升降\n<b>L</b> 释放指针　<b>G</b> 看向下一转折　<b>J</b> 抬腕　<b>M</b> 地图\n<b>Shift</b> 加速　<b>Z</b> 轻踢　<b>E</b> 读取　<b>T</b> 返航\n<b>Q</b> 留线标　<b>X</b> 声呐　<b>F</b> 强光　<b>B</b> 备灯　<b>R</b> 备用气源\n\n圆盘内橙圈指示下一转折，白点是视线。导线上三角指向来路。自由探索可随时改选测站。返航后游回绿色起点结算。\n\n连续撞壁、顶入狭缝、浑水盲游、体力和气量耗尽都会致命。贴底会扬沙。X 扫描视线前方岩壁，J 抬腕看回波。返程估耗按当前水深和踢动档位估算，不含备用气源、绕行和停留。强光在泥雾里会反射。经过回程线标可触发免费扫描。<small>腕表为游戏折算值，不模拟配气或减压，不可用于现实导航和训练。</small>',[['了解']]);
}
function pause(){
  save('save',g);
  panel('暂停　/　'+allSites[g.id].name,'调查暂停','已回收 '+g.next+' 份记录　·　最远 '+Math.round(g.farthest)+' m',[['继续潜水'],['地图与记录',()=>journal()],...(g.dir>0?[['返航',retreat]]:[]),['潜水手册',guide],['保存并返回首页',title],['切换主灯 / 备灯',()=>action('KeyB')],['切换正常 / 轻踢',()=>action('KeyZ')],['查看腕表',()=>action('KeyJ')],...(lakeJump?[['返回湖岸',returnToLake]]:[])]);
}
function retreat(){
  if(g.dir<0)return;
  panel('返程　/　不可撤销','提前返航','本次调查将按已获取的记录结算，未读取的记录留待下次。',[['确认折返',()=>{turn(g);save('save',g);toast('已标记起点 · G 看向下一转折')}],['继续调查']]);
}
function recover(){
  if(g.free&&g.dir>0&&g.farthest>4&&atBase(g)){turn(g);return}
  if(g.dir<0){toast('游回起点 · G 看向下一转折');return}
  if(!aligned(g)){toast('靠近测站后按 E');return}
  if(g.free){
    collect(g,false);save('save',g);tone(890,.42,.25,1480);
    toast(g.track<0?'测站已全部记录，游回起点':g.log.at(-1)+'　已记录');return;
  }
  const b=caves[g.id].beats[g.next];
  function take(rich){
    const last=g.next===2;
    collect(g,rich);save('save',g);tone(890,.42,.25,1480);
    const optional=g.next===2&&g.archive==null;
    panel('记录已存档　/　0'+g.next,last?'原路返航':'读取完成',b[rich?4:5]+(last?'\n\n<b>起点已标记。按 G 查看返程方向，留意气量。</b>':''),[[last?'开始返程':optional?'检查周围':'继续前进',optional?decide:null]]);
  }
  panel('现场记录　/　0'+(g.next+1),b[0],b[1]+'\n\n电量余 '+Math.floor(g.power)+'%'+(g.power<13?'，不足以深度解析。':''),
    [...(g.power>=13?[[b[2]+'　−13 电',()=>take(true)]]:[]),[b[3],()=>take(false)],['暂不读取']]);
}
function action(k){
  if(k==='KeyL')lockView();
  if(k==='KeyG')centerView();
  if(k==='KeyJ')raised=!raised;
  if(k==='KeyE')recover();
  if(k==='KeyT')retreat();
  const msg=use(g,k);
  if(msg){toast(msg);tone(k==='KeyX'?1350:660,.35)}
}
function review(){
  const c=caves[g.id],q=c.question;
  function file(i){
    const ok=i===q[3],checked=read('checked',{});
    if(ok){
      checked[g.id]=true;save('checked',checked);
      const shelf=read('shelf',{});shelf[g.id]=g.log;save('shelf',shelf);
    }
    panel('调查校订　/　'+Object.keys(checked).length+' / 5',ok?'展签已核定':'证据不足',
      (ok?c.outro:'请对照本次带回的记录。未恢复的细节可以在下次调查时继续解析。')+'\n\n'+g.log.join('\n')+
      (Object.keys(checked).length===5?'\n<b>五卷已校订 · 水下展览开放</b>':''),
      [...(ok?[]:[['重新校订',review]]),['查阅事故与测绘',()=>report(g.id,choose)],['选择潜点',choose]],choose);
  }
  panel('返航后　/　档案馆','校订展签',q[0]+'\n\n'+g.log.join('\n'),[[q[1],()=>file(0)],[q[2],()=>file(1)],['返回潜点',choose]],choose);
}
function end(){
  const c=allSites[g.id],fail=!!g.death;
  save('save',null);
  const stats='\n\n记录 '+g.next+' / '+objectives(g).length+'　·　用时 '+Math.floor(g.clock)+' 秒　·　最远约 '+Math.round(g.farthest)+' m'+
    '\n'+(c.flat?'最大相对下潜 ':'最深 ')+g.maxDepth.toFixed(1)+' m　·　最低视程 '+g.minVis.toFixed(1)+' m　·　找回线标 '+g.marked;
  const buttons=[['再次下潜',()=>enter(dive(g.id,g.kit,g.free))],['选择洞穴',g.free?wander:choose],...(lakeJump?[['返回湖岸',returnToLake]]:[]),['返回首页',title]];
  if(fail){
    panel('模拟死亡　/　'+c.name,g.over,g.death+stats,buttons,title);return;
  }
  if(g.free){
    const visits=read('visits',{});
    visits[g.id]=[...new Set([...(visits[g.id]||[]),...g.seen])];save('visits',visits);
    panel('探索归档　/　'+siteName(g.id),'探洞归来','累计测站 '+visits[g.id].length+' / '+objectives(g).length+'\n'+g.log.join('\n')+stats+'\n\n'+dispatchLog(g.id,visits[g.id]),buttons,title);return;
  }
  const records=read('records',{});
  records[g.id]=Math.max(records[g.id]||0,g.proof);save('records',records);
  if(g.next===3)buttons.unshift(['校订展签',review]);
  panel('潜水复盘　/　'+c.name,g.over,(g.next<3?'你带着现有线索回到交接处。':g.proof<3?'部分记录尚未深度解析。':c.outro)+stats,buttons,title);
}
function look(x,y){orbit+=x*.0039;vertical=clamp(vertical-y*.0039,-Math.PI/2,Math.PI/2);g.yaw=orbit;g.pitch=vertical}
const disk=document.createElement('canvas');disk.width=disk.height=242;disk.id='disk';$('hud').append(disk);
disk.title='抬腕或放下 J';disk.onclick=()=>action('KeyJ');
function radar(focus){
  const c=disk.getContext('2d');
  c.clearRect(0,0,242,242);
  function dot(x,y,r,col,stroke=false){
    c.beginPath();c.arc(121+x*110,121-y*110,r,0,2*pi);
    c.strokeStyle=c.fillStyle=col;c.lineWidth=3;if(stroke)c.stroke();else c.fill();
  }
  dot(0,0,110,'#03132099');dot(0,0,110,'#9ed6df88',true);
  c.fillStyle='#b0fff633';c.fillRect(11,120,220,2);c.fillRect(120,11,2,220);
  const [x,y,z]=nav.diff(focus,g.pos),yaw=Math.atan2(x,-z)-orbit;
  const dx=Math.hypot(x,z)<.001?0:Math.atan2(Math.sin(yaw),Math.cos(yaw));
  const dy=Math.atan2(y,Math.hypot(x,z))-vertical,q=.83/Math.max(.87,Math.hypot(dx,dy));
  dot(dx*q,dy*q,15,'#ffba5c',true);dot(0,0,7,aligned(g)?'#5cffb3':'white');
}
function hud(){
  const c=allSites[g.id],n=chart(g.id),{focus,length}=fix(g),target=targetOf(g);
  const cost=homeCost(g);
  const near=nearby(g),vis=waterRange(g),branch=n.nodes.find(a=>a.links.length>2&&nav.dist(a.p,g.pos)<4);
  $('telemetry').textContent=zone(g)+'　 /　 视程约 '+vis.toFixed(1)+' m'+(g.quiet?'　轻踢':'');
  $('location').innerHTML='<strong>'+(g.free?siteName(g.id):c.name)+'　'+(c.flat?'Δ ':'↓ ')+depthAt(g).toFixed(1)+' m</strong>'+ (g.free?'自由探索':'剧情调查')+'　/　'+g.next+' / '+boxes.length;
  $('goal').textContent=target.name+'　约 '+Math.ceil(length)+' m';
  $('stats').innerHTML=stat('余气',g.gas)+stat(g.backup?'独立备灯':g.boost?'主灯 · 强光':'主灯电量',g.backup?g.cell:g.power,'%','#f7c785')+ '返程估耗 '+cost.gas+'%<br>R 备用 × '+g.spare+'　 Q 线标 × '+(5-g.beacons.length);
  $('warn').textContent=hazard(g)||(g.gas<24?(g.spare?'余气告急 · R 接入备用气源':'余气告急'):g.dir>0&&cost.gas+12>=g.gas?'接近返程用气量 · T 返航':g.id===2&&g.event>0&&!g.backup?'主灯故障 · B 切换备灯':g.echo>0?'声呐 '+Math.ceil(g.echo)+(raised?' s':' s · J 抬腕查看'):turbidity(g)>.52?'浑浊 · X 声呐探测':g.low?'贴底扬沙 · 上移或 Z 轻踢':g.current?'强流 · 耗气增加，Z 轻踢':'');
  $('hint').textContent=g.free&&g.dir>0&&g.farthest>4&&atBase(g)?'E　结束本次探索':g.dir>0&&near>=0?'E　记录 · '+objectives(g)[near].name:branch?'岔口　'+[...new Set(branch.links.map(e=>n.labels[e.k]))].join(' / '):g.clock<7?'W 朝视线游 · G 看向下一转折 · M 地图':'';
  $('pin').textContent='';
  const p=g.echo?focus:target.node.p;
  if(nav.dist(p,g.pos)<(g.echo?32:Math.min(14,vis))&&nav.dist(p,g.pos)>2.5){
    const q=projected(V(...p));
    if(q.visible&&canReach(g,p))pin(q.x,q.y-52,g.echo?'◇':target.name);
  }
  if(raised){$('hint').textContent='';$('pin').textContent=''}
  document.body.classList.toggle('wrist',raised);
  radar(focus);
}
function frame(t,dt){
  const move=held('KeyW','ArrowUp')-held('KeyS','ArrowDown');
  if(!home){
    const danger=g.crisis;
    swim(g,{f:move,x:held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),y:held('Space')-held('KeyC','ControlLeft'),fast:held('ShiftLeft','ShiftRight')},dt);
    if(g.over){end();return}
    if(!danger&&g.crisis){toast(g.id===2&&g.backup?'主灯故障，当前使用独立备灯。':caves[g.id].crisis);tone(347,.7,.22,119)}
    if(g.clock>checkpoint){save('save',g);checkpoint=g.clock+8}
    if(g.clock>=breath){const period=4.6-g.stress*1.75;breath=g.clock+period;regulator(period);g.breathPhase=0}
    g.breathPhase=((g.breathPhase||0)+dt/(4.6-g.stress*1.75))%1;
    
  }
  avatar.animate(t,dt,move);
  const eye=cavernFrame(g,t,dt,home,avatar,orbit,vertical);
  if(!home)hud(eye);
}
$('wander').onclick=wander;$('begin').onclick=choose;$('help').onclick=guide;$('resume').onclick=()=>{
  const saved=resumeDive(read('save'));
  if(saved)enter(saved);else title();
};
$('source').onclick=exhibition;
$('keys').innerHTML='W S 进退　 A D 横移　 空格 / C 上下　 E 读取<br>G 指向　T 返航　J 抬腕　B 备灯　M 地图';
controls([['上浮','Space'],['前进','KeyW'],['下移','KeyC'],['←','KeyA'],['后退','KeyS'],['→','KeyD'],['强光','KeyF'],['气源','KeyR'],['声呐','KeyX'],['线标','KeyQ'],['加速','ShiftLeft'],['读取','KeyE']]);
if(lakeJump){
  const id=Number(window.name.split('-')[2]);
  enter(dive(id));toast('湖底回声　·　'+allSites[id].name+'　/　W 推进，M 查看档案');
}else title();
run();

