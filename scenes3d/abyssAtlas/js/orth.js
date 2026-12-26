// Orth. Houses share a radial street grid, interrupted by ravines and windmills.
const tiles=[0x9c4128,0xcb5730,0xd06a33,0x92452d,0x814335,0xaf4c25,0x42646a,0xc47543];
function house(p,a,w,d,h,detail){
  const roof=pick(tiles),plaster=pick([0xffe6b7,0xe8c89a,0xdba679,0xeacd99,0xffe9c5,0xcdb998]);
  const f=at(p,a),peak=h+d*rand(.32,.63);
  box(f(0,h*.5-1,0),w,h+2,d,plaster,a);
  for(let side of [-1,1]){
    mesh.face([f(-.56*w,h,side*.57*d),f(.56*w,h,side*.57*d),f(.56*w,peak,0),f(-.56*w,peak,0)],roof);
    mesh.face([f(side*.5*w,h,-d*.5),f(side*.5*w,h,d*.5),f(side*.5*w,peak,0)],plaster);
    if(!detail){
      for(let x of [-1,0,1])mesh.face([f(x*w*.29-.2,h-1.6,side*.51*d),f(x*w*.29+.2,h-1.6,side*.51*d),f(x*w*.29+.2,h-.67,side*.51*d),f(x*w*.29-.2,h-.67,side*.51*d)],0x463a31);
      continue;
    }
    box(f(0,h-.1,side*.51*d),w+.1,.21,.1,0x563933,a);
    for(let y=h-.91;y>.4;y-=1.45)for(let x=-1;x<=1;x++){
      let col=rand()<.14?0xffc467:0x463b36;
      mesh.face([f(x*w*.29-.19,y-.36,side*.505*d),f(x*w*.29+.19,y-.36,side*.505*d),f(x*w*.29+.19,y+.29,side*.505*d),f(x*w*.29-.19,y+.29,side*.505*d)],col);
    }
    pole(f(-.55*w,h,side*.566*d),f(.55*w,h,side*.566*d),.078,0x613726);
  }
  if(detail||rand()<.27)box(f(w*.32,peak-.31,d*.16),.43,1.6,.44,0xb8916a,a);
}
function dwelling(kind,detailed){
  const w=1.22,d=1.26,h=.84+.31*(kind%4),rise=d*(kind<4?.36:.52);
  const roof=blend(tiles[kind],0x826552,.34),plaster=[0xffe6b7,0xcdb998,0xf0b68c,0xdbba8e,0xf7e3b2,0xddc691,0xeac58f,0xfae7bb][kind];
  box(V(0,h/2-.31,0),w,h+.62,d,plaster);
  for(let s of [-1,1]){
    mesh.face([V(-.7,h,s*.72),V(.7,h,s*.72),V(.7,h+rise,0),V(-.7,h+rise,0)],roof);
    mesh.face([V(s*.61,h,.63),V(s*.61,h,-.63),V(s*.61,h+rise,0)],plaster);
    for(let i=0;i<=kind%4+1;i++)for(let j=-1;j<=1;j++){
      let x=j*.37,y=h-.19-i*.326,z=.638*s;
      const col=(kind+i+j)%9===1?0xffda76:0x483d38;
      mesh.face([V(x-.068,y-.112,z),V(x+.068,y-.112,z),V(x+.068,y+.11,z),V(x-.068,y+.11,z)],col);
      if(!detailed)continue;
      box(V(x,y-.107,z),.179,.027,.088,0x9a734f);
      box(V(x,y+.03,z),.155,.013,.033,0xb68c6c);
      box(V(x,y,z),.012,.22,.04,0xb68c6c);
    }
    if(!detailed)continue;
    for(let j=0;j<6;j++)box(V(0,h+rise*j/6,(1-j/6)*s*.72),1.43,.027,.026,tint(roof,.72));
    for(let j of [-1,1])box(V(.596*s,h/2,j*.62),.057,h,.059,0x785039);
    box(V(0,h-.04,.634*s),1.33,.066,.075,0x583826);
    for(let i=0;i<3;i++)box(V(s*.61,h-.22,.34*(i-1)),.039,.175,.138,0x413b38);
    box(V(s*.61,.17,0),.046,.35,.22,0x53382d);
  }
  box(V(.32,h+rise*.77,.22),.144,.56,.161,0xb99477);
  if(detailed)box(V(.32,h+rise*.77+.27,.22),.196,.06,.19,0x705041);
}
function tower(p,h,r){
  const plaster=0xf2d8aa,band=0xb68959,crown=pick([0x407678,0x914328,0x42706a]);
  lathe(p,[[-3,r*1.3],[0,r*1.3],[1,r],[h*.72,r*.88],[h*.73,r*1.17,band],[h*.78,r*1.17,band],[h*.78,r*.9],[h,r*.9],[h,r*1.28,crown],[h+r*.5,r*.98,crown],[h+r*2.66,.08,crown]],plaster,14);
  for(let i=0;i<10;i++){
    let a=i*TAU/10;
    for(let j=0;j<4;j++)box(radial(p,(j===3?.88:.94)*r,a,h*[.2,.43,.6,.89][j]),r*.28,r*.78,.18,0x453634,a);
  }
  for(let y of [.74,.97,1])ring(plus(p,0,h*y),r*(y===.97?.96:1.19),.15,band);
  const tip=plus(p,0,h+r*2.7);
  pole(tip,plus(tip,0,2),.09,0x342f28);
  mesh.face([plus(tip,0,2),plus(tip,2,1.4),plus(tip,0,.9)],0xc33c21);
}
function balloon(p,s){
  moving(p,()=>{
    const cloth=0xffe4ac,leather=0x733e2c;
    let rows=[[-1.3,.22],[-.65,.78],[0,1],[.55,.91],[.89,.62],[1.06,.15],[1.05,0]];
    mesh.grid(32,rows.length-1,(u,v,i,j)=>{
      const [h,r]=rows[j];
      mesh.vert(polar(s*r*(i%2?.978:1),u*TAU,h*s),i%4<2?cloth:0xd1733e);
    });
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      tube(rows.map(([h,r])=>polar(r*s,a,h*s)),s*.017,leather);
      pole(polar(s*.78,a,-s*.65),polar(.2*s,a,-2*s),s*.012,leather);
    }
    ring(V(),s,s*.031,leather);
    drum(V(0,-2.25*s,0),.45*s,.22*s,.32*s,leather,8);
    ring(V(0,-1.82*s,0),.32*s,.04*s,0xfdb357);
  },(o,t)=>{o.position.y=p.y+sin(t*.43+s)*1.4;o.rotation.y=t*.13;o.rotation.z=.05*sin(t*.6)});
}
function orth(){
  const edge=a=>52+1.88*sin(a*8)+1.5*cos(a*5)+.63*sin(a*26);
  const ground=(a,x)=>.15*x+.0006*x*x+(1.25+min(x,52)*.077)*(sin(a*4+x*.08)+.45*cos(a*13)+.29*sin(a*8+x*.26));
  const terrain=(a,x)=>polar(edge(a)+x,a,ground(a,x));
  const rock=0x66584e;
  mesh.grid(360,44,(u,v,i,j)=>{
    const a=TAU*u,x=j*1.86;
    const q=terrain(a,x);
    if(x>51)q.y+=rand(-2,2)+(x-51)*(.17+.31*sin(17*a)+.31*cos(7*a));
    let c=x>59?0xb69b71:x<4||x>44?0x809d45:0xbaab77;
    mesh.vert(q,tint(c,rand(.83,1.16)),ROCK);
  });
  mesh.grid(360,28,(u,v,i,j)=>{
    let a=u*TAU,dr=(1-v)*(4*sin(a*13+v*3)+6)+min(1,(1-v)*10)*rand(-2,2);
    mesh.vert(polar(edge(a)+dr,a,ground(a,0)-114*(1-v)),j===28?0x9ba54b:tint(rock,rand(.65,1.18)),ROCK);
  });
  for(let i=0;i<265;i++){
    let a=rand(0,TAU),p=terrain(a,rand(-.28,1.4)),s=rand(1,3.6);
    outcrop(p,s,rand(6,47),tint(rock,rand(.83,1.16)),pick(foliage),9);
    if(i%2)bush(p,s*.62);
  }
  for(let i=0;i<180;i++){
    const a=rand(0,TAU),p=terrain(a,rand(57,76)),s=rand(3,8);
    ell(p,s,rand(4,13),s,tint(0x806349,rand(.82,1.12)),11,ROCK,.44);
  }
  for(let i=0;i<280;i++){
    let a=rand(0,TAU),p=terrain(a,rand(52,65));
    bush(p,rand(1,4.5));
  }
  for(let row=0;row<30;row++){
    const x=3.1+row*1.61+floor(row/6)*.62,count=floor((52+x)*TAU/1.64);
    for(let i=0;i<count;i++){
      let a=TAU*(i+rand(-.13,.13)+row*.45)/count,p=terrain(a,x+rand(-.09,.09));
      if(abs(sin(a*5+.1))<.095 ||rand()<.125){tree(p,rand(.7,2.1));continue}
      if((row===0||row===15)&&i%35===3)tower(p,rand(5,9.4),rand(.67,1.14));
      else if(row===5&&i%57===1)mill(p,.52);
      else {
        const kind=floor(rand(0,8));
        instance(kind,p,a+rand(-.09,.09),V(rand(.84,1.11),rand(.77,1.14),rand(.8,1.09)),detail=>dwelling(kind,detail));
      }
    }
  }
  for(let i=0;i<320;i++){
    const a=rand(0,TAU);tree(terrain(a,rand(49,59)),rand(3,7.5));
  }
  for(let a of [1.37,2.87,3.005,4.39,5.34,.32]){
    let p=terrain(a,-1.6);
    fall(p,a+PI,rand(1.2,2.65),68);
  }
  // Cable cranes and suspended cages
  for(let a of [2.15,3.88,5.47,.82]){
    const p=terrain(a,.2),f=at(p,a+PI);
    box(p,5,.74,7,0x735139,a);
    for(let s of [-1,1]){
      pole(f(s*1.7,0,-1),f(0,8,0),.25,0x513324);
      pole(f(s*1.5,0,2),f(0,4,6),.2,0x633928);
    }
    pole(f(0,4,-2),f(0,4,9),.35,0x774627);
    pole(f(0,8,0),f(0,4,9),.12,0x45342d);
    let q=f(0,-17,8.7);
    pole(f(0,4,8.7),q,.067,0x40342d);
    drum(q,-2,1.2,1.15,0xb06e35,8);drum(q,.55,1.52,.5,0x624235,8);
  }
  for(let a of [2.5,4.8,.55])cable(terrain(a,2).add(V(0,6,0)),terrain(a+.95,2).add(V(0,6,0)),8);
  balloon(V(-34,15,8),1.24);balloon(V(25,7,-22),.85);balloon(V(9,-9,8),.46);
  mist(42,42,-16,4,28,5,.55);mist(24,38,-36,4,37,7,.6);
  birds(28,47,4,.44);birds(22,34,-14,.38);
  guildTerrace();
  for(let j=0;j<620;j++){
    const a=TAU*j/620,p=terrain(a,rand(52,76)),r=rand(.6,2.9);
    outcrop(plus(p,0,rand(1,10)),r,rand(8,24),0x8d7766,0x86764d,11);
  }
}

