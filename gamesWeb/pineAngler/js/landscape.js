'use strict';
function landscape(canvas){
 const c=canvas.getContext('2d',{alpha:false}),{floor:F,sin,cos,abs,pow,PI}=Math;
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 let w,h,H,seed,place,pal,sunX,sunY,base,mirror,foreground,sparkles,fly,smoke,reed;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const r=n=>F(random()*n),pick=a=>a[r(a.length)];
 function buf(W=w,B=h){const a=document.createElement('canvas');a.width=W;a.height=B;return a}
 function rgb(a){return [a>>16,(a>>8)&255,a&255]}
 function color(a){return typeof a==='number'?'#'+a.toString(16).padStart(6,'0'):a}
 function mix(a,b,p){
  const x=rgb(a),y=rgb(b);
  return x.map((v,i)=>Math.round(v+(y[i]-v)*clamp(p))).reduce((k,v)=>k*256+v,0)
 }
 const moods=[
  [0x388cd0,0x9ee4ed,0xffedcb,0xfffce1,0xd0e8fa,0x528fbb,0x255e87,0x17495b,0x28645b,0x084555,0x389aa0,0xfff4c9,0x86af57,0x2c7058,0x102f3d,0xffba57],
  [0x6158a0,0xffa578,0xffd594,0xffebaf,0xe98f79,0x945680,0x623c64,0x452f4e,0xb55238,0x252942,0x995668,0xffd571,0xffad39,0xbc4a29,0x372542,0xffce55],
  [0x09183f,0x286288,0x74d9cb,0xb1e8eb,0x317393,0x234979,0x152d5a,0x0a1c37,0x153949,0x071932,0x237389,0xc8ffef,0x47776b,0x1a4451,0x0a152b,0xffca69]
 ];
 let g=c;
 function box(x,y,a,b,col){g.fillStyle=color(col);g.fillRect(F(x),F(y),Math.ceil(a),Math.ceil(b))}
 function gradient(x,y,length,stops){
  const b=g.createLinearGradient(0,y,0,y+length);stops.forEach(([p,s])=>b.addColorStop(p,color(s)));
  g.fillStyle=b;g.fillRect(x,y,w,length)
 }
 function disk(x,y,a,b,col){
  for(let j=-F(b);j<=b;j++){
   const d=F(a*Math.sqrt(Math.max(0,1-j*j/(b*b))));
   box(x-d,y+j,2*d+1,1,col)
  }
 }
 function cloud(x,y,S){
  const p=pal;
  const bumps=[];
  for(let i=0;i<19;i++){
   const t=random()*2-1,u=(.055+.2*random())*S*(1-.67*abs(t));
   bumps.push([x+t*S*.8,u,(1-t*t)*S*.146*random()])
  }
  for(let [a,u,b] of bumps)disk(a,y-b-u*.3,u*1.48,u,p[3]);
  for(let [a,u,b] of bumps)disk(a-2,y-b*.76,u*1.52,u*.69,mix(p[4],p[3],.29));
  for(let [a,u,b] of bumps)disk(a+2,y-b*.42+u*.2,u*1.37,u*.52,p[4]);
  for(let i=0;i<24;i++)box(x+r(S*2)-S,y+r(S*.13),r(S*.4)+2,1+r(2),pick([p[3],p[4]]))
 }
 function sky(){
  const p=pal;
  gradient(0,0,H,[[0,p[0]],[.61,p[1]],[1,p[2]]]);
  if(place===2){
   for(let i=0;i<w;i++){
    const y=H*(.27+.086*sin(i*.02)+.062*cos(i*.046)),hh=H*(.3+random()*.1+.095*sin(i*.077));
    const a=g.createLinearGradient(0,y-hh,0,y+hh*.55);a.addColorStop(0,'#41e8be00');a.addColorStop(.85,'#5affcd65');a.addColorStop(1,'#72f5b300');
    g.fillStyle=a;g.fillRect(i,F(y-hh),1,F(hh*1.55))
   }
   for(let i=0;i<w*.65;i++)box(r(w),r(H*.75),1,1,pick([0xfffff2,0x88d8ea,0x6382ae]))
  }
  for(let i=0;i<74;i++){
   g.globalAlpha=.14+random()*.28;
   box(r(w),r(H*.73)+H*.15,r(60)+2,1+r(2),p[3])
  }
  g.globalAlpha=1;
  for(let i=0;i<11;i++){
   const x=r(w),y=H*(.16+random()*.43);
   if(abs(x-sunX)<H*.26)continue;
   g.globalAlpha=place===2?.36:.75+random()*.25;cloud(x,y,H*(.12+random()*.415))
  }
  g.globalAlpha=1;
  const glow=g.createRadialGradient(sunX,sunY,4,sunX,sunY,H*.65);
  glow.addColorStop(0,color(p[11])+'db');glow.addColorStop(.49,color(p[11])+'4d');glow.addColorStop(1,color(p[11])+'00');
  g.fillStyle=glow;g.fillRect(0,0,w,H);
  const R=F(H*(place===1?.115:.077));
  disk(sunX,sunY,R,R,place===2?0xe0fffa:0xfffee0);
  if(place===2)for(let i=0;i<10;i++)disk(sunX+r(R)-R*.2,sunY+r(R)-R*.4,r(3)+1,1,0xc2fafa)
 }
 function profile(knots,jag){
  const a=new Float32Array(w);
  for(let i=1;i<knots.length;i++){
   const [x,y]=knots[i-1],[u,v]=knots[i];
   for(let j=F(w*x);j<F(w*u);j++)a[j]=H*(y+(v-y)*(j/w-x)/(u-x))
  }
  for(let k=36;k>=1;k=F(k/2)){
   let prev=random()-.5,next;
   for(let j=0;j<w;j+=k){
    next=random()-.5;
    for(let i=0;i<k&&j+i<w;i++)a[j+i]+=jag*k*(prev+(next-prev)*i/k);
    prev=next
   }
  }
  return a
 }
 function mountains(){
  const p=pal;
  for(let layer=0;layer<3;layer++){
   let knots=layer===0?[[0,.49],[.13,.46],[.28,.68],[.4,.48],[.57,.62],[.79,.29],[1,.6]]:
    layer===1?[[0,.38],[.13,.64],[.21,.43],[.245,.54],[.33,.216],[.374,.395],[.405,.35],[.48,.57],[.55,.64],[.7,.75],[.9,.47],[1,.58]]:
    [[0,.5],[.15,.62],[.21,.7],[.29,.67],[.45,.82],[.57,.87],[.65,.83],[.89,.61],[1,.53]];
   if(place===1&&layer===1)knots=[[0,.56],[.3,.75],[.41,.6],[.58,.71],[.73,.44],[.79,.57],[.855,.38],[1,.61]];
   const path=profile(knots,layer===2?.27:.51);
   const rock=layer===2?p[6]:mix(p[5],p[2],layer===0?.46:.05),light=mix(rock,p[2],.53);
   const slopes=Array.from({length:w},(_,x)=>path[Math.min(w-1,x+2)]-path[Math.max(0,x-2)]);
   for(let y=0;y<H;y++){
    const t=y/H;
    const shade=mix(rock,p[1],clamp((t-.58)*1.78)),lit=mix(light,p[1],clamp((t-.58)*1.77));
    for(let x=0;x<w;x++){
     if(path[x]>y)continue;
     const deep=y-path[x],j=clamp(F(x+deep*.36+sin(y*.19+x*.06)*3+sin(y*.71)*1.4+(random()-.5)*3+sin(x*.167+y*.1)*3),0,w-1);
     const sunny=slopes[j]*(place===1?-1:1)>1;
     let col=sunny?lit:shade;
     if(layer<2&&place!==1&&t<.497+.064*sin(j*.136)&&deep<(sunny?41:15)+random()*8){
      col=sunny?p[3]:mix(p[3],p[5],.45)
     }
     if(layer===1&&t>.35&&t<.68&&random()>.55&&abs(slopes[j])>1.8)col=mix(col,sunny?p[3]:p[6],.25);
     if(layer===2)col=mix(p[6],p[1],(t-.61)*1.17);
     box(x,y,1,1,col)
    }
   }
  }
 }
 function pine(x,y,S,base,tip,detail=false){
  const trunk=Math.max(1,F(S/20));
  box(x-trunk*.5,y-S,trunk,S,base);
  for(let i=0;i<S*.93;i+=detail?2:1){
   let f=i/S;
   const b=(1+f*S*.215)*(.52+random()*.48)*(.82+.18*sin(f*37));
   const Y=y-S+i;
   for(let s of [-1,1]){
    const d=F(b*(.6+random()*.49))+1;
    box(x+(s<0?-d:0),Y,d+1,1+S*.014,base);
    if(!detail)continue;
    for(let a=0;a<=d;a++){
     const h=Y+a*.36+r(3)-1;
     box(x+a*s,h,2,2+r(4),base);
     if(random()>.59)box(x+a*s,h-1,2,1+r(2),tip)
    }
   }
  }
 }
 function grove(side){
  const p=pal,kind=place===1;
  for(let j=0;j<3;j++){
   const reach=w*(side===1?[.87,.66,.42][j]:[.7,.5,.31][j]);
   const rim=H-(2-j)*H*.046;
   const shade=mix(p[7],p[1],[.45,.22,0][j]);
   const tint=mix(p[8],p[1],[.47,.24,0][j]);
   for(let i=0;i<reach;i++){
    const x=side===1?i:w-i,L=1-i/reach;
    const a=H*L*L*(.173+j*.032)+L*(4*sin(i*.084+j)+5*cos(i*.044));
    const S=2+F((4+r(6)+j*7)*(.27+L));
    box(x,rim-a,1,a+1,shade);
    if(random()<.595)pine(x,rim-a+2,S,pick([shade,shade,tint]),tint);
    if(j===2&&random()<.26){
     const y=rim-a-4-r(S*.51);
     if(kind||random()>.35)disk(x,y,2+r(4),r(4)+2,pick([tint,p[13],p[12],tint]))
    }
   }
   for(let i=0;i<reach*.9;i++){
    box(side===1?i:w-i,rim-r(2),r(5)+1,1,pick([shade,shade,tint,p[6]]))
   }
  }
 }
 function cabin(x,y,s){
  const p=pal;
  function b(X,Y,W,D,col){box(x+X*s,y+Y*s,W*s,D*s,col)}
  const log=place===2?0x3f394b:0x9e5532,dark=p[14],edge=place===2?0x825366:0xea984d;
  b(-19,-19,37,18,dark);b(-18,-18,35,16,log);
  for(let j=-18;j<0;j+=3)b(-17,j,34,1,mix(log,dark,.55));
  b(-11,-30,4,12,dark);b(-12,-31,6,2,edge);
  smoke=[x-10*s,y-31*s,s];
  for(let i=0;i<12;i++){
   b(-21+i,-17-i,43-2*i,1,log);
   b(-19+i,-17-i,40-2*i,1,i%3?0xaf412b:0xd95b2c);
  }
  b(-10,-30,21,1,0xffb959);
  b(-20,-17,41,2,dark);
  for(let a of [-14,-5,10]){
   b(a-1,-13,7,9,dark);b(a,-12,5,6,0xffac33);b(a,-12,5,4,0xffeb85);
   b(a+2,-12,1,6,log);b(a,-10,5,1,log);b(a-1,-5,7,1,edge)
  }
  b(3,-13,6,13,dark);b(4,-12,4,11,0x643932);b(4,-11,3,4,0xffc14a);
  for(let i=0;i<7;i++){b(-19+i*6,-4,1,5,dark);b(-19+i*6,-5,1,1,edge)}
  b(-20,-3,42,1,dark);b(-21,-1,45,2,dark);b(0,-1,45,1,edge);
  for(let i=0;i<5;i++)b(18+6*i,-3,1,5,dark)
 }
 function lookout(x,y){
  box(x-8,y-41,16,39,pal[14]);
  for(let i=0;i<36;i++){
   const a=F(4+i/8);box(x-a,y-37+i,2*a,1,i>17&&i<25?0xa94837:0xb5cddd);
   box(x-a,y-37+i,F(a*.65),1,i>17&&i<25?0x70313b:0x537894)
  }
  box(x-10,y-40,21,4,0x1a2235);box(x-6,y-48,13,8,0x653954);
  for(let i=0;i<3;i++)box(x-5+4*i,y-47,3,6,0xffdd85);
  for(let i=0;i<6;i++)box(x-8+i,y-49-i,17-2*i,1,i===0?0x1a2235:0x8c3a46);
  box(x,y-59,1,6,0xffdc9b);
  for(let i=0;i<3;i++)box(x-2,y-10-i*10,3,4,0xf3af63);
  const halo=g.createRadialGradient(x,y-44,0,x,y-44,26);
  halo.addColorStop(0,'#ffce6399');halo.addColorStop(1,'#ffc25300');g.fillStyle=halo;g.fillRect(x-26,y-70,52,52)
 }
 function arch(){
  const length=F(w*.38),start=F(w*.51);
  for(let i=0;i<length;i++){
   const x=start+i,Y=H-3-F(15*sin(PI*i/length)),base=0x512e3d;
   if(i%24===0)box(x-1,Y,4,H-Y,base);
   box(x,Y,1,4,base);box(x,Y-1,1,2,0xd75b32);box(x,Y-6,1,2,0xd75b32);
   if(i%5===0)box(x,Y-6,1,6,0xa53f2a);
   if(i%24===0){
    box(x,Y-13,2,14,base);box(x-1,Y-13,4,5,0xffc257);box(x-2,Y-14,6,1,base)
   }
  }
 }
 function shore(){
  const p=pal;
  for(let i=0;i<2;i++){
   const right=i===1,wide=w*(right?.19:.26);
   for(let j=0;j<wide;j+=2){
    const x=right?w-j:j,u=1-j/wide;
    if(j<wide*.71&&random()<.5)pine(x,H-3,F(17+u*r(46)),p[14],p[13],true);
    box(x,H-3-u*3,3,5+u*3,p[14]);
    disk(x,H-6-u*r(8),2+r(4),2+r(4),pick([p[8],p[13],p[12],p[13]]));
    box(x,H-r(3),3+r(4),1,pick([p[6],p[7],p[14]]))
   }
  }
  if(place===2)lookout(F(w*.19),H);
  else cabin(w*.203,H-2,clamp(w/550,.78,1.42));
  if(place===1)arch();
  for(let i=0;i<3;i++){
   const x=w*(.84+i*.045);
   pine(x,H-3,24+r(28),p[14],p[13],true)
  }
 }
 function water(){
  mirror=buf(w,h-H);g=mirror.getContext('2d');g.imageSmoothingEnabled=false;
  for(let i=0;i<h-H;i++){
   const a=i/(h-H),t=clamp(a*1.45);
   g.drawImage(base,0,Math.max(0,F(H-i*.9)-1),w,1,0,i,w,1);
   g.globalAlpha=.21+pow(t,.73)*.74;
   box(0,i,w,1,mix(pal[10],pal[9],clamp(a*1.04)));g.globalAlpha=1
  }
  for(let i=0;i<w*6;i++){
   const a=random(),y=a*(h-H);
   g.globalAlpha=.06+random()*.283;
   box(r(w),y,r(5+a*22)+1,1,pick([pal[10],pal[1],pal[7],pal[9]]))
  }
  g.globalAlpha=1;
  sparkles=Array.from({length:260},()=>{
   const b=pow(random(),1.7),x=sunX+(random()-.5)*(24+b*w*.29);
   return [x,H+b*(h-H)*.74,r(7)+1,random()*7]
  })
 }
 function rock(x,y,s){
  for(let j=0;j<s;j++){
   const t=j/s;
   const a=F(s*Math.min(1,.29+t*1.4)),b=F(s*Math.min(.72,.27+t*1.14));
   box(x-a,y-s+j,a+b,1,pal[14]);box(x-a,y-s+j,a*(.9-t*.64),1,pal[7]);
   if(t<.25)box(x-a,y-s+j,a+b*.63,1,pick([pal[8],pal[13]]))
  }
 }
 function bank(){
  const p=pal;
  foreground=buf();g=foreground.getContext('2d');
  for(let k of [0,1]){
   for(let j=0;j<26;j++){
    const x=(k?1-.23*random():random()*.19)*w,y=h*(.67+.13*random());
    const a=4+r(10),b=1+F(a*.24);
    disk(x,y+2,a,b,p[14]);disk(x,y,a,b,pick([p[12],p[8],p[13]]));
    box(x-3,y-1,4,1,p[12]);
    if(j%6===0){
     disk(x,y-2,4,1,0xf18496);box(x-3,y-5,2,3,0xffd5be);box(x+2,y-5,2,3,0xffd5be);
     box(x-1,y-7,3,5,0xffb5b9);box(x-1,y-4,3,2,0xffd260)
    }
   }
   const len=w*(k?.245:.293),side=x=>k?w-x:x;
   for(let j=0;j<len;j++){
    const a=j/len;
    const y=h-h*(1-a)*(.21+.045*cos(a*9));
    box(side(j),y,2,h-y+1,p[14]);
    if(j%6===0)rock(side(j),y+r(19),5+r(12));
    if(j%9===0){
     let x=side(j),b=16+r(42),v=random()-.5;
     for(let i=0;i<b;i++){
      box(x+v*i,y-i,1,1,p[13]);if(i<.44*b)box(x+v*i+1,y-i,1,1,p[12])
     }
     if(r(2))box(x+v*b-1,y-b-7,3,9,place===2?0x9f7369:0x9b572d)
    }
   }
   for(let i=0;i<len*1.6;i++){
    const x=r(len),y=h-(1-x/len)*h*.227+r(35);
    const v=random()-.5,b=10+r(31);
    const col=pick([p[13],p[13],p[12],p[8],p[14]]);
    for(let j=0;j<b;j++)box(side(x)+v*j,y-j,1+F(3*(1-j/b)),2,col);
    if(r(5)===0){
     const a=pick([0xffcc58,0xf2938e,0xb48bff,0xfff1b5]);
     for(let j=0;j<8;j++)box(side(x)+v*b+r(6)-3,y-b+r(14)-6,r(2)+1,2,j%2?a:mix(a,p[14],.33))
    }
   }
  }
  fly=Array.from({length:38},()=>[r(w),H-17+r(95),r(6)])
 }
 function resize(n){
  if(!innerWidth||!innerHeight)return;
  const oldW=w,oldH=h;
  h=clamp(F(innerHeight/2),310,480);w=F(h*innerWidth/innerHeight);
  if(w<313){w=313;h=F(w*innerHeight/innerWidth)}
  if(w>1040){w=1040;h=F(w*innerHeight/innerWidth)}
  if(base&&place===n&&w===oldW&&h===oldH)return;
  place=n;pal=moods[n];seed=42387+231*n;
  H=F(.45*h);sunX=F(w*[.59,.365,.56][place]);sunY=F(H*[.432,.514,.29][place]);
  canvas.width=w;canvas.height=h;c.imageSmoothingEnabled=false;
  base=buf();g=base.getContext('2d');sky();mountains();grove(1);grove(-1);shore();water();bank();g=c
 }
 function ring(x,y,r,col,thick=1){
  for(let i=-F(r);i<=r;i++){
   const d=Math.sqrt(Math.max(0,r*r-i*i))*.254;
   box(x+i,y+d,1,thick,col);box(x+i,y-d,1,thick,col)
  }
 }
 function paint(t){
  c.drawImage(base,0,0);
  for(let j=0;j<h-H;j++){
   const a=j/(h-H),dx=F(1.3*sin(j*2+t*2)+sin(.39*j+t)*3+cos(.134*j+t*1.6)*(1+6*a));
   c.drawImage(mirror,0,j,w,1,dx,H+j,w,1);
   if(dx!==0)c.drawImage(mirror,dx>0?0:w-1,j,1,1,dx>0?0:w+dx,H+j,abs(dx),1)
  }
  for(let [x,y,b,k] of sparkles){
   const f=sin(t*2.4+k*6.25);
   if(f<.28)continue;
   c.globalAlpha=f*.84;box(x+f*3,y,b*f,1,pal[11])
  }
  if(place!==2)for(let i=0;i<13;i++){
   const a=(i/13+t*.138)%1,s=smoke[2];
   c.globalAlpha=.41*(1-a);
   disk(smoke[0]+s*(a*a*24+sin(a*10)*2),smoke[1]-a*36*s,1+6*a,1+4*a,0xfffaec)
  }
  c.globalAlpha=1;
  if(place!==2)for(let i=0;i<3;i++){
   const x=w*(.748+.053*sin(.085*t))+11*i,y=F(h*.562+2*sin(t*.86+i)+i*2);
   c.globalAlpha=.6;ring(x,y+1,11+sin(t+i)*3,pal[3]);c.globalAlpha=1;
   disk(x,y-1,i?4:6,i?2:3,i?0xd58239:0xfff1cb);
   box(x-(i?4:6),y-(i?5:7),4,4,i?0xffc653:0x193a31);box(x-(i?6:8),y-(i?3:5),2,1,0xffb228)
  }
  for(let i=0;i<5;i++){
   const u=(t*.013+.45)%1;
   const x=w*u+i*9,y=H*.37+sin(i*2)*8+i*1.5+5*sin(t*.5);
   for(let j=0;j<3;j++)for(let s of [-1,1])box(x+s*j,y+j*cos(i+t*5)*.8,1,1,pal[7])
  }
  for(let [x,y,v] of fly){
   c.globalAlpha=clamp(sin(t*1.4+v*6),0,1)*(place===2?1:.63);
   box(x+10*cos(t*.44+v),y+4*sin(t+v),1,1,pal[11])
  }
  c.globalAlpha=1;
  for(let i=0;i<5;i++){
   const a=(t*.34+i*.43)%1;c.globalAlpha=(1-a)*.38;
   ring(w*(.165+.15*i),h*(.53+.07*(i%3)),a*19,pal[3])
  }
  c.globalAlpha=1
 }
 return {resize,paint,box,disk,ring,c,get w(){return w},get h(){return h},front:()=>c.drawImage(foreground,0,0)}
}
