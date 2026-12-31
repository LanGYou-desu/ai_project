'use strict';
function Renderer(canvas){
  const c=canvas.getContext('2d'),{tau,dist,angle,clamp,random}=Ocean,{sin,cos,PI}=Math;
  const gold='#ffd17e',milk='#fff5cf',aqua='#87ffef',red='#ff6250',blue='#0a263b';
  const plates=Array.from(document.querySelectorAll('#plates img'));
  let W,H,zoom,view,fx=[],trail=[],clock=0,shake=0,prev;
  const rng=random(451);
  const dust=Array.from({length:240},()=>[rng(),rng(),rng(),rng()]);
  function resize(){
    const d=Math.min(devicePixelRatio||1,2,2300/innerWidth);
    canvas.width=innerWidth*d;canvas.height=innerHeight*d;
    zoom=Math.min(innerHeight/715,innerWidth/920);
    if(innerHeight>innerWidth)zoom=innerWidth/620;
    zoom=Math.max(zoom,innerHeight/1200,innerWidth/1750);
    W=innerWidth/zoom;H=innerHeight/zoom;
    c.setTransform(d*zoom,0,0,d*zoom,0,0);
    c.lineCap=c.lineJoin='round';
  }
  addEventListener('resize',resize);resize();
  function place(x,y,a=0,s=1){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)}
  const end=()=>c.restore();
  const paths=new Map();
  function draw(d,f,b,w=1){
    if(!paths.has(d))paths.set(d,new Path2D(d));
    const path=paths.get(d);
    if(f){c.fillStyle=f;c.fill(path)}
    if(b){c.lineWidth=w;c.strokeStyle=b;c.stroke(path)}
  }
  function oval(x,y,r,h,f,b,w,a=0){
    c.beginPath();c.ellipse(x,y,r,h,a,0,tau);
    if(f){c.fillStyle=f;c.fill()}
    if(b){c.strokeStyle=b;c.lineWidth=w||1;c.stroke()}
  }
  const dot=(x,y,r,f,b,w)=>oval(x,y,r,r,f,b,w);
  function arc(x,y,r,a,e,col,w){
    c.beginPath();c.arc(x,y,r,a,e);c.lineWidth=w;c.strokeStyle=col;c.stroke();
  }
  function glow(x,y,r,col,opacity=.5){
    c.save();c.globalAlpha*=opacity;c.globalCompositeOperation='lighter';
    const gr=c.createRadialGradient(x,y,0,x,y,r);
    gr.addColorStop(0,col);gr.addColorStop(.35,col+'77');gr.addColorStop(1,col+'00');
    c.fillStyle=gr;c.fillRect(x-r,y-r,2*r,2*r);end();
  }
  function gradient(y,h,...colors){
    const gr=c.createLinearGradient(0,y,0,h);
    colors.forEach((k,i)=>gr.addColorStop(i/(colors.length-1),k));return gr;
  }
  function label(x,y,msg,size=16,color=milk){
    c.save();c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.shadowBlur=6;c.shadowColor='#001926';
    c.font='bold '+size+'px "Microsoft YaHei",sans-serif';c.strokeStyle='#021927b0';c.lineWidth=4;
    c.strokeText(msg,x,y);c.fillText(msg,x,y);end();
  }
  function star(x,y,a,s,col){
    place(x,y,a,s);draw('M0 -10 Q1 -1 7 0 Q1 1 0 10 Q-1 1 -7 0 Q-1 -1 0 -10',col);end();
  }
  function ring(x,y,r,n,col,spin=0){
    place(x,y,spin);
    for(let i=0;i<n;i++){c.rotate(tau/n);arc(0,0,r,.06,tau/n-.06,col,1.2);star(r,0,0,.44,col)}
    end();
  }
  function cog(x,y,r,t,col=gold){
    place(x,y,t,r/20);dot(0,0,18,'#3f2526',col,2);
    for(let i=0;i<12;i++){c.rotate(PI/6);draw('M-2 -18 L-2 -21 H2 V-18',col)}
    dot(0,0,13,'#99452c',col,1.5);
    for(let i=0;i<6;i++){c.rotate(PI/3);dot(0,9,2.7,'#402228',col,.7)}
    dot(0,0,5,milk,col,1.3);end();
  }
  // A curved train of fins, brass scales, ribs, hinge wheels, porcelain head and whiskers.
  function koi(t,speed){
    let u=t*5+speed*.003,wave=sin(u);
    place(-32,0,.22*wave);
    for(const flip of [-1,1]){
      place(-12,0,.22*sin(u-1));c.scale(1,flip*(1+.15*wave));
      draw('M5 1 C-24 -5 -20 -34 -63 -32 Q-77 -31 -90 -36 C-54 -25 -70 -6 -29 -8 Q-8 -6 5 3',
        gradient(-33,4,'#fff5c8bd','#ffd396cf','#f25725','#942631'),milk,.9);
      draw('M1 1 C-34 -4 -31 -32 -70 -31 M-3 1 Q-41 -10 -55 -24 M-4 1 Q-34 -8 -42 -15',null,gold,.9);
      draw('M1 2 C-23 -4 -27 -17 -60 -15 C-86 -13 -85 -28 -104 -18',null,'#ffe6acde',1.1);
      end();
    }
    draw('M-18 0 Q-57 -17 -77 1 Q-51 -7 -28 4 L3 4','#ffc693aa',gold);end();
    place(-9,-7,.12*wave);
    draw('M23 -4 Q-4 -30 -23 -24 Q-42 -17 -59 -18 Q-34 4 -4 2','#ec7135',milk);
    draw('M10 -7 Q-17 -26 -40 -18 Q-22 -12 -17 0','#fff0cfb8',gold);end();
    const body='M-52 0 C-18 -10 -16 -24 18 -19 Q42 -15 47 -2 Q47 10 23 17 C-9 25 -22 8 -52 4Z';
    draw(body,gradient(-20,20,'#ffe7a2','#fa411c','#b92511','#ff9141','#fff8dc'),milk,1.4);
    c.save();c.clip(paths.get(body));
    draw('M-40 -10 L-26 -9 Q-35 7 -14 3 Q2 4 -1 21 H-34Z M4 -23 Q9 4 25 14 L45 -8 27 -24','#ffefcf');
    for(let i=0;i<7;i++)for(let j=-2;j<3;j++){
      place(14-i*9,j*9+i%2*4.5);
      draw('M0 -5 Q-12 0 0 5 Q-6 1 0 -5','#77371bb3',gold,.72);end();
    }
    end();
    place(-1,6,-.18+.28*wave);
    draw('M8 0 C-6 2 -8 29 -47 34 Q-28 27 -28 19 Q-22 0 8 0',gradient(0,34,'#e64825','#ffe7afba'),milk);
    draw('M4 2 Q-17 7 -31 26 M5 2 Q-13 12 -19 21',null,gold);end();
    draw('M22 -17 C37 -15 49 -5 47 0 Q42 13 22 17 Q34 5 22 -17',gradient(-16,16,'#fff','#fff1c5','#f9aa6a'),gold);
    draw('M23 -17 Q38 -15 42 -9 Q33 -8 29 -2Z','#e63a1f');
    draw('M47 0 Q45 3 41 3 M22 -14 Q34 6 21 15',null,'#923515',1.2);
    cog(13,1,15,u*.25);glow(13,1,29,'#ffb835',.68);
    dot(36,-4,5.2,'#271621',gold,1.8);dot(37,-5,1.7,'white');
    for(const sign of [-1,1]){
      place(44,1,wave*.12);c.scale(1,sign);
      draw('M0 0 C24 0 7 24 -12 23 Q-35 22 -41 32',null,'#fff4b6dc',.87);end();
    }
  }
  function fry(t,color){
    place(0,0,.09*sin(t*4));
    draw('M23 0 Q9 -14 -13 -1 Q-28 -11 -31 -10 Q-24 0 -30 10 L-13 1 Q10 14 23 0',color);end();
  }
  function lantern(t,on,bell){
    const col=on?gold:aqua;
    glow(0,0,103,on?'#ff9a22':'#72f6ff',on?.89:.37);
    place(0,0,.08*sin(t));
    for(const side of [-1,1]){
      place(0,0);c.scale(side,1);
      draw('M0 -48 L19 -28 M0 27 Q9 42 5 54 L2 70',null,gold,1.3);
      draw('M2 40 Q11 45 5 64 L1 68Z',on?red:'#49c9c7',gold,.8);end();
    }
    dot(0,-49,4,blue,gold,2);
    if(bell){
      draw('M-28 21 Q-17 14 -18 -10 C-17 -37 17 -37 18 -10 Q17 14 28 21Z',gradient(-18,25,blue,'#ba7335','#ffd882','#622926'),gold,2);
      oval(0,21,28,6,blue,gold,2);dot(0,25,6,gold);
    }else{
      oval(0,0,28,30,gradient(-30,30,...(on?['#b4331d','#ff9723','#ffdc53','#f93c1d']:['#0c384b','#148289','#145069','#0b263b'])),gold,2);
      for(let i=1;i<=3;i++)oval(0,0,7*i,29,null,'#ffe5a180');
      for(let i of [-1,1]){oval(0,i*28,15,4,blue,gold,2);oval(0,i*23,19,3,null,gold)}
    }
    dot(0,0,12,blue,col,1.6);star(0,0,0,1,col);end();
  }
  function tentacles(n,t,col,len,bend){
    for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*12,d=len*(1+.21*cos(i*4)),a=bend*sin(t*2+i*.8);
      c.beginPath();c.moveTo(x,7);c.bezierCurveTo(x*1.8+a,d*.33,x-a,d*.65,x*2+a,d);
      c.strokeStyle=col;c.lineWidth=2+i%4;c.stroke();dot(x*2+a,d,3,milk);
    }
  }
  function enemy(f,t,big=false){
    const col=f.stun>0?aqua:red;
    place(f.x,f.y,0,big?1.33:1);
    glow(0,0,61,col,.33);
    if(f.type===0||f.type===3){
      tentacles(5,t,col+'b0',39,9);
      c.scale(1+.08*cos(t*3),1);
      draw('M-30 6 C-30 -34 30 -34 30 6 Q0 17 -30 6',gradient(-30,12,col,'#831e4e','#301434'),col,1.5);
      oval(0,6,29,6,'#521431',col);
      if(f.type===3)ring(0,0,33,6,col,t);
    }else if(f.type===1){
      ring(0,0,26,6,col,-t);
      for(let i=0;i<8;i++){c.rotate(PI/4);draw('M-6 -14 L0 -33 6 -14','#b82642',col)}
      dot(0,0,19,'#32132a',col,2);
    }else{
      c.scale(f.flip?-1:1,1);
      draw('M-39 -21 L-21 -8 -1 -21 24 -13 38 0 22 10 -1 20 -21 8 -39 21 -33 0Z','#3e1831',col,2);
      draw('M-22 -7 L-8 -1 -22 8 M20 -4 L27 0 20 4 M2 -14 L-6 0 3 14',null,col,2);
    }
    dot(8,-3,7,col);dot(9,-4,3,milk);
    if(big){
      draw('M-8 -12 L-18 -28 2 -20 22 -25 14 -14',gold,red,1);
      cog(-5,1,10,t);ring(0,0,46,4,gold,t*.4);
    }
    if(f.stun>0)ring(0,0,40,5,aqua,t);
    end();
  }
  function guardian(b,t,id){
    if(!b.hp)return;
    place(b.x,b.y,.055*sin(t*3));
    const col=b.stun>0?aqua:b.immune>0?'#aaa7ba':red;
    const skin=gradient(-90,76,['#62e3e8','#f79775','#94aca0','#fc7e9a','#ff8544','#ede8b1'][id],'#3e3452','#15172d','#621f3a');
    glow(0,0,218,col,.27);
    if(id===0||id===4)tentacles(12,t,id?'#f36636aa':'#75e2eda9',165,27);
    for(const side of [-1,1]){
      place(0,0);c.scale(side,1);
      if(id===1||id===5){
        c.rotate(.15*sin(t*3));
        draw('M5 -55 Q65 -47 206 -118 Q142 -44 134 14 Q86 13 10 73Z',skin,gold,2);
        for(let i=0;i<5;i++){
          place(13,-31+i*16);c.rotate(i*.073);
          draw('M0 0 Q69 -8 155 -58 L108 -23 Q71 -20 0 0','#f58b7c59',gold);end();
        }
      }
      if(id===2||id===3||id===5)for(let i=0;i<4;i++){
        place(38,6,(i-1.5)*.49+.11*sin(t*4+i),id===5?.85:1);
        draw('M0 -9 L74 -26 116 -14 161 63 112 8 67 0 0 12Z',skin,gold,2);
        draw('M114 -3 L149 44 125 28',red,gold);cog(72,-12,10,t);end();
      }
      end();
    }
    if(id===2)draw('M-21 57 L0 210 21 57',skin,gold,2);
    if(id===0)draw('M-117 14 C-107 -130 107 -130 117 14 Q0 52 -117 14',skin,gold,3);
    if(id===0){
      for(let i=-4;i<=4;i++){
        place(i*22,0,-i*.06);
        draw('M0 16 Q-27 -47 0 -80 Q27 -47 0 16','#8bffed1f','#b7ffffb5',1.1);
        star(0,5,t,.6,milk);end();
      }
    }
    if(id===4)draw('M-75 18 Q-81 -80 0 -169 Q81 -80 75 18Z',skin,gold,3);
    oval(0,0,77,69,skin,gold,2);
    for(let i=0;i<12;i++){
      place(0,0,i*PI/6);
      draw('M-11 -62 Q0 -113 11 -62 L0 -42Z',skin,gold,1.5);
      dot(0,-68,3,col);end();
    }
    cog(0,0,56,-t*.3);dot(0,0,30,blue,col,3);ring(0,0,25,6,col,t);
    star(0,0,0,2,col);glow(0,0,54,col);
    if(b.fire<.45)ring(0,0,108,12,red,t*2);
    end();
  }
  function reef(o){
    place(o.x,o.y,o.phase,o.r/100);
    const r=random(Math.round(o.phase*536));
    for(let i=0;i<10;i++){
      c.rotate(.6283);
      const h=56+26*r();
      place(0,-h,0,.7+r()*.25);
      draw('M-36 9 L-30 -22 -6 -36 27 -18 38 12 16 36 -22 36Z',gradient(-35,20,'#297078','#102c41','#051529'),'#497678');
      draw('M-30 -22 L-6 -36 27 -18 2 -13Z','#4e9a8c66');
      if(i%2===1)draw('M0 -26 Q-10 -42 -2 -66 L1 -47 14 -55 1 -39 3 -29Z','#df5c45',gold,.6);
      end();
    }
    dot(0,0,69,'#091f31');ring(0,0,47,6,'#478084',0);
    cog(0,0,29,o.phase,'#579e97');end();
  }
  function gate(o,t,open){
    place(o.x,o.y);const col=open?gold:'#88b7c8';
    glow(0,0,146,col,open?.75:.15);
    dot(0,0,79,'#03172875',col,3);ring(0,0,87,12,col,t*.25);
    for(const s of [-1,1]){
      place(0,0);c.scale(s,1);
      draw('M57 -72 H71 V81 H56Z M50 79 H79 V93 H50Z','#57252a',gold,2);
      draw('M0 -101 Q70 -73 111 -102 L81 -71 H0','#102739',gold,2);
      draw('M0 -70 H84 V-60 H0','#973a27',gold);end();
    }
    star(0,0,t,.9+sin(t)*.3,col);label(0,41,open?'游入潮门':'潮门未开',17,col);end();
  }
  function objective(g,o,t,goal){
    const {mode,p}=g;
    const on=o.done,r=mode==='web'?212:mode==='watch'?122:p.radius;
    const near=dist(o,p)<=r;
    if(mode==='escort'&&on)return;
    if(mode==='hunt'){
      if(!on)enemy({...o,type:2,flip:p.x<o.x},t,true);else return;
    }
    place(o.x,o.y);
    if(mode==='watch'){
      dot(0,0,r,on?'#7affcc19':'#ffcf5922',on?aqua:gold,2);
      arc(0,0,r,-PI/2,-PI/2+tau*Math.min(1,o.charge/5),aqua,7);
    }else if(!on&&(near||o===goal)){
      ring(0,0,r,10,near?'#ffdf8ead':'#fff2bd42',t*.12);
    }
    if(!on&&o===goal){
      const y=-80+sin(t*3)*5;
      place(0,y);draw('M-10 -5 L0 1 10 -5 0 8Z',gold,milk);end();
    }
    if(mode==='escort'){
      if(!on){glow(0,0,67,aqua);fry(t,milk);dot(11,-1,2,blue);ring(0,0,37,6,gold,t*.34)}
    }else if(mode==='web'){
      if(!on){
        glow(0,0,70,red);dot(0,0,33,'#80263a',red,2);
        for(let i=0;i<6;i++)oval(0,0,19,47,null,gold,1.4,i*PI/6+t*.3);
        star(0,0,t,1.4,red);
      }
    }else if(mode!=='hunt')lantern(t+o.phase,on,mode==='chime');
    if(!on&&['chime','chain'].includes(mode))label(0,-6,String(o.i+1),23);
    if(!on&&near&&o===goal&&mode!=='watch')label(0,86,mode==='web'||o.stun>0?'冲 刺':'灯 波',16,gold);
    end();
  }
  function bubbles(t,x=0,y=0){
    for(const [u,v,z,k] of dust){
      const px=((u*W+W*10+sin(t*z+u*12)*22-x*z*.44)%W+W)%W;
      const py=((v*H-t*(4+z*19)-y*z*.44)%H+H)%H;
      if(k<.08){dot(px,py,2+z*4,null,'#d0fffb4a');dot(px-1,py-z*3,1,'#fff9')}
      else if(k<.13)star(px,py,0,.16+sin(t*2+u*12)*.13,gold);
      else dot(px,py,.4+z*1.4,k<.5?'#ffa33994':'#cbffff73');
    }
  }
  function effect(e){
    if(e.type==='hurt')shake=.36;
    fx.push({...e,age:0});
  }
  function frame(g,dt,home,story=false){
    clock+=dt;const t=clock;
    c.clearRect(0,0,W,H);
    if(home||!g){bubbles(t);return}
    if(g!==prev){fx=[];trail=[];shake=0;prev=g}
    const {w,h,p,gate:door,sea,relic,boss}=g;
    const bound=(v,s,m)=>m>s?clamp(v-s/2,0,m-s):(m-s)/2;
    const x=bound(p.x,W,w),y=bound(p.y,H,h);
    view={x,y};
    const pic=plates[sea],bw=Math.max(W,H*1.778)*1.22,bh=bw/1.77778;
    if(pic?.naturalWidth)c.drawImage(pic,-(bw-W)*(x+W/2)/w,-(bh-H)*(y+H/2)/h,bw,bh);
    c.fillStyle=g.dark?'#18072f99':'#00142132';c.fillRect(0,0,W,H);
    for(let i=0;i<3;i++){
      place((W*2+(i+1)*W*.38-((t*23+x*.38)%(W+280)))%(W+280)-120,H*(.23+.25*i)-y*.09);
      c.globalAlpha=.34;
      for(let k=0;k<11;k++){
        place(sin(k*47)*96,cos(k*15)*38+sin(t+k)*3,PI,.28+.2*cos(k));fry(t,'#001f36');end();
      }
      end();
    }
    bubbles(t,x,y);
    shake=Math.max(0,shake-dt);
    place(-x+shake*sin(t*150)*11,-y+shake*cos(t*127)*11);
    c.strokeStyle='#a5f1f24d';c.lineWidth=2;c.strokeRect(12,12,w-24,h-24);
    const visible=(o,pad=180)=>o.x+pad>x&&o.x-pad<x+W&&o.y+pad>y&&o.y-pad<y+H;
    for(const f of g.flows)if(visible(f,285)){
      place(f.x,f.y,f.a);dot(0,0,f.r,'#83eaf50a','#83eaf538');
      for(let i=0;i<15;i++){
        place((t*84+i*75)%(f.r*1.4)-f.r*.7,sin(i*452)*f.r*.62);
        draw('M-30 0 H10 L2 -5 M10 0 L2 5',null,'#bcf6fd68',1.4);end();
      }end();
    }
    for(const o of g.reefs)if(visible(o))reef(o);
    for(const l of g.loot)if(!l.taken&&visible(l,40)){
      const col=l.heal?aqua:gold;
      place(l.x,l.y+sin(t*2+l.x)*4);
      glow(0,0,31,col,.68);dot(0,0,l.heal?10:6,l.heal?'#117973':'#e59a40',milk,1.2);
      if(l.heal)draw('M-5 0H5 M0 -5V5',null,milk,3);
      else star(-2,-2,0,.65,milk);end();
    }
    if(!relic.taken&&visible(relic)){
      place(relic.x,relic.y+sin(t*2)*7);glow(0,0,94,'#b499ff');
      ring(0,0,35,6,'#ebc1ff',t*.42);
      draw('M0 -25 L18 0 0 25 -18 0Z','#744695',milk,2);
      draw('M0 -25 V25 L-18 0Z','#d697ef');star(0,0,t*.5,1,milk);
      label(0,55,'遗物',15,'#f4d3ff');end();
    }
    const goal=Ocean.next(g),open=Ocean.ready(g);
    if(visible(door))gate(door,t,open);
    if(g.mode==='chain'){
      const path=g.targets.slice(0,Ocean.count(g)+1);
      c.beginPath();for(const o of path)c.lineTo(o.x,o.y);
      c.lineWidth=2;c.strokeStyle=gold;c.setLineDash([6,10]);c.lineDashOffset=-t*40;c.stroke();c.setLineDash([]);
    }
    for(const o of g.targets)if(visible(o,260))objective(g,o,t,goal);
    for(const f of g.foes)if(visible(f,80))enemy({...f,flip:p.x<f.x},t+f.phase);
    if(boss)guardian(boss,t,sea);
    for(const q of g.shots)if(visible(q,30)){
      glow(q.x,q.y,24,red);dot(q.x,q.y,7,'#ff244e','#ffeac2',2);
    }
    if(dt>0){
      trail.unshift({x:p.x,y:p.y,a:p.a});if(trail.length>135)trail.pop();
    }
    if(g.mode==='escort')for(let i=0;i<Ocean.count(g);i++){
      const o=trail[Math.min(trail.length-1,16+i*15)]||p;
      place(o.x+cos(t+i*2)*35,o.y+sin(t+i*2)*38,o.a,.75);
      glow(0,0,35,aqua);fry(t+i,milk);end();
    }
    for(let i=0;i<Math.min(trail.length,40);i+=2){
      const o=trail[i];
      dot(o.x-40*cos(o.a)+sin(i*5)*13,o.y-40*sin(o.a)+sin(i*3)*13,i%3+1,p.dash?milk:'#ffde9277');
    }
    place(p.x,p.y+sin(t*3)*2,p.a);
    if(cos(p.a)<0)c.scale(1,-1);
    glow(0,0,p.dash?151:95,'#ff942a',.49);
    if(p.inv>0)ring(0,0,60,6,'#a5fffa99',t);
    if(p.charm===0&&!p.blocked)dot(0,0,62,'#7cf9ff0a','#9dfcfba6',1.5);
    if(p.dash)draw('M16 -12 Q-120 -22 -245 0 Q-120 20 16 12','#ffe5a474');
    koi(t,Math.hypot(p.vx,p.vy));end();
    fx=fx.filter(e=>{
      e.age+=dt;
      const a=e.age;
      place(e.x,e.y);
      if(e.type==='pulse'&&a<.55){
        const r=e.r*(1-(1-a/.55)**3);
        c.globalAlpha=1-a/.55;
        dot(0,0,r,'#ffdc6633',milk,4);ring(0,0,r*.85,14,gold,a);
      }
      if(a<.7){
        c.globalAlpha=1-a/.7;
        for(let i=0;i<16;i++){
          const r=a*(80+i*13);
          star(cos(i*23)*r,sin(i*23)*r,i+a,.6,e.type==='hurt'?red:gold);
        }
      }
      c.globalAlpha=clamp(2-a*1.4,0,1);
      if(e.text)label(0,-55-a*45,e.text,19,e.type==='hurt'?red:milk);
      end();return a<1.45;
    });
    end();
    const fog=gradient(0,H,'#0013208f','#01132400','#01132400','#01132400','#00132083');
    c.fillStyle=fog;c.fillRect(0,0,W,H);
    if(shake){c.fillStyle='rgba(255,65,40,'+shake*.6+')';c.fillRect(0,0,W,H)}
    const gx=goal.x-x,gy=goal.y-y;
    const bottom=story?(H>W?H*.62:H-187):H-128;
    if(gx<45||gx>W-45||gy<100||gy>bottom+34){
      const a=angle(p,goal),u=clamp(gx,58,W-58),v=clamp(gy,H>W?220:126,bottom);
      place(u,v,a);
      glow(0,0,43,gold);dot(0,0,20,'#0b2838dd',gold,1);
      draw('M15 0 L-8 -9 -4 0 -8 9Z',gold);end();
      label(u,v+34,Math.ceil(dist(p,goal)/10)+' 米',15);
    }
  }
  function vector(g,e){
    return {x:(e.clientX/zoom+view.x-g.p.x)/65,y:(e.clientY/zoom+view.y-g.p.y)/65};
  }
  return {frame,effect,vector};
}
