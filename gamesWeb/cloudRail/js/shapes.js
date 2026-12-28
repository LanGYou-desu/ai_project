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
 const cream=0xffefc5,red=0xce4330,roof=0x274359,ink=0x1d3442,oak=0x895035,plank=0xc78c54,white=0xfffcdf,glass=0x255266;
 let greens=[0x216452,0x439460,0x227364,0x589939,0x30704b];
 function pine(g,x,z,h){
  const c=greens[Math.floor(rand()*greens.length)];
  drum(g,oak,x,.22*h,z,.052*h,.44*h,.035*h,7);
  for(let i=0;i<3;i++)drum(g,i===2?new T.Color(c).multiplyScalar(1.28).getHex():c,x,h*(.416+i*.176),z,h*(.255-.041*i),h*.52,0,8)
 }
 function fence(g,x,z,n,rot=0){
  const f=group(g,x,0,z,rot);
  for(let i=0;i<=n;i++){
   box(f,oak,i*.42,.18,0,.087,.39,.085);
   box(f,cream,i*.42,.385,0,.094,.05,.09)
  }
  for(let i of [.12,.28])box(f,plank,n*.21,i,0,n*.42,.067,.053)
 }
 function roofPair(g,x,y,z,w,d,c){
  for(let side of [-1,1]){
   const p=group(g,x,y,z+side*d*.25);
   p.rotation.x=side*.55;
   box(p,oak,0,-.05,0,w,.12,d*.61);
   box(p,c,0,.042,0,w+.08,.11,d*.63);
   for(let a=-w/2;a<=w/2;a+=.165)box(p,red,a,.11,0,.032,.036,d*.63)
  }
  box(g,red,x,y+d*.158+.07,z,w+.14,.15,.125)
 }
 function station(g){
  box(g,0xa2927a,0,.16,-.99,4.16,.34,1.13);
  box(g,0xf4cd82,0,.35,-.98,4.22,.08,1.18);
  const h=group(g,0,.39,-1.23);
  box(h,cream,0,.65,0,3.2,1.3,1.34);
  for(const i of [-1,1]){
   box(h,red,0,.18,i*.68,3.22,.36,.07);
   for(let j=-2;j<=2;j++){
    box(h,oak,j*.62,.73,i*.705,.48,.84,.065);
    box(h,glass,j*.62,.77,i*.751,.36,.66,.05);
    box(h,cream,j*.62,.77,i*.79,.043,.66,.036);
    box(h,cream,j*.62,.77,i*.79,.36,.04,.036);
    box(h,oak,j*.62+.306,.67,i*.9,.072,1.43,.06)
   }
   box(h,oak,i*1.62,.7,0,.09,1.38,1.42);
   box(h,glass,i*1.68,.7,0,.05,.86,.7)
  }
  roofPair(h,0,1.61,0,3.75,2.2,0xd53a20);
  const q=group(h,-.54,0,.17);
  box(q,0xffda91,0,1.39,0,1,2.8,1);
  for(const y of [1.78,2.64,2.79])box(q,oak,0,y,0,1.13,.094,1.13);
  for(let i=0;i<4;i++){
   const p=group(q,0,2.228,0,i*pi/2);
   drum(p,ink,0,0,.54,.382,.094,.382,24).rotation.x=pi/2;
   drum(p,white,0,0,.6,.325,.05,.325,24).rotation.x=pi/2;
   for(let j=0;j<12;j++){
    box(p,ink,.27*sin(j*pi/6),.27*cos(j*pi/6),.63,.026,.05,.014).rotation.z=-j*pi/6
   }
   beam(p,ink,[0,0,.64],[.13,.15,.64],.023);
   beam(p,ink,[0,0,.64],[-.117,.018,.64],.026)
  }
  drum(q,roof,0,3.25,0,1,.88,.12,4).rotation.y=pi/4;
  drum(q,0xffb132,0,3.96,0,.03,.67);stone(q,0xffb132,0,3.67,0,.129,.129,.129);
  box(q,red,.27,4.13,0,.55,.26,.03);
  for(let i=0;i<4;i++){
   box(g,oak,1.77,.05+i*.05,-.17-i*.065,.45,.1+i*.09,.16)
  }
 }
 const sin=Math.sin,cos=Math.cos;
 function mill(g){
  drum(g,cream,0,1,0,.71,2,.48,10);
  for(let y of [.18,1.84,1.94])drum(g,oak,0,y,0,.765-.12*y,.105);
  drum(g,red,0,2.32,0,.75,.76,.024,10);
  box(g,oak,0,.343,.66,.413,.7,.09);box(g,glass,0,1.21,.585,.23,.31,.06);
  const hub=group(g,0,1.74,.86);
  for(let i=0;i<4;i++){
   const p=group(hub);p.rotation.z=i*pi*.5;
   box(p,oak,0,.8,0,.065,1.64,.08);
   box(p,white,-.157,1.04,0,.29,1.085,.045);
   for(let j=0;j<5;j++)box(p,plank,-.157,.5+j*.267,.04,.31,.035,.056)
  }
  drum(hub,0xf79d31,0,0,.071,.148,.22).rotation.x=pi/2;
  return hub
 }
 function engine(g,coach=false){
  const black=0x162339,gold=0xf2a728;
  box(g,black,0,.29,0,2,.18,.85);
  box(g,red,0,.43,0,2.04,.14,.92);
  if(coach){
   box(g,0x16706e,0,.93,0,1.87,.92,.932);
   box(g,ink,0,1.46,0,2.04,.17,1.12);
   for(const a of [-1,1]){
    box(g,gold,0,.76,a*.476,1.85,.067,.056);
    for(let i=-2;i<=2;i++){
     box(g,cream,i*.34,1.123,a*.486,.305,.436,.054);
     box(g,glass,i*.34,1.13,a*.52,.216,.322,.05)
    }
   }
  }else{
   box(g,red,-.602,.96,0,.794,.983,1);
   box(g,ink,-.60,1.52,0,.99,.158,1.22);
   box(g,0x305265,-.6,1.617,0,.94,.074,.873);
   box(g,glass,-.188,1.254,0,.034,.32,.71);
   for(let i of [-1,1]){
    box(g,gold,-.602,1.115,.51*i,.58,.51,.034);
    box(g,glass,-.602,1.115,.536*i,.463,.405,.045);
    box(g,gold,-.602,.662,.515*i,.32,.115,.037)
   }
   const pipe=(c,x,r,h)=>drum(g,c,x,.83,0,r,h,r,18).rotation.z=pi/2;
   pipe(black,.33,.397,1.15);
   for(let i of [0,.33,.87])pipe(gold,i,.408,.055);
   pipe(black,.94,.344,.084);pipe(red,.993,.246,.044);pipe(gold,1.02,.16,.07);
   drum(g,red,.141,1.26,0,.16,.307);
   drum(g,gold,.141,1.435,0,.166,.08);
   drum(g,black,.67,1.43,0,.135,.55,.193);
   drum(g,gold,.67,1.614,0,.212,.052);
   drum(g,black,.67,1.731,0,.262,.164);
   box(g,gold,.986,1.179,0,.179,.248,.256);box(g,white,1.089,1.18,0,.05,.19,.19);
   for(let i=-3;i<=3;i++)box(g,red,1.082,.254,i*.137,.089,.334,.082).rotation.z=.52
  }
  for(let s of [-1,1]){
   for(let i of [-.69,-.247,.233,.677]){
    for(let [c,r,a] of [[black,.228,.401],[red,.17,.457],[gold,.067,.5]])
     drum(g,c,i,.226,a*s,r,.105,r,14).rotation.x=pi/2
   }
   if(!coach){
    // Brass crank pins, spokes and coupling rod on the driving wheels.
    for(const x of [-.69,-.247,.233,.677]){
     for(let j=0;j<4;j++)box(g,black,x,.226,s*.516,.309,.029,.021).rotation.z=j*pi/4;
     drum(g,gold,x,.163,s*.603,.046,.061,.046,10).rotation.x=pi/2
    }
    box(g,cream,0,.163,s*.575,1.48,.061,.047);
    beam(g,gold,[.24,.163,s*.612],[.842,.29,s*.612],.027);
    box(g,black,.85,.301,s*.556,.34,.132,.169)
   }
  }
 }
 function balloon(g,color){
  for(let j=0;j<12;j++){
   let a=j*tau/12;
   const p=group(g,0,0,0,a);
   const mesh=put(p,cached('lobe',()=>new T.SphereGeometry(1,10,14)),j%2?cream:color,0,0,.81);
   mesh.scale.set(.37,1.33,.45);
   mesh.rotation.x=.13;
   if(j%3===0)beam(p,oak,[0,-.8,.84],[0,-1.96,.225],.023)
  }
  drum(g,color,0,-1.12,0,.351,.5,.92);
  drum(g,oak,0,-2.03,0,.292,.441,.346,8);
  drum(g,plank,0,-1.86,0,.357,.092,.372,8)
 }
 return {box,drum,stone,group,beam,pine,fence,station,mill,engine,balloon,merge,rand,seed:v=>seed=v,
   season:i=>{if(i===1)greens=[0xdc5223,0xed8922,0xf6a32a,0x8a963c,0xc74c26];if(i===2)greens=[0x9bbbbf,0x5e9baa,0x448697,0xc3e4ee]},
   material}
}
