// Botanical meshes. Folded leaf blades, woody ribs and fern pinnae follow a curved midrib.
function blade(p,a,length,width,up,c,detail=false){
  const f=at(p,a),curl=rand(.12,.47);
  function point(u,v){
    const w=pow(max(0,sin(PI*v)),.72)*width;
    return f(w*u+.085*length*v*v,up*v+sin(v*PI)*length*curl-abs(u)*w*.43,length*v);
  }
  mesh.grid(detail?6:2,detail?14:5,(u,v)=>{
    const k=2*u-1,q=point(k,v);
    mesh.vert(q,tint(c,.56+.49*v+.19*(1-abs(k))+.044*sin(v*41)),LEAF);
  },false);
  if(!detail)return;
  const pts=Array.from({length:15},(_,j)=>point(0,j/14));
  tube(pts,Array.from({length:15},(_,j)=>length*(.015-.00092*j)),tint(c,1.26),5,LEAF);
  for(let j=1;j<12;j++)for(let s of [-1,1]){
    let v=j/14;
    tube([point(0,v),point(.55*s,v+.061),point(s,v+.126)],[width*.022,width*.014,.001],tint(c,1.25),4,LEAF);
  }
}
function fan(p,r,detail=false){
  const c=pick([0x488c48,0x409262,0x87a534,0x3f7446,0x81a845,0x69a945]);
  for(let j=0;j<9;j++)blade(p,2.4*j,r*(1-j*.066),r*.132,r*(j*.17-.3),tint(c,.68+j*.065),detail);
}
function fern(p,a,s,c){
  const f=at(p,a),pts=[];
  for(let j=0;j<=15;j++){
    const t=j/15,q=f(0,s*(sin(2.41*t)*.63+t*.17),t*s);
    pts.push(q);
    if(j===0)continue;
    for(let sign of [-1,1]){
      const w=s*(.27-.22*t)*(j===1?.63:1);
      const mid=radial(q,w*.6,a+sign,.15*w);
      mesh.face([q,radial(mid,w*.25,a),radial(q,w,a+sign*1.1,-w*.13),radial(mid,-w*.25,a)],tint(c,.7+.48*t),LEAF);
    }
  }
  tube(pts,s*.009,0x93aa54,4,LEAF);
}
function moss(p,r,c=0x47733c,n=70){
  for(let j=0;j<n;j++){
    let q=radial(p,sqrt(rand())*r,rand(0,TAU),rand(-.07,.07)),h=rand(.18,.66);
    for(let i=0;i<11;i++){
      const a=i*2.4,q1=radial(q,h*.32,a),q2=radial(q1,h*.26,a+.8,h*rand(.3,1.4));
      mesh.face([q1,radial(q1,.08,a+1.58),q2],tint(c,rand(.66,1.55)),LEAF);
    }
  }
}
function trunk(p,h,r){
  const center=t=>plus(p,r*sin(t*5),t*h,r*.62*sin(t*7));
  const profile=t=>r*(.86-.43*t+.85*Math.exp(-17*t));
  mesh.grid(48,26,(u,v)=>{
    let a=u*TAU+.46*sin(v*4),w=.062*sin(12*u*TAU)+.044*sin(7*a)+rand(-.014,.014);
    mesh.vert(radial(center(v),profile(v)*(1+w),a),tint(0x695038,rand(.82,1.2)+w*2),ROCK);
  });
  for(let j=0;j<9;j++){
    const a=j*TAU/9;
    tube([center(.28),radial(center(.14),r*.85,a+.24),radial(p,r*1.54,a),radial(p,r*2.8,a-.26),radial(p,r*3.8,a,0)],[r*.51,r*.38,r*.45,r*.18,.03],0x544431,9,ROCK);
    let q=radial(center(.78),r*3.2,a,r*2);
    tube([center(.56),radial(center(.68),r,a),q,radial(q,r*2,a+.4,r*2)],[r*.56,r*.38,r*.24,.03],0x52422e,10,ROCK);
    for(let i=0;i<8;i++)bush(radial(q,r*rand(.3,2.3),i*2.4,rand(-.1,1.6)*r),r*rand(.86,1.86));
    if(j%2){
      const vine=[];
      for(let k=0;k<=26;k++)vine.push(radial(center(k/39),profile(k/39)*1.02,a+k*.13));
      tube(vine,.14,0x47502d,6);
      for(let pt of vine)blade(pt,a+rand(-.8,.8),.69,.22,-.28,0x627d34);
    }
  }
}
function meadowGround(y,c,range=65){
 mesh.grid(106,106,(u,v)=>{
   const x=(u-.5)*2*range,z=(v-.5)*2*range;
   mesh.vert(V(x,y+.25*cos(x)*sin(z*.75)+.63*sin(z*.21)*sin(x*.52)+rand(-.15,.15),z),tint(c,rand(.78,1.1)),LEAF);
 },false);
}
function canopy(){
  cliff(72,-52,101,0x71836a,261,29,12);
  meadowGround(-1.42,0x427742);
  for(let i=0;i<32;i++){
    const p=polar(rand(28,59),i*2.4,-2);
    trunk(p,rand(37,71),rand(1.46,4.1));
  }
  for(let p of [V(-12,-2,-4),V(13,-2,-12),V(8,-2,6),V(-8,-2,13)])trunk(p,41,2.82);
  for(let i=0;i<90;i++){
    let p=polar(rand(7,40),i*2.4,-1.41);
    if(p.z>0&&abs(p.x)<5)continue;
    fan(p,rand(2,7),i%13===0);
  }
  for(let i=0;i<210;i++){
    const p=V(rand(-20,20),-1.42,rand(-16,24));
    if(abs(p.x)<2)continue;
    bush(p,rand(.48,1.5),pick(foliage),.72);fern(plus(p,0,.67),rand(0,TAU),rand(1.1,3.1),pick(foliage));
  }
  for(let x of [-1,1]){
    let q=V(4.8*x,-1,11);
    fan(q,4.7,true);moss(q,6,0x6ab855,410);
    fan(V(5.6*x,-1,1),5.4,true);
    fern(V(3*x,-1,9),.9*x,3,0x77b94c);
  }
  for(let j=0;j<20;j++){
    let q=V(rand(-29,29),rand(9,20),rand(-23,21));
    tube([plus(q,1.6,27),q,plus(q,-.4,-5),plus(q,0,-8)],[.16,.091,.051,.008],0x3a5b36);
  }
  mist(42,38,5,4,26,8,.36);mist(31,39,25,5,36,9,.46);
  birds(9,29,23,1.75,0xfef2da);
}
function refuge(){
  meadowGround(-1.66,0x36703a);
  for(let i=0;i<24;i++){
    let p=polar(rand(21,34),i*2.4,-2.8);
    trunk(p,rand(21,36),rand(1.8,4.2));
  }
  const base=V(0,0,-4),center=plus(base,0,5.71),bark=0x573720;
  ell(center,5.2,5.16,5,0x4c853b,56,LEAF,.022);
  for(let j=0;j<380;j++){
    let a=j*2.39996,t=Math.asin(j/190-1);
    const p=radial(center,4.94*cos(t),a,5*sin(t));
    if(p.z>-.8&&p.y<7)continue;
    bush(p,rand(.25,.89),pick([0x367243,0x3b773b,0x649a41,0x2b6444]));
  }
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    pole(radial(base,3.65,a,-1.83),radial(base,2.57,a,2.8),.16,bark,.27,9);
    if(i%2)fern(radial(center,4.9,a,1.8),a,1.2,0x5c9238);
  }
  function portal(p,r,h){
    ell(p,r,h,.24,0x17251b,23);
    arc(p,r,.12,bark,0,0,TAU,0,h/r);
    arc(p,r+.13,.078,0x9c8050,0,0,TAU,0,h/r);
    for(let i=0;i<13;i++){
      const t=i*TAU/13;
      ell(plus(p,(r+.21)*cos(t),(h+.21)*sin(t)),.136,.17,.11,0x775431);
    }
    if(h<1){
      box(plus(p,0,0,.24),.074,2*h,.091,0x8c6c3c);
      box(plus(p,0,0,.23),2*r,.1,.09,0x987748);
    }
  }
  portal(V(0,3.48,.73),.84,1.27);
  portal(V(-2,6.78,.8),.61,.68);portal(V(2.66,5.91,.4),.58,.66);
  for(let j=0;j<15;j++){
    let p=V(0,2.54-j*.266,1.18+j*.39);
    box(p,1.78,.15,.48,tint(0x986f43,rand(.78,1.2)));
    for(let s of [-1,1])box(plus(p,s*.74,.084),.055,.035,.055,0x483420);
  }
  for(let s of [-1,1]){
    pole(V(.69*s,2.5,1),V(.69*s,-1.58,7.04),.11,bark);
    for(let j=0;j<36;j++){
      let p=V(s*rand(2.1,17),-1.57,rand(-10,17));
      bush(p,rand(.8,2.9),0x368444);fan(p,rand(1,3.4));
      fern(plus(p,0,.55),rand(0,TAU),rand(1.3,3.5),0x73a948);
    }
    trunk(V(10*s,-2,11),32,2.51);
    moss(V(6*s,-1,7),7.2,0x4f9645,750);
  }
  mist(54,26,4,6,26,14,.43);
}
function spiralGarden(){
  cliff(78,-112,64,0x72536b);
  for(let i=0;i<56;i++){
    let a=i*2.4,p=polar(rand(37,63),a,rand(-35,17));
    if(p.z>25&&p.y>0)continue;
    ell(p,rand(8,19),rand(10,19),14,pick([0x694461,0xbf826c,0xa4787a]),26,ROCK,.12);
  }
  // Wet, billowing ledges and coiled seams. No mechanical rings in the upper reach.
  function fold(p,r,a,drop){
    const f=at(p,a),pts=[],widths=[];
    for(let i=0;i<=86;i++){
      let t=i/86,theta=t*TAU*1.25-PI*.5,rad=r*(1-.88*t);
      pts.push(f(rad*cos(theta),rad*sin(theta)+drop*t,3*t));
      widths.push(r*(.22-.19*t));
    }
    tube(pts,widths,0x986578,23,ROCK);
    for(let s of [-1,0,1]){
      const line=pts.map((q,i)=>radial(q,widths[i]*.946,a+s*.37));
      tube(line,widths.map(w=>w*.062),s===0?0xf3bf91:0xe49f83,6);
    }
  }
  for(let j=0;j<11;j++){
    let f=at(V(rand(-3,3),rand(-12,23),-17-j*3),rand(-.51,.54));
    const pts=[],ws=[];
    for(let k=0;k<=56;k++){
      let t=k/56;
      pts.push(f(107*t-55,8*sin(t*6+j)+5*cos(t*3+j),sin(t*10)*3));
      ws.push(2.67+sin(t*9+j)*1.07);
    }
    tube(pts,ws,pick([0xb98583,0x735474,0x966176]),19,ROCK);
    fold(pts[10+j*3],rand(5,12),0,5);
  }
  for(let s of [-1,1]){
    for(let j=0;j<9;j++){
      let p=V(s*rand(10,21),rand(-6,-2),j*4-17);
      ell(p,9,5,10,0x946173,30,ROCK,.037);
      fold(plus(p,-6*s,1,1),rand(1.6,4.4),-.63*s,1);
    }
    for(let j=0;j<67;j++){
      const p=V(s*rand(6,19),rand(-2,.4),rand(-14,17));
      const q=plus(p,rand(-.7,.7),rand(1,5),.2);
      tube([p,plus(p,.27,1),plus(q,.15,-.55),q],[.064,.055,.034,.022],0x513747,7);
      let r=rand(.16,.41);
      ell(q,r,r*.9,r,0xffc595,14,ICE);ell(plus(q,0,r*.49,r*.66),r*.3,r*.19,r*.21,0xfffdef,8,LIGHT);
      fern(p,rand(0,TAU),1.57,0xc08b8f);
    }
  }
  for(let i=0;i<7;i++)ell(V(-1,-4,i*4-4),4,2,5,0x9d7588,28,ROCK,.052);
  mist(46,31,5,9,32,15,.56);mist(34,19,-2,4,15,5,.32);
}
function iceSea(){
  cliff(96,-112,54,0x344b67,287,39,12);
  const sea=V(0,-4,0);
  lathe(sea,[[0,20],[0,106]],0x426087,198,WATER);
  lathe(sea,[[-86,15],[-3,18],[0,20]],0x92b7d6,114,FALL);
  for(let i=0;i<78;i++)fall(polar(20,i*TAU/78,-4),i*TAU/78+PI,rand(.64,2.4),81);
  for(let i=0;i<261;i++){
    const a=rand(0,TAU),r=rand(24,91);
    const p=polar(r,a,r>49?rand(-4,1):rand(-4,-3.4));
    iceShelf(p,r>49?rand(6,19):rand(.2,3.1));
    if(r>61&&cos(a)<.57){
      for(let j=0;j<12;j++){
        let q=radial(p,rand(0,11),j*2.4);
        ell(q,3,rand(2,13),2.3,0x99b4ce,10,ICE,.26);
      }
    }
  }
  mist(53,51,-1,2,33,7,.42);mist(27,19,-22,13,29,16,.61);
}

