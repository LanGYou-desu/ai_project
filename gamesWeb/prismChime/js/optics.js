'use strict';
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PrismOptics = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const WORLD_W = 1000;
  const WORLD_H = 620;
  const STAGE_CX = 500;
  const STAGE_CY = 310;
  const STAGE_RX = 460;
  const STAGE_RY = 278;

  const DEG = Math.PI / 180;
  const EPS = 1e-4;
  const MAX_DEPTH = 16;
  const MAX_SEGMENTS = 180;
  const MAX_PIECES = 48;

  const BANDS = [
    { id: 'ruby',    name: '绯红', noteName: '宫', hex: '#ff4d6d', core: '#ffdbe2', glow: 'rgba(255,77,109,0.55)',  offset: -24, semitone: 0 },
    { id: 'amber',   name: '琥珀', noteName: '商', hex: '#ffb84d', core: '#fff0d4', glow: 'rgba(255,184,77,0.55)',  offset: -12, semitone: 2 },
    { id: 'emerald', name: '翠玉', noteName: '角', hex: '#3ee89e', core: '#d9ffef', glow: 'rgba(62,232,158,0.55)',  offset: 0,   semitone: 4 },
    { id: 'cyan',    name: '天青', noteName: '徵', hex: '#3cd4ff', core: '#d9f6ff', glow: 'rgba(60,212,255,0.55)',  offset: 12,  semitone: 7 },
    { id: 'violet',  name: '紫晶', noteName: '羽', hex: '#b87cff', core: '#efe0ff', glow: 'rgba(184,124,255,0.55)', offset: 24,  semitone: 9 },
  ];

  const COLORS = {
    white: { id: 'white', name: '星白', noteName: '和', hex: '#fff4dc', core: '#ffffff', glow: 'rgba(255,244,220,0.52)', offset: 0, semitone: 12 },
    any:   { id: 'any',   name: '任意', noteName: '鸣', hex: '#f2dfb8', core: '#ffffff', glow: 'rgba(242,223,184,0.45)', offset: 0, semitone: 7 },
  };
  for (const b of BANDS) COLORS[b.id] = b;

  const PIECE_TYPES = new Set(['lantern', 'prism', 'mirror', 'splitter', 'filter', 'blocker', 'bell']);
  const VALID_COLORS = new Set(['white', 'any', 'ruby', 'amber', 'emerald', 'cyan', 'violet']);

  const THEMES = [
    {
      id: 'observatory',
      name: '深宵星台',
      en: 'MIDNIGHT OBSERVATORY',
      bgInner: '#0d152a',
      bgOuter: '#040710',
      brass: '#d9b46e',
      brassSoft: 'rgba(217,180,110,0.16)',
      grid: 'rgba(184,205,242,0.065)',
      starTint: '#dceaff',
    },
    {
      id: 'conservatory',
      name: '琥珀温室',
      en: 'AMBER CONSERVATORY',
      bgInner: '#21150f',
      bgOuter: '#0a0604',
      brass: '#e8bc72',
      brassSoft: 'rgba(232,188,114,0.18)',
      grid: 'rgba(244,204,148,0.065)',
      starTint: '#ffe8c2',
    },
    {
      id: 'nave',
      name: '月色琉璃',
      en: 'MOONLIT NAVE',
      bgInner: '#0a1c26',
      bgOuter: '#03080d',
      brass: '#9bdbe6',
      brassSoft: 'rgba(155,219,230,0.16)',
      grid: 'rgba(155,224,240,0.065)',
      starTint: '#d6f7ff',
    },
  ];

  const SCALES = [
    { id: 'pentatonic', name: '五声宫调', baseHz: 261.63, intervals: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21] },
    { id: 'lydian',     name: '利底亚星野', baseHz: 293.66, intervals: [0, 2, 4, 6, 7, 9, 11, 12, 14, 18] },
    { id: 'nocturne',   name: '静夜小调', baseHz: 220.00, intervals: [0, 2, 3, 7, 8, 12, 14, 15, 19, 20] },
  ];

  function normAngle(deg) {
    let a = ((Number(deg) || 0) % 360 + 360) % 360;
    if (Math.abs(a - 360) < 1e-6) a = 0;
    return Math.round(a * 100) / 100;
  }

  function snapAngle(deg, step) {
    const s = step || 15;
    return normAngle(Math.round(deg / s) * s);
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(bx - ax, by - ay);
  }

  function clampToTable(x, y) {
    const margin = 44;
    return {
      x: Math.round(clamp(x, margin, WORLD_W - margin)),
      y: Math.round(clamp(y, margin, WORLD_H - margin)),
    };
  }

  function pieceRadius(type) {
    switch (type) {
      case 'lantern': return 25;
      case 'prism': return 26;
      case 'mirror': return 36;
      case 'splitter': return 36;
      case 'filter': return 22;
      case 'blocker': return 26;
      case 'bell': return 24;
      default: return 24;
    }
  }

  function clonePiece(p) {
    return {
      id: String(p.id),
      type: p.type,
      x: Math.round(Number(p.x) * 100) / 100,
      y: Math.round(Number(p.y) * 100) / 100,
      angle: normAngle(p.angle || 0),
      color: p.color || (p.type === 'lantern' ? 'white' : p.type === 'bell' ? 'any' : p.type === 'filter' ? 'cyan' : 'white'),
      movable: Boolean(p.movable),
      rotatable: p.rotatable !== undefined ? Boolean(p.rotatable) : Boolean(p.movable),
      speed: Number.isFinite(p.speed) ? clamp(Number(p.speed), -90, 90) : 0,
      r: Number.isFinite(p.r) ? clamp(Number(p.r), 14, 52) : pieceRadius(p.type),
      octave: p.octave === 1 ? 1 : 0,
    };
  }

  function sanitizePieces(list) {
    if (!Array.isArray(list) || list.length > MAX_PIECES) return null;
    const out = [];
    const seen = new Set();
    for (const raw of list) {
      if (!raw || typeof raw !== 'object') return null;
      if (!PIECE_TYPES.has(raw.type)) return null;
      const x = Number(raw.x), y = Number(raw.y), ang = Number(raw.angle || 0);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(ang)) return null;
      if (x < 20 || x > WORLD_W - 20 || y < 20 || y > WORLD_H - 20) return null;
      const color = raw.color || (raw.type === 'lantern' ? 'white' : raw.type === 'bell' ? 'any' : 'cyan');
      if (!VALID_COLORS.has(color)) return null;
      const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 32) : ('p' + out.length);
      if (seen.has(id)) return null;
      seen.add(id);
      const speed = raw.speed === undefined ? 0 : Number(raw.speed);
      if (!Number.isFinite(speed) || Math.abs(speed) > 90) return null;
      out.push(clonePiece({ ...raw, id, color, speed }));
    }
    return out;
  }

  function rayBoundsT(ox, oy, dx, dy) {
    const minX = -180, maxX = WORLD_W + 180;
    const minY = -180, maxY = WORLD_H + 180;
    let tMin = Infinity;
    if (Math.abs(dx) > 1e-9) {
      const tx1 = (minX - ox) / dx;
      const tx2 = (maxX - ox) / dx;
      if (tx1 > EPS && tx1 < tMin) tMin = tx1;
      if (tx2 > EPS && tx2 < tMin) tMin = tx2;
    }
    if (Math.abs(dy) > 1e-9) {
      const ty1 = (minY - oy) / dy;
      const ty2 = (maxY - oy) / dy;
      if (ty1 > EPS && ty1 < tMin) tMin = ty1;
      if (ty2 > EPS && ty2 < tMin) tMin = ty2;
    }
    return Number.isFinite(tMin) ? tMin : 1400;
  }

  function intersectSegment(ox, oy, dx, dy, ax, ay, bx, by) {
    const sx = bx - ax;
    const sy = by - ay;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-9) return null;
    const qpx = ax - ox;
    const qpy = ay - oy;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;
    if (t > 0.35 && u >= 0 && u <= 1) {
      const len = Math.hypot(sx, sy) || 1;
      let nx = -sy / len;
      let ny = sx / len;
      if (dx * nx + dy * ny > 0) {
        nx = -nx;
        ny = -ny;
      }
      return { t, x: ox + dx * t, y: oy + dy * t, nx, ny };
    }
    return null;
  }

  function intersectCircle(ox, oy, dx, dy, cx, cy, r) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;
    const s = Math.sqrt(disc);
    const t1 = (-b - s) * 0.5;
    const t2 = (-b + s) * 0.5;
    const t = t1 > 0.45 ? t1 : (t2 > 0.45 ? t2 : -1);
    if (t <= 0.45) return null;
    const hx = ox + dx * t;
    const hy = oy + dy * t;
    return { t, x: hx, y: hy, nx: (hx - cx) / r, ny: (hy - cy) / r };
  }

  function segmentCircleHit(ox, oy, dx, dy, maxT, cx, cy, r) {
    const fx = cx - ox;
    const fy = cy - oy;
    const proj = fx * dx + fy * dy;
    if (proj < 0 || proj > maxT) return null;
    const px = ox + dx * proj;
    const py = oy + dy * proj;
    const d2 = (px - cx) * (px - cx) + (py - cy) * (py - cy);
    if (d2 <= r * r) return { t: proj, x: px, y: py };
    return null;
  }

  function traceOptics(pieces) {
    const segments = [];
    const flares = [];
    const bells = new Map();
    const energized = new Set();

    for (const p of pieces) {
      if (p.type === 'bell') {
        bells.set(p.id, {
          id: p.id,
          target: p.color,
          lit: false,
          wrong: false,
          colors: [],
          hitCount: 0,
          minDist: Infinity,
          x: p.x,
          y: p.y,
        });
      }
    }

    const queue = [];
    for (const p of pieces) {
      if (p.type !== 'lantern') continue;
      const rad = p.angle * DEG;
      const dx = Math.cos(rad);
      const dy = Math.sin(rad);
      const startR = (p.r || 25) * 0.85;
      energized.add(p.id);
      queue.push({
        x: p.x + dx * startR,
        y: p.y + dy * startR,
        dx,
        dy,
        color: p.color || 'white',
        depth: 0,
        intensity: 1,
        pathDist: 0,
        ignoreId: p.id,
      });
    }

    while (queue.length > 0 && segments.length < MAX_SEGMENTS) {
      const ray = queue.shift();
      if (ray.depth > MAX_DEPTH || ray.intensity < 0.16) continue;

      let bestT = rayBoundsT(ray.x, ray.y, ray.dx, ray.dy);
      let bestHit = null;
      let bestPiece = null;

      for (const p of pieces) {
        if (p.id === ray.ignoreId || p.type === 'bell') continue;
        let hit = null;
        if (p.type === 'mirror' || p.type === 'splitter') {
          const half = p.r || 36;
          const rad = p.angle * DEG;
          const vx = Math.cos(rad) * half;
          const vy = Math.sin(rad) * half;
          hit = intersectSegment(ray.x, ray.y, ray.dx, ray.dy, p.x - vx, p.y - vy, p.x + vx, p.y + vy);
        } else if (p.type === 'prism' || p.type === 'filter' || p.type === 'blocker' || p.type === 'lantern') {
          const r = p.type === 'prism' ? 24 : p.type === 'filter' ? 22 : (p.r || 25);
          hit = intersectCircle(ray.x, ray.y, ray.dx, ray.dy, p.x, p.y, r);
        }
        if (hit && hit.t < bestT) {
          bestT = hit.t;
          bestHit = hit;
          bestPiece = p;
        }
      }

      const endX = bestHit ? bestHit.x : ray.x + ray.dx * bestT;
      const endY = bestHit ? bestHit.y : ray.y + ray.dy * bestT;

      // Check all crystal bells intersected along this beam segment
      for (const p of pieces) {
        if (p.type !== 'bell') continue;
        const bHit = segmentCircleHit(ray.x, ray.y, ray.dx, ray.dy, bestT, p.x, p.y, p.r || 24);
        if (!bHit) continue;
        const status = bells.get(p.id);
        status.hitCount++;
        if (!status.colors.includes(ray.color)) status.colors.push(ray.color);
        const totalDist = ray.pathDist + bHit.t;
        if (totalDist < status.minDist) status.minDist = totalDist;
        const matches = p.color === 'any' || p.color === ray.color;
        if (matches) {
          status.lit = true;
          energized.add(p.id);
          flares.push({ x: bHit.x, y: bHit.y, color: ray.color, kind: 'bell' });
        } else {
          status.wrong = true;
          flares.push({ x: bHit.x, y: bHit.y, color: ray.color, kind: 'wrong' });
        }
      }

      segments.push({
        x1: ray.x,
        y1: ray.y,
        x2: endX,
        y2: endY,
        color: ray.color,
        intensity: ray.intensity,
        pathDist: ray.pathDist,
        len: bestT,
        internal: false,
      });

      if (!bestPiece || !bestHit) continue;
      energized.add(bestPiece.id);

      if (bestPiece.type === 'blocker' || bestPiece.type === 'lantern') {
        flares.push({ x: endX, y: endY, color: ray.color, kind: 'stop' });
        continue;
      }

      if (bestPiece.type === 'mirror') {
        flares.push({ x: endX, y: endY, color: ray.color, kind: 'mirror' });
        const dot = ray.dx * bestHit.nx + ray.dy * bestHit.ny;
        const rx = ray.dx - 2 * dot * bestHit.nx;
        const ry = ray.dy - 2 * dot * bestHit.ny;
        const rLen = Math.hypot(rx, ry) || 1;
        queue.push({
          x: endX + (rx / rLen) * 0.6,
          y: endY + (ry / rLen) * 0.6,
          dx: rx / rLen,
          dy: ry / rLen,
          color: ray.color,
          depth: ray.depth + 1,
          intensity: ray.intensity * 0.96,
          pathDist: ray.pathDist + bestT,
          ignoreId: bestPiece.id,
        });
      } else if (bestPiece.type === 'splitter') {
        flares.push({ x: endX, y: endY, color: ray.color, kind: 'splitter' });
        const dot = ray.dx * bestHit.nx + ray.dy * bestHit.ny;
        const rx = ray.dx - 2 * dot * bestHit.nx;
        const ry = ray.dy - 2 * dot * bestHit.ny;
        const rLen = Math.hypot(rx, ry) || 1;
        // Reflected ray
        queue.push({
          x: endX + (rx / rLen) * 0.6,
          y: endY + (ry / rLen) * 0.6,
          dx: rx / rLen,
          dy: ry / rLen,
          color: ray.color,
          depth: ray.depth + 1,
          intensity: ray.intensity * 0.82,
          pathDist: ray.pathDist + bestT,
          ignoreId: bestPiece.id,
        });
        // Transmitted ray
        queue.push({
          x: endX + ray.dx * 1.2,
          y: endY + ray.dy * 1.2,
          dx: ray.dx,
          dy: ray.dy,
          color: ray.color,
          depth: ray.depth + 1,
          intensity: ray.intensity * 0.82,
          pathDist: ray.pathDist + bestT,
          ignoreId: bestPiece.id,
        });
      } else if (bestPiece.type === 'filter') {
        const outColor = bestPiece.color === 'any' ? ray.color : bestPiece.color;
        const r = 22;
        const exitX = bestPiece.x + ray.dx * (r + 0.8);
        const exitY = bestPiece.y + ray.dy * (r + 0.8);
        segments.push({
          x1: endX,
          y1: endY,
          x2: exitX,
          y2: exitY,
          color: outColor,
          intensity: ray.intensity * 0.9,
          pathDist: ray.pathDist + bestT,
          len: dist(endX, endY, exitX, exitY),
          internal: true,
        });
        flares.push({ x: bestPiece.x, y: bestPiece.y, color: outColor, kind: 'filter' });
        queue.push({
          x: exitX,
          y: exitY,
          dx: ray.dx,
          dy: ray.dy,
          color: outColor,
          depth: ray.depth + 1,
          intensity: ray.intensity * 0.94,
          pathDist: ray.pathDist + bestT + r * 2,
          ignoreId: bestPiece.id,
        });
      } else if (bestPiece.type === 'prism') {
        flares.push({ x: endX, y: endY, color: ray.color, kind: 'prism' });
        const r = 24;
        // Internal beam into glass core
        segments.push({
          x1: endX,
          y1: endY,
          x2: bestPiece.x,
          y2: bestPiece.y,
          color: ray.color,
          intensity: ray.intensity * 0.88,
          pathDist: ray.pathDist + bestT,
          len: dist(endX, endY, bestPiece.x, bestPiece.y),
          internal: true,
        });

        const outBands = ray.color === 'white'
          ? BANDS
          : [COLORS[ray.color] || BANDS[2]];

        for (const band of outBands) {
          const outDeg = normAngle(bestPiece.angle + band.offset);
          const outRad = outDeg * DEG;
          const odx = Math.cos(outRad);
          const ody = Math.sin(outRad);
          const ex = bestPiece.x + odx * (r + 0.8);
          const ey = bestPiece.y + ody * (r + 0.8);
          segments.push({
            x1: bestPiece.x,
            y1: bestPiece.y,
            x2: ex,
            y2: ey,
            color: band.id,
            intensity: ray.intensity * 0.9,
            pathDist: ray.pathDist + bestT + r,
            len: r,
            internal: true,
          });
          queue.push({
            x: ex,
            y: ey,
            dx: odx,
            dy: ody,
            color: band.id,
            depth: ray.depth + 1,
            intensity: ray.intensity * (ray.color === 'white' ? 0.92 : 0.95),
            pathDist: ray.pathDist + bestT + r * 2,
            ignoreId: bestPiece.id,
          });
        }
      }
    }

    const bellList = Array.from(bells.values());
    const litCount = bellList.filter(b => b.lit).length;
    const solved = bellList.length > 0 && litCount === bellList.length;

    return {
      segments,
      flares,
      bells: bellList,
      bellMap: bells,
      energized,
      litCount,
      totalBells: bellList.length,
      solved,
    };
  }

  function stepClockwork(pieces, dt) {
    let moved = false;
    for (const p of pieces) {
      if (p.speed && Math.abs(p.speed) > 1e-6) {
        p.angle = normAngle(p.angle + p.speed * dt);
        moved = true;
      }
    }
    return moved;
  }

  function hitTestPiece(pieces, wx, wy) {
    let best = null;
    let bestD = Infinity;
    for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i];
      const d = dist(wx, wy, p.x, p.y);
      const hitR = Math.max(28, (p.r || 26) + 4);
      if (d <= hitR && d < bestD) {
        best = p;
        bestD = d;
      }
    }
    return best;
  }

  function frequencyForBell(colorId, scaleId, octave, index) {
    const scale = SCALES.find(s => s.id === scaleId) || SCALES[0];
    const bandIdx = BANDS.findIndex(b => b.id === colorId);
    const slot = bandIdx >= 0 ? bandIdx : ((index || 0) % 5);
    const degIdx = slot + (octave ? 5 : 0);
    const semi = scale.intervals[degIdx % scale.intervals.length];
    return scale.baseHz * Math.pow(2, semi / 12);
  }

  function sanitizeSave(raw, totalLevels) {
    const count = totalLevels || 12;
    const def = {
      level: 0,
      mode: 'puzzle',
      solved: Array(count).fill(false),
      theme: 'observatory',
      scale: 'pentatonic',
      mute: false,
      preset: 0,
      sandbox: null,
    };
    if (!raw || typeof raw !== 'object') return def;
    const solved = Array(count).fill(false);
    if (Array.isArray(raw.solved)) {
      for (let i = 0; i < count; i++) solved[i] = Boolean(raw.solved[i]);
    }
    const level = Number.isInteger(raw.level) && raw.level >= 0 && raw.level < count ? raw.level : 0;
    const mode = raw.mode === 'sandbox' ? 'sandbox' : 'puzzle';
    const theme = THEMES.some(t => t.id === raw.theme) ? raw.theme : 'observatory';
    const scale = SCALES.some(s => s.id === raw.scale) ? raw.scale : 'pentatonic';
    const preset = Number.isInteger(raw.preset) && raw.preset >= 0 && raw.preset < 3 ? raw.preset : 0;
    const sandbox = raw.sandbox ? sanitizePieces(raw.sandbox) : null;
    return { level, mode, solved, theme, scale, mute: Boolean(raw.mute), preset, sandbox };
  }

  return {
    WORLD_W,
    WORLD_H,
    STAGE_CX,
    STAGE_CY,
    STAGE_RX,
    STAGE_RY,
    DEG,
    BANDS,
    COLORS,
    THEMES,
    SCALES,
    normAngle,
    snapAngle,
    clamp,
    dist,
    clampToTable,
    pieceRadius,
    clonePiece,
    sanitizePieces,
    traceOptics,
    stepClockwork,
    hitTestPiece,
    frequencyForBell,
    sanitizeSave,
  };
}));
