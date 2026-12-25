'use strict';

// The pond and its shoreline are in the coordinates of the original painting.
const Shoal = (() => {
  const W = 1672, H = 941;
  const {sin, cos, atan2, hypot, PI} = Math;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  function random(seed) {
    return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  }

  // Rotate the pond on narrow screens. Keep both flowers visible on tablets.
  function frame(w,h) {
    const portrait = h > w;
    const a = portrait ? h : w, b = portrait ? w : h;
    const sx = Math.max(a/W, b/H * .76), sy = Math.max(b/H, a/W * .85);
    const dx = (a-W*sx)/2, dy = (b-H*sy)/2;
    return {
      sx,sy,dx,dy,portrait,scale:Math.min(sx,sy),
      project(x,y) {
        const u = x*sx+dx, v = y*sy+dy;
        return portrait ? [v,h-u] : [u,v];
      },
      invert(x,y) {
        const [u,v] = portrait ? [h-y,x] : [x,y];
        return [(u-dx)/sx,(v-dy)/sy];
      }
    };
  }

  function spawn() {
    // Coordinates refer to the shoulder, a quarter length from the nose.
    return [
      [1110,594,2.65,232,'ink'],
      [470,254,.6,204,'sun'],
      [1280,430,2.9,165,'pearl'],
      [680,638,-.71,235,'gold'],
      [792,340,2.29,305,'red'],
      [982,715,-2.88,145,'sun'],
      [340,455,-.19,147,'red']
    ].map(([x,y,angle,size,coat],i)=>({
      x,y,angle,size,coat,id:i, speed:24, phase:i*1.93, bend:0, target:null
    }));
  }

  function summon(fish,x,y) {
    const d = f=>hypot(f.x-x,f.y-y);
    const nearest = [...fish].sort((a,b)=>d(a)-d(b)).slice(0,2);
    for (const f of nearest) f.target = {x,y,left:4.6};
  }

  function advance(fish,t,dt) {
    for (const f of fish) {
      const {x,y,id,angle} = f;
      const nx = (x-836)/630, ny = (y-464)/320;
      const r = hypot(nx,ny);
      // Elliptical current with a different preferred radius for each swimmer.
      const pull = (r - (.39 + id%4*.17))*2.8;
      let vx = -ny*1.3 - nx*pull + .38*sin(.56*t+id*5);
      let vy = nx*.7 - ny*pull + .3*cos(.48*t+id*3);
      let speed = 31 + 9*sin(t*1.24+id*2);
      if (f.target) {
        const dx = f.target.x-x, dy = f.target.y-y, dist = hypot(dx,dy);
        f.target.left -= dt;
        if (dist<65 || f.target.left<=0) f.target = null;
        else {
          vx = dx/dist * 1.6;
          vy = dy/dist * 1.6;
          speed = clamp(dist*.76,42,155);
        }
      }
      // Turn away before reaching the edge. Maintain some room at the shoulders.
      for (const other of fish) {
        if (other===f) continue;
        const dx = x-other.x, dy = y-other.y, dist = hypot(dx,dy) || 1;
        const repulsion = Math.max(0,1-dist/(.39*(f.size+other.size))) * 4;
        vx += dx/dist * repulsion;
        vy += dy/dist * repulsion;
      }
      vx += (Math.max(0,210-x)-Math.max(0,x-W+210))*.022;
      vy += (Math.max(0,165-y)-Math.max(0,y-H+165))*.027;
      const diff = atan2(vy,vx)-angle;
      const maxTurn = f.target ? 2.1 : 1.13;
      const turn = clamp(atan2(sin(diff),cos(diff))*1.8,-maxTurn,maxTurn);
      f.angle += turn*dt;
      f.bend += (turn*.29-f.bend)*Math.min(1,dt*3);
      f.speed += (speed-f.speed)*Math.min(1,dt*2.2);
      f.x = clamp(x+cos(f.angle)*f.speed*dt,65,W-65);
      f.y = clamp(y+sin(f.angle)*f.speed*dt,65,H-65);
      f.phase += dt*(1.8+f.speed*.026);
    }
  }
  return {W,H,frame,random,spawn,summon,advance};
})();
if (typeof module!=='undefined') module.exports = Shoal;