function windward(){
 cliff(66,-122,73,0x577358);
 for(let i=0;i<70;i++){
   let p=polar(rand(26,62),i*2.4,rand(-50,22));
   if(p.z>13&&abs(p.x)<24)continue;
   outcrop(p,rand(5,16),87,0x766c55,0x779540,21);
   for(let j=0;j<9;j++)bush(radial(p,5,j*2.4),rand(1,3));
 }
 for(let [x,y,z,s] of [[-8,1,-3,1.7],[13,-5,-16,1.48],[-19,6,-24,1.29]]){
   const p=V(x,y,z);
   outcrop(p,9,97,0x847358,0x6d983f,25);
   mill(p,s);
   for(let i=0;i<78;i++){
     const q=radial(p,rand(3.5,8),i*2.4);
     fan(q,rand(.36,1.26));fern(q,i,rand(.64,1.5),pick(foliage));
   }
   flowers(p,7,212);
   for(let i=0;i<9;i++)ring(plus(p,0,s*.52*i),s*(2-i*.065),.067,0x846f4d);
   for(let j=0;j<8;j++){
     let q=radial(p,s*1.76,j*PI/4,2*s);
     box(q,s*.57,s*1.14,.21,0x463b2e,j*PI/4);
   }
 }
 bridge(V(-2,1.15,-7),V(9,-4.7,-12),2.6,1.8);
 birds(27,34,9,1.38);mist(59,38,-17,12,32,12,.55);
}
function burial(){
 cliff(65,-50,74,0x8d7b66);
 meadowGround(-1.2,0x618238);
 for(let i=0;i<28;i++)trunk(polar(rand(35,51),i*2.4,-3),rand(20,42),rand(1.2,3.4));
 const c=0xac9771;
 for(let j=0;j<19;j++){
   const n=35,r=8-.15*j;
   for(let i=0;i<n;i++){
     let a=(i+j%2*.5)*TAU/n,y=j*1.16;
     if(cos(a)>.91&&y<6||j>12+3*sin(a*4)+2*sin(a))continue;
     box(polar(r,a,y),TAU*r/n*.98,1.13,1.4,tint(c,rand(.69,1.11)),a);
     if(j>9&&rand()<.32)bush(polar(r+.72,a,y+.43),rand(.4,1.46));
   }
 }
 arc(V(0,4,7.8),3.51,.56,0x796650,0,0,PI,ROCK,1);
 for(let s of [-1,1])for(let i=0;i<7;i++)box(V(s*3.46,.73*i,7.8),1.16,.7,1.52,0x978360);
 for(let j=0;j<17;j++){
    let a=j*.27+1.14,p=polar(5.85,a,.3);
    box(p,1.36,2.09,1.43,0x6d6045,a);
    const q=plus(p,0,1.92);
    ell(q,.39,.49,.38,0xe0cfac,14);
    for(let s of [-1,1]){
      let f=at(q,a);
      ell(f(.14*s,0,-.345),.095,.118,.08,0x35271f);
      tube([f(.36*s,-.5,0),f(.45*s,-1,-.26),f(0,-.61,-.55)],.076,0xd6bd95,7);
    }
 }
 for(let i=0;i<54;i++){
   let q=polar(rand(9,19),i*2.4,-1.3);
   if(q.z>0&&abs(q.x)<2)continue;
   fan(q,rand(1.35,3.3),i%7===1);moss(q,2);
 }
 flowers(V(0,-1,8),8,180);
 mist(45,39,8,4,30,13,.42);
}
function tunnel(){
 const mid=t=>V(3.6*sin(t*5),-6*t+sin(7*t),16-74*t);
 mesh.grid(108,204,(u,t)=>{
   let a=TAU*u,r=(5.1+.8*sin(19*t)+.43*sin(7*a+t*20)+.65*sin(4*a+7*t)+rand(-.12,.12));
   const q=plus(mid(t),r*cos(a),r*.72*sin(a),0);
   mesh.vert(q,tint(sin(a)<-.4?0x507668:0xa97656,rand(.76,1.12)),ROCK);
 });
 for(let i=0;i<94;i++){
   const t=rand(),p=mid(t),x=pick([-1,1]);
   const b=plus(p,x*3.93,-2.3);
   for(let j=0;j<7;j++){
     let q=plus(b,rand(-.54,.54),rand(.1,1.1),rand(-.47,.47)),r=rand(.07,.42);
     pole(plus(q,0,-1.8),q,.08,0xb29862,.025);
     ell(q,r,r*.65,r,rand()<.33?0x94e2d2:0xd8a552,9,LIGHT);
   }
   if(i%3===0){
     let q=plus(p,x*2,3.24);
     tube([q,plus(q,.12,-1),plus(q,.22,rand(-2.96,-1.61))],[.48,.19,.005],0x76462f,9,ROCK);
   }
 }
 for(let i=0;i<14;i++){
   let p=mid(i/14);
   const pts=[];
   for(let j=0;j<37;j++){
     let a=TAU*j/36;
     pts.push(plus(p,4.93*cos(a),3.71*sin(a),.82*sin(4*a+i)));
   }
   tube(pts,.51,0x79523d,10,ROCK);
 }
 mist(24,26,-3,4,21,10,.33);
}
function flowerGarden(){
 cliff(88,-112,74,0x588d8d,224,37,11);
 for(let j=0;j<27;j++){
   const p=polar(rand(34,77),j*2.4,rand(-20,25));
   if(p.z>0&&abs(p.x)<32)continue;
   goblet(p,rand(8,17),j%6===0);
 }
 const y=(x,z)=>.83*sin(.21*x)+.83*cos(.22*z)+.03*x;
 mesh.grid(128,128,(u,v)=>{
   const x=67*(u-.5),z=67*(v-.5);
   mesh.vert(V(x,y(x,z),z),tint(0x64a84b,rand(.72,1.32)),LEAF);
 },false);
 for(let i=0;i<3700;i++){
    let x=rand(-31,31),z=rand(-27,24),p=V(x,y(x,z),z);
    let r=rand(.8,1.7);
    instance('bloom',p,rand(0,TAU),V(r,r,r),near=>{
      for(let j=0;j<6;j++)blade(V(),j*TAU/6,.36,.09,.19,0x4a934c);
      let q=V(0,.38,0);
      pole(V(),q,.015,0x3c773e);
      for(let j=0;j<5;j++){
        const a=j*TAU/5;
        mesh.grid(near?4:2,near?6:3,(u,v)=>{
           const p=radial(q,v*.27,a,v*v*.093+.038*sin(PI*v));
           mesh.vert(radial(p,.104*sin(PI*v)*(u*2-1),a+PI/2,.037*abs(u-.5)),blend(0xcbbbd3,0xfffdf6,sqrt(v)),LIGHT);
        },false);
      }
      ell(q,.055,.052,.055,0xf6dc91,7,LIGHT);
    });
 }
 mist(57,47,5,8,38,14,.56);
}

