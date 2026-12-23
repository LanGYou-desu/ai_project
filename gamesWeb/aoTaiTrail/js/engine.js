'use strict';
// Coordinates are metres east (-z) and south (+x) from a tile-local origin.
// Keep a consistent triangle diagonal on the DEM and in collision queries.
const dem=typeof module==='object'?require('./dem'):heights;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const dx=30.82,dz=25.67;
function rawHeight(x,z){
  const a=clamp(1530-z/dz,0,2014.999),b=clamp(160+x/dx,0,654.999);
  const i=Math.floor(a)+2016*Math.floor(b),u=a%1,v=b%1;
  return u+v<=1?dem[i]*(1-u-v)+dem[i+1]*u+dem[i+2016]*v:
    dem[i+2017]*(u+v-1)+dem[i+1]*(1-v)+dem[i+2016]*(1-u);
}
// The DEM is coarser than the lake pixels. Only blend its inner shore
// into the measured water footprint, leaving all other elevations intact.
function shore(x,z){
  if(x< -275||x>425||z<340||z>655||typeof ecology==='undefined')return null;
  for(const lake of ecology.tarns){
    const u=x-lake.x,v=z-lake.z,d=Math.hypot(u,v);
    if(d>72||!lake.radius)continue;
    const t=(Math.atan2(v,u)*48/Math.PI+96)%96,i=Math.floor(t);
    const gap=d-lake.radius[i]*(1-t+i)-lake.radius[(i+1)%96]*(t-i);
    return {gap,lake};
  }
  return null;
}
function height(x,z){
  const p=shore(x,z);
  if(!p||p.gap>9)return rawHeight(x,z);
  const w=ecology.smooth(0,9,p.gap);
  return (p.lake.level+Math.max(-1.5,p.gap*.42))*(1-w)+w*rawHeight(x,z);
}
const stages=[
  ['鳌山导航架','第一声呼救',1738,164,9,-4,'晨光',.09,
   '一顶橙色帐篷，两份登记信息。昨夜的求救录音里，只有一个人报了名字。你随搜救队抵达山脊，先找到留下的电台。',
   '帐门上冻着一层薄冰。睡袋还鼓着，里面却塞满了衣服。有人在刻意保暖一部旧手机。',
   '手机里有两段不同的脚步声。它在重复播放昨晚的录音。','检查手机，耗费 8 点热量','取走帐边的补给包','手机的计步记录早在傍晚就停了。留守的人走不远。','袋里有一袋热饮和一份口粮。'],
  ['药王庙 · 麦秸岭','山脊上的第八天',1806,179,9,1,'浓雾',.31,
   '录音里的人数着第八个清晨。指挥组却说，刚收到的求救只有三天。雾里飘来一下很轻的哨声。',
   '石缝里有一截红布，边缘的两排针脚和帐篷补丁一样。里面卷着一张记满日期的纸。',
   '纸上从第五天起，每一行都写着同一句话。听到三声就回应。','守听另一频道，耗费 10 点热量','换上干燥的内层','山谷里有人回复了第三声。两人已经分开。','换衣挡住了寒意，微弱的信号也消失了。'],
  ['水窝子 · 飞机梁','风从谷底来',1964,271,10,4,'横风',.48,
   '下面的队伍捡到一只沾满泥土的手套。手套背面用笔写着一个号码，和山脊上的呼号不同。',
   '一只防水袋被两块石头夹紧。无线电里传来一阵阵强风，夹着断续的敲击声。',
   '两个频道同时响了起来。谷底的队员要你再核实一次呼号，交接队则催你尽快回报。','核对呼号，耗费 9 点热量','请求补给','两次呼叫相差整整五天。登记表合并了两支队伍。','交接队留下备用口粮，你把录音转交后方。'],
  ['2800营地 · 金字塔','白色静默',2149,287,12,2,'风雪',.7,
   '风卷起雪粒，十几步外只剩一片白。电台里有人说他看见了黄灯。你们的灯明明还没有亮。',
   '背包侧袋里有张合照。两位徒步者穿着不同季节的衣服，背后却是同一顶帐篷。',
   '头灯间歇闪烁。你听见自己的呼号从对讲机里又响了一次，慢了几秒。','校时并录音，耗费 8 点热量','在交接点短暂休整','重复呼叫来自一台无人看守的自动转发器。','积雪盖住了鞋印，手指终于有了知觉。'],
  ['西塬 · 九重石海','最后一格电',2400,294,10,3,'冻雨',.56,
   '山脊组发现一名尚有意识的徒步者。他问的第一句话是，那个下去找信号的人，回来了吗？',
   '背风处的便签上画着两根平行线。上面一根有八道刻痕，下面一根只有三道。',
   '被找到的人说，自己从没见过谷里那个人。他是在旧电台里听见他的。','把时间戳发给谷底组，耗费 10 点热量','先把伤员转交给队友','后方用录音对上了第二份失联报告。','伤员已转交，队友为你换了保暖层。'],
  ['万仙阵 · 大爷海 · 拔仙台','第十二天',2743,163,11,-1,'破晓',.25,
   '第十二个清晨。风停了几分钟。最后一次整合记录之前，你必须找到一直在转发那段呼叫的设备。',
   '电台的发射键被一根皮筋绑着。旁边写着一行小字，别让后来的人以为山上只有我。',
   '雾海漫过山脊，谷底的呼叫忽然清晰起来。你有最后一次机会为他们拼起两条时间线。','提交双人线索，耗费 6 点热量','护送已找到的伤员撤离','你把两组记录分开发出。耳机里传来接收确认声。','队员接过担架，你在下山前回望云海。']
];
// Named places collected from public route descriptions and GPS trip notes.
// They are used as the in-game route guide and as environmental callouts.
const routeLandmarks=[
  ['塘口村·龙王河口','约1740 m','山脚村落、机耕路、落叶林'],
  ['药棚','约2300 m','林线附近的简易窝棚与上升小径'],
  ['2900营地','约2900 m','平坦草坡和传统下撤点'],
  ['盆景园','约3200 m','矮灌木和石块间的草甸'],
  ['白起庙','约3288 m','石坡上的小型地标'],
  ['鳌山大梁','约3400 m','主脊上的碎石坡与风口'],
  ['鳌山导航架','约3475 m','鳌山标志塔和开阔山脊'],
  ['西跑马梁','约3371 m','宽缓山梁与裸露岩面'],
  ['药王庙','约3361 m','石堆和药王孙思邈传说地标'],
  ['麦秸岭','约3497 m','尖脊、乱石横切和强风段'],
  ['水窝子营地','约3207 m','平整草甸与近旁活水源'],
  ['飞机梁','约3469 m','连续乱石坡和梁一、二、三峰'],
  ['2800营地','约2921 m','垭口、小片松林和避风水源'],
  ['金字塔','约3500 m','缓坡顶与开阔风口'],
  ['西塬垭口','约3164 m','大石河上游一侧的垭口'],
  ['九重石海·太白梁','约3523 m','第四纪冰川石海与巨石台阶'],
  ['东塬','约3125 m','石海之间的草甸过渡带'],
  ['万仙阵','约3564 m','石阵和跑马梁入口'],
  ['雷公庙','约3533 m','风口处的石堆地标'],
  ['东跑马梁','约3500 m','宽阔但无遮蔽的高山梁'],
  ['二爷海','约3650 m','冰缘湖泊群方向的高山景观'],
  ['大爷海','约3590 m','高山湖、接待站和补给交接点'],
  ['拔仙台','约3767 m','太白山主峰与太白积雪景观'],
  ['文公庙','约3436 m','景区方向的下撤节点'],
  ['下板寺','约2774 m','景区入口和下山通道']
];
stages.forEach((a,i)=>a.route=[
  [0,1,2,3,4,5,6],
  [6,7,8,9,10],
  [10,11,12],
  [12,13,14],
  [14,15,16,17],
  [17,18,19,20,21,22,23,24]
][i]);
function origin(i){
  const a=stages[i];return [(a[3]-160)*dx,(2760-a[2])*dz];
}
function points(i){
  const a=stages[i],[x,z]=origin(i);
  return [[.28,0,'电台'],[.61,i%2?-27:25,'遗留物'],[1,0,'交接点']].map(([t,w,title])=>({x:x+t*dx*a[5]+w,z:z-t*dz*a[4],title}));
}
function start(i=0,free=false){
  const [x,z]=origin(i),target=points(i)[0];
  return {i,x,z,yaw:Math.atan2(target.x-x,z-target.z),free,food:3,tea:3,heat:100,stamina:100,
    found:[],intel:0,time:0,walked:0,phase:0,clock:0,warm:0,log:[],over:''};
}
// Local +X points south. Use the height of the upwind skyline, not the
// facing of the camera, to attenuate the chapter's simulated northerly.
function terrainShelter(x,z){
  const h=height(x,z);
  let rise=0;
  for(const d of [24,60,115])rise=Math.max(rise,(height(x-d,z)-h)/d);
  return clamp((rise-.035)*1.75,0,.72);
}
function weather(g){
  const force=g.free?.16+(g.climate||0)*.64:stages[g.i][7];
  const pulse=.5+Math.pow(.5+.5*Math.sin(g.clock*.63),3)*1.3;
  return force*pulse*(1-terrainShelter(g.x,g.z));
}
function surface(g){
  const habitat=typeof module==='object'?require('./ecology'):ecology;
  const p=habitat.patch(g.x,g.z);
  const code=p.c===80?'湖岸':p.stone>.54?'碎石':p.c===10?'林地':p.shrub>.4?'灌丛':'草甸';
  return {code,rough:clamp(p.stone*.88+p.shrub*.43,0,1)};
}
function recordTrail(g){
  const track=g.track??=[];
  const last=track.at(-1);
  if(last&&Math.hypot(g.x-last[0],g.z-last[1])<3)return;
  track.push([g.x,g.z]);
  if(track.length>720)track.shift();
}
function profile(g,step=3,count=31){
  const a=Math.sin(g.yaw)*step,b=-Math.cos(g.yaw)*step;
  return Array.from({length:count},(_,i)=>height(g.x+i*a,g.z+i*b));
}
// A single insulated pack at the radio. A detour back to it remains
// possible after locating the evidence, until the handoff.
function useCache(g,choice){
  const pt=points(g.i)[0];
  if(g.free||!g.phase||g.cacheUsed||Math.hypot(pt.x-g.x,pt.z-g.z)>5.8)return false;
  if(choice==='liner'){
    g.liner=55;g.heat=Math.min(100,g.heat+8);
  }else if(choice==='ration'){
    g.food++;g.stamina=100;g.strain=0;
  }else return false;
  g.cacheUsed=true;g.log.push(choice==='liner'?'电台补给 · 保温内胆':'电台补给 · 休整与口粮');
  return true;
}
// These counters are gameplay timers, not medical thresholds. The grade
// comes from the same DEM samples that determine walking speed.
const trailRisks=[
  ['slip','失足坠亡','陡坡上连续冲刺，鞋底打滑，最终没能停住。','松开加速，按住空格稳住脚步'],
  ['wet','冰湖溺亡','在冰冷湖水里停留太久，失去了划水能力。','尽快游回最近的湖岸'],
  ['strain','过劳倒地','长时间强行赶路后倒在山坡上，救援没能及时赶到。','停下来恢复，松开 Shift'],
  ['cold','失温遇难','失温后没能再握住电台。','按 1 喝热饮，空格顶风稳步']
];
function trailWarning(g){
  const risk=trailRisks.filter(([k])=>g[k]>.22).sort(([a],[b])=>g[b]-g[a])[0];
  if(!risk)return '';
  const [k,title,,hint]=risk;
  return title+'风险 '+Math.ceil(g[k]*100)+'%　·　'+(k==='cold'&&!g.tea?'热饮已用尽，尽快交接':hint);
}
function trailExposure(g,dt,{water,fast,moving,brace,slope}){
  function risk(k,rate){g[k]=clamp((g[k]||0)+rate*dt,0,1)}
  const hurry=moving&&fast&&!brace&&!water;
  risk('slip',hurry&&slope<-.43?Math.min(.65,-slope*.48):brace?-1:-.49);
  risk('wet',water?1/65:-.11);
  risk('strain',hurry&&(g.free||g.stamina<6)?(g.free?.009:.057):moving?-.042:-.17);
  g.cold=g.free?0:clamp(1-g.heat/27,0,1);
  const loss=trailRisks.find(([k])=>g[k]>=1);
  if(loss)g.over=loss[1];
}
function walk(g,input,dt){
  const {forward:f,right:r,fast,brace}=input,wind=weather(g);
  g.clock+=dt;g.time+=dt;g.warm=Math.max(0,g.warm-dt);
  recordTrail(g);
  const {code,rough}=surface(g);
  g.surface=code;g.liner=Math.max(0,(g.liner||0)-dt);
  const pace=brace?2.05:g.free&&fast?22:fast&&g.stamina>2?7:3.8;
  const speed=pace*(1-rough*(brace?.04:fast?.19:.09))*(g.stamina<5?.53:1)/Math.max(1,Math.hypot(f,r));
  const gust=brace||g.free?0:Math.max(0,wind-.48)*4;
  const vx=(Math.sin(g.yaw)*f+Math.cos(g.yaw)*r)*speed+gust,vz=(-Math.cos(g.yaw)*f+Math.sin(g.yaw)*r)*speed;
  const slope=(height(g.x+vx,g.z+vz)-height(g.x,g.z))/(Math.hypot(vx,vz)||1);
  const k=dt/(1+Math.abs(slope)*(brace?.55:1.75));
  const [ox,oz]=origin(g.i);
  let x=clamp(g.x+vx*k,g.free?-4200:ox-460,g.free?14000:ox+460);
  let z=clamp(g.z+vz*k,g.free?-11200:oz-565,g.free?37500:oz+260);
  if((vx||vz)&&typeof vegetation!=='undefined')[x,z]=vegetation.avoidTrees(x,z);
  const coast=shore(x,z);
  if(coast&&coast.gap<1.6){
    if(typeof joined==='undefined'||!joined)return 0;
    if(coast.gap<0){
      const maxStep=dt*(fast?5.8:3.2),k=Math.min(1,maxStep/(Math.hypot(x-g.x,z-g.z)||1));
      x=g.x+k*(x-g.x);z=g.z+k*(z-g.z);
    }
  }
  const dist=Math.hypot(x-g.x,z-g.z);
  g.ascent=(g.ascent||0)+Math.max(0,height(x,z)-height(g.x,g.z));
  g.walked+=dist;g.x=x;g.z=z;g.slope=slope;
  if(!g.free){
    const moving=!!(r||f);
    g.stamina=clamp(g.stamina+dt*(!moving?8:pace>5?-4.6-rough*1.2:brace?2.4:1.38-rough*.42)-Math.max(0,slope)*dist*1.7,0,100);
    g.heat=clamp(g.heat-dt*(.24+wind*(brace?.30:.82)+(g.stamina<4?.26:0))*(g.warm?.15:g.liner?.42:1),0,100);
  }
  trailExposure(g,dt,{water:shore(x,z)?.gap<-.15,fast,moving:!!(r||f)&&dist>0,brace,slope});
  return dist/dt;
}
function supply(g,tea){
  if(g.free)return false;
  if(tea&&g.tea){g.tea--;g.heat=Math.min(100,g.heat+32);g.warm=14;return true}
  if(!tea&&g.food){g.food--;g.stamina=100;g.heat=Math.min(100,g.heat+8);return true}
  return false;
}
function advance(g,investigate){
  const a=stages[g.i];
  if(investigate){
    g.heat-= [8,10,9,8,10,6][g.i];g.intel++;
  }else{g.heat+=17;if(g.i===0||g.i===2){g.tea++;g.food++}}
  g.log.push(a[investigate?13:14]);
  if(g.heat<=0){g.over='失温遇难';return}
  if(g.i===stages.length-1){
    g.over=!investigate?'护送归队':g.intel+g.found.length>=9?'两个回音':'未结的呼号';return;
  }
  const next=start(g.i+1);
  Object.assign(g,{i:next.i,x:next.x,z:next.z,yaw:next.yaw,phase:0,clock:0,cacheUsed:false,liner:0,track:[],stamina:100,heat:clamp(g.heat+25,1,100)});
}
if(typeof module==='object')module.exports={terrainShelter,surface,profile,recordTrail,useCache,trailWarning,trailExposure,trailRisks,height,stages,routeLandmarks,origin,points,start,weather,walk,supply,advance};

