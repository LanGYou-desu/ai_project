window.Lumen.harbor = function (canvas, chime) {
  const C = canvas.getContext('2d', { alpha: false }),
    sky = document.createElement('canvas'),
    pier = document.createElement('canvas');
  const { sin, cos, PI, abs, floor, round } = Math,
    L = window.Lumen;
  const modes = Object.fromEntries(
    Object.entries(L.palettes).map(([k, s]) => [
      k,
      s.split(' ').map((h) => h.match(/../g).map((v) => parseInt(v, 16))),
    ])
  );
  const bubble = document.querySelector('output');
  let g = C,
    W,
    H,
    Y,
    deck,
    beacon,
    sun,
    t = 0,
    seed = 1,
    paused = false,
    frameId,
    previous = 0;
  let colors = modes.dusk,
    from = colors,
    dest = colors,
    p = [],
    transition = 1,
    lit = false;
  let walker = null,
    until = 0,
    boatX,
    boatY,
    wind = 0,
    leaves = [],
    ripples = [];
  const people = Array.from({ length: 7 }, (_, i) => ({ i, x: 0, y: 0 }));
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dice = (n) => floor(rand() * n),
    mod = (x, m) => ((x % m) + m) % m;
  function rect(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(round(x), round(y), round(w), round(h));
  }
  function line(x, y, X, Z, c, width = 1) {
    const steps = Math.max(1, Math.ceil(Math.max(abs(X - x), abs(Z - y))));
    for (let i = 0; i <= steps; i++)
      rect(x + ((X - x) * i) / steps, y + ((Z - y) * i) / steps, width, width, c);
  }
  function ellipse(x, y, r, h, c) {
    for (let j = -h; j <= h; j++) {
      const w = round(r * Math.sqrt(1 - (j * j) / (h * h)));
      rect(x - w, y + j, w * 2 + 1, 1, c);
    }
  }
  function glow(x, y, r, color, a) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, color.replace('rgb(', 'rgba(').replace(')', ',0)'));
    const old = g.globalAlpha;
    g.globalAlpha *= a * (1 - Math.min(0.74, colors[1][1] / 300));
    rect(x - r, y - r, r * 2, r * 2, grad);
    g.globalAlpha = old;
  }
  function gradient(y, b, stops) {
    const grad = g.createLinearGradient(0, y, 0, b);
    stops.forEach((v, i) => grad.addColorStop(i / (stops.length - 1), v));
    rect(0, y, W, b - y, grad);
  }
  function lantern(x, y, size = 2) {
    glow(x, y, 9 * size, p[17], 0.38);
    rect(x - 1, y - 1, size + 1, size + 1, p[17]);
    rect(x, y, size - 1, 1, '#fffee8');
  }
  function horizon() {
    seed = 4508;
    g = sky.getContext('2d');
    gradient(0, Y, [p[0], p[1], p[2]]);
    glow(sun, Y - 37, round(Y * 0.94), p[17], 0.49);
    ellipse(sun, Y - 37, 18, 18, p[5]);
    // Vapor banks assembled from stepped runs, with a sunlit lower edge.
    for (let i = 0; i < 22; i++) {
      const x = dice(W),
        y = 10 + dice(Y - 22),
        w = 22 + dice(72);
      if ((x < W * 0.36 && y < 54) || (abs(x - sun) < 48 && abs(y - (Y - 37)) < 23)) continue;
      const lumps = Array.from({ length: 7 }, () => [
        rand() * 0.8 + 0.1,
        rand() * 0.18 + 0.07,
        rand() * w * 0.16 + 1,
      ]);
      g.globalAlpha = 0.36 + 0.45 * rand();
      for (let j = 0; j < w; j += 2) {
        const v = j / w,
          h = Math.max(0, ...lumps.map(([m, r, H]) => H * (1 - ((v - m) / r) ** 2)));
        const u = round(h + sin(v * PI) * 3 + rand()),
          b = y + round(sin(v * PI) * 1.76);
        rect(x + j - w / 2, b - u, 2, u, p[3]);
        rect(x + j - w / 2, b - 1, 2, 1 + dice(2), p[4]);
        if (j % 10 === 0) rect(x + j - w / 2, b + 3, 3 + dice(12), 1, p[4]);
      }
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 2; i++)
      for (let x = 0; x < W; x++) {
        const h =
          round(
            (0.43 + abs(x - sun) / W) *
              (20 + 13 * sin(x * 0.024 + i * 5) + 6 * sin(x * 0.084 + i * 3) + 1.4 * sin(x * 0.27) + rand() * 2)
          ) * (i ? 0.54 : 1);
        rect(x, Y - h, 1, Math.ceil(h) + 1, p[6 + i]);
      }
    for (let i = 0; i < W / 4; i++) {
      const x = dice(W),
        w = 4 + dice(7);
      const h = 4 + round((abs(x - sun) / W) ** 1.4 * (25 + dice(90)));
      rect(x, Y - h, w, h, p[7]);
      if (i % 4 === 0) rect(x + 1, Y - h - 3, 1, 3, p[7]);
      for (let j = 2; j < h; j += 3) if (rand() < 0.43) rect(x + 1 + dice(w - 2), Y - h + j, 1, 1, p[14]);
    }
    // Suspension bridge at the mouth of the harbor.
    const A = round(W * (W < 320 ? 0.816 : 0.777)),
      len = round(W * 0.182),
      B = A + len;
    for (let x = A - len; x <= B + len; x++) {
      const u = mod(x - A, len) / len,
        y = Y - 38 + 4 * u * (1 - u) * 20;
      line(x, y, x + 1, y + (20 * 4 * (1 - 2 * u - 1 / len)) / len, p[12]);
      if (x % 5 === 0) rect(x, y, 1, Y - 12 - y, p[7]);
    }
    for (const x of [A - len, A, B]) {
      rect(x - 2, Y - 43, 4, 43, p[12]);
      rect(x - 1, Y - 42, 1, 39, p[10]);
      rect(x - 3, Y - 5, 7, 5, p[12]);
      rect(x - 2, Y - 44, 3, 2, '#ff6260');
    }
    rect(A - len, Y - 13, 3 * len, 3, p[12]);
    for (let i = 0; i < 26; i++) {
      rect(A - len - i, Y - 13 + round(0.42 * i), 1, 3, p[12]);
      if (i % 6 === 0) rect(A - len - i, Y - 12 + round(0.42 * i), 1, 12 - round(0.42 * i), p[12]);
    }
    for (let x = A - len; x < W; x += 7) rect(x, Y - 14, 2, 1, p[14]);
    // Stepped roofs climbing above the western quay.
    const limit = round(0.41 * W);
    for (let row = 0; row < 5; row++) {
      for (let x = -7; x < limit; x += 10 + dice(6)) {
        const y = Y - 8 - round((1 - x / limit) * (4 - row) * 14) - dice(8);
        const w = 12 + dice(7),
          h = Y - y + 2;
        rect(x, y, w, h, p[12]);
        rect(x + w * 0.4, y, w * 0.6, h, pick([p[7], p[10], p[6]]));
        rect(x + 2, y - 6, 3, 5, p[12]);
        for (let a = 0; a < 5; a++) rect(x + a - 1, y - a, w + 2 - 2 * a, 1, a === 4 ? p[13] : p[11]);
        for (let b = 3; b < h; b += 6)
          for (let j = 2; j < w - 2; j += 4) {
            rect(x + j, y + b, 3, 4, p[12]);
            if (rand() < 0.67) rect(x + j + 1, y + b, 2, 3, p[14]);
          }
        if (rand() < 0.24) tree(x, y - 3, 5 + dice(4));
      }
    }
    rect(0, Y - 3, limit + 13, 4, p[12]);
    for (let i = 0; i < limit; i += 7) rect(i, Y - 3, 4, 1, p[13]);
    lighthouse(beacon, Y - 3);
    gradient(Y, deck + 1, [p[9], p[8]]);
  }
  function pick(a) {
    return a[dice(a.length)];
  }
  function tree(x, y, r) {
    rect(x - 1, y, 2, r + 3, p[12]);
    for (let i = 0; i < 20; i++) {
      const X = x + dice(r * 2) - r,
        Y = y + dice(r * 2) - r;
      ellipse(X, Y, 3, 3, p[15]);
      if (i % 2) rect(X + 1, Y - 2, 2, 2, p[16]);
    }
  }
  function lighthouse(x, y) {
    const u = y - 57;
    for (let j = 0; j < 53; j++) {
      const w = 7 + floor(j / 13),
        stripe = floor(j / 11) % 2;
      rect(x - w, y - j, w * 2 + 1, 1, p[12]);
      rect(x - w + 2, y - j, w * 2 - 2, 1, stripe ? p[11] : p[13]);
      rect(x + w - 3, y - j, 3, 1, stripe ? p[10] : p[5]);
    }
    for (let j = 1; j < 5; j++) rect(x - 3, y - j * 11 - 2, 3, 5, p[12]);
    rect(x - 13, u + 2, 27, 4, p[12]);
    rect(x - 13, u - 2, 27, 1, p[12]);
    for (let j = -12; j < 14; j += 4) rect(x + j, u - 2, 1, 4, p[12]);
    rect(x - 8, u - 11, 17, 14, p[12]);
    rect(x - 6, u - 10, 13, 11, p[5]);
    for (const i of [-5, 4]) rect(x + i, u - 11, 1, 12, p[11]);
    for (let j = 0; j <= 8; j++) rect(x - 11 + j, u - 11 - j, 23 - j * 2, 1, j === 0 ? p[12] : p[11]);
    rect(x, u - 26, 1, 8, p[12]);
    rect(x + 1, u - 26, 8, 4, p[11]);
    glow(x, u - 5, 26, p[5], 0.67);
  }
  function promenade() {
    g = pier.getContext('2d');
    seed = 2014;
    g.clearRect(0, 0, W, H);
    // Rough sea wall, cables, wooden floor, bevels and pools of lamplight.
    for (let i = 0; i < 70; i++) {
      const x = dice(floor(W * 0.36)),
        y = Y + 12 - round((1 - x / (W * 0.36)) * 12) + dice(6);
      ellipse(x, y, 8 + dice(7), 4, p[12]);
      rect(x - 3, y - 4, 6, 1, p[10]);
    }
    rect(0, Y, W * 0.32, 8, p[12]);
    rect(0, Y, W * 0.31, 1, p[13]);
    for (let x = 0; x < W * 0.32; x += 10) rect(x, Y, 2, 6, p[14]);
    gradient(deck, H, [p[7], p[12], p[12]]);
    for (let j = 0; j < H - deck; j += 4) {
      rect(0, deck + j, W, 1, p[12]);
      for (let x = dice(80); x < W; x += 65) rect(x, deck + j, 1, 4, p[12]);
      for (let i = 0; i < W / 14; i++) rect(dice(W), deck + j + 2, dice(6), 1, p[8]);
    }
    for (let i = 0; i < W; i += 23) {
      rect(i, deck - 14, 3, 16, p[12]);
      rect(i, deck - 14, 3, 1, p[13]);
    }
    rect(0, deck - 13, W, 2, p[12]);
    rect(0, deck - 6, W, 1, p[12]);
    const span = round(W / Math.max(2, round(W / 156)));
    for (let x = floor(span * 0.22) - span; x < W; x += span) {
      for (let j = 0; j < span; j++) {
        const y = deck - 47 + round(14 * 4 * (j / span) * (1 - j / span));
        rect(x + j, y, 1, 1, p[12]);
        if (j % 10 === 4) {
          rect(x + j, y, 1, 3, p[12]);
          lantern(x + j, y + 3);
        }
      }
      rect(x - 2, deck - 51, 4, 54, p[12]);
      rect(x, deck - 47, 1, 49, p[7]);
      rect(x - 4, deck - 6, 8, 10, p[12]);
      rect(x - 5, deck - 61, 10, 12, p[12]);
      rect(x - 4, deck - 60, 8, 9, p[14]);
      rect(x, deck - 61, 1, 11, p[11]);
      for (let k = 0; k < 6; k++) rect(x - 7 + k, deck - 61 - k, 14 - 2 * k, 1, p[12]);
      glow(x, deck - 55, 22, p[17], 0.64);
      glow(x, deck + 2, 28, p[10], 0.37);
    }
    for (const x of [W * 0.14, W * 0.79]) {
      for (let j = 0; j < 3; j++) {
        rect(x, deck - 8 + j * 4, 24, 3, p[12]);
        rect(x, deck - 8 + j * 4, 24, 1, p[10]);
      }
      for (let j of [3, 19]) rect(x + j, deck, 2, 6, p[12]);
    }
    for (const side of [0, 1]) {
      for (let i = 0; i < 18; i++) {
        const r = 7 + dice(10),
          x = abs(W * side - dice(floor(W * 0.13))),
          y = H - dice(25);
        tree(x, y, r);
        if (i % 2)
          for (let j = 0; j < 9; j++) rect(x + dice(11) - 5, y - dice(7), 2, 2, pick([p[11], p[13], p[10]]));
      }
    }
  }

  function paint(dt) {
    transition = Math.min(1, transition + dt * 1.14);
    const f = transition ** 2 * (3 - 2 * transition);
    colors = dest.map((rgb, i) => rgb.map((v, j) => round(from[i][j] * (1 - f) + v * f)));
    p = colors.map((rgb) => 'rgb(' + rgb.join(',') + ')');
    horizon();
    promenade();
  }
  function water() {
    // Sample mirrored scanlines with depth-dependent shimmer.
    seed = 84;
    for (let i = 0; i < deck - Y; i++) {
      const y = i + Y;
      const shift = round((sin(t * 2 + i * 0.45) + cos(t + i * 0.92) + rand() - 0.5) * (0.7 + i * 0.065));
      g.globalAlpha = 0.48 * (1 - i / (deck - Y));
      g.drawImage(sky, 0, Y - 1 - floor(i * 0.68), W, 1, shift, y, W, 1);
      g.globalAlpha = 0.57;
      const x = sun + sin(t + i * 4.74) * (1 + 0.09 * i);
      for (let j = 0; j < 3; j++) {
        const k = (rand() - 0.5) * (34 + i * 0.7);
        if (sin(i * 3.8 + j + t * 2) < -0.48) continue;
        rect(x + k, y, 1 + dice(11), 1, abs(k) < 11 ? p[5] : p[17]);
      }
      for (let j = 0; j < W / 34; j++) {
        const xx = mod(dice(W) + sin(t + j * 0.8 + i) * 4, W);
        g.globalAlpha = 0.155 + 0.127 * sin(t * 2 + i * j + j);
        rect(xx, y, 2 + dice(8), 1, pick([p[8], p[9], p[13], p[17]]));
      }
      g.globalAlpha = 1;
    }
    for (const { x, y, start } of ripples) {
      const a = t - start;
      if (a > 2) continue;
      g.globalAlpha = 1 - a / 2;
      for (let j = 0; j < 30; j++) {
        rect(x + (a * 16 + 1) * sin((j * PI) / 15), y + (a * 5 + 1) * cos((j * PI) / 15), 2, 1, p[5]);
      }
    }
    g.globalAlpha = 1;
  }
  function sailboat(x, y, s) {
    rect(x, y - s, 1, s, p[12]);
    for (let j = 2; j < s - 3; j++) {
      rect(x + 2, y - s + j, 1 + floor(j * 0.39), 1, p[5]);
      rect(x - 1, y - s + j, -floor(j * 0.26), 1, p[13]);
    }
    rect(x - 7, y - 2, 17, 3, p[12]);
    rect(x - 5, y + 1, 13, 1, p[11]);
    rect(x, y - s, 4, 2, p[11]);
  }
  function ferry() {
    const x = (boatX = round(mod(t * 6.5 + W * 0.535 + 46, W + 105) - 46)),
      y = (boatY = Y + 48 + round(sin(t * 2)));
    for (let j = 0; j < 36; j++) {
      const u = mod(j * 7 + t * 15, 64);
      rect(x - 29 - u, y + 3 + sin(u * 0.44 + j) * u * 0.1, 3 + (j % 6), 1, j % 2 ? p[13] : p[9]);
    }
    for (let i = 0; i < 15; i++) {
      g.globalAlpha = 0.34;
      rect(x - 31 + sin(i + t * 4) * 4, y + i, 64, 1, i < 4 ? p[12] : p[13]);
    }
    g.globalAlpha = 1;
    for (let j = 0; j < 8; j++) rect(x - 34 + floor(j / 2), y - 7 + j, 75 - j * 2, 1, j < 2 ? p[11] : p[12]);
    rect(x - 27, y - 17, 54, 10, p[13]);
    rect(x - 15, y - 24, 37, 8, p[13]);
    for (let i = 0; i < 2; i++) {
      const u = y - 15 - i * 7;
      for (let j = 0; j < 9 - i * 3; j++) {
        rect(x - 24 + i * 12 + j * 6, u, 4, 4, p[12]);
        rect(x - 24 + i * 12 + j * 6, u, 3, 3, lit ? p[5] : p[9]);
      }
      rect(x - 29 + i * 12, u - 3, 58 - i * 17, 2, p[12]);
    }
    for (const j of [-21, -12]) {
      rect(x + j, y - 29, 6, j === -21 ? 11 : 4, p[11]);
      rect(x + j, y - 31, 6, 3, p[12]);
    }
    rect(x + 13, y - 38, 1, 13, p[12]);
    for (let i = 1; i <= 9; i++) rect(x + 13 - i, y - 37 + sin(i * 0.65 + t * 6), 1, 4, p[11]);
    rect(x + 5, y - 31, 15, 1, p[12]);
    if (lit) {
      lantern(x + 13, y - 38, 3);
      glow(x, y - 14, 42, p[14], 0.41);
    }
    for (let i = 0; i < 3; i++) ellipse(x - 17 + i * 21, y - 7, 2, 2, p[10]);
    for (let i = 0; i < 5; i++) {
      const a = mod(i * 4 + t * 5, 20);
      g.globalAlpha = 0.54 - a * 0.024;
      ellipse(x - 19 - a * 0.75, y - 32 - a * 0.53, 2 + floor(a / 4), 2 + floor(a / 8), p[13]);
    }
    g.globalAlpha = 1;
  }
  function walk(person) {
    const i = person.i,
      d = i % 2 ? -1 : 1,
      waving = walker === person;
    if (!waving) {
      if (person.held) person.phase = person.x + 27 - t * d * (4 + i * 0.53);
      person.x = round(
        mod((person.phase ?? ((i + 0.43) * (W + 54)) / people.length) + t * d * (4 + i * 0.53), W + 54) - 27
      );
    }
    person.held = waving;
    const x = person.x,
      y = (person.y = deck + 10 + (i % 3) * 5);
    const coat = [p[11], p[10], p[13], p[9], '#cd5462', '#449f96', '#f5b151'][i];
    const bob = waving ? 0 : round(sin(t * 7 + i)),
      skin = '#ffc785';
    ellipse(x, y, 6, 1, p[12]);
    for (let j of [-1, 1]) {
      const dx = waving ? j * 2 : round(sin(t * 5 + i) * 2 * j) + j;
      line(x + j, y - 8, dx + x, y - 1, p[12], 2);
      rect(x + dx, y - 1, 3, 1, p[13]);
    }
    rect(x - 4, y - 16 + bob, 8, 10, p[12]);
    rect(x - 3, y - 16 + bob, 6, 9, coat);
    rect(x - 3, y - 22 + bob, 7, 6, skin);
    rect(x - 4, y - 24 + bob, 8, 4, p[12]);
    rect(x - 3 * d - 1, y - 21 + bob, 3, 6, p[12]);
    rect(x + 2 * d, y - 20 + bob, 1, 2, p[12]);
    rect(x - 4, y - 16 + bob, 9, 2, p[14]);
    if (i % 3 === 1) {
      rect(x - 4, y - 25 + bob, 8, 3, coat);
      rect(x - 5, y - 23 + bob, 11, 1, p[13]);
    }
    rect(x - d * 5, y - 14 + bob, 4, 7, p[12]);
    if (waving) {
      const X = x + 7 * d + sin(t * 15) * 2;
      line(x + 2 * d, y - 14, X, y - 19, coat, 2);
      rect(X, y - 21, 2, 3, skin);
    } else rect(x + d * 2, y - 11 + bob, 2, 2, skin);
  }
  function atmosphere() {
    seed = 221;
    for (let j = 0; j < W * 0.36; j++) {
      const x = dice(W),
        y = dice(Y - 54);
      if (abs(x - sun) < 20 && y > Y - 62) continue;
      g.globalAlpha = 0.1 + 0.54 * (1 - colors[0][2] / 235) * (0.5 + 0.5 * cos(t * 2 + j));
      rect(x, y, 1, 1, p[5]);
      if (j % 17 === 0) {
        rect(x - 1, y, 3, 1, p[5]);
        rect(x, y - 1, 1, 3, p[5]);
      }
    }
    g.globalAlpha = 1;
    if (colors[0][2] < 100) {
      const a = mod(t, 9);
      if (a < 1.6) {
        for (let i = 0; i < 53; i++) {
          const u = a * 81 - i;
          g.globalAlpha = (1 - i / 53) * Math.min(1, a * 4, (1.6 - a) * 3);
          rect(W * 0.71 - u, 15 + u * 0.17 + u * u * 0.0009, 1, 1, p[5]);
        }
        g.globalAlpha = 1;
      }
    }
    const u = beacon,
      b = Y - 65;
    g.globalAlpha = (0.16 + 0.14 * sin(t)) * (1 - colors[1][1] / 230);
    const grad = g.createLinearGradient(u, b, u + 120, b);
    grad.addColorStop(0, p[5]);
    grad.addColorStop(1, p[5].replace('rgb(', 'rgba(').replace(')', ',0)'));
    for (let i = 0; i < 120; i++) rect(u + i, b - i * 0.14 - i * 0.12 * sin(t * 0.68), 1, 1 + i * 0.28, grad);
    g.globalAlpha = 1;
    lantern(u, b, 3);
    for (let i = 0; i < 6; i++) {
      const x = mod(t * 7 + i * 19 + W * 0.34, W + 44) - 22,
        y = Y - 72 + 12 * sin(i * 3 + t * 0.38) + i * 3,
        h = sin(i + t * 3) * 3;
      for (let s of [-1, 1]) {
        line(x, y, x + s * 3, y - 2 + h, p[12]);
        line(x + s * 3, y - 2 + h, x + s * 5, y - 1 + h, p[12]);
      }
    }
  }
  function render(now) {
    frameId = 0;
    const dt = paused ? 0 : Math.min(0.089, (now - previous) * 0.001);
    previous = now;
    t += dt;
    if (transition < 1) paint(dt);
    g = C;
    g.drawImage(sky, 0, 0);
    atmosphere();
    water();
    sailboat(round(mod(W * 0.77 - t * 2, W + 40) - 20), Y + 21, 17);
    if (W > 300) sailboat(round(mod(W * 0.945 - t * 3, W + 40) - 20), Y + 31, 25);
    ferry();
    g.drawImage(pier, 0, 0);
    if (t >= until && walker) dismiss();
    for (const person of people) walk(person);
    for (const leaf of leaves) {
      const a = t - leaf.start;
      if (a > 4) continue;
      rect(leaf.x + a * wind + 6 * sin(a * 4 + leaf.y), leaf.y + a * 19, 3, 1 + sin(a * 5), p[10]);
    }
    if (!paused) schedule();
  }
  function schedule() {
    if (!frameId) frameId = requestAnimationFrame(render);
  }
  function resize() {
    H = innerHeight > innerWidth ? 410 : 304;
    W = round((H * innerWidth) / innerHeight);
    Y = round(H * 0.49);
    deck = round(H * 0.794);
    beacon = round(0.22 * W);
    sun = round(0.49 * W);
    canvas.width = sky.width = pier.width = W;
    canvas.height = sky.height = pier.height = H;
    people.forEach((person) => {
      person.phase = null;
      person.held = false;
    });
    dismiss();
    paint(0);
    schedule();
  }
  function dismiss() {
    walker = null;
    bubble.hidden = true;
  }
  function say(person) {
    walker = person;
    until = t + 3.3;
    bubble.textContent = [
      '海风刚刚好。',
      '要去灯塔吗？',
      '听，是海鸥！',
      '船快靠岸啦。',
      '今天也辛苦了。',
      '去码头散个步吧。',
      '下次再见！',
    ][person.i];
    bubble.hidden = false;
    const pad = bubble.offsetWidth / 2 + 8;
    bubble.style.left = L.clamp((person.x / W) * innerWidth, pad, innerWidth - pad) + 'px';
    bubble.style.top = ((person.y - 29) / H) * innerHeight + 'px';
    chime();
    schedule();
  }
  function greet() {
    const visible = people.filter((person) => person.x > 6 && person.x < W - 6 && person !== walker);
    if (visible.length) say(visible[Math.floor(Math.random() * visible.length)]);
  }
  function point(e) {
    return [(e.clientX * W) / innerWidth, (e.clientY * H) / innerHeight];
  }
  canvas.addEventListener('click', (e) => {
    const [x, y] = point(e);
    const hit = people.find((person) => abs(person.x - x) < 11 && abs(person.y - 12 - y) < 15);
    if (hit) {
      say(hit);
      return;
    }
    dismiss();
    if (abs(x - boatX) < 41 && abs(y - boatY + 16) < 22) {
      lit = !lit;
      chime();
    } else if (y > Y && y < deck && !paused) {
      ripples.push({ x, y, start: t });
      ripples = ripples.slice(-8);
    }
    schedule();
  });
  canvas.onpointermove = (e) => {
    if (paused) return;
    const [x, y] = point(e);
    wind = L.clamp(wind * 0.92 + e.movementX * 0.24, -13, 13);
    if ((x < W * 0.18 || x > W * 0.82) && y > deck && t - (leaves.at(-1)?.start ?? -1) > 0.05) {
      leaves.push({ x, y, start: t });
      leaves = leaves.slice(-30);
    }
  };
  addEventListener('resize', resize);
  resize();
  return {
    greet,
    dismiss,
    pause(value) {
      paused = value;
      if (paused) {
        transition = 1;
        paint(0);
      }
      schedule();
    },
    set(mode, instant) {
      from = colors;
      dest = modes[mode];
      transition = instant ? 1 : 0;
      paint(0);
      schedule();
    },
  };
};
