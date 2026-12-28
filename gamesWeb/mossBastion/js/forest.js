'use strict';
function forest(T,root,m,s){
 const {box,drum,stone,group,rand,beam,merge}=m;
 const {sin,cos,abs,floor,PI}=Math;
 const pick=a=>a[floor(rand()*a.length)];
 m.seed(521347+s.level*639);
 const season=s.season,winter=season===2,autumn=season===1;
 const lawn=[0x98ba49,0xc7a249,0xc7e2e8][season],light=[0xb9d757,0xe5ba5d,0xebf9ff][season],grass=[0x77a341,0x908939,0x92c0c9][season];
 const trees=[[0x26764d,0x30864a,0x559037,0x739d32,0x176641],[0xcc3b17,0xe17118,0xf2991c,0x9a401b,0x7b8e34],[0x196164,0x2a767f,0x446d86,0x225365]][season];
 const cream=0xffdb9a,grey=[0x827f75,0x636663,0x807773,0xaaa69c],dirt=[0xd0a062,0xd9ab69,0xe0b471,0xe7b969];
 const end=s.road.at(s.road.length),start=s.road.at(0),bridgeZ=s.road.at(s.road.length-3.1).z;
 const stream=z=>6.58+.8*sin((z-bridgeZ)*.49)-.057*(z-bridgeZ);
 const roadPoints=s.road.path.filter((_,i)=>i%4===0);
 function clearOfRoad(x,z,r){
  const limit=(.96+r)**2;
  for(const p of roadPoints)if((p.x-x)**2+(p.z-z)**2<=limit)return false;
  return true
 }
 const ground=group(root),foliage=group(root);
 function strip(rows,color){
  const v=[],colors=[];
  let prev;
  for(let row of rows){
   if(prev){
    const c=new T.Color(typeof color==='function'?color():color);
    for(const p of [prev[0],prev[1],row[0],row[0],prev[1],row[1]]){v.push(...p);colors.push(c.r,c.g,c.b)}
   }
   prev=row
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const mat=m.material.clone();mat.side=T.DoubleSide;
  const q=new T.Mesh(geo,mat);q.receiveShadow=true;root.add(q)
 }
 for(let sign of [-1,1]){
  const land=[],bank=[];
  for(let i=-17;i<=17;i+=.25){
   const x=stream(i)+sign*(.956+.091*sin(i*2));
   land.push([[sign*25,0,i],[x,0,i]]);
   bank.push([[x,0,i],[x,-.65,i]]);
   if(abs(i-bridgeZ)>1.24&&rand()<.73){
    const r=.2+rand()*.27;
    stone(ground,pick(grey),x,-.17,i,r,r*.97,r);
    if(rand()<.58)for(let j=0;j<3;j++)box(ground,grass,x+rand()*.132,.17,i+rand()*.14,.034,rand()*.56,.035).rotation.z=rand()*.57
   }
  }
  strip(land,lawn);strip(bank,0x875b3e)
 }
 box(ground,0x24a6bb,6,-.465,0,7,.12,40);
 const glints=group(root);
 for(let i=0;i<244;i++){
  const z=rand()*26-13;
  box(glints,pick([0xace6e8,0x59ebee,0x45cad0,0x1388a3]),stream(z)+rand()*1.48-.74,-.391,z,.041+.092*rand(),.01,.08+.38*rand())
 }
 merge(glints,false);
 const centerline=s.road.path;
 for(let layer=0;layer<3;layer++){
  const rows=[];
  for(let i=0;i<centerline.length;i++){
   const p=centerline[i],a=centerline[Math.max(0,i-1)],b=centerline[Math.min(centerline.length-1,i+1)];
   const ang=Math.atan2(b.z-a.z,b.x-a.x),r=[.933,.818,.716][layer]+rand()*.08,y=.012+layer*.016;
   rows.push([[-sin(ang)*r+p.x,y,p.z+cos(ang)*r],[sin(ang)*r+p.x,y,p.z-cos(ang)*r]])
  }
  strip(rows,[grass,0xb78d50,0xe5b87a][layer])
 }
 for(let j=0;j<1000;j++){
  const a=s.road.at(rand()*s.road.length);
  const b=(rand()-.5)*1.62,x=a.x+b*cos(a.dir),z=a.z-b*sin(a.dir);
  if(abs(x-stream(z))<1.4)continue;
  const size=rand()*.081+.016;
  box(ground,pick(dirt),x,.047,z,size*2.4,.021,size*1.63).rotation.y=rand()*PI
 }
 // Timber crossing and rope rails.
 for(let j=-6;j<=6;j++)box(ground,pick([0xae642d,0xbf7437,0xd28140]),6.64+j*.243,.133,bridgeZ,.229,.189,1.971+rand()*.11);
 for(const sign of [-1,1]){
  const z=bridgeZ+sign*.91;
  box(ground,0x6a4024,6.64,.025,z,3.36,.235,.181);
  for(let j=-1;j<=1;j++){
   const x=6.64+j*1.439;
   drum(ground,0x8d5029,x,.218,z,.119,.97,.106,7);drum(ground,0xf1bf75,x,.719,z,.114,.069,.114,7);
   if(j<1)beam(ground,0xffce8d,[x,.584,z],[x+1.437,.584,z],.046)
  }
 }
 m.fort(group(foliage,end.x+.411,0,end.z));m.portal(group(foliage,start.x-.21,0,start.z,-.97));
 for(const p of s.pads)m.base(group(ground,p.x,0,p.z));
 // The mill at the first bend of the forest road.
 const mill=s.map===0?{x:-9.43,z:4.13}:null;
 if(mill){
  const g=group(foliage,mill.x,0,mill.z,.41);
  drum(g,0x805a41,0,.18,0,1.07,.36,.91,10);
  drum(g,0xffe3ab,0,1.47,0,.89,2.38,.58,10);
  drum(g,0x77412c,0,2.54,0,.87,.17,.87,10);
  drum(g,0xd63f27,0,3.04,0,.918,.9,.1,10);
  drum(g,0xffb331,0,3.55,0,.084,.21,.072,8);
  for(let j=0;j<8;j++){
   const p=group(g,0,0,0,j*PI/4);
   box(p,0x886142,0,.98,.814,.077,1.41,.077).rotation.x=-.132;
   box(p,0x2c4654,.27,1.59,.67,.19,.41,.086).rotation.y=.38;
   if(j%2)box(p,0x88492f,.317,.667,.74,.422,.844,.112).rotation.y=.38
  }
  const wheel=group(g,0,2.16,1.04);
  wheel.rotation.z=.558;
  for(let j=0;j<4;j++){
   const p=group(wheel);p.rotation.z=j*PI/2;
   box(p,0x85462a,0,.933,0,.091,1.85,.081);
   box(p,0xfff1c5,.199,1.196,0,.351,1.26,.065);
   for(let k=0;k<5;k++)box(p,0xcc8a4c,.199,.55+k*.309,.048,.386,.039,.047)
  }
  stone(wheel,0xe5821e,0,0,0,.24,.24,.24)
 }
 function pine(g,x,z,h){
  const col=pick(trees);
  drum(g,0x764128,x,h*.23,z,h*.066,h*.46,h*.043,7);
  if(autumn&&rand()<.51){
   for(let j=0;j<4;j++)stone(g,col,x+h*.149*sin(j*1.8),h*(.54+j*.086),z+h*.14*cos(j*1.8),h*.262,h*.314,h*.269);
   return
  }
  for(let j=0;j<3;j++){
   const radius=h*(.30-j*.045),Y=h*(.435+.198*j);
   const c=new T.Color(col).multiplyScalar(.72+.32*j).getHex();
   drum(g,c,x,Y,z,radius,h*.425,.008,7);
   if(winter)drum(g,0xf7fdff,x,Y+.06*h,z,radius*.851,h*.335,.001,7)
  }
 }
 function allowed(x,z,r){
  return (!mill||Math.hypot(x-mill.x,z-mill.z)>1.67+r)&&abs(x-stream(z))>1.09+r*.5&&clearOfRoad(x,z,r)&&
   s.pads.every(p=>(p.x-x)**2+(p.z-z)**2>(1+r)**2)&&
   Math.hypot(x-end.x,z-end.z)>2+r&&Math.hypot(x-start.x,z-start.z)>1.57+r
 }
 for(let i=0;i<4800;i++){
  let x=rand()*29-14.5,z=rand()*21-10;
  if(!allowed(x,z,.04))continue;
  const col=pick([grass,grass,light,lawn]);
  if(i%4===0){
   const p=group(ground,x,0,z);
   for(let a=-1;a<=1;a++)box(p,col,.045*a,.059,0,.051,.11+rand()*.128,.034).rotation.z=-a*.56;
  }else box(ground,col,x,.003,z,.05+rand()*.24,.01,.065+rand()*.13).rotation.y=rand()*2;
  if(i%13===0)m.buds(ground,x,.127,z,4,.18,pick([0xffdb46,0xfff6c2,0xff6c4a,0xe690ea]))
 }
 const busy=[];
 for(let i=0;i<1600;i++){
  let x=rand()*38-19,z=rand()*25-13;
  const edge=Math.max(abs(x)-11.05,abs(z)-5.95);
  if(edge<0&&rand()>.09)continue;
  let h=edge>1.3?1.82+rand()*3.15:edge>=0?1.34+rand()*2.06:.74+rand()*1.22;
  if(z>2.9&&edge<1.3)h*=.71;
  const r=h*.252;
  if(!allowed(x,z,r+.23)||busy.some(a=>(x-a.x)**2+(z-a.z)**2<(r+a.r)**2))continue;
  busy.push({x,z,r});pine(foliage,x,z,h)
 }
 for(let i=0;i<640;i++){
  const x=rand()*30-15,z=rand()*24-11;
  const rad=rand()*.51+.15;
  if(!allowed(x,z,rad))continue;
  if(i%5===0){
   drum(foliage,cream,x,.13,z,.06,.28,.04,6);
   drum(foliage,0xde3527,x,.312,z,.19,.16,.095,8);
   m.buds(foliage,x,.35,z,3,.079,0xfffadd)
  }else{
   const col=i%3?pick(trees):pick(grey);
   stone(foliage,col,x,.051,z,rad,rad*.82,rad*.97);
   if(winter)stone(foliage,0xfbfcff,x,.34*rad,z,rad*.88,rad*.62,rad*.76)
  }
 }

 merge(ground,false);merge(foliage);
 return {glints,bridgeZ,stream}
}
