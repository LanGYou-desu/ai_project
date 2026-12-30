'use strict';
// A living landmark. The head, crest city, ears and crown turn as a unit.
function SunHart(T,w,scene){
 const {group,oval,gem,cone,surface,mat,flat,limb,bake,spire,ring,rod,bronze,gold,stone,iron,moon,aura}=w;
 const {PI,sin,cos}=Math;
 const root=group(scene,86,5,-331),frame=group(root),head=group(root,-18,30,0);
 root.scale.setScalar(3.58);root.rotation.y=.34;
 const fleece=w.wild(0,3,2);
 const coat=mat(0xffecd5,fleece,{bumpMap:fleece,bumpScale:.035,shininess:12,emissive:0x160e09}),white=mat(0xfff8e6,null,{emissive:0x433523}),
 brow=mat(0xa5835b),horn=mat(0x725031,w.square(3,1,3),{emissive:0x1a0e08}),iris=flat(0xffdf78);
 const rand=Trail.random(616);
 const nocturne={value:0};
 // Reduced high-altitude haze and backscatter from the long guard hairs.
 function fur(material){
  material.onBeforeCompile=shader=>{
   shader.uniforms.darkness=nocturne;
   shader.fragmentShader='uniform float darkness;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 N=normalize(normal);
    float limb=1.0-abs(dot(N,normalize(vViewPosition)));
    vec3 border=mix(vec3(1.65,.93,.38),vec3(.15,.54,.93),darkness);
    float lift=max(0.,dot(N,normalize(vec3(-.54,.71,.42))));
    outgoingLight=outgoingLight*(.68+.39*lift)+border*(.21*lift+pow(limb,3.2)*.85);
    #include <opaque_fragment>
   `).replace('#include <fog_fragment>',`
    #ifdef USE_FOG
      gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*.18));
    #endif
   `)
  }
 }
 fur(coat);fur(white);
 horn.bumpMap=horn.map;horn.bumpScale=.09;horn.specular.set(0xb98b46);horn.shininess=23;
 horn.onBeforeCompile=shader=>shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',
  'gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*.21));');
 const soot=mat(0x2b2224),ochre=mat(0xab7550);
 // Cross-sections are [x, y, height radius, width radius].
 function loft(p,m,slices){
  const curve=new T.CatmullRomCurve3(slices.map(([x,y,r])=>new T.Vector3(x,y,r)),false,'catmullrom',.4);
  const widths=new T.CatmullRomCurve3(slices.map(([x,y,r,b])=>new T.Vector3(x,y,b)),false,'catmullrom',.4);
  surface(p,m,82,108,(u,v)=>{
   const q=curve.getPoint(v),a=u*PI*2;
   return [q.x,q.y+q.z*cos(a),-widths.getPoint(v).z*sin(a)]
  })
 }
 loft(frame,coat,[[-14,10,.22,.42],[-12,10,6,5],[-4,10,9.4,7.6],[10,9,8.4,7.4],[24,10,9.1,8],[31,10,7,6],[34,10,.17,.31]]);
 limb(frame,coat,[[-5,9,0],[-10,17,0],[-14,23,0],[-16,28.6,0],[-17,30,0]],8.6,3.5,52);
 for(let s of [-1,1]){
  oval(frame,coat,-5,8,4*s,6.4,8.4,4.4);
  oval(frame,coat,26,7,4*s,6.92,9.2,4.61);
  // Stagger the near and far legs. Separate hocks, fetlocks and split hooves
  // keep the silhouette readable even below the cloud layer.
  for(const rear of [true,false]){
   const path=rear?
    [[27,9,4*s],[23,1.6,5*s],[22+s*1.1,-2,5.4*s],[28+s*2,-8,5.7*s],[30+s*3,-11,5.8*s]]:
    [[-6,9,4*s],[-7,2,5*s],[-5,-1,5.4*s],[-7+s,-6,5.4*s],[-8+2*s,-10,5.7*s]];
   const [x,y,z]=path.at(-1),foot=x+(rear?-2:-1.3)*s;
   limb(frame,coat,path,rear?5.3:4,1.48,20);
   oval(frame,coat,x,y,z,1.68,2.65,1.52);
   limb(frame,coat,[[x,y,z],[x,y-4.4,z],[foot,-21,z],[foot-.52,-23.66,z]],1.47,.91,18);
   oval(frame,white,foot,-21.47,z,1.21,1.58,1.12);
   for(const k of [-1,1])oval(frame,soot,foot-.89,-24,z+k*.57,1.84,1.18,.664).rotation.z=.28
  }
 }
 loft(head,coat,[[-13.8,-1.28,.18,.22],[-13.08,-1.43,1.19,1.62],[-10.72,-1.42,1.63,1.9],[-7.42,-.68,2.31,2.29],[-4,.11,3.67,3.2],[-.8,.34,4.12,3.48],[2.72,.01,3.31,3.04],[4,.15,.16,.11]]);
 oval(head,soot,-13.28,-1.02,0,.98,.82,1.61);
 oval(head,white,-10,-2.49,0,3.53,.61,1.71);
 for(let s of [-1,1]){
  limb(head,brow,[[-13.6,-1.46,.71*s],[-12,-1.96,1.59*s],[-9,-2.01,1.79*s],[-7.78,-1.91,1.52*s]],.108,.035);
  oval(head,iron,-12.7,-.82,s*1.48,.47,.26,.11);
  oval(head,brow,-5.13,.79,s*2.95,1.36,.83,.25).rotation.z=.24;
  oval(head,iron,-5.17,.78,s*3.12,1.03,.61,.24).rotation.z=.22;
  oval(head,iris,-5.41,.8,s*3.33,.51,.44,.1);
  oval(head,iron,-5.56,.78,s*3.42,.26,.34,.06);
  limb(head,white,[[-7,.79,s*2.46],[-5,1.77,s*3.06],[-3.4,1.87,s*2.87]],.44,.061);
  limb(head,soot,[[-6.54,.41,2.61*s],[-5.92,1.13,3.21*s],[-5.25,1.39,3.29*s],[-4.58,1.22,3.29*s],[-3.71,1.39,3*s]],.101,.041);
  limb(head,ochre,[[-7.57,-.41,2.29*s],[-6.65,-.08,2.69*s],[-5.95,.38,3.08*s]],.07,.23);
  oval(head,w.sun,-5.73,1.02,s*3.45,.12,.11,.057);
  for(let j=0;j<6;j++)oval(head,white,-4.17+j*.39,-.06-.21*sin(j*.82),s*(3.22+.06*j),.12,.093,.09);
  const ear=group(head,1.33,2.07,s*1.81);
  ear.rotation.z=-.91;ear.rotation.x=s*.58;
  for(const side of [-1,1])surface(ear,side===1?white:brow,32,36,(u,v)=>{
   const a=PI*(side===1?u:1-u),r=1.78*sin(PI*v)**.76;
   return [side*r*.49*sin(a),v*8+1,r*cos(a)]
  });
  oval(ear,ochre,0,4.73,.8*s,.53,2.94,.86);
  limb(head,white,[[.31,2,s*2],[3,4,s*3],[7.23,6.73,s*6.34]],.94,.035);
  limb(head,bronze,[[-8.44,-1.45,2.12*s],[-7.29,-2.59,1.76*s],[-4.77,-3.28,2.47*s],[-1.14,-2.51,3.4*s],[1.57,1.63,3.31*s]],.083,.116);
  for(let k=0;k<7;k++){
   const x=-4.18+.54*k,y=-3.27+.71*(k/7)**2,z=(2.68+.15*k)*s;
   gem(head,gold,x,y,z,.145,.32,.137)
  }
  for(let j=0;j<3;j++)ring(head,gold,-2+j*.62,-1.3-j*.68,s*3.14,.45-j*.055);
  rod(head,gold,[-1.05,-2.5,3.17*s],[-1.05,-5.1,3.17*s],.064);
  gem(head,moon,-1.05,-5.6,3.18*s,.33,.94,.33)
 }
 // Layered tapered locks break the outline along the throat and nape.
 const mane=new T.BufferGeometry(),locks=[],norms=[],shades=[],indices=[];
 const rng=Trail.random(757);
 for(let i=0;i<9200;i++){
  const u=rng(),a=rng()*PI*2,l=(2.1+rng()*5.4)*(.66+u*.53),radius=3.84+u*4.21;
  const X=-16.74+u*10.8+cos(a)*radius,Y=29.3-u*18.5,Z=sin(a)*radius;
  const rear=cos(a)>.1, drift=rear?1.16:-.34,spread=.15+rng()*.41;
  const first=locks.length/3,tone=.53+.55*rng(),sway=.31*sin(a*6+u*9);
  for(let j=0;j<4;j++){
   const v=j/3,loft=1.29*sin(2*v),shade=tone*(.72+v*.43);
   for(const sign of [-1,1]){
    const off=sign*spread*(1-v)+sway*v;
    locks.push(X+cos(a)*loft+l*v*(drift+.62*v)+.13*sin(a*14+v*4)+off*sin(a),Y-v*l+sin(v*PI)*.27,Z+sin(a)*loft-off*cos(a));
    norms.push(cos(a)+.14*sign*sin(a),.18+.21*v,sin(a)-.14*sign*cos(a));
    shades.push(shade,shade*.92,shade*.78)
   }
   if(j){
    const k=first+2*j;
    indices.push(k-2,k-1,k,k,k-1,k+1)
   }
  }
 }
 for(const [attr,data] of [['position',locks],['normal',norms],['color',shades]])mane.setAttribute(attr,new T.Float32BufferAttribute(data,3));
 mane.setIndex(indices);
 const strands=mat(0xffecd9,null,{vertexColors:true,side:T.DoubleSide,emissive:0x201209});fur(strands);
 // Layer a shorter fringe along the cheeks and ridgeline.
 const tufts=new T.BufferGeometry(),vtx=[],normal=[];
 for(let i=0;i<4800;i++){
  const j=rng(),side=i%2?1:-1,long=i<3200;
  const x=long?-8+36*j:-23+6*j;
  const y=long?18.64-1.51*Math.sin(PI*j)**2:29.09-2.5*j;
  const z=(long?rng()*2.7:2.77-.58*rng())*side,len=(.21+rng())*(long?3.2:1.49);
  vtx.push(x,y,z,x+.45,y-.32,z+side*.09,x+len,y+(long?.63:-.62)*len+.17*sin(j*21),z+.16*side);
  for(let k=0;k<3;k++)normal.push(-.23,.8,.58*side)
 }
 tufts.setAttribute('position',new T.Float32BufferAttribute(vtx,3));tufts.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
 const fringe=mat(0xffe7bf,null,{side:T.DoubleSide});fur(fringe);
 // Hanging chains echo the seven nails of the story.
 for(let s of [-1,1]){
  for(let j=0;j<3;j++){
   const y=17.75+j*1.24,r=7-.36*j;
   limb(frame,j===1?bronze:gold,[[-10-r,y+3,0],[-10-r*.78,y+.64,r*.79*s],[-10,y,r*1.08*s],[-10+r*.73,y+1,r*.87*s],[-10+r,y+2,0]],.101,.099,6)
  }
  for(let j=0;j<7;j++){
   const x=-15.75+1.58*j,z=(7.65-.078*(j-3)**2)*s,y=16.1+.23*Math.abs(j-3);
   rod(frame,bronze,[x,y+2.48,z],[x,y,z],.052);
   gem(frame,gold,x,y,z,.32,.72,.32);
   gem(frame,moon,x,y,z+.24*s,.15,.45,.14)
  }
 }
 const crown=group(head);
 for(let s of [-1,1]){
  const r=s===1?1:.86;
  const main=[[0,3,2*s],[2,8,5*s],[5,11,10*s],[13,13,13*s],[23,13,17*s],[32,16,19*s],[37,24,21*s],[43,29,20*s]];
  limb(crown,horn,main,2.05,.13,28);
  for(let j=0;j<6;j++){
   const [x,y,z]=main[j+1],dx=j<2?-1:1;
   const h=(9+rand()*8)*r;
   limb(crown,horn,[[x,y,z],[x+dx*2,y+.39*h,z+s*3],[x+dx*5,y+.78*h,z+s*4],[x+dx*(4+rand()*5),y+h,z+s*6]],1.12-.092*j,.038);
   limb(crown,horn,[[x+dx*2,y+.39*h,z+s*3],[x+dx*1.4,y+.63*h,z+s*3],[x-dx*2,y+.83*h,z+s*3.8]],.51,.03)
  }
  limb(crown,horn,[[2,7,4*s],[-3,9,8*s],[-12,10,11*s],[-20,15,15*s],[-22,23,16*s]],1.4,.05,12);
  limb(crown,horn,[[-12,10,11*s],[-15,14,11*s],[-14,20,11*s]],.81,.05);
  limb(crown,horn,[[-20,15,15*s],[-26,19,17*s],[-31,21,18*s]],.76,.05)
 }
 // The city rests on a second tine, with a terraced stone causeway.
 limb(crown,horn,[[1,6,4],[6,9.8,11],[13,11,15],[23,11.2,17],[32,15.2,19]],1.78,.64,14);
 w.box(crown,stone,19,11.91,14.6,22.8,.82,6.1);
 w.box(crown,gold,19,12.19,14.6,23,.15,6.32);
 for(let k=0;k<12;k++){
  const x=8+k*2,r=1-Math.abs(x-19)/13;
  w.box(crown,bronze,x,11.32,14.5,1.96,.51,6.31);
  w.tube(crown,stone,x,11.31-r*.84,14.54,.94,.42+1.76*r);
  cone(crown,gold,x,10.94-2.5*r,14.54,.95,-2.82*r);
  for(const s of [-1,1]){
   const z=14.56+2.91*s;
   rod(crown,stone,[x,10.87,14.53],[x,11.42,z],.46,.28);
   rod(crown,gold,[x,11.37,z],[x,13.97,z],.094);
   gem(crown,w.sun,x,14.07,z,.153,.41,.153)
  }
 }
 limb(crown,horn,[[3,8,6],[11,10.14,12],[19,9.5,14.2],[27,10.92,15.73],[31,15,18]],1.89,.5,14);
 w.city.tower(crown,18.4,12.2,15.8,2.45,10.72,true,true);
 for(const x of [12.2,24.6])w.city.tower(crown,x,12.3,16.65,1.12,8.9,false,true);
 for(let j=0;j<23;j++){
  const x=9+rand()*20,z=12+rand()*5,h=2+rand()*5+(1-Math.abs(x-19)/12)*5.7;
  spire(crown,x,12,z,.39+rand()*.59,h,j%4===0)
 }
 for(let i=0;i<10;i++){
  const x=8+i*2.18;
  rod(crown,stone,[x,12,17],[x,16.2,17],.34);
  rod(crown,bronze,[x,16,17],[x+2.2,16,17],.26);
  limb(crown,w.marble,[[x,14,17.4],[x+.4,15.22,17.4],[x+1.1,15.78,17.4],[x+1.78,15.22,17.4],[x+2.18,14,17.4]],.23,.23,6)
 }
 bake(frame);bake(head);w.mesh(frame,mane,strands);
 const tuft=w.mesh(frame,tufts,fringe);tuft.castShadow=false;
 const dawn=flat(0xfff5ca,{fog:false}),eclipse=flat(0x101e36,{fog:false});
 const star=group(head,-10.1,16.2,13),sun=oval(star,dawn,0,0,0,4.36,4.36,4.36);
 const shine=aura(star,0xffbd43,0,0,0,45,1.08);
 for(let i=0;i<2;i++)ring(star,i?gold:w.sun,0,0,0,5.02+i*.97);
 for(let i=0;i<48;i++){
  const a=PI*i/24,r=i%6?6.68:7.92;
  rod(star,w.sun,[6.12*sin(a),6.12*cos(a),0],[r*sin(a),r*cos(a),0],i%6?.053:.115,.02)
 }
 bake(star);
 // The sun has a unique material and stays separate during batching.
 const position=new T.Vector3();
 let previous;
 return (t,night,quality)=>{
  if(quality!==previous){
   previous=quality;w.detail(root,quality);
   mane.setDrawRange(0,quality?Infinity:18*3500);
   tuft.visible=quality
  }
  nocturne.value=night;
  head.rotation.z=.026*sin(t*.34)-.032;head.position.y=30+.36*sin(t*.34);
  sun.material=night?eclipse:dawn;shine.material.color.set(night?0x81f8ff:0xffbc53);
  shine.material.opacity=(night?.54:1.46)+.08*sin(t*1.16);
  return star.getWorldPosition(position)
 }
}
