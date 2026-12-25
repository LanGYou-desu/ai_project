'use strict';
const Isles = (() => {
  const themes = [
    { name:'灯塔湾', en:'Beacon Bay', grass:['#95c653','#b7d954','#a6ce46'],leaf:['#207960','#299264','#4bab56','#85c953'], water:['#1da9ce','#2cbfd8','#4ad7de','#77e5e3'],roof:'#e34a32',sand:'#ffda87' },
    { name:'风车谷', en:'Amber Fields', grass:['#d9a540','#ecbc54','#efc763'],leaf:['#b73723','#e34c1d','#ff7622','#ffab27'],water:['#258eae','#30adb8','#38c4be','#74dccc'],roof:'#944538',sand:'#f9cf8b' },
    { name:'樱花岛', en:'Sakura Isle', grass:['#78b85e','#88cd69','#a0d373'],leaf:['#ce5184','#ff81ad','#ffacc9','#ffcfda'],water:['#3c9cbf','#4bbcca','#69d6d0','#8ee2d9'],roof:'#263858',sand:'#fce1ad' }
  ];
  function random(seed) {
    return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  }
  function gesture(points) {
    if(!points || points.length!==21) return null;
    const d = (i,j)=>Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y);
    const open = [8,12,16,20].filter(t=>d(t,0)>1.25*d(t-2,0)).length;
    // A closed fist also brings the thumb near the index finger.
    const pinched = d(4,8)<.36*d(5,17) && (open>0 || d(8,0)>1.1*d(5,0));
    return {mode:pinched?'rotate':open===4?'scatter':open===0?'gather':'wait',x:1-points[9].x,y:points[9].y};
  }
  function world(index) {
    const theme = themes[index],rand=random(442+index*271),blocks=[],pick=a=>a[Math.floor(rand()*a.length)];
    const wood='#8a4d2b',plank='#c67a3b',white='#fff7de',black='#28364a',red='#e43728',gold='#ffb025';
    // x,z mark the centre of a block. y is its bottom. Optional groups move around a shared pivot.
    function box(x,y,z,w,h,d,color,group='') {
      blocks.push({x,y:y+h*.5,z,w,h,d,color,group});
    }
    const stone=['#665764','#8e7370','#946956','#ab805d','#bc9062'];
    const height = new Map();
    const key=(x,z)=>x*64+z;
    const ground=(x,z)=>height.get(key(x,z)) || 0;
    for(let x=-16;x<=16;x++)for(let z=-16;z<=16;z++){
      const radius=Math.hypot((x+1)*.9,(z+3)*1.12)+Math.sin(x*.61)*.95+Math.cos(.7*z)*.68+rand()*.9;
      let h = radius>14 ? 0 : radius>12.8 ? .65 : radius>11.9 ? 1.35 : radius>10.4 ? 2.5 : radius>9.4 ? 3.5 : 4.5;
      if(z<=-2 && x>=-10 && x<=-2 && z>=-9) h=6.5;
      if(z<=0 && x>=2 && x<=9 && z>=-8) h=4.5;
      if(z<-9 && h>1.5) h+=1+Math.floor(rand()*2);
      if(Math.abs(x)<=1 && z>=0 && z<=7) h=4.5-Math.max(0,z-1)*.5;
      if(index===1 && h>0 && z<1 && z>-10 && x<-1)h=Math.max(6.5,h);
      height.set(key(x,z),h);
      if(h===0){
        const shore=radius<16.2;
        const col=shore?pick(theme.water.slice(2)):pick([theme.water[0],theme.water[1],theme.water[1],theme.water[1]]);
        box(x,-1,z,1.001,1,1.001,col);
        if(rand()<.087) box(x,.012,z,rand()*.67+.21,.045,.125,'#bbffff','surf');
      }else{
        const top=h<=1.35 ?theme.sand:pick(theme.grass);
        box(x,-1,z,1,1+h-.52,1,pick(stone));
        box(x,h-.52,z,1.002,.52,1.002,top);
      }
      if(Math.abs(x)===16||Math.abs(z)===16) {
        box(x,-3,z,1,2,1,pick(['#158cbf','#188abb','#1a9fc3']));
        box(x,-4,z,1,1,1,pick(['#1476a9','#146ba2','#166c9d']));
      }
    }
    for(let x=-15;x<=15;x++)for(let z=-15;z<=15;z++)box(x,-4,z,1,3,1,'#167ca6');
    function tree(x,z,k,broad=false) {
      const y=ground(x,z);
      if (y<1.5)return;
      box(x,y,z,.66*k,3*k,.66*k,wood);
      if(!broad){
        for(let i=0;i<5;i++){
          const d=[3.35,2.6,2.86,1.92,.95][i]*k;
          box(x,y+(1.35+i*.96)*k,z,d,1.2*k,d,theme.leaf[[0,1,1,2,3][i]]);
        }
      } else {
        for(let j=0;j<4;j++){
          const a=j*2.35,u=x+Math.cos(a)*1.42*k,v=z+Math.sin(a)*1.45*k;
          box((x+u)/2,y+2.45*k,(z+v)/2,Math.abs(u-x)+.46*k,.62*k,Math.abs(v-z)+.46*k,wood);
          box(u,y+2.5*k,v,.47*k,1.55*k,.5*k,wood);
          for(let i=0;i<10;i++){
            const b=i*.626;
            box(u+Math.round(Math.cos(b)*k*1.25), y+(3+rand()*1.7)*k,v+Math.round(Math.sin(b)*k*1.25),
              1.9*k,(.82+rand())*k,1.8*k,pick(theme.leaf.slice(1)));
          }
        }
        box(x,y+4.8*k,z,3.55*k,1.63*k,3.65*k,theme.leaf[2]);
        box(x,y+6.4*k,z,2.05*k,.72*k,1.85*k,theme.leaf[3]);
      }
    }
    for(const [x,z,k] of [[-12,-7,1.5],[-13,-3,1.16],[-10,0,1.32],[-11,3,.94],[-8,4,.79],[-3,-11,1.3],[1,-10,1.67],[5,-11,1.22],[10,-9,1.58],[12,-6,1.16],[11,-2,1.2],[9,2,.74],[6,4,.55],[-5,2,.6]]){
      tree(x,z,k,index===2?k>=1.1:index===1&&k>1.16);
    }
    // Cottage with exposed rafters, shutters, ridge cap and chimney
    function cottage(x,y,z) {
      box(x,y,z,7.1,.55,5.72,stone[1]);
      box(x,y+.55,z,6.5,3.8,5.1,white);
      for(const s of [-1,1]) for(const t of [-1,1])box(x+s*3.15,y+.5,z+t*2.5,.4,3.8,.4,wood);
      for(let i=0;i<5;i++){
        const w=8.6-i*1.67;
        box(x,y+4+i*.75,z,w,.78,6.9,theme.roof);
        if(i<4)box(x,y+4+i*.75,z,Math.max(.4,w-1.65),.74,6.99,white);
        for(const s of [-1,1]){
          box(x+s*(w-.76)*.5,y+4+i*.75,z+3.42,.9,.72,.24,index===2?black:'#943c27');
          box(x+s*(w-.76)*.5,y+4.75+i*.75,z,.85,.12,6.75,index===2?'#455276':'#ff7838');
        }
      }
      box(x,y+7.7,z,.98,.32,7,theme.roof);
      for(const s of [-1,1]){
        box(x,y+4.52,z+3.52*s,1.38,1.36,.18,wood);
        box(x,y+4.72,z+3.63*s,.99,.93,.18,'#ffcf56','light');
        box(x,y+4.62,z+3.74*s,.15,1.1,.12,wood);
      }
      box(x-2.26,y+5,z-1.5,.91,3.42,1,stone[1]);
      box(x-2.26,y+8.38,z-1.5,1.3,.42,1.3,white);
      box(x,y+.5,z+2.65,1.6,2.85,.3,wood);
      box(x+.48,y+1.7,z+2.89,.24,.22,.21,gold);
      box(x,y+.02,z+3.14,2.1,.51,1.4,plank);
      for (const s of [-1,1]){
        box(x+s*2.12,y+1.57,z+2.65,1.35,1.5,.3,black);
        box(x+s*2.12,y+1.72,z+2.83,1,1.16,.12,'#ffcf56','light');
        box(x+s*2.12,y+1.6,z+2.94,.16,1.5,.16,wood);
        box(x+s*2.12,y+1.41,z+2.76,1.68,.21,.6,wood);
        for(const j of [-1,1]){
          box(x+s*3.33,y+1.47,z+j*1.1,.32,1.74,1.45,black);
          box(x+s*3.52,y+1.64,z+j*1.1,.11,1.4,1.05,'#ffd059','light');
        }
      }
      for(let i=0;i<5;i++)box(x-2.26,y+9,z-1.5,.76,.76,.76,'#f6fcff','smoke'+i);
    }
    cottage(5.5,4.5,-4.5);
    // Stepped octagonal cross sections.
    const tx=-6,tz=-5.5;
    function drum(y,r,h,c){
      const cut=r*.31;
      box(tx,y,tz,2*r,h,2*(r-cut),c);
      for(const s of [-1,1])box(tx,y,tz+s*(r-cut*.5),2*(r-cut),h,cut,c);
    }
    if(index===0){
      drum(6.5,3.48,.82,black);
      for(let i=0;i<6;i++) {
        const width = 3.08-.16*i;
        drum(7.32+i*2.25,width,2.25,i%2?red:white);
        if(i%2===0) {
          box(tx,7.83+i*2.25,tz+width,.8,1.25,.2,black);
          box(tx+width,7.83+i*2.25,tz,.2,1.25,.8,black);
        }
      }
      box(tx,6.8,tz+3.18,1.76,3,.44,wood);
      box(tx,9.8,tz+3.28,2.1,.35,.96,black);
      drum(20.82,3.23,.68,black);
      box(tx,21.5,tz,3.26,2.87,3.26,'#ffe775','light');
      for(const s of [-1,1])for(const t of [-1,1]){
        box(tx+s*1.43,21.49,tz+t*1.43,.34,3,.34,black);
        for(let j=-2;j<=2;j++){
          box(tx+s*2.83,21.5,tz+j,.14,1.16,.14,black);
          box(tx+j,21.5,tz+s*2.83,.14,1.16,.14,black);
        }
        box(tx+s*2.83,22.64,tz,.18,.18,4.38,black);
        box(tx,22.64,tz+s*2.83,4.38,.18,.18,black);
        box(tx+s*2.4,22.64,tz+t*2.4,.92,.18,.92,black);
      }
      drum(24.32,2.58,.5,black);
      for(let i=0;i<3;i++)drum(24.82+i*.72,2.44-i*.76,.72,red);
      box(tx,26.98,tz,.24,2.8,.24,black);
      for(let i=0;i<4;i++)box(tx+.54+i*.91,28.36+i*.13,tz,.94,1.46-i*.15,.17,red,'flag'+i);
    }else if(index===1){
      for(let i=0;i<6;i++) drum(6.5+2*i,3.92-.31*i,2,white);
      for(let i=0;i<5;i++)drum(18.5+i*.92,3.95-i*.76,.92,theme.roof);
      drum(7,4.2,.96,wood);drum(11.4,4,.48,wood);
      box(tx,6.55,tz+3.96,1.7,3.29,.4,wood);
      for(const s of [-1,1])box(tx+3.44,10,tz+s*1.3,.26,1.85,.82,black);
      box(tx,16.18,-1.52,1.42,1.42,3.9,wood);
      for(const side of [-1,1]){
        box(tx+side*4.8,16.66,.3,9.66,.52,.55,wood,'mill');
        box(tx,16.91+side*4.8-4.83,.3,.52,9.66,.55,wood,'mill');
        for(let j=0;j<7;j++){
          box(tx+side*(2.95+j),16.91+(side>0?0:-2),.33,.92,2,.22,white,'mill');
          box(tx+(side>0?-1:1),16.45+side*(2.95+j),.33,2,.92,.22,white,'mill');
        }
      }
      box(tx,16.12,.62,1.64,1.64,.87,gold);
    }else{
      tree(-6,-6,2.66,true);
      for(const s of [-1,1]){
        box(s*2.73,4.5,1,.95,8.3,.95,red);
        box(s*2.73,4.5,1,1.14,1.55,1.14,black);
        box(s*4.92,13.49,1,1.6,.72,1.94,black);
        box(s*3,9,1.78,.97,1.21,.88,'#ff7941','light');
      }
      box(0,10.4,1,8.64,.72,.74,red);
      box(0,12.3,1,10,1,1.5,red);
      box(0,13.28,1,10,.55,1.95,black);
      box(0,11,1.36,1.34,1.75,.54,black);
    }

    // Steps, walking paths and fences
    for(let z=0;z<8;z++)for(let x=-1;x<=1;x++)
      box(x,ground(x,z),z,.99,.13,.98,pick([theme.sand,'#e8b975','#ffda98']));
    for(let i=0;i<5;i++) {
      box(-1.7-i*.92,4.33+i*.45,0,1.05,.7,2.1,theme.sand);
      box(1.73+i*.9,4.49,-.42,.98,.15,1.35,theme.sand);
    }
    for(const [x,z] of [[-8,-1.3],[3,1.65],[-8,-9.95],[2,-8.85]]){
      for(let j=0;j<=3;j++) {
        const u=x+j*1.48,y=ground(Math.round(u),Math.round(z));
        box(u,y,z,.38,1.48,.38,wood);
        if(j<3)box(u+.73,y+.85,z,1.63,.35,.27,plank);
      }
    }
    for(let i=0;i<360;i++){
      const x=Math.round(rand()*29-14.5),z=Math.round(rand()*24-14),y=ground(x,z);
      if(y<2 || (Math.abs(x)<2&&z>=-2) || (z<=1&&z>-10&&x>=-9&&x<=9))continue;
      const size=.19+rand()*.31;
      box(x,y,z,size,size*1.27,size,pick([white,gold,red,theme.leaf[2],theme.grass[0]]));
    }
    for(let i=0;i<240;i++){
      const x=Math.floor(rand()*33)-16,z=Math.floor(rand()*33)-16;
      if(ground(x,z)>0||Math.abs(x)<3||z>5&&x>5)continue;
      const edge=ground(x-1,z)||ground(x+1,z)||ground(x,z+1)||ground(x,z-1);
      if(edge || rand()<.09) {
        const k=.56+rand()*1.15;
        box(x,-.24,z,k,k*.85,k,pick(['#616470','#767284','#9a9292']));
        box(x,.016,z,k+1,.067,k+.47,'#d6ffff');
      }
    }
    for(let i=0;i<9;i++)box(0,1.09,7.88+i*.83,3.86,.28,.76,i%2?plank:'#e39852');
    for(const s of [-1,1])for(let j=0;j<4;j++) {
      box(s*1.77,-.17,8+j*2.11,.43,2.17,.46,wood);
      box(s*1.77,2,8+j*2.11,.5,.19,.51,theme.sand);
    }
    // Sailboat
    const boat=(x,y,z,w,h,d,c)=>box(9+x,y,10+z,w,h,d,c,'boat');
    boat(0,.03,0,4.97,.45,2.59,red);boat(0,.47,0,5.8,.59,2.95,white);
    boat(0,1.05,0,4.77,.13,2.45,wood);
    boat(0,1.18,0,.18,6.38,.18,black);
    for(let i=0;i<6;i++)boat(.33+i*.17,5.85-i*.77,0,.52+.34*i,.78,.22,i===4?red:white);
    for(let i=0;i<5;i++)boat(-.39-i*.18,5.38-i*.8,0,.55+.36*i,.82,.18,white);
    boat(.71,6.96,0,1.46,.65,.18,red);
    if(index>0)for(let j=0;j<72;j++){
      box(rand()*25-14,10+rand()*9,rand()*20-10,.32,.12,.26,
        index===1?pick(['#ff9722','#fa5622','#fadc36']):pick(['#ff9fc4','#fff1fb']),'petal');
    }
    return blocks;
  }
  return {themes,world,gesture,random};
})();
if(typeof module!=='undefined')module.exports=Isles;
