'use strict';

// The drawing uses a 900-unit vertical axis. Recompose at each aspect ratio.
const Painting = (() => {
  const {layout, palettes, random, clamp} = ShanWai;
  const H = 900;
  function noise(seed) {
    const r = random(seed), table = Float32Array.from({length:4096}, () => r()*2-1);
    return x => {
      const i = Math.floor(x), t = x-i;
      return table[i & 4095] + (table[(i+1) & 4095]-table[i & 4095])*t*t*(3-2*t);
    };
  }

  function surface(width,height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  function gradient(c,y1,y2,...colors) {
    const g = c.createLinearGradient(0,y1,0,y2);
    colors.forEach((color,i) => g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function line(c,x,y,u,v,width=1) {
    c.lineWidth = width;
    c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.stroke();
  }
  function oval(c,x,y,w,h) {
    c.beginPath(); c.ellipse(x,y,w,h,0,0,Math.PI*2); c.fill();
  }

  // Irregular side shoots share a leaning trunk. Taller pines carry broken fans of needles.
  function pine(c,r,x,y,h,detailed=false) {
    const bend = (r()-.5)*h*.17;
    const tip = x+bend;
    line(c,x,y,tip,y-h,Math.max(.5,h*.022));
    const count = detailed ? 27 : 10;
    for (let i=1; i<=count; i++) {
      const t = i/count;
      const a = tip-bend*t*.82, b = y-h+h*t*.83;
      let l = h*(.038+.228*t)*(.42+r()*.7)*(i%2 ? -1 : 1);
      if (r()<.17) l *= .28;
      const end = b+(r()-.25)*h*.085;
      if (detailed) {
        line(c,a,b,a+l,end,h*.009);
        for (let j=0; j<16; j++) {
          const f = .24 + r()*.8;
          const u = a+f*l, v = b+(end-b)*f;
          const w = h*(.004+r()*.018);
          oval(c,u,v-h*r()*.036,w*1.2,w*.56);
          line(c,u,v,u+l*.18,v-w*2,.85);
        }
      } else {
        c.beginPath(); c.moveTo(a,b-h*.105); c.lineTo(a+l,end+h*.07);
        c.lineTo(a,b+h*.02); c.fill();
      }
    }
  }

  // Each profile combines a stable composition with several scales of rock contours.
  function profile(w,s,g,i) {
    const n = noise(s.seed*97+i*151), p = g.peak;
    const peaks = [
      [[.03,.23,.30],[.38,.20,.17],[.67,.34,.24],[.96,.36,.28]],
      [[.01,.24,.23],[.42,.16,.22],[p-.11,.32,.24],[1,.27,.25]],
      [[.04,.17,.24],[.32,.10,.14],[p,.43,.232],[1.1,.28,.26]],
      [[-.04,.265,.29],[.29,.105,.23],[p-.17,.18,.17],[.97,.295,.275]],
      [[-.035,.24,.34],[.36,.066,.15],[.81,.135,.205],[1.05,.25,.29]],
      [[-.1,.255,.42],[.27,.069,.15],[.86,.057,.154],[1.04,.194,.227]]
    ][i];
    // Let the main summit change width and height without disturbing the title area.
    const variation = random(832*s.seed + i);
    if (s.seed !== ShanWai.first.seed) {
      for (const point of peaks) {
        point[0] += (variation()-.5)*.124;
        point[1] *= .74 + variation()*.47;
        point[2] *= .62 + variation()*.72;
      }
    }
    const y0 = H*g.level, d = .99-g.narrow*.28;
    const stretch = Math.max(w,680);
    const amp = [35,39,39,29,25,14][i];
    const data = new Float32Array(Math.ceil(w)+2);
    for (let x=0; x<data.length; x++) {
      const t = x/w;
      let high = 0;
      for (const [center, height, width] of peaks) {
        const z = Math.abs(t-center)/width;
        high = Math.max(high, height*Math.max(0,1-z*.72));
      }
      const f = t*stretch;
      const rough = n(f/138)*1.07 + n(f/63)*.6 + n(f/25)*.288 + n(f/11)*.145 +
        n(f/4)*.067 + n(f/1.8)*.046;
      const protect = t < .46 ? clamp((.46-t)*5,0,1) : 0;
      const rise = (H*high + rough*amp)*d*g.scale;
      const ceiling = (.54-.31*protect-.035*g.narrow)*H;
      const excess = Math.max(0,rise-ceiling+85);
      const height = rise - excess + 85*excess/(85+excess);
      data[x] = y0-height + Math.max(0,i-2)*6;
    }
    return data;
  }

  function ridge(c,w,s,p,g,i) {
    const y0 = H*g.level, data = profile(w,s,g,i);
    const r = random(s.seed*917+i*53);
    const tone = p.hills[i];
    let top = y0;
    c.save();
    c.beginPath(); c.moveTo(0,y0+1);
    for (let x=0; x<=w+1; x++) {
      top = Math.min(top,data[x]);
      c.lineTo(x,data[x]);
    }
    c.lineTo(w+1,y0+1); c.closePath();
    c.save(); c.clip();
    c.fillStyle = tone;
    c.fillRect(0,top-1,w,y0-top+3);
    // Broken washes following creases in the rock, with thin, dry edges.
    const n = noise(300+i+s.seed*43);
    const count = w*(i===2 ? 1.35 : .55);
    for (let j=0;j<count;j++) {
      const x = Math.floor(r()*w);
      const a = data[x];
      const high = y0-a;
      if (high <= 3) continue;
      const slope = (data[Math.min(data.length-1,x+18)]-data[Math.max(0,x-18)])/36;
      const light = slope+n(x/33)*.8 < -.13;
      const dist = (18+r()*high)*(.35+r()*.8);
      const lean = clamp(slope,-1,1)*.49-.34+n(x/96)*.51;
      c.fillStyle = light ? p.fog : p.ink;
      c.globalAlpha = (.012+r()*.058)*(i===2 ? 1.55 : .8);
      const breadth = 1+r()**3*30;
      c.beginPath(); c.moveTo(x,a-2);
      for(let k=1;k<=10;k++) {
        const v = dist*k*.1;
        c.lineTo(x+lean*v + n(v/19+x*.005)*v*.12+(r()-.5)*5,a+v);
      }
      c.lineTo(x+breadth*.6+lean*dist*.46,a+dist*.46);
      c.lineTo(x+breadth,a-5);
      c.fill();
    }

    const fog = s.mist/100;
    c.globalAlpha = clamp(.22+fog*1.06,0,.96);
    c.fillStyle = gradient(c,top,y0,tone+'00',p.fog+'4c',p.fog);
    c.fillRect(0,top,w,y0-top);
    c.fillStyle = p.fog;
    for (let k=0; k<28; k++) {
      const x = r()*w, y = y0-(y0-top)*(.075+r()*.46);
      c.globalAlpha = (.015 + .045*r())*fog;
      oval(c,x,y,w*(.055+r()*.18),1+r()*13);
    }
    c.restore();

    if (i>=3) {
      c.fillStyle = c.strokeStyle = tone;
      for(let j=0;j<w*.008*s.woods;j++) {
        const x = Math.floor(r()*w);
        const y = data[x]+3;
        if(y>y0 || n(x/48)+r()<.09) continue;
        c.globalAlpha = (.29+.55*r())*clamp((y0-y)/86,.13,1);
        pine(c,r,x,y, (3+r()**2*[0,0,0,6,13,26][i])*(1-g.narrow*.37));
      }
    }
    c.restore();
  }

  function water(c,w,s,p,g) {
    const y0 = H*g.level, r = random(s.seed+271);
    c.fillStyle = gradient(c,y0,H,p.fog,p.water,p.deep);
    c.fillRect(0,y0,w,H-y0);
    c.save();
    const scale = c.canvas.height/H;
    for (let y=1; y<H-y0; y+=1) {
      const t = y/(H-y0), drift = (r()-.5)*(6+t*78);
      c.globalAlpha = .36-t*.12;
      c.drawImage(c.canvas,0,(y0-y*.97-r()*3)*scale,c.canvas.width,1.5*scale,drift,y0+y,w,1.35);
    }
    for (let i=0;i<w*3;i++) {
      const x = w*r(), t = r(), y = y0+t*t*(H-y0);
      c.globalAlpha = .04+r()*.21;
      c.fillStyle = r()<.7 ? p.fog : p.deep;
      oval(c,x,y,1+r()**3*38,.18+r()*.69);
    }
    c.restore();
  }

  function shore(c,w,s,p,g,side,layer) {
    c.save();
    if (side) { c.translate(w,0); c.scale(-1,1); }
    const r = random(s.seed*391+side*31+layer*71), n = noise(s.seed+side*79+layer*23);
    const size = g.size/H;
    const length = w*(layer ? (side ? .34 : .436) : (side ? .278 : .346));
    const y0 = H*g.level+(layer ? 310 : 43+side*19);
    const rise = (layer ? 267 : 123)*(side ? .82 : 1)*size;
    const tone = layer ? p.ink : p.hills[5];
    const points = [];
    c.fillStyle = c.strokeStyle = tone;
    c.beginPath(); c.moveTo(0,y0);
    for(let x=0;x<=length;x++) {
      const t = 1-x/length;
      const y = y0-Math.max(0,t**1.45*rise + (n(x/55)*28 + n(x/19)*9 + n(x/4)*3)*t**.55*size);
      points.push(y); c.lineTo(x,y);
    }
    c.lineTo(length,y0); c.closePath(); c.fill();
    for (let j=0;j<length*.65;j++) {
      const x = Math.floor(length*r()),t = 1-x/length;
      const rad = (1+r()**2*15)*size;
      oval(c,x,points[x],rad,rad*(.16+r()*.28));
      if (r() > s.woods/89 || t<.04) continue;
      const h = (10+r()**3*(layer ? 94 : 48))*(.35+t)*size;
      pine(c,r,x,points[x]+3,h,h>48);
    }
    if (s.woods>0 && layer) {
      for (const [pos,h] of (side ? [[.09,244],[.19,125],[.37,114]] : [[.156,243],[.24,171],[.37,126],[.45,102]])) {
        const x = Math.floor(pos*length);
        pine(c,r,x,points[x]+5,h*size*(.68+s.woods*.005),true);
      }
    }
    if (!layer) {
      for (let i=0;i<450;i++) {
        const f = r(), y = y0+r()**2*(1-f)*92;
        c.globalAlpha = .035+r()*.18;
        oval(c,f*length,y,2+r()*43,.2+r()*1.7);
      }
      c.globalAlpha = .86;
      for(let i=0;i<40;i++) oval(c,r()*length*1.12,y0+r()*3,2+r()*18,r()**2*4);
    }
    c.restore();
  }

  function terrain(width,height,s) {
    const canvas = surface(width,height), c = canvas.getContext('2d');
    const w = H*width/height, p = palettes[s.palette], g = layout(s,w,H);
    c.scale(height/H,height/H);
    for(let i=0;i<6;i++) ridge(c,w,s,p,g,i);
    water(c,w,s,p,g);
    for(let layer=0;layer<2;layer++) for(let side=0;side<2;side++) shore(c,w,s,p,g,side,layer);
    return canvas;
  }

  // Tile of fine paper fibres, independent of the landscape seed.
  function texture() {
    const sheet = surface(512,512), c = sheet.getContext('2d'), r = random(114);
    const img = c.createImageData(512,512);
    for (let i=0;i<img.data.length;i+=4) {
      const v = r()>.51 ? 255 : 0;
      img.data[i] = img.data[i+1] = img.data[i+2] = v;
      img.data[i+3] = (r()+r())*13;
    }
    c.putImageData(img,0,0);
    c.strokeStyle = '#60451e20';
    for (let i=0;i<800;i++) {
      const x = r()*512, y = r()*512;
      line(c,x,y,x+(r()-.5)*13,y+(r()-.5)*4,r()*.85+.2);
    }
    return sheet;
  }
  const paper = texture();

  function paint(canvas,land,s) {
    const c = canvas.getContext('2d'), w = H*canvas.width/canvas.height;
    const p = palettes[s.palette], g = layout(s,w,H), r = random(s.seed+173);
    const {x,y,radius} = g.sun;
    c.save(); c.scale(canvas.height/H,canvas.height/H);
    c.fillStyle = gradient(c,0,H*g.level,p.paper,p.fog);
    c.fillRect(0,0,w,H);
    const aura = c.createRadialGradient(x,y,radius,x,y,radius*3.9);
    aura.addColorStop(0,p.sun+'20'); aura.addColorStop(1,p.sun+'00');
    c.fillStyle = aura; c.fillRect(0,0,w,H);
    c.fillStyle = gradient(c,y-radius,y+radius,p.sun,p.night ? p.glint : p.sun+'cc');
    oval(c,x,y,radius,radius);
    c.fillStyle = p.fog;
    for(let j=0; j<16; j++) {
      const u = r()*w, v = (j===0 ? y+radius*.56 : 100+r()*380);
      const base = j===0 ? x+radius*.73 : u;
      for(let i=0;i<15;i++) {
        c.globalAlpha = .03 + r()*.105;
        oval(c,base+(r()-.5)*160,v+(r()-.5)*16,12+r()*w*.117,.39+r()*3.5);
      }
    }
    c.globalAlpha = 1;
    c.drawImage(land,0,0,w,H);
    const y0 = H*g.level;
    for (let j=0; j<650; j++) {
      const t = r(), u = x+(r()+r()-1)*radius*(.4+t*1.1);
      c.globalAlpha = (1-t)*r()*.46;
      c.fillStyle = r()>.23 ? p.glint : p.sun;
      oval(c,u,y0+t*223,1+r()**2*23,.21+r()*.84);
    }
    c.restore();
    c.save();
    c.globalAlpha = .62;
    c.fillStyle = c.createPattern(paper,'repeat');
    c.fillRect(0,0,canvas.width,canvas.height);
    c.restore();
  }
function boat(c,x,y,k,p) {
    c.save();
    c.translate(x,y); c.scale(k,k);
    c.strokeStyle = c.fillStyle = p.ink;
    for (let i=0;i<12;i++) {
      c.globalAlpha = .36-i*.024;
      oval(c, Math.sin(i*12)*8,i*2+1,42-i*3,.75);
    }
    c.fillStyle = '#ae5629';
    for (let i=0;i<34;i++) {
      c.globalAlpha = .27-i*.0075;
      oval(c,Math.sin(i*84)*6-1,8+i*1.36,25-i*.55,.72);
    }
    c.fillStyle = p.ink;
    c.globalAlpha = 1;
    c.fill(new Path2D('M-43 -10 Q-18 -4 45 -12 L32 -2 Q8 2 -32 -1 Z'));
    c.fillRect(-24,-13,17,6);
    line(c,-4,-7,-4,-90,1.65);
    line(c,-4,-82,34,-9,.6);
    line(c,-4,-75,-35,-9,.65);
    c.fillStyle = p.night ? '#dbb378' : '#b84b27';
    c.fill(new Path2D('M-3 -81 Q12 -65 22 -23 L-3 -15 Z'));
    c.fillStyle = '#e78c49';
    c.fill(new Path2D('M-6 -76 Q-21 -57 -25 -22 L-6 -16 Z'));
    c.strokeStyle = '#512812a0';
    for (let i=1;i<=6;i++) line(c,-5-20*Math.sqrt(i/6),-74+8.8*i,1+i*3.6,-77+8*i,.9);
    c.fillStyle = '#c83d24';
    c.fill(new Path2D('M-5 -89 L-25 -87 L-5 -84Z'));
    c.restore();
  }

  function living(c,s,time,ripples=[]) {
    const w = H*c.canvas.width/c.canvas.height, p = palettes[s.palette], g = layout(s,w,H);
    c.save(); c.scale(c.canvas.height/H,c.canvas.height/H);
    const k = Math.min(1,g.size/700);
    const r = random(s.seed*77);
    c.fillStyle = p.glint;
    for(let i=0;i<190;i++) {
      const phase = r()*6.28, y = (g.level+r()*.23)*H;
      const x = w*(.2+.6*r())+Math.sin(time*.21+phase)*14;
      c.globalAlpha = .2+.2*Math.sin(time*.9+phase);
      oval(c,x,y,r()**2*16+1,.55);
    }
    c.strokeStyle = p.glint;
    for (const ripple of ripples) {
      const t = ripple.age;
      for(let i=0;i<3;i++) {
        const d = (t-i*.24)*51;
        if(d<=0) continue;
        c.globalAlpha = Math.max(0,1-t/2.5);
        c.lineWidth = 1.2;
        c.beginPath(); c.ellipse(ripple.x*w,ripple.y*H,d,d*.15,0,0,Math.PI*2); c.stroke();
      }
    }
    c.globalAlpha = 1;
    boat(c,w*(g.boat+.018*Math.sin(time*.1)),H*g.boatY+Math.sin(time*1.45)*1.1,k*.93,p);
    c.fillStyle = p.night ? p.fog : p.ink;
    for (const [i,[dx,dy,z]] of [[0,0,1],[-39,14,.76],[34,22,.7],[-72,34,.51],[76,32,.52],[92,22,.44],[-92,23,.54]].entries()) {
      const progress = Math.sin(time*.054);
      const portrait = w/H<.85;
      const spacing = Math.min(k,w/1360);
      const x = w*((portrait ? .35 : .444)+progress*.034) + dx*spacing;
      const y = H*(portrait ? .347 : .298) + (dy+5*Math.sin(time*.56+i))*k;
      const b = Math.sin(time*2.67+i*.7)*5;
      c.save(); c.translate(x,y); c.scale(k*z,k*z); c.rotate(-.16+.25*Math.sin(i*81));
      c.beginPath(); c.moveTo(-13,b-4); c.quadraticCurveTo(-4,b-4,0,-.3);
      c.quadraticCurveTo(4,b-5,13,b-5); c.quadraticCurveTo(6,b-3,0,2.8);
      c.quadraticCurveTo(-5,b-2,-13,b-4); c.fill();
      c.restore();
    }
    c.restore();
  }

  return {surface, terrain, paint, living};
})();
