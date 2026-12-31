'use strict';
// The three routes are composed independently. A dot is a view gap. @ is exclusive to one station.
const routes=[
 ['D.UVc..fU','VBUA@.UfCeDV','Bc.CUdnVe','porch','orchard','rail'],
 ['Y.E.G.F.','EYF.@Y.GYb','d.Y.EYn.Y','koi','jetty','rope'],
 ['Ib.K.J..','IbJ.@K.I.L','nIK..JL','blast','iron','chain'],
 ['P..WM..','MW.P@.N.W','Z.NM..WP','orbit','inlay','none'],
 ['YVOaW.Y','aYWO@.aVY.We','ZOa..YZa','canopy','water','none'],
 ['X.RX.Q.X','XQX.@RX.SX','nXS..QT.X','rime','ice','rope'],
 ['H.f.bG','GUbH@.bFkW','dkb.HG..','velvet','rug','rail'],
 ['P..R.D','WTP.@.KRTU','cT..WP.K','type','inlay','none'],
 ['Z.J.TZ','ZLT.@.JZIT','LZ.I.Z.T','abyss','iron','chain'],
 ['N.bK.N','bN..@MNb.J','Ib.ZN..K','resin','cave','none'],
 ['aP...W','WTa.@.UW.a','aZ.P..W','halo','water','none'],
 ['C.b.BV','CBVb@U.cdBe','Jn.bC..d','leather','brick','rail'],
 ['V..Ed..V','VEV.@dVCeV','Vd..EC.Y','honey','wax','none'],
 ['Y.Y.EYG','YEYY@.GY.Y','aYY.Z.EY','flute','jetty','rope'],
 ['J..KI.L','IJKL@.IT.J','LJ..TKI','gear','iron','chain'],
 ['W.R.NM','NWR.@bM.NW','ZM..N.PW','shelf','rug','none'],
 ['a.aOW.a','WaOY@.WaUa','YaZ..aWY','lily','water','none'],
 ['X.S..X.Q','XS.X@.QRX','Xn..QS.X','bow','ice','rope'],
 ['b.F.U.d','dGFb@HeUGb','HUk..Fd.G','lantern','brick','none'],
 ['Lf...A..','Lf.c@.A..L','nJL.c..f','sleeper','rug','none'],
 ['K..b.T','Tb.K@.bP.T','IK..Tb..','sunset','cave','rope']
];
const gateX=[3050,3910,3440,3620,3280,3800,3440,3820,3380,3690,3590,3500,3760,3330,3430,3670,3550,3390,3790,3450,3690];
function district(d){
 const {id,c,level,y,base,fg,W,rand,box,grad,orb,glow,line,stamp,star,pick,sky,haze,ridge,sun,valley,fluff,lamp,roof,ink,blend,rail,greenery,aqueduct,flags,town,mountain,clouds,deck}=d;
 const [,,,style,floor,barrier]=routes[id],pattern=routes[id][level];
 const night=[3,8,10,15,17,18].includes(id);
 const inside=[6,8,9,15,19].includes(id)||level===2&&[2,3,5,7,11,14].includes(id);
 function ell(x,z,w,h,col,thick=0,angle=0){
   c.beginPath();c.ellipse(x,z,w,h,angle,0,Math.PI*2);
   if(thick){c.lineWidth=thick;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
 }
 function poly(pts,color){
  c.fillStyle=color;c.beginPath();
  pts.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z));c.closePath();c.fill();
 }
 function rod(x,z,x2,z2,w,col=roof){line(x,z,x2,z2,w+4,ink);line(x,z,x2,z2,w,col);line(x-w*.22,z-1,x2-w*.22,z2-1,Math.max(1,w*.14),lamp)}
 function chain(x,z,end){
  for(let a=z;a<end;a+=33){
   ell(x,a,10,21,ink,7);ell(x-2,a,10,21,roof,3);box(x-3,a+12,6,25,lamp)
  }
 }
 function crystal(x,z,r,color){
   const a=x+r*.17,t=z-r*3.7;
   poly([[x-r,z],[x-r,t+r],[a,t],[x+r,t+r],[x+r,z]],color);
   poly([[x-r,t+r],[a,t],[a,z],[x-r,z]],blend(color,ink,.32));
   poly([[x-r,t+r],[a,t],[x+r,t+r],[a,t+1.47*r]],blend(color,sun,.53));
   line(a,t+r*1.47,a,z,2,sun);
 }
 function wheel(x,z,r,brass){
   const m=brass?lamp:valley;
   c.save();c.translate(x,z);
   for(let i=0;i<32;i++){
     c.rotate(Math.PI/16);
     if(brass)box(-r*.047,-r*1.08,r*.094,r*.2,roof);
     if(i%4===0){box(-r*.057,0,r*.114,r,roof);box(-r*.028,0,r*.056,r,ink)}
   }
   for(const [a,b,col] of [[1,.075,roof],[.972,.012,m],[.89,.088,roof],[.852,.01,m],[.25,.12,roof],[.17,.02,m]])ell(0,0,a*r,a*r,col,r*b);
   c.restore();
 }
 function curtain(x,z,w,h,burgundy){
  for(let j=0;j<18;j++){
    const u=x+w*j/18,a=Math.sin(j*1.63);
    box(u,z,w/18+1,h,blend(burgundy,ink,.22+.18*a));
    box(u,z+h-28,w/18+1,7,blend(lamp,ink,.22+.18*a));
    box(u,z+h-9,w/18+1,3,lamp);
  }
 }
 function paper(x,z,a,col){
   c.save();c.translate(x,z);c.rotate(a);
   poly([[-30,-42],[32,-42],[32,43],[-30,43]],col);
   box(-21,-31,42,4,ink);for(let i=0;i<6;i++)box(-21,-21+i*8,17+rand()*25,2,roof);
   c.restore();
 }
 function shelf(x,z,w,h){
   box(x,z,w,h,ink);
   for(let r=0;r<h-58;r+=78){
    for(let q=6;q<w-21;){
     const a=12+rand()*14,b=33+rand()*29;
     box(x+q,z+r+61-b,a-1,b,pick(['#873345','#3b6c65','#865482','#8e6036','#444f8c']));
     for(let j of [0,1,4])box(x+q+2,z+r+59-b+j*b/5,a-5,2,'#f3bf76');
     q+=a
    }
    box(x,z+r+61,w,14,'#63353c');box(x,z+r+61,w,3,'#e8b77c')
   }
   for(let a of [x-10,x+w-10])rod(a,z,a,z+h,20,'#713e40');
 }
 function honey(x,z,r){
   const points=t=>Array.from({length:6},(_,i)=>[x+t*Math.cos(i*Math.PI/3),z+t*Math.sin(i*Math.PI/3)]);
   poly(points(r),pick(['#fff0a7','#ffce57','#df7128']));poly(points(r*.91),'#a14a1a');poly(points(r*.79),pick(['#ffc039','#ffa827','#ffdb65']));ell(x-r*.36,z-r*.41,r*.22,r*.08,'#fff6b0')
 }
 // Distant landmarks, with different horizon heights and silhouettes.
 const stars=night||!level;
 if(stars)for(let i=0;i<1250;i++){
    const x=rand()*W,b=base+rand()*(y-base);
    if(i%28)box(x,b,rand()*2,2,'#ffefddbf');else star(x,b,rand()*8+2,sun);
 }
 if(!inside){
   if(!night&&![2,14,20].includes(id))clouds(y-318,level?365:1220);
   if(![1,10,13,16,17].includes(id))mountain(y-182,level?285:695,0);
   if(![1,3,10,16].includes(id))mountain(y-114,level?215:416,1);
   if([0,2,6,7,11,14,18,20].includes(id))town(y-123,level?.72:1.2,.43);
   if([0,7,20].includes(id))aqueduct(y-375-100*(1-level),[358,540,248][level],blend(ridge,valley,.36));
 }else{
   grad(base,y-base,[ink,blend(ridge,ink,.45),ridge,ink]);
 }
 const top=level?y-862:230;
 const span=y-top;
 const water=[1,4,8,10,13,16].includes(id);
 if(water){
   grad(y-225,220,[blend(valley,haze,.43),valley,ridge,ink]);
   for(let j=0;j<2900;j++)box(rand()*W,y-224+rand()*180,rand()*100,rand()*3,pick([sun+'80',haze+'64',ridge+'72']));
 }
 switch(style){
 case 'porch':
   for(let x=60;x<W;x+=1460){
     rod(x,y-727,x,y-45,10);orb(x,y-727,11,lamp);
     flags(x,y-713,1460,140);if(level!==2)stamp('U',x-160,fg-28,.63,false,.91);
   }
   if(!level)for(let i=0;i<15;i++){
     const x=rand()*W,b=rand()*1100+165;
     ell(x,b,106,62,fluff);ell(x,b-10,106,52,sun);
     for(let j=-80;j<=80;j+=40)ell(x+j,b,16,54,'#dd703f',5);
     line(x-68,b+22,x-32,b+95,3,ink);line(x+68,b+22,x+32,b+95,3,ink);box(x-36,b+82,72,29,roof)
   }
   break;
 case 'koi':
   for(let x=80;x<W;x+=713){
    const z=top+rand()*span*.42;rod(x,z,x,y-112,8);
    for(let n=0;n<3;n++){
     const b=z+67*n,col=['#cf4534','#2c78b5','#f6a12a'][n],r=285-n*46;
     line(x,b,x+45,b+14,2,ink);
     poly([[x+40,b-9],[x+r-47,b+8],[x+r,b-7],[x+r-21,b+21],[x+r,b+43],[x+r-47,b+30],[x+40,b+35]],col);
     for(let q=0;q<5;q++)ell(x+89+q*22,b+15+q*1.2,9,12,sun,2);
     orb(x+57,b+10,12,'#fffbe6');orb(x+55,b+9,7,ink);
    }
   }
   break;
 case 'blast':case 'gear':
   for(let x=0;x<W;x+=style==='gear'?608:1040){
     let z=top+rand()*span*.32;
     rod(x,z,x,y,63,'#874835');
     for(let i=0;i<7;i++){box(x-44,z+i*101,88,18,ink);box(x-45,z+i*101,91,3,lamp)}
     if(id===14||level===2){wheel(x+202,z+221,203+rand()*78,true);wheel(x+470,z+352,105,true)}
     else{for(let j=0;j<11;j++)orb(x+j*13,z-j*18,21+rand()*41,'#542b4273');glow(x,z,170,'#ff923380')}
   }
   for(let j=0;j<3;j++)rod(0,y-270-j*62,W,y-270-j*62,30,'#994b29');
   break;
 case 'orbit':case 'halo':
   for(let x=180;x<W;x+=1390){
    const z=top+span*(.22+rand()*.27),r=level?190:314;
    glow(x,z,r*1.8,sun+'84');orb(x,z,r*.52,sun);orb(x+22,z-16,r*.49,sky);
    for(let j=1;j<=4;j++){
      const a=x/1600+j*.19;
      ell(x,z,r*1.7,r*.25*j,lamp,2,a);star(x+r*1.7*Math.cos(a),z+r*1.7*Math.sin(a),11,sun);
    }
    if(id===10)crystal(x-210,y-138,90+rand()*108,'#cfabfa');
   }
   break;
 case 'canopy':case 'lily':case 'flute':
   for(let j=0;j<96;j++){
    const x=rand()*W,z=y-rand()*span*.96;
    if(id===13){
      const a=5+rand()*24;box(x,z,a,y-z,pick(['#337554','#235c47','#5ba448']));for(let b=z;b<y;b+=82)box(x-2,b,a+4,5,'#a1bc60');
      for(let v=0;v<14;v++)ell(x+rand()*96-48,z+rand()*136-68,53,9,pick(['#4b9544','#287052','#80bc45']),0,rand()*3)
    }else{
      const b=id===16?y-225+rand()*97:z;
      if(id!==16)line(x,b,x,y-95,6,'#398367');
      ell(x,b,108,24,'#1c5362');ell(x,b-5,105,23,'#519858');ell(x-35,b-10,50,10,'#a7c952');
      if(j%3===0)for(let a=-2;a<=2;a++)ell(x+13*a,b-39,14,43,pick(['#ef77a7','#fff1cb','#ffabbd']),0,.44*a)
    }
   }
   if(id===4||id===13)for(let x=30;x<W;x+=530+rand()*361)stamp(id===13?'Y':'a',x,fg-25,.52+rand()*.44,true,.87);
   break;
 case 'rime':case 'bow':
   if(id===17)for(let k=0;k<4;k++)for(let x=0;x<W;x+=6){
     const z=top+130*Math.sin(k+x/670)+49*Math.cos(x/90)+116*k;
     box(x,z,7,rand()*217+72,(k%2?'#15ffc6':'#778aff')+'2d')
   }
   for(let i=0;i<35;i++)if(id===5)crystal(rand()*W,fg,54+rand()*(level?124:255),pick(['#98eafd','#8bcdea','#64afe3']));else stamp('X',rand()*W,fg-27,rand()*.42+.16,false,.89);
   break;
 case 'velvet':case 'sleeper':
   for(let x=-68;x<W;x+=id===6?1400:880){
     const w=id===6?1400:880,z=y-(id===6?807:667);
     grad(z,604,[sky,haze,valley],x+46,w-96);
     for(let i=0;i<9;i++)box(x+rand()*(w-280)+70,z+rand()*429+55,rand()*166,3,sun);
     for(let i=1;i<4;i++)rod(x+w*i/4,z,x+w*i/4,z+550,13);
     rod(x,z+194,x+w,z+194,14);rod(x,z,x+w,z,29);
     if(id===6)for(let i=0;i<4;i++)ell(x+w*(2*i+1)/8,z,w/7,124,'#ac203c');
     curtain(x,z,182,639,'#c23142');curtain(x+w-169,z,169,639,'#c23142');
     line(x,z+424,x+179,z+409,11,lamp);line(x+w-169,z+410,x+w,z+424,11,lamp);
   }
   break;
 case 'type':
   for(let x=98;x<W;x+=777){rod(x,top,x,fg,67,'#eab389');box(x-121,top,242,51,'#ffeac0');box(x-89,top+54,178,29,lamp);for(let j=0;j<6;j++)paper(x+110+rand()*533,top+rand()*span,.16+rand(),sun)}
   break;
 case 'abyss':
   for(let i=0;i<29;i++){const x=rand()*W,b=top+rand()*span*.75;chain(x,base,b);ell(x,b+65,71,72,'#19505d');ell(x,b+65,67,67,'#c78e57',6);ell(x,b+65,44,44,'#5ad5ef');glow(x,b+65,158,'#13bedda8')}
   for(let i=0;i<344;i++)ell(rand()*W,top+span*rand(),4+rand()*11,7,fluff,1);
   break;
 case 'resin':
   for(let j=0;j<68;j++){
    const x=rand()*W;crystal(x,fg,77+rand()*231,pick(['#bc562b','#f3ac32','#b36220']));
    if(j%4===0)glow(x,y-210,229,'#ffe3508c')
   }
   break;
 case 'leather':
   for(let x=0;x<W;x+=1050){
     const z=top+rand()*346;
     rod(x,z,x,fg,18);line(x,z+24,x+1120,z+24,6,ink);
     for(let a=53;a<1040;a+=95){const u=x+a,l=rand()*105+80;box(u,z+24,54,l,pick(['#823d2b','#c65734','#d69553']));box(u+14,z+l-16,26,20,ink);box(u+17,z+l-13,20,14,lamp)}
   }break;
 case 'honey':
   for(let i=0;i<47;i++){
    const x=rand()*W,z=top+span*rand()*.8;for(let j=0;j<5;j++)honey(x+96*(j%2),z+j*56,63);
   }break;
 case 'shelf':
   for(let x=0;x<W;x+=470)shelf(x,base,470,y-base);
   for(let i=0;i<69;i++)paper(rand()*W,top+rand()*span,rand()*2,sun);
   break;
 case 'lantern':
   for(let j=0;j<3;j++)for(let x=-500;x<W;x+=950){
    let prev=0;
    for(let i=0;i<=50;i++){
     const b=top+j*152+Math.sin(Math.PI*i/50)*121,u=x+i*19;
     if(i)line(u-19,prev,u,b,3,ink);prev=b;
     if(i%5===0){
       box(u-16,b,32,72,lamp);ell(u,b+33,23,31,'#e3392b');ell(u,b+32,16,29,'#ff883c');line(u,b+68,u,b+86,4,'#ffd470');glow(u,b+35,68,'#ffbc446d')
     }
    }
   }break;
 case 'sunset':
   const x=3490,b=y-470;glow(x,b,880,'#ffd052c8');orb(x,b,258,'#fff196');
   for(let i=0;i<3;i++)for(let j=0;j<8;j++)stamp('b',350+j*1060+rand()*270,y-96-i*128,.18+rand()*.4,true,.63);
 }
 if(barrier==='rail')rail(fg);
 if(barrier==='rope'||barrier==='chain'){
   for(let x=0;x<W;x+=214){
     rod(x,fg-96,x,fg,13);for(let j=0;j<214;j+=2)box(x+j,fg-91+37*Math.sin(Math.PI*j/214),3,6,barrier==='rope'?'#d98c54':ink);
   }
 }
 if(['orchard','water','wax','jetty','brick'].includes(floor))for(let i=0;i<49;i++)greenery(rand()*W,fg,32+rand()*86);
 if(level===2)grad(base,span+40,[ink+'7c',ridge+'75',ink+'59']);
 // Spatial rhythms vary by site. Keep the central facade and the playable walk line clear.
 const center=gateX[id],stride=W/pattern.length;
 for(let j=0;j<pattern.length;j++){
   const key=pattern[j],x=Math.round((j+.44+rand()*.38)*stride);
   if(key==='.'||key==='@'||level===1&&Math.abs(x-center)<750)continue;
   stamp(key,x,fg+7,level===1?.88+rand()*.12:.57+rand()*.42,rand()>.55);
   if('UVWXbY'.includes(key)&&j%2)stamp(key,x+243,fg+4,.42+rand()*.19,true);
 }
 if(level===1){
   stamp('@'+id,center,fg+7);
   if(!id){stamp('c',2270,y-34,.56);stamp('h',5400,y-26,.43)}
 }
 deck(y,level);
 // Local materials below and on top of the footpath.
 if(floor==='water'||floor==='jetty'){
  grad(y+95,180,[haze,valley,ridge,ink]);
  for(let j=0;j<1650;j++)box(rand()*W,y+95+rand()*115,rand()*57,rand()*3,sun+'91');
  for(let x=0;x<W;x+=170+rand()*250)if(floor==='jetty')rod(x,y+63,x,y+179,32,'#93552f');else ell(x,y+106+rand()*60,rand()*57+24,11,'#76b468');
 }
 if(floor==='ice'){
   grad(y-47,133,['#d8f7ff','#8db2da','#e2faff']);for(let j=0;j<1150;j++)box(rand()*W,y-41+rand()*116,rand()*86,3,'#ffffff72');
   for(let x=0;x<W;x+=25)poly([[x-18,y+88],[x+17,y+88],[x+4,y+100+rand()*150]],pick(['#a7cff9','#73b3de','#c5f2ff']))
 }
 if(floor==='wax')for(let x=0;x<W;x+=84)honey(x,y+137,47);
 if(floor==='iron')for(let j=0;j<3;j++)rod(0,y+113+37*j,W,y+113+37*j,24,'#9e6037');
 if(floor==='inlay'||floor==='rug'){
   const col=floor==='inlay'?'#284880':'#a02037';
   box(0,y-20,W,68,col);for(let b of [-16,42])box(0,y+b,W,4,'#ffce78');
   for(let x=0;x<W;x+=77){star(x,y+12,7,lamp);ell(x,y+12,21,11,lamp,1)}
 }
 const props=['hgjo','ohn','ni','gk','oe','ni','kh','gm','n','k','o','in','od','on','n','kj','o','in','dk','hi','g'];
 for(let x=165;x<W;x+=620+rand()*820){
   if(level===1&&Math.abs(center-x)<605)continue;
   const k=pick(props[id]);stamp(k,x,y-28,k==='g'?.78:k==='e'||k==='d'?.39:.32,rand()>.5);
 }
 if(level)grad(base,108,[ink,ink+'00']);
}
module.exports={district,gateX};
