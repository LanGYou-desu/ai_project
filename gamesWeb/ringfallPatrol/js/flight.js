'use strict';
const Flight=(()=>{
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
 function smooth(a,b,v){let x=clamp((v-a)/(b-a),0,1);return x*x*(3-2*x)}
 function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
 function hash(x,y){
  let a=Math.imul(x,374761393)+Math.imul(y,668265263)|0;
  a=Math.imul(a^a>>>13,1274126177);return ((a^a>>>16)>>>0)/4294967295
 }
 function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),a=smooth(0,1,x-i),b=smooth(0,1,y-j);
  return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b)
 }
 const missions=[
  ['赤砂晨航','测绘队的运输机消失在环影里。先穿过导航环，重建它最后一段航迹。','地勤找到了机长岑遥的呼号。坠落之前，她把飞行记录拆成了六段。',11,6,0,0,0],
  ['静默台地','蓝环里留着录音。按住扫描键接近蓝环并穿过，下载沿途的录音。','「运输单写着设备。可我听见了敲击声，从货舱里面传来的。」',13,8,3,0,1],
  ['横风长廊','沙暴正在推离航线。逆风修正，避开带红色警示圈的放电区。','「是北矿区的孩子。救生舱有十一座，孩子有十二个。」',14,9,3,1,2],
  ['背阳冰脊','只剩一条低空通道。穿环能修复机身，收起加速器能让转向更从容。','「我拆了驾驶席的缓冲架。第十二座舱，装好了。」',16,11,4,2,3],
  ['落日盲区','补给塔已经熄灭。穿越密集电场，找出那十二条弹射轨迹。','十二座救生舱先后回报安全。还有一个心跳信号，正在峡谷深处变弱。',18,12,4,3,4],
  ['群星返照','最后一段信号藏在风暴后。沿着蓝环扫描，锁定岑遥的位置。','导航台说燃料只够一次转向。耳机里传来一声喘息。「你们收到孩子们的坐标了吗？」',20,14,5,3,5]
 ].map(([title,brief,report,count,quota,scans,wind,palette],id)=>({title,brief,report,count,quota,scans,wind,palette,id}));
 function center(s,id){return 54*Math.sin(.0049*s+id*.74)+21*Math.sin(s*.0107-id*.36)}
 function terrain(x,s,id){
  const dist=Math.abs(x-center(s,id)),u=x+id*527,v=s-id*937;
  const rough=noise(u*.032,v*.032)*.62+noise(u*.092,v*.092)*.26+noise(u*.26,v*.26)*.12;
  const floor=1.5+9*noise(u*.011,v*.009)+rough*3.5+Math.sin(x*.18+s*.024+rough)*.5;
  const d=dist+60*(noise(u*.013,v*.014)-.5)+30*(rough-.5);
  const bed=27*smooth(48,143,d);
  const ridge=noise(u*.0054,v*.0053)*92+noise(u*.017,v*.014)*21+12;
  const ramp=smooth(102,134,d)*.52+smooth(139,155,d)*.27+smooth(182,208,d)*.21;
  const rock=(ridge+rough*14)*ramp+bed;
  const h=rock+Math.sin(s*.017+x*.02)*3;
  return floor+rock+smooth(8,35,rock)*(Math.sin(h*.87)*.93+Math.sin(h*1.8)*.47+rough*4)
 }
 function route(id){
  const m=missions[id],rand=rng(912+id*391),gates=[],hazards=[];
  const spacing=208-6*id,scans=m.scans?m.scans+1:0;
  for(let i=0;i<m.count;i++){
   const s=158+spacing*i,lane=i===0?0:(rand()-.5)*(51+id*6);
   const x=center(s,id)+lane,y=i===0?39:30+rand()*(26+id*2);
   const blue=Math.floor((i+1)*scans/m.count)>Math.floor(i*scans/m.count);
   gates.push({x,y,s,blue,r:blue?19:18-id*.83});
   if(m.wind&&i>0&&(i%2||m.wind>1)){
    const d=s-spacing*.48;
    hazards.push({x:center(d,id)+(rand()<.5?-1:1)*(38+rand()*17),y:22+rand()*26,s:d,r:12+id*.4})
   }
  }
  return {gates,hazards,finish:gates.at(-1).s+74}
 }
 function create(id=0){
  const course=route(id);
  return {id,...course,x:center(0,id),s:0,y:39,vx:0,vy:0,v:32,t:0,energy:100,hull:100,gate:0,hits:0,scans:0,perfect:0,streak:0,combo:0,points:0,cool:0,fan:0,assisted:false,boost:false,scan:false,latched:false,charge:0,phase:'flying',message:'',timer:0}
 }
 function score(f){
  return f.points+Math.round(f.hull*4)+Math.max(0,Math.floor((f.finish/42-f.t)*25))
 }
 function medals(f){
  if(f.phase!=='won')return 0;
  return 1+Number(f.hits===f.gates.length&&f.hull>=75)+Number(!f.assisted&&f.hits===f.gates.length&&f.perfect>=Math.ceil(f.hits*.6)&&f.hull>=75)
 }
 function step(f,input,dt){
  if(f.phase!=='flying')return;
  const m=missions[f.id],g=f.gates[f.gate],dx=g?g.x-f.x:0,dy=g?g.y-f.y:0,ds=g?g.s-f.s:1;
  f.t+=dt;f.cool=Math.max(0,f.cool-dt);f.timer=Math.max(0,f.timer-dt);
  function note(t){f.message=t;f.timer=1.35}
  function damage(t,n){
   if(f.cool>0)return;
   f.hull=Math.max(0,f.hull-n);f.cool=1.2;f.streak=0;note(t+'  −'+n)
  }
  f.fan=m.wind*(3*Math.sin(f.s*.041)+2*Math.sin(.8*f.t));
  let x=input.x||0,y=input.y||0;
  if(input.guide&&g){
   f.assisted=true;
   const lead=Math.max(.54,ds/f.v*.73);
   if(!x)x=clamp((dx/lead-f.fan)/43,-1,1);
   if(!y)y=clamp(dy/lead/28,-1,1)
  }
  f.boost=!!input.boost&&f.energy>0&&!input.brake&&!input.scan;
  if(!input.scan)f.latched=false;
  f.scan=!!input.scan&&!f.latched;
  f.energy=clamp(f.energy+dt*(f.boost?-24:input.boost?0:7),0,100);
  const speed=input.brake?19:f.scan?31:f.boost?81:input.fast?60:43;
  f.v=mix(f.v,speed,1-Math.exp(-dt*2.1));
  f.vx=mix(f.vx,x*43+f.fan,1-Math.exp(-dt*4.7));f.vy=mix(f.vy,y*28,1-Math.exp(-dt*5.2));
  f.x+=dt*f.vx;f.y+=dt*f.vy;f.s+=dt*f.v;
  const c=center(f.s,f.id);
  if(Math.abs(f.x-c)>100){f.x=c+Math.sign(f.x-c)*100;f.vx=0;damage('偏离航道',12)}
  if(f.y>102){f.y=102;f.vy=Math.min(f.vy,0)}
  const floor=terrain(f.x,f.s,f.id)+3;
  if(f.y<floor){f.y=floor+3;f.vy=8;damage('擦碰岩层',23)}
  for(const h of f.hazards)if(Math.abs(h.s-f.s)<h.r&&Math.hypot(h.s-f.s,h.y-f.y,h.x-f.x)<h.r+2)damage('电弧冲击',32);
  if(f.hull<=0){f.phase='lost';f.message='机身受损，逃生舱已弹出';return}
  if(g){
   const range=Math.hypot(dx,dy);
   if(g.blue&&ds<108&&range<38&&f.scan)f.charge=Math.min(1,f.charge+dt/.72);
   else f.charge=Math.max(0,f.charge-dt*1.4);
   if(f.s>=g.s){
    const hit=range<=g.r;
    if(hit){
     const perfect=range<=g.r*.45;f.hits++;f.streak++;f.combo=Math.max(f.streak,f.combo);
     f.hull=Math.min(100,f.hull+4);f.energy=Math.min(100,f.energy+13);
     f.points+=(perfect?200:100)+10*f.streak;
     if(perfect)f.perfect++;
     if(g.blue&&f.charge>=1){f.latched=true;f.scans++;f.points+=350;note('记录下载完成')}
     else if(g.blue)note('扫描未完成')
     else note((perfect?'精准穿越':'通过航标')+'  ×'+f.streak)
    }else{note('错过航标');f.streak=0}
    f.gate++;f.charge=0
   }
  }
  if(f.s>=f.finish){
   f.phase=f.hits>=m.quota&&f.scans>=m.scans?'won':'lost';
   f.message=f.hits<m.quota?'有效航标不足':f.scans<m.scans?'下载的记录不足':'任务完成'
  }
 }
 const fresh=()=>({best:Array(6).fill(0),stars:Array(6).fill(0),ending:-1});
 function restore(value){
  try{
   const p=JSON.parse(value);
   const ok=(a,n)=>Array.isArray(a)&&a.length===6&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=n);
   if(!ok(p.best,1e6)||!ok(p.stars,3)||![-1,0,1].includes(p.ending)||p.ending!==-1&&!p.stars[5])return fresh();
   if(p.stars.some((v,i)=>v&&i&&!p.stars[i-1]))return fresh();
   return {best:p.best,stars:p.stars,ending:p.ending}
  }catch{return fresh()}
 }
 function record(save,f){
  if(f.phase!=='won'||f.id&&!save.stars[f.id-1])return;
  save.best[f.id]=Math.max(save.best[f.id],score(f));save.stars[f.id]=Math.max(save.stars[f.id],medals(f))
 }
 return {create,step,hash,noise,center,smooth,mix,clamp,rng,terrain,missions,score,medals,fresh,record,restore}
})();
if(typeof module!=='undefined')module.exports=Flight;
