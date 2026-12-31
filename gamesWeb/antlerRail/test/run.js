'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const World=require('../js/world'),R=require('../js/rail');
const Story=vm.runInNewContext(fs.readFileSync(__dirname+'/../js/story.js','utf8')+'\nStory',{World,Rail:R,Proofs:require('../js/proofs')});
let count=0;
function check(ok,msg){assert.ok(ok,msg);count++}
const p=R.fresh();
check(R.restore('bad')===null);check(!R.restore('{}'));check(R.restore(JSON.stringify(p)).x===p.x);
for(const s of World.stops){
 const i=s.id;
 check(s.y>.7&&s.y<.93,s.name);
 check(fs.existsSync(__dirname+'/../assets/'+s.art+'.png'));
 check(World.neighbors[i].every(R.valid));
 check(R.reverse[i]===null||R.reverse[R.reverse[i]]===i);
 if(i)check(R.lock(p,i));
}
for(let i=1;i<=6;i++){
 const v=R.board(i),path=R.solution(i,v);
 check(path.length>=2);
 check(path.reduce((v,k)=>R.punch(i,v,k),v)===63);
 for(let v=0;v<64;v++){
   const way=R.solution(i,v);
   if(!way)continue;
   check(way.reduce((v,k)=>R.punch(i,v,k),v)===63);
 }
}
for(const choice of [0,1]){
 const a=R.fresh();
 let messages=[],menu;
 const api={
   save(){},toast(){},
   say(lines,after,buttons){for(const line of lines)check(!!line[1]);messages.push(...lines);menu=buttons;after?.()},
   signal(){R.add(a.live,a.id);Story.echo(a,api)}
 };
 const talk=(key='talk')=>Story.talk(a,key,api);
 for(let j=0;j<4;j++){
   talk(R.goal(a).key);
   if(menu)menu[choice][1]();
   check(a.step===j+1);
 }
 check(a.mud===(choice===0));
 check(!R.arrive(a,8));R.add(a.items,19);check(!R.arrive(a,8));
 for(const i of [4,1,6,3,2,5]){
   check(R.arrive(a,i));talk();check(R.goal(a).key==='signal');
   talk('signal');check(a.live.includes(i));a.x=R.find(a,i,'signal').x;check(R.imprint(a));check(!R.sideReady(a,i));
   const j=R.reverse[i];check(R.arrive(a,j));check(Math.abs(R.find(a,j,'item').x-.307)<.001);talk();R.add(a.items,j);
   check(R.arrive(a,i));check(R.sideReady(a,i));talk();menu[choice][1]();
   check(a.deeds[i]===choice);check(!R.sideReady(a,i));
 }
 check(R.goal(a).key==='finish');
 check(R.arrive(a,7));talk('finish');check(menu.length===3);
 check(!R.canBridge(a));check(!R.arrive(a,9));check(!R.arrive(a,10));
 for(const i of [8,9,10]){check(R.arrive(a,i));talk();R.add(a.items,i);check(a.secrets.includes(i))}
 check(!R.canBridge(a));R.add(a.items,20);check(R.canBridge(a));
 for(const s of World.stops){
  check(R.arrive(a,s.id));check(!!R.goal(a));
  const points=R.points(a);
  check(points.every(q=>q.x>0&&q.x<1&&q.label));
  check(new Set(points.map(q=>q.key)).size===points.length);
  talk();
 }
 R.arrive(a,7);
 for(const k of [0,1,2]){
  talk('finish');check(menu.length===4);menu[k][1]();
  check(a.endings.includes(k));
 }
 check(R.restore(JSON.stringify(a)).endings.length===3);
 check(messages.some(m=>m[1].includes(a.mud?'种子破壳':'水沟里长出')));
}
const P=require('../js/proofs'),a={...R.fresh(),step:4};
check(new Set(P.shelves.map((_,i)=>P.puzzle(i).tiles.join(','))).size===21);
const legacy=JSON.parse(JSON.stringify(a));
for(const key of ['level','plates','records','rulings','heard'])delete legacy[key];
check(R.restore(JSON.stringify(legacy)).level===1);
check(R.restore(JSON.stringify(legacy)).records.length===0);
check(!R.restore(JSON.stringify({...a,plates:[21]})));
check(new Set(P.cases.flatMap(t=>t[0])).size===21);
for(const s of World.stops){
 const i=s.id,d=P.shelves[i];
 check(s.name===d[0]);check(d.length===6);check(P.suit(i)>=0);
 const file=__dirname+'/../assets/maps/'+String(i).padStart(2,'0');
 const buf=Buffer.alloc(32),fd=fs.openSync(file+'.webp','r');
 fs.readSync(fd,buf,0,buf.length,0);fs.closeSync(fd);
 check(buf.toString('ascii',12,16)==='VP8L','Expected lossless WebP');
 const header=buf.readUInt32LE(21);
 check((header&16383)+1===8192);check(((header>>>14)&16383)+1===4608);
 check(fs.existsSync(file+'-view.webp'));
 const sites=P.sites(a,i);
 check(sites[0].floor===0&&sites[1].floor===2);
 check(sites[0].x+sites[1].x===1);
 const b=P.puzzle(i);
 check(!P.path(b.tiles).ok);
 check(P.path(b.goal).ok);
 for(let k=0;k<9;k++){
   let n=b.tiles[k];const turns=[];
   for(let z=0;z<4;z++){turns.push(n);n=P.spin(n)}
   check(turns.includes(b.goal[k]));
   check(n===b.tiles[k]);
 }
 R.add(a.plates,i);R.add(a.records,i);check(P.sites(a,i).every(t=>t.done));
}
for(let i=0;i<7;i++){
 check(P.count(a,i)===3);
 a.rulings[i]=i%2;check(P.filed(a)===i+1);
}
check(!P.overtime(a));a.live=[1,2,3,4,5,6];check(P.overtime(a));
R.arrive(a,7);let options;
Story.talk(a,'finish',{say(lines,after,choices){if(choices)options=choices;after?.()},save(){}});
check(options.some(o=>o[0].includes('轮值')));
options.find(o=>o[0].includes('轮值'))[1]();
check(a.endings.includes(3));
for(const [i,[id]] of P.replies.entries()){
 R.arrive(a,id);let lines;
 Story.talk(a,'talk',{say(dialog,after){lines=dialog;after?.()},save(){}});
 check(a.heard.includes(i));check(lines[0][1]===P.replies[i][1+a.rulings[i]]);
}
check(R.restore(JSON.stringify(a)).last===3);
{
 const B=require('../js/boroughs'),n=World.stops.length;
 check(B.rows.length===n&&B.rings.length===7);
 for(const key of ['name','architecture','host','game','relic'])check(new Set(B.rows.map(r=>r[key])).size===n,key);
 for(const values of [B.gifts,B.receipts,B.rings.flat()])check(values.length===n&&new Set(values).size===n);
 const legacy=R.fresh();
 for(const field of ['badges','delivered','explored','relics','street'])delete legacy[field];
 const progress=R.restore(JSON.stringify(legacy));
 check(progress.street===null&&progress.explored.length===0&&progress.relics.length===0);
 for(const {id} of B.rows){
   const to=B.next(id);
   check(B.before(to)===id&&to!==id&&B.next(B.next(to))===id);
   check(B.hosts[id]!==B.letter[id][2]&&B.letter[id][4].length>5);
   check(!B.hasMail(progress,to));R.add(progress.badges,id);
   check(B.hasMail(progress,to));R.add(progress.delivered,id);
   check(!B.hasMail(progress,to));
 }
 check(B.complete(R.restore(JSON.stringify(progress)))===7);
 for(const kind of new Set(B.types)){
   const variants=B.rows.filter(r=>B.hot(r.id)===kind).map(r=>B.variant(r.id));
   check(variants.join(',')==='0,1,2');
 }
 function reachable(initial,won,steps){
   const queue=[initial],seen=new Set();
   for(const s of queue){
     if(won(s))return true;
     if(seen.has(String(s)))continue;
     seen.add(String(s));queue.push(...steps(s));
   }
   return false;
 }
 for(const board of B.lanes)check(reachable(0,v=>v===24,v=>[0,1,2,3].map(d=>B.move(board,v,d))));
 for(const [caps,goal] of B.pours)check(reachable([caps[0],0,0],v=>v.includes(goal),
   v=>caps.flatMap((_,i)=>caps.map((_,j)=>B.transfer(v,caps,i,j)))));
 for(let j=0;j<7;j++){
   const file=k=>__dirname+'/../design/tiles/'+k+j+'.png';
   const sheet=fs.readFileSync(file('yard'));
   check(sheet.readUInt32BE(16)===1024&&sheet.readUInt32BE(20)===1536);
   check(fs.statSync(file('land')).size>0);
 }
}
console.log(count+' assertions passed');
