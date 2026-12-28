'use strict';
function miniatures(T){
 const pi=Math.PI,tau=pi*2;
 let seed=888;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function group(parent,x=0,y=0,z=0,rot=0){
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rot;parent.add(g);return g
 }
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,flatShading:true});
 const night={value:0};
 material.onBeforeCompile=shader=>{
  shader.uniforms.night=night;
  shader.fragmentShader='uniform float night;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(abs(vColor.r-1.)<.002 && (abs(vColor.g-.429)<.01 || abs(vColor.g-.597)<.01))
    outgoingLight+=vec3(1.,.637,.116)*(.24+night);
   #include <opaque_fragment>
  `)
 };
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
 const greens=[0x42824b,0x74ac46,0x377759,0x9bbe4d,0x548642];
 function pine(g,x,z,h){
  const c=greens[Math.floor(rand()*greens.length)];
  drum(g,oak,x,.22*h,z,.052*h,.44*h,.035*h,7);
  for(let i=0;i<3;i++)drum(g,i===2?0x74a44b:c,x,h*(.416+i*.176),z,h*(.255-.041*i),h*.52,0,8)
 }
 function bush(g,x,z,h){
  drum(g,oak,x,.34*h,z,.066*h,.68*h,.042*h,7);
  const c=greens[Math.floor(rand()*greens.length)];
  stone(g,c,x,h*.77,z,h*.398,h*.44,h*.403);
  stone(g,0x94b83d,x-.14*h,h*.92,z+.06*h,h*.277,h*.274,h*.28)
 }
 function fence(g,x,z,n,side=0){
  const f=group(g,x,0,z,side);
  for(let i=0;i<n;i++)box(f,cream,i*.258,.13,0,.049,.26,.055);
  for(const h of [.084,.19])box(f,plank,.129*(n-1),h,0,.258*n,.038,.039)
 }
 function windowPane(g,x,y,z,s=.21,lit=false){
  box(g,cream,x,y,z,s+.065,s*1.34,.044);
  box(g,lit?0xffaf30:glass,x,y,z+.025,s,s*1.12,.034);
  box(g,cream,x,y,z+.044,.017,s*1.13,.014);
  box(g,cream,x,y+.021,z+.046,s,.014,.012);
  box(g,white,x,y-s*.68,z+.036,s+.096,.052,.076)
 }
 function hut(g,x,z,scale,tone=red,wall=cream,rot=0){
  const a=group(g,x,0,z,rot);a.scale.setScalar(scale);
  box(a,0x7c8275,0,.099,0,1.36,.198,1.04);
  box(a,wall,0,.494,0,1.32,.81,.99);
  box(a,oak,0,.844,0,1.36,.09,1.01);
  for(const j of [-1,1]){
   box(a,tone,0,1.023,.306*j,1.60,.103,.794).rotation.x=.627*j;
   for(let i=0;i<5;i++)box(a,tone,0,.81+.091*i,(.594-i*.125)*j,1.611,.052,.072).rotation.x=.627*j;
   for(let k of [-1,1])box(a,cream,k*.795,1.029,.309*j,.036,.095,.797).rotation.x=.627*j;
   const end=group(a,.667*j,0,0,j*pi/2);
   for(let i=0;i<7;i++)box(end,wall,0,.887+.058*i,0,.978-i*.136,.067,.032);
   windowPane(end,0,.533,.017,.224,true);
   diskVent(end)
  }
  function diskVent(e){drum(e,ink,0,1,.026,.076,.025,.076,12).rotation.x=pi/2}
  box(a,tone,0,1.29,0,1.64,.091,.11);
  box(a,0xf6d9ab,-.43,1.26,.17,.213,.47,.195);
  box(a,oak,-.43,1.49,.17,.265,.088,.243);
  box(a,ink,0,.415,.501,.276,.648,.044);
  box(a,tone,0,.397,.529,.215,.564,.032);
  box(a,0xffd035,.068,.407,.554,.034,.041,.028);
  windowPane(a,-.415,.51,.507);windowPane(a,.415,.51,.507,.21,true);
  for(let i=0;i<2;i++)box(a,0xb0a089,0,.052+i*.089,.732-i*.074,.476,.112,.265)
 }
 function tower(g,lv){
  const a=group(g,0,0,0,-.21);
  drum(a,0x66635b,0,.115,0,.94,.23,.90,16);
  drum(a,cream,0,.33,0,.764,.28,.72,20);
  for(let i=0;i<5;i++)drum(a,i%2?red:white,0,.76+i*.546,0,.707-i*.056,.551,.651-i*.056,24);
  drum(a,roof,0,3.28,0,.47,.23,.665,24);
  drum(a,ink,0,3.416,0,.712,.084,.712,28);
  for(let i=0;i<16;i++){
   const angle=i*tau/16;drum(a,ink,.65*Math.cos(angle),3.59,.65*Math.sin(angle),.015,.28,.015,6)
  }
  put(a,cached('ring',()=>new T.TorusGeometry(.65,.021,6,32)),ink,0,3.725,0).rotation.x=pi/2;
  drum(a,lv===3?0xffcb48:0x87bfba,0,3.769,0,.388,.61,.388,12);
  for(let j=0;j<8;j++)drum(a,roof,.388*Math.cos(j*pi/4),3.769,.388*Math.sin(j*pi/4),.027,.62,.027,6);
  drum(a,ink,0,4.109,0,.487,.095,.483,16);
  drum(a,red,0,4.294,0,.559,.342,.079,16);
  drum(a,ink,0,4.638,0,.036,.457,.025);
  stone(a,0xf9ba40,0,4.89,0,.077,.089,.077);
  box(a,ink,0,.613,.699,.353,.718,.125);
  box(a,red,0,.602,.767,.256,.629,.036);
  for(let i=0;i<3;i++)box(a,i%2?white:0xbba88a,0,.103+i*.061,1.062-i*.102,.54-i*.052,.073,.164);
  box(a,roof,0,1.001,.782,.524,.075,.334).rotation.x=.18;
  drum(a,0xffc632,.078,.611,.797,.027,.038,.027,8).rotation.x=pi/2;
  for(let i=0;i<8;i++){
   const post=group(a,0,0,0,i*pi/4);
   beam(post,ink,[0,3.366,.67],[0,3.041,.453],.026);
   box(post,roof,0,4.474,.28,.031,.037,.552).rotation.x=.603
  }
  for(let i=0;i<3;i++)windowPane(a,0,1.294+i*.599,.622-i*.062,.142,i<lv);
  for(let i=0;i<lv;i++)box(a,0xffc632,.506,.77+i*.21,.485,.112,.123,.12)
 }
 function mill(g,lv){
  drum(g,cream,0,.788,0,.664,1.536,.409,14);drum(g,roof,0,1.765,0,.588,.502,.043,16);
  drum(g,oak,0,1.479,0,.521,.108,.521);
  windowPane(g,0,.53,.606,.209,true);
  for(let i=0;i<4;i++)box(g,plank,0,.243*i+.2,-.596+i*.04,.139,.048,.105);
  if(lv>1)hut(g,-.603,.31,.51,roof)
 }
 function sails(g){
  for(let i=0;i<4;i++){
   const b=group(g);b.rotation.z=pi/2*i;
   box(b,oak,0,.614,0,.063,1.259,.058);
   box(b,cream,-.123,.839,0,.245,.781,.026);
   for(let j=0;j<5;j++)box(b,plank,-.116,.456+.188*j,.02,.287,.026,.038);
   box(b,red,-.122,1.183,.028,.245,.074,.026)
  }
  drum(g,oak,0,0,.072,.136,.208,.136).rotation.x=pi/2;merge(g,false)
 }
 function farm(g,lv){
  const a=group(g,0,0,0,.25);
  for(let i=-2;i<=2;i++){
   box(a,0x885534,i*.327,.036,0,.302,.077,1.29);
   for(let j=-3;j<=3;j++){
    const x=i*.327,z=j*.182;
    drum(a,lv===2?0xf0bf45:0x77a133,x,.172,z,.087,.281,.101,5);
    stone(a,i%2?0xffb526:0xb9d449,x,.302,z,.097,.094,.084)
   }
  }
  fence(a,-.895,.75,8);fence(a,-.895,-.75,8);
  if(lv>1)hut(g,.602,.394,.52,roof)
 }
 function yard(g,lv){
  hut(g,-.185,-.193,.924,roof,0xf0bc6e,.07);
  for(let i=0;i<5;i++){
   const a=drum(g,oak,.665,.12+Math.floor(i/2)*.195,.356+i%2*.235,.113,.725,.113,9);a.rotation.z=pi/2;
   drum(g,plank,1.03,a.position.y,a.position.z,.087,.018,.087,9).rotation.z=pi/2
  }
  box(g,plank,-.377,.485,.532,1.16,.085,.597).rotation.x=.22;
  for(let i of [-1,1])box(g,oak,-.377+i*.519,.21,.739,.063,.425,.063);
  if(lv>1)box(g,red,.423,1.033,-.38,.215,1.75,.228)
 }
 function dock(g,lv){
  for(let i=0;i<15;i++)box(g,plank,0,.071,i*.226-.446,1.072,.115,.212);
  for(let i=0;i<5;i++)for(let j of [-1,1])drum(g,oak,j*.484,-.251,i*.704-.323,.073,1.004,.075,8);
  hut(g,-.157,-.213,.756,red,0xf8dc92);
  box(g,0xdb7b34,.184,.323,1.429,.361,.41,.382);
  if(lv>1)for(let i=0;i<8;i++)box(g,plank,i*.22-.74,.089,2.585,.199,.125,1.095)
 }
 function boat(g,c=red){
  const body=drum(g,c,0,.087,0,.455,.244,.593,12);body.scale.z*=1.93;
  const deck=drum(g,cream,0,.212,0,.517,.029,.517,12);deck.scale.z*=1.936;
  box(g,oak,0,.337,.35,.754,.226,.592);
  box(g,cream,0,.617,.244,.684,.54,.614);
  box(g,glass,0,.68,.241,.695,.204,.631);
  box(g,roof,0,.927,.241,.808,.118,.805);
  drum(g,white,0,1.179,.241,.027,.78,.027);
  box(g,red,.129,1.471,.241,.284,.147,.056);
  for(const i of [-1,1]){
   box(g,white,i*.394,.393,-.312,.043,.271,.045);
   beam(g,cream,[i*.391,.529,-.311],[0,.525,-.927],.022)
  }
  merge(g,false)
 }
 return {night,group,box,put,drum,beam,merge,stone,pine,bush,fence,hut,tower,mill,sails,farm,yard,dock,boat,rand,seed:v=>seed=v}
}
