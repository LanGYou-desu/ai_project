'use strict'
const assert=require('node:assert/strict')
const T=require('../js/world.js'), L=require('../js/lore.js')
const {sites,ports,fresh,dist,move,vector,discover}=T
let n=0
function eq(a,b=true,msg){assert.deepEqual(a,b,msg);n++}
const copy=s=>T.read(JSON.stringify(s))
eq(sites.length,42);eq(ports.length,12)
eq(new Set(sites.map(p=>p.name)).size,42)
eq(T.wrap(6001,12000),-5999)
eq(T.wrap(-4804,9600),4796)
eq(T.read('{'),null)
for(const [key,value] of Object.entries({time:-1,x:-6500,y:4802,gold:-1,pin:'1',facing:0,hold:[0,0,0,0,0],keys:[2],jobs:[0],found:[12,12],races:[42],level:4,end:1,visits:[12],zoom:9})){
 eq(copy({...fresh(),[key]:value}),null)
}
for(const p of sites)eq(sites[p.id],p)
const s=fresh()
eq(copy(s),s)
eq(T.guide(s),ports[0])
eq(T.finish(s,1),false)
for(const id of [4,1,3,2]){
 const answer=L.seals[id][3]
 eq(T.claim(s,id,answer),false)
 discover(s,sites[id]);eq(T.claim(s,id,[0,0,0]),false)
 eq(T.claim(s,id,answer));eq(T.claim(s,id,answer),false)
 eq(copy(s),s)
}
eq(T.ready(s),false)
discover(s,ports[0]);eq(T.ready(s));eq(T.guide(s),ports[5])
discover(s,ports[5]);eq(T.finish(s,0));eq(T.finish(s,1));eq(T.finish(s,2),false)
for(const p of sites.slice(12,36)){
 const gold=s.gold
 discover(s,p);discover(s,p);eq(s.gold,gold+14);eq(T.complete(s,p))
}
for(const p of ports.slice(6)){
 const from=L.favors[p.id-6][0]
 discover(s,p);eq(T.help(s,p.id),false);eq(T.buy(s,from));eq(T.help(s,p.id))
 eq(T.help(s,p.id),false);eq(copy(s),s)
}
eq(T.finish(s,2));eq(copy(s),s)
for(let i=0;i<3;i++)eq(T.upgrade(s))
eq(T.upgrade(s),false);eq(T.capacity(s),10)
const buyer=fresh()
for(let i=0;i<3;i++)eq(T.buy(buyer,1))
eq(T.buy(buyer,2),false);eq(T.sell(buyer,1),30);eq(T.buy(buyer,5));eq(T.sell(buyer,0)>10)
eq(T.upgrade(fresh()),false)
function navigate(ship,target,limit,dt=.05){
 for(let i=0;i<1200;i++){
   if(dist(ship,target)<=limit)return true
   const v=vector(ship,target)
   move(ship,v.x,v.y,true,dt,true)
 }
 return false
}
for(const a of ports)for(const b of sites){
 if(a===b)continue
 const ship={...fresh(),x:a.x,y:a.y+a.w*.55}
 eq(navigate(ship,b,T.range(b)-22),true,a.name+' → '+b.name)
}
for(const whale of sites.slice(36)){
 for(const level of [0,3]){
   const ship={...fresh(),level,x:whale.x,y:whale.y+165}
   const r=T.race(whale)
   let result=0
   while(!result){
     const v=vector(ship,r.points[0])
     move(ship,v.x,v.y,true,.04,true)
     result=T.racing(ship,r,.04)
   }
   eq(result,1,whale.name);eq(ship.gold,90);eq(copy(ship),ship)
   eq(T.racing(ship,T.race(whale),24),-1)
 }
 s.races.push(whale.id)
}
eq(T.guide(s),null)
console.log('通过：'+n+' 项断言')
