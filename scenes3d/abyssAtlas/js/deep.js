function goblet(p,r,detail=true){
  const moss=pick([0x6ca371,0x55937e,0x699862,0x859742]),bark=0x68865d;
  const profile=[[-9,.22],[-2,.145],[-.94,.156],[-.56,.24],[-.32,.56],[-.23,.88],[-.11,.99],[0,1],[.036,.965],[-.032,.92],[-.2,.89]];
  mesh.grid(detail?80:32,profile.length-1,(u,v,i,j)=>{
    let [y,d]=profile[j],a=u*TAU;
    const k=.015*cos(16*a)+.022*cos(a*6);
    mesh.vert(radial(p,r*(d+k),a,r*(y+(j>=6?.024*cos(6*a):0))),j===8?0xd6ed99:tint(j<4?bark:moss,.85+.19*cos(16*a)+v*.22),LEAF);
  });
  lathe(p,[[-r*.049,0],[-r*.049,r*.944]],0x55d4c4,50,WATER);
  if(!detail)return;
  for(let i=0;i<24;i++){
    let a=TAU*i/24;
    tube([radial(p,r*.165,a-.76,-r*2.42),radial(p,r*.18,a-.48,-r*.9),radial(p,r*.31,a-.21,-r*.52),radial(p,r*.87,a,-r*.235),radial(p,r,a,0)],[.13,.29,.36,.17,.046],0xa7b970,6,LEAF);
    let q=radial(p,r*.91,a,-.16*r);
    pole(q,plus(q,0,rand(-3,-.16)),.074,0x447251,.012);
    if(i%4===0){
      const b=radial(p,r*.963,a);
      bush(b,.46);
      flowers(b,.89,11);
    }
  }
  for(let i=0;i<2;i++){
    let a=rand(0,TAU);
    fall(radial(p,r*.994,a),a,rand(.46,1.54),rand(21,55));
  }
}
function cups(){
  cliff(86,-108,68,0x618e87,265,32,14);
  for(let i=0;i<70;i++){
    let p=polar(rand(43,83),rand(0,TAU),rand(-49,28));
    if(p.z>19&&p.y>-19)continue;
    goblet(p,rand(5,12),i%3===0);
  }
  for(let [x,y,z,r] of [[-17,4,-6,13],[17,-3,2,12],[10,9,-27,11],[-1,-14,11,8],[32,13,-14,7],[-30,-13,19,9],[-6,-25,-19,10]])goblet(V(x,y,z),r);
  const meadow=V(-11,-3,25);
  outcrop(meadow,10,41,0x5f8066,0x6f9c47,32);
  for(let i=0;i<300;i++)bush(radial(meadow,rand(0,9),rand(0,TAU)),rand(.24,.67));
  flowers(plus(meadow,0,.36),8.86,850);
  mist(57,51,-16,7,48,7,.54);mist(23,48,16,5,39,6,.43);
  birds(10,40,7,1.24);
}
function iceShelf(p,r){
  const n=15,dr=Array.from({length:n},()=>rand(.6,1.18));
  mesh.grid(n,4,(u,v,i,j)=>{
    mesh.vert(radial(p,r*dr[i]*[.32,1,.96,.82,0][j],TAU*u,[-r*1.34,-.55,-.086,0,.16][j]),[0x152133,0x21354c,0x8eb5c7,0xeaf8ff,0xf2fcff][j],ICE);
  });
}
function sea(){
  cliff(85,-30,72,0x455067,234,37,13);
  // Water plunges into a separate sink beyond the ritual platform.
  const sink=V(-32,-3.05,-28);
  lathe(sink,[[0,12],[0,171]],0x23496a,120,WATER);
  lathe(sink,[[-81,10],[-1,11.5],[.08,12]],0x81c0dc,120,FALL);
  for(let i=0;i<57;i++){
    let a=i*TAU/57;
    fall(radial(sink,12,a),a+PI,.82,53);
  }
  ring(sink,12,.21,0xdbf8ff,LIGHT,98);
  for(let i=0;i<180;i++){
    let d=rand(32,87),a=rand(0,TAU),p=polar(d,a,d>56?rand(-3,2):rand(-3,-2.4));
    if(p.distanceTo(sink)<18)continue;
    iceShelf(p,d>56?rand(3,14):rand(.35,3.5));
    if(d>57){
      let h=rand(6,32);
      for(let j=0;j<4;j++){
        let q=radial(p,rand(0,6),rand(0,TAU));
        pole(q,plus(q,rand(-5,5),rand(.35,1)*h,rand(-5,5)),rand(1.5,4.5),0x97bac9,.15,6,ICE);
      }
    }
  }
  // The upper mass, suspended sea and annular city share a vertical light shaft.
  const alloy=0x888799,plum=0x49415e,ceramic=0xbdbed1;
  lathe(V(),[[-5,27],[-2.9,28],[.35,27.5],[.44,26.5],[-1,26],[-1,9],[-1.6,9],[-1.6,0]],alloy,164);
  ring(V(0,.4,0),27,.16,ceramic,0,132);
  for(let i=0;i<160;i++){
    let a=i*TAU/160;
    box(polar(27.87,a,-1.77),.19,.32,.14,plum,a);
    if(i%8===0)box(polar(27.7,a,-1.62),1.3,2.34,.68,alloy,a);
  }
  for(let j=0;j<9;j++){
    let r=10.4+j*1.8,count=48+j*8;
    for(let i=0;i<count;i++){
      let a=TAU*i/count;
      if(abs(sin(4*a))<.15||rand()<.12)continue;
      const h=rand(.39,2.1)*(j>5?1.4:1),q=polar(r,a,h/2-1);
      box(q,rand(.7,1.35),h,1.45,pick([0x9591ad,0xb5abc5,0x76768b,0xccc3d5]),a);
      if(i%3===0)box(plus(q,0,h*.51),.71,.46,.6,alloy,a);
      if(i%5===0)box(radial(q,.73,a+PI),.25,.21,.08,0xe2d8ff,a,LIGHT);
    }
  }
  for(let i=0;i<8;i++){
    let a=i*TAU/8;
    box(polar(22,a,-.37),3.33,1.8,9,ceramic,a);
    if(i%2===0)box(polar(41,a,-1.2),3,1.2,29,alloy,a);
    for(let s of [-1,1]){
      const f=at(polar(14,a),a);
      pole(f(s*.73,0,-4),f(s*.73,0,4),.17,alloy);
    }
  }
  lathe(V(),[[-2.1,1.8],[-1.55,4],[-1.42,8.9]],0x765eb3,84,WATER);
  ring(V(0,-.32,0),5.8,.22,ceramic,0,100);
  box(V(0,-.29,7.43),1.28,.25,5.1,ceramic);
  drum(V(0,-.37,5.8),.26,1.21,1.21,ceramic,32);
  ell(V(0,-.4,0),2.23,2.63,2.23,0xd1d6e1,36);
  for(let [z,r,col] of [[1.87,1.34,plum],[2.04,1.12,0xb66755],[2.29,.74,alloy],[2.47,.54,0x386a80]]){
    arc(V(0,-.16,z),r,.17,col);
  }
  ell(V(0,-.16,2.43),.54,.54,.28,0x5acbd0,18,LIGHT);
  for(let i=0;i<10;i++){
    let a=i*TAU/10;
    const pts=[];
    for(let j=0;j<=12;j++){
      let u=j*PI/24;
      pts.push(polar(2.24*cos(u),a+.05*sin(4*u),-.4+2.64*sin(u)));
    }
    tube(pts,.034,plum,4);
  }
  lathe(V(),[[3.55,0],[3.55,1.17],[3.84,1.29],[3.93,.93],[4.22,.75],[4.53,0]],ceramic,32);
  drum(V(0,4,0),36,.38,.57,0xf7edff,32,LIGHT);
  lathe(V(),[[26,0,0x8c7aaa],[26,28,0x55516a],[26.4,29,0x9684d2],[30,29,0x4a3c6a],[36,28,0x211c3d],[36,0,plum]],plum,132);
  ring(V(0,26.15,0),28.6,.16,0xd09eff,LIGHT,136);
  for(let i=0;i<44;i++){
    let a=TAU*i/44;
    if(cos(a)>.45)continue;
    let q=polar(27,a,26);
    pole(q,plus(q,0,-27),rand(.018,.12),0xad8cd8,.035,5,LIGHT);
  }
  mist(32,58,.6,2,31,5,.32);mist(23,69,23,5,49,8,.19);
}
function spire(p,r,h){
  let c=pick([0xcc7e3a,0xe8ae57,0xb36833,0xebac5e]);
  lathe(p,[[-47,r*1.17],[-5,r],[1,r*.85],[h*.48,r*.71],[h*.84,r*.65],[h*.97,r*.34],[h,0]],c,12,ROCK);
  for(let i=0;i<7;i++){
    let a=TAU*i/7;
    const root=radial(p,r*1.53,a,-4);
    tube([root,radial(p,r*.94,a+.15,h*.23),radial(p,r*.81,a+.27,h*.56),radial(p,r*.42,a+.35,h*.9),radial(p,r*.32,a+.44,h*rand(1,1.32))],[r*.45,r*.26,r*.16,r*.13,.014],0xf8cc76,7,ROCK);
    for(let j=0;j<3;j++){
      const q=radial(p,r*(.858-j*.084),a+.56,j*h*.232+h*.16),s=r*.21;
      const f=at(q,a);
      for(let t=0;t<12;t++){
        const pt=k=>f(s*cos(TAU*k/12),h*.087*sin(TAU*k/12),.13);
        mesh.face([f(0,0,.13),pt(t),pt(t+1)],0x622f23);
      }
    }
  }
}
function capital(){
  cliff(93,-112,68,0xc9853c,182,34,16);
  for(let i=0;i<106;i++){
    let a=TAU*(i*.618%1),p=polar(rand(39,86),a,rand(-38,-11));
    if(p.z>17&&p.y>-27)continue;
    spire(p,rand(2,7),rand(11,p.z>12?30:67));
  }
  for(let [x,y,z,r,h] of [[-24,-13,-9,7,39],[14,-18,-20,9,49],[-4,-21,-27,5,28],[29,-17,5,5,30],[-18,-24,20,4,24]])spire(V(x,y,z),r,h);
  for(let [x,y,z,r,a] of [[-16,8,-22,17,-.4],[28,6,-29,21,.8],[-32,-6,8,17,1.4]]){
    let q=V(x,y,z);
    arc(q,r,2.6,0xc48c54,a,0,TAU,ROCK,1.24);
    arc(q,r-2,.41,0xffdd8b,a,0,TAU,ROCK,1.24);
    for(let i=0;i<25;i++){
      let t=TAU*i/25,p=radial(q,r*cos(t),a+PI/2,r*1.24*sin(t));
      drum(p,rand(1.3,6),1.1,.21,0xa46843,7,ROCK);
    }
  }
  for(let j=0;j<3;j++)for(let i=-4;i<=4;i++){
    let p=V(11*i-6,-12-j*6,5-j*15);
    arc(p,5.5,.88,0xf3bf67,0,0,PI,ROCK,1.64);
    box(plus(p,0,9.54),11.1,1.23,3.5,0xca803e);
    pole(plus(p,5.5,-48),plus(p,5.5,9),2.4,0xc57a3a,.96,10,ROCK);
    for(let j=0;j<9;j++)for(let s of [-1,1]){
      let q=plus(p,j*1.22-5,10.12,1.41*s);
      pole(q,plus(q,0,rand(.3,1.58)),.15,0x814a2b);
      if(j%3===0)bush(q,rand(.52,1.18),pick([0x874631,0xae652d,0x6c7135]));
    }
  }
  // Iruburu, an organic wall around a compact hillside settlement.
  const p=V(-4,-2,-3);
  outcrop(p,11,43,0xb46531,0xc9954b);
  for(let i=0;i<30;i++){
    let a=TAU*i/30,q=radial(p,9,a);
    if(cos(a)>.8)continue;
    const h=8-5*cos(a)+rand(-1,2);
    tube([plus(q,0,-6),q,radial(q,1,a,h*.59),radial(q,4,a+PI,h)],[2,1.7,1.28,.046],0xebaf66,8,ROCK);
  }
  for(let i=0;i<18;i++){
    let q=radial(p,rand(2,7),i*2.4),h=rand(2,6);
    drum(q,h,1.45,1.16,0x965237,10);ell(plus(q,0,h),1.63,1.11,1.63,0x775139,10);
    for(let a of [0,1,2,4,5])box(radial(q,1.26,a,h-.82),.47,.8,.25,0xffc964,a,LIGHT);
  }
  arc(plus(p,0,0,8.4),2.87,.76,0xffd181,0,0,PI,ROCK,1.8);
  birds(17,39,9,1.45,0x944824);
  mist(45,58,-12,8,31,8,.55);mist(30,54,18,10,37,6,.43);
}
function vortex(){
  cliff(66,-152,56,0x633a50,234,52,13);
  for(let j=0;j<8;j++){
    let a=j*TAU/8;
    const path=[],radii=[];
    for(let i=0;i<150;i++){
      const v=i/149,b=a+v*TAU*1.62,y=29-151*v,r=54-v*44+sin(v*48)*2;
      const p=polar(r,b,y);
      path.push(p);radii.push(7.1-5*v+cos(i*.89));
      if(i%4)continue;
      let q=polar(r*.71,b+.28,y-14);
      const scroll=radial(p,6.55-5*v,b+PI);
      let strand=[];
      for(let j=0;j<53;j++){
        let t=j*.29,sz=(.09+t*.19)*(1-v*.62);
        strand.push(radial(scroll,sz*cos(t),b+PI/2,sz*sin(t)));
      }
      tube(strand,.125,0xffbe8b,5);
      tube([p,polar(r*.76,b+.09,y-2),q,polar(r*.56,b+.47,y-19)],[3.7,2.42,1,.03],pick([0xbc7d76,0x9c6271,0xa36870]),9,ROCK);
      let center=radial(p,6-v*4,b+PI);
      ell(center,1.25,.89,1.25,0x522336,10);
      ell(radial(center,.87,b+PI),.68,.57,.68,pick([0xff8660,0xffb370,0xe65f54]),10,LIGHT);
    }
    tube(path,radii,j%2===0?0x814257:0x67354f,16,ROCK);
  }
  for(let i=0;i<3;i++){
    const y=-14-i*16,r=23-i*3,a=TAU*i/3;
    const pts=[];
    for(let j=0;j<=90;j++){
      let t=TAU*j/90;
      let q=polar(r,t,y+sin(t+a)*r*.43);
      pts.push(q);
      if(j%2===0)pole(q,radial(q,1.2,t),.16,0xffce79,.12,5,LIGHT);
    }
    tube(pts,.88,0xb48262,10);tube(pts.map(p=>plus(p,0,.84)),.11,0xffb474,6,LIGHT);
  }
  mist(54,26,-39,12,35,12,.61);
  mist(29,38,-5,16,29,7,.41);
}

