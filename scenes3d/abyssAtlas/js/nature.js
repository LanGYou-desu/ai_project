// Shared ecology and geological features
const foliage=[0x6e933c,0x819b42,0x396c48,0x56863d,0x527844,0x94ad39];
function bush(p,r,c=pick(foliage),height=1){
  ell(p,r,r*height,r*.91,c,7,LEAF,.24);
}
function tree(p,h){
  let c=pick(foliage),t=plus(p,rand(-.1,.1)*h,.66*h);
  pole(p,t,h*.065,0x4d4033,h*.022);
  if(rand()<.27)bush(t,h*.15,c,3.8);
  else{
    bush(t,h*.34,c);
    for(let j=0;j<4;j++)bush(radial(t,h*.29,j*1.57,rand(-.18,.11)*h),h*.235,tint(c,rand(.8,1.25)));
  }
}
function flowers(p,r,count){
  for(let i=0;i<count;i++){
    let q=radial(p,r*sqrt(rand()),rand(0,TAU),rand(.05,.41)),s=rand(.12,.34);
    pole(plus(q,0,-.55),q,.024,0x81a03a);
    for(let j=0;j<5;j++){
      let a=TAU*j/5+i;
      mesh.face([q,radial(q,s*.62,a-.58,s*.34),radial(q,s,a,s*.24),radial(q,s*.62,a+.58,s*.34)],0xfff9ef,LIGHT);
    }
  }
}
function cliff(radius,y0,y1,c,n=220,m=24,w=6){
  const ribs=Array.from({length:n},()=>rand(-.44,.44)*w);
  mesh.grid(n,m,(u,v,i,j)=>{
    const a=u*TAU,y=mix(y0,y1,v),r=radius+w*(sin(7*a+v*6)*.46+.39*cos(15*a-v*4)+.19*sin(38*a+v*11)+rand(-.24,.24))+ribs[i];
    mesh.vert(polar(r,a,y+rand(-.8,.8)),tint(c,rand(.74,1.17)*(.54+.51*v)),ROCK);
  });
}
function outcrop(p,r,h,c,top=c,n=14){
  const rib=Array.from({length:n},()=>rand(.8,1.16));
  mesh.grid(n,5,(u,v,i,j)=>{
    const dr=[0,.35,.85,1,.9,0][j]*r*rib[i],dy=[-1,-.82,-.45,-.13,0,0][j]*h;
    mesh.vert(radial(p,dr,u*TAU,dy),j>=4?top:tint(c,rand(.58,1.05)*(.49+v*.63)),ROCK);
  });
}
function fall(p,a,width,height,up=false){
  for(let i=0;i<12;i++){
    const base=radial(p,rand(-.7,.7)*width,a+PI/2,rand(-.3,.3));
    const w=rand(.02,.25)*width,len=rand(.78,1.16)*height;
    const s=rand(.8,1.2),col=pick([0x9de2de,0xd7ffff,0xb0e1ee,0xf5ffff]);
    mesh.grid(1,16,(u,v)=>{
      let q=radial(base,s*(sqrt(v)*width*1.26+v*3),a,(up?1:-1)*len*v);
      mesh.vert(radial(q,w*(u-.5)*(1-v*.68),a+PI/2),col,up?UP:FALL);
    },false);
  }
}
function mist(count,r,y,spread,width,height,opacity=.36){
  for(let i=0;i<count;i++)haze.push([polar(rand(.55,1.18)*r,rand(0,TAU),rand(y-spread,y+spread)),rand(.5,1.4)*width,rand(.65,1.6)*height,opacity,rand(0,100)]);
}
function birds(count,r,y,size,color=0xfff2cd){
  for(let i=0;i<count;i++){
    let a=rand(0,TAU),h=y+rand(-.22,.22)*r,s=rand(.46,1.2)*size,d=r*rand(.36,1),speed=rand(.065,.21);
    moving(V(),()=>{
      for(let sign of [-1,1]){
        let wing=[V(0,0,0),V(-.26*s,.08*s,sign*.35*s),V(-.4*s,.21*s,sign*s),V(.12*s,.2*s,sign*.52*s),V(.18*s,0,0)];
        mesh.face(wing,color);
      }
      ell(V(),s*.44,.1*s,.1*s,color,6);
    },(o,t)=>{
      let b=a+t*speed;
      o.position.copy(polar(d,b,h+sin(b*3)*r*.042));o.rotation.set(.28*cos(b),b,.12*sin(b*6),'YXZ');
    });
  }
}
function mill(p,s){
  drum(p,6*s,2*s,1.3*s,0xd4c6a5);
  drum(plus(p,0,6*s),2*s,1.8*s,.1*s,0x96442e);
  const rotor=plus(p,0,5*s,1.83*s);
  moving(rotor,()=>{
    for(let j=0;j<4;j++){
      let a=TAU*j/4;
      const local=(x,y)=>V((x*cos(a)-y*sin(a))*s,(x*sin(a)+y*cos(a))*s,0);
      pole(V(),local(0,4.7),.09*s,0x543820);
      mesh.face([local(.03,1.3),local(.03,4.56),local(1,4.56),local(.75,1.3)],0xffe5b0);
      for(let n=0;n<6;n++)pole(local(0,1.4+n*.6),local(.82,1.4+n*.6),s*.028,0x80634b);
    }
    ell(V(),.38*s,.38*s,.38*s,0x845130);
  },(o,t)=>o.rotation.z=t*.38);
}
function bridge(p,q,sag,w){
  const pts=cable(p,q,sag,.12,0x5d3828);
  let a=Math.atan2(q.x-p.x,q.z-p.z);
  const length=p.distanceTo(q)/20;
  for(let j=0;j<=20;j++){
    box(pts[j],w,.24,length*.86,pick([0xac7a45,0x84522f,0x967441]),a);
    if(j%2===0)for(let s of [-1,1]){
      let q=radial(pts[j],s*w*.5,a+PI/2);
      pole(q,plus(q,0,1.65),.078,0x4f3326);
    }
  }
  for(let s of [-1,1])tube(pts.map(v=>radial(v,s*w*.5,a+PI/2,1.4)),.062,0xe2b374,5);
}