function market(){
  const wood=0x6a3d29,brass=0xe5b660;
  const dyes=[0xab4843,0x518378,0xc7844f,0x693445,0x456871];
  cliff(36,-34,46,0x8b4949,220,29,8);
  for(let k=0;k<440;k++){
    const q=polar(rand(0,35),k*2.4,-2);
    ell(q,rand(1,3),1,rand(1,3),pick([0x9c6d68,0x995358,0xca7864,0xac6a44]),11,ROCK,.14);
  }
  drum(V(0,-2.5,0),1.33,42,42,0xc49078,64);
  for(let k=0;k<24;k++){
    const a=TAU*k/24;
    const pts=[];
    for(let j=0;j<21;j++){
      let t=j/20;
      pts.push(polar(26-t*t*21+sin(9*t)*2,a+.72*t,-5+37*t));
    }
    tube(pts,[...pts.keys()].map(i=>4.3-.12*i),pick([0x713a30,0x9a4940,0x964d5a,0xb46351]),18,ROCK);
    for(let j=0;j<6;j++){
      const q=radial(pts[8+j],3,a+PI);
      bush(q,rand(.6,2.1),pick([0x446c51,0x718651,0xc47f51]));
      tube([q,plus(q,.25,-2),plus(q,.24,rand(-7,-3))],[.18,.11,.04],0x41734d);
    }
  }
  function stall(p,a,cloth){
    const f=at(p,a);
    box(f(0,1,0),4.2,1.1,1.72,wood,a);
    for(let j=0;j<13;j++){
      box(f(j*.31-1.86,1,.89),.29,1.23,.12,tint(0x996342,rand(.71,1.24)),a);
    }
    box(f(0,1.66,0),4.63,.16,2.2,0xbd8957,a);
    for(let s of [-1,1]){
      const q=f(s*2.09,0,-1);
      pole(q,plus(q,0,5.54),.14,wood);
      pole(f(s*2.09,5.21,-1),f(s*2.09,3.94,1.64),.067,wood);
      for(let y of [1,1.39,4.3,4.56,5.1])ring(plus(q,0,y),.16,.045,brass);
    }
    mesh.grid(42,14,(u,v,i)=>{
      const h=sin(u*PI)*.5+v*1.3+.19*sin(v*PI);
      mesh.vert(f((u-.5)*4.98,5.35-h,-1.21+v*2.96),floor(i/6)%2?cloth:0xe5be87);
    },false);
    for(let j=0;j<7;j++){
      let x=(j-3)*.71,y=4.04-.5*sin((j+.5)*PI/7);
      mesh.face([f(x-.35,y,1.75),f(x+.35,y,1.75),f(x,y-.52,1.83)],j%2?cloth:0xe5be87);
      const q=f(x,1.71,rand(-.5,.5)),r=rand(.22,.37);
      lathe(q,[[0,.17],[.17,r],[rand(.28,.53),r*.9],[.65,.12],[.75,.16],[.81,.12]],pick(dyes),16);
      ring(plus(q,0,.21),r,.028,brass);
    }
    for(let i=0;i<4;i++){
      let q=f(i-1.5,3.72,-.98);
      pole(plus(q,0,1),q,.018,0x3d291d);
      ell(q,.23,.36,.23,0xffb95e,13,LIGHT);
      ring(q,.26,.038,wood);
    }
  }
  for(let s of [-1,1])for(let i=0;i<7;i++){
    let p=V(s*(7+cos(i)), -1.56,i*5.2-21);
    stall(p,-s*PI/2,pick(dyes));
    let q=plus(p,5*s,0,0);
    ell(plus(q,0,4),4.3,6,4.1,pick([0x85514a,0x877042,0xae5541]),20,ROCK,.039);
    for(let j=0;j<9;j++){
      let a=TAU*j/9,b=radial(q,3.73,a,6.3);
      box(b,1.1,1.72,.33,0xffac56,a,LIGHT);
      for(let t of [-1,1])box(radial(b,t*.55,a+PI/2),.096,1.91,.46,wood,a);
    }
    for(let j=0;j<4;j++)ring(plus(q,0,7.45+j*.48),4.6-j*.51,.31,wood);
  }
  for(let j=0;j<4;j++){
    const z=5-j*7,pts=cable(V(-10,10,z),V(10,10,z),3.53,.046);
    for(let i=2;i<=18;i++){
      let q=pts[i];mesh.face([plus(q,-.43),plus(q,.43),plus(q,0,-1.1)],pick(dyes));
    }
  }
  mist(27,26,4,5,22,13,.27);
}

