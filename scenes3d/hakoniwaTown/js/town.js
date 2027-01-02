'use strict';
function clockHarbor(T, scene) {
  const { kit, glow } = workshop(T),
    land = kit(scene, 'Limestone quays');
  const { box: B, cyl: C, bar: L, gem: G, round: R } = land;
  const PI = Math.PI,
    tau = PI * 2,
    brass = 0xe9a337,
    white = 0xfff1cb,
    blue = 0x183956,
    red = 0xde4533,
    teal = 0x177475,
    wood = 0x854736;
  let seed = 1357;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const motion = [],
    hands = [],
    routes = [];
  const shore = [];
  const moorings = [
    [-5.8, 16, red, -0.28],
    [5.3, 14, teal, 0.67],
    [13, 19, brass, -1.04],
    [-14.5, 21, teal, -0.8],
  ];
  function island(x, z, r, y) {
    shore.push([x, z, r]);
    C(0x45646b, x, y * 0.5 - 0.32, z, r, y + 0.64, r - 0.12, 64);
    C(0xc18e60, x, y - 0.39, z, r + 0.04, 0.59, r + 0.04, 64);
    C(white, x, y - 0.12, z, r + 0.14, 0.24, r + 0.14, 64);
    C(0x9cbb52, x, y, z, r - 0.42, 0.045, r - 0.42, 64);
    const n = Math.ceil(r * 4);
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n,
        s = Math.sin(a),
        c = Math.cos(a);
      B(j % 3 ? 0xf7d19a : 0xffe1af, x + r * s, y - 0.23, z + r * c, (tau * r) / n - 0.038, 0.38, 0.24, 0, a);
      if (j % 2 === 0) B(0x8f7661, x + r * s, y * 0.43 - 0.12, z + r * c, 0.36, y + 0.06, 0.36, 0, a);
    }
  }
  island(0, -7, 15.2, 3.62);
  island(-12, 2, 10.6, 1.32);
  island(12, 1, 10.1, 1.32);
  island(17, 12.7, 5.3, 1.05);
  island(-16, 13, 4.25, 0.78);
  // The upper district is built on a second circular terrace.
  island(-1, -9, 9, 6.3);
  function tree(x, y, z, h = 3, cypress = false) {
    C(wood, x, y + 0.24 * h, z, 0.12, 0.49 * h, 0.09, 7);
    if (cypress) {
      R(pick([0x216849, 0x297858, 0x558e45]), x, y + h * 0.59, z, 0.145 * h, h * 0.52, 0.145 * h);
    } else {
      const colors = pick([
        [0x629c37, 0x9bc644],
        [0x25895a, 0x66ae47],
        [0xdb585e, 0xff9b88],
      ]);
      R(colors[0], x, y + 0.58 * h, z, h * 0.36, h * 0.33, h * 0.35);
      for (let i = 0; i < 5; i++)
        G(
          colors[1],
          x + Math.cos(i * 2) * h * 0.18,
          y + h * (0.71 + 0.095 * rnd()),
          z + Math.sin(i * 2) * h * 0.18,
          h * 0.245,
          h * 0.24,
          h * 0.25
        );
    }
  }
  function lamp(x, y, z) {
    C(blue, x, y + 0.93, z, 0.066, 1.86, 0.055, 8);
    C(brass, x, y + 0.15, z, 0.15, 0.3, 0.085, 8);
    B(0xffca64, x, y + 1.94, z, 0.31, 0.47, 0.31, 0, 0, 0, glow);
    C(blue, x, y + 2.26, z, 0.326, 0.27, 0.045, 4);
    C(brass, x, y + 2.43, z, 0.06, 0.13);
  }
  const houses = [0xffc069, 0xf5926e, 0xffedd3, 0xa2d9cb, 0xffcd9b, 0xf9a49d];
  function villa(x, y, z, w, floors, yaw, roof = red, shop = true) {
    const h = 1.94 * floors,
      d = w * 0.89,
      wall = pick(houses),
      s = Math.sin(yaw),
      c = Math.cos(yaw);
    const fix = (t, a, b, k, W, H, D, rx = 0, rz = 0, m) =>
      B(t, x + c * a + s * k, y + b, z - s * a + c * k, W, H, D, rx, yaw, rz, m);
    fix(0x84604a, 0, -y * 0.5 - 0.05, 0, w + 0.04, y + 0.12, d + 0.04);
    fix(wall, 0, h / 2, 0, w, h, d);
    for (const e of [-1, 1]) {
      for (let j = 0; j < floors; j++) {
        fix(white, (e * w) / 2, 1 + j * 1.94, 0, 0.16, 1.27, 0.93);
        fix(teal, e * (w / 2 + 0.12), 1 + j * 1.94, 0, 0.119, 1.09, 0.78);
        fix(0xffce84, e * (w / 2 + 0.19), 1 + j * 1.94, 0, 0.063, 0.92, 0.52, 0, 0, glow);
      }
    }
    fix(0x956349, 0, 0.16, 0, w + 0.17, 0.32, d + 0.17);
    for (let i = 1; i <= floors; i++) fix(white, 0, 1.94 * i - 0.08, 0, w + 0.15, 0.18, d + 0.17);
    for (const edge of [-1, 1]) {
      fix(white, edge * (w / 2 - 0.09), h / 2, 0, 0.18, h, d + 0.08);
      fix(
        roof,
        0,
        h + 0.53,
        edge * d * 0.267,
        w + 0.68,
        0.23,
        Math.hypot(d * 0.55, 1.25),
        edge * Math.atan2(1.25, d * 0.55)
      );
      for (let i = 0; i < 7; i++)
        fix(i % 2 ? roof : 0x983832, 0, h + 1.24 - i * 0.19, edge * d * 0.08 * i, w + 0.65, 0.062, 0.094);
    }
    for (let k = 0; k < 8; k++) fix(wall, 0, h + 0.07 + k * 0.14, 0, w - 0.025, 0.15, d * (1 - k / 8));
    fix(white, -w * 0.29, h + 1.13, -0.39, 0.54, 1.62, 0.57);
    fix(roof, -w * 0.29, h + 1.94, -0.39, 0.72, 0.18, 0.73);
    fix(white, 0, h + 1.18, 0, w + 0.77, 0.13, 0.24);
    for (const dir of [-1, 1]) {
      const wallZ = dir * d * 0.5;
      for (let j = 0; j < floors; j++)
        for (const a of [-0.27 * w, 0, 0.27 * w]) {
          const yy = j * 1.94 + 0.99;
          const door = j === 0 && a === 0;
          fix(white, a, door ? 0.9 : yy, wallZ, 0.94, door ? 1.85 : 1.34, 0.17);
          fix(blue, a, door ? 0.82 : yy, wallZ + dir * 0.085, 0.78, door ? 1.66 : 1.16, 0.12);
          if (!door) {
            fix(0xffc15c, a, yy, wallZ + dir * 0.161, 0.53, 0.87, 0.046, 0, 0, glow);
            fix(wood, a, yy, wallZ + dir * 0.2, 0.064, 0.96, 0.06);
            fix(wood, a, yy + 0.12, wallZ + dir * 0.2, 0.71, 0.062, 0.06);
            for (const e of [-1, 1]) fix(teal, a + e * 0.485, yy, wallZ + dir * 0.128, 0.19, 1.17, 0.09);
            fix(white, a, yy - 0.64, wallZ + dir * 0.105, 1.19, 0.098, 0.36);
          }
        }
      if (floors > 1) {
        fix(white, 0, 2.023, wallZ + dir * 0.32, w * 0.83, 0.14, 0.81);
        fix(blue, 0, 2.71, wallZ + dir * 0.69, w * 0.83, 0.078, 0.07);
        for (let k = -5; k <= 5; k++) fix(blue, k * w * 0.08, 2.36, wallZ + dir * 0.69, 0.046, 0.68, 0.04);
        fix(0x55923c, 0, 2.27, wallZ + dir * 0.72, w * 0.64, 0.27, 0.23);
        for (let k = -4; k <= 4; k++)
          fix(pick([red, white, 0xf84d69]), k * w * 0.067, 2.43, wallZ + dir * 0.74, 0.14, 0.15, 0.22);
      }
    }
    if (shop)
      for (let i = -5; i <= 5; i++) {
        const tint = i % 2 ? white : pick([roof, roof, red]);
        fix(tint, i * w * 0.084, 1.904, d / 2 + 0.54, w * 0.086, 0.105, 1.23, 0.31);
        fix(tint, i * w * 0.084, 1.61, d / 2 + 1.1, w * 0.086, 0.28, 0.095);
      }
  }
  const roofs = [0xc74227, 0x246578, 0xea6636, 0xb94037, 0x157667];
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = (6.5 + i * 5.11) * sign;
      villa(
        x,
        1.34,
        5.27 - (i - 1) ** 2 * 1.05 - (sign > 0 ? 0.7 : 0),
        4.78,
        i === 1 ? 3 : 2,
        sign * (i - 1) * 0.31,
        pick(roofs)
      );
      villa(
        x,
        i === 2 ? 1.35 : 3.65,
        -1.24 - (i - 1) ** 2 - 0.45 * i,
        4.41,
        i === 0 ? 3 : 2,
        sign * 0.15,
        pick(roofs),
        false
      );
    }
    for (let i = 0; i < 4; i++) {
      tree(sign * (19.3 + rnd()), 1.35, -2 + i * 2.35, 3.4 + rnd() * 2, true);
      tree(sign * (4.8 + i * 2.71), 3.65, -6 - rnd(), 4 + rnd() * 3, true);
    }
    for (let i = 0; i < 2; i++) {
      villa(
        sign * (8.3 + i * 3.96),
        3.63,
        -12.68 + i * 1.23,
        3.78,
        i % 2 ? 4 : 3,
        -0.24 * sign,
        pick(roofs),
        false
      );
    }
    for (let i = 0; i < 7; i++) tree(sign * (3 + i * 1.33), 3.63, -15.5 - rnd() * 1.2, 3 + rnd() * 2);
    for (let i = 0; i < 5; i++) tree(sign * (6.1 + i * 2.7), 1.36, 8.47 - (i - 2) ** 2 * 0.36, 1.94 + rnd());
  }
  villa(-6.12, 6.32, -8.4, 4.33, 3, -0.23, 0xaf3723, false);
  villa(4.35, 6.32, -8.9, 4.55, 2, 0.27, 0x327988, false);
  // Bell tower, open belfry, copper spire and four working clock faces.
  const tx = -0.84,
    tz = -6.5;
  B(0xf9bd72, tx, 10.3, tz, 4.38, 8.2, 4.38);
  for (const u of [-1, 1])
    for (const v of [-1, 1]) {
      B(white, tx + u * 2.06, 11, tz + v * 2.06, 0.38, 9.5, 0.38);
      C(white, tx + u * 1.59, 16.65, tz + v * 1.59, 0.213, 2.75);
    }
  for (const h of [6.78, 10.36, 14.64, 15.14, 17.87]) {
    B(white, tx, h, tz, 4.97, 0.31, 4.97);
    B(brass, tx, h + 0.2, tz, 4.74, 0.12, 4.74);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2,
      face = kit(scene, 'Clock dial', tx + 2.22 * Math.sin(a), 12.57, tz + 2.22 * Math.cos(a), a);
    face.cyl(blue, 0, 0, 0, 1.796, 0.33, 1.796, 48, PI / 2);
    face.cyl(brass, 0, 0, 0.18, 1.676, 0.1, 1.676, 48, PI / 2);
    face.cyl(0xffdf9a, 0, 0, 0.25, 1.523, 0.12, 1.523, 48, PI / 2, 0, 0, glow);
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6;
      face.box(
        blue,
        1.287 * Math.sin(a),
        1.287 * Math.cos(a),
        0.34,
        0.118,
        j % 3 ? 0.25 : 0.4,
        0.065,
        0,
        0,
        -a
      );
    }
    for (let j = 0; j < 2; j++) {
      const hand = kit(face.node, 'Hand', 0, 0, 0.41 + j * 0.05);
      hand.box(blue, 0, j ? 0.48 : 0.296, 0, j ? 0.095 : 0.164, j ? 1.36 : 0.94, 0.079);
      hands.push([hand.finish(), j ? 60 : 12]);
    }
    face.finish();
  }
  C(brass, tx, 16.74, tz, 1.08, 1.8, 0.65);
  C(0xad5925, tx, 15.87, tz, 1.16, 0.18);
  B(blue, tx, 8.36, tz + 2.29, 1.81, 3.44, 0.26);
  for (const e of [-1, 1]) {
    B(wood, tx + e * 0.394, 8.32, tz + 2.47, 0.74, 3.27, 0.16);
    R(brass, tx + e * 0.15, 8.27, tz + 2.58, 0.074, 0.074, 0.074);
    B(white, tx + e * 1.05, 8.38, tz + 2.41, 0.19, 3.5, 0.38);
  }
  B(white, tx, 10.13, tz + 2.4, 2.6, 0.25, 0.72);
  C(teal, tx, 18.81, tz, 3.93, 1.86, 1.89, 4, 0, PI / 4);
  C(0x269c8b, tx, 20.39, tz, 1.46, 1.66, 1.16, 8);
  C(brass, tx, 21.18, tz, 1.37, 0.29);
  C(teal, tx, 22.74, tz, 1.58, 3.2, 0.03, 8);
  R(brass, tx, 24.37, tz, 0.34, 0.42, 0.34);
  C(brass, tx, 25.17, tz, 0.06, 1.44);
  B(red, tx + 1.03, 25.42, tz, 2.05, 0.91, 0.083);
  // A viaduct with a recessed semicircular opening below the parapet.
  function bridge(x, z, half, y) {
    for (let j = 0; j < 36; j++) {
      const a = ((j + 0.5) * PI) / 36,
        s = Math.sin(a),
        c = Math.cos(a);
      const px = x + half * c,
        py = 0.1 + (y - 0.68) * s;
      B(0xd9a56f, px, (py + y) / 2, z, half * s * 0.09 + 0.019, y - py, 2.26);
      for (const side of [-1, 1])
        B(j % 3 ? white : 0xffc780, px, py, z + side * 1.16, half * 0.095, 0.48, 0.26, 0, 0, a - PI * 0.5);
    }
    B(0xffe8b9, x, y, z, 2 * half + 0.7, 0.2, 2.68);
    for (const s of [-1, 1]) {
      B(blue, x, y + 0.81, z + s * 1.17, 2 * half, 0.096, 0.096);
      for (let i = -8; i <= 8; i++) B(blue, x + (i * half) / 8, y + 0.44, z + s * 1.17, 0.059, 0.76, 0.059);
    }
    for (const e of [-1, 1]) lamp(x + e * half, y, z + 1.18);
  }
  bridge(0, 9.9, 5.6, 1.36);
  for (let i = 0; i < 10; i++) {
    const y = 3.74 + i * 0.293;
    B(white, 0, y * 0.5, 3.82 - i * 0.416, 4.36, y, 0.424);
  }
  B(0xe2b783, 0, 3.676, 5.73, 6.7, 0.1, 3.39);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) tree(side * (2.78 + 0.26 * i), 3.71, 1.67 + 1.54 * i, 1.55 + i * 0.31, true);
    lamp(side * 2.6, 3.75, 6.86);

    if (side === 1)
      for (let i = 0; i < 5; i++) {
        const front = 14.7 - (1.73 + i * 1.32) * 0.083;
        B(blue, 17, 2.8 + i * 1.32, front, 0.54, 0.67, 0.12);
        B(0xffe19d, 17, 2.8 + i * 1.32, front + 0.08, 0.34, 0.48, 0.06, 0, 0, 0, glow);
      }
    tree(17 + side * 3.3, 1.073, 13.65, 2.32);
  }
  B(blue, 17, 2.05, 14.76, 1.27, 1.97, 0.22);
  B(wood, 17, 1.99, 14.9, 1.02, 1.76, 0.11);
  for (let i = 0; i < 49; i++) {
    const a = (i * tau) / 49;
    const point = (v) => [17 + 4.82 * Math.sin(v), 1.91, 12.7 + 4.82 * Math.cos(v)];
    if (i > 17 && i < 33) continue;
    const p = point(a);
    C(blue, p[0], 1.48, p[2], 0.05, 0.88, 0.05, 7);
    L(blue, p, point(a + tau / 49), 0.081);
  }
  // Cascading fountain on the upper landing.
  C(white, 0, 3.95, 5.75, 1.52, 0.48);
  C(0x47ccd4, 0, 4.22, 5.75, 1.38, 0.09);
  C(white, 0, 4.86, 5.75, 0.22, 1.48, 0.15);
  C(white, 0, 5.35, 5.75, 0.21, 0.35, 0.89);
  R(brass, 0, 5.92, 5.75, 0.31, 0.31, 0.31);
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7;
    const p = (t) => [
      Math.cos(a) * (0.65 + t * 0.57),
      5.57 - 1.33 * t * t,
      5.75 + Math.sin(a) * (0.65 + t * 0.57),
    ];
    for (let j = 0; j < 7; j++) L(0x6cd6da, p(j / 7), p((j + 1) / 7), 0.059);
  }
  // Lantern strings spanning the main square.
  for (const z of [1.6, 4.25]) {
    for (let i = 0; i < 16; i++) {
      const point = (j) => [(j - 8) * 0.62, 6.66 + ((j - 8) * 0.14) ** 2, z];
      L(wood, point(i), point(i + 1), 0.035);
      C([red, white, teal, brass][i % 4], point(i)[0], point(i)[1] - 0.26, z, 0.019, 0.494, 0.223, 3);
    }
  }
  const wheel = kit(scene, 'Ferris wheel', -17.3, 8, -1.5, 0.35);
  for (let i = 0; i < 16; i++) {
    const xy = (j) => [Math.cos((tau * j) / 16) * 6, Math.sin((tau * j) / 16) * 6, 0];
    wheel.bar(red, xy(i), xy(i + 1), 0.24);
    wheel.bar(white, [0, 0, 0], xy(i), 0.097);
    const cabin = kit(wheel.node, 'Cabin', ...xy(i));
    cabin.box(roofs[i % 5], 0, -0.85, 0, 1.2, 0.56, 1.1);
    cabin.box(0xfccb6f, 0, -0.29, 0, 0.9, 0.54, 0.89, 0, 0, 0, glow);
    cabin.box(white, 0, 0.08, 0, 1.23, 0.16, 1.12);
    const car = cabin.finish();
    motion.push((t) => (car.rotation.z = -t * 0.095));
  }
  wheel.cyl(brass, 0, 0, 0, 0.73, 1.1, 0.73, 16, PI / 2);
  const rim = wheel.finish();
  motion.push((t) => (rim.rotation.z = t * 0.095));
  for (const e of [-1, 1]) L(white, [-17.3, 8, -1.5], [-17.3 + e * 3, 1, -1.5], 0.45);
  const light = kit(scene, 'Cape light', 17, 1.07, 12.7);
  for (let i = 0; i < 6; i++)
    light.cyl(i % 2 ? red : white, 0, 0.84 + i * 1.68, 0, 2 - i * 0.14, 1.69, 1.86 - i * 0.14, 32);
  light.cyl(blue, 0, 10.1, 0, 1.84, 0.352);
  light.cyl(0xffc462, 0, 11.16, 0, 1, 1.94, 1, 16, 0, 0, 0, glow);
  light.cyl(red, 0, 12.55, 0, 1.65, 1.11, 0.24);
  light.cyl(brass, 0, 13.57, 0, 0.083, 1.08);
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8;
    light.cyl(blue, Math.cos(a) * 1.7, 10.64, Math.sin(a) * 1.7, 0.049, 0.93);
    if (i % 2 === 0) light.cyl(blue, Math.cos(a), 11.17, Math.sin(a), 0.076, 1.93);
    light.bar(
      blue,
      [Math.cos(a) * 1.7, 11, Math.sin(a) * 1.7],
      [Math.cos(a + PI / 8) * 1.7, 11, Math.sin(a + PI / 8) * 1.7],
      0.08
    );
  }
  light.finish();
  villa(-16, 0.8, 13, 4.3, 2, -0.29, 0x208278);
  for (const s of [-1, 1]) {
    const x = s * 9;
    for (let i = 0; i < 23; i++) B(i % 2 ? 0xab6837 : 0xcd884e, x, 0.46, 9.6 + i * 0.354, 3.52, 0.32, 0.336);
    for (const k of [-1, 1]) for (let i = 0; i < 5; i++) C(wood, x + k * 1.65, 0.3, 10 + i * 1.82, 0.17, 1.62);
    lamp(x - 1.64, 0.63, 17.1);
    for (let i = 0; i < 3; i++) {
      const bx = x + 1.12,
        bz = 14.61 - i * 0.99;
      B(wood, bx, 1.11, bz, 0.83, 0.93, 0.85);
      for (const y of [0.78, 1.46]) B(0xe1924d, bx, y, bz, 0.91, 0.14, 0.93);
    }
  }
  for (let i = 0; i < 95; i++) {
    const a = rnd() * tau;
    const x = Math.cos(a) * 22.7,
      z = Math.sin(a) * 17 - 2;
    if (z > 10 || (Math.abs(x) > 19 && z > 6)) continue;
    G(pick([0x967763, 0xa68971, 0x737d75]), x, -0.23, z, 0.38 + rnd(), 0.57 + rnd(), 0.77 + rnd());
  }
  land.finish();
  return { motion, hands, routes, shore, moorings, kit, glow };
}