function guildTerrace(){
  const p=V(0,4.5,51.2),iron=0x302726;
  box(plus(p,0,-2.44),6.65,4.73,6.44,0x877865);
  // Parapet, stone paving and hanging pennants.
  for(let i=-11;i<=11;i++)for(let j=0;j<18;j++){
    let q=plus(p,i*.27+(j%2)*.13,-.048,j*.24-3.01);
    box(q,.264,.086,.232,tint(0xb5a58a,rand(.86,1.1)));
  }
  for(let i=-14;i<=14;i++){
    const z=-2.8+.55*smoothCorner(i);
    for(let j=0;j<5;j++){
      const q=plus(p,i*.215+j%2*.09,j*.065+.03,z);
      box(q,.21,.063,.21,tint(0x8d7e69,rand(.73,1.16)));
    }
    if(i%4===0){
      const q=plus(p,i*.215,.33,z);
      pole(q,plus(q,0,.25),.025,iron,.017,10);
      ell(plus(q,0,.27),.042,.045,.042,0xad8a50,12);
      if(i<11)cable(plus(q,0,.25),plus(p,(i+4)*.215,.58,-2.8+.55*smoothCorner(i+4)),.13,.012,iron);
    }
    if(i%3===0)for(let k=0;k<5;k++)blade(plus(p,i*.215,.33,z+.09),k*.86,.13,.035,.11,0x609339,true);
  }
  function smoothCorner(x){return max(0,(abs(x)-8)/6)**2}
  for(let s of [-1,1]){
    const q=plus(p,s*2.56,0,-2.24);
    pole(q,plus(q,0,2.52),.043,iron,.029,12);
    for(let y of [.12,.18,1.04,1.71,2.16,2.42])ring(plus(q,0,y),.051,.009,0xb28653);
    pole(plus(q,-.36,2.16),plus(q,.36,2.16),.027,iron);
    ell(plus(q,0,2.56),.055,.091,.055,0xceb585,14);
    mesh.grid(12,22,(u,v)=>{
      const x=(u-.5)*.53;
      const col=abs(x)>.224||v>.89||abs(abs(x)-abs(v-.4)*.53)<.016&&abs(v-.4)<.27?0xfdce7e:0xaa3427;
      mesh.vert(plus(q,x,2.13-v*1.14+v*abs(x),.068+.058*sin(5*u+9*v)),col);
    },false);
  }
}
