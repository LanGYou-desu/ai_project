function rim(){
  cliff(69,-111,52,0x87836a,270,37,12);
  for(let i=0;i<128;i++){
    let a=rand(0,TAU),r=rand(47,67),y=rand(-62,48);
    if(cos(a)>.45&&y>-10)continue;
    let p=polar(r,a,y),s=rand(7,17);
    outcrop(p,s,rand(22,63),0x8c7761,0x7f9f37);
    for(let j=0;j<15;j++)bush(radial(p,rand(0,s*.89),rand(0,TAU)),rand(1,4));
    for(let j=0;j<6;j++)tree(radial(p,rand(0,s*.8),rand(0,TAU)),rand(3,12));
    if(i%5===0)fall(radial(p,s,a+PI),a+PI,rand(1,4),49);
  }
  const left=V(-21,4,-13),right=V(22,-.5,-3);
  for(let p of [left,right,V(-21,-4,24),V(8,-20,-20)]){
    outcrop(p,14,71,0x897861,0x85ac48,30);
    for(let i=0;i<60;i++){
      const a=rand(0,TAU),q=radial(p,rand(9,13),a);
      bush(q,rand(.6,2.2));
      if(i%4===0)tree(q,rand(3,9));
      if(i%3===0)tube([q,plus(q,1,-3),plus(q,0,rand(-22,-7))],[.56,.26,.06],0x577729,6,LEAF);
    }
    flowers(p,10,200);
  }
  for(let k=0;k<28;k++)fern(radial(left,8,k*2.4),k*2.4,1.72,0x56903e);
  bridge(plus(left,9,1,2),plus(right,-8,1,-2),4,2.5);
  fall(plus(left,-1,0,12),0,4,59);
  fall(plus(right,7,0,10),.6,1.65,52);
  // The winch draws power from the falls.
  const center=plus(left,3,-3,14);
  moving(center,()=>{
    for(let z of [-1,1])for(let r of [4.1,4.72])arc(V(0,0,z),r,.17,0x633820);
    for(let i=0;i<20;i++){
      let a=TAU*i/20,q=V(4.5*cos(a),4.5*sin(a),0);
      if(i%2===0)pole(V(),q,.165,0x603c25);
      pole(plus(q,0,0,-1.22),plus(q,0,0,1.22),.36,0x97512a,.36,4);
    }
    pole(V(0,0,-5),V(0,0,2),.53,0x473b30);
  },(o,t)=>o.rotation.z=t*.44);
  for(let s of [-1,1]){
    const x=plus(right,s*1.6,0,0);
    pole(x,plus(x,0,7),.29,0x77472b);
    cable(plus(x,0,7),V(s*1.6,43,-12),5,.083);
  }
  box(plus(right,0,6),5,.6,1.4,0x744728);
  const basket=V(13,17,-5);
  for(let s of [-1,1])pole(plus(basket,0,5),V(12.2+s*.89,22,-6.24),.12,0x392c1b);
  drum(basket,2.8,2.24,2.57,0xb86632,14);
  drum(plus(basket,0,2.8),1.3,2.96,1,0x563626,14);
  for(let i=0;i<10;i++)pole(radial(basket,2.45,i*TAU/10),plus(basket,0,5),.076,0x453021);
  birds(14,33,11,1.5);
  mist(47,45,-17,6,31,8,.54);mist(25,43,20,6,28,5,.33);
}
function inverted(p,h,r){
  const wood=0x594135;
  const b=plus(p,rand(-3,3),h*.5,rand(-3,3));
  tube([p,plus(p,0,h*.09),b,plus(b,1,h*.28),plus(p,0,h)],[r*.6,r*.31,r*.18,r*.28,r*.5],wood,14,ROCK);
  for(let j=0;j<11;j++){
    let a=TAU*j/11;
    tube([radial(b,r*.14,a),radial(p,r*.29,a+.51,h*.27),radial(p,r*.43,a+.73,h*.1),radial(p,r,a+.78,0)],[r*.085,r*.13,r*.09,.06],tint(wood,rand(.68,1.2)),7,ROCK);
  }
  mesh.grid(48,9,(u,v,i,j)=>{
    let a=u*TAU;
    let radius=r*(1-v)*(.93+.085*sin(9*a));
    mesh.vert(radial(p,radius,a,r*(.16-.55*sin(PI*.61*v)+.076*sin(9*a)*(1-v))),tint(0x467570,.42+.53*(1-v)+.15*cos(a*9)),LEAF);
  });
  for(let i=0;i<21;i++){
    let q=radial(p,r*.81,rand(0,TAU),r*.096);
    bush(q,r*.16,pick([0x335b58,0x428567,0x7e7943]));
    if(i%3===0)tube([q,plus(q,.35,-2),plus(q,0,rand(-10,-3))],[.19,.09,.02],0x596230);
  }
}
function forest(){
  cliff(75,-96,68,0x49354a);
  for(let i=0;i<89;i++){
    const a=rand(0,TAU),p=polar(rand(32,69),a,rand(-46,22));
    if(cos(a)>.48)continue;
    inverted(p,86-p.y,rand(4,10));
  }
  let p=V(-10,-5,-8);
  for(let i=0;i<15;i++){
    let a=i*TAU/15;
    if(cos(a)>.67)continue;
    const q=radial(p,11,a,0);
    tube([q,radial(p,10,a+.12,6),radial(p,7,a-.17,16),radial(p,4.7,a,27),radial(p,2.8,a+.14,39)],[1.39,1.05,.97,.54,.15],0x493332,10,ROCK);
  }
  inverted(p,77,12);inverted(V(23,-8,4),73,8);
  inverted(V(-30,-21,19),86,10);inverted(V(31,-26,-24),88,9);
  // Seeker camp, a timber gallery encircling the central hanging tree
  for(let j=0;j<3;j++){
    let y=j*5+4,r=9-j*1.6,b=plus(p,0,y);
    lathe(b,[[0,0],[0,r],[.45,r],[.51,r-1.33],[4.33,r-1.33],[4.39,r+.5],[5.5,r-1.3]],0x815138,28);
    drum(plus(b,0,4.3),1.52,r+.56,r-1.65,0x314454,28);
    for(let t=0;t<24;t++){
      const a=t*TAU/24;
      pole(radial(b,r-.81,a,.3),radial(b,r-.93,a,4.44),.13,0x382829);
      box(radial(b,r-1.31,a+.12,2.65),1.04,1.35,.16,t%4===2?0x312629:pick([0xffad5d,0xffd766,0x87ecc3]),a+.12,t%4===2?0:LIGHT);
      pole(radial(b,r,a),radial(b,r,a,1.52),.064,0x3d2226);
    }
    ring(plus(b,0,1.42),r,.1,0xbf7544);
  }
  const telescope=plus(p,1,12,8);
  pole(plus(telescope,0,-1,-3),telescope,.52,0x95703e,.79,12);
  arc(telescope,.77,.1,0xb69251);
  ell(telescope,.66,.66,.11,0x65bdb0,14);
  bridge(plus(p,7,4.5,4),V(20,-6,8),4.1,2.1);
  bridge(plus(p,-6,4.5,6),V(-26,-19,17),3,2);
  for(let i=0;i<12;i++) {
    let q=radial(p,10,i*TAU/12,4);
    let b=plus(q,0,-rand(1,5));
    pole(q,b,.045,0x3b2c2b);ell(b,.38,.65,.38,0xff9f48,10,LIGHT);
  }
  for(let x of [14,17,-28])fall(V(x,-27,-18),1,1.1,78,true);
  mist(48,41,-15,7,42,6,.45);mist(34,54,18,9,62,4,.38);
  birds(11,28,0,1.9,0x2e1b20);
}
function wreck(p){
  let plank=0x80442b;
  for(let i=0;i<12;i++){
    let y=i*.51,w=1+sqrt(i)*1.24;
    const pts=[];
    for(let j=0;j<=28;j++){
      let a=j*TAU/28;
      pts.push(plus(p,cos(a)*(11+i*.34),y+1.96*pow(cos(a),6),sin(a)*w));
    }
    tube(pts,.34,tint(plank,rand(.71,1.31)));
  }
  ell(plus(p,0,5.77),14.1,.39,4.85,0x523627,24);
  for(let i=0;i<12;i++)box(plus(p,i*1.8-9,4,4.88),.85,.8,.21,0x261924);
  const top=plus(p,-3,24,1);
  pole(plus(p,0,5),top,.51,0x52341e,.26);
  for(let y of [13,19]){
    let q=plus(p,-y*.11,y,.6);
    pole(plus(q,-7),plus(q,7),.28,0x512c1a);
    for(let i=0;i<16;i++){
      let a=plus(q,i*.67-5.42,0);
      mesh.face([a,plus(a,.68),plus(a,.51,-rand(1,5),1.16),plus(a,0,-rand(1,4),1.1)],0xcfa471);
    }
  }
  for(let s of [-1,1]){
    cable(plus(p,12*s,7),top,3);
    const rail=[];
    for(let i=0;i<=36;i++){
      let a=i*PI/36,q=plus(p,cos(a)*14.3,6+pow(cos(a),6)*1.73,s*4.94*sin(a));
      pole(q,plus(q,0,1.24),.079,0x4e2f1c);
      rail.push(plus(q,0,1.24));
    }
    tube(rail,.12,0xaf7143);
    for(let j=0;j<4;j++)pole(plus(p,s*(3.3+j*.61),6,s*4.24),plus(top,0,-2),.055,0x39261a);
    for(let j=1;j<=15;j++){
      let f=j/18;
      pole(plus(p,s*3.33,6,s*4.24).lerp(plus(top,0,-2),f),plus(p,s*5.1,6,s*4.24).lerp(plus(top,0,-2),f),.043,0x593723);
    }
  }
  const stern=plus(p,-9,7,0);
  box(stern,4.7,2.7,5.8,0x70442b);
  box(plus(stern,0,1.5),5.04,.42,6.2,0x47352a);
  for(let i=-2;i<=2;i++)box(plus(stern,i*.84,.25,2.94),.61,1.2,.14,0x301e18);
  drum(plus(top,0,-2),1,1.1,1.5,0x664126);
  ring(plus(top,0,-1),1.55,.13,0xc18948);
}
function fault(){
  cliff(46,-156,98,0x866452,320,55,6);
  for(let i=0;i<258;i++){
    let a=rand(0,TAU),p=polar(rand(40,47),a,rand(-99,72)),r=rand(2,7);
    outcrop(p,r,rand(22,75),pick([0x916245,0x765446,0xb88357]),0x906541);
    if(i%3===0){
      // Basalt arches surrounding the small lateral passages
      let q=radial(p,r,a+PI,-r);
      arc(q,r*.54,.49,0x9e7053,a,0,TAU,ROCK,1.58);
      const f=at(q,a);
      for(let j=0;j<32;j++){
        const v=t=>f(.54*r*cos(t),.85*r*sin(t),-.04);
        mesh.face([f(0,0,-.04),v(j*TAU/32),v((j+1)*TAU/32)],0x2a1820);
      }
    }
  }
  wreck(V(-7,-10,-32));
  for(let j=0;j<23;j++){
    let a=rand(0,TAU),b=polar(38,a,rand(-51,29));
    tube([b,radial(b,2,a+PI,6),radial(b,8,a+PI,12),radial(b,14,a+PI,13)],[2,1.6,.83,.04],0x754034,9,ROCK);
  }
  birds(14,31,-18,2.76,0x421d21);birds(7,21,5,1.34,0x8b2b1b);
  mist(37,35,-43,7,26,6,.41);mist(21,42,24,5,27,7,.29);
}
