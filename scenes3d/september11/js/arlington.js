'use strict';
function arlington(scene,U){
  const b=new Manhattan.Batch(),rand=Manhattan.random(317);
  const material=Landscape.surface(U,false);
  const height=()=>0;
  Landscape.ground(b,height,false);
  const stone=0xd5cdbd,roof=0x6c7275,trim=0xebe2d1;
  const tan=Math.tan(Math.PI/5);
  for(let side=0;side<5;side++){
    const a=side*Math.PI*2/5,S=Math.sin(a),C=Math.cos(a);
    const point=(x,y,z)=>[x*C+z*S,y,z*C-x*S];
    function block(x,y,z,w,h,d,c,style=0){
      b.box(...point(x,y,z),w,h,d,c,style,a);
    }
    // Trapezoidal roof segments meet at the five corners without overlap.
    for(let ring=0;ring<5;ring++){
      const outer=192-25*ring,inner=outer-17;
      const edge=(z,h,s)=>point(s*tan*z,h,z);
      function wall(z,y,Y,dir,c,k){
        b.quad(edge(z,y,-dir),edge(z,y,dir),edge(z,Y,dir),edge(z,Y,-dir),c,k);
      }
      function band(z,Z,h,H,c,k){
        b.quad(edge(z,h,-1),edge(z,h,1),edge(Z,H,1),edge(Z,H,-1),c,k);
      }
      for(const dir of [1,-1]){
        const z=dir===1?outer:inner;
        wall(z,.06,21.9,dir,ring?0xbeb5a6:stone,11);
        wall(z+dir*.21,.07,1.01,dir,0x948c81,0);
        for(const y of [4.65,17.43,21.44]){
          wall(z+dir*.24,y,y+.46,dir,trim,0);
          band(z+.25*dir,z,y+.46,y+.46,trim,0);
        }
      }
      const mid=outer-8.5;
      band(outer,mid,21.9,24.8,roof,12);
      band(mid,inner,24.8,21.9,0x818488,12);
      block(0,24.8,mid,2*mid*tan,.36,.71,0x95918a);
      for(let k=-1;k<=1;k+=2){
        const u=mid*tan*.46*k;
        if(ring<4)block(u,0,outer-20,10.4,22.28,14,stone,11);
      }
      for(let j=-3;j<=3;j++){
        const x=j*mid*tan/4;
        block(x,23.92,mid+1.76,2.8,.82,2.3,0x92938c);
        block(x,24.73,mid+1.76,1.72,.29,1.8,0x494d4c);
      }
    }
    // Recessed entrances with stone piers and stepped surrounds.
    if(side!==0){
      block(0,.1,192.4,59,18,1.65,0x47494a);
      for(let j=-6;j<=6;j++)block(j*4.56,1.15,194.5,1.12,16.2,2.25,trim);
      block(0,17.25,194,61,1.6,5.2,stone);
      for(let j=0;j<6;j++)block(0,.03+j*.22,195,64-j*.38,.23,13-j*1.54,trim);
    }else{
      for(const s of [-1,1]){
        block(s*95,0,192.45,18,5.2,1,0x3d4344);
        for(let j=-3;j<=3;j++)block(s*95+j*2.82,.14,193.24,.41,5.15,1.16,stone);
        block(s*95,5.19,193,20,.63,3,trim);
      }
    }
    block(0,.04,198,286,.08,9,0xbab4a8);
    // Paths across the landscaped courtyard.
    block(0,.1,36,3.35,.13,73,0xd7c7a9);
    block(0,.12,53,77,.12,3.67,0xc6b897);
    block(0,.05,240,339,.08,15,0x555855);
    for(let j=-19;j<=19;j++)block(j*8,.135,240,4,.035,.19,0xd7ccb3);
    for(let j=-7;j<=7;j++){
      if(side===0&&Math.abs(j)<3)continue;
      block(j*19,0,230,.21,9,.21,0x595b56);
      block(j*19,8.9,231,.35,.27,2.32,0x9c9b90);
    }
  }
  b.round(0,.21,0,8,4,8,0xb6a990,10);
  b.round(0,4.21,0,10,3,.1,0x527a71,10);
  const trees=[];
  for(let j=0;j<81;j++){
    const a=j*2.4,r=16+rand()*52;
    trees.push([Math.cos(a)*r,0,Math.sin(a)*r,5+rand()*8,1,.73+rand()*.5]);
  }
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const x=s*(336+i*63);
      b.box(x,0,16,57,.18,465,0x54585a);
      for(let k=-2;k<=2;k++){
        const X=x+k*11;
        for(let j=-36;j<37;j++){
          const z=16+j*6.2;
          b.box(X,.18,z+2.93,9,.022,.17,0xbebbb0);
          if(rand()<.16)continue;
          const c=[0xe5e0d3,0x626c77,0xbcbcbe,0x384b5d,0x863e34,0x354239][Math.floor(rand()*6)];
          b.box(X,.3,z,4.8,1.24,2.21,c);
          b.box(X,.94,z,3.2,.96,2.12,0x434e59,0,0,.8);
          b.box(X,1.89,z,2.62,.09,1.72,c);
        }
      }
    }
  }
  for(let i=0;i<1500;i++){
    const x=rand()*1900-950,z=rand()*960-450;
    if(Math.hypot(x,z)<277 || (Math.abs(x)>298&&Math.abs(x)<610&&z<259&&z>-216))continue;
    if(z>242&&Math.abs(x)<202)continue;
    trees.push([x,0,z,8+rand()*14,1,.66+rand()*.63]);
  }
  for(let j=0;j<3;j++){
    const z=310+17*j;
    b.box(0,.09,z,2500,.08,14,0x646366);
    for(let k=-60;k<=60;k++){
      b.box(k*12,.19,z,6,.026,.18,0xe8dabe);
      if(rand()<.23)b.box(k*12,.21,z+3,4.8,1.52,2,rand()<.5?0xc8c4ba:0x484756);
    }
  }
  for(let j=0;j<360;j++){
    const x=rand()*3400-1700,z=-812-rand()*940;
    const H=15+rand()*64;
    b.box(x,0,z,37+rand()*48,H,44,0xb7b4aa,11,-.19);
    b.box(x,H,z,23,4,17,0x918c81);
  }
  b.box(382,0,-1030,19,141,19,0xeee5d2,0,.12,.68);
  b.box(382,141,-1030,13,27,13,0xf9f3e6,0,.12,.02);
  const mesh=b.mesh(material);
  mesh.name='Arlington';mesh.layers.enable(1);scene.add(mesh);
  Landscape.trees(scene,trees,false);
  const update=Response.incident(scene,material,false,height);
  return {update,views:[
    [178,468,748,0,-28,5,519,.95],
    [-151,75,492,0,22,175,163,.82],
    [53,29,378,0,6,213,78,1.15]
  ]};
}
