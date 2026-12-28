'use strict';
function maple(h,parent,base){
 const {T,V,rand,pick,n,color,group,batch,barkMat,tau}=h;
 const {sin,cos,max,min}=Math;
 const tree=group(parent),branches=[],heart=batch();
 // Radius is interpolated independently to keep the fork diameters under control.
 function limb(b,points,steps,sides,grain=false){
  const path=new T.CatmullRomCurve3(points.map(p=>V(...p)));
  const frame=path.computeFrenetFrames(steps,false),phase=rand(0,23),length=path.getLength();
  for(let i=0;i<=steps;i++){
   const t=i/steps,v=t*(points.length-1),j=min(points.length-2,Math.floor(v)),p=path.getPoint(t);
   const R=points[j][3]*(j+1-v)+points[j+1][3]*(v-j);
   for(let a=0;a<=sides;a++){
    const theta=tau*a/sides,f=theta+.42*sin(3*t+phase)+.57*t+.047*sin(t*15+phase);
    const ripple=sin(7*f+phase)*.097+cos(11*f)*.071+sin(19*f+6*t)*.042+sin(33*f+3*t)*.022;
    const wrinkle=n(3.7*cos(theta)+6*t+phase,3.7*sin(theta)+t*15);
    const r=R*(1+(grain?1:.34)*(ripple+wrinkle*.085));
    const q=p.clone().addScaledVector(frame.normals[i],r*cos(theta)).addScaledVector(frame.binormals[i],r*sin(theta));
    const k=color(grain?0x926e52:0x65402c).multiplyScalar(max(.24,.92+ripple*2.24+wrinkle*.32));
    if(q.y<2.08)k.lerp(color(0x5d622b),max(0,min(.78,(2.08-q.y)*1.42+wrinkle*.28)));
    const id=b.vertex(q,k,a/sides*min(1,points[0][3]*2.6),t*length*.63);
    if(i&&a)b.quad(id-sides-2,id-sides-1,id,id-1)
   }
  }
 }
 const trunk=[
 [-.68,1.43,.04,.61],[-.79,1.82,.02,.46],[-.99,2.23,-.07,.37],[-.89,2.58,-.09,.328],
 [-.48,2.94,.008,.294],[.08,3.21,.11,.265],[.34,3.52,.1,.23],[.21,3.87,0,.202],
 [-.21,4.24,-.072,.17],[-.24,4.54,-.09,.147],[.04,4.81,-.08,.13],[.38,5.05,.01,.106],
 [.42,5.36,.088,.089],[.16,5.59,.12,.06],[-.04,5.84,.06,.043],[.09,6.16,0,.017],[.23,6.31,.1,.001]];
 limb(heart,trunk,172,88,true);
 for(let i=0;i<16;i++){
  const a=i*tau/16,r=rand(.98,1.55),pts=[];
  for(let j=0;j<=6;j++){
   const t=j/6,d=r*t,w=a+.21*sin(t*7+i);
   const x=-.86+cos(w)*d,z=.02+sin(w)*d*.81;
   pts.push([x,j===0?2.01:base.ground(x,z)+(.32+rand(0,.12))*(1-t)**3-.033*t,z,.19*(1-t)**1.6+.007])
  }
  limb(heart,pts,27,15,true)
 }
 // Raised ridges crossing the bends and curling back into the bark.
 for(let j=0;j<7;j++){
  const pts=trunk.slice(0,10).map(([x,y,z,r],i)=>{
   const a=j*tau/7+i*.33;
   return [x+cos(a)*r*.87,y,z+sin(a)*r*.87,i===9?.001:r*(.19+.038*sin(i+j))]
  });
  limb(heart,pts,68,11,true)
 }
 heart.finish(tree,barkMat);
 // Each line is a continuous scaffold. Its final tuple defines the ellipsoid of new growth.
 const design=[
 [3,[-1.31,2.73,.02,.155],[-1.94,2.68,.22,.114],[-2.39,2.89,.31,.066],[-2.88,2.94,.46,.039],[-3.04,3.16,.48,1.06,.43,.87]],
 [4,[-1.04,3.18,-.38,.128],[-1.52,3.3,-.82,.074],[-1.71,3.65,-1.15,.041],[-1.89,3.78,-1.35,1.23,.51,.91]],
 [4,[-.87,3.15,.59,.094],[-1.34,3.07,1,.061],[-1.46,3.36,1.34,.032],[-1.72,3.48,1.49,.88,.41,.85]],
 [5,[.69,3.06,-.33,.133],[1.3,2.96,-.48,.105],[1.91,3.14,-.62,.057],[2.36,3.1,-.55,.03],[2.71,3.23,-.62,1.28,.44,.85]],
 [6,[.85,3.66,.21,.148],[1.36,3.51,.49,.104],[1.86,3.64,.69,.07],[2.25,3.94,.79,.041],[2.56,4.04,.91,1.13,.5,1.01]],
 [7,[.78,4.01,-.43,.12],[1.14,4.17,-.96,.075],[1.7,4.26,-1.36,.032],[1.99,4.44,-1.59,1.21,.52,.96]],
 [7,[.38,4.03,.57,.103],[.7,3.99,1.21,.075],[.98,4.21,1.61,.032],[1.11,4.29,1.91,.95,.46,.82]],
 [8,[-.79,4.11,.04,.122],[-1.29,4.24,.16,.093],[-1.87,4.23,.31,.054],[-2.23,4.47,.44,.032],[-2.52,4.61,.51,1.17,.54,.95]],
 [9,[-.21,4.74,-.69,.107],[-.69,4.77,-1.21,.084],[-.72,5,-1.7,.041],[-.93,5.12,-1.88,1.13,.53,.9]],
 [10,[-.32,4.94,.48,.084],[-.83,4.88,.9,.063],[-.98,5.11,1.36,.036],[-1.16,5.26,1.6,1.01,.49,.91]],
 [11,[.96,4.99,.04,.099],[1.32,5.13,-.16,.072],[1.81,5.19,-.24,.036],[2.06,5.39,-.15,1.07,.52,.99]],
 [12,[.76,5.46,.62,.069],[1.04,5.67,1.04,.029],[1.16,5.79,1.32,.89,.45,.84]],
 [13,[-.33,5.6,-.04,.063],[-.91,5.74,-.43,.042],[-1.38,5.93,-.5,1.02,.51,.95]],
 [14,[.25,5.94,-.43,.046],[.56,6.07,-.96,.026],[.74,6.27,-1.04,.94,.48,.78]],
 [14,[-.26,6.14,.27,.032],[-.41,6.32,.42,.024],[-.41,6.53,.48,1.02,.52,.89]]
 ];
 const palettes=[
 [0x576c24,0x9cae36,0xbed94d,0xdeea78,0xffba78],
 [0x163b24,0x215837,0x448033,0x78a338,0xb5cb55],
 [0x821622,0xb51d12,0xe4380a,0xf96612,0xffb324]
 ].map(r=>r.map(color));
 // Five folded lobes share a petiole. A separate tint for the tips picks up the light.
 function leaf(b,o,l,yaw,pitch,roll,tone){
  const direction=V(cos(yaw)*cos(pitch),sin(pitch),sin(yaw)*cos(pitch));
  const across=V(-sin(yaw),0,cos(yaw)).applyAxisAngle(direction,roll);
  const up=V().crossVectors(across,direction);
  for(let i=-2;i<=2;i++){
   const a=i*.65,r=l*(1-.103*i*i),d=direction.clone().multiplyScalar(cos(a)).addScaledVector(across,sin(a));
   const mid=o.clone().addScaledVector(d,r*.48).addScaledVector(up,r*.079);
   const offset=across.clone().multiplyScalar(cos(a)*r*.184).addScaledVector(direction,-sin(a)*r*.184);
   const id=b.vertex(o,color(0xffffff).multiplyScalar(.56),tone);
   b.vertex(mid.clone().add(offset),color(0xffffff).multiplyScalar(.94),tone);
   b.vertex(o.clone().addScaledVector(d,r),color(0xffffff).multiplyScalar(1.24),tone);
   b.vertex(mid.sub(offset),color(0xffffff).multiplyScalar(.84),tone);
   b.quad(id,id+1,id+2,id+3)
  }
 }
 function foliage(b,g){
  const leaves=b.finish(g,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,emissive:0x140400}));
  const {uv,color:c}=leaves.geometry.attributes,values=c.array.slice();
  // UV along each lobe for the vein, the original tint coordinate is saved separately.
  const tint=uv.array.slice();
  for(let i=0;i<uv.count;i+=4){
   uv.setXY(i,0,0);uv.setXY(i+1,-1,.48);uv.setXY(i+2,0,1);uv.setXY(i+3,1,.48)
  }
  leaves.material.defines={USE_UV:''};
  leaves.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float width=max(0.001, fwidth(vUv.x));
    float vein=1.-smoothstep(.035,.035+width,abs(vUv.x));
    diffuseColor.rgb*=1.+(.58*vein*(1.-vUv.y)+.09*sin(vUv.y*47.-abs(vUv.x)*5.))*(1.-smoothstep(.06,.45,width));`)
  };
  leaves.userData.paint=season=>{
   if(season===3){leaves.visible=false;return}
   leaves.visible=true;
   const palette=palettes[season];
   for(let i=0;i<c.count;i+=20){
    const t=tint[i*2],idx=Math.floor(t),k=palette[idx].clone().lerp(palette[idx+1],t-idx);
    for(let j=i;j<i+20;j++){const m=values[j*3];c.setXYZ(j,k.r*m,k.g*m,k.b*m)}
   }
   c.needsUpdate=true
  };
  return leaves
 }
 function sprig(b,p,q,r){
  const m=p.clone().lerp(q,.5).add(V(rand(-.063,.063),rand(-.097,.038),rand(-.064,.064)));
  limb(b,[[...p,r],[...m,r*.67],[...q,r*.22]],4,4)
 }
 for(const [id,...path] of design){
  const [x,y,z,w,height,depth]=path.pop(),basePoint=trunk[id].slice();
  basePoint[3]=path[0][3]*1.34;
  const g=group(tree),b=batch(),canopy=batch(),end=V(...path.at(-1));
  const branchTint=rand(-.61,.54);
  limb(b,[basePoint,...path],path.length*9,17,true);
  for(let i=0;i<12;i++){
   const a=i*2.4+rand(-.28,.28),r=Math.sqrt(i/12),tx=cos(a)*r*w,tz=sin(a)*r*depth;
   const center=V(x+tx,y+height*(.65-r*r)+rand(-.115,.115),z+tz);
   const start=i%3?end:V(...path.at(-2)),elbow=start.clone().lerp(center,.57);elbow.y-=rand(.075,.225);
   limb(b,[[...start,.027],[...elbow,.019],[...center,.009]],7,6);
   const tint=rand(-.59,.67)+branchTint;
   for(let j=0;j<8;j++){
    const theta=2.4*j+i,rho=rand(.18,.444);
    const bud=center.clone().add(V(cos(theta)*rho,rand(.068,.311)-rho*.29,sin(theta)*rho));
    const p=j%4?center:elbow;
    sprig(b,p,bud,.0096);
    for(let k=0;k<10;k++){
     const pivot=bud.clone().lerp(p,(k%5)*.134);
     const hue=max(.04,min(3.998,1.83+(pivot.y-y)*1.41+tint+rand(-1.26,1.26)));
     leaf(canopy,pivot,rand(.105,.225),theta+k*2.4+rand(-.45,.45),rand(-1.19,.88),rand(-1.13,1.13),hue)
    }
   }
  }
  const limbMesh=b.finish(g,barkMat.clone()),leaves=foliage(canopy,g);
  branches.push({g,limbMesh,leaves,center:V(x,y,z)})
 }
 const litter=batch();
 for(let i=0;i<53;i++){
  const [x,z]=base.spot();leaf(litter,V(x,base.ground(x,z)+.047,z),rand(.11,.209),rand(0,tau),rand(-.18,.16),rand(-.24,.24),rand(1,3.99))
 }
 const fallen=foliage(litter,tree);fallen.userData.paint(2);
 function season(index){
  for(const b of branches)b.leaves.userData.paint(index);
  fallen.visible=index===2
 }
 return {branches,season}
}