// Ch.66. A rift in folded rock, tilted across the field of view.
// Ridges follow the wall's parameterisation so the seams stay attached.
function eyePass(){
 const surface=(a,t,h=0)=>{
    const s=sin(a*5+t*6)+.58*cos(12*a-7*t)+.33*sin(24*a+3*t);
    const r=1+.086*s+.021*sin(a*48+t*10)+.96*t*t;
    const x=(22*r-h)*cos(a),y=(8.3*r-h)*sin(a);
    return V(x*.92-y*.39,x*.39+y*.92+2.2,-6+27*t+s*1.28);
 };
 const pigment=t=>blend(0xffdcc2,0x634b62,clamp(t*.73+.43,0,1));
 mesh.grid(384,132,(u,v)=>{
   const t=v*1.81-.91,a=TAU*u+.71*t;
   mesh.vert(surface(a,t,rand(-.07,.07)),tint(pigment(t),.98+.087*sin(a*43-t*9)+.032*cos(a*111)),ROCK);
 });
 for(let j=0;j<114;j++){
   const path=[],width=[],a=j*2.4,b=rand(-.95,.21),k=rand(.35,1),w=rand(.11,.69);
   for(let i=0;i<=50;i++){
     let t=b+k*i/50;
     path.push(surface(a+t*.68+.03*cos(t*10+j),t,.04));
     width.push(w*pow(sin(i/50*PI),.73));
   }
   tube(path,width,tint(pigment(b+.5*k),rand(.86,1.24)),10,ROCK);
 }
 for(let j=0;j<96;j++){
    let a=rand(0,TAU),t=rand(.1,.72),q=surface(a,t,.39);
    let r=rand(.47,2.13),c=tint(pigment(t),rand(.7,1.13));
    ell(q,r*1.4,r,r,c,21,ROCK,.073);
    const line=[],size=[];
    for(let i=0;i<=45;i++){
       let f=i/45,b=11*f+j,h=(.84-.8*f);
       line.push(plus(q,1.4*r*cos(b)*h,r*sin(b)*h,r*sqrt(1-h*h)));
       size.push(r*(.1-f*.089));
    }
    tube(line,size,tint(c,1.34),7,ROCK);
 }
 mist(28,28,4,14,33,19,.26);
}
