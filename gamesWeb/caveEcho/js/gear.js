'use strict';
// Draw the close equipment in a short independent frustum. It cannot be
// clipped by the cave wall, or disappear under distance fog.
const kitView=(()=>{
  const rig=new T.Scene(),eye=new T.PerspectiveCamera(54,1,.01,3);
  const hard=0x192933,suit=0x102029,seam=0x354552,metal=0x698289,
    trim=0xf49328,black=0x080f16;
  const top=place(rig,new T.DirectionalLight(0xc5efff,1.7),-1,2,1);
  place(rig,new T.HemisphereLight(0x87cfec,0x284966,1.48));
  place(rig,new T.DirectionalLight(0x4efafa,2.4),.5,.6,-2);
  const left=group(rig),right=group(rig);
  // Neoprene sleeves, corrugated cuffs and split glove fingers.
  function glove(o,side){
    rod(o,suit,[.09*side,-.147,.22],[0,0,0],.082,.061);
    for(let i=0;i<5;i++)rod(o,i===2?trim:seam,[.005*i*side,-.008*i,.012*i],[.005*(i+1)*side,-.008*(i+1),.012*(i+1)],.065,.063);
    oval(o,suit,0,.009,-.062,.062,.053,.083);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.025,tip=-.142+Math.abs(i-1.4)*.009;
      rod(o,hard,[x,.018,-.084],[x,.037,tip],.016,.014);
      oval(o,seam,x,.037,tip,.014,.015,.018);
      rod(o,black,[x,.035,tip],[x,.008,tip-.027],.014,.012);
      oval(o,hard,x,.007,tip-.028,.012,.015,.014);
    }
    oval(o,hard,-side*.05,.029,-.088,.024,.031,.055).rotation.y=side*.45;
    for(let i=0;i<3;i++)block(o,seam,0,.059,-.049-i*.012,.064,.004,.005);
  }
  glove(left,-1);glove(right,1);
  const torch=group(right,0,.07,-.103);
  const tube=(o,hex,a,b,r,t=r)=>rod(o,hex,[0,0,a],[0,0,b],r,t);
  tube(torch,black,.089,-.123,.038);
  for(let i=0;i<13;i++)tube(torch,i===3?trim:hard,.078-i*.011,.071-i*.011,.041);
  tube(torch,seam,-.071,-.124,.043,.061);
  for(let j=0;j<5;j++)tube(torch,j===3?trim:hard,-.118-.009*j,-.124-.009*j,.062);
  tube(torch,neon(0x78dcef),-.162,-.166,.061);
  tube(torch,black,.089,.103,.031,.022);
  cable(right,black,.009,[0,.072,-.005],[.055,.018,.028],[.11,-.009,.073],[.132,-.125,.24]);
  block(right,metal,0,.022,-.093,.124,.021,.033);
  for(const s of [-1,1])block(right,hard,s*.057,.038,-.093,.011,.069,.035);
  const led=oval(torch,neon(0x73ffcc),0,.039,.056,.009,.006,.007);
  // Independent compact lamp with rubber bumper, magnetic switch and clip.
  const spare=group(right,0,.067,-.101);
  tube(spare,0x25303b,.076,-.087,.026);
  for(let j=0;j<8;j++)tube(spare,j===6?trim:seam,.068-j*.012,.062-j*.012,.028);
  tube(spare,0xb1561a,-.04,-.107,.03,.043);
  for(let j=0;j<3;j++)tube(spare,black,-.098-.009*j,-.104-.009*j,.044);
  tube(spare,neon(0xffdeb0),-.124,-.126,.038);
  block(spare,metal,-.026,.011,.011,.008,.007,.103);
  oval(spare,trim,0,.026,.004,.013,.006,.019);
  tube(spare,black,.082,.096,.026,.019);
  for(const s of [-1,1]){
    cable(right,seam,.0024,[s*.037,.04,-.037],[s*.043,.042,-.064],[s*.04,.03,-.097]);
    for(let j=0;j<5;j++)block(left,seam,s*.068,.047,.062-j*.012,.014,.008,.004);
  }
  // A wrist computer with two straps, metal fasteners and a live LCD.
  const face=group(left,0,.073,.008);face.rotation.x=-.72;
  for(const sign of [-1,1])block(left,black,0,.044,.012+sign*.033,.15,.031,.03);
  block(face,black,0,0,0,.185,.128,.044);
  block(face,metal,0,0,.021,.177,.12,.011);
  block(face,hard,0,0,.028,.172,.115,.012);
  for(const s of [-1,1])for(const t of [-1,1]){
    oval(face,metal,s*.079,t*.049,.035,.004,.004,.002);
    block(face,s<0?trim:seam,.095*s,t*.027,.008,.009,.025,.018);
  }
  const lcd=texture(512,()=>{}),ctx=lcd.image.getContext('2d');
  lcd.minFilter=T.LinearFilter;lcd.generateMipmaps=false;
  mesh(face,new T.PlaneGeometry(.146,.091),new T.MeshBasicMaterial({map:lcd}),0,0,.039);
  let display='',lift=0;
  function drawFan(g){
    const {range,rays,front}=soundFan(g);
    ctx.save();ctx.translate(256,287);
    ctx.strokeStyle='#256362';ctx.lineWidth=2;
    for(let i=1;i<=4;i++){
      ctx.beginPath();ctx.arc(0,0,i*51,-2.84,-.30);ctx.stroke();
    }
    for(let j=-4;j<=4;j++){
      const a=j*.317;
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(204*Math.sin(a),-204*Math.cos(a));ctx.stroke();
    }
    for(let i=0;i<rays.length;i++){
      const {angle,d}=rays[i],x=204*Math.sin(angle),y=-204*Math.cos(angle),f=d/range;
      ctx.strokeStyle='rgba(85,223,208,.34)';ctx.lineWidth=2.2;
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(x*f,y*f);ctx.stroke();
      if(f>=1)continue;
      ctx.fillStyle=d<1?'#ff9565':'#87fff2';ctx.beginPath();ctx.arc(x*f,y*f,3.3,0,Math.PI*2);ctx.fill();
    }
    ctx.strokeStyle='#ffc467';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-204);ctx.stroke();
    ctx.restore();
    ctx.font='bold 36px Consolas';ctx.fillStyle='#87fff2';
    ctx.fillText('SONAR  '+range+'m',12,39);
    ctx.fillStyle=front<1?'#ff8956':'#ffe594';
    ctx.fillText((front>=range?'>':'')+front.toFixed(1)+'m',321,39);
    ctx.font='bold 30px Consolas';ctx.fillStyle='#aee9e9';
    ctx.fillText(Math.ceil(g.gas)+'%',16,303);ctx.fillText(g.echo.toFixed(1)+'s',394,303);
  }
  function draw(g){
    const depth=depthAt(g).toFixed(1),pressure=Math.ceil(g.gas*2);
    const state=[g.id,g.echo?Math.ceil(g.echo*8):0,depth,pressure,Math.floor(g.clock),g.backup,Math.ceil(g.backup?g.cell:g.power),g.dir,g.quiet].join();
    if(display===state)return;
    display=state;
    ctx.setTransform(1,0,0,1.6,0,0);
    ctx.fillStyle='#041921';ctx.fillRect(0,0,512,320);
    if(g.echo>0){drawFan(g);lcd.needsUpdate=true;return}
    function txt(label,x,y,size,col='#c4fff5'){
      ctx.fillStyle=col;ctx.font='bold '+size+'px Consolas, monospace';ctx.fillText(label,x,y);
    }
    txt(allSites[g.id].flat?'DELTA M':'DEPTH M',15,48,34,'#63bcc5');txt('BAR EQ',306,48,34,'#63bcc5');
    txt(depth,9,147,depth.length>4?85:102);txt(pressure,296,147,99,pressure<48?'#ff8663':'#ffcb75');
    ctx.fillStyle='#346274';ctx.fillRect(15,172,480,4);
    txt(String(Math.floor(g.clock/60)).padStart(2,0)+':'+String(Math.floor(g.clock%60)).padStart(2,0),16,244,58);
    txt((g.backup?'B ':'A ')+Math.ceil(g.backup?g.cell:g.power)+'%',275,244,50);
    txt('HOME '+homeCost(g).gas+'%  / '+(g.quiet?'TRIM':g.dir>0?'DIVE':'RETURN'),16,300,34,'#6fdcd6');lcd.needsUpdate=true;
  }
  function render(t,dt,g,raised){
    draw(g);lift+=((raised?1:0)-lift)*(1-Math.exp(-dt*9));
    const a=camera.aspect,b=Math.sin(t*1.69)*.006,k=Math.min(.84,a/1.5);
    eye.aspect=a;eye.updateProjectionMatrix();
    left.scale.setScalar(k);right.scale.setScalar(k);torch.visible=!g.backup;spare.visible=g.backup;
    left.position.set(-.176*a*(1-lift*(a<1?.97:.68)),-.202+.138*lift+b+(a<1?.064:0),-.515+.124*lift);
    left.rotation.set(.23+.32*lift,-.36+.25*lift,-.26+.22*lift);
    right.position.set(.181*a,-.219-.058*lift-b+(a<1?.08:0),-.498);
    right.rotation.set(.14+b+.022*g.stress*Math.sin(t*4.1),.34,-.14);
    led.material.color.setHex(g.backup?0xffaa4a:g.power?0x68ffce:0x201117);
    top.intensity=g.power||g.backup?1.27:.25;
    renderer.autoClear=false;renderer.clearDepth();renderer.render(rig,eye);renderer.autoClear=true;
  }
  return {render,reset(){lift=0;display=''}};
})();

