'use strict';
// Handheld terrain receiver in a separate near pass. Panorama exports use
// only the world scene. Screen samples the same height function as boots.
const instrument=(()=>{
  const scenelet=new T.Scene(),eye=new T.PerspectiveCamera(52,1,.01,3),hand=group(scenelet);
  place(scenelet,new T.HemisphereLight(0xe0edf3,0x665b56,1.54));
  place(scenelet,new T.DirectionalLight(0xffdfac,2.1),1,3,2);
  place(scenelet,new T.DirectionalLight(0xb9dafa,2.35),-1,2,-3);
  const shellColor=0x242e31,rubber=0x13191e,trim=0xff8224,seam=0x51565a;
  const body=group(hand);
  function bezel(w,h,d,z,r,color){
    const shape=new T.Shape(),x=w*.5,y=h*.5;
    shape.moveTo(-x+r,-y);shape.lineTo(x-r,-y);shape.quadraticCurveTo(x,-y,x,-y+r);
    shape.lineTo(x,y-r);shape.quadraticCurveTo(x,y,x-r,y);shape.lineTo(-x+r,y);
    shape.quadraticCurveTo(-x,y,-x,y-r);shape.lineTo(-x,-y+r);shape.quadraticCurveTo(-x,-y,-x+r,-y);
    mesh(body,new T.ExtrudeGeometry(shape,{depth:d,bevelThickness:.0015,bevelSize:.001,bevelSegments:2}),color,0,0,z);
  }
  bezel(.148,.221,.043,-.026,.023,rubber);
  bezel(.15,.207,.024,-.016,.015,trim);
  bezel(.137,.215,.014,.01,.016,shellColor);
  for(const s of [-1,1]){
    for(let j=-3;j<=3;j++)block(body,rubber,.075*s,j*.012,0,.008,.006,.035);
    for(const y of [-.091,.093]){
      rod(body,seam,[s*.054,y,.025],[s*.054,y,.028],.004);
      block(body,rubber,s*.054,y,.028,.005,.001,.001).rotation.z=s*.63;
    }
  }
  rod(body,rubber,[-.042,.1,0],[-.042,.177,0],.012,.009);
  oval(body,rubber,-.042,.177,0,.009,.007,.009);
  for(let i=0;i<5;i++)rod(body,shellColor,[-.042,.11+i*.005,0],[-.042,.114+i*.005,0],.013);
  for(let i=-4;i<=4;i++)block(body,rubber,i*.006,.095,.026,.003,.008,.001);
  oval(body,neon(0x74edd5),.038,.096,.026,.003,.003,.002);
  for(const x of [-.032,0,.032]){
    block(body,x?rubber:trim,x,-.082,.027,.026,.018,.006);
    block(body,0xb9cace,x,-.082,.031,.01,.0018,.001);
    if(x>0)block(body,0xb9cace,x,-.082,.031,.0018,.01,.001);
  }
  const lcd=texture(512,()=>{}),c=lcd.image.getContext('2d');
  lcd.generateMipmaps=false;lcd.minFilter=T.LinearFilter;
  mesh(body,new T.PlaneGeometry(.118,.144),new T.MeshBasicMaterial({map:lcd}),0,.01,.026);
  // A left mitten grips the case from behind. Four bent fingertips wrap
  // around the right edge and a thumb overlaps the left bumper.
  rod(hand,0xc95421,[-.179,-.26,.1],[-.043,-.084,-.042],.086,.063);
  rod(hand,rubber,[-.097,-.15,.01],[-.05,-.088,-.043],.074,.063);
  rod(hand,seam,[-.071,-.118,-.017],[-.063,-.107,-.026],.071,.069);
  oval(hand,rubber,-.016,-.036,-.054,.113,.092,.048);
  for(let i=0;i<4;i++){
    const y=.034-i*.032;
    oval(hand,shellColor,.063,y,-.037,.044,.018,.023);
    oval(hand,rubber,.088,y,-.009,.018,.017,.031);
    oval(hand,0x30383c,.084,y,.009,.014,.014,.016);
  }
  oval(hand,0x2f383b,-.091,-.028,.003,.025,.058,.026).rotation.z=-.28;
  oval(hand,rubber,-.082,.013,.022,.023,.033,.021).rotation.z=-.32;
  cable(hand,0x9c6037,.0015,[-.104,-.05,.022],[-.1,-.008,.028],[-.086,.023,.043],[-.07,.032,.035]);
  cable(hand,rubber,.003,[.05,-.109,0],[.02,-.17,.022],[-.071,-.192,.04],[-.123,-.111,.012]);
  let lift=0,last=-1;
  function display(g){
    const samples=profile(g),h=samples[0],low=Math.min(...samples)-3,high=Math.max(...samples)+3;
    const yaw=((90+g.yaw*180/pi)%360+360)%360;
    const grade=Math.round((samples[4]-h)/12*100);
    const goal=g.free?g.waypoint||lookout(g.i):points(g.i)[g.phase?2:0];
    const delta=compass(goal)-g.yaw,ang=Math.round(Math.atan2(Math.sin(delta),Math.cos(delta))*180/pi);
    const ice='#d4f9ed',accent='#ffc464',muted='#83b6ac';
    function txt(s,x,y,size,col=ice){
      c.font='bold '+size+'px Consolas,"Microsoft YaHei"';c.fillStyle=col;c.fillText(s,x,y);
    }
    c.fillStyle='#061d21';c.fillRect(0,0,512,512);
    txt('AT   /   '+String(Math.round(yaw)%360).padStart(3,'0')+'°',20,43,30,muted);
    txt(Math.abs(ang)<4?'正前方':(ang<0?'左转 ':'右转 ')+Math.abs(ang)+'°',302,43,30,accent);
    txt(Math.round(h)+' m',16,128,78);
    txt('坡度 '+(grade>0?'+':'')+grade+'%',302,100,29);
    txt('目标 '+Math.round(dist(goal))+'m',302,145,27,accent);
    for(let i=0;i<4;i++){
      c.fillStyle='#244447';c.fillRect(20,183+i*43,470,2);
      txt(i*30+'m',20+i*137,348,24,muted);
    }
    c.beginPath();
    samples.forEach((v,i)=>c.lineTo(20+i*470/30,312-129*(v-low)/(high-low)));
    c.lineWidth=5;c.strokeStyle='#7cdcc5';c.stroke();c.lineTo(490,313);c.lineTo(20,313);c.fillStyle='#56ae963a';c.fill();
    const sheltered=terrainShelter(g.x,g.z)>.28;
    txt((g.surface||surface(g).code)+'   '+(sheltered?'背风':'迎风'),20,412,33);
    txt('爬升 '+Math.round(g.ascent||0)+'m',277,412,29);
    txt('风力',20,480,30,muted);
    for(let j=0;j<16;j++){
      c.fillStyle=weather(g)*14>j?(j>7?'#ffa255':'#74ddcb'):'#264246';c.fillRect(112+23*j,452,18,26);
    }
    lcd.needsUpdate=true;
  }
  return {open:false,render(g,t,dt){
    lift+=((this.open?1:0)-lift)*(1-Math.exp(-dt*10));
    if(lift<.006)return;
    if(t-last>.11||last<0){display(g);last=t}
    const a=camera.aspect,k=Math.min(1,a*1.5);
    eye.aspect=a;eye.updateProjectionMatrix();hand.scale.setScalar(k);
    hand.position.set(-.069*a,-.055-.49*(1-lift)+.004*Math.sin(t*2),-.48);
    hand.rotation.set(-.12-.58*(1-lift),.19,-.084+.012*Math.sin(g.walked*2));
    renderer.autoClear=false;renderer.clearDepth();renderer.render(scenelet,eye);renderer.autoClear=true;
  }};
})();

