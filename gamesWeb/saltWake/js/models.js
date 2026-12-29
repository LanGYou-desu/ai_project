'use strict';
function Workshop(T,atlas,sky){
 const {PI,sin,cos}=Math, tau=2*PI;
 function paint(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  t.wrapS=t.wrapT=T.RepeatWrapping;return t
 }
 function swatch(i,x=1,y=1){
  const w=atlas.width/2;
  const t=paint(512,512,g=>g.drawImage(atlas,(i%2)*w+4,Math.floor(i/2)*w+4,w-8,w-8,0,0,512,512));
  t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.repeat.set(x,y);return t
 }
 // Use the same panorama for the horizon and the worn metal's broad reflections.
 const reflection=new T.Texture(sky);reflection.colorSpace=T.SRGBColorSpace;
 reflection.wrapS=T.RepeatWrapping;reflection.needsUpdate=true;
 function polish(sh){
  sh.uniforms.panorama={value:reflection};
  sh.fragmentShader='uniform sampler2D panorama;\n'+sh.fragmentShader.replace('#include <envmap_fragment>',`
    vec3 V=normalize(vViewPosition);
    vec3 R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
    float F=pow(1.-max(0.,dot(normal,V)),4.);
    vec3 bounce=texture2D(panorama,vec2(.5+atan(R.x,-R.z)/6.283185,.05+abs(R.y)*.85),2.3).rgb;
    bounce=mix(vec3(.095,.054,.032)+bounce*.25,bounce,smoothstep(-.25,.02,R.y));
    float band=exp(-abs(R.y+.11)*15.);
    outgoingLight+=specular*(bounce+band*vec3(.66,.47,.3))*(.62+F*.62);
  `);
 }
 function mat(color,map=null,shine=10,opts={}){
  const m=new T.MeshPhongMaterial({color,map,shininess:shine,specular:shine>20?0xaca390:0x252426,...opts});
  if(shine>20)m.onBeforeCompile=polish;
  return m
 }
 const plain=color=>new T.MeshBasicMaterial({color});
 const iron=mat(0x33383a,null,36,{specular:0x525354}),black=mat(0x141c1e),ivory=mat(0xd7bf95),white=mat(0xfff8df),red=mat(0xc4401b),gold=mat(0xd4a15b,null,82,{specular:0xffdda0}),rubber=mat(0x171818),
 glass=mat(0x18323a,null,78),brass=mat(0x9e5d29,null,64,{specular:0xe9b773}),teal=mat(0xffffff,swatch(2,2,1),26),oak=mat(0xe1c2a1,swatch(3),28,{specular:0x574538}),
 rust=mat(0xffdac3,swatch(1,2,1)),hull=mat(0xe9d4bb,swatch(1,5,1)),cream=mat(0xffeed2,swatch(0,4,1)),blue=plain(0x43edff),glow=plain(0xffda77);
 for(const [m,k] of [[teal,.0014],[oak,.0018],[hull,.12],[rust,.04],[cream,.025]]){
  m.bumpMap=m.map;m.bumpScale=k
 }
 // A bevel follows all twelve edges. Normals come from the rounded profile, not a smoothed cube.
 const profiles=new Map();
 function bevel(p,m,x,y,z,sx,sy,sz,r){
  const key=[sx,sy,sz,r].join('/');
  let g=profiles.get(key);
  if(!g){
   g=new T.BoxGeometry(sx,sy,sz,6,6,6);
   const {position,normal,uv}=g.attributes,extent=[sx,sy,sz].map(d=>d*.5-r);
   const a=new T.Vector3(),b=new T.Vector3();
   for(let i=0;i<position.count;i++){
    a.fromBufferAttribute(position,i);
    for(let j=0;j<3;j++){
     const q=a.getComponent(j),h=extent[j];
     b.setComponent(j,Math.sign(q)*h);
     a.setComponent(j,Math.sign(q)*(h+r*Math.abs(q)/(h+r)))
    }
    a.sub(b).normalize();normal.setXYZ(i,a.x,a.y,a.z);a.multiplyScalar(r).add(b);
    position.setXYZ(i,a.x,a.y,a.z);
    const face=Math.floor(i/49);
    uv.setXY(i,.5+(face<2?a.z/sz:a.x/sx),.5+(face===2||face===3?a.z/sz:a.y/sy))
   }
   profiles.set(key,g)
  }
  return mesh(p,g,m,x,y,z)
 }
 const cube=new T.BoxGeometry(), ball=new T.SphereGeometry(1,24,16),bolt=new T.CylinderGeometry(1,1,1,8),cyl=new T.CylinderGeometry(1,1,1,32);
 function put(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
 const group=(p,...xyz)=>put(p,new T.Group(),...xyz);
 function mesh(p,g,m,x,y,z,w=1,h=1,d=1){
  const o=put(p,new T.Mesh(g,m),x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;return o
 }
 const box=(p,m,x,y,z,w,h,d)=>mesh(p,cube,m,x,y,z,w,h,d);
 const tube=(p,m,x,y,z,r,h,small=false)=>mesh(p,small?bolt:cyl,m,x,y,z,r,h,r);
 const oval=(p,m,x,y,z,w,h,d)=>mesh(p,ball,m,x,y,z,w,h,d);
 const rings=new Map();
 function ring(p,m,x,y,z,r,t,n=48){
  const k=[r,t,n].join('/');
  if(!rings.has(k))rings.set(k,new T.TorusGeometry(r,t,8,n));
  return mesh(p,rings.get(k),m,x,y,z)
 }
 function rod(p,m,a,b,r,fine=false){
  const u=new T.Vector3(...a),v=new T.Vector3(...b),c=u.clone().lerp(v,.5);
  const o=tube(p,m,c.x,c.y,c.z,r,u.distanceTo(v),!fine);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());return o
 }
 function cable(p,m,pts,r){
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),pts.length*4,r,6),m,0,0,0)
 }
 function surface(p,m,cols,rows,fn){
  const g=new T.PlaneGeometry(1,1,cols,rows),a=g.attributes.position;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)a.setXYZ(j*(cols+1)+i,...fn(i/cols,j/rows));
  g.computeVertexNormals();m=m.clone();m.side=T.DoubleSide;
  return mesh(p,g,m,0,0,0)
 }
 // Combine identical primitive/material pairs, keeping articulated parts separate.
 function batch(p){
  p.updateWorldMatrix(true,true);
  const inv=p.matrixWorld.clone().invert(),sets=new Map();
  p.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh)return;
   const key=o.geometry.id+'/'+o.material.id;
   if(!sets.has(key))sets.set(key,[]);sets.get(key).push(o)
  });
  for(const list of sets.values())if(list.length>1){
   const a=list[0],o=new T.InstancedMesh(a.geometry,a.material,list.length);
   list.forEach((b,i)=>{o.setMatrixAt(i,inv.clone().multiply(b.matrixWorld));b.removeFromParent()});
   p.add(o);o.castShadow=o.receiveShadow=true
  }
 }
 function flag(p,x,y,z,w,h,m=red){
  surface(p,m,9,3,(u,v)=>[x+u*w,y-h*v-u*.15*h,z+sin(u*8)*u*h*.24])
 }
 // The hull follows cross sections from the raked stem to the cruiser stern.
 // The shell plating, deck, fairleads and railings all use the same loft.
 const plating=paint(3072,704,(g,W,H)=>{
  const rand=Course.random(819);
  const b=atlas.width/2;
  for(let i=0;i<5;i++)g.drawImage(atlas,b+5,5,b-10,b-10,i*W/5,0,W/5,H);
  g.fillStyle='rgba(20,40,49,.61)';g.fillRect(0,0,W,457);
  g.fillStyle='rgba(152,53,29,.49)';g.fillRect(0,457,W,H);
  for(let i=0;i<16;i++){
   const y=i*44;
   for(let x=-90*(i%2);x<W;x+=180){
    g.fillStyle=rand()<.55?'#040f1835':'#ffe5c710';g.fillRect(x,y,180,44);
    g.strokeStyle='#15160fbb';g.lineWidth=2;g.strokeRect(x,y,180,44);
    g.strokeStyle='#e7d6ab65';g.lineWidth=1;g.strokeRect(x+1.5,y+1.5,177,41);
    for(let j=4;j<180;j+=8){
     g.fillStyle='#0d0c0b';g.fillRect(x+j,y+3,2,2);
     g.fillStyle='#ecd6a96f';g.fillRect(x+j,y+2,2,1)
    }
   }
  }
  g.fillStyle='#cbab79';g.fillRect(0,29,W,6);g.fillRect(0,42,W,2);
  for(let i=0;i<2300;i++){
   const x=rand()*W,y=rand()**3*H,w=1+rand()**4*16;
   const drips=g.createLinearGradient(0,y,0,y+rand()**2*250+5);
   drips.addColorStop(0,rand()<.5?'#b95120c0':'#1a120fb3');drips.addColorStop(1,'#a93c1000');
   g.fillStyle=drips;g.fillRect(x,y,w,270)
  }
  for(let i=0;i<35000;i++){
   g.fillStyle=rand()<.5?'#fcdbaa49':'#19130c5c';g.fillRect(rand()*W,rand()*H,rand()*3,rand()*4)
  }
  for(const x of [171,2882])for(let j=0;j<16;j++){
   g.fillStyle='#f6dbac';g.fillRect(x,335+j*12,j%2?6:10,2);
   if(!(j%2)){g.font='bold 12px Georgia';g.fillText(String(22-j/2),x+13,341+j*12)}
  }
 });
 const shell=mat(0xffffff,plating,14,{bumpMap:plating,bumpScale:.077});
 const nameplates=['WHITE STAR','ORPHEUS','WAYFARER'].map(label=>mat(0xffffff,paint(640,100,g=>{
  g.fillStyle='#f0dab2';g.font='bold 70px Georgia';g.textAlign='center';
  g.fillText(label,320,78)
 }),8,{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
 const ochre=mat(0xe28747,swatch(0,2,2)),lightSteel=mat(0xbbb3a2,swatch(0,5,1));
 function liner(p,n){
  const a=group(p,0,-3,0);a.rotation.z=-.052;a.rotation.x=-.14-n*.037;
  const point=(s,u,h=0,extra=0)=>{
   const bow=(1-u)**6,stern=u**8;
   const w=18*(1-(1-u)**3.55)**.77*(1-u**6)**.48;
   const beam=w*(1+.0014*h-.00022*h*h)+extra;
   return [(u-.5)*202-h*(bow*.36-stern*.34),30+h+bow*7+stern*2,s*beam]
  };
  const rim=(s,u,h=0)=>point(s,u,h,.07);
  surface(a,oak,94,3,(u,v)=>point(v*2-1,u));
  for(const s of [-1,1]){
   surface(a,shell,100,14,(u,v)=>point(s,u,-39*v));
   surface(a,nameplates[n===0?0:n===1?1:2],22,2,(u,v)=>point(s,.058+.112*(s>0?u:1-u),-4.8-2.32*v,.13));
   for(let i=1;i<78;i++){
    const u=i/78,b=(i+1)/78,q=rim(s,u);
    if(i%2||i<12||i>65)rod(a,iron,q,rim(s,u,1.46),.074);
    for(const h of [0,.69,1.43])rod(a,h===0?ivory:iron,rim(s,u,h),rim(s,b,h),h===0?.19:.065);
    if(i<5||i>74)continue;
    for(const h of [-4.45,-8.3,-12.15]){
     if(h===-4.45&&i<15||h===-12.15&&(i%6===0||i<11||i>66))continue;
     const pos=point(s,u,h,.1);
     rod(a,i%7===0?brass:iron,point(s,u,h,-.19),pos,.65);
     rod(a,i%11?black:glass,pos,point(s,u,h,.24),.495)
    }
   }
   const fair=point(s,.045,-8.6,.15);
   rod(a,iron,point(s,.045,-8.6,-.9),fair,1.86,true);
   rod(a,black,fair,point(s,.045,-8.6,.24),1.45,true);
   const chain=new T.CatmullRomCurve3([fair,[-92,18,s*10],[-96,6,s*13],[-109,-4,s*14],[-119,-7,s*14]].map(v=>new T.Vector3(...v)));
   const count=Math.ceil(chain.getLength()/1.12);
   for(let j=0;j<count;j++){
    const v=j/count,pt=chain.getPointAt(v),tangent=chain.getTangentAt(v);
    const link=ring(a,iron,pt.x,pt.y,pt.z,.49,.14,12);
    link.scale.y=1.72;link.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),tangent);
    if(j%2)link.rotateY(PI/2)
   }
   for(let j=0;j<3;j++){
    const l=132-j*11,y=32+j*4,z=s*(12.5-j);
    if(s===1){
     box(a,cream,3,y,0,l,4,25-j*2);
     box(a,iron,3,y+2,0,l+2,.43,26-j*2);
     box(a,ivory,3,y+2.24,0,l+2,.16,26-j*2)
    }
    for(let i=1;i<l/3;i++){
     const x=3-l/2+i*3;
     box(a,iron,x,y+.17,z,j===2?2.6:1.83,1.95,.21);
     box(a,i%8?black:glass,x,y+.2,z+s*.12,j===2?2.4:1.53,1.6,.12);
     if(j===0&&i%2===0)box(a,rust,x-1.48,y,z+s*.58,.19,4,.27)
    }
   }
   for(let i=0;i<6;i++){
    const x=-37+i*15;
    oval(a,ochre,x,40,s*13,6,1.65,2);
    oval(a,lightSteel,x,40.63,s*13,6.13,1.1,2.13);
    for(let j of [-1,1]){
     rod(a,iron,[x+j*4,37,10*s],[x+j*4,44,14*s],.18);
     rod(a,iron,[x+j*4,44,14*s],[x+j*4,40,s*15],.09)
    }
   }
  }
  box(a,ivory,-44,44,0,13,4,29);
  box(a,iron,-44,46.1,0,14,.54,30);
  for(let i=-6;i<=6;i++)box(a,glass,-50.55,44,i*2,.15,2,1.7);
  for(let s of [-1,1]){
   for(let i=0;i<5;i++)box(a,black,-49+i*2.4,44,s*14.54,1.8,2,.17);
   for(let j=0;j<3;j++){
    const x=s*(72+j*7);
    tube(a,rust,x,31,0,2.34,2);
    tube(a,iron,x,32,0,2.53,.4)
   }
  }
  for(let i=0;i<3;i++){
   const f=group(a,-25+i*29,42,0);f.rotation.z=-.13;
   tube(f,ochre,0,9,0,5.4,19);tube(f,black,0,18,0,5.6,4);
   tube(f,iron,0,20,0,5.79,.48);
   tube(f,iron,0,1,0,6.2,1.55);
   for(let j=0;j<5;j++)tube(f,rust,0,4+j*3,0,5.54,.24);
   for(let s of [-1,1]){
    tube(f,iron,-5.34,9,s*.62,.105,18);
    for(let dx of [-1,1])rod(f,iron,[0,16,0],[dx*9,0,s*11],.087)
   }
   for(let j=1;j<29;j++)rod(f,black,[-5.47,j*.61,-.62],[-5.47,j*.61,.62],.069)
  }
  for(let s of [-1,1]){
   const x=s*69;
   rod(a,rust,[x,28,0],[x+3,69,0],.5);
   rod(a,iron,[x+2,57,-7],[x+2,57,7],.21);
   tube(a,iron,x+2,55,0,2,.8);
   for(let b of [-1,1]){
    rod(a,iron,[x+3,66,0],[x-10*s,32,b*11],.09);
    rod(a,iron,[x+2,57,7*b],[x+13*s,32,8*b],.078);
    rod(a,rust,[x,34,0],[x+14*s,43,b*6],.26);
    rod(a,iron,[x+14*s,43,b*6],[x+2,55,0],.08)
   }
   rod(a,iron,[x+3,65,0],[s*97,33,0],.11)
  }
  for(let i=0;i<2;i++)cable(a,iron,[[-66,66-i*6,0],[0,60-i*7,0],[72,66-i*6,0]],.085);
  flag(a,-66,69,0,9,4)
 }
 function tower(p){
  const radius=y=>9-(y+1)*5/48;
  for(let j=0;j<10;j++){
   const y=j*4.8-1;
   mesh(p,new T.CylinderGeometry(radius(y+4.8),radius(y),4.8,48,1,true),j%2===1&&j<9?rust:lightSteel,0,y+2.4,0);
   tube(p,ivory,0,y,0,radius(y)+.098,.26);
   const b=group(p);b.rotation.y=j*1.56;
   const pane=group(b,0,y+2.4,radius(y+2.4));pane.rotation.x=-.104;
   box(pane,iron,0,0,0,1.62,2.45,.49);
   box(pane,glass,0,0,.27,1.31,2.22,.16);
   box(pane,ivory,0,0,.38,.094,2.12,.1);
   box(pane,ivory,0,0,.38,1.38,.09,.1);
   box(pane,cream,0,-1.32,.17,2.15,.27,.84);
  }
  tube(p,iron,0,1,0,9.23,2);
  box(p,rust,0,3,9,3.7,6,1.4);
  box(p,teal,0,2.64,9.8,2.94,5.28,.28);
  box(p,iron,0,6.14,9.5,5,.29,2.39);
  tube(p,rust,0,46,0,5.2,1.5);
  tube(p,iron,0,47,0,6.1,.76);
  tube(p,iron,0,48,0,3.58,1.6);
  const lantern=mat(0xfeb75c,null,14,{emissive:0xffa638});
  tube(p,lantern,0,51.65,0,2.95,5.62);
  for(let i=0;i<9;i++)tube(p,brass,0,49.14+i*.63,0,3.1,.104);
  for(let i=0;i<16;i++){
   const a=i*tau/16;
   tube(p,iron,3.53*cos(a),51,3.53*sin(a),.17,7,true);
   tube(p,iron,5.8*cos(a),48,5.8*sin(a),.089,2.62,true);
   rod(p,iron,[4.2*cos(a),43,4.2*sin(a)],[5.95*cos(a),47,5.95*sin(a)],.156)
  }
  for(const y of [48.34,49.25])ring(p,iron,0,y,0,5.8,.105).rotation.x=PI/2;
  tube(p,iron,0,54.61,0,4.25,.51);
  mesh(p,new T.ConeGeometry(4.8,5,32),rust,0,57,0);
  rod(p,iron,[0,58,0],[0,66,0],.13);flag(p,0,66,0,6,3)
 }
 function frame(p,x,z,w,h,bays){
  for(let i=0;i<4;i++){
   const a=[x+w*(i<2?-1:1),z+w*(i%3?-1:1)],b=[x+w*((i+1)%4<2?-1:1),z+w*((i+1)%3?-1:1)];
   tube(p,rust,a[0],h/2,a[1],w*.075,h,true);
   for(let j=0;j<bays;j++){
    const lo=h*j/bays,hi=lo+h/bays;
    for(let s of [0,1])rod(p,iron,[a[0],s?hi:lo,a[1]],[b[0],s?lo:hi,b[1]],w*.037);
    rod(p,rust,[a[0],hi,a[1]],[b[0],hi,b[1]],w*.06)
   }
  }
 }
 function rig(p,crane){
  frame(p,0,0,10,24,2);box(p,rust,0,24,0,31,2,28);box(p,teal,-6,28,1,13,7,10);
  frame(p,5,0,4,51,7);
  for(const s of [-1,1]){
   for(let j=0;j<3;j++)box(p,glass,-10+j*4,29,1+s*5.08,3.25,2.55,.21);
   for(let i=0;i<2;i++){
    rod(p,ivory,[-15,26+i,13.61*s],[15,26+i,13.61*s],.078);
    rod(p,iron,[14.7*s,26+i,-14],[14.7*s,26+i,14],.086)
   }
   for(let i=-5;i<=5;i++){
    tube(p,rust,i*2.95,26,13.61*s,.091,2.13,true);
    tube(p,iron,14.7*s,26,i*2.66,.091,2.18,true)
   }
   for(let j of [-1,1]){
    tube(p,cream,10*j,1,10*s,2.87,2);
    tube(p,iron,10*j,2.11,10*s,2.12,.41);
    tube(p,ochre,10*j,4,10*s,.99,3.36)
   }
  }
  box(p,rust,-6,31.68,1,14,.52,11);
  for(const x of [-2,-.67])tube(p,iron,x,25,4.33,.105,50,true);
  for(let i=0;i<74;i++)rod(p,iron,[-2,i*.68,4.33],[-.67,i*.68,4.33],.066);
  for(let i=0;i<9;i++)box(p,rust,5,5.9*i,0,9,.29,9);
  if(crane){
   const f=group(p,-20,43,0);f.rotation.z=-PI/2;frame(f,0,0,2.3,80,15);
   box(p,rust,-17,40,0,8,5,6);
   for(const x of [-19,36,58])rod(p,black,[5,52,0],[x,45,0],.18);
   for(let s of [-1,1])rod(p,iron,[43,41,s],[43,20,0],.15);
   box(p,ochre,43,38,0,4,2,4);
   box(p,teal,43,18,0,9,5,5);
   for(let j of [-1,1]){
    for(let i=-5;i<=5;i++)box(p,iron,43+i*.79,18,2.55*j,.105,4.8,.21);
    box(p,rust,43,18+2.39*j,0,9.38,.33,5.71);
    rod(p,black,[43,23,0],[43+4*j,20.56,0],.12);
    rod(p,black,[43,23,0],[43,38,j*1.52],.089)
   }
   for(let i=0;i<5;i++)box(p,iron,-17,37.84+i*1.03,0,8.22,.19,6.25);
   box(p,ochre,8,37,5,6,5,3.81);
   for(let j=-1;j<=1;j++)box(p,glass,8+1.77*j,37.42,7,1.47,2.98,.31)
  }else{
   for(const x of [-10,-5,0]){
    tube(p,ivory,x,30,-8,2,11);tube(p,red,x,33,-8,2.1,2)
   }
   for(const s of [-1,1])rod(p,iron,[5,50,0],[s*15,25,10],.2)
  }
  flag(p,5,52,0,8,4)
 }
 function bone(p){
  const rand=Course.random(311);
  const boneMat=mat(0xe3d0a7,swatch(0,1,3),7);
  // Vary the section and pitch along a curved rib, narrowing toward its broken tip.
  function tusk(points,base,tip){
   const line=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)));
   const frames=line.computeFrenetFrames(28,false);
   surface(p,boneMat,12,28,(u,v)=>{
    const i=Math.round(v*28),a=u*tau;
    const r=(tip+(base-tip)*(1-v)**.86)*(.94+.06*cos(v*21))*(1+.079*cos(4*a));
    return line.getPointAt(v).addScaledVector(frames.normals[i],cos(a)*r).addScaledVector(frames.binormals[i],sin(a)*r*.74).toArray()
   })
  }
  for(let j=-12;j<=10;j++){
   const x=j*4,z=2.2*sin(x*.067),u=(j-2)/15,r=1.15+1.86*(1-u*u);
   const spine=group(p,x,1.48,z);
   spine.rotation.z=.22*sin(j*1.46);
   tube(spine,boneMat,0,0,0,r,2.96).rotation.z=PI/2;
   for(let s of [-1,1]){
    tube(spine,lightSteel,s*1.43,0,0,r*1.15,.48).rotation.z=PI/2;
    rod(spine,boneMat,[0,.5,0],[-.62,1.26,r*1.84*s],.71);
    if(j<-7||j>8)continue;
    const h=(26-12*u*u)*(.84+rand()*.22),end=(j===-4&&s===1)?.56:1;
    tusk([[x,1,z+s*r],[x-.44,h*.41,z+s*h*.54],[x-.89,h*.73*end,z+s*h*.57],[x-1.23,h*.94*end,z+s*h*.41],[x-.9,h*end,z+s*4]],1.42,.24)
   }
  }
  for(let s of [-1,1]){
   tusk([[37,3,0],[43,4,s*5],[49,2,s*9],[62,1,s*6],[73,1.3,s*.21]],2.68,.73);
   tusk([[39,3.6,0],[47,8,s*5],[54,7,s*4],[63,4,s*2],[71,2,s*.18]],3.22,.84);
   ring(p,boneMat,46,4.6,s*6,2.56,.86).scale.x=1.34;
   oval(p,boneMat,42,4,s*2,5.8,4.91,3.6);
   tusk([[-47,2,0],[-51,2,s*5],[-52,1.7,s*13],[-56,1.1,s*19]],2,.47)
  }
  oval(p,boneMat,50,4.36,0,9.81,3.48,5)
 }
 function plane(p,small){
  const f=group(p),m=small?ochre:rust,trim=small?red:iron;
  const radius=u=>1.94*Math.pow(sin(PI*(.135+.865*u)),.39)*(1-.76*u);
  surface(f,m,40,32,(u,v)=>[-9+20*u,5+.55*u+radius(u)*cos(v*tau),radius(u)*.85*sin(v*tau)]);
  tube(f,iron,-8.86,5,0,1.58,2.03).rotation.z=PI/2;
  for(let i=0;i<12;i++){
   const a=i*tau/12;tube(f,black,-9.76,5+cos(a)*1.23,sin(a)*1.23,.26,.68,true).rotation.z=PI/2
  }
  tube(f,trim,-9.75,5,0,1.63,.43).rotation.z=PI/2;
  oval(f,glass,-4.42,6.16,0,3.39,1.48,1.23);
  for(let x of [-6,-4.4,-2.9]){
   ring(f,iron,x,6.14,0,1.12,.082,20).rotation.y=PI/2
  }
  for(let s of [-1,1]){
   for(let y of [4.33,8.26]){
    const wing=(u,v)=>[-3.9+u*1.15+cos(v*tau)*(2.25-.56*u),y+.67*u+.257*sin(v*tau),s*u*14];
    surface(f,m,16,16,wing);
    surface(f,trim,4,16,(u,v)=>wing(1+u*.078,v));
    cable(f,ivory,Array.from({length:7},(_,i)=>wing(i/6,.5)),.055)
   }
   for(let x of [-4.93,-2.33]){
    for(let z of [4.1,12])rod(f,iron,[x,4.3+z*.05,s*z],[x,8.28+z*.05,s*z],.098);
    rod(f,iron,[x,4.54,s*4],[x,8.88,s*12],.04);
    rod(f,iron,[x,8.52,s*4],[x,4.87,s*12],.04);
    rod(f,iron,[x,6,0],[x,8.37,s*2],.114)
   }
   oval(f,m,8.6,5.64,s*2.39,1.77,.15,3.36);
   surface(f,lightSteel,24,16,(u,v)=>{
    const r=sin(PI*u)**.47;
    return [-9+14.7*u,.89+r*cos(v*tau)*.95+.82*(1-u)**6,s*3.86+r*sin(v*tau)]
   });
   rod(f,trim,[-8.61,1.33,s*3.86],[4.67,1.14,s*3.86],.141);
   for(let j of [-5.6,1.3])rod(f,iron,[j,4.83,0],[j,1.43,s*3.86],.16);
   rod(f,iron,[-5.6,4.63,0],[1.3,1.63,s*3.86],.063);
   rod(f,iron,[1.3,4.63,0],[-5.6,1.63,s*3.86],.063)
  }
  oval(f,trim,8.63,6.97,0,1.76,2.98,.22).rotation.z=-.32;
  rod(f,iron,[8.9,9.57,0],[8.88,5.3,4.1],.044);
  const prop=group(p,-10.4,5,0);
  oval(prop,brass,0,0,0,.75,.61,.61);
  for(let i=0;i<3;i++){
   const b=group(prop);b.rotation.x=i*tau/3;
   oval(b,iron,0,1.94,0,.18,2,.31);
   oval(b,ivory,0,3.7,0,.14,.28,.18)
  }
  if(small){batch(f);batch(prop)}
  return prop
 }
 function site(p,a,n,animate){
  const g=group(p,a.x,0,-a.z);g.rotation.y=a.angle;
  if(a.type==='mill'){
   for(let i=-1;i<=1;i++){
    const x=i*57,z=i*25;
    mesh(g,new T.CylinderGeometry(1,3,52,20),cream,x,26,z);
    tube(g,red,x,9,z,2.9,2);
    tube(g,iron,x,1,z,4.34,2);box(g,teal,x,3,z+2.68,1.9,4.6,1.47);
    for(let j=0;j<8;j++)tube(g,rust,x,4+6*j,z,3-(4+6*j)/26+.11,.18);
    bevel(g,cream,x,52,z-2,4.58,4.18,8.92,.74);
    box(g,iron,x,53,z-6.51,3.64,1.15,.22);
    const f=group(p,a.x+cos(a.angle)*x+sin(a.angle)*z,52,-a.z-sin(a.angle)*x+cos(a.angle)*z);
    f.rotation.y=a.angle;
    const rotor=group(f,0,0,3);oval(rotor,rust,0,0,0,2,2,4);
    for(let j=0;j<3;j++){
     const b=group(rotor);b.rotation.z=j*tau/3;
     const foil=(u,v)=>[cos(tau*v)*(.55+1.39*sin(PI*u)**.74)+u*u*1.21,u*26,sin(tau*v)*(.12+.37*(1-u))+cos(tau*v)*(.96-u)*.48];
     surface(b,lightSteel,22,12,(u,v)=>foil(u*.9,v));surface(b,red,4,12,(u,v)=>foil(.9+u*.1,v))
    }
    animate.push(t=>rotor.rotation.z=t*.5+i)
   }
  }else if(a.type==='plane'){
   const f=group(g);plane(f,false);f.scale.setScalar(3);f.rotation.z=.22;f.rotation.x=-.28
  }else if(a.type==='liner')liner(g,n);
  else if(a.type==='tower')tower(g);
  else if(a.type==='bone')bone(g);
  else rig(g,a.type==='crane');
  batch(g);return g
 }
 function sailer(p){
  const car=group(p);
  oval(car,teal,0,1,0,2.5,.69,.73);
  oval(car,oak,-.14,1.48,0,1.1,.23,.64);
  oval(car,black,-.2,1.51,0,.94,.24,.52);
  box(car,oak,1.66,1.51,0,1,.74,1);
  for(let s of [-1,1]){
   box(car,iron,1.66,1.51,s*.32,1.05,.785,.05);
   rod(car,brass,[-2,1.38,0],[-1,6.5,0],.044);
   rod(car,iron,[-1,6.5,0],[1,.69,1.6*s],.024);
   rod(car,iron,[-1,1,0],[1,.69,s*1.6],.062)
  }
  for(const [x,z] of [[-2.5,0],[1,1.6],[1,-1.6]]){
   ring(car,rubber,x,.68,z,.62,.08);
   ring(car,brass,x,.68,z,.543,.025);
   rod(car,iron,[x,.68,z],[0,.93,0],.075);
   for(let j=0;j<10;j++)rod(car,iron,[x,.68,z],[x+.57*sin(j*tau/10),.68+.57*cos(j*tau/10),z],.016)
  }
  rod(car,oak,[-1,1,0],[-1,8,0],.07,true);
  rod(car,oak,[-1,2,0],[2.9,2,0],.06);
  surface(car,red,18,16,(u,v)=>[-1+3.85*u*(1-v),2+5.85*v,sin(u*3.14)*.76*(1-v)]);
  surface(car,ivory,18,2,(u,v)=>[-1+u*3.31,2.53+.21*v,sin(u*3.14)*.68+.055]);
  flag(car,-1,8,0,1.02,.51,glow);batch(car);return car
 }
 return {bevel,sailer,paint,swatch,mat,plain,group,mesh,box,tube,oval,ring,rod,cable,surface,batch,flag,site,plane,iron,black,ivory,white,red,gold,rubber,glass,brass,teal,oak,rust,cream,blue,glow}
}
