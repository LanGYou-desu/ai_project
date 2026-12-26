'use strict';
const Manhattan=(()=>{
  function random(seed){
    return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  }
  // Batch custom profiles, trims and individual facade members into indexed meshes.
  class Batch {
    constructor(){
      this.pos=[];this.norm=[];this.uv=[];this.rgb=[];this.kind=[];this.indices=[];
    }
    quad(a,b,c,d,color,type=0,id=0,offset=0,base=0){
      const p=this.pos.length/3;
      const v=new THREE.Vector3().fromArray(a);
      const x=new THREE.Vector3().fromArray(b).sub(v);
      const y=new THREE.Vector3().fromArray(d).sub(v);
      const w=x.length(),h=y.length(),n=x.cross(y).normalize();
      this.pos.push(...a,...b,...c,...d);
      this.uv.push(offset,base,w+offset,base,w+offset,h+base,offset,h+base);
      for(let i=0;i<4;i++){
        this.norm.push(n.x,n.y,n.z);
        this.kind.push(type,id);
        this.rgb.push((color>>16)/255,((color>>8)&255)/255,(color&255)/255);
      }
      this.indices.push(p,p+1,p+2,p,p+2,p+3);
    }
    box(x,y,z,w,h,d,c,k=0,angle=0,top=1,cut=0){
      const a=w/2,b=d/2,co=Math.cos(angle),si=Math.sin(angle);
      const pts=cut?[[-a+cut,b],[a-cut,b],[a,b-cut],[a,-b+cut],[a-cut,-b],[-a+cut,-b],[-a,-b+cut],[-a,b-cut]]:
        [[-a,b],[a,b],[a,-b],[-a,-b]];
      const ring=(s,Y)=>pts.map(([X,Z])=>[x+s*(co*X+si*Z),Y,z+s*(co*Z-si*X)]);
      const lo=ring(1,y),hi=ring(top,y+h),id=(x*.67+z*1.65+y*.34)%99;
      for(let i=0;i<pts.length;i++){
        const j=(i+1)%pts.length;
        this.quad(lo[i],lo[j],hi[j],hi[i],c,cut&&i%2?0:k,id+i*3.67);
        if(cut)this.quad(hi[i],hi[j],[x,y+h,z],[x,y+h,z],c);
      }
      if(!cut)this.quad(...hi,c,k===8?8:0);
    }
    round(x,y,z,r,h,s,c,count=12){
      const ring=(i,R,Y)=>[x+R*Math.sin(i*Math.PI*2/count),Y,z+R*Math.cos(i*Math.PI*2/count)];
      for(let i=0;i<count;i++){
        this.quad(ring(i,r,y),ring(i+1,r,y),ring(i+1,s,y+h),ring(i,s,y+h),c);
      }
    }
    mesh(material){
      const geo=new THREE.BufferGeometry();
      for(const [name,src,size] of [['position',this.pos,3],['normal',this.norm,3],['uv',this.uv,2],['tint',this.rgb,3],['kind',this.kind,2]])
        geo.setAttribute(name,new THREE.Float32BufferAttribute(src,size));
      geo.setIndex(this.indices);
      return new THREE.Mesh(geo,material);
    }
  }

  function tradeCenter(material,index){
    const b=new Batch(), H=index?415:417, metal=0xc6c5c0, rail=0x888b8e;
    b.box(0,0,0,62.6,H,62.6,metal,4+index,0,1,2);
    const rand=random(71+index);
    for(let face=0;face<4;face++){
      const a=face*Math.PI/2,S=Math.sin(a),C=Math.cos(a);
      function panel(u,y,z,w,h,d,c,k=0){
        b.box(u*C+z*S,y,z*C-u*S,w,h,d,c,k,a);
      }
      // 59 ribs per face, splitting above the lobby into groups of three.
      for(let j=-29;j<=29;j++){
        const u=j*1.016;
        panel(u,24,31.47,.44,H-24,.39,metal,6+index);
        if(j%3===0){
          panel(u,0,31.57,.89,17,.59,metal);
          for(const m of [-1,0,1]){
            const p=(x,y)=>[x*C+31.72*S,y,31.72*C-x*S];
            b.quad(p(u-.27,17),p(u+.27,17),p(u+m+.22,24),p(u+m-.22,24),metal);
          }
        }
      }
      for(const floor of [7,41,75,108]){
        const y=(floor-1)*H/110;
        for(let j=0;j<11;j++)panel(0,y+j*.68,31.35,59,.27,.23,0x41474a);
        for(const off of [-.32,7.4])panel(0,y+off,31.68,59,.4,.13,0xd2d1c9);
      }
      panel(0,H-1.6,31.43,59,1.6,.66,metal);
      panel(0,H,29,58,.7,.42,rail);
      for(let j=0;j<8;j++){
        const u=rand()*50-25;
        panel(u,H,24,rand()*2+.6,rand()*2+.4,2,rail);
        if(!index)panel(u,H,21,.22,rand()*8+1,.22,rail);
      }
    }
    // Roof membrane, perimeter catwalks, conduit runs and ventilation housings.
    b.box(0,H,0,56,.18,56,0x706f6c);
    b.box(0,H,0,32,2,34,rail);
    for(let i=-8;i<=8;i++){
      b.box(i*3,H+.18,0,.09,.08,54,0x555658);
      b.box(0,H+.18,i*3,54,.08,.09,0x555658);
    }
    for(const s of [-1,1]){
      for(let j=0;j<3;j++)b.box(s*(17+j*.46),H+.24,0,.22,.22,47,metal);
      for(let j=-2;j<=2;j++){
        const x=s*12,z=6*j;
        b.box(x,H+2,z,4.9,.84,5.2,0xa6a49c);
        b.round(x,H+2.84,z,1.91,.42,1.91,0x565656);
        b.round(x,H+3.26,z,1.9,.01,0,0x434a50);
        for(let k=-3;k<=3;k++)b.box(x,H+3.29,z+k*.45,3.36,.07,.08,rail);
      }
      b.box(s*6,H+2,-10,5,2.7,7,0x999693);
      b.box(s*6,H+4.7,-10,5.3,.23,7.3,metal);
      b.box(s*6,H+2,-6.5,1.3,2.25,.22,0x4c5458);
    }
    if(!index){
      // Tapered broadcast mast, equipment rings, four braced legs.
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2;
        for(let j=0;j<11;j++){
          const r=6.5-j*.42;
          b.box(r*Math.sin(a),H+j*2,r*Math.cos(a),.82,2.2,.82,0xb8b5af);
        }
      }
      for(const [y,r,h,s] of [[0,3.1,22,2.6],[22,2.6,26,1.36],[48,1.36,31,1],[79,1,31,.48]]){
        b.round(0,H+y,0,r,h,s,0xb9b9b5);
        for(let j=0;j<h-1;j+=4)b.round(0,H+y+j,0,r+.25+(s-r)*j/h,.47,r+.25+(s-r)*j/h,rail);
      }
      for(let j=0;j<5;j++)b.round(0,H+20+j*6,0,3.4,1,3.4,metal);
    }else{
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2;
        b.box(19*Math.sin(a),H+2,19*Math.cos(a),42,.38,4.2,0xb0aca4,0,a);
        for(const d of [17,21])b.box(d*Math.sin(a),H+3.2,d*Math.cos(a),42,.16,.15,metal,0,a);
        for(let j=-9;j<=9;j++) b.box(j*2*Math.cos(a)+19*Math.sin(a),H,19*Math.cos(a)-j*2*Math.sin(a),.22,3.3,.22,rail);
      }
    }
    const obj=b.mesh(material);
    obj.rotation.y=-.41;
    obj.position.set(index?58:-58,0,index?-28:28);
    obj.name=index?'2 WTC':'1 WTC';
    return obj;
  }

  function skyline(material){
    const rand=random(911),detail=random(815),b=new Batch();
    const stone=[0xa79585,0x997769,0xc4b5a4,0x776760,0xc3ad91,0x958682,0xd0c9b3];
    const glass=[0x547583,0x819399,0x57717b,0x74838a,0x526372,0x88989a];
    const pick=list=>list[Math.floor(rand()*list.length)];
    function block(x,z,w,d,h,mode,angle,details){
      const c=pick(mode===1?stone:glass);
      const part=(y,W,H,D,C,k)=>b.box(x,y,z,W,H,D,C,k,angle);
      const step=mode===1&&h>85,roof=step?h*.74:h;
      part(0,w,roof,d,c,mode);
      if(step){
        part(roof,w*.78,h*.18,d*.8,c,mode);
        part(.92*h,.56*w,h*.08,.61*d,c,mode);
        part(roof-.9,w+1,1,d+1,0xbab09e,0);
      }
      const size=step?.55:1;
      if(!details){
        part(h,w*.5,3+detail()*4,d*.31,0x847d76,0);
        return;
      }
      part(h-.7,w*size+.5,1.4,d*size+.5,0x97958e,0);
      part(h,w*size*.5,3+rand()*6,d*size*.36,0x726e67,0);
      const C=Math.cos(angle),S=Math.sin(angle);
      for(let k=-1;k<=1;k++){
        const dx=w*k*.31*size,dz=d*.322*size;
        const px=x+dx*C+dz*S,pz=z+dz*C-dx*S;
        b.box(px,h+.6,pz,4,1.3,4,0xadaaa3,0,angle);
        b.box(px,h+1.9,pz,2.9,.14,2.9,0x505051,0,angle);
      }
      for(const side of [-1,1]){
        const dz=side*d*.478*size;
        b.box(x+dz*S,h+.65,z+dz*C,w*size,.81,.67,0x9e9c92,0,angle);
      }
      if(rand()>.58)b.box(x+3,h,z,.46,10+rand()*17,.46,0x626363);
      if(mode===1 && rand()>.58){
        b.round(x-4,h+3,z+5,2.3,5,2.3,0x655951,7);
        b.round(x-4,h+8,z+5,2.63,1.8,.02,0x494747,7);
      }
      if(mode!==1 && h>100){
        for(let y=9;y<h-5;y+=13)part(y,w+.5,.77,d+.5,0x9ca3a2,0);
      }
    }
    // Street grid recedes from Battery Park City to the East River.
    for(let row=0;row<14;row++){
      const z=215-row*76;
      for(let j=-20;j<21;j++){
        const x=j*74+rand()*12-6;
        if(Math.abs(x)<237 && z>-140)continue;
        if(row===0 && Math.abs(x)<365)continue;
        if(row===0 && x<-660)continue;
        if(x>880+Math.min(0,z*.55)) continue;
        const dist=Math.abs(x-423);
        const core=Math.max(0,1-dist/510);
        const h=(18+rand()**2*(x<-340?93:127)+core*(33+rand()*99))*(row<2?.59:1);
        const angle=-.34+rand()*.13+(x>330?.28:0);
        block(x,z,31+rand()*30,34+rand()*24,h,rand()>.43?1:pick([2,3]),angle,row<8);
      }
    }
    for(let j=-20;j<21;j++)block(j*81,-850,60,63,22+rand()*96,1,-.12,false);
    // Fill the ends of blocks with lower masonry buildings and annexes.
    for(let row=0;row<14;row++){
      const z=215-row*76;
      for(let j=-17;j<13;j++){
        const x=j*74+37;
        if(Math.abs(x)<245&&z>-145 || row===0&&Math.abs(x)<390)continue;
        if(x>900+Math.min(0,z*.51))continue;
        block(x,z+detail()*9,18+detail()*10,36+detail()*14,13+detail()*37,1,-.13,false);
      }
    }
    // Distinctive stepped downtown silhouettes and the Gothic crown to the north.
    for(const [x,z,h,r] of [[-335,-491,241,33],[416,-326,282,28],[574,-303,289,29],[672,-256,252,34]]){
      const c=x===416?0x9c8271:0xc1b4a0;
      b.box(x,0,z,r*2,h*.59,r*2,c,1,-.22);
      if(x===574){
        b.box(x,h*.59,z,r*1.9,h*.41,r*1.88,0x939292,2,-.22);
        for(let j=-5;j<=5;j++) b.box(x+j*4.5,h*.59,z+28+j,1.1,h*.41,1,0xc4bdb2);
        b.box(x,h,z,19,7,20,0x969286);
        continue;
      }
      for(let i=0;i<6;i++){
        const w=r*(1.58-i*.19);
        b.box(x,h*(.59+i*.055),z,w,h*.056,w,c,1,-.22);
        b.box(x,h*(.642+i*.055),z,w+1,1,w+1,0xbfb7a5,0,-.22);
      }
      if(x===416){
        b.round(x,h*.92,z,10,18,2,0xc7b08a,12);
        b.round(x,h*.92+18,z,2,19,.3,0xa69582);
      }else b.box(x,h*.92,z,r*.66,h*.08,r*.66,0x608379,0,-.22,.21);
      b.box(x,h,z,.7,10,.7,0xb8b6af);
    }
    b.box(-172,0,38,82,186,48,0x895d50,2,-.28);
    b.box(-172,186,38,50,5,24,0x645650);
    b.box(9,0,78,98,74,35,0xcab7a8,1,-.32);
    b.box(0,0,-23,256,3,205,0xa19b91,1,-.36);
    // World Financial Center, north to south. Copper roofs over granite and glass.
    const green=0x629586,trim=0xb09d8e;
    for(const [x,z,h,w,style] of [[-217,218,152,64,4],[-110,150,225,69,3],[83,157,197,70,2],[194,121,176,65,1]]){
      const H=h-(style===3?32:20);
      b.box(x,0,z,w+27,H*.41,w+23,trim,2,-.18);
      b.box(x,0,z,w,H-8,w,0x907f76,2,-.18,1,4);
      b.box(x,H-8,z,w-6,8,w-6,trim,2,-.18);
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2-.18;
        for(let n=-2;n<=2;n++){
          const u=n*(w-10)/4;
          b.box(x+u*Math.cos(a)+w/2*Math.sin(a),H*.41,z+w/2*Math.cos(a)-u*Math.sin(a),1.26,H*.59-8,1.1,trim,0,a);
        }
      }
      for(const y of [H*.41,H-10,H-7,H])b.box(x,y,z,w+1,1.27,w+1,trim,0,-.18,1,4);
      if(style===2){
        for(let i=0;i<14;i++){
          const a=i*Math.PI/28,A=a+Math.PI/28;
          b.round(x,H+1+19*Math.sin(a),z,30*Math.cos(a),19*(Math.sin(A)-Math.sin(a)),30*Math.cos(A),green,40);
        }
      }else if(style===4){
        for(let i=0;i<5;i++)b.box(x,H+4*i,z,59-i*8,4,59-i*8,green,0,-.18);
      }else b.box(x,H+1,z,w-6,h-H-1,w-6,green,0,-.18,style===1?.48:.02);
    }
    b.box(-14,0,191,81,26,58,0x547987,3);
    for(let i=0;i<24;i++){
      const arch=(j,z)=>[-14-40*Math.cos(j*Math.PI/24),26+19*Math.sin(j*Math.PI/24),z];
      b.quad(arch(i,220),arch(i+1,220),arch(i+1,162),arch(i,162),0x78989e);
      b.quad(arch(i,220),[-14,26,220],arch(i+1,220),arch(i+1,220),0x65868e);
      const [x,y]=arch(i,220);
      b.box(x,y,191,.51,.51,59,0xc3c5bf);
    }
    b.box(0,-4,-1605,6600,6,3790,0x55585b,8);
    for(let i=-25;i<25;i++)for(let j=0;j<10;j++){
      const x=i*94+detail()*21,z=-1360-j*94;
      block(x,z,42+detail()*39,48+detail()*27,17+detail()**2*140,1,-.12,false);
    }
    for(let j=0;j<6;j++){
      const z=247-j*73;
      b.box(0,2,z,3000,.18,11,0x414443);
      for(let k=-35;k<35;k++){
        const x=k*40;
        if(Math.abs(x)<216 && j>0)continue;
        b.box(x,2.2,z,4,.08,.23,0xb6b09b);
        b.box(x+rand()*26,2.2,z+3,4.3,1.65,1.9,pick([0xab7536,0x525b5d,0x8d8a83,0xd7d7c9]));
      }
    }
    for(let j=-20;j<=20;j++){
      if(Math.abs(j)<4||(j>=4&&j<=9))continue;
      const x=j*36;
      b.box(x,2,260,23,3.5,12,0x64705c);
      for(let l=-1;l<=1;l++){
        b.round(x+l*10,4,261,4,7+rand()*5,2,0x566745,8);
      }
    }
    for(let x=-1280;x<1000;x+=5){
      b.box(x,0,291,1.5,3.6,2,0x433f39);
      if(Math.abs(x)<98 || (x>115&&x<345))continue;
      const h=5+rand()*7;
      b.box(x,1,277,.71,h,.71,0x524237);
      const c=pick([0x486046,0x516241,0x63723d,0x384f36]);
      b.round(x,h*.6,277,2,h*.45,5,c,7);
      b.round(x,h*1.05,277,5,4,.2,c,7);
    }
    for(let x=-710;x<830;x+=155){
      if(x===220)continue;
      b.box(x,1,313,11,2,48,0x807a6e);
      for(let j=0;j<5;j++)b.box(x-5,0,295+j*10,1.2,4,1.2,0x463e36);
    }
    for(let i=-7;i<=7;i++){
      const x=i*10,z=293+rand()*34;
      b.box(x,0,z,5,2.4,14,0xd7d9cf);
      b.box(x,1,z,.29,13+rand()*14,.29,0xc5c3bc);
    }
    return b.mesh(material);
  }
  return {Batch,random,skyline,tradeCenter};
})();
