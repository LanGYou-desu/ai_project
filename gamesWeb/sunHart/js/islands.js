'use strict';
function Provinces(T,w,scene){
 const {sin,cos,PI,abs}=Math,tau=PI*2;
 const {group,put,mesh,box,tube,gem,oval,cone,rod,limb,ring,surface,mat,flat,stone,rock,bronze,gold,marble,tile,iron,bark,sun,moon,cloth,voidMat,arch,column,spire,banner,bake,aura}=w;
 const darkRock=mat(0x7c7c86,w.square(1,7,2),{side:T.DoubleSide}),slab=w.wild(2,1,1);
 const paving=mat(0xe7e0cb,slab,{bumpMap:slab,bumpScale:.065});
 const field=w.wild(3,7,7),clay=mat(0xfffccc,field,{bumpMap:field,bumpScale:.055});
 const jade=mat(0x407a76,w.square(3)),ivory=mat(0xe2d8b5),nightRoad=mat(0x558997,slab,{emissive:0x103d4e});
 const leaf=w.paint(512,512,c=>{
  const rand=Trail.random(911);
  for(let j=0;j<41;j++){
   const a=j*2.4,r=(.36+.62*rand())*215,bx=256+cos(a)*r,by=256+sin(a)*r*.86;
   c.strokeStyle='#63513d';c.lineWidth=2.4;
   c.beginPath();c.moveTo(256,256);c.quadraticCurveTo(bx*.62+91,by*.56+142,bx,by);c.stroke();
   for(let i=0;i<47;i++){
    const h=rand()*tau,d=Math.sqrt(rand())*47;
    c.save();c.translate(bx+cos(h)*d,by+sin(h)*d);c.rotate(a*.64+h*.36+rand()*1.43);
    c.fillStyle='hsl(45 14% '+(44+rand()*51)+'%)';
    c.beginPath();c.moveTo(-12,0);c.quadraticCurveTo(0,-11,15,-1);
    c.quadraticCurveTo(2,10,-12,0);c.fill();
    c.strokeStyle='#ffffdb99';c.lineWidth=1;c.beginPath();c.moveTo(-10,0);c.lineTo(9,-1);c.stroke();c.restore()
   }
  }
 });
 const blades=mat(0xffffff,null,{side:T.DoubleSide,vertexColors:true});
 const leaves=mat(0xf2b540,leaf,{side:T.DoubleSide,alphaTest:.37,shininess:3});
 const canopy=new T.PlaneGeometry(1,1,4,4),cv=canopy.attributes.position;
 for(let i=0;i<cv.count;i++)cv.setZ(i,-.64*(cv.getX(i)**2+cv.getY(i)**2));
 canopy.computeVertexNormals();
 const feature=mat(0x853522,null,{side:T.DoubleSide});
 const inlay=mat(0xd0b17a,slab,{bumpMap:slab,bumpScale:.038});
 const bladePlane=new T.PlaneGeometry(1,1);
 const coneGeo=new T.ConeGeometry(1,1,7),rockGeo=new T.DodecahedronGeometry(1);
 const frost=mat(0xe9f6ff,null,{bumpMap:field,bumpScale:.095,shininess:17});
 const ice=mat(0xafeafa,null,{emissive:0x37516a,specular:0xd9f6ff,shininess:56});
 const cloak=mat(0x9e2f16,null,{side:T.DoubleSide});
 const glass=mat(0x1d444a,null,{emissive:0x0d252c,shininess:64});
 const grey=mat(0x5c5f55);
 const starTex=w.paint(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#fff');g.addColorStop(.4,'#ffffff8c');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)
 });
 const contact=flat(0x171219,{map:starTex,transparent:true,depthWrite:false,opacity:.81});
 const shade=(p,x,z,r)=>mesh(p,bladePlane,contact,x,.045,z,r,r,1).rotation.x=-PI/2;
 const beam=flat(0xffdf91,{transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide});
 const blueBeam=flat(0x81e4ff,{transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide});
 const silk=mat(0x8275ad,null,{side:T.DoubleSide});
 const falls=mat(0xc1f1f0,null,{transparent:true,opacity:.49,side:T.DoubleSide,depthWrite:false,emissive:0x376576});
 const palette=[0xe4aa44,0x6f9c56,0xe47721,0xf3f6ff,0xc8431e,0x7479cc,0xf4d675];
 function tree(p,x,z,h,rnd){
  const o=group(p,x,0,z);o.scale.setScalar(h/7);
  limb(o,bark,[[0,0,0],[.12,2,0],[-.49,3.8,.2],[.26,6,-.11],[.75,8.4,0]],.68,.084);
  for(let j=0;j<9;j++){
   const a=j*2.4,r=1.6+2.41*(1-j/9),x=r*sin(a),z=r*cos(a),y=4.39+j*.47;
   limb(o,bark,[[0,y-2.2,0],[x*.55,y-.9,z*.38],[x,y,z]],.266,.043,5);
   rod(o,bark,[0,.66,0],[1.41*sin(a),-.04,1.41*cos(a)],.25,.063);
   for(let i=0;i<7;i++){
    const b=i*tau/7+a,q=rnd()+.98,u=rnd(),v=rnd(),size=1.95+rnd(),bank=rnd(),roll=rnd(),turn=rnd();
    const X=x+q*sin(b),Y=y+u*1.97-.31,Z=z+q*cos(b);
    limb(o,bark,[[x,y,z],[x+q*.52*sin(b),y+.81*u,z+q*.52*cos(b)],[X,Y,Z]],.084,.014,4);
    for(let k=0;k<2;k++){
     const f=mesh(o,canopy,leaves,X-.52*k*sin(b),Y-k*.55,Z-.52*k*cos(b),size,1.3+v,1.47);
     f.rotation.set(-.53-.8*bank+k*1.4,b+.47*turn,k+.89*roll)
    }
   }
  }
 }
 function fieldLife(p,node,rnd,exits){
  const pos=[],col=[],norm=[];
  const base=new T.Color(Saga.lands[current].grass),tip=new T.Color(palette[current]);
  for(let i=0;i<(node.i?1630:4100);i++){
   const a=rnd()*tau,r=Math.sqrt(rnd())*node.r;
   if(r<3.1||!node.i&&abs(r*sin(a))<2.05||exits.some(u=>Math.cos(a-u)>0&&Math.abs(sin(a-u)*r)<1.76+rnd()*.96))continue;
   const x=r*sin(a),z=-r*cos(a),h=.22+rnd()*.57;
   const flower=rnd()<.145;
   const c=base.clone().multiplyScalar(.46+.55*rnd());
   const t=flower?new T.Color(i%3===0?0xbda9ff:0xfffce4):tip.clone().lerp(new T.Color(0xfff7c1),rnd()*.55);
   for(let k=0;k<3;k++){
    let v=k*2.1+i,dx=.021*cos(v),dz=.021*sin(v),y=h*(1-.17*k);
    pos.push(x-dx,.01,z-dz,x+dx,.01,z+dz,x+.13+dx*4,y,z+dz*4);
    col.push(c.r*.4,c.g*.4,c.b*.4,c.r,c.g,c.b,t.r,t.g,t.b);
    norm.push(.2,.98,0,.2,.98,0,.2,.98,0);
    if(flower &&k===0){
     const X=x+.13+dx*4,Z=z+dz*4;
     pos.push(X-.036,y+.02,Z-.02,X+.036,y+.02,Z+.02,X,y+.058,Z);
     col.push(1,.42,.09,1,.55,.1,1,.76,.22);norm.push(0,1,0,0,1,0,0,1,0);
     for(let f=0;f<6;f++){
      const b=f*PI/3+i;
      pos.push(X,y-.015,Z,X+.088*sin(b),y+.038+.02*sin(i+f),Z+.088*cos(b),X+.075*sin(b+.89),y+.025,Z+.075*cos(b+.89));
      for(let q=0;q<3;q++){col.push(t.r*1.4,t.g*1.4,t.b*1.4);norm.push(0,1,0)}
     }
    }
   }
  }
  const g=new T.BufferGeometry();
  for(const [k,b] of [['position',pos],['color',col],['normal',norm]])g.setAttribute(k,new T.Float32BufferAttribute(b,3));
  const grass=mesh(p,g,blades);grass.castShadow=false;grass.userData.meadow=true
 }
 const breeze={value:0};
 leaves.onBeforeCompile=shader=>{
  shader.uniforms.clock=breeze;
  shader.vertexShader='uniform float clock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position;
   transformed.x+=.055*sin(position.z*.83+clock*1.72+position.x*.74);
   transformed.y+=.068*cos(position.z*1.3+clock*1.56+position.x*.52);
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*(.16+.11*abs(normal.y));
   #include <opaque_fragment>
  `)
 };
 blades.onBeforeCompile=shader=>{
  shader.uniforms.clock=breeze;
  shader.vertexShader='uniform float clock;\n'+shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position; transformed.x+=position.y*.19*sin(position.z*1.8+clock*2.+position.x);')
 };
 function cliff(p,r,rand){
  const points=Array.from({length:56},()=>rand());
  surface(p,darkRock,56,9,(u,v)=>{
   const a=tau*u,f=points[Math.round(u*56)%56];
   const radius=r*(1+sin(3*a)*.041*v+(f-.28)*.31*Math.sqrt(v)-v**2*.95);
   return [radius*sin(a),-v*r*(1.53+f*.26),radius*cos(a)]
  });
  for(let i=0;i<21;i++){
   const a=i*2.4,h=r*(.29+rand()*.85);
   mesh(p,rockGeo,rock,sin(a)*r*.83,-h*.65,cos(a)*r*.83,r*.26,h*.65,r*.29).rotation.y=a
  }
 }
 function castle(p,x,y,z,r,rand){
  const g=group(p,x,y,z);
  cliff(g,r,rand);
  tube(g,stone,0,-.9,0,r,2);
  for(let i=0;i<13;i++){
   const a=i*2.4,d=Math.sqrt(i/13)*r*.86;
   spire(g,sin(a)*d,0,cos(a)*d,r*(.123+rand()*.078),r*(.48+rand()*.83+1.17*(1-d/r)))
  }
  for(let i=0;i<7;i++){
   const b=group(g);b.rotation.y=i*.898;
   box(b,stone,0,r*.23,r*.79,r*.8,r*.51,r*.16)
  }
  waterfall(g,r*.51,r*.81,r*.32);
  bake(g);g.traverse(o=>o.castShadow=false)
 }
 function waterfall(g,x,z,width){
  for(let i=0;i<7;i++){
   const u=(i-3)*width/7;
   surface(g,falls,1,12,(a,v)=>[x+u+(a-.5)*width*.16*(1+.63*v)+v*v*3,-v*68,z+3.3*Math.sqrt(v)+.25*sin(i+v*5)])
  }
 }
 const crystal=mat(0xc6f7fb,null,{side:T.DoubleSide,transparent:true,opacity:.19,depthWrite:false,shininess:66,specular:0xffffff});
 const sand=mat(0xffad44,w.square(3),{emissive:0x955017});
 function lathe(p,m,profile){
  const points=profile.map(([r,y])=>new T.Vector2(r,y));
  return mesh(p,new T.LatheGeometry(points,56),m,0,0,-3)
 }
 function shrine(p,n){
  const m=[gold,tile,bronze,marble,iron,jade,ivory][n];
  for(let j=0;j<6;j++){
   const a=tau*j/6;
   const post=group(p,6.1*sin(a),0,6.1*cos(a));post.rotation.y=a;
   if(j!==0&&j!==3){
    column(post,0,0,6.8,.56);cone(post,m,0,8,0,.76,2.8);
    if(j%2)banner(post,0,6.5,0,.83)
   }
  }
  arch(p,0,0,-4.3,3.7,6.94,true);
  for(let j=0;j<48;j++){
   const a=j*tau/48;
   gem(p,j%4?bronze:gold,2.89*sin(a),5.1+2.89*cos(a),-3.86,.062,j%4?.17:.32,.106).rotation.z=-a
  }
  ring(p,m,0,5.1,-3.94,3.08);ring(p,bronze,0,5.1,-3.94,2.71);
  switch(n){
   case 0:
    lathe(p,bronze,[[.05,5.8],[1.11,5.43],[1.52,3.51],[2.08,2.91],[2.14,3.12],[1.79,3.47],[1.49,4.21],[1.36,5.81],[1.2,6.04],[.71,6.4],[.03,6.45]]);
    ring(p,gold,0,6.65,-3,.49);
    for(const [r,y] of [[2.13,3.09],[1.72,3.59],[1.5,4.29],[1.4,5.69],[1.23,6.04]])tube(p,gold,0,y,-3,r,.086);
    rod(p,iron,[0,2.56,-3],[0,5.82,-3],.15);
    oval(p,bronze,0,2.66,-3,.42,.58,.42);
    for(let j=0;j<16;j++){
     const a=tau*j/16;
     gem(p,gold,1.44*cos(a),4.95,-3+1.44*sin(a),.16,.45,.16)
    }
    break;
   case 1:tree(p,0,-3.5,14,Trail.random(31));break;
   case 2:
    lathe(p,crystal,[[1.26,2.83],[1.43,3.48],[1.32,3.99],[.96,4.41],[.31,4.83],[.12,5],[.31,5.17],[.96,5.59],[1.32,6.01],[1.43,6.52],[1.26,7.17]]);
    lathe(p,sand,[[1.24,2.92],[1.33,3.39],[.14,3.98],[.023,4],[.023,4.98],[.26,5.21],[.94,5.64],[1.31,6.13],[.001,6.08]]);
    tube(p,sun,0,4.51,-3,.036,1.24);
    for(let j=0;j<6;j++){
     const a=tau*(j+.5)/6,x=1.68*sin(a),z=-3+1.68*cos(a);
     tube(p,bronze,x,5,z,.084,4.56);
     for(const y of [3.27,5,6.73]){
      gem(p,gold,x,y,z,.138,.26,.138);
      gem(p,sun,x,y,z+.104,.048,.126,.048)
     }
    }
    for(const s of [-1,1]){
     tube(p,bronze,0,5+s*2.19,-3,1.83,.214);
     tube(p,gold,0,5+s*2.32,-3,1.86,.076);
     tube(p,gold,0,5+s*2.06,-3,1.68,.085)
    }
    break;
   case 3:
    oval(p,glass,0,5,-3.96,2.68,2.68,.21);
    for(let j=0;j<12;j++){
     const a=tau*j/12;
     ring(p,ice,1.56*sin(a),5+1.56*cos(a),-3.73,.94);
     gem(p,moon,2.44*sin(a),5+2.44*cos(a),-3.6,.06,.17,.06).rotation.z=-a
    }
    gem(p,ice,0,5,-3.64,.38,.84,.15);break;
   case 4:
    for(let j=-4;j<=4;j++){
     const h=7.63-abs(j)*.61,b=group(p,j*.46,0,-3+.09*j*j);
     b.rotation.z=-.062*j;
     rod(b,iron,[0,0,0],[0,h,0],.41,.135);
     cone(b,gold,0,h+.29,0,.161,.73);
     gem(b,w.fire,0,h-.58,.16,.058,.45,.059);
     rod(b,bronze,[-.39,h-1.12,.2],[.39,h-1.12,.2],.078)
    }
    break;
   case 5:
    for(let j=0;j<10;j++){
     const x=1.78*cos(j*.628),z=-3+sin(j*.628)*1.78,h=j%2?1.67:2.91;
     cone(p,gold,x,3.66+h*.5,z,.31,h);gem(p,moon,x,3.66+h,z,.134,.28,.134)
    }
    for(let j=0;j<4;j++)tube(p,j%2?gold:jade,0,3.13+j*.171,-3,1.97,.17);break;
   case 6:
    for(let s of [-1,1])limb(p,bronze,[[0,1,-3],[s*1.7,4,-3],[s*2,6,-3],[s*1.22,8,-3]],.41);
    break
  }
 }
 // Each realm has its own skyline and a landmark visible from both bridge levels.
 const moving=[];
 function skyline(p,g,node,exits){
  const rand=Trail.random(current*211+node.i*321);
  for(const sign of [-1,1]){
   let a=sign*(node.i?1.5+rand():.86);
   if(exits.some(b=>cos(a-b)>.85))a+=sign*.94;
   if(exits.some(b=>cos(a-b)>.85))continue;
   const x=(node.r-.96)*sin(a),z=-(node.r-.96)*cos(a);
   const o=group(p,x,0,z);o.rotation.y=-a;
   if(current===1){
    waterfall(o,0,-1,3.3);
    limb(o,bark,[[-2,0,0],[-3,6,0],[-1,11,-1],[4,13,-1],[7,11,-1]],1.05,.11);
    for(let j=0;j<19;j++){
     const u=rand()*8-2,h=11+sin((u+2)*.44)*1.7,b=rand()*9+2;
     limb(o,j%3?jade:bark,[[u,h,-1],[u+.4,h-b*.35,-.8],[u-.11,h-b*.7,-1],[u+.28,h-b,-.77]],.14,.018,5);
     gem(o,j%5?leaves:moon,u+.28,h-b,-.77,.14,.52,.15)
    }
   }else if(current===2){
    column(o,0,0,5,.64);ring(o,bronze,0,7,0,3);ring(o,gold,0,7,0,2.53);
    for(let j=0;j<24;j++){
     const b=j*PI/12;
     box(o,j%6?gold:sun,2.73*sin(b),7+2.73*cos(b),0,.095,j%6?.42:1.27,.23).rotation.z=-b
    }
    const hand=group(g,x,7,z);hand.rotation.y=-a;
    const pin=group(hand);
    rod(pin,iron,[0,-.61,.13],[0,2.52,.13],.15,.02);
    rod(pin,gold,[0,0,.12],[1.6,.33,.12],.14,.03);gem(pin,sun,0,0,.15,.23,.23,.25);
    bake(pin);moving.push(t=>pin.rotation.z=-t*.38-node.i)
   }else if(current===3){
    for(let j=-4;j<=4;j++){
     const h=(5-abs(j))*(1.04+rand()*1.75);
     const splinter=group(o,j*.52,0,rand());splinter.rotation.z=-j*.146;
     rod(splinter,ice,[0,-1,0],[0,h*.74,0],.53,.42);
     cone(splinter,ice,0,h*.87,0,.42,h*.27);
     rod(splinter,moon,[0,0,.46],[0,h*.74,.34],.022)
    }
   }else if(current===4){
    for(let j=-2;j<=2;j++){
     const h=8-abs(j)*1.4;
     const rib=group(o,j*1.31,0,0);rib.rotation.z=-.28*j;
     rod(rib,iron,[0,-.4,0],[0,h,0],.86,.32);
     rod(rib,w.fire,[0,.4,.82],[0,h,.3],.066,.028);
     cone(rib,bronze,0,h+1,0,.43,2.38)
    }
    const f=group(g,x,1.81,z);aura(f,0xff521e,0,0,1.3,10,1.05);
    moving.push(t=>f.position.y=2+sin(t*3+node.i)*.77)
   }else if(current===5){
    const jelly=group(g,x,8,z);
    oval(jelly,moon,0,0,0,1.45,.84,1.45);
    oval(jelly,falls,0,.18,0,2.43,1.55,2.43);
    ring(jelly,gold,0,-.26,0,2.33).rotation.x=PI/2;
    for(let j=0;j<12;j++){
     const u=sin(j*2.4),v=cos(j*2.4);
     limb(jelly,j%3?falls:moon,[[2*u,0,2*v],[1.33*u,-2,1.33*v],[1.84*u,-3,1.84*v],[u,-4-rand()*3,v]],.095,.009,5)
    }
    bake(jelly);aura(jelly,0x67eaff,0,0,1.44,10,.76);
    moving.push(t=>{jelly.position.y=8+sin(t*.57+x);jelly.rotation.y=.31*t})
   }else if(current===6){
    limb(o,bronze,[[0,-1,0],[0,5,0],[-1,9,-2],[0,13,-4],[3,17,-5]],1.65,.057);
    for(let j=0;j<5;j++){
     const y=3+2*j;
     limb(o,gold,[[0,y,-j*.71],[2,y+2,-j*.71],[3,y+6,-j*.82]],.39,.03);
     ring(o,sun,0,y,-j*.71,2.03+j*.44).rotation.x=1.31
    }
   }
  }
 }
 function island(scene,c,node,rand){
  const {i,x,y,z,r}=node,g=group(scene,x,y,-z),p=group(g);
  cliff(p,r,rand);
  const top=mesh(p,new T.CircleGeometry(r+.1,74),current===3?frost:clay,0,0,0);top.rotation.x=-PI/2;
  const exits=c.edges.filter(e=>e.a===i||e.b===i).map(e=>e.a===i?e.dir:e.dir+PI);
  for(const a of exits){
   const road=group(p);road.rotation.y=-a;
   for(let j=0;j<r/1.65;j++){
    const d=.81+1.65*j;
    if(d>=r)break;
    for(let k=-1;k<=1;k++)box(road,paving,k*1.39,.007+rand()*.019,-d,1.365,.052,1.62).rotation.y=(rand()-.5)*.042
   }
   for(let s of [-1,1]){
    tube(road,stone,s*2.5,.65,-r+1, .38,1.31);
    cone(road,bronze,s*2.5,1.51,-r+1,.46,.51)
   }
  }
  const plaza=mesh(p,new T.CircleGeometry(i===9?6:3.62,32),paving,0,.062,0);plaza.rotation.x=-PI/2;
  const rim=group(p,0,.08,0);rim.rotation.x=-PI/2;
  for(let j=0;j<32;j++){
   const a=tau*j/32;
   mesh(rim,new T.RingGeometry(2.49,3.35,4,1,a+.004,tau/32-.008),j%2?inlay:stone);
   const b=group(rim);b.rotation.z=a;
   gem(b,bronze,0,2.91,.011,.105,.32,.016);
   if(j%4===0)gem(b,gold,0,2.91,.024,.065,.194,.016)
  }
  for(const d of [2.46,2.54,3.3,3.36])mesh(rim,new T.RingGeometry(d,d+.032,96),bronze,0,0,.009);
  for(let j=0;j<11;j++){
   const a=rand()*tau;
   if((!i&&abs(sin(a))<.53)||exits.some(b=>cos(a-b)>.89))continue;
   const X=(r-1.65)*sin(a),Z=-(r-1.65)*cos(a);
   if(j<2&&i>1)tree(p,X,Z,5+rand()*7,rand);
   else if(j%3===0)column(p,X,Z,1.1+rand()*6,.54);
   else gem(p,rock,X,.21,Z,1.8,rand()*1.48,1.31);
   shade(p,X,Z,5.8)
  }
  if(i===0){
   tree(p,-11,-3,8.4,rand);tree(p,12,2,7.9,rand);
   for(let s of [-1,1]){
    column(p,s*6.55,-5,8.18,.72);banner(p,s*6.55,7.87,-3.9,.92);
    shade(p,s*6.55,-5,5.42);
    arch(p,s*10.51,0,-6.2,2.59,5.2,true).rotation.y=-s*.72
   }
   for(let j=0;j<12;j++)box(p,paving,0,.041,-3+j*1.64,3.66,.062,1.6)
  }else if(i===9)shrine(p,c.n);
  else if(node.site>=0){
   arch(p,0,0,-2.8,2.35,3.46,true);
   for(let k=0;k<4;k++){
    const y=.176+k*.32,r=1.27-k*.158;
    tube(p,k===0?stone:k===2?w.chased:marble,0,y,0,r,.318);
    tube(p,k%2?bronze:gold,0,y+.147,0,r+.026,.057)
   }
   for(let j=0;j<20;j++){
    const a=j*PI*.1,b=group(p);b.rotation.y=a;
    gem(b,bronze,0,.536,1.14,.064,.141,.044);
    gem(b,j%5?gold:moon,0,1.155,.814,.042,.082,.042)
   }
  }else if(i===8){
   // Open moon court. Its radial ribs leave the central oculus clear.
   for(let j=0;j<8;j++){
    const q=group(p);q.rotation.y=(j+.5)*PI/4;
    column(q,0,3.86,4.18,.297);
    const arc=[[0,4.1,3.86],[0,5.21,3.36],[0,6.27,2.48],[0,6.62,.96]];
    limb(q,marble,arc,.248,.121,10);
    limb(q,gold,arc.map(([x,y,z])=>[x,y-.161,z]),.046,.037);
    gem(q,moon,0,4.07,3.37,.088,.19,.08);
    const b=group(q);b.rotation.y=PI/8;
    limb(b,bronze,[[-1.48,4,3.57],[-1.13,4.62,3.57],[0,5.05,3.57],[1.13,4.62,3.57],[1.48,4,3.57]],.123,.123,9);
    rod(b,gold,[0,5,3.57],[0,4.43,3.57],.013);
    gem(b,moon,0,4.32,3.57,.071,.204,.071)
   }
   for(const d of [3.84,3.65,1.1,.89])ring(p,d===.89?moon:bronze,0,d>2?4.18:6.61,0,d).rotation.x=PI/2
  }else{
   gem(p,rock,0,.31,0,1.26,.86,1.32);
   for(let j=0;j<4;j++)gem(p,j%2?gold:marble,sin(j*1.57)*.73,1.1,cos(j*1.57)*.73,.38,1.8+rand(),.38).rotation.z=(rand()-.5)*.55
  }
  if(current)skyline(p,g,node,exits);
  bake(p);fieldLife(g,node,rand,exits);
  return g
 }
 // The two glass colours share a spun brass cage. Outer mouldings and
 // suspended chains are kept in a separate batch for near-field rendering.
 const bridgeTrim=[];
 const spun=new T.LatheGeometry([[.17,0],[.197,.013],[.202,.043],[.169,.066],[.142,.081],[.13,.123],[.104,.131]].map(pair=>new T.Vector2(...pair)),28);
 const pane=new T.LatheGeometry([[.11,0],[.126,.061],[.111,.173],[.061,.255],[.004,.278]].map(pair=>new T.Vector2(...pair)),24);
 const colored=[0xffb134,0x39e7fc].map(color=>mat(color,null,{emissive:color,emissiveIntensity:.51,shininess:67,transparent:true,opacity:.57,depthWrite:false,side:T.DoubleSide}));
 function bridge(root,e){
  const p=group(root,e.A.x,0,-e.A.z);p.rotation.y=-e.dir;
  const m=e.phase?moon:sun,trim=group(root,e.A.x,0,-e.A.z);
  trim.rotation.y=-e.dir;bridgeTrim.push(trim);
  const a=e.A.r-.76,b=e.len-e.B.r+.76,N=Math.ceil((b-a)/1.65);
  const h=t=>Trail.bridgeHeight(e,t);
  for(let i=0;i<N;i++){
   const t=a+i*(b-a)/N,end=t+(b-a)/N;
   const d=Math.hypot(h(end)-h(t),end-t),y=(h(t)+h(end))/2;
   const tilt=Math.atan2(h(end)-h(t),end-t);
   const block=group(p,0,y,-(t+end)/2);block.rotation.x=tilt;
   box(block,e.phase?nightRoad:stone,0,-.39,0,e.width*2+.56,.68,d+.025);
   for(let j=-1;j<=1;j++){
    const w=e.width*2/3;
    box(block,e.phase?nightRoad:paving,j*w,-.051,0,w-.016,.102,d-.013)
   }
   for(let s of [-1,1]){
    box(block,bronze,s*(e.width-.24),.022,0,.1,.04,d);
    box(block,m,s*(e.width-.41),.031,0,.047,.053,d);
    if(i%3===0||i===N-1){
     tube(block,stone,s*e.width,.59,0,.2,1.22);
     for(let k=0;k<2;k++){
      tube(block,bronze,s*e.width,.17+k*.9,0,.245,.134);
      tube(block,gold,s*e.width,.23+k*.9,0,.249,.026)
     }
     const light=group(p,s*e.width,y+1.149,-(t+end)*.5);
     mesh(light,spun,bronze);
     oval(light,m,0,.235,0,.079,.164,.079);
     mesh(light,pane,colored[e.phase],0,.113,0);
     tube(light,gold,0,.411,0,.053,.039);
     cone(light,bronze,0,.491,0,.071,.17);
     const cage=group(trim,s*e.width,y+1.149,-(t+end)*.5);
     for(let j=0;j<5;j++){
      const a=j*tau/5;
      limb(cage,gold,[[.108*sin(a),.103,.108*cos(a)],[.135*sin(a),.212,.135*cos(a)],[.12*sin(a),.31,.12*cos(a)],[0,.418,0]],.012,.009,5)
     }
     if(i+1<N){
      const u=Math.min(i+3,N-1),z1=-(t+end)*.5,z2=-a-(u+.5)*(b-a)/N;
      const x=s*e.width,y2=h(-z2);
      const at=f=>[x,y+.99+(y2-y)*f-.49*sin(f*PI),z1+(z2-z1)*f];
      limb(trim,bronze,[at(0),at(.25),at(.5),at(.75),at(1)],.025,.025,5);
      const [X,Y,Z]=at(.5);
      gem(trim,gold,X,Y,Z,.06,.122,.06);
      gem(trim,m,X,Y-.12,Z,.031,.08,.031)
     }
    }
   }
  }
  for(const s of [-1,1]){
   const pts=Array.from({length:N+1},(_,i)=>{const t=a+i*(b-a)/N;return [s*e.width,h(t)+1,-t]});
   limb(p,bronze,pts,.066,.066,5);
   const under=pts.map(([x,y,z],i)=>[x,y-2.42-6*(2*i/N-1)**4,z]);
   limb(p,stone,under,.52,.52,8);
   limb(p,gold,under.map(([x,y,z])=>[x+.49*s,y,z]),.049,.049,5);
   for(let i=1;i<N;i+=2){
    const [x,y,z]=under[i];
    rod(p,stone,[x,y,z],[x,pts[i][1]-1.4,z],.23);
    if(i+2<N){
     const [x2,y2,z2]=pts[i+2];
     limb(p,bronze,[[x,y,z],[x2,(y2+y)*.5,(z+z2)*.5],[x2,y2-1.49,z2]],.085,.08,5)
    }
   }
  }
  bake(trim);bake(p);return p
 }
 const person=Vestments(T,w);
 const avatar=Effigies(T,w);
 // Each testimony has a physical object, visible through the ring in its own phase.
 function relic(p,id,m){
  const prop=group(p);
  const l=(material,...a)=>limb(prop,material,...a);
  const mantle=(x,y,z,rx,ry,rz)=>oval(prop,m,x,y,z,rx,ry,rz);
  const bar=(a,b,r=.028,material=gold)=>rod(prop,material,a,b,r);
  const plate=(material,x,y,z,a,b,c)=>box(prop,material,x,y,z,a,b,c);
  const hoop=(r,y=0)=>ring(prop,gold,0,y,0,r);
  const disk=(material,r,d)=>tube(prop,material,0,0,0,r,d).rotation.x=PI/2;
  switch(id){
   case 0: // coffin and votive coin
    plate(bark,0,0,0,.6,1.33,.3);plate(iron,0,0,.14,.51,1.2,.05);
    for(let side of [-1,1]){
     plate(w.chased,.255*side,0,.171,.091,1.327,.093);
     for(let k=0;k<3;k++)ring(prop,bronze,.31*side,k*.39,.05,.065).rotation.y=1.57;
     l(gold,[[0,-.42,.187],[side*.13,-.13,.186],[side*.12,.14,.189],[0,.32,.199]],.013,.009)
    }
    gem(prop,moon,0,-.121,.189,.044,.134,.038);
    for(const y of [-.55,.55])plate(gold,0,y,.18,.62,.055,.06);
    mantle(0,.3,.21,.103,.103,.04);prop.rotation.z=-.33;break;
   case 1:
    cone(prop,bronze,0,.05,0,.54,1.09);tube(prop,gold,0,-.42,0,.56,.12);
    mantle(0,-.51,0,.14,.18,.14);hoop(.14,.53);break;
   case 2:
    for(let i=0;i<3;i++)tube(prop,i===1?stone:gold,0,-.43+i*.15,0,.54,.15);
    mantle(0,-.15,0,.43,.049,.43);
    for(const s of [-1,1])bar([s*.43,-.1,0],[s*.43,.53,0],.05,bronze);
    cone(prop,tile,0,.49,0,.7,.46);break;
   case 3:case 4:
    for(let j=0;j<(id===3?3:1);j++){
     const x=id===3?(j-1)*.41:0;
     bar([0,-.61,0],[x,.35,0]);
     for(const s of [-1,1]){
      const leaf=oval(prop,s===1?m:jade,x*.71+s*.17,.17,0,.154,.39,.051);
      leaf.rotation.z=-s*.62
     }
    }
    if(id===3)tube(prop,bronze,0,-.47,0,.53,.36);break;
   case 5:case 15:
    for(let j=0;j<5;j++){
     const x=.45*sin(j*2.4),y=.4*cos(j*2.4);
     mantle(x,y,0,.115,.155,.115);cone(prop,m,x,y+.16,0,.102,.24)
    }
    if(id===15)tube(prop,bronze,0,-.52,0,.68,.23);break;
   case 6:case 11:case 17:
    for(const s of [-1,1]){
     plate(id===6?cloak:jade,s*.31,0,0,.61,.83,.11);
     plate(m,s*.3,0,.06,.54,.76,.035);
     for(let j=0;j<6;j++)plate(bronze,s*.31,.26-j*.101,.091,j===5?.2:.41,.022,.018);
     tube(prop,gold,s*.61,0,0,.052,.91)
    }
    mantle(0,-.16,.11,.102,.102,.051);prop.rotation.x=-.19;break;
   case 7:case 20:
    bar([0,-.59,0],[0,.32,0],.086,bronze);
    if(id===7){
     plate(gold,0,-.2,0,.61,.08,.15);
     gem(prop,m,0,.24,0,.151,.49,.081)
    }else{
     hoop(.244,.36);plate(m,.09,-.49,0,.28,.18,.13)
    }
    prop.rotation.z=.61;break;
   case 8:case 19:
    disk(bronze,.55,.125);
    for(const s of [-1,1]){
     ring(prop,m,0,0,s*.071,.45);
     for(let k=0;k<12;k++){
      const a=k*PI/6;
      bar([sin(a)*.36,cos(a)*.36,s*.078],[sin(a)*.445,cos(a)*.445,s*.078],.021)
     }
     if(id===8)rod(prop,m,[0,0,.06*s],[.17,.34,.35*s],.082,.009);
     else{
      l(m,[[-.3,0,.076*s],[-.16,-.16,.076*s],[.16,-.16,.076*s],[.3,0,.076*s]],.039,.039);
      bar([0,-.155,.074*s],[0,.237,.074*s],.025,m)
     }
    }
    break;
   case 9:case 10:
    if(id===9){oval(prop,marble,0,.32,0,.2,.22,.2);cone(prop,marble,0,-.13,0,.42,.93);bar([-.45,.14,0],[.45,.14,0],.087,m)}
    else{oval(prop,glass,0,.1,0,.43,.52,.096);hoop(.47,.1).scale.y=.56;bar([0,-.39,0],[0,-.67,0],.067,m)}
    break;
   case 12:
    oval(prop,iron,0,-.1,0,.43,.56,.43);
    l(w.fire,[[-.32,.16,.27],[.03,-.043,.43],[-.13,-.19,.42],[.19,-.37,.33]],.038,.019);
    mantle(0,.45,0,.12,.104,.12);break;
   case 13:
    for(const s of [-1,1])bar([0,.011,0],[s*.28,.59,0],.11,cloak);
    disk(gold,.37,.11);hoop(.26);gem(prop,m,0,0,0,.17,.26,.17);break;
   case 14:case 18:
    for(const s of [-1,1])for(let k=0;k<5;k++){
     const f=gem(prop,k%2?m:gold,s*(.14+k*.115),.08+.067*k,0,.083,.46-k*.04,.09);
     f.rotation.z=s*(id===14?-.71:.27)
    }
    break;
   case 16:
    tube(prop,bronze,0,-.23,0,.56,.22);
    for(let j=0;j<8;j++){
     const a=j*PI/4;cone(prop,j%2?gold:m,sin(a)*.48,0,cos(a)*.48,.147,j%2?.66:.93)
    }
  }
  bake(prop)
 }
 let meadows=[],islands=[],current=-1,world,spans,actors,keeper,port,marks;
 const stay=new Set([...w.shared,spun,pane,canopy,bladePlane,coneGeo,rockGeo]);
 function build(c){
  if(world){
   world.traverse(o=>{
    if(o.isMesh&&!stay.has(o.geometry))o.geometry.dispose();
    if(o.isSprite)o.material.dispose()
   });
   world.removeFromParent()
  }
  moving.length=0;current=c.n;world=group(scene);
  const rand=Trail.random(231+current*41);
  leaves.color.set(palette[current]);clay.color.set(current===3?0xc7e3fa:0xfff6dd);
  islands=c.nodes.map(n=>island(world,c,n,rand));
  meadows=islands.map(o=>o.children.find(k=>k.userData.meadow));
  keeper=person(islands[0],current);
  const foot=group(islands[0],-1.8,.067,-2);shade(foot,0,0,2.6);
  for(let j=0;j<12;j++){
   const a=j*2.4+current*.47;
   if(j<5)castle(world,(j%2?1:-1)*(96+rand()*165),-46+rand()*54,-j*80+88,19+rand()*23,rand);
   else{
    const p=group(world,270*sin(a),-88+rand()*114,-110+260*cos(a));
    cliff(p,24+rand()*34,rand);spire(p,0,0,0,8,28);bake(p)
   }
  }
  w.city.build(world,current,cliff,waterfall);
  bridgeTrim.length=0;
  spans=c.edges.map(e=>bridge(world,e));
  marks=c.nodes.map((n,i)=>{
   if(n.site<0&&i!==8)return null;
   const p=group(islands[i],0,2.55,0),m=i===8||n.phase?moon:sun;
   if(i===8)avatar(p,false,current,moving);
   else{
    relic(p,current*3+n.site,m);ring(p,gold,0,0,0,.94);
    for(let j=0;j<6;j++)gem(p,gold,.94*sin(j*PI/3),.94*cos(j*PI/3),0,.081,.13,.081);
    aura(p,m.color,0,0,0,3.71)
   }
   if(i!==8)tube(p,m===moon?blueBeam:beam,0,2.92,0,.021,6.1);return p
  });
  actors=c.nodes.map((n,i)=>n.enemy?avatar(islands[i],true,current,moving):null);
  port=group(islands[9],0,2,0);gem(port,gold,0,0,0,.43,2.5,.43);ring(port,sun,0,0,0,1.18);aura(port,0xffc372,0,0,0,6)
 }
 function update(s,c,enemies,t,quality){
  meadows.forEach((o,i)=>{
   const d=Trail.dist(s,c.nodes[i]);
   o.visible=d<(quality?100:63);
   if(o.visible){
    const count=o.geometry.attributes.position.count;
    const falloff=Trail.clamp((d-22)/(quality?79:42),0,1);
    o.geometry.setDrawRange(0,3*Math.floor((1-falloff*falloff)*count/3))
   }
  });
  const log=Trail.entry(s);
  function lod(obj,fine){
   if(obj.userData.fine!==fine){w.detail(obj,fine);obj.userData.fine=fine}
  }
  islands.forEach((o,i)=>lod(o,Trail.dist(s,c.nodes[i])<(quality?83:18)));
  spans.forEach((o,i)=>{
   const e=c.edges[i],d=Math.min(Trail.dist(s,e.A),Trail.dist(s,e.B));
   bridgeTrim[i].visible=e.phase===s.phase&&d<(quality?66:31);
   lod(o,d<(quality?84:31))
  });
  keeper.visible=Trail.dist(s,c.nodes[0])<106;
  keeper.rotation.y=PI-Trail.angle({x:-1.8,z:2},s);
  breeze.value=t;moving.forEach(f=>f(t));
  spans.forEach((o,i)=>o.visible=c.edges[i].phase===s.phase);
  marks.forEach((o,i)=>{
   if(!o)return;
   const a=c.nodes[i];
   o.visible=i===8?s.phase===1&&!log.rescue:s.phase===a.phase&&!(log.shards&1<<a.site);
   o.position.y=2.48+sin(t*1.46+i)*.21;o.rotation.y=i===8?-Trail.angle(a,s)+PI:PI-Trail.angle(a,s)+.38*sin(t*.89+i)
  });
  actors.forEach((o,i)=>{
   if(!o)return;
   const a=enemies[i],n=c.nodes[i];o.visible=a.active;if(!o.visible)return;
   o.position.set(a.x-n.x,a.y,n.z-a.z);o.rotation.y=PI-Trail.angle(a,s);
   o.rotation.z=.11*sin(3*t)
  });
  port.rotation.y=t*.76;port.visible=Trail.ready(s)
 }
 return {build,update}
}
