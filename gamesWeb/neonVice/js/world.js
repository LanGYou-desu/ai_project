/* NEON VICE — procedural city, road graph, minimap and map rendering.
 * Canvas only; no external assets.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./sim.js'), require('./data.js'));
  } else {
    root.NV = root.NV || {};
    root.NV.world = factory(root.NV.sim, root.NV.data);
  }
})(typeof self !== 'undefined' ? self : this, function (sim, data) {
  'use strict';

  const { clamp, dist, mulberry32, pathLength } = sim;

  const WORLD = { w: 4800, h: 3400 };
  const ROAD_W = 124;
  const V_ROADS = [320, 960, 1600, 2240, 2880, 3520, 4100];
  const H_ROADS = [260, 820, 1380, 1940, 2500, 3060];
  const BEACH_X = 4200;
  const WATER_X = 4520;
  const SHORE_X = 4560;
  const TAU = Math.PI * 2;

  const LOCATIONS = {
    start: { x: 2500, y: 1800 },
    car: { x: 2492, y: 1812, angle: Math.PI / 2 },
    player: { x: 2438, y: 1812, angle: 0 },
    motel: { x: 1074, y: 2648, radius: 138, name: '潮汐汽车旅馆', short: 'TIDAL 6' },
    garage: { x: 3646, y: 704, radius: 150, name: '海盐车库', short: 'SALT HOUSE' },
    radioTower: { x: 3880, y: 1108 },
    pier: { x: 4660, y: 2230 },
    marina: { x: 3920, y: 2240 }
  };

  const BUILDING_COLORS = ['#2a3440', '#30303b', '#24343a', '#342c35', '#222e3c', '#38322f', '#292b3a', '#2c3a39', '#3b2e31'];
  const NEON_COLORS = ['#ff5c8a', '#5ce1d4', '#ffc65c', '#9b7bff', '#5fa8ff', '#ff826b', '#f4efe4'];
  const SIGN_WORDS = ['VELA', 'MAREA', 'SALT', 'HOTEL', 'CAFE', 'NOVA', 'CLUB', '24H', 'PIER', 'ORO', 'MOTEL', 'BAR'];
  const PALM_SPOTS = [];
  const LAMPS = [];
  const BLOCKS = [];
  const BUILDINGS = [];
  const PARKS = [];
  const PUDDLES = [];
  const DISTRICTS = data.DISTRICTS;
  const RESERVED = {
    '3,2': 'start-lot',
    '1,4': 'motel',
    '5,0': 'garage'
  };

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) + amt;
    let g = ((n >> 8) & 255) + amt;
    let b = (n & 255) + amt;
    r = clamp(r, 0, 255); g = clamp(g, 0, 255); b = clamp(b, 0, 255);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function buildingInView(b, view) {
    const hw = view.w / 2 / view.zoom * 1.25;
    const hh = view.h / 2 / view.zoom * 1.25;
    return b.x + b.w > view.x - hw && b.x < view.x + hw && b.y + b.h > view.y - hh && b.y < view.y + hh;
  }

  function addBuilding(b) {
    b.cx = b.x + b.w / 2;
    b.cy = b.y + b.h / 2;
    BUILDINGS.push(b);
    return b;
  }

  function blockBounds(i, j) {
    const x1 = V_ROADS[i] + ROAD_W / 2;
    const y1 = H_ROADS[j] + ROAD_W / 2;
    const x2 = V_ROADS[i + 1] - ROAD_W / 2;
    const y2 = H_ROADS[j + 1] - ROAD_W / 2;
    return { x1, y1, x2, y2, w: x2 - x1, h: y2 - y1 };
  }

  function buildCity() {
    // Crossing palms and lamps are generated after blocks so parks can contribute.
    const rng = mulberry32(0xC05A7E1A);

    for (let i = 0; i < V_ROADS.length - 1; i++) {
      for (let j = 0; j < H_ROADS.length - 1; j++) {
        const b = blockBounds(i, j);
        const kind = RESERVED[i + ',' + j] || (rng() < 0.1 ? 'park' : (rng() < 0.09 ? 'lot' : 'city'));
        const block = { i, j, kind, x: b.x1, y: b.y1, w: b.w, h: b.h, inner: { x: b.x1 + 30, y: b.y1 + 30, w: b.w - 60, h: b.h - 60 } };
        BLOCKS.push(block);

        if (kind === 'start-lot') {
          // Small storage unit on the east side keeps the lot feeling used.
          addBuilding({ x: 2720, y: 1460, w: 94, h: 150, height: 2, color: '#28333e', roof: '#323d49', neon: '#5ce1d4', kind: 'storage', sign: 'VELA', signColor: '#5ce1d4', block: block });
          block.kind = 'start-lot';
          continue;
        }
        if (kind === 'motel') {
          addBuilding({ x: 1170, y: 2610, w: 340, h: 215, height: 3, color: '#462c3b', roof: '#553445', neon: '#ff5c8a', kind: 'motel', sign: 'TIDAL 6', signColor: '#ff5c8a', block: block });
          continue;
        }
        if (kind === 'garage') {
          addBuilding({ x: 3752, y: 382, w: 248, h: 238, height: 4, color: '#2e3437', roof: '#3a4144', neon: '#ffc65c', kind: 'garage', sign: 'SALT HOUSE', signColor: '#ffc65c', block: block });
          continue;
        }
        if (kind === 'park') {
          PARKS.push(block);
          continue;
        }

        const inner = block.inner;
        if (kind === 'lot') {
          block.kind = 'lot';
          continue;
        }

        // Split the block into 2–4 buildings with slim service gaps.
        const count = 2 + Math.floor(rng() * 3);
        const horizontal = inner.w >= inner.h;
        const slot = (horizontal ? inner.w : inner.h) / count;
        for (let k = 0; k < count; k++) {
          const gap = 12;
          const w = horizontal ? slot - gap - rng() * 8 : inner.w - gap * 2;
          const h = horizontal ? inner.h - gap * 2 : slot - gap - rng() * 8;
          if (w < 54 || h < 54) continue;
          const height = 1 + Math.floor(rng() * 9);
          const color = BUILDING_COLORS[Math.floor(rng() * BUILDING_COLORS.length)];
          const neon = NEON_COLORS[Math.floor(rng() * NEON_COLORS.length)];
          const hasSign = rng() < 0.56;
          addBuilding({
            x: horizontal ? inner.x + k * slot + gap / 2 + rng() * 4 : inner.x + gap,
            y: horizontal ? inner.y + gap + rng() * 6 : inner.y + k * slot + gap / 2 + rng() * 4,
            w: w, h: h,
            height: height, color: color, roof: shade(color, 10 + Math.floor(rng() * 12)),
            neon: neon, kind: 'city',
            sign: hasSign ? SIGN_WORDS[Math.floor(rng() * SIGN_WORDS.length)] : '',
            signColor: neon,
            waterTank: rng() < 0.3,
            antenna: rng() < 0.27,
            block: block
          });
        }
      }
    }

    // Beach palms and promenade lamps.
    for (let y = 110; y < WORLD.h; y += 126) {
      PALM_SPOTS.push({ x: 4190 + rng() * 50, y: y + rng() * 40, s: 0.82 + rng() * 0.5 });
      if (rng() < 0.55) PALM_SPOTS.push({ x: 4310 + rng() * 80, y: y + 30 + rng() * 70, s: 0.7 + rng() * 0.55 });
    }
    // A few palms inside parks.
    PARKS.forEach(function (p) {
      const n = 2 + Math.floor(rng() * 4);
      for (let k = 0; k < n; k++) {
        PALM_SPOTS.push({ x: p.x + 50 + rng() * (p.w - 100), y: p.y + 50 + rng() * (p.h - 100), s: 0.7 + rng() * 0.45 });
      }
    });

    // Lamps at every intersection corner and a few along the beach.
    V_ROADS.forEach(function (x) {
      H_ROADS.forEach(function (y) {
        LAMPS.push({ x: x - ROAD_W / 2 - 12, y: y - ROAD_W / 2 - 12 });
        LAMPS.push({ x: x + ROAD_W / 2 + 12, y: y + ROAD_W / 2 + 12 });
      });
    });
    for (let y = 120; y < WORLD.h; y += 220) LAMPS.push({ x: 4150, y: y });

    // Wet-road puddles, all deterministic.
    for (let i = 0; i < 52; i++) {
      PUDDLES.push({
        x: 260 + rng() * 3860,
        y: 120 + rng() * 3160,
        rx: 22 + rng() * 62,
        ry: 9 + rng() * 26,
        a: 0.025 + rng() * 0.055
      });
    }
  }

  buildCity();

  const NODE_COUNT = V_ROADS.length * H_ROADS.length;
  function nodePoint(id) {
    return { x: V_ROADS[id % V_ROADS.length], y: H_ROADS[Math.floor(id / V_ROADS.length)] };
  }
  function nearestNode(x, y) {
    let best = 0, bd = Infinity;
    for (let j = 0; j < H_ROADS.length; j++) {
      for (let i = 0; i < V_ROADS.length; i++) {
        const d = (V_ROADS[i] - x) * (V_ROADS[i] - x) + (H_ROADS[j] - y) * (H_ROADS[j] - y);
        if (d < bd) { bd = d; best = j * V_ROADS.length + i; }
      }
    }
    return best;
  }

  function simplifyPath(points) {
    const out = [];
    points.forEach(function (p) {
      const last = out[out.length - 1];
      if (!last || dist(last.x, last.y, p.x, p.y) > 8) out.push({ x: p.x, y: p.y });
    });
    if (out.length > 2) {
      const filtered = [out[0]];
      for (let i = 1; i < out.length - 1; i++) {
        const a = filtered[filtered.length - 1];
        const b = out[i];
        const c = out[i + 1];
        const cross = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
        if (Math.abs(cross) > 1) filtered.push(b);
      }
      filtered.push(out[out.length - 1]);
      return filtered;
    }
    return out;
  }

  /** A* over the intersection grid. Returns a route including exact endpoints. */
  function roadPath(from, to) {
    const start = nearestNode(from.x, from.y);
    const goal = nearestNode(to.x, to.y);
    const cols = V_ROADS.length;
    const open = [start];
    const g = new Float64Array(NODE_COUNT).fill(Infinity);
    const f = new Float64Array(NODE_COUNT).fill(Infinity);
    const came = new Int32Array(NODE_COUNT).fill(-1);
    const closed = new Uint8Array(NODE_COUNT);
    g[start] = 0;
    const h = function (id) {
      const p = nodePoint(id), q = nodePoint(goal);
      return Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
    };
    f[start] = h(start);

    while (open.length) {
      let bestAt = 0;
      for (let i = 1; i < open.length; i++) if (f[open[i]] < f[open[bestAt]]) bestAt = i;
      const current = open.splice(bestAt, 1)[0];
      if (current === goal) break;
      closed[current] = 1;
      const ci = current % cols, cj = Math.floor(current / cols);
      const neighbors = [];
      if (ci > 0) neighbors.push(current - 1);
      if (ci < cols - 1) neighbors.push(current + 1);
      if (cj > 0) neighbors.push(current - cols);
      if (cj < H_ROADS.length - 1) neighbors.push(current + cols);
      for (const next of neighbors) {
        if (closed[next]) continue;
        const cp = nodePoint(current), np = nodePoint(next);
        const tentative = g[current] + Math.abs(cp.x - np.x) + Math.abs(cp.y - np.y);
        if (tentative < g[next]) {
          came[next] = current;
          g[next] = tentative;
          f[next] = tentative + h(next);
          if (!open.includes(next)) open.push(next);
        }
      }
    }

    const nodes = [];
    let cur = goal;
    while (cur !== -1 && cur !== start) { nodes.push(nodePoint(cur)); cur = came[cur]; }
    nodes.push(nodePoint(start));
    nodes.reverse();
    const pts = [{ x: from.x, y: from.y }].concat(nodes, [{ x: to.x, y: to.y }]);
    return simplifyPath(pts);
  }

  function districtAt(x, y) {
    if (x > BEACH_X) return DISTRICTS[6];
    for (const d of DISTRICTS) {
      if (x >= d.x && x <= d.x + d.w && y >= d.y && y <= d.y + d.h) return d;
    }
    return DISTRICTS[1];
  }

  function routeProgress(route, x, y) {
    if (!route || route.length < 2) return 0;
    let best = 0, bd = Infinity;
    for (let i = 1; i < route.length; i++) {
      const d = sim.pointSegmentDistance(x, y, route[i - 1].x, route[i - 1].y, route[i].x, route[i].y);
      if (d.distance < bd) { bd = d.distance; best = (i - 1 + d.t) / (route.length - 1); }
    }
    return clamp(best, 0, 1);
  }

  function drawPalm(ctx, p, time) {
    const sway = Math.sin(time * 0.0007 + p.x * 0.01) * 0.035;
    const s = p.s;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(16, 22, 32 * s, 13 * s, 0.5, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.rotate(sway);
    ctx.strokeStyle = '#6e5841';
    ctx.lineWidth = 4 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -42 * s);
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + sway * 3;
      ctx.strokeStyle = i % 2 ? '#204f3e' : '#2a6850';
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(0, -42 * s);
      ctx.quadraticCurveTo(Math.cos(a) * 17 * s, -58 * s, Math.cos(a) * 34 * s, -53 * s + Math.sin(a) * 10 * s);
      ctx.stroke();
    }
    ctx.fillStyle = '#e6bd6c';
    ctx.beginPath();
    ctx.arc(0, -43 * s, 2.1 * s, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawLamp(ctx, l, time) {
    const glow = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, 84);
    glow.addColorStop(0, 'rgba(255,211,135,.17)');
    glow.addColorStop(0.4, 'rgba(255,180,100,.07)');
    glow.addColorStop(1, 'rgba(255,180,100,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(l.x, l.y, 84, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,222,166,.82)';
    ctx.beginPath();
    ctx.arc(l.x, l.y, 2.7, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(12,18,24,.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(l.x, l.y);
    ctx.lineTo(l.x + 5, l.y + 14);
    ctx.stroke();
  }

  function drawBuilding(ctx, b, time) {
    const sx = b.height * 2.1;
    const sy = b.height * 3.0;
    // Long shadow toward the water.
    ctx.fillStyle = 'rgba(2,6,12,.38)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(b.x + sx, b.y + sy, b.w, b.h, 4) : ctx.rect(b.x + sx, b.y + sy, b.w, b.h);
    ctx.fill();

    const grad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
    grad.addColorStop(0, b.roof);
    grad.addColorStop(1, shade(b.color, -9));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(b.x, b.y, b.w, b.h, 4) : ctx.rect(b.x, b.y, b.w, b.h);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.09)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Roof structure / AC units.
    const inset = Math.min(16, b.w * 0.12);
    ctx.fillStyle = 'rgba(8,14,22,.25)';
    ctx.fillRect(b.x + inset, b.y + inset, Math.max(8, b.w - inset * 2), Math.max(8, b.h - inset * 2));
    const unitW = Math.max(10, b.w * 0.14);
    ctx.fillStyle = 'rgba(190,200,210,.16)';
    ctx.fillRect(b.x + b.w * 0.24, b.y + b.h * 0.2, unitW, unitW * 0.6);
    ctx.fillRect(b.x + b.w * 0.62, b.y + b.h * 0.64, unitW * 0.7, unitW * 0.45);
    if (b.waterTank && b.w > 60) {
      ctx.strokeStyle = 'rgba(9,14,20,.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.x + b.w * 0.75, b.y + b.h * 0.3, Math.min(12, b.w * 0.08), 0, TAU);
      ctx.stroke();
    }
    if (b.antenna) {
      ctx.strokeStyle = 'rgba(220,230,240,.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(b.x + b.w * 0.5, b.y + b.h * 0.42);
      ctx.lineTo(b.x + b.w * 0.5, b.y + b.h * 0.42 - Math.min(34, b.height * 5));
      ctx.stroke();
    }

    // Rooftop seams, vents and skylights make the big flat roofs read as blocks.
    ctx.strokeStyle = 'rgba(6,11,17,.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(b.x + inset, b.y + b.h * 0.56);
    ctx.lineTo(b.x + b.w - inset, b.y + b.h * 0.56);
    ctx.stroke();
    if (b.w > 96 && b.h > 76) {
      const skyW = Math.min(34, b.w * 0.22);
      const skyH = Math.min(18, b.h * 0.14);
      ctx.fillStyle = 'rgba(18,42,48,.5)';
      ctx.fillRect(b.x + b.w * 0.5 - skyW / 2, b.y + b.h * 0.34, skyW, skyH);
      ctx.strokeStyle = 'rgba(122,221,222,.22)';
      ctx.strokeRect(b.x + b.w * 0.5 - skyW / 2, b.y + b.h * 0.34, skyW, skyH);
    }
    if (b.w > 205 && b.h > 165 && b.height >= 6) {
      // Helipad on the tallest wide roofs.
      const hx = b.x + b.w * 0.68, hy = b.y + b.h * 0.64;
      ctx.strokeStyle = 'rgba(244,239,228,.2)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(hx, hy, Math.min(24, b.w * 0.11), 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(244,239,228,.22)';
      ctx.font = '700 17px Bahnschrift, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('H', hx, hy + 1);
    }
    // Lit windows peeking over the south edge.
    const lit = Math.floor(b.w / 34);
    for (let i = 0; i < lit; i++) {
      const lx = b.x + 12 + i * 34;
      if (lx > b.x + b.w - 12) break;
      const warm = (Math.floor(b.cx / 7) + i) % 3 === 0;
      ctx.fillStyle = warm ? 'rgba(255,201,126,.46)' : 'rgba(126,214,221,.22)';
      ctx.fillRect(lx, b.y + b.h - 4, 8, 2);
    }
    if (b.height > 3) {
      ctx.fillStyle = rgba(b.neon, 0.22);
      ctx.fillRect(b.x + b.w - 3, b.y + 8, 2, Math.max(12, b.h - 16));
    }

    // Neon edge and rooftop sign.
    ctx.strokeStyle = rgba(b.neon, 0.72);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(b.x + 5, b.y + b.h - 4);
    ctx.lineTo(b.x + b.w - 5, b.y + b.h - 4);
    ctx.stroke();
    if (b.sign && b.w > 54 && b.h > 44) {
      const signW = Math.min(b.w - 24, 104);
      const signH = 17;
      const x = b.x + (b.w - signW) / 2;
      const y = b.y + 12;
      ctx.fillStyle = 'rgba(5,9,14,.72)';
      ctx.fillRect(x, y, signW, signH);
      ctx.strokeStyle = rgba(b.signColor, 0.5);
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, signW, signH);
      ctx.fillStyle = rgba(b.signColor, 0.95);
      ctx.font = '700 10px Bahnschrift, Arial Narrow, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = rgba(b.signColor, 0.9);
      ctx.shadowBlur = 7;
      ctx.fillText(b.sign, x + signW / 2, y + signH / 2 + 0.5);
      ctx.shadowBlur = 0;
    }
    if (b.kind === 'motel') drawMotelSign(ctx, b, time);
    if (b.kind === 'garage') drawGarageSign(ctx, b, time);
  }

  function drawMotelSign(ctx, b, time) {
    const x = b.x + 18;
    const y = b.y - 26;
    ctx.fillStyle = 'rgba(7,10,18,.8)';
    ctx.fillRect(x, y, 150, 36);
    ctx.strokeStyle = 'rgba(255,92,138,.65)';
    ctx.strokeRect(x, y, 150, 36);
    ctx.fillStyle = '#ff7ca2';
    ctx.font = '800 18px Bahnschrift, Arial Narrow, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#ff5c8a';
    ctx.shadowBlur = 12;
    ctx.fillText('TIDAL 6 MOTEL', x + 9, y + 17);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,92,138,.85)';
    ctx.font = '700 9px Bahnschrift, sans-serif';
    ctx.fillText('VACANCY · ROOMS 6–18', x + 9, y + 30);
  }

  function drawGarageSign(ctx, b, time) {
    ctx.fillStyle = 'rgba(6,9,14,.85)';
    ctx.fillRect(b.x + b.w - 130, b.y - 20, 130, 32);
    ctx.fillStyle = '#ffc65c';
    ctx.font = '800 15px Bahnschrift, Arial Narrow, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#ffc65c';
    ctx.shadowBlur = 10;
    ctx.fillText('SALT HOUSE', b.x + b.w - 65, b.y - 4);
    ctx.shadowBlur = 0;
  }

  function drawBlockBase(ctx, block, time) {
    const x = block.x, y = block.y, w = block.w, h = block.h;
    ctx.fillStyle = '#242930';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,.05)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    const inner = block.inner;

    if (block.kind === 'park') {
      ctx.fillStyle = '#17312b';
      ctx.fillRect(inner.x, inner.y, inner.w, inner.h);
      ctx.strokeStyle = 'rgba(123,196,151,.18)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(inner.x + inner.w * 0.1, inner.y + inner.h * 0.55);
      ctx.quadraticCurveTo(inner.x + inner.w * 0.5, inner.y + inner.h * 0.35, inner.x + inner.w * 0.9, inner.y + inner.h * 0.6);
      ctx.stroke();
      ctx.fillStyle = 'rgba(6,20,16,.35)';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(inner.x + inner.w * (0.2 + i * 0.15), inner.y + inner.h * (0.25 + (i % 2) * 0.5), 18 + i * 3, 0, TAU);
        ctx.fill();
      }
      return;
    }
    if (block.kind === 'lot' || block.kind === 'start-lot') {
      ctx.fillStyle = '#181e26';
      ctx.fillRect(inner.x, inner.y, inner.w, inner.h);
      ctx.strokeStyle = 'rgba(255,255,255,.09)';
      ctx.lineWidth = 1.2;
      for (let x2 = inner.x + 18; x2 < inner.x + inner.w - 10; x2 += 34) {
        ctx.beginPath();
        ctx.moveTo(x2, inner.y + 12);
        ctx.lineTo(x2, inner.y + Math.min(76, inner.h - 20));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x2, inner.y + inner.h - 12);
        ctx.lineTo(x2, inner.y + inner.h - Math.min(76, inner.h - 20));
        ctx.stroke();
      }
      drawLotClutter(ctx, block, time);
      return;
    }
    if (block.kind === 'motel') {
      drawMotelLot(ctx, block, time);
      return;
    }
    if (block.kind === 'garage') {
      ctx.fillStyle = '#1b2026';
      ctx.fillRect(inner.x, inner.y, inner.w, inner.h);
      ctx.strokeStyle = 'rgba(255,198,92,.18)';
      ctx.lineWidth = 2;
      ctx.strokeRect(inner.x + 10, inner.y + 10, inner.w - 20, inner.h - 20);
      drawLotClutter(ctx, block, time);
      return;
    }
    ctx.fillStyle = '#181e25';
    ctx.fillRect(inner.x, inner.y, inner.w, inner.h);
    drawLotClutter(ctx, block, time);
  }

  function drawLotClutter(ctx, block, time) {
    const x = block.inner.x, y = block.inner.y, w = block.inner.w, h = block.inner.h;
    ctx.fillStyle = 'rgba(111,172,173,.10)';
    ctx.fillRect(x + w * 0.18, y + h * 0.2, 52, 24);
    ctx.strokeStyle = 'rgba(255,255,255,.055)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + w * 0.18, y + h * 0.2, 52, 24);
    ctx.strokeStyle = 'rgba(255,255,255,.055)';
    ctx.beginPath();
    ctx.arc(x + w * 0.8, y + h * 0.78, 12, 0, TAU);
    ctx.stroke();
  }

  function drawMotelLot(ctx, block, time) {
    const x = block.inner.x, y = block.inner.y, w = block.inner.w, h = block.inner.h;
    ctx.fillStyle = '#191d25';
    ctx.fillRect(x, y, w, h);
    // Pool glow.
    const poolX = x + w - 112, poolY = y + h - 92;
    ctx.fillStyle = '#0e6670';
    ctx.fillRect(poolX, poolY, 86, 54);
    ctx.strokeStyle = 'rgba(117,241,228,.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(poolX + 2, poolY + 2, 82, 50);
    ctx.fillStyle = 'rgba(141,239,231,.16)';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(poolX + 12 + i * 20, poolY + 12 + Math.sin(time * 0.001 + i) * 3, 16, 2);
    }
    // Parking bays in front of the rooms.
    ctx.strokeStyle = 'rgba(255,255,255,.13)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 18 + i * 48, y + 90);
      ctx.lineTo(x + 18 + i * 48, y + 178);
      ctx.stroke();
    }
    // Warm windows along the motel facade.
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = 'rgba(255,191,120,' + (0.16 + (i % 2) * 0.08) + ')';
      ctx.fillRect(1170 + 28 + i * 54, 2822, 22, 4);
    }
    // Neon pink spill on asphalt.
    const spill = ctx.createRadialGradient(1300, 2610, 10, 1300, 2610, 210);
    spill.addColorStop(0, 'rgba(255,92,138,.12)');
    spill.addColorStop(1, 'rgba(255,92,138,0)');
    ctx.fillStyle = spill;
    ctx.fillRect(x, y, w, h);
    // Parked car silhouette.
    drawParkedCar(ctx, x + 52, y + 126, '#d9d4c7');
    // Room numbers.
    ctx.fillStyle = 'rgba(255,225,214,.4)';
    ctx.font = '600 9px Bahnschrift, sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < 4; i++) ctx.fillText(String(6 + i), x + 62 + i * 54, y + 207);
  }

  function drawParkedCar(ctx, x, y, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.fillRect(-16, -28, 34, 60);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-15, -28, 30, 56, 8) : ctx.rect(-15, -28, 30, 56);
    ctx.fill();
    ctx.fillStyle = 'rgba(18,27,38,.8)';
    ctx.fillRect(-10, -15, 20, 12);
    ctx.fillRect(-10, 9, 20, 11);
    ctx.restore();
  }

  function drawRoads(ctx, view) {
    // Road slabs.
    ctx.fillStyle = '#11161d';
    V_ROADS.forEach(function (x) {
      ctx.fillRect(x - ROAD_W / 2, 0, ROAD_W, WORLD.h);
    });
    H_ROADS.forEach(function (y) {
      ctx.fillRect(0, y - ROAD_W / 2, WORLD.w, ROAD_W);
    });
    // Sidewalk edge highlights.
    ctx.strokeStyle = 'rgba(255,255,255,.055)';
    ctx.lineWidth = 2;
    V_ROADS.forEach(function (x) {
      ctx.beginPath(); ctx.moveTo(x - ROAD_W / 2, 0); ctx.lineTo(x - ROAD_W / 2, WORLD.h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + ROAD_W / 2, 0); ctx.lineTo(x + ROAD_W / 2, WORLD.h); ctx.stroke();
    });
    H_ROADS.forEach(function (y) {
      ctx.beginPath(); ctx.moveTo(0, y - ROAD_W / 2); ctx.lineTo(WORLD.w, y - ROAD_W / 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, y + ROAD_W / 2); ctx.lineTo(WORLD.w, y + ROAD_W / 2); ctx.stroke();
    });

    // Wet reflections: soft neon streaks along the boulevards.
    ctx.save();
    ctx.globalAlpha = 0.23;
    V_ROADS.forEach(function (x, i) {
      const grad = ctx.createLinearGradient(x - 50, 0, x + 50, 0);
      const c = NEON_COLORS[i % NEON_COLORS.length];
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, rgba(c, 0.055));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - 50, 0, 100, WORLD.h);
    });
    ctx.restore();

    // Lane markings.
    ctx.save();
    ctx.strokeStyle = 'rgba(255,192,107,.32)';
    ctx.lineWidth = 2;
    V_ROADS.forEach(function (x) {
      ctx.beginPath(); ctx.moveTo(x - 2.2, 0); ctx.lineTo(x - 2.2, WORLD.h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 2.2, 0); ctx.lineTo(x + 2.2, WORLD.h); ctx.stroke();
    });
    H_ROADS.forEach(function (y) {
      ctx.beginPath(); ctx.moveTo(0, y - 2.2); ctx.lineTo(WORLD.w, y - 2.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, y + 2.2); ctx.lineTo(WORLD.w, y + 2.2); ctx.stroke();
    });
    ctx.strokeStyle = 'rgba(220,230,240,.20)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([17, 21]);
    V_ROADS.forEach(function (x) {
      [-34, 34].forEach(function (off) {
        ctx.beginPath(); ctx.moveTo(x + off, 0); ctx.lineTo(x + off, WORLD.h); ctx.stroke();
      });
    });
    H_ROADS.forEach(function (y) {
      [-34, 34].forEach(function (off) {
        ctx.beginPath(); ctx.moveTo(0, y + off); ctx.lineTo(WORLD.w, y + off); ctx.stroke();
      });
    });
    ctx.restore();

    // Crosswalks at each intersection.
    ctx.fillStyle = 'rgba(220,230,240,.18)';
    V_ROADS.forEach(function (x) {
      H_ROADS.forEach(function (y) {
        for (let k = -2; k <= 2; k++) {
          ctx.fillRect(x + k * 13 - 4, y - ROAD_W / 2 + 8, 7, 20);
          ctx.fillRect(x + k * 13 - 4, y + ROAD_W / 2 - 28, 7, 20);
          ctx.fillRect(x - ROAD_W / 2 + 8, y + k * 13 - 4, 20, 7);
          ctx.fillRect(x + ROAD_W / 2 - 28, y + k * 13 - 4, 20, 7);
        }
        // Manhole / drainage details.
        ctx.fillStyle = 'rgba(4,8,12,.4)';
        ctx.beginPath(); ctx.arc(x + 42, y - 40, 5, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(x - 38, y + 44, 4, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(220,230,240,.18)';
      });
    });

    // Puddles with colored reflections.
    PUDDLES.forEach(function (p) {
      if (p.x < view.x - view.w / view.zoom || p.x > view.x + view.w / view.zoom) return;
      ctx.fillStyle = 'rgba(156,212,229,' + p.a + ')';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx, p.ry, 0.2, 0, TAU);
      ctx.fill();
      if (p.rx > 44) {
        ctx.strokeStyle = 'rgba(255,92,138,' + p.a * 0.8 + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(p.x + 8, p.y - 2, p.rx * 0.7, p.ry * 0.55, 0.2, 0.2, Math.PI * 1.25);
        ctx.stroke();
      }
    });
  }

  function drawBeach(ctx, time) {
    // Sand.
    ctx.fillStyle = '#a88d66';
    ctx.fillRect(BEACH_X, 0, WATER_X - BEACH_X, WORLD.h);
    ctx.fillStyle = 'rgba(255,225,175,.16)';
    for (let y = 0; y < WORLD.h; y += 40) {
      ctx.fillRect(BEACH_X + 10, y, WATER_X - BEACH_X - 20, 1);
    }
    // Promenade.
    ctx.fillStyle = '#31363d';
    ctx.fillRect(BEACH_X, 0, 46, WORLD.h);
    ctx.strokeStyle = 'rgba(255,255,255,.1)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(BEACH_X + 46, 0); ctx.lineTo(BEACH_X + 46, WORLD.h); ctx.stroke();

    // Water surface.
    const water = ctx.createLinearGradient(WATER_X, 0, WORLD.w, 0);
    water.addColorStop(0, '#0b4a58');
    water.addColorStop(0.5, '#082f40');
    water.addColorStop(1, '#051c2b');
    ctx.fillStyle = water;
    ctx.fillRect(WATER_X, 0, WORLD.w - WATER_X, WORLD.h);

    // Foam and waves.
    for (let y = 0; y < WORLD.h; y += 54) {
      const wob = Math.sin(time * 0.0004 + y * 0.006) * 7;
      ctx.strokeStyle = 'rgba(184,246,240,.18)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(WATER_X + 6, y + wob);
      ctx.bezierCurveTo(WATER_X + 45, y - 9 + wob, WATER_X + 90, y + 12 + wob, WATER_X + 145, y + wob);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(150,230,235,.08)';
      ctx.beginPath();
      ctx.moveTo(WATER_X + 90, y + 24 + wob);
      ctx.lineTo(WORLD.w - 20, y + 18 + wob);
      ctx.stroke();
    }
    // Shoreline foam.
    ctx.strokeStyle = 'rgba(210,255,247,.32)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(WATER_X + 2, 0);
    for (let y = 0; y <= WORLD.h; y += 80) {
      ctx.lineTo(WATER_X + 3 + Math.sin(y * 0.01 + time * 0.0005) * 3, y);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,231,181,.08)';
    ctx.fillRect(WATER_X - 18, 0, 18, WORLD.h);

    // Pier and ferris wheel silhouette.
    const py = 2230;
    ctx.fillStyle = '#3a2e27';
    ctx.fillRect(WATER_X - 26, py - 48, 338, 96);
    ctx.strokeStyle = 'rgba(255,223,164,.19)';
    ctx.lineWidth = 2;
    for (let x = WATER_X - 18; x < WORLD.w; x += 15) {
      ctx.beginPath(); ctx.moveTo(x, py - 44); ctx.lineTo(x, py + 44); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(6,12,18,.6)';
    ctx.fillRect(WATER_X - 2, py - 54, 16, 108);
    // Ferris wheel top-down, in the water just off the pier.
    const wheelX = 4670, wheelY = py;
    const spin = time * 0.00016;
    ctx.save();
    ctx.translate(wheelX, wheelY);
    ctx.strokeStyle = 'rgba(255,178,199,.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 86, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,178,199,.18)';
    for (let i = 0; i < 12; i++) {
      const a = spin + i / 12 * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
      ctx.lineTo(Math.cos(a) * 86, Math.sin(a) * 86);
      ctx.stroke();
      ctx.fillStyle = i % 3 === 0 ? '#ff5c8a' : (i % 3 === 1 ? '#ffc65c' : '#5ce1d4');
      ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 86, Math.sin(a) * 86, 3, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = 'rgba(255,214,167,.8)';
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill();
    ctx.restore();

    // Lifeguard towers / beach umbrellas.
    for (let i = 0; i < 9; i++) {
      const y = 320 + i * 345 + Math.sin(i) * 90;
      ctx.fillStyle = i % 2 ? '#e75f79' : '#e9c36b';
      ctx.beginPath();
      ctx.arc(BEACH_X + 88 + (i % 3) * 30, y, 18, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(13,19,25,.65)';
      ctx.beginPath();
      ctx.arc(BEACH_X + 88 + (i % 3) * 30, y, 6, 0, TAU);
      ctx.fill();
    }
  }

  function drawAttractions(ctx, time) {
    // Radio tower.
    const t = LOCATIONS.radioTower;
    ctx.strokeStyle = 'rgba(255,198,92,.32)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(t.x, t.y, 36, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(t.x, t.y, 26, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,198,92,.22)';
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU;
      ctx.beginPath();
      ctx.moveTo(t.x + Math.cos(a) * 26, t.y + Math.sin(a) * 26);
      ctx.lineTo(t.x + Math.cos(a) * 70, t.y + Math.sin(a) * 70);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,92,138,' + (0.45 + Math.sin(time * 0.004) * 0.25) + ')';
    ctx.beginPath(); ctx.arc(t.x, t.y, 5, 0, TAU); ctx.fill();

    // Marina masts.
    const m = LOCATIONS.marina;
    for (let i = 0; i < 7; i++) {
      const x = m.x - 80 + i * 26;
      ctx.strokeStyle = 'rgba(210,225,235,.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, m.y + 20);
      ctx.lineTo(x + 4, m.y - 90 - (i % 3) * 18);
      ctx.stroke();
    }
  }

  function drawRoute(ctx, route, time) {
    if (!route || route.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,198,92,.12)';
    ctx.lineWidth = 20;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(route[0].x, route[0].y);
    for (let i = 1; i < route.length; i++) ctx.lineTo(route[i].x, route[i].y);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,198,92,.52)';
    ctx.lineWidth = 5;
    ctx.setLineDash([22, 20]);
    ctx.lineDashOffset = -time * 0.04;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,228,157,.9)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([2, 40]);
    ctx.stroke();
    ctx.restore();

    // Guidance chevrons.
    ctx.fillStyle = 'rgba(255,210,122,.8)';
    let carry = 0;
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1], b = route[i];
      const seg = dist(a.x, a.y, b.x, b.y);
      if (!seg) continue;
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      for (let d = carry; d < seg; d += 150) {
        const x = a.x + Math.cos(ang) * d;
        const y = a.y + Math.sin(ang) * d;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(-5, -6);
        ctx.lineTo(-5, 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      carry = (carry - seg) % 150;
      if (carry < 0) carry += 150;
    }
  }

  function drawMarker(ctx, marker, time) {
    if (!marker) return;
    const r = marker.radius || 100;
    const pulse = 0.5 + Math.sin(time * 0.003) * 0.5;
    ctx.save();
    ctx.translate(marker.x, marker.y);
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 1.7);
    glow.addColorStop(0, 'rgba(255,211,126,.24)');
    glow.addColorStop(0.55, 'rgba(255,198,92,.10)');
    glow.addColorStop(1, 'rgba(255,198,92,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.7, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,211,126,' + (0.38 + pulse * 0.35) + ')';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, r * (0.72 + pulse * 0.08), 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,198,92,.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.1, 0, TAU); ctx.stroke();
    ctx.rotate(time * 0.0006);
    ctx.strokeStyle = 'rgba(255,226,161,.8)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, i / 4 * TAU + 0.12, i / 4 * TAU + 0.48);
      ctx.stroke();
    }
    ctx.rotate(-time * 0.0006);
    ctx.fillStyle = 'rgba(8,12,20,.82)';
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,211,126,.8)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ffe6ac';
    ctx.font = '800 16px Bahnschrift, Arial Narrow, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(marker.icon || '◆', 0, 1);
    // Vertical pin tip.
    ctx.fillStyle = 'rgba(255,211,126,.9)';
    ctx.beginPath();
    ctx.moveTo(-5, -24);
    ctx.lineTo(5, -24);
    ctx.lineTo(0, -38);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawStatic(ctx, view, time, state) {
    state = state || {};
    // Background land + sea.
    ctx.fillStyle = '#101820';
    ctx.fillRect(0, 0, WORLD.w, WORLD.h);
    drawBeach(ctx, time);
    drawRoads(ctx, view);

    BLOCKS.forEach(function (b) {
      if (b.x + b.w < view.x - view.w / view.zoom || b.x > view.x + view.w / view.zoom) return;
      if (b.y + b.h < view.y - view.h / view.zoom || b.y > view.y + view.h / view.zoom) return;
      drawBlockBase(ctx, b, time);
    });
    BUILDINGS.forEach(function (b) {
      if (!buildingInView(b, view)) return;
      drawBuilding(ctx, b, time);
    });
    drawAttractions(ctx, time);

    PALM_SPOTS.forEach(function (p) {
      if (p.x < view.x - view.w / view.zoom * 0.7 || p.x > view.x + view.w / view.zoom * 0.7) return;
      if (p.y < view.y - view.h / view.zoom * 0.7 || p.y > view.y + view.h / view.zoom * 0.7) return;
      drawPalm(ctx, p, time);
    });
    LAMPS.forEach(function (l) {
      if (l.x < view.x - view.w / view.zoom * 0.6 || l.x > view.x + view.w / view.zoom * 0.6) return;
      if (l.y < view.y - view.h / view.zoom * 0.6 || l.y > view.y + view.h / view.zoom * 0.6) return;
      drawLamp(ctx, l, time);
    });

    // Motel / garage ground decals.
    drawLandmarkGround(ctx, time);
    if (state.route && state.routeVisible !== false) drawRoute(ctx, state.route, time);
    if (state.marker) drawMarker(ctx, state.marker, time);
  }

  function drawLandmarkGround(ctx, time) {
    // Motel neon spill and garage entrance.
    const m = LOCATIONS.motel;
    const g = ctx.createRadialGradient(m.x, m.y, 5, m.x, m.y, 150);
    g.addColorStop(0, 'rgba(255,92,138,.08)');
    g.addColorStop(1, 'rgba(255,92,138,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(m.x, m.y, 150, 0, TAU); ctx.fill();
    const gar = LOCATIONS.garage;
    ctx.fillStyle = 'rgba(255,198,92,.07)';
    ctx.fillRect(gar.x - 60, gar.y - 35, 130, 70);
    ctx.strokeStyle = 'rgba(255,198,92,.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(gar.x - 60, gar.y - 35, 130, 70);
    ctx.fillStyle = 'rgba(255,206,120,.5)';
    ctx.font = '700 10px Bahnschrift, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SALT HOUSE / 02', gar.x + 5, gar.y + 4);
  }

  // ---------------------------------------------------------------------------
  // Minimap / map art
  // ---------------------------------------------------------------------------

  let mapBitmap = null;
  const MAP_SCALE = 0.1;

  function buildMapBitmap() {
    if (typeof document === 'undefined') return null;
    if (mapBitmap) return mapBitmap;
    const c = document.createElement('canvas');
    c.width = Math.ceil(WORLD.w * MAP_SCALE);
    c.height = Math.ceil(WORLD.h * MAP_SCALE);
    const g = c.getContext('2d');
    g.scale(MAP_SCALE, MAP_SCALE);
    g.fillStyle = '#0c1a22';
    g.fillRect(0, 0, WORLD.w, WORLD.h);
    g.fillStyle = '#1d4239';
    g.fillRect(0, 0, BEACH_X, WORLD.h);
    g.fillStyle = '#0b4b5a';
    g.fillRect(WATER_X, 0, WORLD.w - WATER_X, WORLD.h);
    g.fillStyle = '#8a7350';
    g.fillRect(BEACH_X, 0, WATER_X - BEACH_X, WORLD.h);
    g.fillStyle = '#34434f';
    BLOCKS.forEach(function (b) { g.fillRect(b.x, b.y, b.w, b.h); });
    g.fillStyle = 'rgba(37,82,66,.85)';
    PARKS.forEach(function (b) { g.fillRect(b.inner.x, b.inner.y, b.inner.w, b.inner.h); });
    BUILDINGS.forEach(function (b) {
      g.fillStyle = '#46545f';
      g.fillRect(b.x, b.y, b.w, b.h);
    });
    g.fillStyle = '#111a22';
    V_ROADS.forEach(function (x) { g.fillRect(x - ROAD_W / 2, 0, ROAD_W, WORLD.h); });
    H_ROADS.forEach(function (y) { g.fillRect(0, y - ROAD_W / 2, WORLD.w, ROAD_W); });
    g.fillStyle = 'rgba(255,255,255,.14)';
    V_ROADS.forEach(function (x) { g.fillRect(x - 1, 0, 2, WORLD.h); });
    H_ROADS.forEach(function (y) { g.fillRect(0, y - 1, WORLD.w, 2); });
    g.strokeStyle = 'rgba(255,198,92,.3)';
    g.lineWidth = 2;
    g.strokeRect(0, 0, WORLD.w, WORLD.h);
    // Landmarks.
    const marks = [
      [LOCATIONS.motel.x, LOCATIONS.motel.y, '#ff5c8a', 5],
      [LOCATIONS.garage.x, LOCATIONS.garage.y, '#ffc65c', 5],
      [LOCATIONS.radioTower.x, LOCATIONS.radioTower.y, '#5ce1d4', 4],
      [LOCATIONS.pier.x, LOCATIONS.pier.y, '#9b7bff', 4]
    ];
    marks.forEach(function (m) {
      g.fillStyle = m[2];
      g.beginPath(); g.arc(m[0], m[1], m[3], 0, TAU); g.fill();
    });
    g.fillStyle = '#ff5c8a';
    g.fillRect(LOCATIONS.start.x - 3, LOCATIONS.start.y - 3, 6, 6);
    mapBitmap = c;
    return c;
  }

  function worldToMap(x, y) { return { x: x * MAP_SCALE, y: y * MAP_SCALE }; }

  function drawMinimap(canvas, state, time) {
    if (!canvas) return;
    const map = buildMapBitmap();
    const g = canvas.getContext('2d');
    const size = canvas.width;
    const half = size / 2;
    const scale = 2.15;
    const player = state.player;
    g.clearRect(0, 0, size, size);
    g.save();
    g.beginPath();
    g.arc(half, half, half - 2, 0, TAU);
    g.clip();
    g.fillStyle = '#07111a';
    g.fillRect(0, 0, size, size);
    if (map) {
      g.imageSmoothingEnabled = true;
      g.drawImage(map, half - player.x * MAP_SCALE * scale, half - player.y * MAP_SCALE * scale, map.width * scale, map.height * scale);
    }
    // Darken the map just enough to keep HUD icons readable.
    g.fillStyle = 'rgba(3,8,13,.16)';
    g.fillRect(0, 0, size, size);
    // Route.
    if (state.route && state.route.length > 1) {
      g.strokeStyle = 'rgba(255,198,92,.95)';
      g.lineWidth = 4;
      g.lineJoin = 'round';
      g.beginPath();
      let first = true;
      state.route.forEach(function (p) {
        const x = (p.x - player.x) * MAP_SCALE * scale + half;
        const y = (p.y - player.y) * MAP_SCALE * scale + half;
        if (first) { g.moveTo(x, y); first = false; } else g.lineTo(x, y);
      });
      g.stroke();
      g.strokeStyle = 'rgba(255,235,183,.5)';
      g.lineWidth = 1.2;
      g.stroke();
    }
    // Cop blips.
    if (state.cops) {
      state.cops.forEach(function (c) {
        g.fillStyle = c.flash ? '#ff4d6d' : '#5fa8ff';
        const x = (c.x - player.x) * MAP_SCALE * scale + half;
        const y = (c.y - player.y) * MAP_SCALE * scale + half;
        if (x < -10 || x > size + 10 || y < -10 || y > size + 10) return;
        g.beginPath(); g.arc(x, y, 3.2, 0, TAU); g.fill();
      });
    }
    // Marker.
    if (state.marker) {
      const x = (state.marker.x - player.x) * MAP_SCALE * scale + half;
      const y = (state.marker.y - player.y) * MAP_SCALE * scale + half;
      const pulse = 5 + Math.sin(time * 0.004) * 2;
      g.fillStyle = 'rgba(255,198,92,.25)';
      g.beginPath(); g.arc(x, y, pulse + 4, 0, TAU); g.fill();
      g.fillStyle = '#ffd77e';
      g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill();
    }
    // Player arrow.
    g.save();
    g.translate(half, half);
    g.rotate(state.player.angle + Math.PI / 2);
    g.fillStyle = '#f4efe4';
    g.strokeStyle = '#0a1119';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -12);
    g.lineTo(8, 9);
    g.lineTo(0, 5);
    g.lineTo(-8, 9);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
    // Subtle sweep.
    const sweep = time * 0.00035 % TAU;
    const grad = g.createConicGradient ? g.createConicGradient(sweep, half, half) : null;
    if (grad) {
      grad.addColorStop(0, 'rgba(92,225,212,0)');
      grad.addColorStop(0.06, 'rgba(92,225,212,.08)');
      grad.addColorStop(0.12, 'rgba(92,225,212,0)');
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
    }
    g.restore();
    // Inner rim.
    g.strokeStyle = 'rgba(255,255,255,.16)';
    g.lineWidth = 2;
    g.beginPath(); g.arc(half, half, half - 2, 0, TAU); g.stroke();
  }

  function drawBigMap(canvas, state, time) {
    if (!canvas) return;
    const map = buildMapBitmap();
    const w = canvas.width, h = canvas.height;
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, w, h);
    // Background grid.
    g.fillStyle = '#071018';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(92,225,212,.045)';
    g.lineWidth = 1;
    for (let x = 0; x < w; x += 46) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    }
    for (let y = 0; y < h; y += 46) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    }
    const pad = 56;
    const scale = Math.min((w - pad * 2) / WORLD.w, (h - pad * 2) / WORLD.h);
    const smallMap = canvas.clientWidth > 0 && canvas.clientWidth < 700;
    const offX = (w - WORLD.w * scale) / 2;
    const offY = (h - WORLD.h * scale) / 2;
    if (map) {
      g.imageSmoothingEnabled = true;
      g.drawImage(map, offX, offY, WORLD.w * scale, WORLD.h * scale);
    }
    // Map tint + grid for that printed-poster feel.
    g.fillStyle = 'rgba(6,12,19,.20)';
    g.fillRect(offX, offY, WORLD.w * scale, WORLD.h * scale);
    DISTRICTS.forEach(function (d) {
      g.fillStyle = rgba(d.color, 0.055);
      g.fillRect(offX + d.x * scale, offY + d.y * scale, d.w * scale, d.h * scale);
    });
    // District labels.
    const shortDistrict = { palma: 'PALMA', aurora: 'AURORA', oro: 'PUERTO ORO', centro: 'VELA CENTRO', marea: 'MAREA', salar: 'SALAR', beach: 'BEACH' };
    DISTRICTS.forEach(function (d) {
      const cx = offX + (d.x + d.w / 2) * scale;
      const cy = offY + (d.y + d.h / 2) * scale;
      g.save();
      g.globalAlpha = 0.78;
      g.fillStyle = d.color;
      g.font = '800 ' + (smallMap ? 36 : Math.max(13, Math.round(21 * scale / 0.22))) + 'px Bahnschrift, Arial Narrow, sans-serif';
      g.textAlign = 'center';
      g.shadowColor = 'rgba(0,0,0,.9)';
      g.shadowBlur = 8;
      g.fillText(smallMap ? shortDistrict[d.id] || d.name : d.name, cx, cy);
      g.shadowBlur = 0;
      g.globalAlpha = 0.55;
      g.fillStyle = '#dbe4ec';
      g.font = '600 ' + (smallMap ? 21 : 13) + 'px "Microsoft YaHei UI", sans-serif';
      g.fillText(d.cn, cx, cy + (smallMap ? 24 : 18));
      g.restore();
    });
    // Route.
    if (state.route && state.route.length > 1) {
      g.strokeStyle = 'rgba(255,198,92,.18)';
      g.lineWidth = 15;
      g.lineJoin = 'round';
      g.beginPath();
      state.route.forEach(function (p, i) {
        const x = offX + p.x * scale;
        const y = offY + p.y * scale;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      });
      g.stroke();
      g.strokeStyle = '#ffce7a';
      g.lineWidth = 3.4;
      g.setLineDash([12, 10]);
      g.stroke();
      g.setLineDash([]);
    }
    function dot(x, y, color, radius, glow) {
      const px = offX + x * scale, py = offY + y * scale;
      if (glow) {
        g.fillStyle = rgba(color, 0.18);
        g.beginPath(); g.arc(px, py, radius * 3, 0, TAU); g.fill();
      }
      g.fillStyle = color;
      g.beginPath(); g.arc(px, py, radius, 0, TAU); g.fill();
    }
    dot(LOCATIONS.motel.x, LOCATIONS.motel.y, '#ff5c8a', 7, true);
    dot(LOCATIONS.garage.x, LOCATIONS.garage.y, '#ffc65c', 7, true);
    dot(LOCATIONS.radioTower.x, LOCATIONS.radioTower.y, '#5ce1d4', 5, false);
    dot(LOCATIONS.pier.x, LOCATIONS.pier.y, '#9b7bff', 5, false);
    function mapLabel(loc, text, color, align) {
      const lx = offX + loc.x * scale + (align === 'right' ? (smallMap ? -20 : -14) : (smallMap ? 20 : 14));
      const ly = offY + loc.y * scale + (smallMap ? 6 : 4);
      g.font = '700 ' + (smallMap ? 24 : 10) + 'px Bahnschrift, "Microsoft YaHei UI", sans-serif';
      g.textAlign = align || 'left';
      g.fillStyle = 'rgba(4,8,13,.7)';
      g.fillText(text, lx + 1, ly + 1);
      g.fillStyle = color;
      g.fillText(text, lx, ly);
    }
    mapLabel(LOCATIONS.motel, smallMap ? 'TIDAL' : 'TIDAL 6', 'rgba(255,150,178,.92)');
    mapLabel(LOCATIONS.garage, smallMap ? 'SALT' : 'SALT HOUSE', 'rgba(255,211,126,.92)', 'right');
    mapLabel(LOCATIONS.radioTower, smallMap ? 'TOWER' : 'VELA TOWER', 'rgba(140,235,224,.82)');
    mapLabel(LOCATIONS.pier, smallMap ? 'PIER 9' : 'PIER 9', 'rgba(173,155,255,.82)', 'right');
    if (state.marker) {
      const px = offX + state.marker.x * scale;
      const py = offY + state.marker.y * scale;
      const pulse = 10 + Math.sin(time * 0.004) * 4;
      g.strokeStyle = 'rgba(255,211,126,.9)';
      g.lineWidth = 2;
      g.beginPath(); g.arc(px, py, pulse, 0, TAU); g.stroke();
      g.fillStyle = '#ffe4b1';
      g.beginPath(); g.arc(px, py, 5, 0, TAU); g.fill();
    }
    // Player.
    const px = offX + state.player.x * scale;
    const py = offY + state.player.y * scale;
    g.save();
    g.translate(px, py);
    g.rotate(state.player.angle + Math.PI / 2);
    g.fillStyle = '#f4efe4';
    g.strokeStyle = '#071018';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, -16);
    g.lineTo(11, 12);
    g.lineTo(0, 7);
    g.lineTo(-11, 12);
    g.closePath();
    g.fill(); g.stroke();
    g.restore();
    // Frame corners and scale bar.
    g.strokeStyle = 'rgba(244,239,228,.22)';
    g.lineWidth = 1.5;
    const corner = 38;
    [[offX, offY, 1, 1], [offX + WORLD.w * scale, offY, -1, 1], [offX, offY + WORLD.h * scale, 1, -1], [offX + WORLD.w * scale, offY + WORLD.h * scale, -1, -1]].forEach(function (c) {
      g.beginPath();
      g.moveTo(c[0], c[1] + c[3] * corner);
      g.lineTo(c[0], c[1]);
      g.lineTo(c[0] + c[2] * corner, c[1]);
      g.stroke();
    });
    g.fillStyle = 'rgba(244,239,228,.5)';
    g.font = '600 12px Bahnschrift, sans-serif';
    g.textAlign = 'left';
    g.fillText('COSTA VELA · CITY MAP / 1:2000', offX, offY - 18);
    g.fillStyle = '#ffce7a';
    g.fillRect(offX, offY + WORLD.h * scale + 18, 90, 3);
    g.fillStyle = 'rgba(244,239,228,.55)';
    g.font = '500 10px Bahnschrift, sans-serif';
    g.fillText('500 m', offX + 98, offY + WORLD.h * scale + 24);
  }

  return {
    WORLD, ROAD_W, V_ROADS, H_ROADS, BEACH_X, WATER_X, SHORE_X,
    LOCATIONS, BLOCKS, BUILDINGS, PARKS, PALM_SPOTS, LAMPS, PUDDLES, DISTRICTS,
    roadPath, nearestNode, districtAt, routeProgress, pathLength,
    drawStatic, drawMinimap, drawBigMap, buildMapBitmap,
    drawPalm, drawLamp, buildingInView,
    shade, rgba
  };
});
