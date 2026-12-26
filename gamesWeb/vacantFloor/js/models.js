'use strict';
function lettering(T){
  const c=document.createElement('canvas');
  c.width=1024;c.height=2048;
  const ctx=c.getContext('2d');
  const regions={};
  function card(key,x,y,w,h,bg,fg,lines){
    regions[key]=[(x+1)/1024,1-(y+h-1)/2048,(w-2)/1024,(h-2)/2048];
    ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);ctx.strokeStyle=fg;ctx.lineWidth=4;
    ctx.strokeRect(x+9,y+9,w-18,h-18);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg;
    for(const [text,size,dy] of lines){
      ctx.font='bold '+size+'px "Microsoft YaHei",sans-serif';
      ctx.fillText(text,x+w/2,y+dy,w-36);
    }
    for(let i=0;i<w*h/44;i++){
      ctx.fillStyle='rgba(25,17,12,'+Math.random()*.43+')';
      ctx.fillRect(x+Math.random()*w,y+Math.random()*h,Math.random()*5,Math.random()*6);
    }
  }
  ['701','702','703','704','740','7F'].forEach((s,i)=>card(s,i%3*340,Math.floor(i/3)*160,340,160,'#143947','#eee4c6',[[s,104,86]]));
  card('board',0,320,512,680,'#d2c7a6','#5b2017',[['停 电 通 知',67,84],['槐荫里职工宿舍',40,183],['七号楼全体住户',37,264],['本楼将于六月廿一日',36,342],['零时起停止供电',36,407],['请尽快迁离',39,480],['厂办后勤处',28,598]]);
  card('lost',512,320,512,680,'#d0c4a6','#331e19',[['寻 人 启 事',72,86],['小  满',109,260],['九岁   失踪时持红伞',38,412],['最后出现于七楼',40,490],['请与林秀兰联系',30,594]]);
  card('down',0,1000,512,190,'#063c30','#93ffcc',[['↓  下 楼',107,100]]);
  card('back',512,1000,512,190,'#063c30','#93ffcc',[['↶  原 路 返 回',70,100]]);
  card('tel',0,1190,512,190,'#8c2515','#ffe5ac',[['值 班 电 话',75,98]]);
  card('couplet',512,1190,128,790,'#b1190c','#2f1507',Array.from('出入平安万事兴',(l,i)=>[l,77,75+i*107]));
  card('fu',0,1380,470,470,'#ac1008','#291410',[['福',340,248]]);
  card('warn',640,1190,384,410,'#aa2a19','#ffe8cb',[['消 火 栓',77,124],['119',92,268]]);
  const texture=new T.CanvasTexture(c); texture.anisotropy=4;
  return {texture,regions};
}

