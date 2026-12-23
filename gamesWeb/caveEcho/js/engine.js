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
  c.targets=[[.183,-.38,.26],[.481,.43,-.25],[.831,-.32,-.33]].map(([q,x,y],i)=>({s:c.lengths[c.sites[i]],x,y,i}));
});
function sample(c,s){
  s=clamp(s,0,c.total);
  let j=1;
  while(c.lengths[j]<s)j++;
  const d=(s-c.lengths[j-1])/(c.lengths[j]-c.lengths[j-1]);
  return c.path[j].map((v,k)=>v*d+c.path[j-1][k]*(1-d));
}
function dive(id,kit=0){
  return {id,s:1,x:0,y:0,dir:1,gas:100,power:100,spare:1,clock:0,next:0,proof:0,
    silt:0,echo:0,boost:false,beacons:[],log:[],farthest:1,crisis:false,event:0,over:'',nextHit:0,kit,backup:false,cell:100,quiet:false,stress:0,
    minVis:99,maxDepth:0,archive:null,marked:0,clouds:[],pulse:0};
}
function distance(g){
  const p=caves[g.id].targets[g.next];
  return g.dir<0?g.s:p.s-g.s;
}
function aligned(g){
  if(g.dir<0)return g.s<2.3;
  const p=caves[g.id].targets[g.next];
  return Math.abs(distance(g))<2.4&&Math.hypot(g.x-p.x,g.y-p.y)<.33;
}
function turn(g){
  if(g.dir===1){g.dir=-1;g.x=-g.x;g.boost=false;g.silt=Math.max(g.silt,.22)}
}
function collect(g,rich){
  if(g.dir<0||!aligned(g))return false;
  const c=caves[g.id],b=c.beats[g.next];
  if(rich&&g.power<13)return false;
  if(rich){g.power-=13;g.proof++}
  g.log.push(b[0]+' · '+b[rich?4:5]);g.next++;
  if(g.next===3)turn(g);
  return true;
}
function use(g,k){
  if(k==='KeyB'){
    if(!g.backup&&g.cell<=0)return '备灯电量耗尽';
    g.boost=false;g.backup=!g.backup;return g.backup?'已切换独立备灯':'已切回主灯';
  }
  if(k==='KeyZ'){g.quiet=!g.quiet;return g.quiet?'轻踢 · 低扰动':'正常踢动'}
  if(k==='KeyF'&&g.backup)return '备灯仅有常亮档';
  if(k==='KeyF'){g.boost=!g.boost&&g.power>0;return g.boost?'强光已开':'节能灯光'}
  if(k==='KeyQ'){
    if(g.beacons.length===5)return '线标已用完';
    if(g.beacons.some(s=>Math.abs(s-g.s)<4))return '附近已有线标';
    g.beacons.push(g.s);return '已放置线标 · 剩余 '+(5-g.beacons.length);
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
// Pulses of current are timed gameplay events, independent of the survey.
function eddy(g){
  const c=caves[g.id],fraction=g.s/c.total;
  for(const [i,centre] of [.31,.63].entries()){
    if(c.targets.some(p=>Math.abs(p.s-g.s)<4))continue;
    if(Math.abs(fraction-centre)>.037)continue;
    const sign=((i+g.id)%2?-1:1)*g.dir;
    return {x:sign*.34,y:(i?-.24:.24),key:g.dir+'_'+i,
      active:Math.abs(fraction-centre)<.018};
  }
}
function swim(g,u,dt){
  const c=caves[g.id],p=sample(c,g.s);
  const tight=Math.min(p[3],p[4])<2.45;
  const rush=!!u.fast&&u.f!==0&&!g.quiet;
  g.maxDepth=Math.max(g.maxDepth,p[1]);
  const flow=c.flow*(g.crisis&&g.id===1?1.7:1);
  // Reflective tags let the diver recover the reference line in a silt-out.
  if(g.dir<0){
    const passed=g.beacons.find(s=>Math.abs(s-g.s)<2.3&&!(g.passed||[]).includes(s));
    if(passed!==undefined){
      (g.passed??=[]).push(passed);g.echo=6;g.marked++;
    }
  }
  g.clock+=dt;g.echo=Math.max(0,g.echo-dt);
  const current=eddy(g);
  if(current?.active&&Math.hypot(g.x-current.x,g.y-current.y)>.38){
    const penalty=g.quiet?.35:1;
    g.x-=dt*current.x*.59*penalty;
    g.y-=dt*current.y*.59*penalty;
    g.gas-=dt*.38*penalty;
    g.silt=Math.min(1,g.silt+dt*.31*penalty);
  }
  const shake=Math.sin(g.clock*1.21+g.s*.08)*flow;
  g.x+=dt*(u.x*.79+shake*.16);
  g.y+=dt*(u.y*.72+Math.cos(g.s*.19+g.clock*.7)*.062);
  const r=Math.hypot(g.x,g.y),limit=tight?.65:.85;
  if(r>limit){
    g.x*=limit/r;g.y*=limit/r;
    if(g.clock>g.nextHit){
      g.silt=Math.min(1,g.silt+.41);g.gas-=1.1;g.nextHit=g.clock+2.2;
    }
  }
  const drag=(tight&&r>.49?.57:1)*(g.quiet?.68:1);
  const speed=(1.18+c.total*.006)*(rush?1.65:1)*(tight?.69:1)*drag;
  // Leave a little working distance between the mask and the logger.
  const max=g.dir>0?c.targets[g.next].s-1.22:c.total;
  g.s=clamp(g.s+speed*dt*u.f*g.dir,.42,max);
  g.farthest=Math.max(g.s,g.farthest);
  const stir=(rush&&tight||u.f&&g.y<-.51)?.29:rush?.022:0;
  g.silt=clamp(g.silt+dt*(stir&&!g.quiet?stir:g.quiet?-.155:-.078),0,1);
  // Deposition stays in passage coordinates, including when the player turns.
  if(g.silt>.52&&g.clock>=g.pulse){
    g.clouds.push({s:g.s,t:g.clock,k:g.silt});g.pulse=g.clock+2.6;
  }
  g.clouds=g.clouds.filter(a=>g.clock-a.t<40);
  g.minVis=Math.min(g.minVis,waterRange(g));
  const effort=clamp(.1+(rush?.55:0)+g.silt*.42+(current?.active?.23:0)+(tight?.12:0),0,1);
  g.stress+=(effort-g.stress)*(1-Math.exp(-dt*.8));
  if(g.backup){
    g.cell=Math.max(0,g.cell-dt*.51);
    if(!g.cell)g.backup=false;
  }else g.power=Math.max(0,g.power-dt*(g.boost?.55:.082)*(g.kit===1?.62:1));
  if(!g.power){g.boost=false;if(g.cell>0)g.backup=true}
  const burn=.162+p[1]*.00118+(rush?.189:0)+g.stress*.129;
  g.gas=clamp(g.gas-dt*burn*(g.kit===2?.82:1),0,100);
  if(g.dir<0&&!g.crisis&&g.s<g.farthest*.67&&g.next){
    g.crisis=true;g.event=10;
    if(g.id===2){
      g.power=Math.max(0,g.power-(g.archive===1?5:17));
      if(g.archive===1&&g.cell>0){g.backup=true;g.boost=false}
    }else g.silt=g.archive===1?.63:1;
  }
  g.event=Math.max(0,g.event-dt);
  if(!g.gas)g.over='信号中断';
  else if(g.dir<0&&g.s<=1.1)g.over=g.next<3?'提前撤回':g.proof===3?'完整档案':'残缺档案';
}
function zone(g){
  const c=caves[g.id];
  return c.zones.filter(([i])=>c.lengths[i]<=g.s).at(-1)[1];
}
function turbidity(g){
  let dust=g.silt;
  for(const a of g.clouds){
    const d=(g.s-a.s)/3.5;
    dust=Math.max(dust,a.k*Math.exp(-d*d)*(1-(g.clock-a.t)/40)*.85);
  }
  return clamp(dust,0,1);
}
function waterRange(g){
  const c=caves[g.id],h=sample(c,g.s)[1];
  const dust=turbidity(g),range=c.clarity*(.94+.12*Math.sin(g.s*.115)+.05*Math.cos(g.s*.51));
  const light=g.backup?.67:!g.power?.17:g.id===2&&g.event>0?.38:g.boost?1.23:1;
  return Math.max(.38,range*light/(1+h*.002+dust*dust*(13+(g.boost?14:0))));
}
if(typeof module==='object')module.exports={waterRange,turbidity,zone,caves,sample,dive,distance,aligned,turn,collect,use,swim,eddy};

