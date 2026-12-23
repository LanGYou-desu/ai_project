'use strict';
const actor=mountaineer();
actor.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
let g,pitch=0,zoom=5,foot=0,saveAt=0;
const dist=p=>Math.hypot(g.x-p.x,g.z-p.z);
function title(){
  g=start();screen(true);
}
function enter(state){
  screen(false);g=state;instrument.open=false;foot=g.walked;pitch=.115;zoom=5;lens=65;eyes=true;saveAt=g.time+10;
  const savedYaw=g.yaw;focusOn(points(g.i)[0]);if(g.free||g.time>0){g.yaw=savedYaw;pitch=.14}
  camp(g);if(!g.free)save('save',g);
}
function intro(state){
  const a=stages[state.i];
  panel('搜救记录　/　0'+(state.i+1)+'　'+a[0],a[1],a[8]+'\n\n<b>'+a[6]+'　·　先接收电台，再抵达交接点</b>\n'+(state.i?'蓝色标记是额外线索，可在手记中定位。':'WASD 行走，移动鼠标转向，F 对准目标，E 调查。蓝色标记是额外线索。\n\n<small>本作采用分段地形。搜救情节为创作，未经许可禁止穿越鳌太线。</small>'),[['进入搜救区',()=>enter(state)],['返回首页',title]],title);
}
function explore(){
  panel('自由探索　/　秦岭主脊','选择起点','在六处山脊和五处林地、湖畔观景点按 E 收录手记，普通行走不消耗补给。长时间冲刺、陡坡失足和冰湖久留仍有危险。M 标记目标或切换天气，F 对准目标，Shift 加速。'+
    '\n<small>不覆盖剧情存档。高程取自 Copernicus DEM，禁止用于实地导航。</small>',
    [...stages.map((a,i)=>[a[0]+'　·　'+Math.round(height(...origin(i)))+' m',()=>enter(start(i,true)),'']),['林地与湖畔观景点',landscapeMenu,'primary'],['返回',closePanel]]);
}
function guide(){
  panel('行动指南　/　操作','风雪搜救','<b>W A S D</b> 行走　<b>鼠标 / 方向键</b> 环顾　<b>滚轮</b> 变焦\n<b>V</b> 切换人称　<b>J</b> 手持仪　<b>P</b> 全景拍摄　<b>L</b> 释放指针\n<b>F</b> 对准目标　<b>E</b> 调查　<b>M</b> 地形与档案\n<b>Shift</b> 快走　<b>空格</b> 顶风稳步　<b>1 / 2</b> 热饮 / 口粮\n\n沿线会依次出现塘口村、2900营地、鳌山导航架、药王庙、麦秸岭、水窝子、飞机梁、金字塔、西塬、九重石海、万仙阵、雷公庙、东跑马梁、大爷海、拔仙台和文公庙等名称。\n\n跟随菱形寻找电台与交接点。调查蓝色标记能拼起另一位失联者的行踪。碎石会减速，背风坡会削弱阵风。J 查看前方 90 米地形和风力，电台处可以选择保温内胆或补给。耗尽热量会失温遇难。持续冲刺可能过劳，陡坡上按空格稳步，水中久留有溺亡风险。\n\n自由探索可以跨区域移动，用 M 查看地名册和天气。<small>情节受神秘园鳌太线系列启发。地形与位置仅供游戏体验，严禁非法穿越保护区。</small>',[['明白了']]);
}
function pause(){
  if(!g.free)save('save',g);
  panel('暂停　/　'+stages[g.i][0],g.free?'自由探索':'搜救暂停','已步行 '+Math.round(g.walked)+' m　·　'+Math.floor(g.time/60)+' 分 '+Math.floor(g.time%60)+' 秒',
    [['继续行走'],['行动指南',guide],['地形与档案',journal],[g.free?'返回首页':'保存并返回首页',title],[eyes?'切换第三人称':'切换第一人称',()=>action('KeyV')],['全景观景',switchPanorama],['查看手持仪',()=>action('KeyJ') ]]);
}
function compass(p){return Math.atan2(p.x-g.x,g.z-p.z)}
function journal(){
  if(g.free)return openMap();
  const pts=points(g.i);
  const ac=[['对准当前目标',()=>action('KeyF')]];
  if(!g.found.includes(g.i))ac.push(['对准遗留物　'+Math.round(dist(pts[1]))+' m',()=>g.yaw=compass(pts[1])]);
  panel('地形手记　/　'+stages[g.i][0],'山脊等高线','<canvas id="topo" width="480" height="228"></canvas>上方为北　·　等高距 20 m　·　白色箭头为本人\n'+('<b>呼号核验 '+g.intel+'/6　　遗留物 '+g.found.length+'/6</b>\n'+g.log.join('\n')), [...ac,['返回']]);
  const c=$('topo').getContext('2d'),s=1.65;
  for(let i=0;i<480;i+=2)for(let j=0;j<228;j+=2){
    const h=height(g.x+(j-114)*s,g.z-(i-240)*s);
    const b=clamp(33+(h-height(g.x,g.z))*.12,8,59);
    c.fillStyle=h%20<1.45?'#9aafaa':'hsl(195,22%,'+b+'%)';c.fillRect(i,j,2,2);
  }
  plotTrail(c,x=>240+(g.z-x)/s,y=>114+(y-g.x)/s);
  pts.forEach((p,i)=>{
    if(i===1&&g.found.includes(g.i)||!i&&g.phase)return;
    const x=240+(g.z-p.z)/s,y=114+(p.x-g.x)/s;
    c.fillStyle=i===1?'#69ffff':'#ffbc53';c.fillRect(x-4,y-4,8,8);c.font='bold 15px sans-serif';c.fillText(p.title,x+6,y-6);
  });
  c.translate(240,114);c.rotate(g.yaw);c.beginPath();c.moveTo(12,0);c.lineTo(-8,7);c.lineTo(-5,0);c.lineTo(-8,-7);c.fillStyle='white';c.fill();
}
function nearby(){
  return points(g.i).findIndex((p,i)=>dist(p)<5.8&&(i===1?!g.found.includes(g.i):i===0?!g.phase||!g.cacheUsed:g.phase));
}
function cacheMenu(){
  function take(choice){
    if(useCache(g,choice)){
      save('save',g);tone(468,.24);toast(choice==='liner'?'内胆已装入 · 55 秒保温':'体力恢复 · 口粮 +1');
    }
  }
  panel('搜救装备　/　每章一次','电台补给箱','箱里有两套物资，你可以取走一套，另一套留给后队。\n热量 '+Math.ceil(g.heat)+'%　·　体力 '+Math.ceil(g.stamina)+'%',
    [['保温内胆　+8 热量 · 保温 55 秒',()=>take('liner')],['休整补给　恢复体力 · 口粮 +1',()=>take('ration')],['暂不领取']]);
}
function interact(){
  const a=stages[g.i],i=nearby();
  if(i<0){toast('靠近标记至 5 m 内再调查');return}
  if(i===0&&g.phase){cacheMenu();return}
  if(i===0){
    const receive=()=>{
    g.phase=1;g.log.push(a[1]+' · '+a[9]);save('save',g);
    panel('电台　/　记录已存档',a[1],a[9]+'\n\n蓝色标记附近可能还有物证，或直接前往交接点。',[['打开补给箱',cacheMenu],['转向遗留物',()=>focusOn(points(g.i)[1])],['转向交接点',()=>action('KeyF')]]);
    };
    if(g.i%2)tune(receive);else receive();
  }else if(i===1){
    g.found.push(g.i);g.log.push(a[10]);save('save',g);
    panel('物证　/　'+g.found.length+' OF 6','遗留物',a[10],[['对准任务目标',()=>action('KeyF')]]);
  }else{
    const finish=choice=>{
      const msg=a[choice?13:14];
      advance(g,choice);
      if(g.over){ending();return}
      save('save',g);
      panel('交接完成　/　下一区域已保存','搜救简报',msg+'\n\n队伍轮换，体力恢复，热量补充 25 点。',[['下一章',()=>intro(g)],['返回首页',title]],()=>intro(g));
    };
    panel('交接点　/　热量 '+Math.round(g.heat)+'%','抉择',g.found.includes(g.i)?a[10]:'还有一件遗留物未调查。交接后将离开这片区域。',[ [a[11],()=>finish(true)],[a[12],()=>finish(false)],['稍后决定'] ]);
  }
}
function ending(){
  const loss=trailRisks.find(([,name])=>name===g.over);
  if(loss){
    const retry=()=>{
      if(g.free)return Number.isInteger(g.spot)?visitSpot(g.spot):enter(start(g.i,true));
      const n=start(g.i);n.found=g.found.filter(i=>i<g.i);n.intel=Math.min(g.intel,g.i);intro(n);
    };
    lakeEffect.style.opacity='0';sinkButton.hidden=true;
    panel('模拟死亡　/　'+(ecology.vistas[g.spot]?.name||stages[g.i][0]),g.over,
      loss[2]+'\n\n<b>下次尝试</b>　'+loss[3]+'。\n海拔 '+Math.round(height(g.x,g.z))+' m　·　步行 '+Math.round(g.walked)+' m',
      [['重新进入本段',retry],['返回首页',title]],title);
    return;
  }
  const txt={'护送归队':'担架顺利交到山下。第二份报告还留在值班台上，等待下一个天亮。','两个回音':'时间戳终于吻合。两名素未谋面的人，靠同一台旧电台彼此回应了五天。谷底组也报来平安，名单上的两行名字终于都划去了。','未结的呼号':'山脊上的人平安归队。因为缺少记录，第二个呼号仍留在失联名单上。多调查遗留物并核对呼号，可以补全时间线。'};
  {save('save',null);save('ends',[...new Set([...read('ends',[]),g.over])])}
  panel('行动复盘　/　结局 '+read('ends',[]).length+' / 3',g.over,txt[g.over]+'\n\n步行 '+Math.round(g.walked)+' m　·　物证 '+g.found.length+' 份　·　核验 '+g.intel+' 次',[['重新搜救',()=>intro(start())],['返回首页',title]],title);
}
function look(x,y){
  const rate=(eyes||panoramic?lens/65:1)*.0038;
  g.yaw+=x*rate;pitch=clamp(pitch+y*rate,-1.545,1.545);
}
$('view').onwheel=e=>{
  if(home||blocked())return;
  if(eyes||panoramic)lens=clamp(lens+e.deltaY*.035,29,87);
  else zoom=clamp(zoom+e.deltaY*.005,2.6,11)
};
function action(key){
  if(key==='KeyP'){switchPanorama();return}
  if(panoramic)return;
  if(key==='KeyJ'){if(!lakeState?.inWater){eyes=true;instrument.open=!instrument.open}return}
  if(lakeState&&key==='KeyF'){focusOn(lakeState.lake);return}
  if(lakeState?.inWater&&key==='KeyV')return;
  if(key==='KeyV'){instrument.open=false;eyes=!eyes;pitch=.12;toast(eyes?'第一人称':'第三人称');return}
  if(key==='KeyL')lockView();
  if(g.free){
    if(key==='KeyE')survey();
    if(key==='KeyF')focusOn(g.waypoint||lookout(g.i));
    return;
  }
  if(key==='KeyF'){focusOn(points(g.i)[g.phase?2:0])}
  if(key==='KeyE')interact();
  if(key==='Digit1'||key==='Digit2')toast(supply(g,key==='Digit1')?key==='Digit1'?'饮用热饮 · 14 秒保温':'已补充口粮':'这项补给已用完');
}
function hud(wind){
  const a=stages[g.i],p=points(g.i),goal=p[g.phase?2:0];
  const spot=g.free&&ecology.vistas[g.spot];
  const here=spot&&dist(spot)<300?spot.name:g.free?'秦岭山地':a[0];
  $('location').innerHTML='<strong>'+here+'　'+Math.round(height(g.x,g.z))+' m</strong>'+(g.free?'自由探索　·　'+Math.round(g.walked)+' m':'0'+(g.i+1)+' / 06　'+a[1]+'　·　'+a[6]);
  $('goal').textContent=g.free?'M　地形图与天气':(g.phase?'前往交接点':'寻找电台')+'　'+Math.round(dist(goal))+' m';
  $('stats').innerHTML=g.free?'':stat('热量'+(g.warm?' · 保温':g.liner?' · 内胆 '+Math.ceil(g.liner)+' s':''),g.heat)+stat('体力',g.stamina,'%','#c3e6db')+'1 热饮 × '+g.tea+'　 2 口粮 × '+g.food;
  $('warn').textContent=g.free?'':g.heat<23?'热量过低 · 1 热饮':wind>.55?'强风 · 按住空格稳步':'';
  $('hint').textContent='';$('pin').textContent='';
  if(g.free)return openHud();
  const near=nearby(),side=!g.found.includes(g.i)&&dist(p[1])<100;
  if(near!==-1)$('hint').textContent=near===0&&g.phase?'E　打开补给箱':'E　调查'+p[near].title;
  const pt=projected(V(goal.x,height(goal.x,goal.z)+3,goal.z));
  if(pt.visible&&pt.x>40&&pt.x<innerWidth-40)pin(pt.x,pt.y-58,Math.round(dist(goal))+' m');
  else pin(Math.sin(compass(goal)-g.yaw)>0?innerWidth-60:60,innerHeight*.46,'F 转向');
  const extra=$('extra'),q=projected(V(p[1].x,height(p[1].x,p[1].z)+1.3,p[1].z));
  extra.hidden=!side||!q.visible;
  extra.style.left=q.x+'px';extra.style.top=q.y-32+'px';extra.textContent='◆ 物证 '+Math.round(dist(p[1]))+' m';
}
function frame(t,dt){
  let motion=0;
  const brace=held('Space')&&!panoramic;
  if(crossing)return;
  if(!home){
    g.yaw+=dt*1.66*(held('ArrowRight')-held('ArrowLeft'));
    pitch=clamp(pitch+dt*1.22*(held('ArrowDown')-held('ArrowUp')),-1.545,1.545);
    if(!panoramic)motion=walk(g,{forward:held('KeyW')-held('KeyS'),right:held('KeyD')-held('KeyA'),fast:held('ShiftLeft','ShiftRight'),brace},dt);
    if(g.over){ending();return}
    if(!g.free&&g.time>saveAt){save('save',g);saveAt=g.time+10}
    if(g.walked>foot){tone(87,.11,.31,28);foot=g.walked+1.47}
  }
  updateLake(dt);
  if(lakeState?.inWater)instrument.open=false;
  const h=height(g.x,g.z),y=home?-.15:g.yaw;
  actor.root.position.set(g.x,h,g.z);actor.root.rotation.y=-y;
  actor.animate(dt,t,Math.min(1.65,motion/3.6),brace);
  actor.root.visible=home||(!eyes&&!panoramic);
  if(!actor.root.visible)eyeFrame(t,motion,brace);
  else{
  fieldOfView(56);
  const side=home&&camera.aspect>1?1.46:home?.39:0,d=home?(camera.aspect<1?5.32:3.88):zoom;
  const dir=home?-.22+Math.sin(t*.12)*.044:y;
  const cx=g.x-d*Math.sin(dir)-side*Math.cos(dir),cz=g.z+d*Math.cos(dir)-side*Math.sin(dir);
  const back=height(cx,cz)-h;
  camera.position.set(cx,Math.max(h+(home?1.43:2.2+zoom*.13+clamp(pitch,-.45,.92)*zoom+back*.7),h+back+.62),cz);
  camera.lookAt(g.x-side*Math.cos(dir),h+(home?(camera.aspect<1?1.67:1.27):.66),g.z-side*Math.sin(dir));
  }
  lakeEye(t);camera.updateMatrixWorld();mountainFrame(g,t,home);
  if(!home&&!panoramic){hud(weather(g));if(g.free)extra.hidden=true;lakeHud();const warning=trailWarning(g);if(warning)$('warn').textContent=warning;if(instrument.open){$('pin').textContent='';$('extra').hidden=true}}
}
$('begin').onclick=()=>intro(start());$('wander').onclick=explore;$('help').onclick=guide;
$('resume').onclick=()=>enter(read('save'));
$('source').onclick=()=>panel('实景档案　/　秦岭','地形与创作','山体采用 Copernicus GLO-30 高程数据。剧情取六段山地，段间跳转。林地、草地、裸岩与湖泊使用 ESA WorldCover 2021 地表分类。依据《太白山志》调节植被，单株位置、高度与密度为模拟值。地标、天气及剧情经艺术处理。<small>© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium · CC BY 4.0</small>\n\n参考神秘园《绝望的12天》《鳌太山谷荒野求生》。仅供虚拟体验，严禁非法穿越。<small>produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.</small>',[['返回']]);
$('keys').innerHTML='WASD 行走　鼠标环顾　J 手持仪　P 全景<br>Shift 快走　空格稳步　F 转向　E 调查　M 手记';
const extra=document.createElement('div');extra.id='extra';extra.style.cssText='color:#79ffff;transform:translateX(-50%);font-size:13px;white-space:nowrap';$('hud').append(extra);
controls([['↶','ArrowLeft'],['↑','KeyW'],['↷','ArrowRight'],['←','KeyA'],['↓','KeyS'],['→','KeyD'],['热饮','Digit1'],['口粮','Digit2'],['快走','ShiftLeft'],['稳步','Space'],['转向','KeyF'],['调查','KeyE']]);
if(joined&&window.name.startsWith('field-return-')){
  const index=Number(window.name.split('-')[2]);
  let state;try{state=parent.fieldReturn}catch{/* Separate file origins fall back to the shore view. */}
  if(state&&!state.free){enter({...state,sink:0});focusOn(ecology.tarns[index])}
  else visitSpot(index+3);
  toast('湖底的回声消散了');
}else title();
run();

