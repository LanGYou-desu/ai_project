'use strict';
// The woven border is painted once. Pleats, braid, clasps and chains are geometry.
function Vestments(T,w){
 const {sin,cos,PI,pow}=Math,tau=PI*2;
 const {group,mat,flat,mesh,oval,rod,ring,gem,limb,surface,box,bronze,gold,iron,moon,sun,voidMat,aura,bake}=w;
 const thread=w.paint(512,512,c=>{
  const rand=Trail.random(471);
  c.fillStyle='#cfc4b9';c.fillRect(0,0,512,512);
  for(let j=0;j<512;j++){
   c.fillStyle=j%2?'#17091930':'#fff8ed30';c.fillRect(j,0,1,512);
   c.fillStyle=j%2?'#38212016':'#fff3df24';c.fillRect(0,j,512,1)
  }
  for(let i=0;i<3800;i++){
   const x=rand()*512,y=rand()*512;
   c.fillStyle=i%2?'#fffce434':'#35233328';c.fillRect(x,y,1,rand()*9)
  }
  c.lineWidth=2;c.strokeStyle='#fff5dd6c';
  for(let i=0;i<9;i++)for(let j=0;j<5;j++){
   const x=i*64+(j%2?32:0),y=j*128;
   c.beginPath();c.moveTo(x,y-54);c.bezierCurveTo(x-3,y-20,x-38,y-8,x,y+41);
   c.bezierCurveTo(x+38,y-8,x+3,y-20,x,y-54);c.stroke()
  }
 });
 thread.wrapS=thread.wrapT=T.RepeatWrapping;thread.repeat.set(3,2);
 const brocade=color=>mat(color,thread,{side:T.DoubleSide,bumpMap:thread,bumpScale:.014,shininess:17,specular:0x674039});
 const robes=[0xb72015,0x39887b,0xcf6414,0xe0f3ff,0x392f3d,0x654692,0xb52014].map(brocade);
 const silk=w.craft(3,3,1);
 robes[0]=mat(0xffdfce,silk,{bumpMap:thread,bumpScale:.016,side:T.DoubleSide,shininess:19});
 const umber=brocade(0x411424),velvet=brocade(0x222237),lining=brocade(0xe8c995);
 const brass=mat(0xeaa44b,null,{shininess:34,specular:0xfad979,emissive:0x2b1202,side:T.DoubleSide});
 const leather=mat(0x432325,w.square(3,2,1)),glass=mat(0x197083,null,{specular:0xafffff,shininess:60,emissive:0x103948});
 const ember=flat(0xffcf6e);
 return function person(parent,n){
  const p=group(parent,-1.8,.055,-2);p.rotation.y=.23;
  const robe=robes[n],edge=n===3?velvet:umber;
  const trim=(material,fn,start,end,rad=.007,N=18)=>limb(p,material,Array.from({length:N+1},(_,j)=>fn(start+(end-start)*j/N)),rad,rad,5);
  const brooch=(x,y,z,size)=>{
   ring(p,brass,x,y,z,size);
   gem(p,glass,x,y,z,size*.83,size*1.24,size*.48);
   gem(p,moon,x,y,z+.34*size,size*.22,size*.63,size*.19)
  };
  // Radius changes at the ribcage, belt and hem. The trailing half falls farther back.
  function fold(a,v,k=0){
   const wave=sin(13*a+1.24*v+.34*sin(a*3))+.48*sin(24*a-2*v);
   const b=1-v,r=.163+.323*pow(b,2.7)+.063*Math.exp(-pow((v-.89)*8,2))+(.012+.025*b)*wave+k;
   const train=(1-cos(a))*.26*b*b;
   return [r*sin(a),.015+v*1.516+.028*b*b*(.55+.45*cos(8*a)),r*cos(a)*.8-train]
  }
  surface(p,velvet,104,38,(u,v)=>fold(-u*tau,v));
  for(let s of [-1,1]){
   const front=v=>.225+.17*(1-v)+.04*sin(v*6);
   const panel=(u,v)=>fold(s*(front(v)+(PI-front(v))*u),v,.027);
   surface(p,robe,92,62,panel);
   for(const u of [.008,.048])trim(u<.04?brass:lining,v=>panel(u,v),0,1,.008);
   for(const v of [.012,.038,.084])trim(v===.038?edge:brass,u=>panel(u,v),0,1,v===.038?.018:.007,40);
   for(let j=0;j<19;j++){
    const [x,y,z]=panel((j+.5)/19,.061);
    gem(p,brass,x,y,z,.012,.024,.012)
   }
  }
  for(let j=0;j<3;j++){
   const belt=oval(p,j===1?leather:brass,0,1.055+j*.056,0,.264,j===1?.094:.043,.217);
   belt.rotation.z=.085
  }
  brooch(0,1.108,.212,.062);
  for(const s of [-1,1]){
   // Cloak and shoulder yoke.
   const cape=(u,v)=>{
    const a=s*(.32+u*2.85+.4*(1-v));
    const r=.22+.16*sin(v*PI)+.36*(1-v)+.03*sin(15*a+v*3);
    return [r*sin(a),.048+1.48*v+.041*cos(a*4)*(1-v),.7*r*cos(a)-.083-.6*(1-v)**2]
   };
   surface(p,robe,80,40,cape);
   trim(brass,v=>cape(0,v),0,1,.009);trim(edge,v=>cape(.04,v),0,1,.017);
   const elbow=[s*.365,1.085,.074],wrist=s<0?[-.115,1.214,.371]:[.438,1.243,.385];
   rod(p,edge,[s*.227,1.455,0],elbow,.144,.102);
   oval(p,edge,...elbow,.111,.119,.106);
   rod(p,robe,elbow,wrist,.129,.087);
   for(let j=0;j<4;j++){
    const at=k=>wrist.map((v,i)=>v+(elbow[i]-v)*k);
    rod(p,j%2?leather:brass,at(.065*j),at(.065*(j+1)),.092,.098)
   }
   const hand=[wrist[0]+(s<0?.054:0),wrist[1]+.035,.43];
   oval(p,leather,...hand,.064,.089,.058);
   for(let k=0;k<4;k++){
    const [x,y,z]=hand;
    limb(p,k===1?bronze:leather,[[x-.043*s,y+.046-.029*k,z],[x+.038*s,y+.048-.029*k,z+.032],[x+.022*s,y+.042-.029*k,z+.077],[x-.024*s,y+.042-.029*k,z+.077]],.017,.013,6)
   }
   oval(p,leather,hand[0]-.04*s,hand[1]+.026,.48,.028,.047,.028).rotation.z=s*.74;
   for(let j=0;j<3;j++){
    const mantle=(u,v)=>{
     const a=s*(.061+u*PI),r=.214+v*(.17+.018*j)+.014*cos(12*a+v);
     return [r*1.15*sin(a),1.609-j*.041-v*(.118+.097*cos(a)**2)+.028*cos(a),r*.753*cos(a)]
    };
    surface(p,j===0?robe:edge,38,9,mantle);
    trim(j===0?gold:brass,u=>mantle(u,1),0,1,.009,26)
   }
   for(let k=0;k<2;k++)trim(gold,u=>[s*.329*u,1.324+.123*u-(.083+k*.087)*sin(PI*u),.328-.1*u*u],0,1,.004);
   brooch(s*.28,1.421,.23,.037)
  }
  brooch(0,1.356,.336,.059);
  gem(p,moon,0,1.232,.345,.026,.065,.021);
  // A raised hood with a rolled edge frames the recessed face.
  const head=group(p,0,1.77,.034);
  oval(head,robe,0,.011,-.049,.259,.325,.26);
  oval(head,voidMat,0,-.011,.081,.209,.274,.172);
  const hood=(a,v)=>{
   const r=1+.08*sin(4*a+.4)+.024*cos(14*a);
   return [sin(a)*(.211+.073*v)*r,cos(a)*(.285+.041*v)-.035*v,.188+.051*cos(a)-.34*v+.03*sin(a*3)*v]
  };
  surface(head,robe,76,24,(u,v)=>hood(u*tau,v));
  for(const v of [0,.025,.106])limb(head,v===.025?edge:brass,Array.from({length:49},(_,i)=>hood(i*tau/48,v)),v===.025?.017:.006,v===.025?.017:.006,5);
  for(const s of [-1,1]){
   const cheek=(u,v)=>{
    const a=u*1.44,rx=.147*pow(.04+sin(.13+v*2.7),.57);
    return [s*rx*sin(a),-.218+.387*v+.053*u,.185+.118*cos(a)+.032*(1-u)**6*sin(PI*v)]
   };
   surface(head,brass,38,45,cheek);
   const line=(m,path,r,end=r)=>limb(head,m,path,r,end,7);
   line(iron,[[s*.022,.01,.317],[s*.069,.034,.303],[s*.122,.052,.269],[s*.143,.082,.229]],.016,.009);
   line(sun,[[s*.027,.009,.331],[s*.067,.024,.319],[s*.107,.044,.301]],.006,.002);
   for(let j=0;j<3;j++)line(gold,[[s*.037,-.157+.052*j,.307],[s*.082,-.105+.05*j,.291],[s*.14,-.028+.04*j,.236]],.004,.002);
   line(gold,[[s*.035,.085,.314],[s*.12,.124,.262],[s*.197,.212,.192],[s*.242,.37,.117],[s*.197,.503,.056],[s*.25,.628,.012]],.036,.003);
   line(brass,[[s*.233,.316,.132],[s*.338,.41,.085],[s*.356,.529,.006],[s*.443,.59,-.05]],.022,.002);
   line(gold,[[s*.225,.422,.106],[s*.127,.473,.095],[s*.09,.581,.054]],.015,.002);
   for(let j=0;j<3;j++){
    const x=s*(.169+j*.027),h=.12+.041*j;
    rod(head,gold,[x,.079,.2],[x,-h,.2],.004);
    gem(head,j===1?moon:gold,x,-h,.2,.012,.037,.012)
   }
  }
  gem(head,brass,0,-.04,.313,.027,.181,.042);
  gem(head,glass,0,.141,.319,.038,.064,.028);
  // A pierced brass censer and its pendants.
  const staff=group(p,.441,0,.452);
  rod(staff,bronze,[0,0,0],[0,2.02,0],.018,.024);
  for(const y of [.08,.145,1.108,1.42,1.86,1.93,1.98])w.tube(staff,gold,0,y,0,.035,.024);
  for(let j=0;j<6;j++){
   const a=j*PI/3;
   limb(staff,gold,[[0,1.964,0],[.13*sin(a),2.122,.13*cos(a)],[.122*sin(a),2.237,.122*cos(a)],[0,2.406,0]],.012,.006)
  }
  ring(staff,brass,0,2.178,0,.215);
  gem(staff,ember,0,2.18,0,.061,.154,.061);gem(staff,gold,0,2.429,0,.029,.107,.029);
  bake(p);
  aura(p,0xffad35,.441,2.18,.54,1.13,.91);aura(p,0x74eaff,0,1.33,.39,.42,.59);
  return p
 }
}
