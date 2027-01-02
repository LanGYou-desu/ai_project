const Sea = (data => {
  const {ports,fragments,seals,favors}=data
  const W=12000,H=9600
  const wrap=(n,width)=>n-width*Math.floor(n/width+.5)
  const vector=(a,b)=>({x:wrap(b.x-a.x,W), y:wrap(b.y-a.y,H)})
  const dist=(a,b)=>{const {x,y}=vector(a,b);return Math.hypot(x,y)}
  const stamps=[
    [-402,70],[1300,655],[-778,-1160],[2740,-544],[-3300,108],[3411,1982],
    [-5200,-3150],[-3150,-3900],[-1020,2190],[1060,-3650],[3610,-2450],
    [-2480,-1250],[-4680,2370],[5570,-160],[-5180,3810],[2300,3140],
    [-2090,4200],[1600,4240],[-360,-4180],[3880,4350],[1730,-670],
    [-385,-2420],[-1210,3640],[5410,1920]
  ].map(([x,y],i)=>({x,y,type:'find',id:12+i,name:fragments[i][0],w:i%2?160:120}))
  const whales=[[-1130,600],[3490,-3400],[-3970,2150],[2510,4120],[-3750,-2810],[4710,620]]
    .map(([x,y],i)=>({x,y,id:36+i,type:'whale',w:245,name:['小烛','蓝冰','小轮','乌金','长笛','晨星'][i]}))
  const sites=ports.concat(stamps,whales)
  function rng(seed){
    return ()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
  }
  const random=rng(9328)
  const rocks=[]
  function rock(x,y,w,kind){
    rocks.push({type:'rock',x,y,w,kind,flip:random()<.5})
  }
  rock(-570,-186,238,0); rock(-287,-266,84,2);rock(512,343,280,1)
  rock(186,308,80,2);rock(-495,423,196,0);rock(692,-160,120,2)
  rock(-600,127,68,2);rock(94,-333,128,0)
  for(let i=0;i<1800;i++){
    const x=(random()-.5)*W,y=(random()-.5)*H,w=50+random()**2*190
    const p={x,y}
    if(Math.abs(x)<780&&Math.abs(y)<500 || sites.some(s=>dist(p,s)<s.w*.75+w*.6)||
       rocks.some(s=>dist(p,s)<s.w*.5+w*.5+65)) continue
    rock(x,y,w,y<-2000?2:Math.floor(random()*3))
  }
  const fresh=()=>({version:1,x:0,y:0,time:0,gold:30,hold:[],visits:[],keys:[],jobs:[],found:[],races:[],
    level:0,end:null,facing:1,pin:0,sound:false,zoom:1})
  function read(raw){
    try{
      const s=JSON.parse(raw)
      if(s.version!==1||![s.time,s.x,s.y,s.gold,s.zoom].every(Number.isFinite)||
        Math.abs(s.x)>W/2||Math.abs(s.y)>H/2||s.time<0||s.gold<0||s.zoom<.65||s.zoom>1.45||
        ![0,1,2,3].includes(s.level)||![null,0,1,2].includes(s.end)||
        !(s.pin===null||Number.isInteger(s.pin)&&sites[s.pin])||![1,-1].includes(s.facing)||
        typeof s.sound!=='boolean') return null
      for(const [k,min,max] of [['visits',0,11],['keys',1,4],['jobs',6,11],['found',12,35],['races',36,41],['hold',0,11]]){
        if(!Array.isArray(s[k])||s[k].some(n=>!Number.isInteger(n)||n<min||n>max)||
           (k==='hold'?s[k].length>capacity(s):new Set(s[k]).size!==s[k].length))return null
      }
      if([...s.keys,...s.jobs].some(id=>!s.visits.includes(id))||
        (s.end!==null&&(!ready(s)||!s.visits.includes(5)||s.end===2&&!council(s))))return null
      return s
    }catch{return null}
  }
  const ready=s=>s.keys.length===4&&s.visits.includes(0)
  const council=s=>s.jobs.length>=3&&s.found.length>=8
  function complete(s,p){
    if(p.id===5)return s.end!==null
    return s[p.id===0?'visits':p.id<5?'keys':p.id<12?'jobs':p.id<36?'found':'races'].includes(p.id)
  }
  function nearest(s,list){
    return list.reduce((a,b)=>!a||dist(s,b)<dist(s,a)?b:a,null)
  }
  function guide(s){
    if(!s.visits.includes(0))return ports[0]
    if(!ready(s))return nearest(s,ports.slice(1,5).filter(p=>!complete(s,p)))
    if(s.end===null)return ports[5]
    return nearest(s,sites.filter(p=>!complete(s,p)))
  }
  function label(p,s){
    if(p.type==='whale')return '星鲸 · '+p.name
    if(p.type==='find'&&!complete(s,p))return p.id%2?'失事船骸':'旧朝海碑'
    return p.id===5&&!ready(s)?'无名金环':p.name
  }
  function range(p){return p.type==='port'?p.w*.5+87:p.type==='whale'?203:155}
  function claim(s,id,code){
    if(!s.visits.includes(id)||!seals[id]||s.keys.includes(id)||
      !seals[id][3].every((n,i)=>n===code[i]))return false
    s.keys.push(id);s.gold+=22;return true
  }
  const capacity=s=>4+s.level*2
  const price=(id,to)=>id===to?10:14+Math.floor(dist(ports[id],ports[to])/650)
  function buy(s,id){
    if(!ports[id]||s.hold.length>=capacity(s)||s.gold<10)return false
    s.hold.push(id);s.gold-=10;return true
  }
  function sell(s,id){
    const value=s.hold.reduce((n,item)=>n+price(item,id),0)
    s.hold=[];s.gold+=value;return value
  }
  function help(s,id){
    const f=favors[id-6],k=f?s.hold.indexOf(f[0]):-1
    if(k<0||!s.visits.includes(id)||s.jobs.includes(id))return false
    s.hold.splice(k,1);s.jobs.push(id);s.gold+=45;return true
  }
  const costs=[45,85,135]
  function upgrade(s){
    if(s.level>=3||s.gold<costs[s.level])return false
    s.gold-=costs[s.level++];return true
  }
  function discover(s,p){
    if(p.type==='port'){
      if(!s.visits.includes(p.id))s.visits.push(p.id)
    }else if(p.type==='find'&&!complete(s,p)){
      s.found.push(p.id);s.gold+=14
    }
  }
  function finish(s,id){
    if(!ready(s)||!s.visits.includes(5)||![0,1,2].includes(id)||id===2&&!council(s))return false
    s.end=id;return true
  }
  const land=rocks.concat(ports,stamps).map(p=>({x:p.x,y:p.y,r:p.w*(p.type==='rock'?.39:.47)+18}))
  // 将落在岛内的海面点击或试航浮标推到岸外。
  function offshore(p){
    for(const b of land){
      const d=dist(p,b)
      if(d>=b.r+9)continue
      const v=vector(b,p),a=Math.atan2(v.y,v.x)
      return {x:wrap(b.x+Math.cos(a)*(b.r+10),W),y:wrap(b.y+Math.sin(a)*(b.r+10),H)}
    }
    return p
  }
  function race(p){
    const angle=p.id*2.4
    return {id:p.id,left:23,points:[0,.92,-.48,-1.1,.1,.72].map((a,i)=>offshore({
      x:wrap(p.x+Math.cos(angle+a)*(470+i*275),W),y:wrap(p.y+Math.sin(angle+a)*(470+i*275),H)
    }))}
  }
  function racing(s,r,dt){
    r.left-=dt
    if(r.left<=0)return -1
    if(dist(s,r.points[0])<105)r.points.shift()
    if(r.points.length)return 0
    if(!s.races.includes(r.id)){s.races.push(r.id);s.gold+=60}
    return 1
  }
  const wind=s=>s.time*.037+.24*Math.sin(s.time*.14)+.12
  function move(s,dx,dy,boost,dt,auto=false){
    s.time+=dt
    const len=Math.hypot(dx,dy)
    if(!len)return 0
    let x=dx/len,y=dy/len
    const a=wind(s)
    const speed=(205+s.level*28+s.races.length*6)*(boost?1.68:1)*(1+.17*(x*Math.cos(a)+y*Math.sin(a)))
    // 触礁时手动操舵沿岸滑动，自动航线沿较短的切线绕行。
    const step=speed*dt
    for(const b of land){
      const u=wrap(s.x-b.x,W),v=wrap(s.y-b.y,H)
      if(Math.abs(u)>b.r+step||Math.abs(v)>b.r+step||Math.hypot(u+x*step,v+y*step)>=b.r)continue
      const r=Math.hypot(u,v)||1
      const cross=(u*y-v*x)/r
      const k=auto?(Math.sign(cross)||1):cross
      x=-v/r*k;y=u/r*k
      if(r<b.r){s.x=b.x+u/r*b.r;s.y=b.y+v/r*b.r}
    }
    s.x=wrap(s.x+x*speed*dt,W);s.y=wrap(s.y+y*speed*dt,H)
    if(Math.abs(x)>.08)s.facing=Math.sign(x)
    return speed*Math.hypot(x,y)
  }
  return {W,H,ports,sites,rocks,rng,wrap,vector,dist,fresh,read,ready,council,complete,nearest,guide,label,range,
    claim,capacity,price,buy,sell,help,costs,upgrade,discover,finish,race,racing,wind,move,offshore}
})(typeof module==='undefined'?Lore:require('./lore.js'))
if(typeof module!=='undefined')module.exports=Sea
