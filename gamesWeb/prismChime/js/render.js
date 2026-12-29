'use strict';
(function (root, factory) {
  const api = factory(root.PrismOptics || (typeof require === 'function' ? require('./optics') : null));
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PrismRender = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function (O) {
  const DEG = Math.PI / 180;

  // Deterministic starfield dust for velvet observatory backdrop
  const STARS = (() => {
    let seed = 42197;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const arr = [];
    for (let i = 0; i < 110; i++) {
      arr.push({
        u: rnd(),
        v: rnd(),
        r: 0.55 + rnd() * 1.45,
        a: 0.12 + rnd() * 0.42,
        twinkle: rnd() * Math.PI * 2,
        speed: 0.6 + rnd() * 1.6,
      });
    }
    return arr;
  })();

  function computeTransform(width, height, opts) {
    const clean = Boolean(opts && opts.clean);
    const portrait = height > width;
    const padTop = clean ? height * 0.05 : (portrait ? 96 : 74);
    const padBottom = clean ? height * 0.05 : (portrait ? 154 : 104);
    const padX = clean ? width * 0.04 : Math.max(18, width * 0.035);
    const availW = Math.max(120, width - padX * 2);
    const availH = Math.max(120, height - padTop - padBottom);
    const scale = Math.min(availW / O.WORLD_W, availH / O.WORLD_H);
    const ox = (width - O.WORLD_W * scale) * 0.5;
    const oy = padTop + (availH - O.WORLD_H * scale) * 0.5;
    return { scale, ox, oy, portrait };
  }

  function screenToWorld(sx, sy, tf) {
    return {
      x: (sx - tf.ox) / tf.scale,
      y: (sy - tf.oy) / tf.scale,
    };
  }

  function colorSpec(colorId) {
    return O.COLORS[colorId] || O.COLORS.white;
  }

  function drawBackdrop(ctx, width, height, theme, clock) {
    const cx = width * 0.5;
    const cy = height * 0.48;
    const rad = Math.hypot(width, height) * 0.68;
    const grad = ctx.createRadialGradient(cx, cy, rad * 0.04, cx, cy, rad);
    grad.addColorStop(0, theme.bgInner);
    grad.addColorStop(0.62, theme.bgOuter);
    grad.addColorStop(1, '#020409');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle diagonal celestial sheen
    const sheen = ctx.createLinearGradient(0, 0, width, height);
    sheen.addColorStop(0, 'rgba(255,255,255,0.024)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(217,180,110,0.025)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, width, height);

    // Subtle floating star dust
    ctx.save();
    for (const s of STARS) {
      const alpha = s.a * (0.65 + 0.35 * Math.sin(clock * s.speed + s.twinkle));
      ctx.fillStyle = theme.starTint;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(s.u * width, s.v * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawAstrolabe(ctx, theme, solvedGlow) {
    const cx = O.STAGE_CX;
    const cy = O.STAGE_CY;

    ctx.save();
    // Subtle dark recessed velvet tray
    const trayGrad = ctx.createRadialGradient(cx, cy, 30, cx, cy, 520);
    trayGrad.addColorStop(0, solvedGlow > 0.02 ? `rgba(235,198,125,${0.055 * solvedGlow})` : 'rgba(255,255,255,0.015)');
    trayGrad.addColorStop(0.82, 'rgba(0,0,0,0.12)');
    trayGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = trayGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 480, 294, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle coordinate grid hairlines clipped inside outer ellipse
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, 468, 284, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1;
    for (let x = 80; x <= 920; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 20);
      ctx.lineTo(x, 600);
      ctx.stroke();
    }
    for (let y = 70; y <= 550; y += 60) {
      ctx.beginPath();
      ctx.moveTo(20, y);
      ctx.lineTo(980, y);
      ctx.stroke();
    }
    ctx.restore();

    // Outer engraved brass oval & inner celestial rings
    ctx.strokeStyle = theme.brassSoft;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 468, 284, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = theme.brass;
    ctx.globalAlpha = 0.22 + solvedGlow * 0.25;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 460, 276, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Concentric central compass circles
    ctx.globalAlpha = 0.14 + solvedGlow * 0.16;
    for (const r of [95, 195, 275]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Fine degree ticks on the 275 radius circle
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = deg * DEG;
      const major = deg % 45 === 0;
      const r1 = major ? 266 : 271;
      const r2 = 278;
      ctx.globalAlpha = major ? 0.34 : 0.16;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * r1, cy + Math.sin(rad) * r1);
      ctx.lineTo(cx + Math.cos(rad) * r2, cy + Math.sin(rad) * r2);
      ctx.stroke();
    }

    // Delicate cardinal crosshairs
    ctx.globalAlpha = 0.1;
    ctx.beginPath();
    ctx.moveTo(cx - 445, cy);
    ctx.lineTo(cx + 445, cy);
    ctx.moveTo(cx, cy - 262);
    ctx.lineTo(cx, cy + 262);
    ctx.stroke();

    ctx.restore();
  }

  function drawBeams(ctx, trace, clock) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    for (const seg of trace.segments) {
      const spec = colorSpec(seg.color);
      const inten = seg.intensity;

      // Pass 1: Wide volumetric bloom
      ctx.strokeStyle = spec.hex;
      ctx.globalAlpha = (seg.internal ? 0.22 : 0.14) * inten;
      ctx.lineWidth = seg.internal ? 14 : 18;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Pass 2: Saturated chromatic body
      ctx.strokeStyle = spec.hex;
      ctx.globalAlpha = (seg.internal ? 0.56 : 0.50) * inten;
      ctx.lineWidth = seg.internal ? 5.2 : 6.5;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Pass 3: White-hot core
      ctx.strokeStyle = spec.core;
      ctx.globalAlpha = (seg.internal ? 0.85 : 0.94) * inten;
      ctx.lineWidth = seg.internal ? 1.8 : 2.15;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Traveling photonic beads along external beams
      if (!seg.internal && seg.len > 28) {
        const dx = (seg.x2 - seg.x1) / seg.len;
        const dy = (seg.y2 - seg.y1) / seg.len;
        const spacing = 92;
        const phase = (clock * 150) % spacing;
        const firstT = ((phase - (seg.pathDist % spacing)) % spacing + spacing) % spacing;
        for (let t = firstT; t < seg.len - 8; t += spacing) {
          const px = seg.x1 + dx * t;
          const py = seg.y1 + dy * t;
          const g = ctx.createRadialGradient(px, py, 0.5, px, py, 9);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.35, spec.hex);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.globalAlpha = 0.72 * inten;
          ctx.beginPath();
          ctx.arc(px, py, 9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Caustic flares at hit points
    for (const f of trace.flares) {
      const spec = colorSpec(f.color);
      const r = f.kind === 'prism' ? 24 : f.kind === 'bell' ? 28 : f.kind === 'stop' ? 13 : 18;
      const g = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.32, spec.hex);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.globalAlpha = f.kind === 'wrong' ? 0.32 : 0.78;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawRipples(ctx, ripples) {
    if (!ripples || !ripples.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const rp of ripples) {
      const t = rp.age / rp.life;
      if (t >= 1) continue;
      const ease = 1 - Math.pow(1 - t, 3);
      const radius = 20 + ease * rp.maxR;
      const alpha = (1 - t) * (1 - t) * 0.7;
      const spec = colorSpec(rp.color);
      ctx.strokeStyle = spec.hex;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2.4 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = alpha * 0.55;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLantern(ctx, p, theme, clock) {
    const spec = colorSpec(p.color);
    const pulse = 0.9 + 0.1 * Math.sin(clock * 3.4);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle * DEG);

    // Outer ambient lamp halo
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const aura = ctx.createRadialGradient(8, 0, 2, 0, 0, 44 * pulse);
    aura.addColorStop(0, spec.core);
    aura.addColorStop(0.35, spec.glow);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 44 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Brass octagonal housing
    ctx.fillStyle = '#1b1d28';
    ctx.strokeStyle = theme.brass;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * 45 + 22.5) * DEG;
      const rx = Math.cos(a) * 24;
      const ry = Math.sin(a) * 24;
      if (i === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Directional brass aperture nozzle
    ctx.fillStyle = '#29241e';
    ctx.beginPath();
    ctx.moveTo(14, -10);
    ctx.lineTo(27, -7);
    ctx.lineTo(27, 7);
    ctx.lineTo(14, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Incandescent inner crystal lens
    const core = ctx.createRadialGradient(4, 0, 1, 0, 0, 14);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.55, spec.hex);
    core.addColorStop(1, 'rgba(20,24,36,0.9)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.fill();

    // Inner brass collar
    ctx.strokeStyle = 'rgba(255,235,190,0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawPrism(ctx, p, theme, energized, clock) {
    ctx.save();
    ctx.translate(p.x, p.y);

    // Subtle clockwork gear ring when rotating automatically
    if (p.speed && Math.abs(p.speed) > 0.1) {
      ctx.save();
      ctx.rotate(clock * p.speed * DEG * 0.5);
      ctx.strokeStyle = theme.brass;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.rotate(p.angle * DEG);

    // Subtle outer brass mount ring
    ctx.strokeStyle = energized ? 'rgba(255,244,214,0.65)' : 'rgba(217,180,110,0.34)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.stroke();

    // Equilateral crystal triangle pointing along +X (dispersion axis)
    const R = 26;
    const pts = [
      [R, 0],
      [Math.cos(120 * DEG) * R, Math.sin(120 * DEG) * R],
      [Math.cos(240 * DEG) * R, Math.sin(240 * DEG) * R],
    ];

    const glass = ctx.createLinearGradient(-R, -R, R, R);
    glass.addColorStop(0, energized ? 'rgba(255,140,175,0.30)' : 'rgba(185,220,255,0.16)');
    glass.addColorStop(0.5, energized ? 'rgba(140,245,220,0.26)' : 'rgba(220,235,255,0.10)');
    glass.addColorStop(1, energized ? 'rgba(195,155,255,0.34)' : 'rgba(165,195,255,0.18)');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.closePath();
    ctx.fill();

    // Inner facet lines
    ctx.strokeStyle = energized ? 'rgba(255,255,255,0.42)' : 'rgba(210,230,255,0.22)';
    ctx.lineWidth = 1;
    for (const [vx, vy] of pts) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(vx, vy);
      ctx.stroke();
    }

    // Crisp Fresnel outer crystal edges
    ctx.strokeStyle = energized ? '#ffffff' : '#cfe5ff';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.closePath();
    ctx.stroke();

    // Brass dispersion axis pointer tip
    ctx.fillStyle = theme.brass;
    ctx.beginPath();
    ctx.moveTo(R + 8, 0);
    ctx.lineTo(R + 1, -4.5);
    ctx.lineTo(R + 1, 4.5);
    ctx.closePath();
    ctx.fill();

    // Center crystal jewel
    ctx.fillStyle = energized ? '#ffffff' : theme.brass;
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawMirrorOrSplitter(ctx, p, theme, energized, clock) {
    const isSplitter = p.type === 'splitter';
    const half = p.r || 36;
    ctx.save();
    ctx.translate(p.x, p.y);

    if (p.speed && Math.abs(p.speed) > 0.1) {
      ctx.save();
      ctx.rotate(clock * p.speed * DEG * 0.5);
      ctx.strokeStyle = theme.brass;
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, half + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.rotate(p.angle * DEG);

    if (isSplitter) {
      // Translucent dichroic crystal blade
      ctx.fillStyle = energized ? 'rgba(130,238,255,0.34)' : 'rgba(120,210,245,0.20)';
      ctx.strokeStyle = energized ? '#dffaff' : '#7fd8ef';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-half, -4.5, half * 2, 9, 4.5);
      ctx.fill();
      ctx.stroke();

      // Dashed semi-silvered centerline
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.78;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-half + 7, 0);
      ctx.lineTo(half - 7, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Hollow brass end rings
      for (const ex of [-half, half]) {
        ctx.fillStyle = '#0d1524';
        ctx.strokeStyle = theme.brass;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ex, 0, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // Solid beveled silvered brass mirror
      const grad = ctx.createLinearGradient(-half, -5, half, 5);
      grad.addColorStop(0, '#9db4cc');
      grad.addColorStop(0.45, '#f6fbff');
      grad.addColorStop(0.55, '#ffffff');
      grad.addColorStop(1, '#8ea4bd');
      ctx.fillStyle = grad;
      ctx.strokeStyle = theme.brass;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-half, -4.5, half * 2, 9, 4.5);
      ctx.fill();
      ctx.stroke();

      // Solid brass end caps
      ctx.fillStyle = theme.brass;
      for (const ex of [-half, half]) {
        ctx.beginPath();
        ctx.arc(ex, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Center pivot jewel (gold if rotatable, dim iron if locked)
    ctx.fillStyle = (p.rotatable || p.movable) ? theme.brass : '#5f687a';
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b101d';
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawFilter(ctx, p, theme, energized) {
    const spec = colorSpec(p.color);
    const r = 22;
    ctx.save();
    ctx.translate(p.x, p.y);

    if (energized) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r + 14);
      g.addColorStop(0, spec.glow);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Jewel stained glass body
    const fill = ctx.createRadialGradient(-5, -5, 2, 0, 0, r);
    fill.addColorStop(0, spec.core);
    fill.addColorStop(0.45, spec.hex);
    fill.addColorStop(1, 'rgba(10,14,24,0.85)');
    ctx.fillStyle = fill;
    ctx.globalAlpha = energized ? 0.82 : 0.56;
    ctx.beginPath();
    ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Engraved diamond inside filter to distinguish from bell
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.stroke();

    // Brass bezel ring
    ctx.strokeStyle = theme.brass;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawBlocker(ctx, p) {
    const r = p.r || 28;
    ctx.save();
    ctx.translate(p.x, p.y);

    // Subtle dark shadow ring
    const sh = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r + 12);
    sh.addColorStop(0, 'rgba(0,0,0,0.62)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(0, 0, r + 12, 0, Math.PI * 2);
    ctx.fill();

    // Faceted dark obsidian hexagon
    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, '#2a3142');
    grad.addColorStop(0.5, '#131722');
    grad.addColorStop(1, '#080a10');
    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(165,180,206,0.34)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * 60 - 30) * DEG;
      const vx = Math.cos(a) * r;
      const vy = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner obsidian bevel
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * 60 - 30) * DEG;
      const vx = Math.cos(a) * (r * 0.56);
      const vy = Math.sin(a) * (r * 0.56);
      if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.restore();
  }

  function drawBell(ctx, p, status, theme, clock) {
    const r = p.r || 24;
    const lit = Boolean(status && status.lit);
    const wrong = Boolean(status && status.wrong && !lit);
    const activeColor = lit && p.color === 'any' && status.colors.length ? status.colors[0] : p.color;
    const spec = colorSpec(activeColor);
    const breath = lit ? 1 + 0.07 * Math.sin(clock * 6.5 + p.x * 0.02) : 1;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Radiant resonance bloom when harmonized
    if (lit) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glowR = (r + 30) * breath;
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.28, spec.hex);
      g.addColorStop(0.65, spec.glow);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Rotating 4-point celestial glint
      ctx.rotate(clock * 0.9);
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.4;
      const s = r + 10;
      ctx.beginPath();
      ctx.moveTo(-s, 0); ctx.lineTo(s, 0);
      ctx.moveTo(0, -s); ctx.lineTo(0, s);
      ctx.stroke();
      ctx.restore();
    }

    // Outer crystal bell dish
    const dish = ctx.createRadialGradient(-5, -5, 2, 0, 0, r);
    dish.addColorStop(0, lit ? spec.core : 'rgba(255,255,255,0.16)');
    dish.addColorStop(0.55, lit ? spec.hex : 'rgba(25,34,54,0.72)');
    dish.addColorStop(1, lit ? 'rgba(18,24,40,0.86)' : 'rgba(10,14,26,0.92)');
    ctx.fillStyle = dish;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Target spectral ring (unmistakable even before lit!)
    ctx.strokeStyle = spec.hex;
    ctx.lineWidth = lit ? 2.8 : 2.2;
    ctx.globalAlpha = lit ? 1 : 0.78;
    ctx.beginPath();
    ctx.arc(0, 0, r - 4.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Outer brass chime rim
    ctx.strokeStyle = lit ? '#fff5dc' : theme.brass;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle warning ring if hit by wrong color
    if (wrong) {
      ctx.strokeStyle = 'rgba(255,180,100,0.65)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Note glyph inside bell
    ctx.fillStyle = lit ? '#080c18' : spec.core;
    ctx.globalAlpha = lit ? 0.92 : 0.85;
    ctx.font = '600 13px "STSong","SimSun","Noto Serif SC",serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.noteName, 0, 1);

    ctx.restore();
  }

  function drawHintGhost(ctx, pieces, level, clock) {
    if (!level || !level.solution) return;
    const pulse = 0.45 + 0.35 * Math.sin(clock * 4);
    ctx.save();
    for (const sol of level.solution) {
      const cur = pieces.find(p => p.id === sol.id);
      if (!cur) continue;
      const dPos = O.dist(cur.x, cur.y, sol.x, sol.y);
      const dAng = Math.abs(((cur.angle - sol.angle + 540) % 360) - 180);
      const mirrorSym = (cur.type === 'mirror' || cur.type === 'splitter')
        ? Math.min(dAng, Math.abs(180 - dAng))
        : dAng;
      if (dPos < 10 && mirrorSym < 3) continue;

      ctx.save();
      ctx.translate(sol.x, sol.y);
      ctx.rotate(sol.angle * DEG);
      ctx.strokeStyle = `rgba(248,215,135,${pulse})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      if (cur.type === 'mirror' || cur.type === 'splitter') {
        const half = cur.r || 36;
        ctx.beginPath();
        ctx.roundRect(-half, -5, half * 2, 10, 5);
        ctx.stroke();
      } else if (cur.type === 'prism') {
        const R = 26;
        ctx.beginPath();
        ctx.moveTo(R, 0);
        ctx.lineTo(Math.cos(120 * DEG) * R, Math.sin(120 * DEG) * R);
        ctx.lineTo(Math.cos(240 * DEG) * R, Math.sin(240 * DEG) * R);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(R, 0);
        ctx.lineTo(R + 18, 0);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      break; // show one clear hint at a time
    }
    ctx.restore();
  }

  function drawSelectionDial(ctx, p, theme) {
    if (!p || (!p.movable && !p.rotatable)) return;
    const dialR = p.type === 'mirror' || p.type === 'splitter' ? 54 : 46;
    ctx.save();
    ctx.translate(p.x, p.y);

    // Soft halo ring
    ctx.strokeStyle = theme.brass;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, dialR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 15° tick marks on rotation dial
    if (p.rotatable) {
      for (let d = 0; d < 360; d += 15) {
        const rad = d * DEG;
        const maj = d % 45 === 0;
        ctx.globalAlpha = maj ? 0.55 : 0.22;
        ctx.beginPath();
        ctx.moveTo(Math.cos(rad) * (dialR - (maj ? 5 : 2.5)), Math.sin(rad) * (dialR - (maj ? 5 : 2.5)));
        ctx.lineTo(Math.cos(rad) * (dialR + 2), Math.sin(rad) * (dialR + 2));
        ctx.stroke();
      }

      // Draggable brass rotation knob at piece's angle
      const rad = p.angle * DEG;
      const kx = Math.cos(rad) * dialR;
      const ky = Math.sin(rad) * dialR;

      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * 26, Math.sin(rad) * 26);
      ctx.lineTo(kx, ky);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff5dc';
      ctx.strokeStyle = theme.brass;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(kx, ky, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Clean angle readout pill above dial
      const label = Math.round(p.angle) + '°';
      ctx.font = '600 11px system-ui,sans-serif';
      const tw = ctx.measureText(label).width + 14;
      ctx.fillStyle = 'rgba(8,14,28,0.86)';
      ctx.strokeStyle = 'rgba(217,180,110,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-tw * 0.5, -dialR - 26, tw, 19, 9.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff3d6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -dialR - 16.5);
    }

    // Subtle 4-corner move brackets if movable
    if (p.movable) {
      ctx.strokeStyle = '#fff2d0';
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.6;
      const b = dialR - 10;
      for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        ctx.beginPath();
        ctx.moveTo(sx * b, sy * (b - 7));
        ctx.lineTo(sx * b, sy * b);
        ctx.lineTo(sx * (b - 7), sy * b);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function renderScene(ctx, width, height, state, trace, opts) {
    const options = opts || {};
    const theme = O.THEMES.find(t => t.id === state.theme) || O.THEMES[0];
    const clock = state.clock || 0;
    const tf = computeTransform(width, height, options);

    ctx.save();
    drawBackdrop(ctx, width, height, theme, clock);

    ctx.translate(tf.ox, tf.oy);
    ctx.scale(tf.scale, tf.scale);

    drawAstrolabe(ctx, theme, state.solvedGlow || 0);

    if (!options.clean && state.mode === 'puzzle' && state.showHint && state.level) {
      drawHintGhost(ctx, state.pieces, state.level, clock);
    }

    drawBeams(ctx, trace, clock);
    drawRipples(ctx, state.ripples);

    // Draw pieces in clean visual order (blockers & filters -> mirrors/splitters/prisms -> lanterns -> bells)
    const order = { blocker: 0, filter: 1, mirror: 2, splitter: 2, prism: 3, lantern: 4, bell: 5 };
    const sorted = state.pieces.slice().sort((a, b) => (order[a.type] || 0) - (order[b.type] || 0));

    for (const p of sorted) {
      const energized = trace.energized.has(p.id);
      if (p.type === 'blocker') drawBlocker(ctx, p);
      else if (p.type === 'filter') drawFilter(ctx, p, theme, energized);
      else if (p.type === 'mirror' || p.type === 'splitter') drawMirrorOrSplitter(ctx, p, theme, energized, clock);
      else if (p.type === 'prism') drawPrism(ctx, p, theme, energized, clock);
      else if (p.type === 'lantern') drawLantern(ctx, p, theme, clock);
      else if (p.type === 'bell') drawBell(ctx, p, trace.bellMap.get(p.id), theme, clock);
    }

    if (!options.clean && state.selectedId) {
      const sel = state.pieces.find(p => p.id === state.selectedId);
      if (sel) drawSelectionDial(ctx, sel, theme);
    }

    ctx.restore();
    return tf;
  }

  function exportDimensions(portrait) {
    return portrait ? [2160, 3840] : [3840, 2160];
  }

  return {
    computeTransform,
    screenToWorld,
    renderScene,
    exportDimensions,
  };
}));
