'use strict';
const Ocean = (() => {
  const {stages} = typeof module==='undefined' ? Chronicle : require('./story');
  const tau=Math.PI*2, clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  function random(seed){
    return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  }
  const gear=[
    ['琉璃鳞','耐久上限 +1'], ['逐浪尾','游速 +8%'], ['聚光镜','灯波半径 +25'],
    ['双发条','冲刺间隔缩短 0.17 秒'], ['引珠须','吸珠距离 +45']
  ];
  const charms=[
    ['钟罩','每关抵消第一次伤害'],
    ['叶帆','冲刺穿越更远的距离'],
    ['龙骨','免受水流推动'],
    ['回唱','灯波间隔缩短至 0.6 秒'],
    ['炉心','每次完成三个目标或击破三层护甲，恢复一点耐久'],
    ['天灯','金珠吸取距离增加 260']
  ];
  function fresh(){
    return {version:1,charm:-1,cleared:0,current:0,pearls:0,gear:[0,0,0,0,0],choices:[],relics:[],perfect:[],night:[],boxes:[],tiles:{},endings:[],mute:false,easy:false,run:null};
  }
  function read(raw){
    try{
      const data=JSON.parse(raw),s=fresh();
      const valid=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
      if(data.version!==1||!valid(data.cleared,36)) return s;
      s.cleared=data.cleared;
      if(valid(data.charm,Math.floor(s.cleared/6)-1))s.charm=data.charm;
      s.current=valid(data.current,Math.min(s.cleared,35))?data.current:Math.min(s.cleared,35);
      s.pearls=valid(data.pearls,1e7)?data.pearls:0;
      for(const k of ['mute','easy']) s[k]=data[k]===true;
      for(const k of ['relics','perfect','night','endings']){
        if(Array.isArray(data[k]))s[k]=[...new Set(data[k].filter(v=>valid(v,k==='endings'?3:s.cleared-1)))];
      }
      if(Array.isArray(data.boxes))s.boxes=[...new Set(data.boxes.filter(i=>valid(i,Math.floor(s.relics.length/2)-1)))];
      for(let i=0;i<18;i++)if(Array.isArray(data.tiles?.[i]))s.tiles[i]=data.tiles[i].slice(0,49);
      s.gear=s.gear.map((_,i)=>valid(data.gear?.[i],4)?data.gear[i]:0);
      s.choices=Array.from({length:Math.floor(s.cleared/6)},(_,i)=>data.choices?.[i]===1?1:0);
      const r=data.run;
      if(r&&r.id===s.current&&(!r.dark||s.cleared===36)&&Number.isFinite(r.x)&&Number.isFinite(r.y)&&valid(r.hp,16)&&r.hp>0&&Array.isArray(r.done)&&Array.isArray(r.taken)) s.run=r;
      return s;
    }catch{return fresh()}
  }
  const price=n=>[10,22,38,60][n];
  function buy(s,i){
    const cost=price(s.gear[i]);
    if(!cost||s.pearls<cost)return false;
    s.pearls-=cost;s.gear[i]++;return true;
  }
  function ending(s){
    const ocean=s.choices.reduce((a,b)=>a+b,0);
    return ocean>=4?1:ocean===3?2:0;
  }
  function stats(s){
    const [hp,speed,range,cd,pull]=s.gear;
    return {charm:s.charm,max:5+hp+(s.easy?4:0),speed:244+speed*20,radius:165+range*25,cool:1.55-cd*.17,pull:70+pull*45+(s.charm===5?260:0)};
  }
  // Only durable progress is persisted. Projectiles and invulnerability are reset on entry.
  function snapshot(g){
    const {id,dark,p,loot,targets,hit,relic,boss,time}=g;
    return {id,dark,x:p.x,y:p.y,hp:p.hp,done:targets.map(t=>t.done),taken:loot.map(l=>l.taken),hit,found:relic.taken,life:boss?.hp,time,blocked:!!p.blocked,charge:targets.map(t=>t.charge),chain:g.chain};
  }
  function create(s,id=s.current,dark=false,restore=false){
    const stage=stages[id],{sea,mode}=stage,raid=mode==='boss',diff=sea+(dark?3:0);
    const seed=random(id*39+123+(dark?748:0));
    const w=raid?1980:id===0?2020:3200+sea*360,h=raid?1100:id===0?1020:1480+sea*130;
    const p={x:id===0?380:260,y:h/2,vx:0,vy:0,a:0,inv:2,dash:0,cd:0,pulse:0,...stats(s)};
    p.hp=p.max;
    const gate={x:w-150,y:h*(.33+.34*seed())};
    const targets=stage.path?stage.path.split(' ').map((v,i)=>({
      x:(dark?10-v[0]:+v[0])*w/10,y:(dark?10-v[1]:+v[1])*h/10,
      i,done:false,charge:0,stun:0,phase:seed()*tau
    })):[];
    const boss=raid?{x:w*.65,y:h*.5,hp:4+diff,max:4+diff,stun:0,fire:2,attack:0,immune:0}:null;
    const spot=()=>({x:155+seed()*(w-310),y:145+seed()*(h-290)});
    const objects=[p,gate,...targets];
    function free(margin){
      let pt;
      for(let i=0;i<150;i++){
        pt=spot();
        if(objects.every(o=>dist(o,pt)>margin+(o.r||0)))break;
      }
      objects.push(pt);return pt;
    }
    const relic={...free(280),taken:s.relics.includes(id)};
    const reefs=[],foes=[],flows=[],loot=[];
    if(!raid&&id!==0){
      for(let j=0;j<5+diff*2;j++){
        const r=52+seed()*54;
        reefs.push(Object.assign(free(r+120),{r,phase:seed()*tau}));
      }
      for(let i=0;i<Math.min(3+diff*2,16);i++){
        const pt=free(135),type=(i+id)%Math.min(4,1+Math.floor(id/3));
        foes.push({...pt,ox:pt.x,oy:pt.y,type,phase:seed()*tau,stun:0,fire:2+seed()*2});
      }
      if(sea>=2||dark)for(let i=0;i<2+diff;i++){
        flows.push({...spot(),r:180+seed()*90,a:seed()*tau});
      }
    }
    for(let i=0;i<(raid?4:7+sea);i++){
      const pt=free(85),a=seed()*tau;
      for(let k=-1;k<=1;k++) loot.push({x:pt.x+k*46*Math.cos(a),y:pt.y+k*46*Math.sin(a),taken:false,heal:i%3===0&&!k});
    }
    const g={id,stage,mode,p,w,h,diff,dark,easy:s.easy,targets,gate,loot,boss,reefs,foes,flows,relic,
      shots:[],events:[],time:0,hit:false,chain:0,result:null,sea};
    const r=restore&&s.run;
    if(r&&r.id===id&&!!r.dark===dark){
      p.x=clamp(r.x,45,w-45);p.y=clamp(r.y,45,h-45);p.hp=Math.min(p.max,r.hp);p.blocked=r.blocked===true;
      g.hit=!!r.hit;g.time=Number.isFinite(r.time)?clamp(r.time,0,1e6):0;
      relic.taken||=r.found===true;
      targets.forEach((t,i)=>{
        t.done=r.done[i]===true;
        if(Number.isFinite(r.charge?.[i]))t.charge=clamp(r.charge[i],0,5);
      });
      loot.forEach((l,i)=>l.taken=r.taken[i]===true);
      if(boss&&Number.isInteger(r.life))boss.hp=clamp(r.life,0,boss.max);
      if(mode==='chain'&&count(g)>0)g.chain=Number.isFinite(r.chain)?clamp(r.chain,0,19):12;
    }
    return g;
  }
  const count=g=>g.targets.filter(t=>t.done).length;
  const ready=g=>g.boss?!g.boss.hp:g.targets.every(t=>t.done);
  function next(g){
    if(ready(g))return g.gate;
    if(g.boss)return g.boss;
    const left=g.targets.filter(t=>!t.done);
    if(g.mode==='chime'||g.mode==='chain')return left[0];
    return left.sort((a,b)=>dist(a,g.p)-dist(b,g.p))[0];
  }
  function event(g,type,o,text='',r=0){g.events.push({type,x:o.x,y:o.y,text,r})}
  function heal(g,progress){
    const p=g.p;
    if(p.charm===4&&progress%3===0&&p.hp<p.max){
      p.hp++;event(g,'pearl',p,'炉心 +1');
    }
  }
  function finish(g,t){
    t.done=true;heal(g,count(g));
    if(g.mode==='chain')g.chain=g.easy?19:12;
    event(g,'lit',t,ready(g)?'潮门已开':count(g)+' / '+g.targets.length);
  }
  function pulse(g){
    const {p,boss,mode,targets}=g;
    if(p.pulse>0)return;
    p.pulse=p.charm===3?.6:.92;
    event(g,'pulse',p,'',p.radius);
    const near=o=>dist(o,p)<=p.radius;
    g.shots=g.shots.filter(o=>!near(o));
    for(const f of g.foes)if(near(f))f.stun=3.6;
    if(boss?.hp&&near(boss)&&boss.immune<=0){
      boss.stun=2.4;event(g,'open',boss,'冲撞核心');
    }
    const goal=next(g);
    for(const t of targets){
      if(t.done||!near(t))continue;
      if(['chain','chime'].includes(mode)&&t!==goal){
        if(!near(goal))event(g,'miss',t,'先找第 '+(goal.i+1)+' 盏');
      }else if(mode==='hunt'){
        t.stun=3.5;event(g,'open',t,'冲撞');
      }else if(mode!=='web'&&mode!=='watch')finish(g,t);
    }
  }
  function dash(g){
    const {p,targets,boss}=g;
    if(p.cd>0)return;
    const locks=boss?[boss]:targets;
    const lock=locks.filter(t=>!t.done&&(g.mode==='web'||t.stun>0)&&dist(t,p)<216)
      .sort((a,b)=>dist(a,p)-dist(b,p))[0];
    if(lock)p.a=angle(p,lock);
    p.cd=p.cool;p.dash=p.charm===1?.33:.235;p.inv=Math.max(p.inv,.42);
    event(g,'dash',p);
  }
  function hurt(g){
    const {p}=g;
    if(p.inv>0||g.result)return;
    if(p.charm===0&&!p.blocked){
      p.blocked=true;p.inv=1.75;event(g,'open',p,'钟罩护体');return;
    }
    if(g.mode==='escort'&&count(g)>0){
      const lost=g.targets.find(q=>q.done);lost.done=false;
      event(g,'miss',p,'幼鱼受惊，回到了原处');
    }
    g.hit=true;p.inv=g.easy?3.4:1.75;p.hp--;event(g,'hurt',p,'−1');
    if(p.hp<=0)g.result='lost';
  }
  function shoot(g,o,n,a,v,spread=tau){
    for(let i=0;i<n;i++){
      const d=a+spread*(i-(n-1)*.5)/n;
      g.shots.push({x:o.x,y:o.y,vx:v*Math.cos(d),vy:v*Math.sin(d),life:6});
    }
  }
  function guardian(g,dt){
    const {p,boss:b,sea,w,h,time:t}=g;
    if(!b.hp)return;
    b.stun-=dt;b.immune-=dt;
    if(b.stun>0){
      if(p.dash>0&&dist(p,b)<83){
        b.hp--;heal(g,b.max-b.hp);b.stun=0;b.immune=1.45;b.fire=.68;
        b.x=clamp(b.x+Math.cos(p.a)*225,225,w-225);
        b.y=clamp(b.y+Math.sin(p.a)*225,220,h-220);
        event(g,'lit',b,b.hp?'解开一重':'潮门已开');
        if(!b.hp)g.shots=[];
      }
      return;
    }
    const hot=b.hp<=b.max/2;
    const speed=(hot?1.25:1)*(g.easy?.75:1);
    const a=angle(b,p);
    const path=[
      [Math.sin(t*.7),Math.cos(t*1.1)],
      [Math.cos(t*.8)*2,Math.sin(t*1.6)],
      [Math.cos(a),Math.sin(a)],
      [Math.sin(t*1.5),Math.cos(t*.8)],
      [Math.cos(a+.9),Math.sin(a+.9)],
      [Math.cos(a)+Math.sin(t),Math.sin(a)+Math.cos(t)]
    ][sea];
    b.x=clamp(b.x+path[0]*dt*speed*95,160,w-160);
    b.y=clamp(b.y+path[1]*dt*speed*95,150,h-150);
    if((b.fire-=dt*speed)<=0){
      b.fire=(g.dark?1.24:1.76)-sea*.09;
      const style=sea===5?b.attack%5:sea;
      switch(style){
        case 0:shoot(g,b,hot?10:7,t,142);break;
        case 1:shoot(g,b,hot?7:5,a,207,1.6);break;
        case 2:shoot(g,b,12,t*.3,130);shoot(g,b,1,a,246);break;
        case 3:for(let i=0;i<4;i++)shoot(g,b,3,i*tau/4+t,186,.52);break;
        case 4:for(let i=0;i<3;i++)shoot(g,b,5,a+i*.23,149+i*38,1.9);
      }
      b.attack++;
    }
    if(dist(p,b)<75&&b.immune<=0)hurt(g);
  }
  function step(g,input,dt){
    if(g.result)return;
    const {p,mode,targets,time,gate}=g;
    g.time+=dt;
    for(const k of ['inv','cd','pulse','dash'])p[k]=Math.max(0,p[k]-dt);
    let x=input.x||0,y=input.y||0,m=Math.hypot(x,y);
    if(m>.01&&!p.dash)p.a=Math.atan2(y,x);
    if(input.pulse)pulse(g);
    if(input.dash)dash(g);
    const drag=1-Math.exp(-dt*10);
    p.vx+=(p.speed*x/Math.max(1,m)-p.vx)*drag;
    p.vy+=(p.speed*y/Math.max(1,m)-p.vy)*drag;
    for(const f of g.flows)if(p.charm!==2&&dist(f,p)<f.r&&!p.dash){
      p.x+=Math.cos(f.a)*dt*96;p.y+=Math.sin(f.a)*dt*96;
    }
    p.x+=dt*(p.dash?Math.cos(p.a)*930:p.vx);
    p.y+=dt*(p.dash?Math.sin(p.a)*930:p.vy);
    for(const r of g.reefs){
      if(dist(r,p)<r.r+19){
        const a=angle(r,p);
        p.x=r.x+Math.cos(a)*(r.r+19);p.y=r.y+Math.sin(a)*(r.r+19);
      }
    }
    p.x=clamp(p.x,32,g.w-32);p.y=clamp(p.y,32,g.h-32);
    if(mode==='chain'&&!ready(g)&&g.chain>0&&(g.chain-=dt)<=0){
      const last=targets[count(g)-1];
      if(last){last.done=false;event(g,'miss',p,'火线熄灭 · 补亮上一盏')}
    }
    for(const t of targets){
      if(t.done)continue;
      if(mode==='watch'&&dist(p,t)<122){
        t.charge+=dt;
        if(t.charge>=5)finish(g,t);
      }
      if(mode==='hunt'){
        t.stun-=dt;
        if(t.stun<=0){
          if(dist(p,t)<485){
            const a=angle(t,p);
            t.x+=Math.cos(a)*dt*88;t.y+=Math.sin(a)*dt*88;
          }
          if(dist(p,t)<46)hurt(g);
        }
      }
      if(p.dash&&(mode==='web'||t.stun>0)&&dist(p,t)<57)finish(g,t);
    }
    for(const f of g.foes){
      if((f.stun-=dt)>0)continue;
      const a=angle(f,p),t=time+f.phase;
      if(f.type===0){
        f.x=f.ox+Math.cos(t)*65;f.y=f.oy+Math.sin(t*1.8)*75;
      }else if(f.type===1){
        if(dist(f,p)<680&&(f.fire-=dt)<0){shoot(g,f,3,a,148,.75);f.fire=3.5}
      }else if(f.type===2){
        if(dist(p,f)<390){f.x+=Math.cos(a)*dt*114;f.y+=Math.sin(a)*dt*114}
      }else{
        f.x=f.ox+Math.cos(t*1.35)*139;
        if((f.fire-=dt)<0){shoot(g,f,7,t,120);f.fire=4}
      }
      if(dist(p,f)<44)hurt(g);
    }
    if(mode==='watch'&&!ready(g)&&Math.floor(time/2)!==Math.floor(g.time/2)){
      const a=g.time*1.73;
      shoot(g,{x:p.x+Math.cos(a)*420,y:p.y+Math.sin(a)*420},3+g.sea,a+Math.PI,166,.48);
    }
    if(g.boss)guardian(g,dt);
    g.shots=g.shots.filter(q=>{
      q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt;
      if(dist(p,q)<26){hurt(g);return false}
      return q.life>0;
    });
    for(const l of g.loot){
      if(l.taken||dist(p,l)>p.pull||(l.heal&&p.hp===p.max))continue;
      const a=angle(l,p);l.x+=Math.cos(a)*dt*560;l.y+=Math.sin(a)*dt*560;
      if(dist(l,p)<30){
        l.taken=true;if(l.heal)p.hp++;
        event(g,'pearl',l,l.heal?'耐久 +1':'');
      }
    }
    if(!g.relic.taken&&dist(g.relic,p)<62){
      g.relic.taken=true;event(g,'relic',p,'拾得 · '+g.stage.relic);
    }
    if(ready(g)&&dist(p,gate)<78&&!g.result)g.result='won';
  }
  function settle(s,g,choice){
    if(g.result!=='won'||g.settled||g.id>s.cleared)return;
    const {id,sea}=g;
    if(g.boss&&![0,1].includes(choice))return;
    g.settled=true;
    const first=id===s.cleared,newRelic=g.relic.taken&&!s.relics.includes(id);
    if(newRelic)s.relics.push(id);
    if(!g.hit&&!s.perfect.includes(id))s.perfect.push(id);
    if(g.dark&&!s.night.includes(id))s.night.push(id);
    if(g.boss){
      s.choices[sea]=choice;
      if(first&&s.charm===-1)s.charm=sea;
    }
    const gain=g.loot.filter(l=>l.taken&&!l.heal).length+(first?9:3)+(newRelic?6:0)+(!g.hit?4:0)+(g.dark?6:0);
    s.pearls+=gain;s.run=null;
    if(first)s.cleared++;
    s.current=Math.min(35,id+1);
    return gain;
  }
  return {read,fresh,create,step,count,next,ready,settle,snapshot,ending,stats,price,buy,gear,charms,dist,angle,clamp,random,tau};
})();
if(typeof module!=='undefined') module.exports=Ocean;
