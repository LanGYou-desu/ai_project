(() => {
  const $ = (s) => document.querySelector(s),
    canvas = $('canvas'),
    c = canvas.getContext('2d', { alpha: false }),
    buttons = [...document.querySelectorAll('nav button')];
  const { sin, cos, PI, abs, floor, min, max } = Math,
    tau = 2 * PI;
  const palettes = [
    [
      '#198bb5',
      '#87dace',
      '#fff2b1',
      '#fff6d9',
      '#4da4a4',
      '#298d97',
      '#156973',
      '#0b4753',
      '#f9bb4e',
      '#ee5343',
    ],
    [
      '#983557',
      '#f67c55',
      '#ffe1a0',
      '#ffedb0',
      '#be6360',
      '#9c4351',
      '#52354a',
      '#192c3c',
      '#ffc554',
      '#398a82',
    ],
    [
      '#171246',
      '#6547a7',
      '#ffaaa3',
      '#fff5cc',
      '#7358ac',
      '#4b3987',
      '#292858',
      '#151937',
      '#ffd569',
      '#ea6282',
    ],
  ];
  const ink = '#14283a',
    paper = '#fffae5',
    rubber = '#192738',
    bellGold = '#ffbd32',
    orange = '#ff8437';
  let mode = +document.body.dataset.route,
    p,
    w,
    h,
    d = 0,
    time = 0,
    gear = 1,
    ring = -5,
    paused = matchMedia('(prefers-reduced-motion: reduce)').matches,
    last = 0,
    seed,
    grit,
    ctx,
    frame;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    mod = (v, n) => ((v % n) + n) % n;
  function path(str, color, stroke, width = 2) {
    const a = new Path2D(str);
    if (color) {
      c.fillStyle = color;
      c.fill(a);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke(a);
    }
  }
  function box(x, y, W, H, k) {
    c.fillStyle = k;
    c.fillRect(x, y, W, H);
  }
  function oval(x, y, r, s, k, edge, width = 2) {
    c.beginPath();
    c.ellipse(x, y, r, s, 0, 0, tau);
    if (k) {
      c.fillStyle = k;
      c.fill();
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = width;
      c.stroke();
    }
  }
  function line(x, y, X, Y, k, n) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.lineWidth = n;
    c.strokeStyle = k;
    c.stroke();
  }
  function local(x, y, a, draw) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    draw();
    c.restore();
  }
  function grad(y, Y, ...colors) {
    const g = c.createLinearGradient(0, y, 0, Y);
    colors.forEach((k, i) => g.addColorStop(i / (colors.length - 1), k));
    return g;
  }
  function star(x, y, r, k) {
    local(x, y, 0, () => {
      c.scale(r, r);
      path('M0 -1 Q.09 -.07 .77 0 Q.08 .09 0 1 Q-.07 .1 -.77 0 Q-.1 -.1 0 -1', k);
    });
  }
  function clouds() {
    c.globalAlpha = 0.48;
    for (let i = 0; i < 12; i++) {
      const x = mod(rnd() * (w + 530) - time * 7 - d * 0.024, w + 530) - 255,
        y = 68 + rnd() * 292;
      local(x, y, 0, () => {
        const s = 0.38 + rnd() * 0.8;
        c.scale(s, s);
        path('M-155 0 Q-135 -11 -78 -12 Q-64 -33 -38 -27 C-30 -79 53 -78 56 -29 Q92 -37 103 -8 L177 0Z', p[3]);
        line(-85, 12, -9, 12, p[3], 4);
        line(6, 12, 33, 12, p[3], 4);
      });
    }
    c.globalAlpha = 1;
  }
  function hills(j, y, lift, k) {
    const offset = d * (0.05 + 0.071 * j);
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w + 8; x += 8) {
      const u = x + offset + j * 440;
      c.lineTo(x, y + lift * (sin(u / 181) + 0.44 * cos(u / 81) + 0.17 * sin(u / 38)));
    }
    c.lineTo(w, h);
    c.fillStyle = k;
    c.fill();
  }
  function sea() {
    const Y = 438;
    box(0, Y, w, 260, grad(Y, 680, '#61d3ca', '#087f98'));
    for (let i = 0; i < 188; i++) {
      const y = Y + 183 * rnd(),
        x = mod(rnd() * (w + 60) - d * 0.24 + 9 * sin(time * 1.3 + y), w + 60) - 40;
      line(x, y, x + 5 + rnd() * 37, y, abs(x - w * 0.74) < rnd() * 143 ? '#fff7c7' : '#d9ffee85', rnd() * 3);
    }
    for (let i = 0; i < 4; i++) {
      const x = mod(i * 483 + 98 - d * 0.19, w + 490) - 85;
      local(x, 481 + 11 * cos(i) + 3 * sin(time * 2 + i), 0, () => {
        path('M-37 0 L36 0 L27 10 L-21 10 Z', ink);
        path('M-4 -7L-4 -71L-34 -7Z', paper);
        path('M1 -59L1 -7H27Z', i % 2 ? p[9] : paper);
        line(-4, -77, -4, -2, ink, 2);
        path('M-6 -77L-19 -73L-6 -69Z', p[9]);
      });
    }
    const X = mod(w * 0.87 + 200 - d * 0.32, w + 515) - 200;
    local(X, 528, 0, () => {
      path('M-190 9L-89 -7L-55 -34L54 -30L143 6Z', p[6]);
      path('M-141 2L-73 -31L-48 -39L24 -40L62 -33L111 1L35 -17L-45 -10Z', p[5]);
      path('M-37 -32L-20 -196H20L37 -32Z', paper);
      path('M-24 -166H24L28 -126H-28ZM-31 -84H31L34 -52H-34Z', p[9]);
      path('M7 -196H20L37 -32H14Z', '#46286933');
      box(-31, -201, 62, 9, ink);
      box(-18, -234, 36, 33, ink);
      box(-13, -228, 26, 21, p[8]);
      line(0, -231, 0, -203, ink, 3);
      line(0, -260, 0, -232, ink, 3);
      path('M-29 -233L0 -252L29 -233Z', p[9]);
      for (const y of [-144, -99, -68]) oval(0, y, 4, 8, ink);
    });
    for (let i = 0; i < 6; i++) {
      const x = mod(w * 0.43 + 66 * i + time * 21, w + 75) - 36,
        y = 142 + 41 * sin(i + time * 0.53);
      local(x, y, 0, () => {
        const b = sin(time * 3 + i) * 10;
        for (const s of [-1, 1]) {
          line(0, 0, 10 * s, -6 + b, ink, 2.5);
          line(10 * s, -6 + b, 18 * s, -4 + b, ink, 1.8);
        }
      });
    }
  }
  function peaks() {
    for (let i = 0; i < 6; i++) {
      const x = mod(300 * i - d * 0.09 + 340, 1800) - 265;
      local(x, 236 + 94 * sin(i * 2), 0, () => {
        path('M-350 378 L-176 179L-102 148L0 0L54 77L115 103L313 367Z', p[4]);
        path('M0 0L54 77L115 103L313 367L69 216Z', p[5]);
        path('M0 0L54 77L115 103L148 148L31 84L17 109L-30 78L-106 148Z', p[3]);
      });
    }
    for (let j = 0; j < 3; j++) {
      const x = mod(w * 0.78 + 400 * j + 80 - d * 0.12, w + 380) - 80;
      local(x, 175 + j * 53 + 10 * sin(time + j), 0, () => {
        const s = 1 - j * 0.24;
        c.scale(s, s);
        path('M-12 42 C-109 -77 112 -73 12 42Z', p[3], p[5], 2);
        path('M-10 42 C-55 -69 55 -69 10 42H4C22 -61 -22 -61 -4 42Z', p[9]);
        line(-10, 42, -7, 55, ink, 1.6);
        line(10, 42, 7, 55, ink, 1.6);
        box(-9, 53, 18, 12, ink);
      });
    }
  }
  function city() {
    for (let j = 0; j < 2; j++) {
      const y = 529 + j * 52;
      for (let i = 0; i < 34; i++) {
        const x = mod(i * 77 + 170 - d * (0.09 + j * 0.14), 2618) - 100,
          H = 71 + 147 * rnd(),
          k = p[5 + j];
        box(x, y - H, 79, H, k);
        box(x + 14, y - H - 17, 35, 24, k);
        if (i % 5 === 0) {
          line(x + 27, y - H, x + 27, y - H - 56, k, 4);
          oval(x + 27, y - H - 56, 4, 4, p[9]);
        }
        for (let a = 0; a < 5; a++)
          for (let u = 14; u < H - 9; u += 18)
            if (rnd() > 0.47) box(x + 9 + a * 13, y - H + u, 6, 9, rnd() > 0.4 ? p[3] : '#ad85ef');
      }
    }
  }
  function background() {
    seed = 121;
    box(0, 0, w, h, grad(0, 490, ...p.slice(0, 3)));
    const sun = w * 0.73;
    const sunY = w < 660 ? 288 : 205;
    if (mode === 2) {
      for (let i = 0; i < 170; i++)
        star(rnd() * w, rnd() * 385, 1 + rnd() * 5 * (0.72 + 0.28 * sin(time * 3 + i)), p[3]);
      const t = mod(time, 6);
      if (t < 2.1) {
        const X = w * 0.61 - t * 254,
          Y = 53 + t * 46 + t * t * 18;
        for (let j = 0; j < 64; j++) {
          c.globalAlpha = (1 - j / 64) * min(1, (2.1 - t) * 3);
          oval(X + j * 3, Y - j * (0.55 + t * 0.42) + j * j * 0.002, 3 - j * 0.04, 3 - j * 0.04, p[3]);
        }
        c.globalAlpha = 1;
        star(X, Y, 13, p[3]);
      }
    } else clouds();
    oval(sun, sunY, w < 660 ? 68 : 83, w < 660 ? 68 : 83, p[3]);
    if (mode === 2) {
      for (let i = 0; i < 8; i++)
        oval(sun - 52 + rnd() * 100, sunY - 39 + rnd() * 82, 5 + rnd() * 11, 5 + rnd() * 6, '#ffc88663');
    }
    if (mode === 1) peaks();
    hills(0, 437, 62, p[4]);
    if (mode === 0) sea();
    else if (mode === 1) {
      hills(1, 501, 51, p[5]);
      hills(2, 550, 41, p[6]);
    } else city();
    if (mode === 1) {
      for (let i = 0; i < 54; i++) {
        const x = mod(i * 49 + 60 - d * 0.44, 2646) - 50,
          H = 105 + rnd() * 141;
        local(x, 615, 0, () => {
          box(-6, -H, 12, H, p[7]);
          for (let j = 0; j < 4; j++) {
            const y = -H + j * H * 0.185,
              a = 21 + 9 * j;
            path('M0 ' + (y - 30) + ' l' + a + ' ' + H * 0.34 + 'h' + -a * 2 + 'Z', j % 2 ? '#253e44' : p[7]);
          }
        });
      }
    }
    for (let i = 0; i < 16; i++) {
      const x = mod(i * 178 - d * 0.74, 2848) - 50;
      if (mode === 2 && i % 3 === 0) {
        line(x, 606, x, 348, ink, 8);
        line(x - 28, 360, x + 28, 360, ink, 7);
        for (const s of [-1, 1]) oval(x + 23 * s, 366, 10, 16, p[3], ink, 4);
      }
      box(x, 541, 12, 83, p[7]);
      box(x, 541, 12, 7, p[8]);
    }
    box(0, 552, w, 6, p[7]);
    box(0, 576, w, 4, p[7]);
    box(0, 603, w, 210, grad(603, 755, mode === 2 ? '#66528c' : '#e9ad69', mode === 2 ? '#2b2952' : '#f7d797'));
    box(0, 604, w, 6, p[7]);
    box(0, 616, w, 4, p[3]);
    for (let i = 0; i < 18; i++) box(mod(i * 163 - d, 2934) - 88, 714, 84, 7, p[3]);
  }
  function flowers() {
    for (let j = 0; j < 140; j++) {
      const x = mod(j * 21 - d * 1.38, 2940) - 35,
        y = 798 - rnd() * 75;
      oval(x, 810, 50, 37 + rnd() * 34, p[7]);
      line(x, 821, x - 12, y, p[6], 5);
      oval(x - 15, y + 12, 14, 6, p[6]);
      if (j % 2 === 0) {
        const k = j % 4 === 0 ? p[9] : p[3];
        for (let i = 0; i < 5; i++) oval(x - 12 + cos(i * 1.257) * 8, y + sin(i * 1.257) * 8, 6, 6, k);
        oval(x - 12, y, 5, 5, p[8]);
      }
    }
  }

  function wheel(x, a) {
    local(x, -30, a, () => {
      oval(0, 0, 101, 101, '#fffbe722', rubber, 13);
      oval(0, 0, 94, 94, null, paper, 4);
      oval(0, 0, 89, 89, null, ink, 3);
      for (let i = 0; i < 32; i++) {
        const u = (i * PI) / 16,
          v = u + (i % 2 ? 1 : -1);
        line(12 * cos(v), 12 * sin(v), 89 * cos(u), 89 * sin(u), '#163146c4', 1.4);
        if (i % 4 === 0) line(92 * cos(u), 92 * sin(u), 96 * cos(u), 96 * sin(u), ink, 2);
        if (i % 16 === 0) line(60 * cos(u), 60 * sin(u), 77 * cos(u), 77 * sin(u), bellGold, 6);
      }
      oval(0, 0, 18, 18, '#839398', ink, 3);
      oval(0, 0, 8, 8, paper, ink, 3);
    });
  }
  function tube(x, y, X, Y, k, n = 10) {
    line(x, y, X, Y, ink, n + 5);
    line(x, y, X, Y, k, n);
  }
  function leg(a, back) {
    const X = cos(a) * 43,
      Y = sin(a) * 43,
      bx = -46 + (back ? -5 : 5),
      by = -164,
      ankle = X - 18,
      ay = Y - 18;
    const theta = Math.atan2(ay - by, ankle - bx) - Math.acos(min(1, Math.hypot(ankle - bx, ay - by) / 222));
    const knee = bx + 111 * cos(theta),
      ky = by + 111 * sin(theta),
      shoe = mode === 2 ? '#fc6c68' : orange;
    tube(bx, by, knee, ky, back ? '#1b3044' : '#375776', 34);
    tube(knee, ky, ankle, ay, back ? '#173147' : mode === 2 ? '#567392' : '#e78d32', mode === 2 ? 21 : 13);
    tube(bx, by, knee, ky, back ? '#23394b' : '#375776', 30);
    oval(knee, ky, 12, 12, back ? '#304864' : '#507894');
    tube(0, 0, X, Y, '#a9bfbe', 6);
    local(X, Y, 0.12 * sin(a), () => {
      path(
        mode === 2
          ? 'M-29 -26 L-10 -28Q-2 -16 17 -14Q31 -9 26 -2H-29Z'
          : 'M-24 -25Q-18 -32 -11 -20L33 -9L24 -2H-26Z',
        back ? '#c86234' : shoe,
        ink,
        4
      );
      if (mode === 2) line(-24, -6, 21, -6, paper, 4);
      line(-18, 1, 18, 1, ink, 7);
      line(-11, 1, 11, 1, bellGold, 2);
    });
  }
  function scarf(k) {
    const b = sin(time * 6) * 5;
    path(
      'M-27 -276 Q-82 ' +
        (-307 + b) +
        ' -125 -280 T-221 ' +
        (-288 - b) +
        ' L-200 ' +
        (-264 - b) +
        ' L-213 ' +
        (-251 - b) +
        ' Q-167 -233 -121 -252T-44 -239Z',
      k,
      ink,
      4
    );
    path('M-185 -280l-9 25M-174 -277l-9 26', null, paper, 4);
  }
  function pelican(bob) {
    const blue = mode === 1,
      coat = blue ? '#26988d' : '#ffc446';
    scarf(blue ? bellGold : '#ed4639');
    path('M-47 -250Q-104 -249 -114 -193L-156 -205Q-141 -166 -92 -163Q-15 -149 24 -190L27 -248Z', paper, ink, 5);
    path('M-43 -262Q-94 -263 -106 -171Q-54 -152 13 -166L29 -241Z', coat, ink, 6);
    if (blue) {
      path('M-78 -249 Q-121 -271 -144 -235 L-138 -182L-82 -181Z', '#ce663b', ink, 5);
      path('M-141 -246L-119 -207L-80 -242Z', paper, ink, 4);
      oval(-118, -220, 8, 8, p[9], ink, 3);
    }
    path(
      'M-35 -249C-44 -303 -108 -338 -56 -397C-12 -447 61 -409 58 -351L43 -310Q6 -283 23 -245Z',
      paper,
      ink,
      5
    );
    path('M-36 -268Q-81 -339 -60 -366Q-57 -330 -21 -282L-4 -247Z', '#bddbdf');
    local(2, -345, 0.04 * sin(time * 3), () => {
      path('M18 0 Q107 -29 213 5Q232 11 221 26Q208 39 190 29Q100 36 65 25Q20 17 18 0Z', '#ffb63a', ink, 5);
      path('M19 1Q29 86 137 55L206 24Q156 12 19 1Z', '#ff8341', ink, 5);
      path('M43 15Q62 54 142 42Q69 71 43 15Z', '#ffba43');
      path('M54 -1 Q123 -14 184 8', null, '#ffe99f', 5);
      oval(76, -3, 7, 3, '#b06428');
    });
    const blink = time % 4.27 < 0.16;
    oval(13, -363, 19, 22, 'white', ink, 3);
    oval(19, -362, 10, blink ? 2 : 14, ink);
    if (!blink) oval(22, -368, 3, 4, 'white');
    oval(-18, -342, 13, 7, '#ffb299');
    path('M-76 -372 Q-85 -436 -30 -440 Q18 -449 43 -404Z', blue ? '#784330' : '#ed473b', ink, 5);
    path(
      'M-73 -381 Q-40 -416 40 -409L92 -398Q95 -388 42 -387Q-13 -387 -74 -369Z',
      blue ? '#a55d32' : '#f16043',
      ink,
      4
    );
    if (blue) {
      line(-62, -359, 2, -365, ink, 10);
      oval(13, -363, 26, 25, '#75dce741', ink, 6);
      path('M8 -381L-2 -367M23 -380L1 -350', null, '#fffef699', 4);
    } else {
      oval(-25, -417, 12, 10, paper);
      path('M-30 -418 L-25 -413L-20 -421', null, p[9], 3);
    }
    path('M-48 -269Q-6 -248 23 -266L37 -238Q0 -217 -55 -242Z', blue ? bellGold : '#ed4639', ink, 5);
    path('M-49 -230 C-94 -197 20 -157 103 -200 L111 -215Q65 -198 -9 -230Z', paper, ink, 5);
    path('M-47 -213Q-21 -193 38 -194 M-41 -202L-28 -195', null, '#a6cdd4', 4);
  }
  function emma() {
    scarf('#ffbb4c');
    path('M-41 -349Q-107 -366 -117 -314T-188 -311Q-162 -243 -96 -283L-43 -316Z', '#4a2844', ink, 6);
    path('M-48 -270 Q-90 -239 -83 -173L10 -155L24 -230Z', '#e46680', ink, 5);
    path('M-68 -260Q-120 -259 -129 -203L-95 -183L-73 -248Z', '#9f5670', ink, 5);
    path('M-29 -293L-33 -255L-3 -244L4 -277Z', '#ffbd94', ink, 4);
    path(
      'M-57 -330Q-39 -417 42 -375Q70 -359 65 -323L75 -313L65 -307Q61 -266 7 -275Q-51 -272 -57 -330Z',
      '#ffcb99',
      ink,
      5
    );
    path('M-59 -284Q-123 -360 -41 -394Q31 -431 67 -353Q27 -342 5 -367L-13 -313L-33 -306Z', '#4a2844', ink, 4);
    oval(-10, -313, 12, 13, '#ffb681', ink, 3);
    path('M-86 -332 Q-101 -427 -15 -431Q55 -437 73 -365L88 -355L-84 -329Z', '#ffcf49', ink, 6);
    path('M-62 -370Q-45 -410 -5 -411M20 -408L38 -393', null, paper, 10);
    oval(43, -324, 6, time % 4 < 0.12 ? 1 : 11, ink);
    oval(26, -306, 11, 6, '#f49378');
    path('M46 -300 Q50 -292 58 -299', null, ink, 3);
    path('M-41 -335L-17 -294L9 -275L15 -337', null, ink, 5);
    path('M-60 -276L-18 -257L12 -265L25 -244L-53 -240Z', bellGold, ink, 4);
    tube(-18, -223, 28, -184, '#f67783', 28);
    tube(28, -184, 100, -206, '#f7848d', 24);
    oval(105, -205, 14, 12, '#ffba91', ink, 4);
  }
  function bike(scale) {
    const a = d / (107 * scale),
      crank = a * 0.48,
      paint = mode === 1 ? '#ffad30' : mode === 0 ? '#de4540' : '#63d4bf';
    local(w * 0.48, 644 - 77 * scale, 0, () => {
      c.scale(scale, scale);
      oval(0, 79, 290, 12, '#13243848');
      wheel(-139, a);
      wheel(159, a);
      leg(crank + PI, true);
      for (const x of [-139, 159]) path('M' + (x - 94) + ' -92 q88 -110 188 -3', null, paint, 7);
      tube(-139, -30, -39, -124, paint, 6);
      tube(-139, -30, 0, 0, paint, 8);
      tube(-40, -129, 111, -145, paint);
      tube(0, 0, 112, -126, paint, 12);
      tube(0, 0, -49, -164, paint);
      tube(159, -30, 103, -161, paint);
      tube(103, -161, 94, -194, '#ccd6ce', 7);
      tube(94, -194, 132, -211, '#ccd6ce', 7);
      line(95, -199, 111, -205, ink, 13);
      oval(128, -222, 11, 9, bellGold, ink, 3);
      line(-78, -161, -25, -165, rubber, 14);
      path('M-139 -43 L1 -27 A27 27 0 1 1 0 27 L-139 -16 A14 14 0 1 1 -139 -43Z', null, ink, 4);
      oval(0, 0, 27, 27, '#c9d3cf', ink, 4);
      for (let i = 0; i < 6; i++)
        oval(cos(crank + (i * PI) / 3) * 18, sin(crank + (i * PI) / 3) * 18, 5, 5, ink);
      if (mode !== 0) {
        tube(-210, -145, -102, -145, ink, 4);
        line(-139, -30, -203, -146, ink, 4);
        box(-209, -192, 95, 45, mode === 1 ? '#b9613f' : '#964e78');
        box(-211, -192, 98, 9, p[8]);
        box(-176, -192, 9, 45, ink);
      }
      local(0, 2 * sin(crank * 2), 0, mode === 2 ? emma : pelican);
      leg(crank, false);
      if (time - ring < 1) {
        c.globalAlpha = 1 - (time - ring);
        for (let i = -1; i <= 1; i++) {
          const r = 23 + (time - ring) * 38;
          line(
            128 + r * cos(i * 0.62),
            -222 + r * sin(i * 0.62),
            128 + (r + 17) * cos(i * 0.62),
            -222 + (r + 17) * sin(i * 0.62),
            paper,
            6
          );
        }
        c.globalAlpha = 1;
      }
    });
  }
  function render() {
    c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    c.lineCap = c.lineJoin = 'round';
    background();
    bike(min(1.08, w / 583));
    flowers();
    c.globalAlpha = 0.079;
    c.fillStyle = grit;
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;
  }
  function resize() {
    h = 800;
    w = (h * innerWidth) / innerHeight;
    const res = min(devicePixelRatio, 2, Math.sqrt(3200000 / (innerWidth * innerHeight)));
    canvas.width = innerWidth * res;
    canvas.height = innerHeight * res;
    const tile = document.createElement('canvas');
    tile.width = tile.height = 192;
    const q = tile.getContext('2d'),
      buf = q.createImageData(192, 192);
    for (let i = 0; i < buf.data.length; i += 4) {
      const k = Math.random() * 255;
      buf.data.set([k, k, k, 255], i);
    }
    q.putImageData(buf, 0, 0);
    grit = c.createPattern(tile, 'repeat');
    render();
  }
  function tick(now) {
    frame = 0;
    const dt = min(0.062, (now - last) * 0.001);
    last = now;
    if (!paused) {
      time += dt;
      d += dt * [142, 319, 547][gear] * min(1.08, w / 583);
      render();
      frame = requestAnimationFrame(tick);
    }
  }
  function refresh() {
    p = palettes[mode];
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === mode));
    $('#speed').textContent = paused ? '0' : [8, 18, 31][gear];
    $('#pause').textContent = paused ? '继续' : '暂停';
    $('#place').textContent = ['01　/　SALT & SUN', '02　/　ALPINE MAIL', '03　/　STARRY RIDE'][mode];
    document.title = $('h1').textContent = buttons[mode].textContent;
    if (grit) render();
    if (!frame && !paused) frame = requestAnimationFrame(tick);
  }
  function bell() {
    ring = time;
    render();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    ctx.resume();
    for (const offset of [0, 0.115]) {
      const a = ctx.currentTime + offset;
      const osc = ctx.createOscillator(),
        g = ctx.createGain();
      osc.frequency.value = offset ? 2370 : 2310;
      g.gain.setValueAtTime(0.072, a);
      g.gain.exponentialRampToValueAtTime(0.0001, a + 0.63);
      osc.connect(g).connect(ctx.destination);
      osc.start(a);
      osc.stop(a + 0.68);
    }
    if (paused)
      setTimeout(() => {
        ring = -3;
        render();
      }, 480);
  }
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        mode = i;
        d = 0;
        refresh();
      })
  );
  $('#gear').onclick = () => {
    gear = (gear + 1) % 3;
    paused = false;
    refresh();
  };
  $('#pause').onclick = () => {
    paused = !paused;
    refresh();
  };
  $('#bell').onclick = bell;
  $('#save').onclick = () => {
    const a = document.createElement('a');
    a.download = document.title + '.png';
    a.href = canvas.toDataURL();
    a.click();
  };
  let start = null;
  canvas.onpointerdown = (e) => {
    start = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointerup = (e) => {
    if (start === null) return;
    const dx = e.clientX - start;
    start = null;
    if (abs(dx) < 15) bell();
    else {
      gear = max(0, min(2, gear + Math.sign(dx)));
      paused = false;
      refresh();
    }
  };
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-3]$/.test(e.key)) buttons[+e.key - 1].click();
    if (e.code === 'Space' && e.target === document.body) {
      e.preventDefault();
      $('#pause').click();
    }
    if (e.key === 'h') document.body.classList.toggle('hide');
  });
  addEventListener('resize', resize);
  refresh();
  resize();
})();
