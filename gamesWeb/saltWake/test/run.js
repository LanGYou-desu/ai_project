'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const P=require('../js/letters'),C=require('../js/course'),bundle=require('../build');
let count=0;
function test(actual,expected=true,label=''){assert.deepEqual(actual,expected,label);count++}
const html=bundle();
test(fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8').replace(/\r\n/g,'\n'),html,'build.js must be run after source changes');
test(/<script src=|<link rel=/.test(html),false);
test((html.match(/src="data:image/g)||[]).length,3);
test(P.letters.length,18);
test(new Set(P.letters.map(a=>a[1])).size,18);
for(const a of P.letters){
 test(a.length,8);
 test(a[4].length>0&&a[4].every(i=>!!P.names[i]));
 test(a[6]!==a[7]);
}
const s=C.fresh();
test(C.load(JSON.stringify(s)),s);
for(const invalid of ['','{}','null','123','{"version":1}',JSON.stringify({...s,x:1500}),JSON.stringify({...s,n:5}),JSON.stringify({...s,locks:6})])test(C.load(invalid),null);
for(let n=0;n<6;n++){
 s.n=n;C.reset(s);
 const c=C.chart(n);
 test(c,C.chart(n));
 test(c.sites.length,3);
 test(c.gates.length,8);
 test(C.done(s),false);
 test(C.next(s,c),c.sites[0]);
 for(const a of c.sites){
  test(P.letters[a.id][1],a.name);
  test(c.rocks.every(b=>C.dist(a,b)>a.r));
  s.answers[a.id]=n%2;
 }
 test(C.done(s));
 test(C.next(s,c),c.note);
 s.notes[n]=true;
 test(C.next(s,c),null);
 test(C.storms(n,100).length>0,n>=2);
 test(c.pits.length>0,n>0);
 s.h=C.bearing(s,c.lost);test(C.radio(s,c).power>0);
 s.h+=Math.PI;test(C.radio(s,c).power,0);
 test(c.rocks.every(b=>C.dist(c.lost,b)>b.r+10));
 const b=C.board(n);test(C.flow(b).solved,false);
 for(let i=0;i<b.tiles.length;i++){
  let tries=0;
  while(b.tiles[i]!==b.solution[i]&&++tries<4)b.tiles[i]=C.rot(b.tiles[i])
 }
 test(b.tiles,b.solution);test(C.flow(b).solved);
 const v=C.vehicle(),key={turn:0};
 s.x=c.gates[0].x;s.z=c.gates[0].z;
 C.advance(s,v,c,key,.1);test(v.gate,0);
 v.racing=true;
 for(let i=0;i<8;i++){
  s.x=c.gates[i].x;s.z=c.gates[i].z;
  test(C.advance(s,v,c,key,.1),i<7?'gate':'finish')
 }
 test(v.gate,0);test(s.times[n]>0);test(v.racing,false);
 s.locks++;test(C.load(JSON.stringify(s)),s);
}
test(C.vote(s),1);s.answers[0]=1;test(C.vote(s),0);
for(const m of [3,5,6,9,12])test(C.rot(C.rot(C.rot(C.rot(m)))),m);
const state=C.fresh(),v=C.vehicle(),c=C.chart(0),tick=(k,n)=>{for(let i=0;i<n;i++)C.advance(state,v,c,{turn:0,...k},.05)};
tick({up:true},120);test(C.dist(state,c.sites[0])<c.sites[0].r);
tick({brake:true},30);test(v.v,0);
tick({boost:true},10);test(v.charge<1);test(v.v>0);
tick({turn:1},15);test(state.h>0);
state.x=1389;state.h=Math.PI/2;v.steer=0;tick({up:true},40);test(state.x<=1390);
C.reset(state);test(state.z,-760);
console.log('通过：'+count+' 项断言');
