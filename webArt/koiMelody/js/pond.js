'use strict';

const Pond = (() => {
  const {sin,cos,PI} = Math;
  const tau = 2*PI;
  // Trace the silhouettes of floating leaves. The shoal swims underneath.
  const water = new Path2D(`
    M0 0 H1095 Q1093 36 1144 26 Q1154 63 1198 64
    Q1175 68 1177 83 C1074 44 1022 162 1138 156 Q1190 154 1196 118
    L1226 127 C1215 184 1271 207 1334 194 L1373 179
    Q1320 252 1443 250 Q1500 247 1494 208 L1500 203
    L1512 224 Q1475 231 1500 254 L1480 271 L1495 278
    L1487 294 L1530 288 Q1453 380 1603 394 Q1640 397 1672 380
    V941 H40 V907
    Q90 952 186 908 Q238 883 239 838 Q210 906 334 918
    Q442 915 464 863 Q460 812 392 794 Q422 800 432 792
    Q440 814 483 815 Q506 850 565 821 C619 774 518 685 424 742
    L402 771 L307 770 Q356 749 339 721 L291 705 L313 690
    C445 690 451 550 307 559 Q217 565 205 625 L193 595
    Q165 546 96 548 L76 515 Q171 535 165 478 Q161 423 72 449
    Q18 466 34 501 L0 522 Z`);
  // Separate islands are cut out via the even-odd rule.
  water.moveTo(66,402);
  water.ellipse(12,413,54,27,-.2,0,tau);
  for(const [x,y,a,b] of [[1007,52,33,24],[1064,81,22,14],[1446,282,41,28],
    [412,714,29,17],[492,895,33,22],[551,876,45,28],[626,890,38,23]]){
    water.moveTo(x+a,y);
    water.ellipse(x,y,a,b,0,0,tau);
  }

  function create(canvas,bg) {
    const ctx=canvas.getContext('2d');
    const fish=Shoal.spawn(), rings=[], rng=Shoal.random(791);
    const flecks=Array.from({length:187},()=>({
      x:rng()*1672,y:rng()*941,a:rng()*tau,r:.38+rng()*1.55
    }));
    let dirty=true,w,h,view,time=0,scene=0,still=false,nextWake=0;
    function resize() {
      if(!innerWidth||!innerHeight)return;
      const pixelRatio=Math.min(devicePixelRatio,2,2600/Math.max(innerWidth,innerHeight));
      if(w===innerWidth&&h===innerHeight&&canvas.width===Math.round(w*pixelRatio)&&canvas.height===Math.round(h*pixelRatio))return;
      w=innerWidth; h=innerHeight;
      canvas.width=Math.round(w*pixelRatio);canvas.height=Math.round(h*pixelRatio);
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      view=Shoal.frame(w,h);
      const {portrait,sx,sy,dx,dy}=view;
      bg.style.transform=portrait ? `matrix(0,${-sx},${sy},0,${dy},${h-dx})`
                                 : `matrix(${sx},0,0,${sy},${dx},${dy})`;
      dirty=true;draw(0);
    }
    function note(x,y,name){
      if(!still) Shoal.summon(fish,...view.invert(x*w,y*h));
      rings.push({x,y,age:0,name});
      if(rings.length>28)rings.shift();
    }
    function ripple(r){
      const k=Math.min(1,r.age/(r.wake?2.7:2.05)), ease=1-(1-k)**2;
      const radius=ease*(r.wake?84:158)*Math.min(1.4,view.scale**.65);
      ctx.save();
      ctx.translate(r.x*w,r.y*h);
      ctx.globalAlpha=(1-k)**1.45*(r.wake ? .54 : 1);
      if(!r.wake){
        const glow=ctx.createRadialGradient(0,0,0,0,0,Math.max(1,radius));
        glow.addColorStop(0,'#fff6b249'); glow.addColorStop(1,'#fff6b200');
        ctx.fillStyle=glow;ctx.fillRect(-radius,-radius,2*radius,2*radius);
        ctx.fillStyle='#fff6cc';ctx.font='22px KaiTi, STKaiti, serif';
        ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillText(r.name,0,-8-k*43);
      }
      ctx.scale(1,.82);ctx.rotate(k*.27+r.x*7);
      for(let i=0;i<3;i++){
        const rad=radius*(1-i*.15)-i*4;
        if(rad<1)continue;
        ctx.beginPath();ctx.arc(0,0,rad,0,tau);
        ctx.lineWidth=.9;ctx.strokeStyle='#fffbd68a';ctx.stroke();
        for(let j=0;j<3;j++){
          const a=i*4.1+j*2.1;
          ctx.beginPath();ctx.arc(0,0,rad-1,a,a+.53);
          ctx.lineWidth=(i===0?2.1:1.2);ctx.strokeStyle='#fffedbaa';ctx.stroke();
          ctx.beginPath();ctx.arc(0,0,rad+2,a+.1,a+1);
          ctx.lineWidth=1.6;ctx.strokeStyle='#022c374f';ctx.stroke();
        }
      }
      ctx.restore();
    }

    function light(){
      ctx.save();ctx.globalCompositeOperation='lighter';
      for(const f of flecks){
        const twinkle=(.5+.5*sin(time*(.8+f.r*.55)+f.a*5))**5;
        const [x,y]=view.project(f.x+9*sin(time*.45+f.a),f.y+6*cos(time*.28+f.a));
        const size=f.r*(.46+twinkle)*Math.min(1.25,view.scale**.45);
        ctx.fillStyle=scene===2?'#eaff93':'#ffe9a3';
        ctx.globalAlpha=.12+twinkle*.58;
        ctx.beginPath();ctx.arc(x,y,size*.72,0,tau);ctx.fill();
        if(size>1.38||scene===2){
          ctx.globalAlpha*=.21;
          ctx.beginPath();ctx.arc(x,y,size*2.8,0,tau);ctx.fill();
          if(size>1.8){
            ctx.globalAlpha*=3;
            ctx.fillRect(x-3*size,y-.5,size*6,1);
            ctx.fillRect(x-.5,y-2*size,1,size*4);
          }
        }
      }
      ctx.restore();
    }

    function draw(dt){
      if(still && !rings.length && !dirty)return;
      dirty=false;
      if(!still){
        time+=dt;
        Shoal.advance(fish,time,dt);
        if(time>=nextWake){
          const f=fish[Math.floor(rng()*fish.length)];
          const [x,y]=view.project(f.x+Math.cos(f.angle)*f.size*.22,f.y+Math.sin(f.angle)*f.size*.22);
          rings.push({x:x/w,y:y/h,age:.05,wake:true});
          nextWake=time+1.3+rng()*.9;
        }
      }
      ctx.clearRect(0,0,w,h);ctx.save();
      const m=ctx.getTransform();
      if(view.portrait){ctx.translate(0,h);ctx.rotate(-PI/2)}
      ctx.translate(view.dx,view.dy);ctx.scale(view.sx,view.sy);
      ctx.clip(water,'evenodd');ctx.setTransform(m);
      Koi.draw(ctx,fish,view);
      ctx.restore();
      for(let i=rings.length-1;i>=0;i--){
        const r=rings[i];
        r.age+=dt;
        if (r.age>(r.wake?2.7:2.05))rings.splice(i,1);
        else ripple(r);
      }
      light();
    }
    resize();
    addEventListener('resize',resize);
    return {draw,note,setScene(i){scene=i;dirty=true},freeze(b){still=b;dirty=true}};
  }
  return {create};
})();