// Bake the static models into a single buffer. Only moving objects get their own draw calls.
function models(T,material,regions){
  const pos=[],normal=[],uv=[],tint=[],surface=[];
  const cube=new T.BoxGeometry(), unit=new T.PlaneGeometry();
  function add(geo,x,y,z,w,h,d,color,kind=0,rx=0,ry=0,rz=0,tile=[0,0,1,1]){
    const rot=new T.Euler(rx,ry,rz),v=new T.Vector3();
    const g=geo.attributes, idx=geo.index;
    const rgb=[(color>>16)/255,((color>>8)&255)/255,(color&255)/255];
    for(let i=0;i<(idx?idx.count:g.position.count);i++){
      const j=idx?idx.getX(i):i;
      v.fromBufferAttribute(g.position,j);
      v.set(v.x*w,v.y*h,v.z*d).applyEuler(rot);
      pos.push(v.x+x,v.y+y,v.z+z);
      v.fromBufferAttribute(g.normal,j);
      v.set(v.x/w,v.y/h,v.z/d).normalize().applyEuler(rot);
      normal.push(v.x,v.y,v.z);
      uv.push(tile[0]+tile[2]*g.uv.getX(j),tile[1]+tile[3]*g.uv.getY(j));
      tint.push(...rgb);surface.push(kind);
    }
  }
  const box=(...args)=>add(cube,...args);
  const sheet=(x,y,z,w,h,k,ry=0,rx=0,rz=0,tile)=>add(unit,x,y,z,w,h,1,0xffffff,k,rx,ry,rz,tile);
  const sign=(key,x,y,z,w,h,ry=Math.PI/2,rz=0,lit=false)=>sheet(x,y,z,w,h,lit?8:5,ry,0,rz,regions[key]);
  function rod(from,to,r,color,k=0,top=r){
    const a=new T.Vector3(...from),b=new T.Vector3(...to),dist=a.distanceTo(b);
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize()));
    a.lerp(b,.5);
    add(new T.CylinderGeometry(top,r,dist,12),a.x,a.y,a.z,1,1,1,color,k,rot.x,rot.y,rot.z);
  }
  function ball(x,y,z,w,h,d,c,k=0){
    add(new T.SphereGeometry(1,16,12),x,y,z,w,h,d,c,k);
  }
  function wire(pts,r,c){
    const path=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)));
    add(new T.TubeGeometry(path,26,r,6,false),0,0,0,1,1,1,c);
  }
  function finish(){
    const geo=new T.BufferGeometry();
    for(const [key,array,len] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['tint',tint,3],['surface',surface,1]])
      geo.setAttribute(key,new T.Float32BufferAttribute(array,len));
    return new T.Mesh(geo,material);
  }
  return {add,box,sheet,sign,rod,ball,wire,finish};
}
function umbrella(b,x,z){
  const T=THREE, tilt=.72;
  const tip=new T.Vector3(x+.16,.73,z-.19);
  function point(r,a,drop){
    return new T.Vector3(r*Math.cos(a),-drop,r*Math.sin(a)).applyEuler(new T.Euler(-tilt,0,-.29)).add(tip).toArray();
  }
  const stem=t=>point(0,0,t);
  b.rod(stem(.78),stem(-.075),.009,0xa7aaa5,9);
  b.wire([stem(.67),stem(.82),[x-.12,.048,z+.43],[x-.19,.056,z+.46],[x-.19,.14,z+.42]],.019,0x991307);
  const segments=10;
  for(let i=0;i<segments;i++){
    const cloth=[],a=2*Math.PI*i/segments;
    function at(u,v){
      const r=v*.58*(1-.075*Math.sin(Math.PI*u));
      return point(r,a+u*Math.PI*2/segments,v*v*.30-.027*v*Math.sin(Math.PI*u));
    }
    for(let j=0;j<5;j++) for(let l=0;l<5;l++){
      const A=at(j/5,l/5),B=at((j+1)/5,l/5),C=at(j/5,(l+1)/5),D=at((j+1)/5,(l+1)/5);
      cloth.push(...A,...B,...C,...C,...B,...D);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(cloth,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(cloth.length/3*2),2));
    geo.computeVertexNormals();
    b.add(geo,0,0,0,1,1,1,i%2?0xff1111:0xe30606,9);
    b.wire([at(0,0),at(0,.35),at(0,.75),at(0,1)],.005,0x521112);
    b.rod(stem(.34),at(0,.62),.004,0x3a2d2a);
  }
}
function figure(b){
  const c=0x100e11;
  b.ball(0,1.63,.01,.14,.21,.15,c);
  b.ball(0,1.58,.107,.094,.134,.08,0x554e43,4);
  b.rod([0,.76,0],[0,1.39,0],.15,c,0,.221);
  b.rod([0,.09,0],[0,1.,0],.29,0x1c1719,0,.15);
  b.ball(0,1.395,0,.222,.081,.14,c);
  for(const s of [-1,1]){
    b.rod([s*.10,.01,0],[s*.10,.5,0],.044,0x463837);
    b.rod([s*.16,1.41,0],[s*.29,.74,.08],.081,c,0,.043);
    b.ball(s*.29,.69,.081,.041,.081,.042,0x393531);
    for(let f=-2;f<3;f++)b.rod([s*.29+.014*f,.65,.08],[s*.29+.017*f,.488+.023*Math.abs(f),.11],.012,0x40392e,0,.006);
    b.ball(.039*s,1.61,.182,.024,.017,.013,0x030202);
    for(let j=0;j<22;j++) {
      const x=s*(.009+j*.006);
      b.wire([[x*.43,1.78,.096],[x,1.64,.19],[x*1.28+.022,1.37,.208],[x*1.49,.98+.22*Math.sin(j*4),.19]],j<8?.0025:.01,c);
    }
  }
  b.ball(0,1.52,.182,.019,.038,.014,0x281212);
}
