'use strict';
function harborLife(T, scene, h) {
  const { kit, motion, glow } = h,
    ivory = 0xfff2ce,
    red = 0xe4382d,
    teal = 0x17697a,
    navy = 0x173653,
    gold = 0xeb9e27;
  for (const [x, z, c, a] of h.moorings) {
    const boat = kit(scene, 'Sloop', x, 0, z, a);
    boat.round(navy, 0, 0.22, 0, 1.13, 0.89, 2.74);
    boat.round(ivory, 0, 0.52, 0, 1.19, 0.57, 2.81);
    boat.round(0xa66b40, 0, 0.81, 0, 1.03, 0.34, 2.56);
    boat.cyl(0x9e532e, 0, 3.77, 0, 0.065, 6.33);
    boat.box(red, 0, 6.62, 0.61, 0.065, 0.54, 1.25);
    for (let i = 0; i < 62; i++) {
      const k = 1 - i / 63;
      boat.box(
        i < 8 || (i > 48 && i < 52) ? c : ivory,
        k * 0.14,
        1.4 + i * 0.079,
        k * 1.06,
        0.126,
        0.081,
        k * 2.06
      );
      if (i < 48)
        boat.box(i < 4 ? c : ivory, -0.13, 1.47 + i * 0.092, -1.19 + 0.017 * i, 0.09, 0.094, 1.93 - i * 0.039);
    }
    for (const s of [-1, 1]) {
      boat.bar(0x895c3d, [0, 6.32, 0], [0, 1.1, s * 2.21], 0.034);
      for (const offset of [-1, 0, 1]) boat.round(c, s * 1.01, 0.58, offset, 0.117, 0.28, 0.146);
    }
    const b = boat.finish();
    motion.push((t) => {
      b.position.y = Math.sin(t * 1.45 + x) * 0.104;
      b.rotation.z = 0.071 * Math.cos(t + x);
    });
  }
  const air = kit(scene, 'Air mail');
  air.round(ivory, 0, 0, 0, 4.7, 1.82, 1.84);
  for (const s of [-1, 1]) {
    air.cyl(red, s * 2.6, 0, 0, 1.62, 0.65, 1.47, 36, 0, 0, (-s * Math.PI) / 2);
    air.bar(navy, [s * 1.6, -1.32, 0], [s * 1.1, -2.4, 0], 0.076);
    air.box(red, -3.97, s * 0.99, 0, 1.57, 1.36, 0.19);
    air.box(teal, -3.97, 0, s * 1.21, 1.59, 0.18, 1.51);
    air.box(teal, 0.05, 0, s * 1.83, 3.09, 0.35, 0.091);
  }
  air.box(0xb56b34, 0, -2.44, 0, 2.53, 0.79, 0.86);
  for (let j = -2; j <= 2; j++) air.box(0xffdb78, j * 0.43, -2.43, 0, 0.29, 0.48, 0.93, 0, 0, 0, glow);
  const zeppelin = air.finish();
  motion.push((t) => {
    const a = t * 0.041 - 0.84;
    zeppelin.position.set(Math.sin(a) * 28, 16.6 + 0.81 * Math.sin(t * 0.44), -Math.cos(a) * 28);
    zeppelin.rotation.y = -a;
  });
  for (let i = 0; i < 18; i++) {
    const cloud = kit(scene, 'Trade wind');
    for (let j = -3; j <= 3; j++)
      cloud.round(0xfff8ea, j * 1.6, 0, 0, 2.6, 1 + (3 - Math.abs(j)) * (0.4 + Math.cos(i + j) * 0.16), 2.1);
    const bank = cloud.finish();
    bank.scale.set(1.23, 1.56, 1.16);
    motion.push((t) => {
      const a = i * 2.4 + t * 0.008;
      bank.position.set(Math.cos(a) * (51 + i), 3 + ((i * 7) % 16), Math.sin(a) * (51 + i));
    });
  }
  for (let i = 0; i < 7; i++) {
    const wings = kit(scene, 'Gull');
    for (const s of [-1, 1]) {
      wings.bar(ivory, [0, 0, 0], [0.49 * s, 0.24, 0], 0.095);
      wings.bar(ivory, [0.49 * s, 0.24, 0], [s, 0.056, 0.1], 0.086);
    }
    const bird = wings.finish();
    motion.push((t) => {
      const a = t * 0.149 + i * 0.15;
      bird.position.set(Math.cos(a) * 22, 13 + Math.sin(a * 4) + i * 0.66, Math.sin(a) * 18);
      bird.rotation.set(0, -a, 0.26 * Math.sin(a * 9));
    });
  }
  for (let i = 0; i < 9; i++) {
    const walker = kit(scene, 'Island resident'),
      coat = [red, teal, gold, navy][i % 4];
    walker.cyl(coat, 0, 0.68, 0, 0.247, 0.57, 0.182, 10);
    walker.round(0xffba7d, 0, 1.11, 0, 0.245, 0.27, 0.241);
    walker.cyl(0x5b3126, 0, 1.25, 0, 0.258, 0.22, 0.194);
    walker.cyl(ivory, 0, 1.365, 0, 0.327, 0.065);
    walker.cyl(coat, 0, 1.449, 0, 0.211, 0.154, 0.176);
    const legs = [];
    walker.box(ivory, 0, 0.942, 0.166, 0.341, 0.104, 0.125);
    walker.box(0x965127, 0, 0.686, -0.201, 0.321, 0.392, 0.18);
    for (const s of [-1, 1]) {
      walker.round(navy, 0.101 * s, 1.13, 0.213, 0.029, 0.043, 0.027);
      walker.box(coat, 0.219 * s, 0.769, 0, 0.107, 0.355, 0.171);
      walker.box(0xffb986, 0.219 * s, 0.565, 0, 0.098, 0.113, 0.133);
      const leg = kit(walker.node, 'Boot', s * 0.119, 0.426, 0);
      leg.box(navy, 0, -0.18, 0.02, 0.126, 0.36, 0.15);
      leg.box(0x51302b, 0, -0.354, 0.045, 0.151, 0.119, 0.241);
      legs.push(leg.finish());
    }
    const person = walker.finish();
    h.routes.push(person);
    motion.push((t) => {
      const a = t * (0.143 + i * 0.005) + i * 2.36;
      const pier = i > 4;
      person.position.set(
        pier ? (i % 2 ? 9 : -9) + 0.45 * Math.cos(a) : 6.1 * Math.sin(a),
        pier ? 0.62 : 1.47,
        pier ? 13.7 + 3 * Math.sin(a) : 9.9 + 0.47 * Math.cos(a)
      );
      person.rotation.y = Math.atan2(
        pier ? -0.45 * Math.sin(a) : 6.1 * Math.cos(a),
        pier ? 3 * Math.cos(a) : -0.47 * Math.sin(a)
      );
      legs[0].rotation.x = 0.56 * Math.sin(t * 6 + i);
      legs[1].rotation.x = -legs[0].rotation.x;
    });
  }
  const spot = new T.SpotLight(0xffdf83, 0, 59, 0.18, 0.7, 1);
  spot.position.set(17, 12.22, 12.7);
  scene.add(spot, spot.target);
  const sparks = new Float32Array(216 * 3),
    colors = new Float32Array(sparks.length);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(sparks, 3));
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  const stars = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 0.236,
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
  );
  stars.frustumCulled = false;
  scene.add(stars);
  const col = new T.Color();
  return (t, hour, day, fx) => {
    for (const f of motion) f(t);
    for (const [node, n] of h.hands) node.rotation.z = (-Math.PI * 2 * hour * 60) / n;
    spot.intensity = 180 * (1 - day);
    spot.target.position.set(17 + 34 * Math.sin(t * 0.7), 0, 12.7 + 34 * Math.cos(t * 0.7));
    const age = t % 5,
      burst = Math.floor(t / 5);
    stars.visible = fx && day < 0.25 && age < 2.72;
    if (!stars.visible) return;
    stars.position.set(burst % 2 ? 13 : -12, 21, -9);
    stars.material.opacity = Math.min(1, (2.72 - age) * 0.78);
    for (let i = 0; i < 216; i++) {
      const u = i % 72,
        a = u * 2.4,
        y = (u + 0.5) / 36 - 1;
      const q = Math.max(0, age - Math.floor(i / 72) * 0.062),
        r = 7 * (1 - Math.exp(-1.68 * q));
      const d = Math.sqrt(1 - y * y) * r;
      geo.attributes.position.setXYZ(i, Math.cos(a) * d, y * r - 0.71 * q * q, Math.sin(a) * d);
      col.setHSL((burst * 0.238 + u * 0.002) % 1, 0.94, 0.68).multiplyScalar(1.4 - Math.floor(i / 72) * 0.51);
      geo.attributes.color.setXYZ(i, col.r, col.g, col.b);
    }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
  };
}
