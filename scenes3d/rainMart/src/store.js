import * as T from 'three';
export function convenience(scene, k, sign) {
  const { batch, lit, halo, rand, pi } = k;
  const store = batch('Starfall • 24h'),
    { box: B, cyl: C, beam: R } = store;
  const beam = 0x124854,
    trim = 0xcba577,
    green = 0x118b70,
    wood = 0x924628,
    cream = 0xffdd9e,
    steel = 0x343443;
  const products = [0xcf2529, 0xee8927, 0xffcf35, 0x67b641, 0x0a94a5, 0xfcdaa4, 0xc14a56, 0xe3f1e0, 0x3584ce];
  const pick = () => products[Math.floor(rand() * products.length)];
  const g = (c, x, y, z, w, h, d) => B(c, x, y, z, w, h, d, 0, 0, 0, lit);
  // The building wraps a corner. Both glazed elevations share a tiled plinth.
  B(0x273742, 0, 0.12, 0, 14, 0.24, 8.6);
  B(cream, 0, 0.254, 0, 13.9, 0.075, 8.54);
  for (let i = 0; i < 14; i++) B(0x966447, i - 6.5, 0.298, 0, 0.014, 0.008, 8.5);
  for (let i = 0; i < 8; i++) B(0x966447, 0, 0.298, i - 3.5, 14, 0.008, 0.014);
  B(cream, 0, 2.4, -4.2, 14, 4.8, 0.21);
  B(cream, -6.94, 2.4, 0, 0.18, 4.8, 8.45);
  B(cream, 0, 4.21, 0, 14.12, 0.25, 8.56);
  for (const y of [4.5, 5.77]) B(beam, 0, y, 0.39, 14.81, 0.19, 9.92);
  B(0x614d43, 0, 5.1, 0.39, 14.59, 1.1, 9.76);
  B(0x2c414c, 0, 6.01, 0, 14.23, 0.38, 8.69);
  for (let j = 0; j < 7; j++) g(0xffefb8, j * 2 - 6, 4.026, 0.25, 0.35, 0.065, 7.67);
  sign(0, 5.14, 5.31, 14.64, 1.14, '星 降 る マ ー ト', '#fff2be', '#007159', 0, 'store');
  sign(7.328, 5.14, 0.39, 9.76, 1.14, '星降るマート', '#fff2be', '#007159', pi / 2, 'store');
  for (const x of [-6.53, -5, -3, -1.45, 1.41, 3.56, 5.45, 6.9]) {
    B(beam, x, 2.27, 4.27, 0.124, 3.93, 0.19);
    B(trim, x - 0.057, 2.27, 4.37, 0.025, 3.93, 0.03);
  }
  for (const z of [-4, -2.1, 0, 2.15, 4.24]) B(beam, 6.92, 2.23, z, 0.149, 4, 0.16);
  for (const y of [0.46, 3.46, 4]) {
    B(beam, 0, y, 4.28, 14, 0.128, 0.16);
    B(beam, 6.9, y, 0.03, 0.138, 0.13, 8.49);
  }
  for (const z of [4.23, -4.16]) {
    B(0x37525a, 6.85, 2.26, z, 0.42, 4.31, 0.44);
    for (let i = 0; i < 19; i++) B(0xa0583b, 6.85, i * 0.21 + 0.397, z, 0.442, 0.185, 0.454);
  }
  const glass = new T.MeshPhysicalMaterial({
    color: 0x69aca3,
    opacity: 0.12,
    transparent: true,
    roughness: 0.23,
    depthWrite: false,
  });
  const pane = (x, y, z, w, h, yaw, parent) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), glass);
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    parent.add(mesh);
  };
  for (const s of [-1, 1]) {
    pane(s * 4.15, 2.28, 4.26, 5.33, 3.87, 0, scene);
    B(wood, s * 4.15, 0.59, 4.27, 5.45, 0.65, 0.21);
    for (let j = 0; j < 3; j++)
      B(j === 1 ? 0xff772a : green, s * 4.15, 1.41 + j * 0.07, 4.41, 5.3, 0.065, 0.032);
  }
  pane(6.93, 2.24, 0, 8.3, 3.84, pi / 2, scene);
  B(wood, 6.88, 0.63, 0, 0.35, 0.79, 8.34);
  const doors = [];
  for (const s of [-1, 1]) {
    const a = batch('Automatic door', s * 0.69, 0.31, 4.441);
    for (const side of [-1, 1]) a.box(beam, 0.64 * side, 1.52, 0, 0.09, 3.08, 0.13);
    for (const y of [0.079, 3.07, 1.14]) a.box(beam, 0, y, 0, 1.35, 0.115, 0.13);
    pane(0, 1.57, 0, 1.3, 3, 0, a.root);
    sign(0, 1.35, 0.069, 1.23, 0.218, '◀  AUTO  ▶', '#126452', '#fff6d2', 0, 'plain', a.root);
    doors.push([a.finish(), s]);
  }
  sign(0, 3.72, 4.49, 2.87, 0.47, 'いらっしゃいませ', '#0b5849', '#fff6d3');
  B(0x285758, 0, 0.325, 4.87, 2.91, 0.069, 0.85);
  sign(-2.14, 2.33, 4.43, 0.96, 1.37, '新発売', '#cf3e27', '#fff7d0', 0, 'poster');
  sign(5.98, 2.37, 4.43, 0.88, 1.24, 'お得！', '#fbeaac', '#c13927', 0, 'poster');
  // Display cases, shelves, cans, jars and hanging aisle tabs.
  function shelf(x, z, len, rows, angle, fridge = false) {
    const unit = batch('Stock', x, 0.31, z, angle);
    const width = len * 0.285;
    unit.box(fridge ? steel : wood, 0, (rows * 0.485) / 2, -0.251, width, rows * 0.485, 0.091);
    for (let j = 0; j < rows; j++) {
      const y = 0.112 + j * 0.485;
      unit.box(fridge ? 0xe9e1bd : trim, 0, y, 0, width, 0.073, 0.61);
      unit.box(0xffdea4, 0, y, 0.32, width, 0.04, 0.03, 0, 0, 0, lit);
      let c = pick();
      for (let i = 0; i < len; i++) {
        if (i % 3 === 0) c = pick();
        const px = (i - (len - 1) * 0.5) * 0.28,
          h = 0.25 + rand() * 0.136;
        if ((i + j) % 4 === 0) {
          unit.cyl(c, px, y + h * 0.5 + 0.04, 0.108, 0.101, h);
          unit.cyl(0xe7cb91, px, y + h + 0.048, 0.108, 0.106, 0.029);
        } else unit.box(c, px, y + h * 0.5 + 0.04, 0.108, 0.225, h, 0.282);
        unit.box(0xfff4cd, px, y + h * 0.61, 0.255, 0.144, 0.059, 0.016);
        if (i % 2 === 1) unit.box(0xffae22, px, y, 0.34, 0.191, 0.052, 0.029);
      }
    }
    if (fridge)
      for (let i = 0; i <= 4; i++) {
        unit.box(steel, (i / 4 - 0.5) * width, rows * 0.25, 0.391, 0.065, rows * 0.52, 0.1);
        unit.box(
          0xc6ffff,
          (i / 4 - 0.5) * width + 0.045,
          rows * 0.25,
          0.391,
          0.028,
          rows * 0.512,
          0.1,
          0,
          0,
          0,
          lit
        );
      }
    unit.finish();
  }
  shelf(0.1, -3.68, 46, 7, 0, true);
  for (const x of [-4.72, -1.39, 2.14, 4.81]) {
    shelf(x, 0.23, 13, 4, pi / 2);
    shelf(x - 0.57, 0.23, 13, 4, -pi / 2);
  }
  shelf(-4.32, 3.51, 15, 4, 0);
  shelf(6.21, -0.27, 23, 4, pi / 2);
  for (const [x, label] of [
    [-4.52, 'お弁当'],
    [-1.32, '飲 料'],
    [2.17, 'お菓子'],
    [4.89, '日用品'],
  ]) {
    sign(x, 3.46, 1.73, 1.79, 0.561, label, '#ee6b30', '#ffffdb');
    for (const s of [-1, 1]) B(steel, x + 0.63 * s, 3.91, 1.71, 0.02, 0.42, 0.025);
  }
  B(0xe88842, 3.68, 0.88, 3.39, 3.85, 1.16, 0.98);
  B(0xffedbc, 3.68, 1.49, 3.39, 4, 0.16, 1.23);
  B(steel, 2.64, 1.84, 3.4, 0.84, 0.62, 0.38);
  g(0x78fce7, 2.64, 1.92, 3.612, 0.65, 0.32, 0.02);
  for (let i = 0; i < 4; i++) B(0xeb9d42, 4.36, 1.56 + i * 0.27, 3.49, 1.26, 0.053, 0.71);
  for (let j = 0; j < 9; j++)
    store.ball(0xffad37, 4 + (j % 3) * 0.36, 1.693 + Math.floor(j / 3) * 0.275, 3.49, 0.171, 0.105, 0.17);
  // Roof plant, ducts and cage.
  for (const x of [-3.5, -0.5, 3]) {
    B(0x4e636b, x, 6.86, -0.62, 2.43, 1.32, 2.29);
    B(0x789197, x, 7.55, -0.62, 2.48, 0.073, 2.33);
    for (let j = 0; j < 10; j++) B(navyTint, x, 6.43 + j * 0.085, 0.534, 2.19, 0.037, 0.055);
    C(steel, x, 7.623, -0.62, 0.89, 0.089);
    for (let j = -5; j < 6; j++) B(0x768086, x, 7.694, -0.62 + j * 0.135, 1.4, 0.035, 0.036);
    B(steel, x, 6.38, -2.8, 0.37, 0.37, 2.8);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 13; j++) B(steel, j * 1.12 - 6.71, 6.6, s * 4.14, 0.049, 1, 0.049);
    for (const y of [6.51, 7.04]) B(steel, 0, y, s * 4.14, 13.56, 0.067, 0.067);
  }
  for (let j = 0; j < 5; j++) {
    const x = -6 + j * 3;
    g(0xffdb99, x, 4.369, 5.01, 2.71, 0.077, 0.313);
    halo(scene, x, 4.22, 5.14, 3, 0xffae4c, 0.27);
  }
  for (const x of [-5, 0, 5]) {
    const light = new T.PointLight(0xffb34f, 15, 10, 1.45);
    light.position.set(x, 3.27, 2.91);
    scene.add(light);
  }
  const front = new T.PointLight(0xffb65d, 13, 9, 1.67);
  front.position.set(4.38, 3.32, 5.31);
  scene.add(front);
  const ambient = new T.PointLight(0xffefd4, 11, 8, 1.3);
  ambient.position.set(0.7, 3.47, -1.91);
  scene.add(ambient);
  store.finish();
  return doors;
}
const navyTint = 0x162c38;
