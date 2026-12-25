'use strict';
function buildInstrument(T,scene,M){
 const {gold,edge,brass,bronze,steel,black,lacquer,navy,wine,rose,wood,desk,leather,lume,paper,ruby,rand}=M;
 const pi=Math.PI,tau=pi*2,root=new T.Group();scene.add(root);
 const rot=(r,a)=>[r*Math.sin(a),r*Math.cos(a)];
 const group=(g,x=0,y=0,z=0)=>{let o=new T.Group();g.add(o);o.position.set(x,y,z);return o};
 const mesh=(g,geo,mat,x,y,z)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o};
 function box(g,x,y,z,w,d,h,m,b=.02){return mesh(g,b?new T.RoundedBoxGeometry(w,d,h,2,b):new T.BoxGeometry(w,d,h),m,x,y,z)}
 function cyl(g,x,y,z,r,h,m,n=64,r2=r){const o=mesh(g,new T.CylinderGeometry(r,r2,h,n),m,x,y,z);o.rotation.x=pi/2;return o}
 function ring(g,x,y,z,r,w,m,n=128){return mesh(g,new T.TorusGeometry(r,w,10,n),m,x,y,z)}
 function orb(g,x,y,z,r,m){return mesh(g,new T.SphereGeometry(r,24,16),m,x,y,z)}
 function plate(g,x,y,z,ro,ri,m,n=160){
  const geo=new T.RingGeometry(ri,ro,n),p=geo.attributes.position;
  for(let i=0;i<p.count;i++)geo.attributes.uv.setXY(i,p.getX(i)/ro*.5+.5,p.getY(i)/ro*.5+.5);
  const o=mesh(g,geo,m,x,y,z);o.castShadow=false;return o
 }
 function rect(g,x,y,z,w,h,m){let o=mesh(g,new T.PlaneGeometry(w,h),m,x,y,z);o.castShadow=false;return o}
 function wire(g,pts,r,m){return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),36,r,8,false),m,0,0,0)}
 function radial(g,count,r,z,fn,start=0){
  for(let i=0;i<count;i++){let a=start+i*tau/count,o=group(g,...rot(r,a),z);o.rotation.z=-a;fn(o,i)}
 }
 function screw(g,x,y,z,r=.064){
  const b=group(g,x,y,z);b.rotation.z=rand()*pi;
  cyl(b,0,0,0,r*1.15,.018,black,24);cyl(b,0,0,.014,r,.025,steel,24);
  box(b,0,0,.028,1.7*r,.26*r,.006,black,0)
 }
 function shade(g,x,y,z,w,h,opacity=.9){
  const c=M.canvas(128),gr=c.createRadialGradient(64,64,7,64,64,64);
  gr.addColorStop(0,'#110800');gr.addColorStop(.63,'#110800ee');gr.addColorStop(1,'#11080000');c.fillStyle=gr;c.fillRect(0,0,128,128);
  const mat=new T.MeshBasicMaterial({map:M.texture(c),transparent:true,opacity,depthWrite:false});
  rect(g,x,y,z,w,h,mat).receiveShadow=false
 }
 function flute(g,count,r,z,w,h,d,m){
  const inst=new T.InstancedMesh(new T.BoxGeometry(w,d,h),m,count),tmp=new T.Object3D();
  for(let i=0;i<count;i++){const a=tau*i/count;tmp.position.set(...rot(r,a),z);tmp.rotation.z=-a+.14;tmp.updateMatrix();inst.setMatrixAt(i,tmp.matrix)}
  inst.receiveShadow=true;g.add(inst)
 }
 function pointer(g,x,y,z,w,h,mat){
  const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,-h);s.closePath();
  return mesh(g,new T.ExtrudeGeometry(s,{depth:.021,bevelSegments:3,bevelSize:.008,bevelThickness:.008}),mat,x,y,z)
 }
 // Walnut desk, worn leather mat, brass rim. Props are actual solids around the instrument.
 for(let j=-6;j<7;j++){
  const m=desk.clone();m.map=m.map.clone();m.map.repeat.set(1.9,.75);m.map.offset.set(rand(),rand());
  box(root,0,j*2.16,-.17,32,2.16,.32,m,.024)
 }
 const chart=group(root,-4.2,.48,.009);chart.rotation.z=.33;rect(chart,0,0,.001,7.2,7.05,M.map());
 const mat=group(root,1.55,-.72,.022);mat.rotation.z=-.16;
 box(mat,0,0,.018,10.1,7.16,.046,leather,.02);
 for(let j=0;j<2;j++)for(let a of [-1,1]){
  box(mat,0,(3.41+j*.055)*a,.044,9.8,.013,.004,bronze,0);
  box(mat,(4.9-j*.04)*a,0,.044,.012,6.86,.004,bronze,0)
 }
 // Telescope, chain, pen and field notebook.
 function spyglass(x,y,angle,len,r){
  const g=group(root,x,y,r+.1);g.rotation.z=angle;
  const a=group(g);a.rotation.x=pi/2;
  for(let i=0;i<4;i++){
   const u=r*(1-i*.14),d=len*[.48,.24,.2,.08][i],z=len*[-.26,.1,.32,.46][i];
   cyl(a,0,0,z,u,d,i===0?leather:i===3?black:brass);
   for(let k of [-1,1]){cyl(a,0,0,z+k*(d/2-.05),u+.032,.1,gold);ring(a,0,0,z+k*d/2,u,.022,edge,64)}
   if(i===0)for(let k=-1;k<=1;k++)ring(a,0,0,z+k*.09,u,.014,brass,64)
  }
  cyl(a,0,0,len/2+.03,r*.51,.05,navy)
 }
 spyglass(-4.6,2.4,-.58,6,.4);
 const book=group(root,4.73,-.35,.34);book.rotation.z=.24;
 box(book,0,0,0,3.68,5.9,.33,paper,.06);
 for(let a of [-1,1])box(book,0,0,a*.192,3.82,6.02,.085,wine,.04);
 cyl(book,-1.86,0,0,.237,6,bronze).rotation.x=0;
 for(let j=0;j<2;j++){
  for(let a of [-1,1]){
   box(book,0,(2.72+j*.07)*a,.237,3.3,.014,.005,edge,0);
   box(book,(1.55+j*.07)*a,0,.238,.012,5.55,.006,brass,0)
  }
 }
 rect(book,0,.93,.24,2.86,.45,M.label('M E R I D I A N','#581e14','#cf9f57',101));
 for(let j=0;j<3;j++)ring(book,0,-.57,.235,.71+j*.08,.012,gold,64);
 radial(book,8,.38,.244,o=>pointer(o,0,-.2,0,.12,.55,gold));
 const pen=group(root,3.75,-1.1,.78);pen.rotation.z=-.45;
 for(let [y,r,l,m] of [[0,.109,3.22,black],[1.24,.14,1.18,brass],[1.25,.147,.93,navy],[-1.47,.111,.06,gold],[-1.67,.075,.17,brass]]){
  cyl(pen,0,y,0,r,l,m).rotation.x=0
 }
 cyl(pen,0,-1.94,0,.078,.42,edge,32,.004).rotation.x=0;box(pen,0,1.3,.153,.048,.91,.05,gold);
 for(let i=0;i<48;i++){
  const x=-2.08-i*.108,y=-2.1-.77*Math.sin(i*.112);const l=ring(root,x,y,.128,.095,.018,i%3?gold:brass,18);
  l.scale.y=.66;l.rotation.set(i%2?1.19:0,0,.67*Math.cos(i*.112))
 }
 const pocket=group(root,-4.33,-1.25,.195);
 cyl(pocket,0,0,0,.64,.21,bronze);ring(pocket,0,0,.1,.6,.051,edge);plate(pocket,0,0,.115,.57,0,M.face(3,.57,0));
 ring(pocket,0,.76,0,.155,.033,gold);screw(pocket,0,0,.13);
 // Oil lamp with a wire guard.
 const lamp=group(root,3.3,4.35,.02);
 for(let [z,r,h,m] of [[.14,.83,.25,bronze],[.32,.72,.22,brass],[.57,.58,.41,bronze],[.85,.41,.24,gold],[1.12,.52,.2,black],[2.79,.56,.2,brass],[2.97,.4,.2,black]]){
  cyl(lamp,0,0,z,r,h,m);ring(lamp,0,0,z+h/2,r,.035,gold)
 }
 const flame=new T.MeshBasicMaterial({color:0xffd272});
 const lit=cyl(lamp,0,0,1.98,.385,1.6,flame);lit.castShadow=false;
 radial(lamp,8,.54,1.98,o=>cyl(o,0,0,0,.028,1.7,bronze,12));
 for(let i=0;i<5;i++)ring(lamp,0,0,1.26+i*.32,.548,.02,brass);
 const light=new T.PointLight(0xff9436,26,13,2);light.position.set(3.16,3.8,2.12);scene.add(light);
 const bloom=M.canvas(256),gradient=bloom.createRadialGradient(128,128,0,128,128,128);
 gradient.addColorStop(0,'#fff6cf');gradient.addColorStop(.19,'#ffba5999');gradient.addColorStop(.48,'#ff77002c');gradient.addColorStop(1,'#fe560000');
 bloom.fillStyle=gradient;bloom.fillRect(0,0,256,256);
 const sprite=new T.Sprite(new T.SpriteMaterial({map:M.texture(bloom),transparent:true,opacity:.79,depthWrite:false,blending:T.AdditiveBlending}));
 sprite.position.set(3.3,3.88,2.35);sprite.scale.setScalar(5);scene.add(sprite);
 // Machined case
 shade(root,0,0,.08,8.3,7.55);
 const body=group(root);
 for(const [z,r,h,m] of [[.19,2.86,.19,black],[.34,2.94,.18,brass],[.71,2.91,.71,wood],[.96,2.93,.08,bronze],[1.07,2.97,.15,gold],[1.17,2.92,.12,black],[1.23,2.82,.1,bronze]]){
  cyl(body,0,0,z,r,h,m,160);ring(body,0,0,z+h/2,r-.015,.026,m===wood?bronze:edge)
 }
 flute(body,200,2.942,1.14,.027,.115,.049,brass);
 radial(body,16,2.914,.7,(o,i)=>{
  box(o,0,0,0,i%2?.12:.25,.058,.58,i%2?bronze:gold);
  for(let k of [-1,1]){const pin=orb(o,0,.034,k*.17,.041,steel);pin.scale.y=.5}
 });
 for(let side of [-1,1]){
  const mount=group(body,side*2.98,0,.69);mount.rotation.y=side*pi/2;
  cyl(mount,0,0,0,.365,.4,bronze);cyl(mount,0,0,.22,.3,.25,gold);flute(mount,40,.304,.23,.021,.18,.04,brass);ring(mount,0,0,.34,.194,.028,edge)
 }
 for(let [r,m] of [[2.91,gold],[2.82,black],[2.79,edge],[2.56,black],[2.51,edge]])ring(body,0,0,1.285,r,.04,m);
 radial(body,36,2.674,1.28,(o,i)=>{
  if(i%3===0)screw(o,0,0,0,.077);
  else{box(o,0,0,.01,.18,.013,.015,gold,0);orb(o,0,0,.017,.019,steel)}
 });
 // Fixed bed and the three rotating work surfaces.
 const lower=group(body,0,0,1.302);
 cyl(lower,0,0,0,2.48,.033,black,160);
 const cover=group(body,0,0,1.69),works=group(body,0,0,1.39),stars=group(body,0,0,1.337);
 function turntable(g,z,r,mat){
  cyl(g,0,0,z,r,.066,mat,160);ring(g,0,0,z+.03,r-.03,.032,edge)
 }
 turntable(cover,0,2.49,black);
 for(let i=0;i<2;i++)ring(cover,0,0,.053,2.44+i*.03,.015,edge);
 const radii=[2.419,1.92,1.34,.792],rings=[];
 for(let i=0;i<3;i++){
  const r=radii[i],h=.07+.035*i,g=group(cover,0,0,h);
  rings.push(g);cyl(g,0,0,-.018,r,.044,brass,160);
  plate(g,0,0,.009,r,radii[i+1],M.face(i,r,radii[i+1]));
  ring(g,0,0,.007,r,.021,i?edge:gold);
  ring(g,0,0,.006,radii[i+1]+.024,.019,bronze)
 }
 cyl(cover,0,0,.15,.796,.085,black);ring(cover,0,0,.195,.775,.041,edge);
 plate(cover,0,0,.197,.743,0,M.face(3,.743,0));
 const gem=group(cover,0,0,.214);
 ring(gem,0,0,0,.215,.034,gold);orb(gem,0,0,0,.179,lume).scale.z=.62;
 radial(cover,4,2.52,.132,(o,i)=>{
  pointer(o,0,0,.019,.204,i?.17:.26,i?edge:rose);
  if(i===0)orb(o,0,-.08,.068,.049,ruby)
 });
 // Hinges and retaining claws.
 for(let x of [-.52,.52]){
  const b=group(body,x,2.51,1.44);box(b,0,0,0,.63,.35,.31,brass,.058);
  for(let j=-1;j<=1;j++)cyl(b,j*.21,0,.18,.126,.19,j===0?bronze:gold).rotation.set(0,0,pi/2);
  screw(b,0,-.15,.175)
 }

 const innerFace=plate(cover,0,0,-.04,2.38,.2,M.face(3,2.38,0));innerFace.rotation.x=pi;
 const hinge=group(body,0,2.51,1.69);hinge.add(cover);cover.position.set(0,-2.51,0);
 const track=group(body); // The gear tray travels out of the housing as a single drawer.
 track.add(works);
 const followers=[];
 flute(works,180,2.314,.04,.014,.015,.054,brass);
 const gearPositions=[[-1.32,.12],[0,.12],[1.32,.12]],gears=[];
 turntable(works,0,2.46,navy);
 for(let r of [2.37,2.26,2.2])ring(works,0,0,.041,r,.022,gold);
 function wheel(g,x,y,z,r,n,m,id=-1){
  const base=group(g,x,y,z);shade(g,x,y,z-.055,r*2.56,r*2.56);
  const outline=new T.Shape();
  for(let j=0;j<n;j++){
   for(let [shift,k] of [[-.5,.902],[-.28,.902],[-.19,1],[.18,1],[.27,.902],[.5,.902]]){
    const a=(j+shift+(id===1?.5:0))*tau/n,pt=rot(r*k,a);if(!j&&shift===-.5)outline.moveTo(...pt);else outline.lineTo(...pt)
   }
  }
  outline.closePath();
  for(let j=0;j<6;j++){
   const a=j*tau/6,hole=new T.Path();
   hole.absarc(0,0,.69*r,a+.121,a+.93,false);
   hole.absarc(0,0,.32*r,a+.81,a+.23,true);hole.closePath();outline.holes.push(hole)
  }
  mesh(base,new T.ExtrudeGeometry(outline,{depth:.048,bevelSegments:2,bevelSize:.0035,bevelThickness:.006,curveSegments:9}),m,0,0,0);
  ring(base,0,0,.052,.8*r,.013,edge,64);cyl(base,0,0,.043,r*.26,.078,bronze,36);screw(base,0,0,.089,r*.15);
  if(id>=0){
   gears.push(base);
   cyl(base,0,0,.059,r*.62,.026,black);
   ring(base,0,0,.08,r*.6,.019,gold);
   plate(base,0,0,.081,r*.58,r*.19,M.face(4,r*.58,0),64);
   orb(base,0,r*.793,.075,.075,ruby);ring(base,0,r*.793,.08,.081,.012,gold,24);
   pointer(g,x,y+r+.175,z+.068,.152,.16,edge)
  }
  return base
 }
 for(let [x,y,r] of [[-.53,1.34,.59],[.52,1.49,.48],[1.255,1.135,.322],[-1.56,-.848,.302],[-.818,-1.166,.494],[.83,-1.15,.494],[1.56,-.794,.27],[0,-1.53,.427]]){
  const cog=wheel(works,x,y,.093,r,24,r>.45?rose:gold);
  followers.push({cog,driver:x<-.65?0:x>.65?2:1,ratio:(Math.abs(y)>1.28?1:-1)*32/24});
  ring(cog,0,0,.079,r*.36,.014,steel,48);
  cyl(cog,0,0,.046,r*.364,.048,bronze,48)
 }
 gearPositions.forEach(([x,y],i)=>wheel(works,x,y,.105,.69,32,i===1?rose:gold,i));
 for(let d of [-1,1]){
  wire(works,[[d*2,-.66,.126],[d*1.75,-1.25,.126],[d*1.25,-1.78,.126],[d*.64,-2,.126]],.04,brass);
  screw(works,d*1.75,-1.25,.165,.09);screw(works,d*.64,-2,.165,.09)
 }
 box(works,0,-.815,.09,.816,.21,.072,bronze,.016);
 rect(works,0,-.815,.127,.777,.17,M.label('A     ·     B     ·     C','#1e2526','#ffe999',106));
 const sky=M.canvas(1280);sky.fillStyle='#08192e';sky.fillRect(0,0,1280,1280);
 sky.translate(640,640);
 for(let i=0;i<2700;i++)M.circle(sky,rand()**4*2.2+.1,'#e2f9ffaa',1,rand()*1280-640,rand()*1280-640,true);
 for(let i=1;i<=10;i++)M.circle(sky,60*i,'#b8dcd267',1.4);
 M.radiate(sky,36,i=>M.line(sky,0,-605,0,0,'#97c8d14a'));
 M.radiate(sky,180,i=>M.line(sky,0,-624,0,-(i%5?601:568),'#e4b767',i%5?1:3));
 for(let i=0;i<8;i++){
  let [x,y]=Vault.stars[i];
  M.letters(sky,Vault.starNames[i],x*260,-y*260+63,49,'#ffeaaa','SimSun','bold')
 }
 plate(stars,0,0,.013,2.472,0,M.print(sky));
 const beacons=Vault.stars.map(([x,y])=>{
  ring(stars,x,y,.047,.115,.018,gold,32);return orb(stars,x,y,.041,.088,steel)
 });
 const trail=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x85faff}));trail.visible=false;stars.add(trail);
 const key=group(stars,0,0,0);turntable(key,.06,.85,black);
 for(let i=0;i<5;i++)ring(key,0,0,.117,.43+i*.09,.023,i%2?rose:gold);
 cyl(key,0,0,.207,.35,.25,brass);const signal=orb(key,0,0,.35,.308,lume);signal.scale.z=.62;
 radial(key,8,.635,.148,o=>screw(o,0,0,0,.036));
 const beam=new T.PointLight(0x32dfff,0,5);key.add(beam);beam.position.z=.85;
 const targetR=[0,0,0],targetG=[0,0,0];
 let lid=0,slide=0,phase=0,flash=0,end=-1,pressed=false,raise=0;
 let sequence=[],elapsed=0;
 function transmit(code){
  elapsed=0;sequence=[];
  let t=0;
  for(const bit of code){
   const duration=bit?.61:.19;
   sequence.push([t,t+duration]);t+=duration+.26
  }
 }
 // Dust suspended around the lamp. It catches the light as the ship rolls.
 const dustGeo=new T.BufferGeometry(),pos=[];
 for(let i=0;i<200;i++)pos.push(rand()*13-6,rand()*10-3,rand()*3+1.1);
 dustGeo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 const dust=new T.Points(dustGeo,new T.PointsMaterial({map:M.texture(bloom),size:.068,transparent:true,depthWrite:false,opacity:.5,blending:T.AdditiveBlending}));
 scene.add(dust);
 function sync(s,instant=false){
  if(phase===3&&s.chapter===4&&!instant)transmit(s.pulse);
  else if(s.chapter!==4)sequence=[];
  phase=s.chapter;end=s.end;
  if(instant){raise=phase>=3?1:0;lid=phase>0?1:0;slide=phase>1?1:0}
  for(let i=0;i<3;i++){
   targetR[i]=s.rings[i]*tau/Vault.counts[i];targetG[i]=-s.gears[i]*tau/8;
   if(instant){rings[i].rotation.z=targetR[i];gears[i].rotation.z=targetG[i]}
  }
  beacons.forEach((o,i)=>o.material=s.trail.includes(i)?lume:steel);
  trail.visible=s.trail.length>1;
  trail.geometry.dispose();trail.geometry=new T.BufferGeometry().setFromPoints(s.trail.map(i=>new T.Vector3(...Vault.stars[i],.106)));
  key.visible=phase>=3;stars.visible=phase>=2;
  if(phase<2)track.visible=true;
  if(phase<1)hinge.visible=true
 }
 function tick(t,dt){
  const follow=(o,d)=>o.rotation.z+=Math.atan2(Math.sin(d-o.rotation.z),Math.cos(d-o.rotation.z))*(1-Math.exp(-dt*15));
  rings.forEach((o,i)=>follow(o,targetR[i]));gears.forEach((o,i)=>follow(o,targetG[i]));
  followers.forEach(({cog,driver,ratio})=>cog.rotation.z=gears[driver].rotation.z*ratio);
  dust.position.set(.23*Math.sin(.4*t),.1*Math.cos(.31*t),.31*Math.cos(.54*t));
  lid=Math.min(phase>0?1:0,lid+dt*.8);slide=Math.min(phase>1?1:0,slide+dt*.67);
  hinge.rotation.x=-1.99*lid*lid*(3-2*lid);
  const u=slide*slide*(3-2*slide);
  track.position.set(-7.3*u,0,.58*Math.min(1,slide*7)-.9*Math.max(0,slide-.75)*4);
  track.visible=slide<1;
  raise=phase>=3?Math.min(1,raise+dt*1.5):0;
  key.position.z=-.56*(1-raise)**2;
  elapsed+=dt;
  const active=pressed||sequence.some(([start,stop])=>elapsed>=start&&elapsed<stop);
  flash=active?.09:Math.max(0,flash-dt);
  signal.position.z=pressed?.28:.35;
  beam.intensity=end===1?0:end===0?5:flash>0?6:phase>=4?1.4+.65*Math.sin(t*2):0;
  sprite.visible=end!==1;flame.color.setHex(end===1?0x24170e:0xffd272);
  light.intensity=end===1?0:26+Math.sin(11*t)*.33+Math.cos(t*8)*.37;
  lume.emissiveIntensity=end===1?.2:flash>0?6:1.2+.34*Math.sin(t*2);
  return phase>=1&&lid<1||phase>=2&&slide<1||phase>=3&&raise<1
 }
 return {sync,tick,gearPositions,radii,press:v=>pressed=v,blink:long=>flash=long?.64:.19}
}
