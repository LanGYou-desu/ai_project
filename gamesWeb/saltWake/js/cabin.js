'use strict';
function Cabin(T,w,scene){
 const {bevel,paint,mat,plain,group,mesh,box,tube,oval,ring,rod,cable,surface,batch,iron,black,ivory,red,gold,rubber,glass,brass,teal,oak,rust}=w;
 const {PI,sin,cos}=Math;
 const car=group(scene),body=group(car),dash=group(body,0,-.492,-1.04);
 dash.rotation.x=-.32;
 const cap=(p,m,x,y,z,r,h)=>{const a=tube(p,m,x,y,z,r,h);a.rotation.x=PI/2;return a};
 bevel(dash,teal,0,-.122,0,1.68,.51,.23,.038);
 bevel(dash,oak,0,-.128,.12,1.61,.45,.034,.012);
 rod(dash,brass,[-.79,.101,.133],[.79,.101,.133],.006,true);
 const patina=mat(0x203636,w.swatch(2),42,{specular:0x484641});
 const handle=mat(0x642b15,w.swatch(3,3,1),33,{specular:0x85614c});
 const swatches=paint(256,256,g=>{
  const v=g.createRadialGradient(128,128,50,128,128,128);
  v.addColorStop(0,'#0c0805');v.addColorStop(.51,'#100802be');v.addColorStop(1,'#10080200');
  g.fillStyle=v;g.fillRect(0,0,256,256)
 });
 const contact=new T.MeshBasicMaterial({map:swatches,transparent:true,depthWrite:false});
 const flat=new T.PlaneGeometry(1,1);
 for(const side of [-1,1]){
  bevel(dash,patina,side*.65,-.043,.14,.253,.25,.014,.006);
  for(let j=0;j<2;j++)for(let k=0;k<2;k++){
   const x=side*(.541+j*.216),y=.068-.219*k;
   cap(dash,brass,x,y,.149,.006,.006);
   box(dash,black,x,y,.153,.009,.0018,.001).rotation.z=.48*j-.76*k
  }
  const txt=paint(640,96,g=>{
   g.fillStyle='#e6d3a9';g.textAlign='center';g.font='bold 38px Georgia';
   (side<0?['LAMP','RADIO','FOG']:['TRIM','VENT','LOCK']).forEach((s,i)=>g.fillText(s,107+i*213,65))
  });
  mesh(dash,new T.PlaneGeometry(.23,.034),mat(0xffffff,txt,10,{transparent:true,depthWrite:false,emissive:0xa59974,emissiveMap:txt}),.65*side,-.134,.148)
 }
 for(const s of [-1,1]){
  rod(dash,brass,[.8*s,.116,.136],[.8*s,-.4,.136],.017,true);
  for(let i=0;i<=16;i++){
   if(i%4===0||i<3||i>13)cap(dash,brass,(i-8)*.093,s*.19-.122,.138,.009,.008)
  }
  bevel(body,teal,s*.84,-.68,-.86,.13,.56,1.68,.029);
  const stay=group(body,s*.87,-.237,-1.448);
  stay.rotation.z=-s*.31;stay.rotation.x=.22;
  for(const j of [-1,1]){
   rod(stay,brass,[j*.017,-.062,0],[j*.017,.099,0],.007,true);
   tube(stay,iron,0,j*.082,0,.026,.032);
   tube(stay,gold,0,j*.095,0,.027,.005)
  }
  ring(stay,brass,0,.138,0,.027,.007);
  cap(stay,gold,0,.14,0,.009,.04);
  for(let j=0;j<13;j++)tube(stay,iron,0,.165+j*.009,0,.014,.005);
  for(let j=0;j<3;j++)rod(body,brass,[s*.83,-.37,-1.29+j*.087],[s*.83,-.37,-1.25+j*.087],.051,true);
  rod(body,oak,[s*.83,-.37,-.06],[s*.83,-.37,-1.68],.046,true);
  for(let i=0;i<7;i++)rod(body,brass,[s*.83,-.37,-.71-i*.018],[s*.83,-.37,-.72-i*.018],.05,true);
  rod(body,iron,[s*.78,-.56,-1.62],[s*.32,-.71,-3.4],.026);
  rod(body,black,[s*.84,-.34,-1.47],[s*1.9,3,-.68],.012);
  rod(body,brass,[s*.84,-.34,-1.47],[s*.914,-.11,-1.416],.022,true);
  rod(body,iron,[s*.83,-.38,-1.51],[s*.78,-.38,-1.2],.048);
  cable(body,black,[[s*.7,-.55,-1.1],[s*.79,-.32,-1.22],[s*.96,-.4,-1.51],[s*1.08,-.84,-1.53]],.016);
  for(let i=0;i<5;i++)bevel(body,oak,s*(i+.5)*.114,-.66,-2.09,.111,.065,2.04,.005)
 }
 rod(body,oak,[.91,-.65,-1.24],[1.24,3,-1.18],.065,true);
 for(let i=0;i<5;i++)rod(body,brass,[.964,.01+i*.029,-1.23],[.967,.03+i*.029,-1.23],.071,true);
 // A waterproof mail case, leather straps, clasp and delivery stencil on the foredeck.
 const leather=mat(0x6c301c,w.swatch(0),18),seam=mat(0x311e16),canvas=mat(0x88745a,w.swatch(0));
 const bag=group(body,-.085,-.54,-2.25);bag.rotation.y=-.07;
 bevel(bag,leather,0,0,0,.74,.192,.48,.032);
 bevel(bag,canvas,0,.07,0,.752,.084,.49,.02);
 mesh(body,flat,contact,-.08,-.625,-2.22,1.27,1.02).rotation.x=-PI/2;
 for(let i=-24;i<25;i++)box(bag,ivory,i*.014,.097,.246,.008,.0018,.002);
 for(const s of [-1,1]){
  rod(bag,seam,[-.371,.11,s*.242],[.371,.11,s*.242],.012,true);
  rod(bag,seam,[.37*s,.11,-.24],[.37*s,.11,.24],.012,true);
  box(bag,leather,s*.253,.118,0,.069,.014,.51);
  box(bag,leather,s*.253,.014,.25,.069,.216,.019);
  for(const y of [-.06,.074]){
   bevel(bag,brass,s*.341,y,.239,.052,.05,.019,.007);
   cap(bag,iron,s*.342,y,.25,.005,.004)
  }
  bevel(bag,brass,s*.253,.068,.265,.079,.052,.008,.003);
  bevel(bag,brass,s*.253,.068,.276,.008,.038,.006,.002);
  rod(bag,brass,[s*.253-.041,.03,.269],[s*.253+.041,.03,.269],.005,true);
  box(bag,seam,s*.253,.068,.27,.058,.036,.007);
  for(let i=0;i<4;i++)cap(bag,gold,s*.253,.035-i*.027,.262,.005,.006)
 }
 cable(bag,leather,[[-.118,.126,0],[-.087,.154,0],[.087,.154,0],[.118,.126,0]],.016);
 for(let s of [-1,1])box(bag,brass,.122*s,.122,0,.049,.016,.054);
 const label=paint(512,144,g=>{
  g.fillStyle='#d4bb8c';g.fillRect(0,0,512,144);g.fillStyle=g.strokeStyle='#462d1d';g.lineWidth=3;g.strokeRect(8,8,496,128);
  g.font='bold 70px Georgia';g.textAlign='center';g.fillText('POST   /   041',256,95)
 });
 mesh(bag,new T.PlaneGeometry(.31,.09),mat(0xffffff,label),0,.043,.248);
 const rope=mat(0xd9bd8e,w.swatch(3,4,1));
 const coil=group(body,.447,-.614,-2.29);
 // Three twisted strands run continuously from the coil up to the cleat.
 for(let j=0;j<3;j++){
  const pts=[];
  for(let i=0;i<=960;i++){
   const a=i*PI/96,b=10*a+j*PI*2/3,d=.08+.005*cos(b);
   pts.push(new T.Vector3(d*cos(a),.0035*a+.005*sin(b),d*sin(a)))
  }
  mesh(coil,new T.TubeGeometry(new T.CatmullRomCurve3(pts),800,.006,5),rope,0,0,0)
 }
 cable(body,rope,[[.528,-.503,-2.29],[.536,-.535,-2.13],[.497,-.609,-1.95],[.49,-.591,-1.71]],.011);
 tube(body,brass,.488,-.599,-1.71,.026,.075);
 rod(body,brass,[.397,-.562,-1.71],[.567,-.562,-1.71],.014,true);
 for(let i=0;i<11;i++)for(let j=0;j<2;j++)tube(body,brass,(i-5)*.101,-.625,-3.04+.24*j,.009,.012,true);
 const cloth=mat(0xdb4322,w.swatch(0),4);
 surface(body,cloth,16,16,(u,v)=>[.997+u*2+v*.38,.21+v*4+.23*u,-1.23-.52*sin(u*2.4)-v*.07]);
 for(let i=0;i<2;i++)surface(body,ivory,12,2,(u,v)=>[.997+u*2+.038,.42+i*.069+v*.03+.23*u,-1.22-.52*sin(u*2.4)]);
 rod(body,ivory,[.99,.21,-1.23],[.06,3,-2],.009);
 rod(body,iron,[-.7,-.53,-1.5],[-1.23,.31,-1.37],.019,true);
 const dial=(type)=>{
  const t=paint(512,512,c=>{
   c.translate(256,256);c.fillStyle=type===1?'#decda4':'#152224';c.fillRect(-256,-256,512,512);
   c.fillStyle=c.strokeStyle=type===1?'#352819':'#fce1ab';
   c.textAlign='center';c.lineWidth=2;c.beginPath();c.arc(0,0,232,0,7);c.stroke();
   const count=type===1?72:50;
   for(let i=0;i<=(type===1?71:50);i++){
    c.save();const a=type===1?i*PI/36:(i-25)*.094;
    c.rotate(a);let big=i%(type===1?9:5)===0;
    c.fillRect(-2,-226,big?6:3,big?33:14);
    if(big){
     c.translate(0,-161);c.rotate(-a);
     c.font='bold 33px Georgia';c.fillText(type===1?['N','NE','E','SE','S','SW','W','NW'][i/9]:String(i*(type===0?4:2)),0,10)
    }
    c.restore()
   }
   c.font='bold 23px Georgia';c.fillText(['KM / H','ROSE','RESERVE'][type],0,101);
   c.font='18px Georgia';c.fillText('S  •  W    /    041',0,-75)
  });
  return mat(0xffffff,t,15,{emissive:0x362918,emissiveMap:t})
 };
 function instrument(x,r,type){
  const p=group(dash,x,-.018,.164);
  mesh(p,flat,contact,0,0,-.026,r*2.9,r*2.9);
  cap(p,rubber,0,0,0,r*1.11,.06);ring(p,brass,0,0,.039,r,.016);
  ring(p,gold,0,0,.047,r*.932,.004);
  ring(p,iron,0,0,.041,r+.016,.004);
  ring(p,gold,0,0,.042,r+.021,.0025);
  ring(p,rubber,0,0,.041,r*.885,.004);
  for(let i=0;i<8;i++){
   const a=i*PI/4;
   cap(p,gold,sin(a)*r,cos(a)*r,.054,.006,.005);
   box(p,black,sin(a)*r,cos(a)*r,.057,.007,.002,.001).rotation.z=a*.77
  }
  mesh(p,new T.CircleGeometry(r,64),dial(type),0,0,.035);
  for(let i=0;i<8;i++)cap(p,black,sin(i*.7854)*r,cos(i*.7854)*r,.055,.003,.003);
  cap(p,gold,0,0,.052,.012,.02);
  const crystal=paint(256,256,c=>{
   const grad=c.createLinearGradient(0,0,80,265);
   for(const [at,v] of [[0,.42],[.29,.12],[.3,.04],[.56,.01],[.93,.13],[1,.32]])grad.addColorStop(at,'rgba(255,241,202,'+v+')');
   c.fillStyle=grad;c.fillRect(0,0,256,256)
  });
  const cover=mesh(p,new T.CircleGeometry(r*.911,48),new T.MeshBasicMaterial({map:crystal,transparent:true,depthWrite:false}),0,0,.062);
  cover.renderOrder=4;
  const hand=group(car);
  return {hand,p,r}
 }
 const gauges=[instrument(-.372,.131,0),instrument(0,.145,1),instrument(.37,.116,2)];
 for(const s of [-1,1])for(let i=0;i<3;i++){
  const x=s*(.57+i*.077);
  cap(dash,iron,x,0,.158,.031,.045);ring(dash,gold,x,0,.183,.029,.002,24);cap(dash,brass,x,0,.19,.024,.024);
  rod(dash,black,[x,0,.19],[x,.036,.238],.01,true);oval(dash,i===0?red:ivory,x,.036,.238,.014,.021,.016);
  cap(dash,black,x,-.091,.152,.017,.011);
  ring(dash,brass,x,-.091,.157,.014,.0025,24);
  oval(dash,i===2?red:gold,x,-.091,.159,.011,.011,.008)
 }
 // Footwell and steering box are visible when the player looks down.
 box(body,iron,0,-1.22,-.42,1.72,.1,2.9);
 box(body,patina,0,-.961,-1.05,1.63,.6,.18);
 for(const s of [-1,1]){
  box(body,oak,s*.77,-.951,-.51,.068,.6,2.28);
  for(let j=0;j<7;j++)box(body,rubber,s*(j+.5)*.102,-1.152,-.44,.088,.028,1.8);
  rod(body,iron,[s*.27,-1.15,-.45],[s*.27,-.956,-.75],.024,true);
  const pedal=group(body,s*.27,-.99,-.704);pedal.rotation.x=-.65;
  bevel(pedal,brass,0,0,0,.145,.195,.031,.012);
  for(let j=-3;j<=3;j++)box(pedal,rubber,0,j*.026,.018,.127,.013,.008);
  cable(body,rubber,[[s*.67,-.73,-.95],[s*.693,-1,-.845],[s*.71,-1.12,-.65],[s*.71,-1.12,-.1]],.018)
 }
 rod(body,iron,[0,-.771,-1.1],[0,-.606,-.62],.062,true);
 const crest=paint(256,256,c=>{
  c.strokeStyle=c.fillStyle='#ebc78b';c.lineWidth=7;c.beginPath();
  for(let i=0;i<16;i++){
   const a=i*PI/8,r=i%2?26:i%4?69:104;
   c.lineTo(128+sin(a)*r,128+cos(a)*r)
  }
  c.closePath();c.fill()
 });
 const wheel=group(car,0,-.601,-.62),rotor=group(wheel);
 wheel.rotation.x=-.46;
 ring(rotor,handle,0,0,0,.299,.027,128);ring(rotor,brass,0,0,.023,.297,.005,96);
 for(let j=0;j<3;j++){
  const f=group(rotor);f.rotation.z=j*2*PI/3;
  box(f,iron,0,-.17,0,.047,.245,.018);box(f,brass,0,-.17,.011,.012,.245,.009);
  for(let i=-2;i<=2;i++){
   const a=i*.04;
   ring(f,black,sin(a)*.299,-cos(a)*.299,0,.028,.0035,20).rotation.set(0,PI/2,a)
  }
 }
 cap(rotor,brass,0,0,0,.083,.08);cap(rotor,black,0,0,.045,.062,.015);ring(rotor,gold,0,0,.055,.048,.003);
 mesh(rotor,new T.CircleGeometry(.045,32),mat(0xffffff,crest,10,{transparent:true}),0,0,.056);
 const grip=mat(0x271b15,w.swatch(0,2,1),23,{specular:0x65513d});
 for(let s of [-1,1]){
  const g=group(rotor);
  if(s===1)g.rotation.z=PI;
  mesh(g,new T.TorusGeometry(.299,.029,18,54,1.25),grip,0,0,0).rotation.z=-.625;
  for(let i=0;i<53;i++){
   const a=-.627+i*.024;
   const x=cos(a)*.299,y=sin(a)*.299;
   const joint=ring(g,i===0||i===52?gold:rubber,x,y,0,.029,i===0||i===52?.003:.0008,16);
   joint.rotation.set(PI/2,0,a,'ZXY');
   box(g,ivory,cos(a)*.286,sin(a)*.286,.026,.0018,.004,.0018).rotation.z=a+.45
  }
 }
 batch(body);batch(rotor);
 for(const [i,{hand,p,r}] of gauges.entries()){
  p.add(hand);hand.position.z=.044;
  box(hand,i===1?red:plain(0xff632e),0,r*.31,0,.007,r*.98,.004)
 }
 const pennant=surface(car,red,12,2,(u,v)=>[-1.23+u*.4,.31-.096*v,-1.37]);
 const pos=pennant.geometry.attributes.position;
 return {car,update(s,v,t){
  rotor.rotation.z=-v.steer*.9;
  gauges[0].hand.rotation.z=(.5-Math.abs(v.v)*.018)*4.7;
  gauges[1].hand.rotation.z=Course.wrap(s.h-v.wind);
  gauges[2].hand.rotation.z=(.5-v.charge)*4.7;
  const a=v.wind-s.h;
  const gust=.92+.07*sin(t*4.3);
  for(let i=0;i<pos.count;i++){
   const u=(i%13)/12;
   pos.setXYZ(i,-1.23+u*.48*sin(a)*gust,.31-.05*Math.floor(i/13)+.04*sin(u*8-t*11)*u,-1.37-u*.48*cos(a)*gust+.02*sin(t*8+u*9)*u)
  }
  pos.needsUpdate=true;pennant.geometry.computeVertexNormals();
 }}
}
