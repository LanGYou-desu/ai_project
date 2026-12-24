/* NEON VICE — scene rendering: cars, characters, rain and screen FX. */
(function (root) {
  'use strict';
  const NV = root.NV = root.NV || {};
  const world = NV.world;
  const TAU = Math.PI * 2;

  function rr(ctx, x, y, w, h, r) {
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCar(ctx, car, opts, time) {
    opts = opts || {};
    const player = !!opts.player;
    const police = car.kind === 'police';
    const wrecked = !!car.wrecked;
    const flash = Math.floor(time / 220) % 2 === 0;

    ctx.save();
    ctx.translate(car.x, car.y);

    if(!wrecked&&(player||police)){
      ctx.save();
      ctx.rotate(car.angle);
      ctx.globalCompositeOperation='lighter';
      const beam=ctx.createLinearGradient(25,0,166,0);
      beam.addColorStop(0,police&&!car.visible?'rgba(122,185,255,.31)':'rgba(245,225,153,.24)');
      beam.addColorStop(1,'rgba(189,223,255,0)');
      ctx.fillStyle=beam;
      for(const side of [-1,1]){
        ctx.beginPath();
        ctx.moveTo(22,side*9);
        ctx.lineTo(166,side*16-34);ctx.lineTo(166,side*16+34);
        ctx.closePath();ctx.fill();
      }
      ctx.restore();
    }
    // Wet asphalt shadow + underglow.
    ctx.save();
    ctx.rotate(car.angle);
    ctx.globalAlpha = .52;
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    rr(ctx, -25, -11, 62, 30, 12);
    ctx.fill();
    ctx.restore();

    if (player || police) {
      const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 64);
      glow.addColorStop(0, player ? 'rgba(255,92,138,.18)' : 'rgba(95,168,255,.13)');
      glow.addColorStop(1, player ? 'rgba(255,92,138,0)' : 'rgba(95,168,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.ellipse(0, 0, 68, 42, 0, 0, TAU); ctx.fill();
    }

    ctx.rotate(car.angle);
    // Wheels.
    ctx.fillStyle = '#070b10';
    rr(ctx, -23, -17, 16, 5, 2); ctx.fill();
    rr(ctx, -23, 12, 16, 5, 2); ctx.fill();
    rr(ctx, 11, -17, 15, 5, 2); ctx.fill();
    rr(ctx, 11, 12, 15, 5, 2); ctx.fill();

    if (!wrecked) {
      // Headlight beams, additive.
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const beam = ctx.createLinearGradient(26, 0, 190, 0);
      beam.addColorStop(0, 'rgba(255,239,199,.20)');
      beam.addColorStop(.36, 'rgba(255,236,192,.07)');
      beam.addColorStop(1, 'rgba(255,236,192,0)');
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(27, -10); ctx.lineTo(190, -46); ctx.lineTo(190, 8); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(27, 10); ctx.lineTo(190, -8); ctx.lineTo(190, 46); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Main body.
    const grad = ctx.createLinearGradient(-32, 0, 34, 0);
    if (police) {
      grad.addColorStop(0, '#cfd7de'); grad.addColorStop(.5, '#f2f4f2'); grad.addColorStop(1, '#aeb8c1');
    } else if (player) {
      grad.addColorStop(0, '#242e3d'); grad.addColorStop(.35, '#455164'); grad.addColorStop(.6, '#1b2430'); grad.addColorStop(1, '#0d131c');
    } else {
      const c = car.color || '#57616d';
      grad.addColorStop(0, c); grad.addColorStop(.55, '#dce1e2'); grad.addColorStop(1, c);
    }
    ctx.fillStyle = grad;
    rr(ctx, -31, -14, 63, 28, 8);
    ctx.fill();
    ctx.strokeStyle = player ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.24)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Mirrors, bright sills and twin exhausts follow the body heading.
    for (const side of [-1,1]) {
      ctx.fillStyle='#111822';
      rr(ctx,7,side*15-2,5,4,1.5);ctx.fill();
      ctx.fillStyle='#91b8c4';
      ctx.fillRect(7,side*15-1,1.3,2.5);
      ctx.fillRect(-33,side*8-1.6,3,3.2);
      ctx.fillStyle='rgba(255,255,255,.44)';
      ctx.fillRect(-17,side*12.4,36,.85);
      if (player && !wrecked) {
        ctx.fillStyle='#101823';
        for(let j=0;j<3;j++)ctx.fillRect(21+j*2.5,side*5-2,1.45,4);
      }
    }
    // Roof panel / windows.
    ctx.fillStyle = police ? 'rgba(20,31,43,.82)' : 'rgba(9,16,25,.86)';
    rr(ctx, -10, -10, 24, 20, 5); ctx.fill();
    ctx.fillStyle = 'rgba(130,197,221,.22)';
    ctx.beginPath(); ctx.moveTo(11, -9); ctx.lineTo(23, -6); ctx.lineTo(23, 6); ctx.lineTo(11, 9); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-13, -8); ctx.lineTo(-26, -5); ctx.lineTo(-26, 5); ctx.lineTo(-13, 8); ctx.closePath(); ctx.fill();
    if (player) {
      ctx.fillStyle = 'rgba(255,92,138,.16)';
      ctx.fillRect(-8, -8, 2, 16);
    }

    if (player && !wrecked) {
      // Louvres sit behind the cockpit. Wing end plates carry the charge lamps.
      ctx.fillStyle='#080f1c';
      for(let i=0;i<4;i++)ctx.fillRect(-24+i*2.4,-6-i*.45,1.35,12+i*.9);
      ctx.fillRect(-28,-14,3,28);
      for (const side of [-1,1]) {
        ctx.fillStyle='#bfd0db';
        ctx.fillRect(-30,side*13-1,7,2);
        ctx.fillStyle=car.surge?'#90fbff':'#fd4674';
        ctx.fillRect(-28,side>0?0:-12*car.charge,2,12*car.charge);
        if(car.surge){
          const jet=11+Math.sin(time*.046)*3;
          ctx.fillStyle='#37c7ff';
          ctx.beginPath();ctx.moveTo(-33,side*8-2);ctx.lineTo(-33-jet,side*8);ctx.lineTo(-33,side*8+2);ctx.fill();
          ctx.fillStyle='#fff';ctx.fillRect(-39,side*8-.7,6,1.4);
        }
      }
    }
    // Police livery.
    if (police) {
      ctx.fillStyle = '#141c25';
      ctx.fillRect(-4, -14, 11, 28);
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      ctx.font = '700 5px Bahnschrift, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.save(); ctx.rotate(Math.PI / 2); ctx.fillText('POLICE', 0, 0); ctx.restore();
      // Light bar.
      ctx.fillStyle = '#0b1118';
      rr(ctx, -1, -11, 10, 22, 3); ctx.fill();
      ctx.fillStyle = flash ? '#ff355d' : '#0c335b';
      rr(ctx, 1, -9, 6, 6, 2); ctx.fill();
      ctx.fillStyle = flash ? '#0c335b' : '#5fb0ff';
      rr(ctx, 1, 3, 6, 6, 2); ctx.fill();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const siren = ctx.createRadialGradient(4, 0, 2, 4, 0, 72);
      siren.addColorStop(0, flash ? 'rgba(255,53,93,.28)' : 'rgba(95,176,255,.28)');
      siren.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = siren;
      ctx.beginPath(); ctx.arc(4, 0, 72, 0, TAU); ctx.fill();
      ctx.restore();
    }

    // Lights and trim.
    ctx.fillStyle = 'rgba(255,240,201,.92)';
    rr(ctx, 28, -10, 3, 5, 1); ctx.fill();
    rr(ctx, 28, 5, 3, 5, 1); ctx.fill();
    ctx.fillStyle = player ? '#ff4d74' : 'rgba(255,75,84,.72)';
    rr(ctx, -30, -9, 2.4, 4, 1); ctx.fill();
    rr(ctx, -30, 5, 2.4, 4, 1); ctx.fill();
    ctx.strokeStyle = player ? 'rgba(255,92,138,.6)' : 'rgba(255,255,255,.1)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-22, -13.8); ctx.lineTo(23, -13.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-22, 13.8); ctx.lineTo(23, 13.8); ctx.stroke();

    if (wrecked) {
      ctx.fillStyle = 'rgba(8,9,12,.55)';
      rr(ctx, -24, -10, 44, 20, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(255,141,71,.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-9, -8); ctx.lineTo(0, 0); ctx.lineTo(-2, 8); ctx.stroke();
    }
    ctx.restore();
  }

  function drawPerson(ctx, p, opts) {
    opts = opts || {};
    const scale = opts.scale || 1;
    const coat = opts.coat || '#e8e0d2';
    const accent = opts.accent || '#ff5c8a';
    const walk = p.walk || 0;
    const moving = p.moving;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = .4;
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(3, 5, 13 * scale, 6 * scale, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.rotate(p.aim || p.angle || 0);
    // Legs.
    const legSwing = moving ? Math.sin(walk) * 5 : 0;
    ctx.strokeStyle = '#151b24';
    ctx.lineWidth = 4 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7 * scale, -3 * scale); ctx.lineTo(-14 * scale, -5 * scale + legSwing);
    ctx.moveTo(-7 * scale, 3 * scale); ctx.lineTo(-14 * scale, 5 * scale - legSwing);
    ctx.stroke();
    // Coat.
    const g = ctx.createLinearGradient(-8, 0, 10, 0);
    g.addColorStop(0, coat);
    g.addColorStop(1, opts.coat2 || '#8e8790');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10 * scale, 7 * scale, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)';
    ctx.lineWidth = .8;
    ctx.stroke();
    // Arms / weapon.
    ctx.strokeStyle = opts.skin || '#c99072';
    ctx.lineWidth = 3 * scale;
    ctx.beginPath();
    ctx.moveTo(3 * scale, -5 * scale); ctx.lineTo(11 * scale, -8 * scale);
    ctx.moveTo(3 * scale, 5 * scale); ctx.lineTo(10 * scale, 4 * scale);
    ctx.stroke();
    if (opts.armed) {
      ctx.strokeStyle = '#111822';
      ctx.lineWidth = 3.3 * scale;
      ctx.beginPath(); ctx.moveTo(9 * scale, -5 * scale); ctx.lineTo(21 * scale, -5 * scale); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,214,153,.8)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(18 * scale, -5 * scale); ctx.lineTo(21 * scale, -5 * scale); ctx.stroke();
    }
    // Head + hair.
    ctx.fillStyle = opts.skin || '#c99072';
    ctx.beginPath(); ctx.arc(3 * scale, 0, 5 * scale, 0, TAU); ctx.fill();
    ctx.fillStyle = opts.hair || '#22181a';
    ctx.beginPath(); ctx.arc(1.8 * scale, 0, 5.1 * scale, Math.PI * .55, Math.PI * 1.45); ctx.fill();
    ctx.fillStyle = accent;
    ctx.globalAlpha = .9;
    ctx.fillRect(-5 * scale, -7 * scale, 1.6 * scale, 14 * scale);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawPed(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = .42;
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(2, 4, 7, 3, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.rotate(p.angle || 0);
    const coat = p.color || '#6b7280', skin = p.skin || '#b98667';
    const stride = p.moving ? Math.sin(p.walk) * (p.flee > 0 ? 4.3 : 2.8) : 0;
    const oval = (x,y,w,h,paint,angle=0) => {
      ctx.fillStyle = paint;
      ctx.beginPath(); ctx.ellipse(x,y,w,h,angle,0,TAU); ctx.fill();
    };
    for (const side of [-1,1]) {
      const swing = stride * side;
      oval(swing-1.8,side*1.9,3.1,1.32,'#1a202b');
      oval(swing-.2,side*1.9,1.65,1.02,'#d6cec0');
      oval(-swing*.55,side*4.3,3,1.36,coat,.12*side);
      oval(1.5-swing,side*4.7,1.14,.93,skin);
    }
    oval(-.35,0,3.6,4.7,coat);
    oval(-2.6,0,1.6,3.45,'#151a2880');
    oval(.8,0,2.65,3.23,'#fff3daaa');
    oval(2.55,0,2.69,2.43,skin);
    oval(1.12,0,2.6,2.78,p.color === '#8c8368' ? '#6f4030' : '#241d29');
    oval(.48,-1.45,1.48,.63,'#ffffff32',-.4);
    if (p.color === '#596779') {
      oval(3.6,0,1.84,2.32,'#ab463d');
      oval(1.2,0,2.82,2.83,'#da6550');
    }
    ctx.restore();
  }

  function drawBullet(ctx, b) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = b.owner === 'cop' ? 'rgba(255,112,130,.92)' : 'rgba(255,226,159,.92)';
    ctx.lineWidth = b.owner === 'cop' ? 1.8 : 1.5;
    ctx.beginPath();
    ctx.moveTo(b.px, b.py);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.fillStyle = '#fff5d4';
    ctx.beginPath(); ctx.arc(b.x, b.y, 1.4, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawParticle(ctx, p) {
    const life = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = life * (p.alpha == null ? 1 : p.alpha);
    if (p.type === 'smoke') {
      ctx.fillStyle = p.color || 'rgba(200,205,210,.24)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.8 - life), 0, TAU); ctx.fill();
    } else if (p.type === 'spark') {
      ctx.strokeStyle = p.color || '#ffce7a';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(p.px == null ? p.x : p.px, p.py == null ? p.y : p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
    } else if (p.type === 'explosion') {
      const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.size * (2.2 - life));
      g.addColorStop(0, 'rgba(255,244,196,.95)');
      g.addColorStop(.35, 'rgba(255,148,74,.75)');
      g.addColorStop(1, 'rgba(255,92,88,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (2.2 - life), 0, TAU); ctx.fill();
    } else if (p.type === 'splash') {
      ctx.strokeStyle = 'rgba(156,235,237,.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (2 - life), 0, TAU); ctx.stroke();
    } else {
      ctx.fillStyle = p.color || 'rgba(255,255,255,.5)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * life, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function ensureRain(state, W, H) {
    if (state.rainDrops && state.rainDrops.length && state.rainDrops.sizeW === W && state.rainDrops.sizeH === H) return;
    const count = Math.min(220, Math.max(80, Math.round(W * H / 11000)));
    const drops = [];
    for (let i = 0; i < count; i++) {
      drops.push({
        x: Math.random() * W,
        y: Math.random() * H,
        len: 8 + Math.random() * 20,
        speed: 500 + Math.random() * 800,
        alpha: .08 + Math.random() * .22,
        drift: -110 - Math.random() * 80
      });
    }
    drops.sizeW = W;
    drops.sizeH = H;
    state.rainDrops = drops;
  }

  function updateRain(state, dt, W, H) {
    ensureRain(state, W, H);
    const drops = state.rainDrops;
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      d.x += d.drift * dt;
      d.y += d.speed * dt;
      if (d.y > H + 30 || d.x < -40) {
        d.x = Math.random() * (W + 80);
        d.y = -30 - Math.random() * H * .35;
      }
    }
  }

  function drawRain(ctx, state, W, H) {
    if (!state.rain || !state.rainDrops) return;
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(196,235,242,.55)';
    for (let i = 0; i < state.rainDrops.length; i++) {
      const d = state.rainDrops[i];
      ctx.globalAlpha = d.alpha;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + d.drift * 0.018, d.y + d.len);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawScreenFX(ctx, state, W, H, time) {
    // Speed streaks at the edges of the frame.
    const speed = state.inCar && state.car ? state.car.speed : 0;
    if (speed > 245) {
      const power = Math.min(1, (speed - 245) / 180);
      ctx.save();
      ctx.globalAlpha = power * .26;
      ctx.strokeStyle = '#d8f7f5';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 14; i++) {
        const side = i % 2 ? 1 : -1;
        const y = (i * 97 + (time * 0.7) % 90) % H;
        const len = 30 + (i % 5) * 22;
        ctx.beginPath();
        ctx.moveTo(side < 0 ? 24 : W - 24, y);
        ctx.lineTo(side < 0 ? 24 + len : W - 24 - len, y + 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (state.damageFlash > 0) {
      const alpha = Math.min(.48, state.damageFlash);
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .22, W / 2, H / 2, Math.max(W, H) * .72);
      g.addColorStop(0, 'rgba(255,39,79,0)');
      g.addColorStop(.75, 'rgba(255,39,79,' + (alpha * .26) + ')');
      g.addColorStop(1, 'rgba(255,39,79,' + alpha + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    if (state.wantedFlash > 0) {
      ctx.save();
      ctx.globalAlpha = state.wantedFlash * .13;
      ctx.fillStyle = '#ff355d';
      ctx.fillRect(0, 0, W, 9);
      ctx.fillRect(0, H - 9, W, 9);
      ctx.restore();
    }
    // Low health heartbeat tint.
    const hp = state.inCar && state.car ? state.car.health : state.player.health;
    if (hp < 30 && state.mode !== 'complete') {
      const pulse = .05 + (Math.sin(time * .0045) + 1) * .035;
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .7);
      g.addColorStop(0, 'rgba(255,60,90,0)');
      g.addColorStop(1, 'rgba(255,60,90,' + pulse + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function renderScene(ctx, state, W, H, dpr, time) {
    const cam = state.camera;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W * dpr, H * dpr);
    ctx.fillStyle = '#071018';
    ctx.fillRect(0, 0, W * dpr, H * dpr);

    const shake = cam.shake || 0;
    const sx = shake ? Math.sin(time * 0.09) * shake * 8 : 0;
    const sy = shake ? Math.cos(time * 0.117) * shake * 6 : 0;
    const zoom = cam.zoom;
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * (W / 2 - cam.x * zoom + sx), dpr * (H / 2 - cam.y * zoom + sy));

    const view = { x: cam.x, y: cam.y, zoom: zoom, w: W, h: H };
    const active = state.mode === 'play' || state.mode === 'free';
    world.drawStatic(ctx, view, time, {
      route: active ? state.route : null,
      marker: active ? state.marker : null,
      routeVisible: active
    });

    const cullPad = 120;
    const hw = W / 2 / zoom + cullPad;
    const hh = H / 2 / zoom + cullPad;
    function visible(x, y) {
      return x > cam.x - hw && x < cam.x + hw && y > cam.y - hh && y < cam.y + hh;
    }

    const actors = [];
    state.peds.forEach(function (p) {
      if (visible(p.x, p.y)) actors.push({ y: p.y, draw: function () { drawPed(ctx, p); } });
    });
    state.traffic.forEach(function (c) {
      if (visible(c.x, c.y)) actors.push({ y: c.y, draw: function () { drawCar(ctx, c, { player: false }, time); } });
    });
    state.cops.forEach(function (c) {
      if (visible(c.x, c.y)) actors.push({ y: c.y, draw: function () { drawCar(ctx, c, { player: false }, time); } });
    });
    if (state.sol && state.sol.active && visible(state.sol.x, state.sol.y)) {
      actors.push({ y: state.sol.y, draw: function () { drawPerson(ctx, state.sol, { coat: '#2b303c', coat2: '#161b22', accent: '#ff5c8a', skin: '#d7a17f', hair: '#2a181d', armed: false, scale: .95 }); } });
    }
    if (state.inCar) {
      if (state.car && visible(state.car.x, state.car.y)) actors.push({ y: state.car.y, draw: function () { drawCar(ctx, state.car, { player: true }, time); } });
    } else {
      if (visible(state.player.x, state.player.y)) {
        actors.push({ y: state.player.y, draw: function () { drawPerson(ctx, state.player, { coat: '#202a38', coat2: '#101720', accent: '#ff5c8a', skin: '#c99072', hair: '#1d1719', armed: state.mode !== 'attract', scale: 1 }); } });
      }
      if (state.car && visible(state.car.x, state.car.y)) actors.push({ y: state.car.y, draw: function () { drawCar(ctx, state.car, { player: true }, time); } });
    }
    actors.sort(function (a, b) { return a.y - b.y; });
    actors.forEach(function (a) { a.draw(); });

    state.bullets.forEach(function (b) { if (visible(b.x, b.y)) drawBullet(ctx, b); });
    state.particles.forEach(function (p) { if (visible(p.x, p.y)) drawParticle(ctx, p); });

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawRain(ctx, state, W, H);
    drawScreenFX(ctx, state, W, H, time);
  }

  NV.render = {
    renderScene: renderScene,
    ensureRain: ensureRain,
    updateRain: updateRain,
    drawCar: drawCar,
    drawPerson: drawPerson,
    drawPed: drawPed,
    drawBullet: drawBullet,
    drawParticle: drawParticle
  };
})(window);
