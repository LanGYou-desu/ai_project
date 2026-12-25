'use strict';

const Koi = (() => {
  const {sin,cos,PI} = Math;
  const coats = {
    red:   ['#ffefd8','#fc4920','#d8260b','#ffebcc'],
    pearl: ['#fff9e4','#f23916','#e3270a','#fff8e9'],
    ink:   ['#fff1cf','#222c33','#fb4814','#e9dcc4'],
    sun:   ['#ff7526','#e6330c','#ffac33','#ffba66'],
    gold:  ['#ffca48','#ff9112','#fff19a','#ffe69d']
  };

  // Construct the centre line from tangent angles, keeping segment lengths fixed.
  function backbone(f) {
    const path = [];
    let x=0, y=0;
    for(let i=0; i<=110; i++) {
      const u = (i-22)/78;
      const theta = (.09+.89*u*u)*sin(f.phase-u*4.6) - f.bend*u*1.85;
      const c = cos(theta), s = sin(theta);
      path.push([x,y,c,s]);
      x+=c; y+=s;
    }
    const [ox,oy]=path[22];
    return (t,v=0)=>{
      const i=Math.floor(t), a=path[i], k=t-i;
      return [a[0]-ox+k*a[2]-v*a[3], a[1]-oy+k*a[3]+v*a[2]];
    };
  }

  function paint(ctx,f,shadow=false) {
    const p = backbone(f), rng = Shoal.random(1441+f.id*157);
    const [skin,mark,accent,fin] = coats[f.coat];
    const move = (x,y)=>ctx.moveTo(...p(x,y));
    const line = (x,y)=>ctx.lineTo(...p(x,y));
    const curve = (a,b,c,d,e,g)=>ctx.bezierCurveTo(...p(a,b),...p(c,d),...p(e,g));
    function fill(color){ctx.fillStyle=color;ctx.fill()}
    function stroke(color,w){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}
    function dot(t,v,r,color) {
      ctx.beginPath();ctx.arc(...p(t,v),r,0,2*PI);fill(color);
    }
    function ramp(a,b,...colors) {
      const g=ctx.createLinearGradient(...a,...b);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      return g;
    }
    function plume(x,y,w,s,h,tail) {
      const a = tail ? 8 : w*.49;
      const z = s*h;
      ctx.beginPath(); move(x,y);
      curve(x+a,y+z*.16,x+w*.43,y+z*1.05,x+w,y+z);
      if(tail) curve(x+w*.84,z*.74,x+w*.77,z*.14,x+w*.69,0);
      else curve(x+w*1.03,y+z*.61,x+w*.89,y+z*.3,x+3,y-s);
      line(x,y-s*1.6);
      ctx.closePath();
      if(shadow) {fill('#00212a');return}
      fill(ramp(p(x,y),p(x+w,y+z),fin+'82',fin+'d5',fin+'60'));
      stroke('#fff9d38a',.26);
      ctx.save();ctx.clip();
      for(let i=0;i<14;i++) {
        const r=i/14;
        ctx.beginPath();move(x,y-s*.2);
        curve(x+a,y+z*r*.16,x+w*.5,y+z*r,x+w*(.68+.37*r),y+z*r);
        stroke(i%3===0?'#7f471e50':'#ffffe992',.12+rng()*.22);
      }
      ctx.restore();
    }
    for(const s of [-1,1]){
      plume(72,0,s===1?30:27,s,10.4+2*sin(f.phase-3.3),true);
      plume(46,s*5,12,s,6+sin(f.phase),false);
      plume(19,s*8,17,s,11+2*sin(f.phase+s*.38),false);
    }
    const body = ()=>{
      ctx.beginPath();move(0,0);
      curve(0,-5,8,-10.6,22,-11.1);
      curve(39,-11.4,57,-4.3,66,-3.25);
      curve(70,-2.8,74,-2.4,78,-2.6);
      line(78,2.6);
      curve(74,2.4,70,2.8,66,3.25);
      curve(57,4.3,39,11.4,22,11.1);
      curve(8,10.6,0,5,0,0);
      ctx.closePath();
    };
    body();
    if(shadow){ fill('#00212a');return }
    fill(skin);
    ctx.save();
    ctx.clip();
    function spot(t,v,w,h,color) {
      ctx.beginPath();
      for(let j=0;j<38;j++){
        const a=j*PI/19;
        const r=.94+.12*sin(a*3+t)+.09*sin(a*5+v)+.14*rng();
        line(Math.max(0,t+w*cos(a)*r),v+h*sin(a)*r);
      }
      ctx.closePath();fill(color);
    }
    if(f.coat==='pearl') spot(10,0,6.7,6.1,mark);
    else {
      const warm=f.coat==='sun'||f.coat==='gold';
      spot(10,-1,8,7,warm?skin:mark);
      for(let i=0; i<7;i++){
        const y=(i%2?1:-1)*(rng()*6);
        const color=f.coat==='ink' ? (i%3===0?accent:mark) : i%4===0?accent:mark;
        ctx.globalAlpha = warm ? .36 : 1;
        spot(18+8.7*i+rng()*4,y,4.5+6*rng(),3+5*rng(),color);
        if(f.coat==='ink') spot(14+i*9,-y+2,rng()*3,rng()*4,mark);
      }
      ctx.globalAlpha=1;
    }
    // Overlapping arcs of the scales, with scattered gold highlights.
    for(let i=0; i<22; i++){
      const t=18+i*2.56;
      for(let j=-4; j<=4; j++){
        const v=j*2.16+(i%2)*1.08;
        const lit=rng();
        ctx.beginPath();move(t,v-1.5);
        curve(t+2.45,v-1.13,t+2.45,v+1.13,t,v+1.5);
        stroke(lit>.87?'#fff9bfaa':lit>.37?'#fff9e756':'#8c391333',.14+lit*.24);
      }
    }
    body();
    fill(ramp(p(23,-11),p(23,11),'#351f298a','#bb441117','#fff6cf36','#ffb02505','#4d34387c'));
    for(let i=0;i<75;i++) dot(4+rng()*68,(rng()-.52)*15,rng()*.51,'#ffffcf78');
    ctx.restore();

    // Folded dorsal fin.
    ctx.beginPath();move(24,0); curve(32,1.8,41,-3.1,58,.2);
    curve(48,.2,32,3.6,24,0);fill('#7f442067');stroke('#ffeed99a',.35);
    ctx.beginPath();move(25,0);curve(34,0,45,-2,57,.2);stroke('#fff6dbbb',.74);
    for(const s of [-1,1]){
      // Operculum, eyes and the two short barbels.
      ctx.beginPath();move(16,s*2.9);curve(21,s*6,18,s*10,14,s*9.8);
      stroke('#9f511c88',.48);stroke('#fff9e799',.22);
      dot(8.4,s*7.44,1.29,'#ffcc7b');
      dot(8.1,s*7.61,1,'#231f20');
      dot(7.65,s*7.3,.32,'white');
      ctx.beginPath();move(1,s*2);curve(1.3,s*4.8,3.3,s*6.1,4.3,s*8.2);stroke(fin+'db',.37);
      dot(3.8,s*3.75,.45,'#99401863');
    }
    ctx.beginPath();move(.7,-2.5);curve(.3,-.8,.3,.8,.7,2.5);stroke('#c56444a1',.42);
  }

  function draw(ctx,fish,view){
    for(const shadow of [true,false]){
      ctx.save();
      for(const f of fish){
        ctx.save();
        const [x,y]=view.project(f.x,f.y), s=view.scale*f.size/100;
        ctx.translate(x+(shadow?25*view.scale:0),y+(shadow?42*view.scale:0));
        ctx.rotate(f.angle+PI-(view.portrait?PI/2:0));
        ctx.scale(s,s);
        if(shadow) ctx.globalAlpha=.26;
        paint(ctx,f,shadow);
        ctx.restore();
      }
      ctx.restore();
    }
  }
  return {draw};
})();
