'use strict';
function billiardRoom(T,scene,M){
 const {R,W,H}=Pool,{cloth,cushion,wood,brass,leather,ivory,dark,rand}=M;
 const tau=Math.PI*2;
 function group(g,x=0,y=0,z=0){const b=new T.Group();g.add(b);b.position.set(x,y,z);return b}
 function mesh(g,geometry,material,x,y,z){
  const o=new T.Mesh(geometry,material);g.add(o);o.position.set(x,y,z);return o
 }
 function box(g,m,x,y,z,w,d,h,r=.03){return mesh(g,r?new T.RoundedBoxGeometry(w,d,h,2,r):new T.BoxGeometry(w,d,h),m,x,y,z)}
 function disk(g,m,x,y,z,r,h,b=r,n=48,open=false){
  const o=mesh(g,new T.CylinderGeometry(r,b,h,n,1,open),m,x,y,z);o.rotation.x=Math.PI/2;return o
 }
 function ring(g,m,x,y,z,r,d){return mesh(g,new T.TorusGeometry(r,d,10,60),m,x,y,z)}
 function plane(g,m,x,y,z,w,h){return mesh(g,new T.PlaneGeometry(w,h),m,x,y,z)}
 const basic=(color)=>new T.MeshBasicMaterial({color});
 const table=group(scene),black=basic(0x020102);
 const baseWood=wood.clone();baseWood.color.setHex(0x4a1f14);
 box(table,dark,0,0,-.54,24.64,13.64,.81,.32);
 box(table,brass,0,0,-.16,24.72,13.72,.06,.023);
 box(table,baseWood,0,0,-.9,24.31,13.31,.3,.11);
 box(table,cloth,0,0,-.084,22.75,11.75,.168,.042);
 for(const sign of [-1,1]){
  const side=group(table,0,0,0);side.rotation.z=sign<0?Math.PI:0;
  for(let j of [-1,1]){
   box(side,wood,j*5.65,6.34,.128,10.06,1.042,.56,.099);
   box(side,brass,j*5.65,6.66,.405,10,.023,.012,0);
   for(let k of [1,2,3])box(side,ivory,j*k*2.75,6.246,.413,.119,.119,.017,.018).rotation.z=Math.PI/4
  }
  const short=group(side,11.84,0,0);short.rotation.z=Math.PI/2;
  box(short,wood,0,0,.128,10.01,1.049,.56,.099);
  box(short,brass,0,-.32,.405,9.94,.023,.012,0);
  for(let k of [-1,0,1])box(short,ivory,k*2.75,.09,.413,.119,.119,.017,.017).rotation.z=Math.PI/4;
  for(const j of [-1,1]){
   const cap=group(side,j*11.39,5.96,0);
   box(cap,leather,0,0,.11,1.94,1.83,.57,.39);
   for(let q of [-1,1]){
    disk(cap,brass,j*.62,q*.54,.402,.084,.026);
    box(cap,dark,j*.62,q*.54,.419,.114,.019,.01,0).rotation.z=j*q
   }
   box(side,brass,10.528*j,6.33,.13,.16,1.101,.573,.06);
   box(side,brass,11.83*j,4.955,.13,1.111,.16,.573,.06)
  }
  box(side,leather,0,6.185,.1,1.53,1.31,.57,.17);
  for(let j of [-1,1])box(side,brass,j*.762,6.33,.13,.139,1.08,.589,.06)
 }
 for(const {x,y} of Pool.pockets){
  disk(table,black,x,y,.411,.607,.03);
  const inside=leather.clone();inside.side=T.DoubleSide;
  disk(table,inside,x,y,.286,.65,.29,.59,60,true);
  ring(table,dark,x,y,.431,.618,.061);
  ring(table,brass,x,y,.404,.702,.022)
 }
 function cushionPart(points){
  const shape=new T.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
  mesh(table,new T.ExtrudeGeometry(shape,{depth:.311,bevelSize:.048,bevelThickness:.05,bevelSegments:4}),cushion,0,0,.04)
 }
 for(const i of [-1,1]){
  for(const j of [-1,1])cushionPart([[.744,5.544],[10.157,5.544],[10.604,5.966],[.55,5.966]].map(([x,y])=>[x*i,y*j]));
  cushionPart([[11.044,-4.644],[11.044,4.644],[11.48,5.061],[11.48,-5.061]].map(([x,y])=>[x*i,y]))
 }
 // A soft contact band along the cushions and the baulk markings.
 const felt=M.canvas(2048,1024);
 for(let i=0;i<4;i++){
  const grad=felt.createLinearGradient(0,0,0,44);grad.addColorStop(0,'#001115c2');grad.addColorStop(.27,'#0015174d');grad.addColorStop(1,'#00191600');
  felt.fillStyle=grad;felt.fillRect(0,0,2048,44);felt.translate(i%2?1024:2048,0);felt.rotate(Math.PI/2)
 }
 felt.strokeStyle='#eeffeb66';felt.lineWidth=1.5;felt.beginPath();felt.moveTo(512,0);felt.lineTo(512,1024);felt.stroke();
 felt.beginPath();felt.arc(512,512,169,Math.PI/2,Math.PI*1.5);felt.stroke();
 felt.fillStyle='#e3ffeb90';
 for(let x of [512,1536]){felt.beginPath();felt.arc(x,512,5,0,tau);felt.fill()}
 plane(table,new T.MeshBasicMaterial({map:M.tex(felt),transparent:true,depthWrite:false}),0,0,.003,22,11);
 const chalk=group(table,8.91,-6.24,.567);chalk.rotation.z=.48;
 box(chalk,brass,0,0,0,.38,.38,.314,.032);box(chalk,leather,0,0,0,.385,.385,.213);
 box(chalk,new T.MeshStandardMaterial({color:0x438fa9}),0,0,.16,.367,.367,.087);
 disk(chalk,dark,0,0,.205,.101,.003);
 const cue=group(scene);
 // Local negative X runs from the cue tip to the butt.
 function shaft(x,length,top,bottom,m){
  const o=disk(cue,m,-x-length*.5,0,0,top,length,bottom,32);o.rotation.set(0,0,-Math.PI/2)
 }
 shaft(0,.083,.056,.058,cushion);shaft(.083,.274,.059,.062,ivory);shaft(.357,5.43,.061,.107,ivory);
 shaft(5.78,.238,.108,.108,brass);shaft(6,2.51,.11,.129,wood);
 for(let k=0;k<9;k++)shaft(6.118+.22*k,.039,.136,.136,k%2?brass:dark);
 shaft(8.5,2.14,.134,.156,dark);shaft(10.64,.14,.153,.153,brass);shaft(10.78,.08,.16,.16,leather);
 const balls=[],macro=new T.SphereGeometry(R,80,56),small=new T.SphereGeometry(R,28,18);
 const shadowMat=new T.MeshBasicMaterial({map:M.ao,transparent:true,depthWrite:false});
 for(let id=0;id<=15;id++){
  const o=mesh(scene,macro,M.enamel(id),0,0,R);
  const ao=plane(scene,shadowMat,0,0,.012,1.39,1.39);
  const shade=plane(scene,shadowMat,0,0,.013,.843,.843);
  o.rotation.set(1.31,0,(rand()-.5)*.96,'ZXY');balls.push({o,ao,shade,rx:0,ry:0})
 }
 // Parquet and the distant bar behind the table.
 const floor=wood.clone();floor.color.setHex(0x371c1c);
 for(let i=0;i<32;i++)box(scene,floor,0,-26+1.66*i,-4.8,69,1.66,.32,.016);
 box(scene,leather,0,14,1,55,.28,16);
 for(let i=0;i<4;i++){
  box(scene,wood,0,12.74,.38+i*1.67,47,2,.19);
  box(scene,basic(i%2?0x71372a:0xad7741),0,12.13,.48+i*1.67,47,.074,.031)
 }
 const bottleMats=[0x054b3c,0x713617,0x255259,0x37251b].map(v=>new T.MeshStandardMaterial({color:v,metalness:.22,roughness:.18}));
 for(let j=0;j<120;j++){
  const z=.48+Math.floor(j/40)*1.67,x=(j%40-20)*.92;
  const m=bottleMats[j%4],h=.56+rand()*.53;
  disk(scene,m,x,12.79,z+h/2,.225,h,.236,12);
  disk(scene,m,x,12.79,z+h+.17,.079,.39,.14,12);
  disk(scene,j%5?ivory:brass,x,12.79,z+h*.54,.237,h*.36,.24,12)
 }
 for(let j=0;j<56;j++){
  const glow=new T.Sprite(new T.SpriteMaterial({map:M.halo,color:j%3?0xff8631:0xffdfbd,opacity:.8,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  const x=rand()*31-16,z=.54+rand()*5;
  glow.position.set(x,11.64,z);glow.scale.setScalar(rand()*.9+.25);scene.add(glow)
 }
 return {cue,balls,macro,small}
}
