'use strict';
const avatar=diver();
let g,orbit=0,vertical=0,checkpoint=0,breath=0,raised=false,kit=0;
const kits=['均衡装具','长续航灯组','扩展气组'];
function centerView(){orbit=vertical=0;raised=false}
$('center').onclick=centerView;
function report(i,back){
  const c=caves[i];
  panel(c.date+'　/　'+c.name,'事故与测绘',c.history+'\n\n<b>选段</b>　'+c.zones.map(z=>z[1]).join(' → ')+
    '\n\n<small>测绘图经人工采点。迪翁泉采用纵剖面投影，鹰巢洞高依平面宽度估计。游戏中的记录器、对话、装备故障和任务均为创作，未标示真实事故坐标。</small>',[['返回',back]]);
}
function title(){
  screen(true);g=dive(2);g.s=152;assemble(g.id);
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
    '\n\nW 沿线推进，鼠标环视，G 回正。接近目标后用 A / D 和空格 / C 把白点移进橙圈，按 E 读取。返程仍按 W。'+
    '\n<small>'+gear[kit]+'。时间、余气、能见度与装备均为游戏数值，不能用于现实潜水。</small>',
    [['开始潜水',()=>enter(dive(i,kit))],['切换装备　·　'+kits[kit],()=>{kit=(kit+1)%3;brief(i)}],['查看测绘选段',()=>report(i,()=>brief(i))],['重选潜点',choose]],choose);
}
function enter(state){
  screen(false);centerView();g=Object.assign(dive(state.id),state);breath=0;checkpoint=g.clock+8;
  assemble(g.id);
  save('save',g);
}
function journal(plan=false){
  const c=caves[g.id];
  panel('记录板　/　'+c.name,plan?'测站平面投影':'纵向剖面','<canvas id="profile" width="720" height="252"></canvas>白色为当前位置，橙色为调查点，青色为线标。'+
    (plan&&g.id===1?'迪翁泉只有纵剖图，未补画平面弯道。':'')+
    '\n<b>'+zone(g)+'　·　'+kits[g.kit]+'</b>\n主灯 '+Math.ceil(g.power)+'%　备灯 '+Math.ceil(g.cell)+'%　最低估算能见度 '+Math.min(waterRange(g),g.minVis).toFixed(1)+' m'+
    '\n记录 '+g.next+' / 3　　深度解析 '+g.proof+' / 3\n'+g.log.join('\n'),
    [['继续潜水'],[plan?'查看纵向剖面':'查看平面投影',()=>journal(!plan)],['装备与操作',guide],['事故档案',()=>report(g.id,()=>journal(plan))],...(g.dir>0?[['提前返航',retreat]]:[])]);
  const ctx=$('profile').getContext('2d');
  const span=k=>{const v=c.path.map(p=>p[k]);return [Math.min(...v),Math.max(...v)]};
  const [l,r]=span(2),[a,b]=span(0),max=span(1)[1];
  const scale=Math.min(618/(r-l),188/(b-a||1));
  const x=s=>plan?360+(sample(c,s)[2]-(l+r)/2)*scale:58+s/c.total*632;
  const y=s=>plan?122+(sample(c,s)[0]-(a+b)/2)*scale:sample(c,s)[1]*193/max+23;
  ctx.fillStyle='#051920';ctx.fillRect(0,0,720,252);
  ctx.font='17px Consolas';ctx.fillStyle='#89adb4';ctx.strokeStyle='#17343e';
  if(!plan)for(let j=0;j<=max;j+=max>50?20:10){
    const y0=23+j*193/max;ctx.fillText(j+'m',8,y0+5);
    ctx.beginPath();ctx.moveTo(56,y0);ctx.lineTo(703,y0);ctx.stroke();
  }
  function trace(smax,color,width){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.beginPath();
    for(const s of c.lengths)if(s<smax)ctx.lineTo(x(s),y(s));
    ctx.lineTo(x(smax),y(smax));ctx.stroke();
  }
  trace(c.total,'#467986',8);trace(g.s,'#a4eaec',3);
  for(const [s,color] of [...c.targets.map(t=>[t.s,'#ffb562']),...g.beacons.map(s=>[s,'#35ebdf']),[g.s,'white']]){
    ctx.beginPath();ctx.fillStyle=color;ctx.arc(x(s),y(s),7,0,pi*2);ctx.fill();
  }
  ctx.fillStyle='#c4e0e0';ctx.fillText('0 m',53,244);ctx.fillText(Math.round(c.total)+' m',636,244);
}
function guide(){
  panel('潜水手册　/　操作','从洞口到回程','<b>W S</b> 沿测线进退　<b>A D</b> 横移　<b>空格 / C</b> 上下移动\n<b>鼠标</b> 自由环视　<b>L</b> 释放指针　<b>G</b> 回正　<b>J</b> 抬腕\n<b>Shift</b> 加速　<b>Z</b> 轻踢　<b>E</b> 读取　<b>T</b> 折返　<b>M</b> 地图\n<b>Q</b> 留线标　<b>X</b> 声呐　<b>F</b> 强光　<b>B</b> 备灯　<b>R</b> 备用气源\n\n圆盘是沿行进方向观察的断面。用横移和升降把白点移入橙圈。遇横流时蓝圈表示受扰动较小的区域。回收三件记录后将自动转身，按 W 返航。\n\n擦壁和贴底加速会扬沙，浑水中强光容易反射。声呐标出岩壁和目标，消耗 6 电。返程经过线标可触发一次免费扫描。深度解析消耗 13 电。腕表 BAR EQ 表示游戏内的合计余气折算值。<small>本作没有模拟配气或减压，不能用于潜水训练及路线判断。</small>',[['了解']]);
}
function pause(){
  save('save',g);
  panel('暂停　/　'+caves[g.id].name,'调查暂停','已回收 '+g.next+' 份记录　·　深入 '+Math.round(g.s)+' m',[['继续潜水'],['剖面与记录',journal],['潜水手册',guide],['保存并返回首页',title],['切换主灯 / 备灯',()=>action('KeyB')],['切换正常 / 轻踢',()=>action('KeyZ')],['查看腕表',()=>action('KeyJ')],...(lakeJump?[['返回湖岸',returnToLake]]:[])]);
}
function retreat(){
  if(g.dir<0)return;
  panel('返程　/　不可撤销','提前返航','本次调查将按已获取的记录结算，未读取的记录留待下次。',[['确认折返',()=>{turn(g);centerView();save('save',g);toast('已转身，按 W 返航')}],['继续调查']]);
}
function recover(){
  if(g.dir<0){toast('沿线按 W 返回起点');return}
  if(!aligned(g)){toast(distance(g)>2.4?'继续靠近记录仪':'移动白点进入橙圈，再按 E');return}
  const b=caves[g.id].beats[g.next];
  function take(rich){
    const last=g.next===2;
    collect(g,rich);if(last)centerView();save('save',g);tone(890,.42,.25,1480);
    const optional=g.next===2&&g.archive==null;
    panel('记录已存档　/　0'+g.next,last?'原路返航':'读取完成',b[rich?4:5]+(last?'\n\n<b>已自动转身。按 W 返回出发点，留意气量。</b>':''),[[last?'开始返程':optional?'检查周围':'继续前进',optional?decide:null]]);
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
  const c=caves[g.id],fail=g.over==='信号中断',records=read('records',{});
  if(!fail){records[g.id]=Math.max(records[g.id]||0,g.proof);save('records',records)}
  save('save',null);
  const msg=fail?'剩余气量耗尽，调查中断。加速与擦壁会增加消耗。':g.next<3?'你带着现有线索回到交接处。水下还有未解的疑点。':g.proof<3?'安全返回。部分设备只保留了表面信息，完整解析三份记录才能揭开真相。':c.outro;
  panel('潜水复盘　/　'+c.name,g.over,msg+'\n\n最大进深 '+Math.round(g.farthest)+' m　·　解析 '+g.proof+'/3　·　用时 '+Math.floor(g.clock)+' 秒\n最深 '+g.maxDepth.toFixed(1)+' m　·　最低估算能见度 '+g.minVis.toFixed(1)+' m　·　找回线标 '+g.marked,
    [['选择潜点',choose],['再次调查',()=>brief(g.id)],...(!fail&&g.next===3?[['校订展签',review,'primary']]:[]),...(lakeJump?[['返回湖岸',returnToLake]]:[]),['返回首页',title]],title);
}
function look(x,y){orbit+=x*.0039;vertical=clamp(vertical-y*.0039,-1.53,1.53)}
const disk=document.createElement('canvas');disk.width=disk.height=242;disk.id='disk';$('hud').append(disk);
function radar(p){
  const c=disk.getContext('2d');
  c.clearRect(0,0,242,242);
  function dot(x,y,r,col,stroke=false){
    c.beginPath();c.arc(121+x*110,121-y*110,r,0,2*pi);
    c.strokeStyle=c.fillStyle=col;c.lineWidth=3;if(stroke)c.stroke();else c.fill();
  }
  dot(0,0,110,'#03132099');dot(0,0,110,'#9ed6df88',true);
  c.fillStyle='#b0fff633';c.fillRect(11,120,220,2);c.fillRect(120,11,2,220);
  const pulse=eddy(g);
  if(pulse)dot(pulse.x,pulse.y,41,'#76f5ff',true);
  else if(p)dot(p.x,p.y,36,'#ffba5c',true);
  dot(g.x,g.y,10,aligned(g)?'#5cffb3':'white');
}
function hud(first){
  const c=caves[g.id],p=g.dir>0?c.targets[g.next]:null,dist=distance(g);
  const [,depth,,w,h]=sample(c,g.s);
  const vis=waterRange(g);
  $('telemetry').innerHTML=zone(g)+'　 /　 视程约 '+vis.toFixed(1)+' m'+(g.quiet?'　轻踢':'');
  $('location').innerHTML='<strong>'+c.name+'　↓ '+depth.toFixed(1)+' m</strong>'+ (first?'面镜视角':'跟随视角')+'　/　'+(p?'深入':'返航')+'　'+Math.round(g.s)+' m';
  $('goal').textContent=(p?('0'+(g.next+1)+'　'+c.beats[g.next][0]):'返回起点')+'　'+Math.ceil(dist)+' m';
  $('stats').innerHTML=stat('余气',g.gas)+stat(g.backup?'独立备灯':g.boost?'主灯 · 强光':'主灯电量',g.backup?g.cell:g.power,'%','#f7c785')+'R　备用 × '+g.spare+'　　 Q　线标 × '+(5-g.beacons.length);
  $('warn').textContent=g.gas<24?(g.spare?'余气告急 · R 接入备用气源':'余气告急'):g.echo>0?'声呐扫描 '+Math.ceil(g.echo)+' s':turbidity(g)>.52?'浑浊 · X 声呐探测':Math.min(w,h)<2.45?'狭窄处 · 保持居中':'';
  const pulse=eddy(g);
  if(pulse)$('warn').textContent=(pulse.active?'横流中':'横流将至')+' · 把白点移入蓝圈';
  $('hint').textContent=p&&dist<2.4?aligned(g)?'E　读取记录仪':'A D 横移 · 空格上移 · C 下移':!p&&g.s>g.farthest-9?'已转身 · W 返航':'';
  $('pin').textContent='';
  if(Math.cos(orbit)<.55||Math.abs(vertical)>1.)$('warn').textContent='偏离推进方向 · G 回正';
  if(g.id===2&&g.event>0&&!g.backup)$('warn').textContent='主灯故障 · B 切换备灯';
  if(p&&dist>2.4&&dist<(g.echo?18:Math.min(13,vis))){
    const q=projected(boxes[g.next].position);
    if(q.visible)pin(q.x,q.y-65,Math.ceil(dist)+' m');
  }
  radar(p);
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
$('begin').onclick=choose;$('help').onclick=guide;$('resume').onclick=()=>enter(read('save'));
$('source').onclick=exhibition;
$('keys').innerHTML='W S 进退　 A D 横移　 空格 / C 上下　 E 读取<br>鼠标环视　G 回正　J 抬腕　B 备灯　M 地图';
controls([['上浮','Space'],['前进','KeyW'],['下移','KeyC'],['←','KeyA'],['后退','KeyS'],['→','KeyD'],['强光','KeyF'],['气源','KeyR'],['声呐','KeyX'],['线标','KeyQ'],['加速','ShiftLeft'],['读取','KeyE']]);
if(lakeJump){
  const id=Number(window.name.split('-')[2]);
  enter(dive(id));toast('湖底回声　·　'+caves[id].name+'　/　W 推进，M 查看档案');
}else title();
run();

