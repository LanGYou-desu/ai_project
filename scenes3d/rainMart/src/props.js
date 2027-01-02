import * as T from 'three';
export function street(Tools, scene, sign) {
  const { batch, pi, lit, rand, halo } = Tools,
    prop = batch('Umbrellas, curb and services');
  const { box: B, beam: L, cyl: C, gem: G, ball: S } = prop;
  const navy = 0x163143,
    cream = 0xffdea3,
    red = 0xe93c32,
    teal = 0x214f51,
    steel = 0x485663,
    wood = 0xa86437;
  const glow = (c, x, y, z, w, h, d) => B(c, x, y, z, w, h, d, 0, 0, 0, lit);
  for (let i = 0; i < 25; i++) {
    B(0x4b5962, i - 12, 0.109, 5.16, 0.974, 0.22, 1.93);
    B(0x9a9a88, i - 12, 0.096, 6.235, 0.984, 0.192, 0.245);
    if (i % 4 !== 0) B(0xd29723, i - 12, 0.231, 5.8, 0.988, 0.012, 0.279);
  }
  for (let i = 0; i < 10; i++) B(0x64747b, 8.24, 0.112, i - 4.47, 2.24, 0.224, 0.985);
  // Vending machine, individually labelled cans and the collection flap.
  const vending = batch('Soda', -5.91, 0.223, 5.014);
  const v = vending.box;
  v(red, 0, 1.52, 0, 1.74, 3.04, 1.099);
  v(navy, 0, 2.026, 0.552, 1.59, 1.67, 0.127);
  v(0xc7f3f9, 0, 2.01, 0.626, 1.46, 1.52, 0.034, 0, 0, 0, lit);
  const colors = [0x2989cd, 0xff9c26, red, 0x2bae7b, 0xffba91, 0xf53655, 0x407abb];
  for (let i = 0; i < 3; i++) {
    const y = 1.464 + i * 0.498;
    v(steel, 0, y - 0.132, 0.699, 1.51, 0.114, 0.25);
    for (let j = 0; j < 7; j++) {
      const x = (j - 3) * 0.199,
        tint = colors[(j + i * 2) % 7];
      vending.cyl(tint, x, y + 0.043, 0.73, 0.083, 0.234, lit);
      vending.cyl(cream, x, y + 0.043, 0.73, 0.086, 0.063, lit);
      vending.cyl(navy, x, y + 0.17, 0.73, 0.076, 0.026);
      v(0x3bfbff, x, y - 0.16, 0.839, 0.123, 0.033, 0.023, 0, 0, 0, lit);
    }
  }
  v(navy, 0.43, 0.925, 0.61, 0.508, 0.52, 0.21);
  v(0x76ffc2, 0.43, 0.994, 0.728, 0.26, 0.093, 0.03, 0, 0, 0, lit);
  v(navy, 0, 0.386, 0.567, 1.27, 0.41, 0.142);
  v(0x4d6976, 0, 0.432, 0.659, 1.14, 0.201, 0.063);
  sign(-0.38, 0.918, 0.617, 0.74, 0.279, 'つめたい', '#f4f7f2', '#133786', 0, 'plain', vending.root);
  sign(0.881, 1.71, 0, 0.95, 2.34, 'ラムネ', '#d82525', '#fffce9', pi / 2, 'vertical', vending.root);
  vending.finish();
  B(steel, -5.91, 0.416, 5.82, 1.34, 0.06, 0.58);
  B(navy, -5.91, 0.466, 6.095, 1.34, 0.12, 0.035);
  const can = batch('Drink', -5.91, 0.549, 5.842);
  can.root.rotation.z = pi / 2;
  can.cyl(0x62d7ed, 0, 0, 0, 0.137, 0.432, lit);
  can.cyl(red, 0, 0, 0, 0.14, 0.139, lit);
  can.cyl(cream, 0, 0.22, 0, 0.135, 0.033);
  const soda = can.finish();
  soda.visible = false;
  halo(scene, -5.9, 2.15, 5.981, 3.5, 0xb1faff, 0.24);
  for (const x of [2.12, 4.62]) {
    B(navy, x, 0.58, 5.12, 0.14, 0.74, 0.77);
    B(navy, x, 0.984, 4.79, 0.139, 1.45, 0.133);
  }
  for (let j = 0; j < 4; j++) B(wood, 3.37, 0.946, 4.88 + j * 0.198, 3, 0.123, 0.187);
  for (let j = 0; j < 3; j++) B(wood, 3.37, 1.237 + j * 0.216, 4.782, 3.04, 0.181, 0.112);
  const cat = batch('Mikan', 3.87, 1.014, 5.27, 0.49);
  const fur = 0xff9a40;
  cat.ball(fur, 0, 0.339, 0, 0.319, 0.416, 0.32);
  cat.ball(cream, 0, 0.33, 0.154, 0.244, 0.329, 0.211);
  cat.ball(fur, 0, 0.794, 0.06, 0.397, 0.339, 0.358);
  cat.cyl(red, 0, 0.548, 0.08, 0.291, 0.077);
  cat.ball(0xffda5c, 0, 0.517, 0.381, 0.062, 0.065, 0.051);
  for (const s of [-1, 1]) {
    cat.cyl(fur, s * 0.232, 1.071, 0.048, 0.158, 0.298, undefined, 0.03, -s * 0.22, 0, 5);
    cat.cyl(0xff8870, s * 0.232, 1.093, 0.118, 0.105, 0.22, undefined, 0.02, -s * 0.22, 0, 4);
    cat.ball(cream, s * 0.089, 0.716, 0.361, 0.128, 0.096, 0.061);
    cat.ball(cream, s * 0.161, 0.098, 0.206, 0.132, 0.098, 0.17);
    for (let j = -1; j < 2; j++)
      cat.beam(0xfff4cb, [s * 0.13, 0.711, 0.38], [s * 0.449, 0.69 + 0.066 * j, 0.355], 0.011);
    cat.ball(0xfa6543, s * 0.299, 0.728, 0.265, 0.059, 0.041, 0.032);
  }
  for (let j = -1; j <= 1; j++) cat.box(0x854622, j * 0.107, 1.003, 0.279, 0.047, 0.156, 0.049, 0, 0, -0.45);
  cat.ball(0x69312b, 0, 0.76, 0.427, 0.048, 0.034, 0.026);
  const eyes = batch('Blink', 0, 0.826, 0.371, 0, cat.root);
  for (const s of [-1, 1]) {
    eyes.ball(0x291d2b, 0.163 * s, 0, 0, 0.047, 0.062, 0.037);
    eyes.ball(0xffffff, 0.163 * s + 0.008, 0.024, 0.031, 0.015, 0.015, 0.008, 0, 0, 0, lit);
  }
  const eyelids = eyes.finish();
  const tail = batch('Cat tail', 0.19, 0.142, -0.071, 0, cat.root);
  tail.beam(fur, [0, 0, 0], [0.55, 0.032, 0.087], 0.141);
  tail.beam(fur, [0.54, 0.032, 0.087], [0.714, 0.227, 0.108], 0.135);
  tail.ball(cream, 0.722, 0.225, 0.108, 0.081, 0.096, 0.092);
  tail.finish();
  cat.finish();
  // Umbrellas left by the entrance.
  for (let i = 0; i < 5; i++) {
    const x = -3.61 + i * 0.31,
      shade = [red, teal, cream, navy, 0xea7a21][i];
    C(shade, x, 0.897, 5.19, 0.032, 1.05, undefined, 4);
    C(steel, x, 1.54, 5.19, 0.019, 0.345);
    for (let j = 0; j < 7; j++) {
      const p = (n) => [x + 0.072 * Math.cos((n * pi) / 7), 1.69 + 0.082 * Math.sin((n * pi) / 7), 5.19];
      L(shade, p(j), p(j + 1), 0.043);
    }
  }
  for (let i = 0; i < 10; i++) B(steel, -3.766 + i * 0.173, 0.731, 5.39, 0.037, 0.86, 0.043);
  B(steel, -2.981, 1.12, 5.39, 1.71, 0.062, 0.062);
  // Freestanding lightbox, mailbox and curb posts.
  C(navy, 8.52, 4.22, 3.5, 0.151, 8.44);
  B(teal, 8.52, 7.87, 3.53, 2.71, 2.95, 0.39);
  sign(8.52, 8.29, 3.742, 2.49, 1.94, '★', '#087262', '#ffed99');
  sign(8.52, 6.91, 3.743, 2.51, 0.72, 'OPEN  24H', '#ffedc4', '#b92b32');
  B(red, 8.27, 1.41, 5.471, 0.91, 1.24, 0.79);
  C(navy, 8.27, 0.634, 5.47, 0.15, 0.83);
  sign(8.27, 1.411, 5.879, 0.664, 0.68, '〒', '#c21b22', '#fff6de');
  B(navy, 8.27, 1.852, 5.89, 0.59, 0.092, 0.05);
  for (let i = -2; i <= 2; i++)
    if (i) {
      const x = i === -2 ? -7.15 : i * 3.05;
      C(0xe8791a, x, 0.678, 6.226, 0.115, 1.08);
      C(cream, x, 1.12, 6.226, 0.119, 0.153, lit);
    }
  // A small red scooter at the left of the awning.
  const bike = batch('Courier', -8.27, 0.014, 6.97, 0.44);
  for (const end of [-1, 1]) {
    const x = end * 1.09;
    bike.cyl(navy, x, 0.46, 0, 0.463, 0.29, undefined, 1, 0, pi / 2);
    bike.cyl(0x8b998e, x, 0.46, 0, 0.317, 0.313, undefined, 1, 0, pi / 2);
    bike.cyl(navy, x, 0.46, 0, 0.138, 0.338, undefined, 1, 0, pi / 2);
  }
  bike.ball(red, -0.69, 0.897, 0, 0.914, 0.421, 0.44);
  bike.box(navy, -0.47, 1.26, 0, 1.46, 0.18, 0.75);
  bike.beam(0xff3a24, [-0.61, 0.518, 0], [0.619, 0.537, 0], 0.264);
  bike.beam(red, [0.59, 0.48, 0], [1, 1.57, 0], 0.43);
  bike.beam(navy, [0.846, 1.32, 0], [1.09, 0.46, 0], 0.098);
  bike.box(navy, 0.977, 1.643, 0, 0.14, 0.16, 1.33);
  bike.cyl(0xffdb79, 1.18, 1.518, 0, 0.215, 0.28, lit, 1, pi / 2);
  bike.box(0xf89d22, -1.21, 1.739, 0, 0.844, 0.809, 0.863);
  bike.finish();
  prop.finish();
  return (t, pet, drink) => {
    eyelids.scale.y = pet ? 0.12 : t % 4.7 < 0.17 ? 0.08 : 1;
    tail.root.rotation.y = 0.47 * Math.sin(t * (pet ? 9 : 2.1));
    cat.root.rotation.z = pet ? 0.1 * Math.sin(t * 6) : 0;
    soda.visible = drink >= 0 && drink < 4;
    soda.position.y = 0.59 + 0.048 * Math.exp(-drink * 4) * Math.abs(Math.sin(12 * drink));
    soda.position.z = 5.61 + Math.min(0.31, drink * 0.57);
    soda.rotation.x = Math.min(0.55, drink) * 4.1;
  };
}
