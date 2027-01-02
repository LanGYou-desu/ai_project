'use strict';
// Local +X points forward. Wheels and joints keep independent pivots.
function buildRide(T, tools, parent, v) {
  const { kit, glow, glass } = tools,
    car = kit(parent, v.type);
  const { box: B, bar: L, cyl: C } = car;
  const length = v.def.h * 0.292,
    width = v.def.w * 0.274,
    w = width / 2,
    l = length / 2;
  const ink = 0x111323,
    metal = 0x8a9cac,
    red = 0xff1343,
    white = 0xffe5b3;
  const bike = v.type === 'bike',
    sport = ['sports', 'muscle'].includes(v.type);
  const bus = v.type === 'bus',
    truck = v.type === 'truck',
    pickup = v.type === 'pickup';
  const tall = bus || truck || v.type === 'van' || v.type === 'suv';
  const body = v.wrecked ? 0x201928 : v.type === 'taxi' ? 0xffb932 : v.type === 'police' ? 0xe9ecf1 : v.color;
  const radius = bike ? 1.67 : tall ? 2.23 : 1.79;
  const wheels = [];
  for (const side of bike ? [0] : [-1, 1])
    for (const axle of [-1, 1]) {
      const wheel = kit(car.node, 'Wheel', axle * l * 0.673, radius, side * (w - 0.59));
      wheel.cyl(ink, 0, 0, 0, radius, 1.29, radius, 20, Math.PI / 2);
      for (const s of bike ? [-1, 1] : [side]) {
        wheel.cyl(metal, 0, 0, s * 0.652, radius * 0.73, 0.083, radius * 0.73, 16, Math.PI / 2);
        wheel.cyl(ink, 0, 0, s * 0.705, radius * 0.595, 0.086, radius * 0.595, 16, Math.PI / 2);
        for (let j = 0; j < 5; j++) {
          const a = j * Math.PI * 0.4;
          wheel.box(
            0xc8c4b9,
            Math.cos(a) * 0.29 * radius,
            Math.sin(a) * 0.29 * radius,
            s * 0.781,
            radius * 0.71,
            0.205,
            0.09,
            0,
            0,
            a + 0.15
          );
        }
      }
      wheels.push(wheel.finish());
    }
  if (bike) {
    B(ink, -0.87, 2.77, 0, l * 1.38, 0.67, 1.51);
    car.round(body, 1.41, 3.52, 0, 2.22, 1.13, 0.99);
    for (const s of [-1, 1]) {
      L(metal, [3, 4.48, 0.52 * s], [l * 0.68, 1.56, 0.52 * s], 0.31);
      L(ink, [-l * 0.68, 1.6, 0.52 * s], [0, 2.73, 0.52 * s], 0.35);
    }
    B(white, 3.54, 3.97, 0, 0.49, 0.84, 1.17, 0, 0, 0, glow);
    B(red, -l * 0.79, 2.85, 0, 0.43, 0.52, 1.15, 0, 0, 0, glow);
  } else {
    const deck = sport ? 4.18 : tall ? 5.9 : 4.83,
      roof = bus ? 13.8 : truck ? 10.25 : tall ? 9.23 : sport ? 6.31 : 7.18;
    B(ink, 0, 1.8, 0, length * 0.99, 1.13, width * 0.86);
    // Cross sections follow the sill, flared arches, shoulder and bonnet.
    // Use a cache per paint + model. Faceted normals keep the highlights crisp.
    const shells = (tools.shells ??= new Map()),
      key = v.type + '-' + body;
    if (!shells.has(key)) {
      const ribs = [],
        vertices = [],
        tints = [];
      const paint = new T.Color(body);
      const profile = [
        [-0.99, 0.83, -0.33],
        [-0.89, 0.94, 0.04],
        [-0.68, 0.99, 0.15],
        [-0.43, 0.94, 0],
        [0.38, 0.94, 0],
        [0.68, 0.976, 0.065],
        [0.93, 0.889, -0.39],
        [0.99, 0.82, -0.63],
      ];
      for (const [u, r, drop] of profile) {
        const top = deck + drop,
          edge = w * r;
        ribs.push([
          [u * l, 1.29, -edge * 0.879],
          [u * l, 1.99, -edge],
          [u * l, top - 0.48, -edge],
          [u * l, top, -edge * 0.854],
          [u * l, top, edge * 0.854],
          [u * l, top - 0.48, edge],
          [u * l, 1.99, edge],
          [u * l, 1.29, edge * 0.879],
        ]);
      }
      const tri = (a, b, c, f) => {
        vertices.push(...a, ...b, ...c);
        for (let k = 0; k < 3; k++) tints.push(paint.r * f, paint.g * f, paint.b * f);
      };
      for (let j = 1; j < ribs.length; j++)
        for (let i = 0; i < 8; i++) {
          const n = (i + 1) % 8,
            a = ribs[j - 1],
            b = ribs[j],
            f = [0.41, 0.79, 1.1, 1, 1.1, 0.79, 0.41, 0.2][i];
          tri(a[i], a[n], b[i], f);
          tri(a[n], b[n], b[i], f);
        }
      for (let i = 1; i < 7; i++) {
        tri(ribs[0][0], ribs[0][i + 1], ribs[0][i], 0.87);
        const last = ribs[ribs.length - 1];
        tri(last[0], last[i], last[i + 1], 0.87);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3));
      geo.computeVertexNormals();
      shells.set(key, geo);
      tools.bodyPaint ??= new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    }
    car.node.add(new T.Mesh(shells.get(key), tools.bodyPaint));
    for (const e of [-1, 1]) {
      for (const axle of [-1, 1]) {
        const hoop = (a) => [
          l * axle * 0.673 + Math.cos(a) * (radius + 0.14),
          radius + Math.sin(a) * (radius + 0.14),
          e * (w + 0.021),
        ];
        for (let j = 0; j < 9; j++) L(ink, hoop((j * Math.PI) / 9), hoop(((j + 1) * Math.PI) / 9), 0.173);
      }
      B(ink, 0, 1.68, e * w * 0.935, l * 0.99, 0.39, 0.32);
      B(metal, 0, 1.59, e * w * 0.961, l * 0.98, 0.098, 0.14);
      L(body, [-l * 0.98, 2.89, e * w * 0.823], [-l * 0.87, 2.95, e * w * 0.97], 0.37);
      B(ink, -l * 0.989, 1.45, e * w * 0.63, 0.43, 0.5, w * 0.27);
      B(white, -l * 0.99, deck - 0.73, e * w * 0.34, 0.23, 0.42, w * 0.079, 0, 0, 0, glow);
    }
    const start = l * (pickup || truck ? 0.04 : bus || v.type === 'van' ? -0.94 : -0.54);
    const end = l * (truck || bus ? 0.91 : sport ? 0.42 : 0.48);
    const tilt = bus ? 0.25 : Math.min(2.96, (end - start) * 0.26);
    const mid = (end + start) / 2;
    const roofW = w * 0.778;
    B(
      0x182741,
      mid,
      (deck + roof) / 2,
      0,
      end - start - tilt * 1.66,
      roof - deck,
      width * 0.806,
      0,
      0,
      0,
      glass
    );
    B(body, mid, roof, 0, end - start - tilt * 1.55, 0.35, width * 0.803);
    for (const side of [-1, 1]) {
      const a = side < 0 ? start : end;
      const h = roof - deck;
      B(
        0x243b53,
        a - side * tilt * 0.5,
        deck + h * 0.5,
        0,
        0.32,
        Math.hypot(h, tilt),
        width * 0.804,
        0,
        0,
        side * Math.atan2(tilt, h),
        glass
      );
      for (const r of [-1, 1]) L(body, [a, deck, r * w * 0.423 * 2], [a - side * tilt, roof, r * roofW], 0.34);
      B(ink, mid, (deck + roof) * 0.5, side * w * 0.814, 0.41, h, 0.21);
      B(ink, 0, 2.36, side * w * 0.471 * 2, length * 0.944, 0.52, 0.16);
      B(body, end - 1, deck + 0.53, side * w, 0.92, 0.62, 1.47);
      B(metal, 0, deck - 0.71, side * w * 0.945, 1.64, 0.13, 0.13);
      B(ink, side * l * 0.98, 2.73, 0, 0.67, 1.32, width * 0.87);
      B(ink, side * l * 0.982, deck - 0.74, 0, 0.46, 1.05, width * 0.844);
      B(metal, side * l * 1.004, deck - 1.33, 0, 0.11, 0.105, width * 0.86);
      for (const e of [-1, 1]) {
        for (let j = 0; j < 3; j++)
          B(
            side === 1 ? white : red,
            side * l * 1.006,
            deck - 0.72,
            e * w * (0.44 + j * 0.142),
            0.24,
            0.64,
            w * 0.124,
            0,
            0,
            0,
            glow
          );
        C(metal, -l, 1.62, e * w * 0.61, 0.33, 0.88, 0.34, 12, 0, 0, Math.PI / 2);
      }
    }
    B(0xfff0c2, -l * 1.01, 2.23, 0, 0.12, 0.65, 2.56, 0, 0, 0, glow);
    B(red, -l * 1.012, deck - 0.78, 0, 0.13, 0.116, width * 0.39, 0, 0, 0, glow);
    for (let j = -2; j <= 2; j++) B(ink, -l * 1.02, 2.36, j * 0.38, 0.17, 0.46, 0.13);
    if (sport) {
      for (const s of [-1, 1]) B(ink, -l * 0.82, deck + 0.55, s * w * 0.52, 0.35, 1.28, 0.27);
      B(ink, -l * 0.85, deck + 1.16, 0, 1.25, 0.27, width * 0.95);
      for (const e of [-1, 1]) B(body, -l * 0.85, deck + 1.22, e * w * 0.953, 1.54, 0.57, 0.16);
      for (let j = 0; j < 5; j++)
        B(ink, -l * 0.56 + j * 0.48, deck + 0.2 + j * 0.33, 0, 0.44, 0.142, width * 0.73);
    }
    if (truck) B(0xc4c1c4, -l * 0.48, 7, 0, l * 0.96, 9, width * 0.99);
    if (pickup) B(ink, -l * 0.44, deck + 0.06, 0, l * 0.83, 0.14, width * 0.78);
    if (v.type === 'taxi') B(0xffc142, 0, roof + 0.61, 0, 2.39, 1.1, 3.62, 0, 0, 0, glow);
    if (v.type === 'police' || v.siren) {
      B(ink, 0, deck * 0.78, 0, l * 0.7, 1.61, width * 0.95);
      for (const side of [-1, 1])
        B(side === 1 ? red : 0x118cff, 0, roof + 0.45, side * 1.46, 1.15, 0.78, 2.91, 0, 0, 0, glow);
    }
  }
  return { group: car.finish(), wheels, radius, wrecked: v.wrecked };
}
function streetActor(T, tools, parent, npc) {
  const { kit, glow } = tools;
  const root = kit(parent, npc ? 'Pedestrian' : 'Rider'),
    g = root.node;
  const dark = 0x19192a,
    bootColor = 0x252236,
    gold = 0xffac23,
    skin = 0xd49264;
  const coat = npc ? (npc.police ? 0x1c335c : npc.gang ? 0x962353 : npc.clothes) : gold;
  const torso = kit(g, 'Jacket', 0, 1.87, 0);
  torso.cyl(coat, 0, 0.12, 0, 0.412, 1.08, 0.55, 8);
  torso.cyl(dark, 0, -0.44, 0, 0.444, 0.22, 0.45, 8);
  torso.cyl(dark, 0, 0.715, 0, 0.393, 0.234, 0.396, 9);
  if (!npc) {
    for (const s of [-1, 1]) {
      torso.box(dark, -0.082, 0.4, s * 0.462, 0.43, 0.45, 0.19);
      torso.box(0xff732c, -0.182, 0.6, s * 0.461, 0.31, 0.19, 0.14);
      torso.bar(0x485368, [-0.41, -0.294, s * 0.231], [-0.437, 0.6, s * 0.298], 0.078);
    }
    torso.box(dark, -0.451, 0.225, 0, 0.134, 0.76, 0.748);
    for (const s of [-1, 1]) {
      torso.bar(gold, [-0.539, 0.473, 0.266 * s], [-0.539, 0.155, 0], 0.096);
      torso.bar(0xf56137, [-0.539, 0.252, 0.266 * s], [-0.539, -0.063, 0], 0.073);
    }
    torso.box(0xff7443, -0.392, 0.681, 0, 0.224, 0.121, 0.8);
    torso.round(dark, 0, 1.124, 0, 0.458, 0.483, 0.426);
    torso.cyl(0xe4402e, 0, 1.18, 0, 0.467, 0.067, 0.464, 16);
    torso.round(0x205370, 0.213, 1.142, 0, 0.313, 0.225, 0.393);
    torso.box(0x44fffe, 0.49, 1.168, 0, 0.055, 0.044, 0.491, 0, 0, 0, glow);
    for (const s of [-1, 1]) torso.cyl(0xc44a36, 0.01, 1.131, s * 0.401, 0.144, 0.083, 0.144, 12, Math.PI / 2);
  } else {
    torso.round(skin, 0.03, 1.118, 0, 0.359, 0.414, 0.337);
    torso.round(npc.police ? dark : 0x412532, -0.052, 1.311, 0, 0.379, 0.296, 0.37);
    for (const s of [-1, 1]) torso.box(dark, 0.37, 1.142, s * 0.136, 0.042, 0.056, 0.046);
  }
  const legs = [],
    arms = [];
  for (const s of [-1, 1]) {
    const arm = kit(torso.node, 'Sleeve', 0, 0.465, s * 0.552);
    arm.cyl(coat, 0, -0.3, 0, 0.17, 0.594, 0.215, 8);
    arm.cyl(dark, 0, -0.616, 0, 0.183, 0.132, 0.184, 8);
    arm.box(coat, 0.065, -0.845, 0, 0.31, 0.46, 0.323, 0, 0, 0.31);
    arm.round(npc ? skin : dark, 0.18, -1.12, 0, 0.181, 0.212, 0.155);
    arms.push(arm.finish());
    const leg = kit(g, 'Trousers', 0, 0, s * 0.235);
    const shoe = kit(leg.node, 'Boot');
    shoe.box(bootColor, 0.073, 0, 0, 0.668, 0.322, 0.357);
    shoe.box(0xb7afac, 0.073, -0.144, 0, 0.681, 0.102, 0.374);
    legs.push({
      boot: shoe.finish(),
      upper: joint(leg.node, 0.351),
      lower: joint(leg.node, 0.292),
      z: s * 0.235,
    });
    leg.finish();
  }
  function joint(parent, r) {
    const limb = kit(parent, 'Leg');
    limb.box(dark, 0, 0, 0, r, 1, r);
    return limb.finish();
  }
  const weapon = kit(torso.node, 'Weapon', 0.62, 0.426, 0.55);
  weapon.box(dark, 0.412, 0, 0, 0.93, 0.19, 0.184);
  weapon.box(0x625c69, 0.11, -0.15, 0, 0.19, 0.41, 0.154);
  const gun = weapon.finish();
  gun.visible = false;
  torso.finish();
  root.finish();
  g.scale.setScalar(2.38);
  return { group: g, torso: torso.node, arms, gun, legL: legs[0], legR: legs[1], phase: 0 };
}