function lastCamp(){
  const sandstone=0xa36647,top=0xd49b61;
  cliff(69,-102,76,sandstone,228,32,11);
  for(let i=0;i<98;i++){
    let a=rand(0,TAU),p=polar(rand(44,64),a,rand(-34,41));
    if(p.z>10&&abs(p.x)<34)continue;
    outcrop(p,rand(6,14),89,tint(sandstone,rand(.62,1.3)),top);
  }
  // A winding ledge on the rim of an open shaft
  const ledge=a=>polar(32+sin(4*a)*3,a,-9+cos(a*2)*3);
  mesh.grid(122,6,(u,v,i,j)=>{
    const a=TAU*u,p=ledge(a);
    let d=[-3,-4,-4,-2,8,16,16][j];
    mesh.vert(radial(p,d+rand(-1,1),a,[-62,-19,-4,0,.76,2,-52][j]),j===3||j===4?top:sandstone,ROCK);
  });
  const p=V(-14,0,0);
  outcrop(p,12,62,sandstone,top,28);
  outcrop(V(-24,31,-15),10,95,sandstone,top);
  outcrop(V(-24,29,11),11,92,sandstone,top);
  for(let i=0;i<24;i++){
    let a=rand(-1.3,1.7),q=radial(V(-26,27,0),rand(3,14),a);
    ell(q,9,5,8,0x9a5b41,9,ROCK,.25);
  }
  for(let i=0;i<90;i++){
    let a=rand(0,TAU),q=radial(p,rand(9,11),a);
    if(sin(a)>.4)continue;
    bush(q,rand(.46,1.58),pick([0x6d613c,0xb8933f,0x994527]));
  }
  for(let [x,z,r] of [[-16,-3,4],[-18,4,2.65],[-10,-6,2.2]]){
    let q=V(x,0,z);
    ell(q,r,1.18*r,r,0x6f4931,18);
    for(let j=0;j<12;j++){
      let a=TAU*j/12;
      tube([radial(q,r,a),radial(q,r*.79,a,r*.8),radial(q,r*.47,a,r*1.14),plus(q,0,r*1.26)],.13,0x38292a);
      pole(radial(q,r*1.48,a),radial(q,r*.87,a,r*.7),.042,0x493b34);
    }
    box(plus(q,0,1,r),1.9,2,.15,0x251f23);
    arc(plus(q,0,2,r),1,.11,0xc2945b,0,0,PI);
    ell(plus(q,0,1.55,r+.13),.44,.7,.1,0xffad56,8,LIGHT);
  }
  const fire=V(-9,0,1);
  for(let i=0;i<12;i++){
    let a=TAU*i/12;
    ell(radial(fire,1.18,a),.38,.28,.34,0x63554c,8,ROCK,.16);
    let q=radial(fire,.46,a);
    pole(q,plus(q,.33,rand(.65,1.62)),.35,0xff7824,.016,6,LIGHT);
    box(radial(p,6.9,a,.44),1,.92,.84,0x835032,a);
  }
  pole(plus(fire,-1),plus(fire,0,2.66),.087,0x443326);
  pole(plus(fire,1),plus(fire,0,2.66),.087,0x443326);
  ell(plus(fire,0,1.51),.67,.45,.67,0x2a2521,10);
  bridge(V(-10,0,-9),V(-6,-6,-30),1.4,2.6);
  for(let i=0;i<8;i++){
    let a=TAU*i/8;
    const pts=[];
    for(let k=0;k<=42;k++)pts.push(polar(29-k*.42,a+k*.061,-18-k*.91));
    tube(pts,3,0xa16f56,11,ROCK);
  }
  mist(36,27,-23,4,25,6,.43);mist(22,55,12,6,35,7,.4);
}
