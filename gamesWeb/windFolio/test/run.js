'use strict';
const assert=require('node:assert/strict');
const S=require('../js/world'), T=require('../js/trials');
let count=0;
function eq(a,b){assert.deepEqual(a,b);count++}
const p=S.start();
eq(S.lands.length,21);
eq(S.sites.length,new Set(S.sites.map(a=>a.id)).size);
eq(S.goal(p).id,'n0');
eq(S.available(p),0);
for(const a of S.lands){
  eq(S.landAt(a.x,a.y).i,a.i);
  eq(S.landAt(a.x-6,a.y+6).i,a.i);
}
for(const s of S.sites){
  eq(S.landAt(s.x,s.y)?.i,s.land);
  eq(S.byId(s.id),s);
  eq(S.finished(p,s),false);
  eq(S.sites.some(t=>s!==t&&S.distance(s,t)<108),false);
}
for(const i of [6,3,1,7,0,4,5,2]){
  const h=S.histories[i];
  eq(S.names[h.to]!==undefined,true);
  eq(S.mail(p,h.to-1),-1);
  S.add(p.talk,i);eq(S.mail(p,h.to-1),i);
  p.track='s'+i;eq(S.goal(p).name,h.site);p.track=null;
  const b=T.board(i);eq(T.solved(b),false);
  if(b.kind===0){
    const demo=T.board(i);
    const n=T.hint(demo);T.play(demo,n);
    eq(T.play(demo,n),false);
    T.play(demo,T.hint(demo));eq(T.play(demo,n),false);
  }
  for(let j=0;!T.solved(b)&&j<40;j++)assert(T.play(b,T.hint(b)));
  eq(T.solved(b),true);
  S.add(p.ink,i);S.add(p.ink,i);
  eq(S.finished(p,S.byId('s'+i)),true);
}
eq(p.ink.length,8);eq(S.goal(p).id,'gate');eq(S.available(p),2);
for(let i=0;i<8;i++){
  const m=S.mail(p,i);assert(m>=0);S.add(p.delivered,m);eq(S.mail(p,i),-1);
}
for(const r of S.sites.filter(s=>s.type==='relic')){
  S.add(p.found,r.id);
  eq(S.finished(p,r),true);eq(S.available(p),p.found.length<12?2:3);
}
eq(p.found.length,20);eq(JSON.parse(JSON.stringify(p)),p);
for(const s of S.beasts){
  const h=T.hunt(s.index);let result;
  while(!result&&h.t<15){const target=T.ring(h);result=T.sail(h,.016,target.x-h.x,target.y-h.y)}
  eq(result,'win');eq(h.count,6);
  const fail=T.hunt(s.index);fail.x=fail.y=0;result=null;
  while(!result&&fail.t<15)result=T.sail(fail,.02,0,0);
  eq(result,'retry');
}
for(const aim of [true,false]){
  const f=T.flight();let result;
  while(!result&&f.t<30){
    const item=f.items.find(a=>!a.done&&!a.wind);
    const axis=aim?Math.max(-1,Math.min(1,((item?.x??.5)-f.x)*20)):-1;
    result=T.step(f,.02,axis);
  }
  eq(result,aim?'win':'retry');
}
const N=require('../js/navigation');
// Verify both the pathfinder and the same collision resolver used in the realtime loop.
function traverse(a,b,l){
  const q={x:a.x,y:a.y},route=N.route(q,b,l);
  assert(route.length,'no route from '+JSON.stringify(q)+' to '+b.id);
  for(const w of route){
    for(let k=0;k<2000&&S.distance(q,w)>.03;k++){
      const r=S.distance(q,w),v=Math.min(5.2,r);
      N.move(q,(w.x-q.x)*v/r,(w.y-q.y)*v/r,l);
    }
    assert(S.distance(q,w)<.04,'stuck '+JSON.stringify(q)+' heading to '+JSON.stringify(w));
  }
  eq(S.distance(q,b)<.04,true);
}
for(const t of N.towns){
  eq(t.front.length>0,true);
  eq(N.towns.some(u=>u!==t&&t.outline.some(v=>N.inside(u,v.x,v.y))),false);
  for(const f of t.front){
    eq(f.shape.length>=3&&f.shape.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)),true);
  }
  for(const v of [...t.docks,...t.locals,...S.sites.filter(s=>s.land===t.i)]){
    eq(t.front.some(f=>v.y<f.depth&&N.inside(f,v.x,v.y-16)),false);
  }
  for(const v of t.locals){
    traverse(t,v,t);
    eq(v.lines.length,3);
    eq(v.lines[1]===v.lines[2],false);
  }
  for(const d of t.docks){
    eq(N.water(d.sea.x,d.sea.y),true);
    eq(N.dock(d.sea),d);
    eq(N.at(d.x,d.y).i,t.i);
    traverse(t,d,t);
    for(const s of S.sites.filter(s=>s.land===t.i))traverse(d,s,t);
  }
}
const Tale=require('../js/tale'),L=require('../js/letters');
for(const flavor of ['蜂蜜栗子','酸樱桃','海盐黄油'])for(const first of [0,1]){
  const a={...S.start(),morning:{signed:[],flavor,first,done:false}};
  eq(Tale.chapter(a),0);
  let last=S.byId('n0');
  for(const k of [first,1-first]){
    const v=Tale.target(a);
    eq(v.k,k);traverse(last,v,N.towns[0]);last=v;
    eq(Tale.delivery(a,k).at(-1)[1].includes(flavor),k!==first);
    a.morning.signed.push(k);
  }
  eq(Tale.target(a).id,'n0');traverse(last,Tale.target(a),N.towns[0]);
  a.morning.done=true;
  for(const i of [3,5,0,1,7,4,2,6]){
    a.ink.push(i);
    eq(Tale.chapter(a),1+Math.floor(a.ink.length/2));
    eq(Tale.milestone(a,a.ink.length).length>0,a.ink.length%2===0);
  }
  eq(Tale.milestone(a,8)[1][1].includes(first?'从广场画到东港':'从广场画到磨坊'),true);
  for(const i of [0,1,2])eq(Tale.homecoming(a,i).includes(flavor),true);
}
const C=require('../js/carbon');
const reports=new Set(),nights=new Set();
for(const edition of ['names','veil']){
  const v=S.start();C.restore(v);eq(C.open(v),false);
  v.ink=[6,3];eq(C.open(v),true);
  for(const point of C.points){
    v.track=point.id;eq(C.lead(v).local,point.local);
    const t=N.towns[point.land];
    traverse(t,point,t);
  }
  eq(C.publish(v,edition),false);
  v.ink.push(1,7);v.press.compared=true;eq(C.canPrint(v),false);
  v.ink.push(2,4);eq(C.canPrint(v),true);
  eq(C.publish(v,'unknown'),false);
  eq(C.publish(v,edition),true);
  eq(C.publish(v,edition==='veil'?'names':'veil'),false);
  C.restore(v);eq(v.press.edition,edition);eq(C.notes(v).length,3);
  for(const k of [1,0,2])v.press.heard.push(k);
  eq(C.notes(v).length,6);
  v.letters={clues:['sort']};eq(C.notes(v).length,7);
  eq(C.nightShift(v,0),null);
  v.press.conversations[C.notes(v)[2][0]]=true;
  for(const i of [0,1,2]){
    nights.add(C.nightShift(v,i)[1]);
    v.press.reply=false;const before=C.coda(v,i)[1];
    v.press.reply=true;const after=C.coda(v,i)[1];eq(after.length>before.length,true);
    reports.add(after);
  }
}
eq(reports.size,6);eq(nights.size,3);
const traveller=S.start();
L.restore(traveller);eq(L.visible(traveller),false);
traveller.talk.push(0);eq(L.visible(traveller),true);
traverse(S.byId('n0'),L.door,N.towns[0]);
eq(L.travel(traveller,'post','exit'),true);
eq(L.travel(traveller,'ferry','back'),false);
eq(L.next(traveller).id,'desk');
traveller.letters.items.push('stamp');eq(L.next(traveller).id,'clock');
traveller.letters.items.push('key');eq(L.next(traveller).id,'gate');
eq(L.travel(traveller,'ferry','back'),true);
L.restore(traveller);eq(L.near(traveller).id,'back');
eq(L.next(traveller).id,'booth');
traveller.letters.items.push('ticket');eq(L.next(traveller).id,'bench');
traveller.letters.items.push('letter');eq(L.next(traveller).id,'ship');
for(const r of Object.values(L.rooms)){
  for(const u of r.points)for(const v of r.points)if(u!==v)traverse(u,v,r.level);
}
eq(new Set(Object.values(L.after).flat()).size,6);
const legacy={...S.start(),ink:[0],x:-975,y:1215,version:1};
N.restore(legacy);eq(legacy.ink,[0]);eq(legacy.version,2);eq(N.at(legacy.x,legacy.y)?.i,0);
console.log('通过：'+count+' 项断言');
