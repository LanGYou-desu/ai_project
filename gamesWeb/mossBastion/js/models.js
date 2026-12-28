'use strict';
function miniatures(T){
 const pi=Math.PI,tau=pi*2;
 let seed=888;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function group(parent,x=0,y=0,z=0,rot=0){
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rot;parent.add(g);return g
 }
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,flatShading:true});
 const geoCache=new Map();
 function cached(id,create){if(!geoCache.has(id))geoCache.set(id,create());return geoCache.get(id)}
 function put(g,geo,color,x,y,z){
  const m=new T.Mesh(geo,material);m.userData.tint=color;m.position.set(x,y,z);g.add(m);return m
 }
 function box(g,c,x,y,z,w,h,d){
  const m=put(g,cached('cube',()=>new T.BoxGeometry()),c,x,y,z);m.scale.set(w,h,d);return m
 }
 function drum(g,c,x,y,z,r,h,top=r,n=12){
  const key=n+'_'+(top/r).toFixed(4);
  const m=put(g,cached(key,()=>new T.CylinderGeometry(top/r,1,1,n)),c,x,y,z);m.scale.set(r,h,r);return m
 }
 function stone(g,c,x,y,z,w,h,d,detail=0){
  const m=put(g,cached('stone'+detail,()=>new T.DodecahedronGeometry(1,detail)),c,x,y,z);
  m.scale.set(w,h,d);m.rotation.set(rand()*.46,rand()*6,rand()*.42);return m
 }
 function beam(g,c,a,b,r,n=6){
  const u=new T.Vector3(...a),v=new T.Vector3(...b),p=u.clone().lerp(v,.5);
  const m=drum(g,c,p.x,p.y,p.z,r,u.distanceTo(v),r,n);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());return m
 }
 // Pack the fixed pieces of each miniature into a single vertex-coloured mesh.
 function merge(g,shadow=true){
  // Keep primitive indices and split normals. Allocate each GPU buffer only once.
  let vertices=0,indices=0;
  g.updateWorldMatrix(true,true);
  g.traverse(o=>{
   if(!o.isMesh)return;
   const geo=o.geometry;
   vertices+=geo.attributes.position.count;
   indices+=geo.index?.count??geo.attributes.position.count
  });
  const pos=new Float32Array(vertices*3),col=new Float32Array(pos.length),normal=new Float32Array(pos.length);
  const index=vertices<65536?new Uint16Array(indices):new Uint32Array(indices);
  const inv=g.matrixWorld.clone().invert(),m=new T.Matrix4(),nm=new T.Matrix3();
  const v=new T.Vector3(),color=new T.Color();
  let base=0,k=0;
  g.traverse(o=>{
   if(!o.isMesh)return;
   const {attributes:p,index:src}=o.geometry,count=p.position.count;
   m.multiplyMatrices(inv,o.matrixWorld);nm.getNormalMatrix(m);color.set(o.userData.tint);
   for(let i=0;i<count;i++){
    const offset=3*(base+i);
    v.fromBufferAttribute(p.position,i).applyMatrix4(m).toArray(pos,offset);
    v.fromBufferAttribute(p.normal,i).applyNormalMatrix(nm).toArray(normal,offset);
    color.toArray(col,offset)
   }
   if(src)for(let i=0;i<src.count;i++)index[k++]=base+src.getX(i);
   else for(let i=0;i<count;i++)index[k++]=base+i;
   base+=count
  });
  g.clear();
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(pos,3));
  geo.setAttribute('color',new T.BufferAttribute(col,3));
  geo.setAttribute('normal',new T.BufferAttribute(normal,3));
  geo.setIndex(new T.BufferAttribute(index,1));
  const o=new T.Mesh(geo,material);o.castShadow=shadow;o.receiveShadow=true;g.add(o);return o
 }
 const oak=0x713e29,wood=0xb46a39,plank=0xdf9653,cream=0xffe4b3,rock=0x8c8580,grey=0xb5aca0,ink=0x273142,navy=0x234463,
 teal=0x15877c,gold=0xffba32,white=0xfff8db,red=0xbf3527,scarlet=0xf64c27,slate=0x545465;
 const {cos,sin}=Math;
 function buds(g,x,y,z,n,r,c){
  for(let i=0;i<n;i++)stone(g,c,x+rand()*r*2-r,y+rand()*.08,z+rand()*r*2-r,.045,.055,.043)
 }
 function flag(g,x,y,z,scale=1,c=0xe42b22){
  const q=group(g,x,y,z);q.scale.setScalar(scale);
  drum(q,oak,0,.6,0,.035,1.4);stone(q,gold,0,1.36,0,.08,.11,.08);
  for(let j=0;j<9;j++){
   const z=sin(j*.69)*.09,d=1-j*.093;
   box(q,j===2?gold:c,j*.098+.08,1.035+z*.55,z,.117,.49*d,.058)
  }
 }
 function roof(g,x,y,z,r,h,tint=teal,n=8){
  for(let j=0;j<3;j++){
   const a=r*(1-j*.3),b=r*(.65-j*.3),Y=y+h*j/3;
   drum(g,j===0?navy:ink,x,Y,z,a,.076,a,n);
   drum(g,tint,x,Y+.032+h/6,z,a,h/3,b,n)
  }
  drum(g,gold,x,y+h+.05,z,.071,.18,.047,8)
 }
 function fort(g){
  const brick=0xd0c3a6;
  drum(g,rock,0,.14,0,2,.29,1.95,10);
  drum(g,cream,0,.32,0,1.92,.18,1.88,10);
  box(g,brick,.18,1.3,0,2.05,2.08,2.54);
  for(let i=0;i<4;i++){
   const q=group(g,0,0,0,i*pi/2);
   for(let j=-1;j<=1;j++){
    box(q,navy,j*.58,1.8,1.28,.18,.59,.048);
    box(q,cream,j*.58,1.48,1.31,.34,.106,.1);
    box(q,cream,j*.89,2.46,1.17,.47,.4,.34)
   }
   box(q,white,0,2.25,1.22,2.66,.16,.22);
  }
  for(const s of [-1,1]){
   const q=group(g,-.73,0,1.19*s);
   drum(q,grey,0,1.14,0,.52,1.65,.455,8);
   for(let k=0;k<4;k++)drum(q,k===3?cream:brick,0,.62+k*.46,0,.542,.105,.541,8);
   for(let j=0;j<6;j++){
    const p=group(q,0,0,0,j*tau/6);
    box(p,ink,0,1.6,.44,.12,.36,.08)
   }
   roof(q,0,2.12,0,.69,.96,0x2085a3);
   if(s===1)flag(q,0,3.2,0,.65);
  }
  const q=group(g,.485,0,-.26);
  drum(q,cream,0,2.13,0,.91,3.46,.86,8);
  for(const y of [2.55,3.5,3.81])drum(q,y===3.5?gold:brick,0,y,0,1.01,.117,1.03,8);
  for(let i=0;i<8;i++){
   const p=group(q,0,0,0,(i+.5)*tau/8);
   box(p,navy,0,3.094,.804,.28,.58,.1);box(p,0xffaa3d,0,3.13,.85,.129,.33,.05);
  }
  roof(q,0,3.9,0,1.26,1.53,0x267099);
  flag(q,0,5.42,0,1);
  box(g,ink,-1.029,.91,0,.19,1.61,1.17);
  for(let i=-3;i<=3;i++)box(g,i%2?oak:wood,-1.16,.89,i*.13,.2,1.41-abs(i)*.095,.118);
  // A segmented stone arch surrounds the recessed timber gate.
  for(let j=0;j<11;j++){
   const angle=(j+.5)*pi/11;
   const block=box(g,j===5?cream:j%2?brick:grey,-1.166,1.368+.564*sin(angle),.564*cos(angle),.265,j===5?.244:.181,.147);
   block.rotation.x=-angle
  }
  for(const sign of [-1,1]){
   for(let j=0;j<4;j++)box(g,j%2?brick:grey,-1.17,.51+j*.243,sign*.561,.26,.224,.18);
   for(const y of [.647,1.189]){
    box(g,ink,-1.274,y,sign*.311,.047,.066,.315);
    drum(g,gold,-1.306,y,sign*.232,.031,.049,.031,8).rotation.z=pi/2
   }
  }
  box(g,gold,-1.31,.95,0,.04,.12,.88);
  box(g,navy,.1,1.54,1.31,.59,1.24,.08);box(g,0x217ab4,.1,1.61,1.37,.47,.98,.06);
  box(g,gold,.1,1.61,1.42,.29,.29,.04).rotation.z=pi*.25
 }
 const abs=Math.abs;
 function portal(g){
  for(let s of [-1,1]){
   for(let i=0;i<7;i++){
    const a=i*.23;
    const p=group(g,0,.52,0);p.rotation.x=-s*a;
    box(p,i%2?slate:ink,0,0,s*1.11,.87,.275,.5);
    box(p,0xac385f,.45,0,s*1.19,.09,.19,.14)
   }
   box(g,slate,0,.355,s*1.08,1,.73,.68);
   drum(g,slate,0,.531,s*1.08,.538,.33,.466,5);
   for(let i=0;i<3;i++)drum(g,0xed4572,.51,.36,s*(1.31+i*.16),.125,.7+rand()*.8,0,5).rotation.x=.27*s
  }
  drum(g,0x391b4f,0,.47,0,1.121,.28,1.121,24).rotation.z=pi/2;
  for(let i=0;i<4;i++)drum(g,[0x6e2267,0xb92774,0x6c184e,0x32173f][i],.19+i*.05,.47,0,.966-i*.166,.08,.966-i*.166,16).rotation.z=pi/2;
  const skull=group(g,.24,1.89,0,1.47);
  box(skull,cream,0,0,0,.84,.56,.54);box(skull,cream,0,-.28,0,.49,.3,.36);
  for(let s of [-1,1]){
   box(skull,ink,s*.219,.02,.279,.21,.19,.03);
   box(skull,red,s*.218,.016,.31,.065,.081,.03);
   drum(skull,gold,s*.447,.201,0,.15,.53,0,6).rotation.z=-s*.66
  }
 }
 function base(g){
  drum(g,0x736354,0,.065,0,.99,.16,.963,12);
  drum(g,0xc5ab80,0,.165,0,.937,.134,.9,12);
  drum(g,0x927452,0,.233,0,.743,.033,.734,12);
  for(let i=0;i<12;i++){
   const p=group(g,0,0,0,i*pi/6);
   box(p,i%3?0xead09e:0xffdd94,0,.263,.797,.39,.129,.235)
  }
 }
 function tower(g,t){
  const {lv,type}=t,tint=[teal,0xc24823,0x2076a0,0x8843b2][type];
  const top=1.11+.22*lv;
  drum(g,rock,0,.505,0,.7,.6,.596,8);
  drum(g,tint,0,.632,0,.665,.139,.65,8);
  for(let i=0;i<8;i++){
   const p=group(g,0,0,0,i*pi/4);
   box(p,i%2?oak:wood,0,top*.66,.495,.21,top*.61,.21);
   box(p,gold,0,top*.85,.604,.156,.116,.084)
  }
  drum(g,oak,0,top-.126,0,.638,.35,.81,8);
  drum(g,lv>1?gold:plank,0,top+.03,0,.81,.106,.81,8);
  if(type===0){
   for(let s of [-1,1])for(let r of [-1,1])box(g,oak,.399*s,top+.411,.394*r,.124,.871,.124);
   drum(g,plank,0,top+.264,0,.637,.247,.623,8);
   roof(g,0,top+.84,0,.952,.83,tint);
   stone(g,cream,0,top+.56,.24,.21,.23,.2);
   stone(g,teal,0,top+.664,.24,.268,.24,.24);
   box(g,ink,0,top+.548,.422,.29,.092,.06);
   beam(g,oak,[-.537,top+.41,.71],[.537,top+.41,.71],.065);
   beam(g,slate,[0,top+.43,.32],[0,top+.43,1.06],.04);
   if(lv>1)flag(g,0,top+1.73,0,.59)
  }else if(type===1){
   box(g,red,0,top+.364,0,.9,.52,.64);
   const p=group(g,0,top+.595,.01);p.rotation.x=1.164;
   drum(p,ink,0,.21,0,.42,1.23,.35,10);
   for(let y of [-.08,.73])drum(p,gold,0,y,0,.435,.145,.435,10);
   drum(p,0x121525,0,.876,0,.254,.109,.254,10);
   for(let s of [-1,1])box(g,wood,s*.485,top+.32,0,.147,.57,.59)
  }else{
   drum(g,tint,0,top+.22,0,.52,.42,.39,8);
   const ice=type===2;
   for(let j=0;j<5;j++){
    const p=group(g,0,top+.4,0,j*tau/5);
    drum(p,ice?0x5bdeff:gold,0,.32,.51,.126,.86,0,5).rotation.x=.346
   }
   const c=ice?0x57eeff:0xcb64fc;
   drum(g,c,0,top+1.28,0,.448,.806,0,5);
   drum(g,ice?0x118dd6:0x7b30de,0,top+.61,0,.02,.54,.448,5);
   drum(g,white,0,top+.886,0,.448,.038,.448,5)
  }
  for(let i=0;i<lv;i++)box(g,gold,(i-(lv-1)/2)*.245,.81,.714,.147,.147,.082).rotation.z=pi*.25
 }
 function enemy(g,k){
  const body=[0x7ccf34,0xf05929,0x8994a0,0xe76fba,0x343259,0x604333][k];
  const horn=k===5;
  stone(g,body,0,.44,0,.45,.471,.412,1);stone(g,0x362136,0,.456,.284,.379,.241,.217,1);
  for(let s of [-1,1]){
   box(g,k===3?0x50fff0:0xffdd4b,s*.14,.456,.488,.093,.126,.044).rotation.z=.19*s;
   stone(g,body,s*.394,.291,.14,.157,.189,.176);
   if(k===2||horn)stone(g,slate,s*.401,.561,.06,.25,.25,.25);
   if(horn||k===1||k===4)drum(g,horn?gold:body,s*.29,.899,0,.13,.57,0,6).rotation.z=-s*.49;
   if(horn)drum(g,red,s*.537,.796,.05,.069,.38,0,6).rotation.z=-s*.43
  }
  if(k===2)drum(g,ink,0,.746,0,.532,.296,.282,7);
  if(k===0||k===3)for(let j=0;j<5;j++){
   const p=group(g,0,0,0,j*tau/5);
   stone(p,k===3?0xffd183:0x2d953d,0,.858,.199,.13,.075,.264)
  }
  if(k===1)stone(g,cream,0,.365,-.52,.18,.17,.39);
  if(k===4)drum(g,0x7752c0,0,.96,0,.44,.71,0,7);
  if(horn){drum(g,red,0,.795,0,.429,.16,.485,8);stone(g,gold,0,.793,.451,.121,.175,.108)}
 }
 return {group,box,drum,stone,beam,merge,rand,fort,portal,tower,enemy,base,buds,flag,material,seed:n=>seed=n}
}
