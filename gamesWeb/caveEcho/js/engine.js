'use strict';
const caves=typeof module==='object'?require('./atlas'):atlas;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function measure(path){
  const lengths=[0];
  for(let i=1;i<path.length;i++){
    const a=path[i],b=path[i-1];
    lengths.push(lengths[i-1]+Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]));
  }
  return lengths;
}
caves.forEach(c=>{
  c.lengths=measure(c.path);c.total=c.lengths.at(-1);
});
function sample(c,s){
  s=clamp(s,0,c.total);
  let j=1;
  while(c.lengths[j]<s)j++;
  const d=(s-c.lengths[j-1])/(c.lengths[j]-c.lengths[j-1]);
  return c.path[j].map((v,k)=>v*d+c.path[j-1][k]*(1-d));
}
const nav=typeof module==='object'?require('./network'):Network;
const allSites=[...caves,...(typeof module==='object'?require('./surveys'):surveys)];
const freeIds=[0,1,2,5,6,7,8];
const siteName=id=>id===2?'鹰巢天坑':allSites[id].name;
let cached;
function chart(id){
  if(cached?.id!==id)cached=nav.create(id);
  return cached;
}
function volumeFor(id){
  const n=chart(id);
  return n.volume??=nav.volume(n);
}
function aim(g,p){
  const [x,y,z]=nav.diff(p,g.pos);
  if(Math.hypot(x,z)>.0001)g.yaw=Math.atan2(x,-z);
  g.pitch=Math.atan2(y,Math.hypot(x,z));
}
function dive(id,kit=0,free=id>=5){
  const n=chart(id);
  const g={id,free,kit,pos:[...n.start.p],yaw:0,pitch:0,s:0,dir:1,gas:100,power:100,spare:1,clock:0,next:0,proof:0,
    silt:0,echo:0,boost:false,beacons:[],log:[],farthest:0,crisis:false,event:0,over:'',backup:false,cell:100,quiet:false,stress:0,
    minVis:99,maxDepth:0,archive:null,marked:0,clouds:[],pulse:0,seen:[],track:0,injury:0,snag:0,fatigue:0,panic:0};
  aim(g,n.paths[id][1].node.p);
  return g;
}
// Legacy story saves stored metres along a survey, including for markers
// and silt. The centreline stays inside the new traversable volume.
function resumable(state){
  if(!state||state.over||!Number.isInteger(state.id)||!allSites[state.id])return false;
  if(Array.isArray(state.pos))return state.pos.length===3&&state.pos.every(Number.isFinite);
  return !!caves[state.id]&&Number.isFinite(state.s)&&Number.isInteger(state.next)&&
    state.next>=0&&state.next<=(state.dir<0?3:2)&&Array.isArray(state.beacons)&&
    state.beacons.every(Number.isFinite)&&Array.isArray(state.clouds)&&state.clouds.every(c=>Number.isFinite(c?.s));
}
function resumeDive(state){
  if(!resumable(state))return null;
  if(state.pos)return state;
  const path=chart(state.id).paths[state.id];
  function position(s){
    const i=path.findIndex(row=>row.s>=s);
    if(i<=0)return [...path[i===0?0:path.length-1].node.p];
    const a=path[i-1],b=path[i];
    return nav.add(a.node.p,nav.diff(b.node.p,a.node.p),(s-a.s)/(b.s-a.s));
  }
  const g={...dive(state.id,state.kit),...state,pos:position(state.s),
    beacons:state.beacons.map(position),
    passed:(state.passed||[]).map(s=>state.beacons.indexOf(s)).filter(i=>i>=0),
    clouds:state.clouds.map(({s,t,k})=>({p:position(s),t,k}))};
  aim(g,fix(g).focus);
  return g;
}
function depthAt(g){return (allSites[g.id].flat?chart(g.id).start.p[1]:0)-g.pos[1]}
function objectives(g){
  const n=chart(g.id);
  return g.free?n.marks:allSites[g.id].sites.map((i,j)=>({node:n.paths[g.id][i].node,name:caves[g.id].beats[j][0]}));
}
function targetOf(g){
  if(g.dir<0||g.free&&g.track===-1)return {node:chart(g.id).start,name:'返回起点'};
  return objectives(g)[g.free?g.track:g.next];
}
function fix(g){return chart(g.id).guide(g.pos,targetOf(g).node)}
function distance(g){return nav.dist(g.pos,targetOf(g).node.p)}
function canReach(g,p){
  // A nearby station on the other side of a divider is out of reach.
  const delta=nav.diff(p,g.pos),count=Math.ceil(nav.mag(delta)/.12),{field}=volumeFor(g.id);
  for(let i=1;i<count;i++)if(field(nav.add(g.pos,delta,i/count))<=0)return false;
  return true;
}
function atBase(g){
  const p=chart(g.id).start.p;
  return nav.dist(p,g.pos)<1.85&&canReach(g,p);
}
function nearby(g){
  let best=2.5,idx=-1;
  objectives(g).forEach(({node},i)=>{
    const d=nav.dist(node.p,g.pos);
    if(d<best&&(!g.free?i===g.next:!g.seen.includes(i))&&canReach(g,node.p)){best=d;idx=i}
  });
  return idx;
}
function aligned(g){return g.dir<0?distance(g)<2:nearby(g)>=0}
function turn(g){g.dir=-1;g.boost=false}
function collect(g,rich){
  if(g.dir<0||!aligned(g))return false;
  if(g.free){
    const i=nearby(g),marks=objectives(g);
    g.log.push(marks[i].name+' · '+Math.round(g.clock)+' 秒');g.seen.push(i);g.next++;
    if(g.seen.includes(g.track))g.track=marks.findIndex((m,j)=>!g.seen.includes(j));
    return true;
  }
  const b=caves[g.id].beats[g.next];
  if(rich&&g.power<13)return false;
  if(rich){g.power-=13;g.proof++}
  g.log.push(b[0]+' · '+b[rich?4:5]);g.next++;
  if(g.next===3)turn(g);
  return true;
}
function use(g,k){
  if(k==='KeyB'){
    if(g.backup&&g.power<=0)return '主灯电量耗尽';
    if(!g.backup&&g.cell<=0)return '备灯电量耗尽';
    g.boost=false;g.backup=!g.backup;return g.backup?'已切换独立备灯':'已切回主灯';
  }
  if(k==='KeyZ'){g.quiet=!g.quiet;return g.quiet?'轻踢 · 低扰动':'正常踢动'}
  if(k==='KeyF'&&g.backup)return '备灯仅有常亮档';
  if(k==='KeyF'){g.boost=!g.boost&&g.power>0;return g.boost?'强光已开':'节能灯光'}
  if(k==='KeyQ'){
    if(g.beacons.length===5)return '线标已用完';
    if(g.beacons.some(s=>nav.dist(s,g.pos)<4))return '附近已有线标';
    g.beacons.push([...g.pos]);return '已放置线标 · 剩余 '+(5-g.beacons.length);
  }
  if(k==='KeyR'){
    if(!g.spare)return '备用气源已用完';
    if(g.gas>80)return '余气充足，暂时保留';
    g.spare=0;g.gas=Math.min(100,g.gas+27);return '备用气源已接入 · 合计余量已更新';
  }
  if(k==='KeyX'){
    if(g.echo>0)return '声呐扫描中';
    if(g.power<6)return '电量不足';
    g.echo=6;g.power-=6;return '声呐回波 · 6 秒';
  }
}
// The scan is a fan through the sight axis, using the same interpolated
// volume as movement. Return the first boundary, never the next passage.
function soundFan(g,count=49){
  const {field,step}=volumeFor(g.id);
  const a=Math.sin(g.yaw),b=Math.cos(g.yaw),c=Math.cos(g.pitch),s=Math.sin(g.pitch);
  const range=g.id>=2&&g.id<=4?28:12,span=Math.PI*.81;
  const rays=[];
  for(let i=0;i<count;i++){
    const angle=span*(i/(count-1)-.5),f=Math.cos(angle),r=Math.sin(angle);
    const dir=[a*c*f+b*r,s*f,-b*c*f+a*r];
    let lo=0,hi=0;
    const valid=d=>{
      const p=nav.add(g.pos,dir,d);
      return p[1]<=0&&field(p)>0;
    };
    while(hi<range){
      lo=hi;hi=Math.min(range,hi+Math.min(.27,step*.68));
      if(!valid(hi)){
        for(let j=0;j<5;j++){
          const d=(lo+hi)*.5;
          if(valid(d))lo=d;else hi=d;
        }
        break;
      }
    }
    rays.push({angle,d:hi});
  }
  return {rays,range,front:rays[(count-1)>>1].d};
}
function cruiseSpeed(g){return g.id>=2&&g.id<=4?4.6:g.id===6||g.id===8?3.9:2.25}
function gasRate(g,rush=false){
  return (.162+Math.max(0,depthAt(g))*.00118+(g.current?.105:0)+(rush?.189:0)+g.stress*.129)*(g.kit===2?.82:1);
}
// Travel at the current fin setting. This estimates game costs only.
function homeCost(g){
  const n=chart(g.id),meters=n.guide(g.pos,n.start).length;
  const seconds=meters/(cruiseSpeed(g)*(g.quiet?.55:1));
  return {meters,seconds,gas:Math.ceil(seconds*gasRate(g))};
}
function traceDive(g){
  const points=g.trail??=[];
  if(points.length&&nav.dist(points.at(-1),g.pos)<.75)return;
  points.push([...g.pos]);
  if(points.length>1800)points.shift();
}
// World-space motion. Only the rock surface and the water surface constrain
// a step. Neither the survey graph nor the selected objective can steer it.
function propel(g,u,dt,rush){
  const {field,step}=volumeFor(g.id);
  const f=u.f||0,x=u.x||0,y=u.y||0;
  if(!f&&!x&&!y)return false;
  const a=Math.sin(g.yaw),b=Math.cos(g.yaw),c=Math.cos(g.pitch);
  const v=nav.unit([f*a*c+x*b,y+f*Math.sin(g.pitch),-f*b*c+x*a]);
  const speed=cruiseSpeed(g)*(g.quiet?.55:rush?1.76:1);
  const radius=Math.max(.135,step*.48),steps=Math.ceil(speed*dt/Math.min(.16,step*.55)),ds=speed*dt/steps;
  let hit=false;
  for(let i=0;i<steps;i++){
    let p=nav.add(g.pos,v,ds);p[1]=Math.min(0,p[1]);
    if(field(p)<radius){
      hit=true;
      const normal=nav.unit([0,1,2].map(k=>{
        const l=[...g.pos],r=[...g.pos];l[k]-=.04;r[k]+=.04;return field(r)-field(l);
      }));
      const slide=nav.add(v,normal,Math.max(0,-nav.dot(v,normal))+.1);
      p=nav.add(g.pos,slide,ds);p[1]=Math.min(0,p[1]);
      if(field(p)<radius)continue;
    }
    g.pos=p;
  }
  return hit;
}
const incidents=[
  ['snag','狭缝受困','装备持续卡住，最终没能退出狭口。','松开推进键，改用 S 沿来向退出。'],
  ['injury','撞岩重伤','连续高速碰撞使你失去行动能力。','松开 Shift，轻踢绕开岩壁。'],
  ['panic','浑水迷失','失去视野后持续盲游，最终在泥雾中溺亡。','停下等泥沙沉降，或按 X 扫描。'],
  ['fatigue','力竭昏迷','持续冲刺耗尽体力，意识中断。','停止加速，按 Z 轻踢。']
];
function hazard(g){
  const risk=incidents.filter(([k])=>g[k]>.23).sort(([a],[b])=>g[b]-g[a])[0];
  return risk?risk[1]+'风险 '+Math.ceil(g[risk[0]]*100)+'% · '+risk[3]:'';
}
function swim(g,u,dt){
  if(g.over||dt<=0)return;
  const n=chart(g.id);
  const moving=!!(u.x||u.y||u.f),rush=u.fast&&moving&&!g.quiet;
  traceDive(g);
  const hit=propel(g,u,dt,rush),a=n.nearest(g.pos);
  g.s=a.e.s+a.s;
  const tight=Math.min(a.w,a.h)<1.26;
  const depth=depthAt(g);
  g.maxDepth=Math.max(g.maxDepth,depth);
  const homeDistance=n.guide(g.pos,n.start).length;
  g.farthest=Math.max(g.farthest,homeDistance);
  if(g.dir<0)g.beacons.forEach((p,i)=>{
    if(nav.dist(p,g.pos)<2.3&&!(g.passed||[]).includes(i)){
      (g.passed??=[]).push(i);g.echo=6;g.marked++;
    }
  });
  g.clock+=dt;g.echo=Math.max(0,g.echo-dt);
  // Periodic strong flow is a game event. Fighting it increases
  // expenditure and turbidity, without applying movement to an idle diver.
  const flow=allSites[g.id].flow;
  const pulse=Math.sin(g.clock*.48+g.s*.053);
  g.current=moving&&flow>.3&&pulse>.72&&!g.quiet&&homeDistance>8;
  const down=nav.add(g.pos,[0,-1,0],.54);
  g.low=moving&&!g.quiet&&volumeFor(g.id).field(down)<.05;
  const stir=hit?.41:rush&&tight?.29:g.low?(rush?.45:.137):g.current&&rush?.21:rush?.022:0;
  g.silt=clamp(g.silt+dt*(stir&&!g.quiet?stir:g.quiet?-.155:-.087),0,1);
  if(g.silt>.52&&g.clock>=g.pulse){
    g.clouds.push({p:[...g.pos],t:g.clock,k:g.silt});g.pulse=g.clock+2.6;
  }
  g.clouds=g.clouds.filter(a=>g.clock-a.t<40);
  g.minVis=Math.min(g.minVis,waterRange(g));
  const effort=clamp(.1+(rush?.55:0)+g.silt*.42+(hit?.23:0)+(tight?.12:0),0,1);
  g.stress+=(effort-g.stress)*(1-Math.exp(-dt*.8));
  function risk(k,rate){g[k]=clamp(g[k]+dt*rate,0,1)}
  risk('snag',hit&&tight&&u.f>0?.108:-.25);
  risk('injury',hit&&rush?.18:-.018);
  risk('panic',moving&&turbidity(g)>.7&&!g.echo&&!g.quiet?.073:-.19);
  risk('fatigue',rush?.024:-.075);
  if(g.backup){
    g.cell=Math.max(0,g.cell-dt*.51);
    if(!g.cell)g.backup=false;
  }else g.power=Math.max(0,g.power-dt*(g.boost?.55:.082)*(g.kit===1?.62:1));
  if(!g.power){g.boost=false;if(g.cell>0)g.backup=true}
  g.gas=clamp(g.gas-dt*gasRate(g,rush),0,100);
  if(!g.free&&g.dir<0&&!g.crisis&&homeDistance<g.farthest*.67&&g.next){
    g.crisis=true;g.event=10;
    if(g.id===2){
      g.power=Math.max(0,g.power-(g.archive===1?5:17));
      if(g.archive===1&&g.cell>0){g.backup=true;g.boost=false}
    }else g.silt=g.archive===1?.63:1;
  }
  g.event=Math.max(0,g.event-dt);
  const fatal=incidents.find(([k])=>g[k]>=1);
  if(!g.gas||fatal){
    g.over=!g.gas?'气源耗尽':fatal[1];
    g.death=!g.gas?'气量归零，你没能游回起点。余气告急时按 R 接入备用气源，长线调查可选择扩展气组。':fatal[2]+fatal[3];
  }else if((g.dir<0||g.free&&g.track===-1)&&atBase(g)){
    g.over=g.free?'探洞归来':g.next<3?'提前撤回':g.proof===3?'完整档案':'残缺档案';
  }
}
function zone(g){
  const n=chart(g.id),e=n.nearest(g.pos).e;
  if(g.id<2)return caves[g.id].zones.filter(([i])=>i<=e.i).at(-1)?.[1]||n.labels[e.k];
  return n.labels[e.k];
}
function turbidity(g){
  let dust=g.silt;
  for(const a of g.clouds){
    const d=nav.dist(g.pos,a.p)/3.5;
    dust=Math.max(dust,a.k*Math.exp(-d*d)*(1-(g.clock-a.t)/40)*.85);
  }
  return clamp(dust,0,1);
}
function waterRange(g){
  const c=allSites[g.id],h=depthAt(g);
  const dust=turbidity(g),range=c.clarity*(.94+.12*Math.sin(g.s*.115)+.05*Math.cos(g.s*.51));
  const light=g.backup?.67:!g.power?.17:g.id===2&&g.event>0?.38:g.boost?1.23:1;
  return Math.max(.38,range*light/(1+h*.002+dust*dust*(13+(g.boost?14:0))));
}
if(typeof module==='object')module.exports={resumable,resumeDive,soundFan,homeCost,gasRate,traceDive,waterRange,turbidity,zone,caves,sample,dive,distance,aligned,turn,collect,use,swim,chart,volumeFor,aim,fix,nav,objectives,freeIds,allSites,hazard,incidents};

