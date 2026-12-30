'use strict';
// Jointed pinions, hollow armour, and the seven moonlit travellers.
function Effigies(T,w){
 const {PI,sin,cos}=Math;
 const {group,surface,mat,flat,gem,oval,ring,rod,limb,mesh,gold,bronze,moon,iron,voidMat,marble,fire,aura,bake}=w;
 const etching=w.square(3,2,2);
 const steel=mat(0x252c37,null,{side:T.DoubleSide,shininess:52,specular:0xb5c3ce});
 const enamel=mat(0x162736,etching,{side:T.DoubleSide,shininess:38,specular:0x85ccc4});
 const copper=mat(0xb87436,etching,{side:T.DoubleSide,shininess:34});
 const ivory=mat(0xfff1d5,null,{side:T.DoubleSide,emissive:0x403129});
 const opal=mat(0x47b8cc,null,{side:T.DoubleSide,specular:0xa3ffff,emissive:0x154368});
 const seam=(p,m,fn,r,end=r)=>limb(p,m,Array.from({length:9},(_,i)=>fn(i/8)),r,end,5);
 const colors=[0x357a95,0x47875b,0xaf622e,0x7783c7,0x9f3423,0x62397c,0x216c78].map(c=>mat(c,null,{side:T.DoubleSide,shininess:16}));
 function wing(root,s,enemy){
  const p=group(root,s*(enemy?.27:.16),enemy?.14:-.08,-.14);
  const spar=[[0,0,0],[s*.417,.46,-.14],[s*.82,.57,-.18],[s*1.23,.93,-.23]];
  limb(p,enemy?bronze:gold,spar,.081,.007);
  for(let j=0;j<12;j++){
   const t=j/11,y=.09+.64*t,x=.08+.91*t,L=.82+.36*sin(PI*t);
   const blade=(u,v)=>{
    const k=(u-.5)*2,b=.111*(1-.29*t)*sin(PI*(.06+.94*v))**.64*k;
    return [s*(x+L*v*(.01+.51*t)+b+.13*sin(PI*v)),y+L*v*(1.04*t-.89)+b*.59,-.08-.15*t-.18*v*v+.05*sin(v*PI)-.059*k*k+.004*j]
   };
   surface(p,enemy?(j%3?steel:enamel):(j%3?ivory:opal),6,12,blade);
   seam(p,j%4===3?(enemy?fire:moon):enemy?copper:gold,v=>blade(.5,v),.014,.002);
   if(j%2===0)seam(p,enemy?bronze:marble,v=>blade(.04,v),.008,.002)
  }
  for(let j=0;j<6;j++){
   const t=j/6,x=s*(.13+.86*t),y=.06+.65*t;
   gem(p,enemy?copper:ivory,x,y,0,.11,.215,.096).rotation.z=-s*(.12+1.06*t);
   gem(p,enemy?fire:moon,x,y,.093,.023,.078,.031).rotation.z=-s*.68
  }
  if(!enemy)p.scale.setScalar(.63);
  bake(p);return p
 }
 function visor(p){
  oval(p,voidMat,0,.2,0,.43,.528,.374);
  for(const s of [-1,1]){
   const plate=(u,v)=>{
    const a=u*1.65,r=.12+.36*sin(.38+v*2.34);
    return [s*r*sin(a),-.31+v*.98+.31*u*u*(1-v),(.39+.095*(1-u)**6)*cos(a)+.044*sin(v*PI)]
   };
   surface(p,steel,24,25,plate);
   for(let j=0;j<3;j++)seam(p,j?copper:gold,v=>plate(.03+j*.31,v),.016,.004);
   seam(p,gold,u=>plate(u,1),.019);
   const eye=[[s*.048,.198,.482],[s*.172,.264,.433],[s*.321,.303,.344],[s*.41,.393,.247]];
   limb(p,voidMat,eye,.081,.021);
   limb(p,fire,eye.map(([x,y,z])=>[x,y,z+.065]),.032,.009);
   for(let j=0;j<4;j++){
    const y=.081-.068*j;
    limb(p,copper,[[s*.084,y,.465],[s*.188,y+.05,.413],[s*.275,y+.12,.358]],.016,.004)
   }
   limb(p,bronze,[[s*.12,.53,.29],[s*.435,.768,.15],[s*.514,1.09,-.057],[s*.74,1.395,-.105]],.129,.006,12);
   limb(p,gold,[[s*.185,.54,.371],[s*.44,.81,.244],[s*.52,1.126,.003],[s*.74,1.395,-.1]],.026,.003);
   limb(p,bronze,[[s*.434,.76,.15],[s*.72,.922,.064],[s*.87,1.23,.032]],.067,.003);
   for(let j=0;j<3;j++){
    const f=group(p,s*.33,-.172-j*.104,.098);f.rotation.z=s*(.34+j*.12);
    gem(f,j===1?bronze:steel,0,0,0,.154,.431,.136)
   }
  }
  gem(p,bronze,0,.556,.463,.102,.242,.077);
  gem(p,fire,0,.561,.527,.046,.145,.028);
  gem(p,iron,0,-.27,.343,.104,.296,.143);
  // The armour is open below the gorget. Its ribs guard a burning ember.
  for(let j=0;j<5;j++)for(const s of [-1,1]){
   const r=.47-.054*j,y=-.32-.124*j;
   limb(p,j%2?steel:copper,[[s*r,y+.21,-.101],[s*r,y,.081],[s*r*.72,y-.113,.215],[s*r*.32,y-.166,.257]],.056,.018)
  }
  gem(p,fire,0,-.62,.18,.095,.274,.088);
  for(let j=-2;j<=2;j++){
   const x=.117*j,y=-1.36+.112*Math.abs(j);
   rod(p,bronze,[x,-.712,0],[x,y,0],.009);gem(p,gold,x,y,0,.048,.128,.041)
  }
 }
 function pilgrim(p,n){
  const coat=colors[n];
  // A tiny hooded figure carries the token of its city.
  const skirt=(u,v)=>{
   const a=u*PI*2,r=.154+.24*(1-v)**2+.019*sin(11*a+v);
   return [r*sin(a),v*.713-.73+.026*sin(a*5)*(1-v),r*cos(a)-.09*(1-v)]
  };
  surface(p,coat,54,20,skirt);seam(p,gold,u=>skirt(u,.061),.018);
  oval(p,ivory,0,.236,-.032,.333,.39,.31);
  oval(p,voidMat,0,.212,.154,.267,.302,.193);
  for(const s of [-1,1]){
   oval(p,moon,.092*s,.235,.338,.021,.044,.012);
   limb(p,ivory,[[0,.467,.226],[s*.206,.413,.244],[s*.298,.159,.193],[s*.178,-.101,.183]],.07,.044);
   limb(p,gold,[[s*.164,.489,.128],[s*.303,.71,.047],[s*.28,.87,-.03],[s*.35,.974,0]],.04,.004);
   limb(p,gold,[[s*.30,.711,.047],[s*.424,.759,0],[s*.467,.88,-.07]],.025,.002);
   rod(p,coat,[s*.129,-.086,.006],[s*.266,-.29,.1],.111,.066);
   rod(p,ivory,[s*.266,-.29,.1],[s*.079,-.25,.313],.073,.045);
   oval(p,bronze,s*.115,-.788,0,.078,.106,.081)
  }
  ring(p,gold,0,-.205,.316,.133);
  for(let j=0;j<=n;j++)gem(p,moon,.12*sin(2*PI*j/7),-.205+.12*cos(2*PI*j/7),.348,.019,.032,.024);
  gem(p,moon,0,-.205,.353,.045,.095,.054)
 }
 return function create(parent,enemy,n,moving){
  const o=group(parent),body=group(o);
  if(enemy)visor(body);else pilgrim(body,n);
  const r=enemy?1.056:.78;
  ring(body,bronze,0,.18,-.58,r);ring(body,gold,0,.18,-.58,r*.92);
  for(let j=0;j<24;j++){
   const a=j*PI/12;
   gem(body,j%3?gold:enemy?fire:moon,r*sin(a),.18+r*cos(a),-.556,.026,j%3?.076:.141,.033).rotation.z=-a
  }
  bake(body);
  const wings=[wing(o,-1,enemy),wing(o,1,enemy)];
  aura(o,enemy?0xff4e19:0x74ecff,0,enemy?-.62:-.21,.41,enemy?1.53:.96,.79);
  moving.push(t=>{
   if(!o.visible)return;
   const a=Math.sin(t*(enemy?3:2)+n);
   wings[0].rotation.y=.39*a;wings[1].rotation.y=-.39*a;
   wings[0].rotation.z=.09*a;wings[1].rotation.z=-.09*a
  });
  return o
 }
}
