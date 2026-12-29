'use strict';
function launchModels(scene, kit) {
  const {
    bevel,
    contact,
    cable,
    stone,
    chippedRock,
    group,
    mesh,
    paint,
    lit,
    box,
    cyl,
    ball,
    line,
    ring,
    glow,
    batch,
    texture,
    iron,
    black,
    brass,
    cream,
    rust,
    oak,
    green,
    rope,
    warm,
    white,
    red,
    jade,
  } = kit;
  const T = THREE,
    pi = Math.PI,
    rad = pi / 180;
  const sea = group(scene),
    vessel = group(sea),
    g = group(vessel),
    coast = group(sea);
  const steel = paint(0xc4c9c9, 0.65, 0.23),
    orange = paint(0xe36521),
    rubber = paint(0x161b1c, 0.1, 0.82);
  const rand = Nav.rng(1951);
  function placard(o, x, y, z, width, height, label, litUp = false) {
    const map = texture(512, 128, (c) => {
      c.fillStyle = '#12232a';
      c.fillRect(0, 0, 512, 128);
      c.strokeStyle = '#cab37d';
      c.lineWidth = 6;
      c.strokeRect(6, 6, 500, 116);
      c.font = 'bold 58px monospace';
      c.fillStyle = '#fbe4b9';
      c.textAlign = 'center';
      c.fillText(label, 256, 84);
    });
    mesh(
      o,
      new T.PlaneGeometry(width, height),
      litUp ? new T.MeshBasicMaterial({ map }) : paint(0xffffff, 0.07, 0.52, map),
      x,
      y,
      z,
    );
  }
  // Stone foundation, lantern gallery brackets and salt-stained masonry
  const rockGeo = chippedRock(4);
  for (let i = 0; i < 64; i++) {
    const a = i * 2.4,
      r = 3 + rand() * 5;
    mesh(
      coast,
      rockGeo,
      stone,
      r * Math.sin(a),
      -22,
      -r * Math.cos(a),
      1 + rand() * 2,
      1.5 + rand() * 4,
      2.6,
    ).rotation.z = a;
  }
  for (const [lo, hi, mat] of [
    [-23, -17, stone],
    [-17, -10, cream],
    [-10, -6, rust],
    [-6, -0.46, cream],
  ]) {
    mesh(
      coast,
      new T.CylinderGeometry(2.5 - hi * 0.1, 2.5 - lo * 0.1, hi - lo, 64),
      mat,
      0,
      (hi + lo) / 2,
      0,
    );
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * pi) / 8,
      c = group(coast);
    c.rotation.y = a;
    line(c, iron, 0.12, [0, -2.5, 2.73], [0, -0.44, 4.78]);
    if (i % 4 === 0)
      for (let y of [-4, -12, -15]) {
        const r = 2.5 - y * 0.1;
        box(c, black, 0, y, r, 0.76, 1.37, 0.23);
        box(c, warm, 0, y, r + 0.13, 0.58, 1.18, 0.03);
        box(c, iron, 0, y, r + 0.155, 0.056, 1.2, 0.04);
        box(c, iron, 0, y, r + 0.155, 0.59, 0.059, 0.04);
      }
  }
  for (let y of [-0.43, -0.67, -16.9]) cyl(coast, iron, 0, y, 0, y < -1 ? 4.34 : 5.17, 0.17);
  for (let y of [-6, -10, -14]) ring(coast, cream, 0, y, 0, 2.5 - y * 0.1, 0.065);
  batch(coast);
  const flare = glow(sea, 0, 2.3, 0, 0xffbf66, 26);
  flare.material.depthTest = false;
  // Bow planking, side rails, running lights and mooring cleats.
  for (let i = -9; i <= 9; i++) {
    const len = 4.54 - 0.032 * i * i;
    box(g, oak, i * 0.139, 0.82, 1 - len / 2, 0.138, 0.12, len + 2);
  }
  for (let sign of [-1, 1]) {
    const post = (i, h) => [sign * (1.34 - 0.0209 * i * i), h + i * i * 0.005, -i * 0.58];
    for (let i = 0; i < 8; i++) {
      for (const [y, r, m] of [
        [0.65, 0.22, green],
        [0.88, 0.122, cream],
        [1.42, 0.029, steel],
        [1.16, 0.014, steel],
      ])
        line(g, m, r, post(i, y), post(i + 1, y));
      if (!(i % 2)) line(g, steel, 0.027, post(i, 0.93), post(i, 1.43));
    }
    const x = sign * 0.93;
    cyl(g, black, x, 1.06, -2.83, 0.092, 0.24);
    cyl(g, sign > 0 ? jade : red, x, 1.21, -2.83, 0.08, 0.12);
    cyl(g, black, x, 1.29, -2.83, 0.093, 0.045);
    glow(g, x, 1.24, -2.77, sign > 0 ? 0x6dffe1 : 0xff4d2e, 0.84);
    for (let z of [-2.39, -2.21]) cyl(g, steel, sign * 1.03, 0.95, z, 0.03, 0.15);
    line(g, steel, 0.038, [sign * 1.03, 1, -2.48], [sign * 1.03, 1, -2.12]);
  }
  for (const sign of [-1, 1]) {
    box(g, green, sign * 1.33, 0.69, 1.1, 0.18, 1.1, 2.4);
    line(g, cream, 0.079, [sign * 1.33, 0.96, -0.05], [sign * 1.33, 1.31, 2.4]);
    line(g, steel, 0.026, [sign * 1.33, 1.42, 0], [sign * 1.33, 1.61, 2.4]);
    for (let i = 0; i <= 4; i++)
      line(
        g,
        steel,
        0.016,
        [sign * 1.33, 0.98 + i * 0.084, i * 0.6],
        [sign * 1.33, 1.42 + i * 0.048, i * 0.6],
      );
  }
  line(g, steel, 0.036, [0, 1.74, -4.64], [0, 1.2, -4.64]);
  ball(g, steel, 0, 1.74, -4.64, 0.047);
  for (let i = 0; i < 5; i++) ring(g, rope, -0.49, 0.91 + 0.038 * i, -3.17, 0.23 + i * 0.008, 0.023);
  box(g, green, 0, 0.94, -2.35, 1.12, 0.15, 1.01);
  box(g, oak, 0, 1.03, -2.35, 1, 0.042, 0.9);
  for (let x of [-0.44, 0.44]) box(g, brass, x, 1.06, -2.35, 0.048, 0.02, 0.89);
  const load = group(vessel);
  bevel(load, oak, 0, 1.28, -2.35, 0.9, 0.43, 0.71);
  bevel(load, oak, 0, 1.492, -2.35, 0.916, 0.052, 0.727);
  box(load, black, 0, 1.451, -1.991, 0.9, 0.014, 0.012);
  for (let x of [-0.32, 0.32]) {
    box(load, brass, x, 1.531, -2.35, 0.061, 0.029, 0.748);
    for (let z of [-2.04, -2.67]) ball(load, black, x, 1.55, z, 0.011);
    box(load, iron, x, 1.401, -1.973, 0.071, 0.126, 0.023);
  }
  cable(load, rope, 0.016, [
    [-0.145, 1.524, -2.35],
    [-0.12, 1.556, -2.33],
    [0.12, 1.556, -2.33],
    [0.145, 1.524, -2.35],
  ]);
  for (let x of [-0.32, 0.32]) box(load, brass, x, 1.28, -2.35, 0.054, 0.45, 0.74);
  placard(load, 0, 1.27, -1.98, 0.4, 0.1, 'CAPE 037');
  // Helm, brass instruments and lacquered console
  bevel(g, green, 0, 1.1, -1.19, 2.55, 0.78, 0.46, 0.058);
  for (let x of [-0.55, 0.55]) {
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4 + pi / 8;
      const sx = x + 0.171 * Math.cos(a),
        sy = 1.237 + 0.171 * Math.sin(a);
      cyl(g, steel, sx, sy, -0.941, 0.011, 0.043).rotation.x = pi / 2;
      box(g, black, sx, sy, -0.918, 0.012, 0.002, 0.003).rotation.z = a;
    }
    ring(g, steel, x, 1.237, -0.928, 0.156, 0.009).rotation.x = 0;
    ring(g, brass, x, 1.237, -0.923, 0.177, 0.004).rotation.x = 0;
  }
  for (let x of [-0.33, 0.33]) {
    box(g, brass, x, 1.203, -0.952, 0.009, 0.41, 0.022);
    for (let y of [1.05, 1.361]) ball(g, steel, x, y, -0.94, 0.012);
  }
  // Engine telegraph, compass binnacle and red safety tether.
  bevel(g, black, 1.09, 1.157, -0.87, 0.175, 0.368, 0.206, 0.032);
  ring(g, brass, 1.09, 1.258, -0.75, 0.056, 0.01).rotation.x = 0;
  const throttle = group(vessel, 1.09, 1.22, -0.754);
  line(throttle, steel, 0.021, [0, 0, 0], [0, 0.243, 0.135]);
  cyl(throttle, rust, 0, 0.243, 0.135, 0.052, 0.183).rotation.z = pi / 2;
  for (let x of [-0.092, 0.092]) cyl(throttle, brass, x, 0.243, 0.135, 0.055, 0.009).rotation.z = pi / 2;
  cable(g, rust, 0.009, [
    [0.978, 1.092, -0.883],
    [0.91, 0.94, -0.738],
    [0.8, 1.04, -0.721],
    [0.8, 1.13, -0.941],
  ]);
  cyl(g, brass, -0.755, 1.542, -1.15, 0.109, 0.048);
  cyl(g, black, -0.755, 1.581, -1.15, 0.093, 0.049);
  const card = group(vessel, -0.755, 1.605, -1.15);
  for (let i = 0; i < 24; i++) {
    const mark = group(card);
    mark.rotation.y = (i * pi) / 12;
    box(mark, i === 0 ? red : warm, 0, 0, -0.085, 0.004, 0.025, i % 3 ? 0.006 : 0.014);
  }
  batch(card);
  const dome = mesh(
    g,
    new T.SphereGeometry(0.094, 32, 16, 0, 2 * pi, 0, pi * 0.5),
    new T.MeshPhysicalMaterial({
      transparent: true,
      opacity: 0.27,
      metalness: 0.3,
      color: 0x93c3ce,
      roughness: 0.16,
      depthWrite: false,
    }),
    -0.755,
    1.58,
    -1.15,
  );
  dome.castShadow = false;
  contact(g, -0.755, 1.527, -1.15, 0.55, 0.44);
  ring(g, brass, -0.755, 1.584, -1.15, 0.098, 0.006);
  bevel(g, oak, 0, 1.49, -1.18, 2.59, 0.068, 0.48, 0.023);
  for (let y of [1.473, 1.498]) box(g, brass, 0, y, -0.939, 2.52, 0.003, 0.003);
  for (let x of [-1.215, 1.215]) for (let y of [1.377, 1.049]) ball(g, brass, x, y, -0.953, 0.015);
  placard(g, 0, 1.346, -0.937, 0.37, 0.071, 'NORTH CAPE');
  box(g, brass, 0, 1.44, -0.945, 2.52, 0.014, 0.014);
  for (let i = -7; i <= 7; i++) ball(g, steel, i * 0.171, 1.414, -0.946, 0.009);
  for (let x of [-1.16, 1.16]) {
    line(g, steel, 0.032, [x, 1.36, -1.09], [x * 0.89, 3.1, -1.71]);
    cyl(g, black, x, 1.51, -1.09, 0.074, 0.08);
  }
  line(g, steel, 0.046, [-1.05, 3.1, -1.71], [1.05, 3.1, -1.71]);
  // The two wiper arms rotate in the plane of the sloped windscreen.
  const windscreen = group(vessel, 0, 1.5, -1.173);
  windscreen.rotation.x = -0.32;
  const arms = [];
  const rainPane = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { time: { value: 0 }, sweep: { value: 0 } },
    vertexShader:
      'varying vec2 pane; void main(){pane=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
       varying vec2 pane;
       uniform float time,sweep;
       float hash(vec2 k){return fract(sin(dot(k,vec2(12.9898,78.233)))*43758.5453);}
       void main(){
         vec2 v=pane*vec2(31.,24.);
         float drift=hash(vec2(floor(v.x),3.));
         v.y+=time*(.1+4.*pow(drift,6.));
         vec2 cell=floor(v);
         vec2 q=fract(v)-.24-.52*vec2(hash(cell),hash(cell+1.5));
         q.y*=1.-.43*drift;
         float r=length(q)/(0.05+.14*hash(cell+.2));
         vec2 w=vec2(.97-abs(pane.x),pane.y+.79);
         float angle=atan(w.y,w.x);
         float clean=step(.2,length(w))*step(length(w),.86)*step(0.,angle)*step(angle,sweep);
         float drop=(1.-smoothstep(.72,1.,r))*(1.-clean*.95);
         float edge=smoothstep(.43,1.,r);
         gl_FragColor=vec4(mix(vec3(.11,.17,.2),vec3(.87,.94,1.),edge),.035+drop*(.12+.33*edge));
       }`,
  });
  const pane = mesh(windscreen, new T.PlaneGeometry(2.15, 1.66), rainPane, 0, 0.83, 0);
  pane.castShadow = false;
  pane.receiveShadow = false;
  for (let x of [-1, 1]) {
    line(g, iron, 0.016, [x * 1.14, 1.54, -1.15], [x * 1.03, 3.07, -1.68]);
    const arm = group(windscreen, x * 0.97, 0.04, 0.02);
    line(arm, black, 0.013, [0, 0, 0], [-x * 0.54, 0.01, 0]);
    line(arm, rubber, 0.019, [-x * 0.2, 0.028, 0], [-x * 0.86, 0.028, 0]);
    ball(arm, steel, 0, 0, 0, 0.035);
    arms.push({ arm, x });
    for (let i = 0; i < 4; i++)
      ball(g, brass, x * (1.16 - i * 0.054), 1.53 + i * 0.512, -1.06 - i * 0.193, 0.036);
  }
  const light = new T.PointLight(0xffbf79, 0.75, 2.7);
  light.position.set(0.41, 1.88, -0.49);
  vessel.add(light);
  function gauge(x, text, scale) {
    const y = 1.237,
      z = -0.918;
    const map = texture(512, 512, (c) => {
      c.translate(256, 256);
      c.fillStyle = '#142023';
      c.fillRect(-256, -256, 512, 512);
      c.textAlign = 'center';
      c.fillStyle = '#dbbf89';
      c.font = 'bold 37px monospace';
      c.fillText(text, 0, 134);
      for (let i = 0; i <= 40; i++) {
        const a = (i - 20) * 0.115;
        c.save();
        c.rotate(a);
        c.fillStyle = i > 32 ? '#fa7738' : '#ffeac3';
        c.fillRect(-3, -230, 6, i % 5 ? 21 : 43);
        c.restore();
        if (i % 5 === 0) {
          c.font = 'bold 34px monospace';
          c.fillText(String((i * scale) / 40), 154 * Math.sin(a), -154 * Math.cos(a) + 12);
        }
      }
    });
    cyl(g, black, x, y, z, 0.158, 0.082).rotation.x = pi / 2;
    ring(g, brass, x, y, z + 0.052, 0.144, 0.012).rotation.x = 0;
    mesh(g, new T.CircleGeometry(0.139, 48), new T.MeshBasicMaterial({ map }), x, y, z + 0.047);
    const needle = group(vessel, x, y, z + 0.054);
    box(needle, red, 0, 0.045, 0, 0.006, 0.143, 0.004);
    ball(needle, brass, 0, 0, 0.005, 0.014);
    return needle;
  }
  const speed = gauge(-0.55, 'KNOTS', 24),
    rpm = gauge(0.55, 'RPM', 4000);
  placard(g, 0.879, 1.28, -0.949, 0.244, 0.061, 'SAR  037', true);
  for (let i = 0; i < 4; i++) {
    const x = 0.79 + i * 0.063;
    cyl(g, brass, x, 1.18, -0.936, 0.019, 0.029).rotation.x = pi / 2;
    line(g, steel, 0.009, [x, 1.18, -0.925], [x, 1.21, -0.894]);
  }
  for (let i = 0; i < 10; i++) box(g, black, -1.05 + i * 0.027, 1.238, -0.949, 0.013, 0.164, 0.032);
  batch(g);
  const wheel = group(vessel, 0, 1.117, -0.705);
  wheel.rotation.x = -0.41;
  ring(wheel, oak, 0, 0, 0, 0.32, 0.032).rotation.x = 0;
  ring(wheel, brass, 0, 0, 0, 0.32, 0.009).rotation.x = 0;
  for (let j = 0; j < 6; j++) {
    const a = (j * pi) / 3;
    line(wheel, brass, 0.018, [0, 0, 0], [0.33 * Math.cos(a), 0.33 * Math.sin(a), 0]);
  }
  cyl(wheel, black, 0, 0, 0, 0.08, 0.113).rotation.x = pi / 2;
  ball(wheel, brass, 0, 0, 0.063, 0.051);
  // Paired channel buoys, salvage raft and pier
  const marks = Array.from({ length: 6 }, () => {
    const gate = group(sea);
    const lights = [];
    for (let sign of [-1, 1]) {
      const p = group(gate, sign * 8, 0, 0),
        m = sign < 0 ? rust : green;
      cyl(p, m, 0, 0.2, 0, 0.86, 0.91);
      cyl(p, cream, 0, 0.53, 0, 0.88, 0.15);
      for (let i = 0; i < 4; i++)
        line(
          p,
          m,
          0.059,
          [Math.sin((i * pi) / 2) * 0.56, 0.6, Math.cos((i * pi) / 2) * 0.56],
          [0, 2.24, 0],
        );
      cyl(p, iron, 0, 2.18, 0, 0.34, 0.16);
      cyl(p, sign < 0 ? red : jade, 0, 2.44, 0, 0.18, 0.42);
      lights.push(glow(p, 0, 2.45, 0, sign < 0 ? 0xff421c : 0x16ffb2, 6));
      batch(p);
    }
    return { gate, lights };
  });
  const rocks = Array.from({ length: 16 }, () => {
    const g = group(sea);
    for (let i = 0; i < 6; i++)
      mesh(
        g,
        rockGeo,
        stone,
        rand() - 0.5,
        -0.14,
        rand() - 0.5,
        0.59,
        0.55 + rand() * 0.34,
        0.53,
      ).rotation.z = rand();
    batch(g);
    return g;
  });
  const raft = group(sea);
  box(raft, oak, 0, 0.38, 0, 2.8, 0.53, 2.6);
  for (let sign of [-1, 1])
    line(raft, orange, 0.4, [sign * 1.36, 0.41, -1.75], [sign * 1.36, 0.41, 1.75]);
  box(raft, oak, 0, 0.96, 0, 1.28, 0.77, 1.08);
  for (let x of [-0.4, 0.4]) box(raft, brass, x, 0.96, 0, 0.068, 0.79, 1.12);
  cyl(raft, iron, -1, 1.78, 0, 0.056, 3.1);
  box(raft, orange, -0.25, 2.72, 0, 1.51, 0.72, 0.05);
  ball(raft, warm, -1, 3.39, 0, 0.18);
  const pulse = glow(raft, -1, 3.56, 0, 0xffa32e, 10);
  const pier = group(sea);
  box(pier, oak, 0, 0.85, 0, 4, 0.4, 5);
  for (let x of [-1.9, 1.9])
    for (let z of [-2.4, 2.4]) {
      cyl(pier, oak, x, 0.48, z, 0.22, 4.7);
      cyl(pier, white, x, 2.68, z, 0.226, 0.4);
      glow(pier, x, 2.97, z, 0xffcb70, 5);
    }
  for (let j = -7; j <= 7; j++) {
    box(pier, oak, 0, 1.086, j * 0.324, 4.06, 0.072, 0.302);
    for (const x of [-1.67, 1.67]) cyl(pier, iron, x, 1.126, j * 0.324, 0.03, 0.018);
  }
  for (const x of [-1.9, 1.9]) {
    for (const y of [1.42, 2.16])
      cable(pier, rope, 0.037, [
        [x, y, -2.4],
        [x, y - 0.18, 0],
        [x, y, 2.4],
      ]);
    ring(pier, rubber, x * 0.58, 0.64, -2.61, 0.46, 0.144).rotation.x = 0;
    for (const z of [-2.4, 2.4])
      for (let j = 0; j < 4; j++) ring(pier, rope, x, 1.38 + j * 0.061, z, 0.243, 0.039);
  }
  const sign = group(pier, 0, 0.875, -2.52);
  sign.rotation.y = pi;
  placard(sign, 0, 0, 0, 1.59, 0.324, 'NORTH CAPE');
  batch(pier);
  for (const root of [pier, raft, coast, ...rocks, ...marks.map((m) => m.gate)])
    root.traverse((o) => {
      if (o.isMesh) o.layers.enable(1);
    });
  function setup(m) {
    pier.position.set(m.dock.x * 0.66, -22, m.dock.z * 0.66);
    pier.rotation.y = -m.yaw * rad;
    raft.position.set(m.wreck.x, -22, m.wreck.z);
    raft.rotation.y = -m.yaw * rad;
    marks.forEach(({ gate }, i) => {
      const a = m.course[i],
        b = m.course[i - 1] || m.dock;
      gate.visible = !!a;
      if (!a) return;
      gate.position.set(a.x, -22, a.z);
      gate.rotation.y = -Math.atan2(a.x - b.x, b.z - a.z);
    });
    rocks.forEach((o, i) => {
      const p = m.rocks[i];
      o.visible = !!p;
      if (p) {
        o.position.set(p.x, -22, p.z);
        o.scale.setScalar(p.r);
      }
    });
  }
  let current = null;
  sea.visible = false;
  function render(p, camera, t, swell, still) {
    sea.visible = !!p;
    if (!p) return;
    const m = Pilot.missions[p.i];
    pane.visible = swell > 1.2;
    const sweep = 0.025 + (pane.visible && !still ? 0.74 * (1 - Math.cos(t * 2.7)) : 0);
    for (const { arm, x } of arms) arm.rotation.z = -x * sweep;
    rainPane.uniforms.time.value = t;
    rainPane.uniforms.sweep.value = sweep;
    if (current !== m) {
      setup(m);
      current = m;
    }
    const wave = (x, z) =>
      swell *
      (0.28 * Math.sin(0.19 * x + 0.24 * z + t * 1.28) +
        0.14 * Math.sin(-0.44 * x + 0.2 * z + t * 1.53) +
        0.09 * Math.sin(z * 0.82 - t * 2));
    const a = p.yaw * rad;
    vessel.position.set(p.x, -22 + wave(p.x, p.z) * 0.78, p.z);
    vessel.rotation.set(
      still ? 0 : 0.012 * Math.sin(t * 1.3) + p.speed * 0.0017,
      -a,
      still ? 0 : 0.015 * Math.cos(t * 1.62) - p.turn * p.speed * 0.006,
      'YXZ',
    );
    speed.rotation.z = 2.3 - (4.6 * Math.abs(p.speed) * 1.944) / 24;
    rpm.rotation.z = 2.3 - 4.6 * (0.16 + 0.078 * Math.abs(p.speed));
    wheel.rotation.z = -p.turn * 1.31;
    throttle.rotation.x = -0.071 * p.speed;
    card.rotation.y = a;
    camera.position.set(0, 2.045, 0.48).applyQuaternion(vessel.quaternion).add(vessel.position);
    camera.rotation.set(p.pitch * rad, -p.look * rad, 0, 'YXZ');
    camera.quaternion.premultiply(vessel.quaternion);
    flare.material.opacity = 0.42 + 0.49 * Math.pow(Math.max(0, Math.sin(t * 1.13)), 10);
    load.visible = p.cargo;
    raft.visible = !p.cargo;
    raft.position.y = -22 + wave(m.wreck.x, m.wreck.z);
    raft.rotation.z = 0.061 * Math.sin(t * 1.4);
    pulse.material.opacity = 0.6 + 0.4 * Math.cos(t * 5);
    marks.forEach(({ gate, lights }, i) => {
      gate.position.y = -22 + wave(gate.position.x, gate.position.z) * 0.5;
      gate.rotation.z = 0.045 * Math.sin(t + i);
      for (const l of lights)
        l.material.opacity = i === p.checkpoint ? 0.84 + 0.4 * Math.sin(t * 6) : 0.12;
    });
  }
  return render;
}
