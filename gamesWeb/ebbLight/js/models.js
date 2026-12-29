'use strict';
function workshop(scene) {
  const T = THREE,
    V = T.Vector3,
    pi = Math.PI,
    rand = Nav.rng(47);
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function texture(w, h, paint) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    paint(c.getContext('2d'), w, h);
    const m = new T.CanvasTexture(c);
    m.colorSpace = T.SRGBColorSpace;
    m.wrapS = m.wrapT = T.RepeatWrapping;
    m.anisotropy = 4;
    return m;
  }
  const patina = texture(512, 512, (g, w, h) => {
    g.fillStyle = '#d9d6cb';
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 7; j++) {
      let s = 2 ** j;
      for (let i = 0; i < 70000 / s; i++) {
        g.fillStyle = rand() < 0.52 ? 'rgba(40,23,5,.045)' : 'rgba(255,255,255,.12)';
        g.fillRect(rand() * w, rand() * h, s, s * rand() * 2);
      }
    }
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = rand() > 0.6 ? '#60210738' : '#ffffff48';
      g.fillRect(rand() * w, rand() * h, rand() * 2, rand() * 18);
    }
  });
  const atlas = document.getElementById('atlas');
  function swatch(col, row) {
    const t = texture(616, 616, (c) => {
      const w = atlas.naturalWidth / 2;
      c.drawImage(atlas, col * w + 6, row * w + 6, w - 12, w - 12, 0, 0, 616, 616);
    });
    t.wrapS = t.wrapT = T.MirroredRepeatWrapping;
    return t;
  }
  const teak = swatch(0, 0),
    alloy = swatch(1, 0),
    enamel = swatch(0, 1),
    granite = swatch(1, 1);
  const wood = texture(512, 512, (g, w, h) => {
    g.fillStyle = '#b69376';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = rand() < 0.5 ? '#33160022' : '#ffdbad29';
      g.fillRect(rand() * w, rand() * h, rand() * 340, rand() * 2);
    }
    g.globalAlpha = 0.72;
    g.drawImage(teak.image, 0, 0, w, h);
    g.globalAlpha = 1;
    for (let i = 0; i < 8; i++) {
      g.fillStyle = '#1e1412';
      g.fillRect(0, i * 64, w, 2);
      g.fillStyle = '#ebc09e';
      g.fillRect(0, i * 64 + 2, w, 1);
      for (let x = 8; x < w; x += 248)
        for (let y = 12; y <= 52; y += 40) {
          g.fillStyle = '#302a21';
          g.beginPath();
          g.arc(x, i * 64 + y, 2.4, 0, 2 * pi);
          g.fill();
        }
    }
  });
  wood.repeat.set(3, 5);
  const bloom = texture(128, 128, (g) => {
    let grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [t, a] of [
      [0, 1],
      [0.07, 0.81],
      [0.17, 0.39],
      [0.46, 0.105],
      [1, 0],
    ])
      grad.addColorStop(t, 'rgba(255,255,255,' + a + ')');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  });
  function glow(parent, x, y, z, color, size, opacity = 0.84) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: bloom,
        color,
        transparent: true,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    s.position.set(x, y, z);
    s.scale.set(size, size, 1);
    parent.add(s);
    return s;
  }
  const paint = (color, metalness = 0.16, roughness = 0.56, map = patina) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      map,
      bumpMap: map,
      bumpScale: 0.014,
      side: T.DoubleSide,
    });
  const lit = (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide });
  const iron = paint(0x405058, 0.55, 0.39),
    black = paint(0x19222a, 0.23),
    brass = paint(0xffeabe, 0.58, 0.29, alloy),
    cream = paint(0xf4e6ce),
    rust = paint(0xa6381e, 0.3),
    oak = paint(0xe4cfb6, 0.04, 0.45, teak),
    floor = paint(0xaca89c, 0.1, 0.43, wood),
    green = paint(0x9eafb0, 0.31, 0.49, enamel),
    rope = paint(0xa38462),
    warm = lit(0xffd68c),
    white = lit(0xfff9df),
    red = lit(0xff3e21),
    jade = lit(0x65ffce);
  const stone = paint(0x959392, 0.04, 0.84, granite);
  stone.bumpScale = 0.16;
  // Keep a damp tide line at the same height on all scaled, rotated reefs.
  stone.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying float seaHeight;\n' +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `
      #include <worldpos_vertex>
      vec4 tidePoint=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        tidePoint=instanceMatrix*tidePoint;
      #endif
      seaHeight=(modelMatrix*tidePoint).y+22.;
    `,
      );
    shader.fragmentShader =
      'varying float seaHeight;\n' +
      shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      float wet=1.-smoothstep(.22,1.75,seaHeight+diffuseColor.r*2.3);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.25,.36,.38),wet);
      roughnessFactor=mix(roughnessFactor,.47,wet);
    `,
      );
  };
  function chippedRock(detail) {
    const geo = new T.IcosahedronGeometry(1, detail),
      p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const f =
        0.98 +
        0.09 * Math.sin(x * 12 + y * 5) * Math.cos(z * 8) +
        0.13 * Math.cos(x * 5 - z * 3 + y * 2) +
        0.04 * Math.cos(z * 24 + y * 5);
      p.setXYZ(i, x * f + y * 0.27, y * f * 0.87 + 0.075 * Math.sin(x * 7 + z * 2), z * f);
    }
    geo.computeVertexNormals();
    return geo;
  }
  const cube = new T.BoxGeometry(),
    cylinder = new T.CylinderGeometry(1, 1, 1, 36),
    small = new T.CylinderGeometry(1, 1, 1, 14),
    rod = new T.CylinderGeometry(1, 1, 1, 6),
    bead = new T.SphereGeometry(1, 12, 8);
  function mesh(p, geo, m, x, y, z, w = 1, h = 1, d = 1) {
    let o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.castShadow = o.receiveShadow = true;
    p.add(o);
    return o;
  }
  const box = (p, m, x, y, z, w, h, d) => mesh(p, cube, m, x, y, z, w, h, d);
  function bevel(parent, mat, x, y, z, w, h, d, r = 0.016) {
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
    const p = geo.attributes.position,
      n = geo.attributes.normal;
    const dim = [w, h, d];
    r = Math.min(r, w * 0.4, h * 0.4, d * 0.4);
    for (let i = 0; i < p.count; i++) {
      const a = [p.getX(i), p.getY(i), p.getZ(i)];
      const v = new V(...a.map((k, j) => (Math.abs(k) > dim[j] * 0.4 ? Math.sign(k) : 0))).normalize();
      p.setXYZ(i, ...a.map((k, j) => Math.sign(k) * (dim[j] / 2 - r) + r * v.getComponent(j)));
      n.setXYZ(i, v.x, v.y, v.z);
    }
    return mesh(parent, geo, mat, x, y, z);
  }
  function decal(parent, x, y, z, w, h, text) {
    const map = texture(512, 96, (c) => {
      c.fillStyle = '#162322';
      c.fillRect(0, 0, 512, 96);
      c.strokeStyle = '#ddbb7d';
      c.lineWidth = 4;
      c.strokeRect(5, 5, 502, 86);
      c.fillStyle = '#f9dea3';
      c.font = 'bold 45px Georgia';
      c.textAlign = 'center';
      c.fillText(text, 256, 64, 460);
    });
    mesh(parent, new T.PlaneGeometry(w, h), paint(0xffffff, 0.16, 0.49, map), x, y, z);
  }
  function contact(parent, x, y, z, w, d) {
    const shadow = mesh(
      parent,
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({
        color: 0x100800,
        transparent: true,
        opacity: 0.84,
        map: bloom,
        depthWrite: false,
      }),
      x,
      y,
      z,
    );
    shadow.rotation.x = -pi / 2;
    shadow.castShadow = shadow.receiveShadow = false;
  }
  function cable(parent, mat, r, path) {
    const curve = new T.CatmullRomCurve3(path.map((v) => new V(...v)));
    return mesh(parent, new T.TubeGeometry(curve, path.length * 4, r, 6, false), mat, 0, 0, 0);
  }
  const cyl = (p, m, x, y, z, r, h) => mesh(p, r < 0.11 ? small : cylinder, m, x, y, z, r, h, r);
  const ball = (p, m, x, y, z, r) => mesh(p, bead, m, x, y, z, r, r, r);
  function ring(p, m, x, y, z, r, t) {
    const key = r + '/' + t;
    if (!ring.cache) ring.cache = new Map();
    if (!ring.cache.has(key))
      ring.cache.set(key, new T.TorusGeometry(r, t, 8, Math.max(36, Math.round(r * 32))));
    const o = mesh(p, ring.cache.get(key), m, x, y, z);
    o.rotation.x = pi / 2;
    return o;
  }
  function line(p, m, r, a, b) {
    const A = new V(...a),
      B = new V(...b),
      C = A.clone().lerp(B, 0.5);
    const o = mesh(p, rod, m, C.x, C.y, C.z, r, A.distanceTo(B), r);
    o.quaternion.setFromUnitVectors(new V(0, 1, 0), B.sub(A).normalize());
    return o;
  }
  // Keep moving parts separate and instance repeated hardware in local coordinates.
  function batch(root) {
    const bins = new Map();
    root.updateWorldMatrix(true, true);
    const inv = root.matrixWorld.clone().invert();
    root.traverse((o) => {
      if (!o.isMesh || o.material.transparent || o.isInstancedMesh) return;
      let key = o.material.id + '/' + o.geometry.id;
      if (!bins.has(key)) bins.set(key, []);
      bins.get(key).push(o);
    });
    for (const arr of bins.values()) {
      if (arr.length < 2) continue;
      let b = new T.InstancedMesh(arr[0].geometry, arr[0].material, arr.length);
      b.castShadow = b.receiveShadow = true;
      arr.forEach((o, i) => {
        b.setMatrixAt(i, inv.clone().multiply(o.matrixWorld));
        o.removeFromParent();
      });
      root.add(b);
    }
  }
  function dial(p, x, y, z, r) {
    const face = texture(256, 256, (g) => {
      g.fillStyle = '#ead6a3';
      g.fillRect(0, 0, 256, 256);
      g.translate(128, 128);
      g.fillStyle = '#422818';
      for (let j = 0; j < 64; j++) {
        g.fillRect(-1, 92, 2, j % 4 ? 10 : 24);
        g.rotate(pi / 32);
      }
      g.rotate(0.75);
      g.fillStyle = '#972412';
      g.fillRect(-3, -94, 6, 109);
      g.fillStyle = '#100f0c';
      g.fillRect(-8, -8, 16, 16);
    });
    cyl(p, brass, x, y, z, r, 0.045).rotation.x = pi / 2;
    mesh(p, new T.CircleGeometry(r * 0.87, 40), new T.MeshBasicMaterial({ map: face }), x, y, z + 0.024);
  }
  function radio(p) {
    const g = group(p, -1.6, 0, -3.67);
    g.rotation.y = 0.44;
    for (let x of [-0.83, 0.83])
      for (let z of [-0.32, 0.32]) {
        box(g, oak, x, 0.48, z, 0.09, 0.96, 0.09);
        box(g, brass, x, 0.14, z, 0.098, 0.1, 0.098);
      }
    bevel(g, oak, 0, 0.9, 0, 2, 0.12, 0.92, 0.022);
    bevel(g, brass, 0, 0.872, 0, 2.01, 0.012, 0.926, 0.004);
    contact(g, 0, 0.006, 0, 4.4, 2.45);
    contact(g, -0.28, 0.963, 0, 2.24, 1.29);
    contact(g, 0.34, 0.966, -0.22, 0.49, 0.45);
    contact(g, 0.63, 0.988, 0.17, 0.5, 0.48);
    for (let x of [-0.83, 0.83]) for (let z of [-0.32, 0.32]) contact(g, x, 0.01, z, 0.47, 0.47);
    for (let x of [-0.79, 0.79]) {
      box(g, oak, x, 0.41, 0, 0.051, 0.091, 0.71);
      for (let z of [-0.32, 0.32]) ball(g, brass, x, 0.41, z, 0.019);
    }
    box(g, oak, 0, 0.44, -0.29, 1.62, 0.082, 0.06);
    cable(g, black, 0.013, [
      [0.16, 1.07, -0.024],
      [0.257, 1.036, -0.005],
      [0.253, 1.003, 0.134],
      [0.286, 1.002, 0.359],
      [0.248, 0.971, 0.47],
      [0.214, 0.895, 0.5],
      [0.14, 0.08, 0.39],
      [-0.26, 0.023, 0.29],
      [-0.61, 0.025, -0.21],
      [-0.82, 0.078, -0.32],
    ]);
    cyl(g, brass, 0.207, 1.069, -0.022, 0.031, 0.036).rotation.z = pi / 2;
    bevel(g, green, -0.26, 1.591, -0.05, 0.51, 0.046, 0.066);
    for (let x of [-0.49, -0.03]) box(g, brass, x, 1.566, -0.05, 0.04, 0.095, 0.076);
    decal(g, 0.002, 1.031, 0.2, 0.245, 0.042, 'RX • 037');
    const scale = texture(1024, 168, (c) => {
      c.fillStyle = '#ffc777';
      c.fillRect(0, 0, 1024, 168);
      c.fillStyle = '#441500';
      c.font = 'bold 31px monospace';
      c.textAlign = 'center';
      for (let i = 0; i <= 12; i++) {
        c.fillText(300 + 20 * i, 42 + i * 78, 122);
        c.fillRect(42 + i * 78, 136, 2, 30);
      }
    });
    mesh(
      g,
      new T.PlaneGeometry(0.434, 0.106),
      new T.MeshBasicMaterial({ map: scale }),
      -0.45,
      1.36,
      0.219,
    );
    for (let i = 0; i < 3; i++) {
      const x = -0.62 + 0.17 * i;
      decal(g, x, 1.251, 0.199, 0.123, 0.029, ['POWER', 'TUNE', 'GAIN'][i]);
      for (let j = 0; j < 28; j++) {
        const a = (j * pi) / 14;
        cyl(
          g,
          iron,
          x + 0.049 * Math.cos(a),
          1.145 + 0.049 * Math.sin(a),
          0.263,
          0.0035,
          0.04,
        ).rotation.x = pi / 2;
      }
      ring(g, brass, x, 1.145, 0.284, 0.036, 0.002).rotation.x = 0;
    }
    for (let y of [1.09, 1.48]) box(g, brass, 0, y, 0.209, 0.269, 0.012, 0.017);
    box(g, iron, 0, 0.81, 0, 1.91, 0.072, 0.84);
    bevel(g, oak, -0.28, 1.265, -0.06, 1, 0.6, 0.46, 0.032);
    bevel(g, green, -0.28, 1.27, 0.177, 0.964, 0.54, 0.04, 0.011);
    box(g, brass, -0.45, 1.36, 0.202, 0.465, 0.14, 0.015);
    box(g, warm, -0.45, 1.36, 0.213, 0.434, 0.11, 0.01);
    for (let j = 0; j <= 34; j++)
      box(g, black, -0.65 + j * 0.012, 1.394, 0.222, 0.003, j % 5 ? 0.023 : 0.064, 0.008);
    box(g, rust, -0.48, 1.36, 0.23, 0.007, 0.12, 0.006);
    for (let i = 0; i < 15; i++) box(g, black, -0.111 + i * 0.016, 1.29, 0.21, 0.008, 0.36, 0.01);
    for (let i = 0; i < 3; i++) {
      cyl(g, brass, -0.62 + i * 0.17, 1.145, 0.21, 0.062, 0.042).rotation.x = pi / 2;
      cyl(g, black, -0.62 + i * 0.17, 1.145, 0.254, 0.049, 0.058).rotation.x = pi / 2;
      box(g, cream, -0.62 + i * 0.17, 1.17, 0.285, 0.006, 0.025, 0.008);
    }
    for (let x of [-0.72, 0.16]) for (let y of [1.05, 1.49]) ball(g, brass, x, y, 0.197, 0.012);
    line(g, iron, 0.009, [-0.63, 1.54, -0.19], [-0.92, 2.46, -0.27]);
    const chart = texture(768, 512, (ctx) => {
      ctx.fillStyle = '#ceb78b';
      ctx.fillRect(0, 0, 768, 512);
      ctx.strokeStyle = '#52351d88';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 19; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 44, 0);
        ctx.lineTo(i * 44, 512);
        ctx.moveTo(0, i * 44);
        ctx.lineTo(768, i * 44);
        ctx.stroke();
      }
      ctx.fillStyle = '#714f31';
      ctx.font = 'bold 24px serif';
      ctx.fillText('NORTH CAPE     •     037', 39, 56);
      for (let j = 0; j < 6; j++) {
        ctx.save();
        ctx.translate(108 + j * 113, 216 + 96 * Math.sin(j * 2.85));
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const a = (i * pi) / 20,
            r = 26 + rand() * 18;
          ctx.lineTo(r * Math.cos(a), r * 1.9 * Math.sin(a));
        }
        ctx.closePath();
        ctx.fillStyle = '#93805b';
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = '#922d1b';
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 7]);
      ctx.beginPath();
      ctx.moveTo(0, 434);
      ctx.bezierCurveTo(311, 330, 427, 466, 709, 106);
      ctx.stroke();
    });
    box(g, cream, 0.532, 0.974, 0.08, 0.7, 0.02, 0.51).rotation.y = -0.14;
    const paper = mesh(
      g,
      new T.PlaneGeometry(0.695, 0.505),
      paint(0xfff7df, 0, 0.89, chart),
      0.532,
      0.985,
      0.08,
    );
    paper.rotation.order = 'YXZ';
    paper.rotation.y = -0.14;
    paper.rotation.x = -pi / 2;
    line(g, rust, 0.009, [0.26, 1, 0.302], [0.55, 1, 0.33]);
    line(g, brass, 0.008, [0.55, 1, 0.33], [0.594, 1, 0.334]);
    cyl(g, brass, 0.63, 1.011, 0.17, 0.095, 0.05);
    const compass = group(g, 0.63, 1.038, 0.17);
    compass.rotation.x = -pi / 2;
    dial(compass, 0, 0, 0, 0.082);
    ring(g, brass, 0.63, 1.071, 0.17, 0.089, 0.008);
    cyl(g, black, 0.34, 1.05, -0.22, 0.068, 0.175);
    ring(g, cream, 0.34, 1.14, -0.22, 0.066, 0.006);
    cyl(g, paint(0x27160b, 0.08, 0.2), 0.34, 1.14, -0.22, 0.061, 0.006);
    decal(g, 0.34, 1.064, -0.151, 0.087, 0.024, 'N° 37');
    ring(g, cream, 0.423, 1.064, -0.22, 0.043, 0.01).rotation.x = 0;
    // Oil lamp, cage and hanging loop
    for (let [y, r, h] of [
      [1.02, 0.119, 0.12],
      [1.11, 0.088, 0.06],
      [1.37, 0.11, 0.045],
      [1.415, 0.075, 0.06],
      [1.462, 0.042, 0.05],
    ])
      cyl(g, brass, -0.88, y, 0.17, r, h);
    cyl(g, white, -0.88, 1.236, 0.17, 0.072, 0.225);
    for (let j = 0; j < 6; j++)
      line(
        g,
        iron,
        0.006,
        [-0.88 + 0.09 * Math.cos((j * pi) / 3), 1.09, 0.17 + 0.09 * Math.sin((j * pi) / 3)],
        [-0.88 + 0.09 * Math.cos((j * pi) / 3), 1.37, 0.17 + 0.09 * Math.sin((j * pi) / 3)],
      );
    ring(g, iron, -0.88, 1.456, 0.17, 0.076, 0.006).rotation.x = 0;
    glow(g, -0.88, 1.236, 0.24, 0xffa337, 1.43);
    const l = new T.PointLight(0xff9b36, 3.6, 3.5);
    l.position.set(-0.9, 1.38, 0.38);
    g.add(l);
  }
  function scope(p) {
    const g = group(p, 1.58, 0, -3.72);
    g.rotation.y = -0.12;
    contact(g, 0, 0.009, 0, 2.2, 2.2);
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * pi) / 3;
      const x = 0.56 * Math.sin(a),
        z = 0.56 * Math.cos(a);
      contact(g, x, 0.011, z, 0.38, 0.38);
      cyl(g, iron, x, 0.046, z, 0.061, 0.092);
    }
    for (let j = 0; j < 3; j++) {
      const a = (j * 2 * pi) / 3,
        x = 0.56 * Math.sin(a),
        z = 0.56 * Math.cos(a);
      line(g, oak, 0.048, [x, 0, z], [0, 1.34, 0]);
      line(g, brass, 0.053, [x * 0.58, 0.56, z * 0.58], [x * 0.51, 0.66, z * 0.51]);
      line(g, iron, 0.017, [x * 0.62, 0.5, z * 0.62], [0, 0.53, 0]);
    }
    cyl(g, iron, 0, 0.83, 0, 0.035, 0.71);
    for (let i = 0; i < 4; i++)
      cyl(g, i % 2 ? brass : iron, 0, 1.21 + i * 0.06, 0, 0.15 - i * 0.02, 0.06);
    const barrel = group(g, 0, 1.518, 0);
    barrel.rotation.x = -0.13;
    for (let [r, z, h, m] of [
      [0.128, -0.21, 0.73, brass],
      [0.145, -0.57, 0.08, iron],
      [0.101, 0.29, 0.27, black],
      [0.077, 0.45, 0.09, brass],
      [0.052, 0.55, 0.14, iron],
      [0.067, 0.63, 0.04, black],
      [0.045, 0.65, 0.008, green],
    ])
      cyl(barrel, m, 0, 0, z, r, h).rotation.x = pi / 2;
    for (let z of [-0.61, -0.54, -0.42, -0.34, -0.02, 0.11, 0.154, 0.32, 0.401, 0.57])
      ring(
        barrel,
        z < 0.15 ? iron : brass,
        0,
        0,
        z,
        z < 0.16 ? 0.129 : z < 0.5 ? 0.105 : 0.054,
        0.009,
      ).rotation.x = 0;
    const lens = new T.MeshPhysicalMaterial({
      color: 0x152d39,
      clearcoat: 1,
      roughness: 0.045,
      metalness: 0.68,
      envMapIntensity: 2.4,
    });
    mesh(barrel, bead, lens, 0, 0, 0.659, 0.042, 0.042, 0.009);
    for (let i = 0; i < 36; i++) {
      const a = (i * pi) / 18;
      line(
        barrel,
        brass,
        0.004,
        [0.102 * Math.cos(a), 0.102 * Math.sin(a), 0.335],
        [0.102 * Math.cos(a), 0.102 * Math.sin(a), 0.394],
      );
      const x = 0.136 * Math.sin(a),
        z = 0.136 * Math.cos(a);
      line(g, brass, 0.003, [x, 1.185, z], [x, i % 3 ? 1.212 : 1.232, z]);
    }
    for (let s of [-1, 1]) {
      box(g, iron, s * 0.141, 1.47, 0, 0.031, 0.241, 0.142);
      cyl(g, brass, s * 0.165, 1.521, 0, 0.056, 0.061).rotation.z = pi / 2;
      cyl(g, black, s * 0.204, 1.521, 0, 0.033, 0.022).rotation.z = pi / 2;
    }
    dial(g, 0, 1.34, 0.136, 0.095);
  }
  function tower() {
    const g = group(scene);
    mesh(g, new T.CylinderGeometry(5.2, 5.12, 0.37, 96), floor, 0, -0.185, 0);
    for (let i = 0; i < 3; i++) ring(g, iron, 0, 0.48 + i * 0.29, 0, 5.06, i === 2 ? 0.046 : 0.021);
    ring(g, brass, 0, 1.084, 0, 5.06, 0.024);
    ring(g, iron, 0, 0.04, 0, 5.07, 0.072);
    for (let j = 0; j < 32; j++) {
      const a = ((j + 0.5) * pi) / 16,
        x = 5.057 * Math.sin(a),
        z = 5.057 * Math.cos(a);
      cyl(g, iron, x, 0.55, z, 0.038, 1.1);
      cyl(g, black, x, 0.09, z, 0.072, 0.18);
      ball(g, brass, x, 1.078, z, 0.052);
    }
    for (let [r, y, h, m] of [
      [1.68, 0.09, 0.18, black],
      [1.57, 0.24, 0.14, brass],
      [1.44, 0.67, 0.73, green],
      [1.55, 1.05, 0.1, iron],
      [1.5, 1.13, 0.07, brass],
      [1.28, 1.24, 0.16, black],
      [1.28, 3.28, 0.13, brass],
      [1.53, 3.42, 0.18, iron],
      [1.87, 3.62, 0.21, green],
    ])
      cyl(g, m, 0, y, 0, r, h);
    mesh(g, new T.ConeGeometry(2, 1.4, 48), green, 0, 4.41, 0);
    for (let i = 0; i < 32; i++) {
      const a = (i * pi) / 16,
        x = Math.sin(a),
        z = Math.cos(a);
      line(g, iron, 0.022, [x * 1.44, 0.33, z * 1.44], [x * 1.44, 1, z * 1.44]);
      ball(g, brass, x * 1.51, 1.13, z * 1.51, 0.031);
      if (i % 4 === 0) {
        cyl(g, brass, x * 1.19, 2.3, z * 1.19, 0.042, 2.04);
        cyl(g, iron, x * 1.19, 1.41, z * 1.19, 0.072, 0.28);
      }
    }
    // One turned Fresnel drum, with prismatic ridges and brass retaining bands.
    const profile = [];
    for (let j = -15; j <= 15; j++) {
      const r = 1.04 - j * j * 0.0015,
        h = j * 0.061;
      for (let [dr, dy] of [
        [-0.035, -0.031],
        [0.026, -0.016],
        [0.03, 0.018],
        [-0.031, 0.03],
      ])
        profile.push(new T.Vector2(r + dr, h + dy));
      if (j % 5 === 0) ring(g, brass, 0, 2.27 + h, 0, r + 0.035, 0.013);
    }
    const glass = new T.ShaderMaterial({
      vertexShader: `varying vec3 N,V,P; void main(){P=position;V=-(modelViewMatrix*vec4(position,1.)).xyz;N=normalMatrix*normal;gl_Position=projectionMatrix*vec4(-V,1.);}`,
      fragmentShader: `varying vec3 N,V,P;
      void main(){
        float facing=abs(dot(normalize(N),normalize(V)));
        float band=abs(fract(P.y/.061+.5)-.5);
        float fresnel=pow(1.-facing,2.);
        float glare=exp(-P.y*P.y*6.)*pow(facing,3.);
        vec3 tint=mix(vec3(.26,.20,.12),vec3(1.,.68,.24),.94-fresnel*.6-abs(P.y)*.32);
        tint+=vec3(1.,.86,.47)*(glare*2.6+.39*exp(-abs(band-.22)*34.));
        tint=mix(tint,vec3(.98,.78,.56),.54*smoothstep(.3,.39,band));
        gl_FragColor=vec4(tint*(1.-.64*smoothstep(.42,.5,band)),1.);
      }`,
    });
    mesh(g, new T.LatheGeometry(profile, 72), glass, 0, 2.27, 0);
    const halo = glow(g, 0, 2.25, 0, 0xff951c, 6.4, 0.46);
    halo.material.depthTest = false;
    contact(g, 0, 0.008, 0, 8, 8);
    for (let j = 0; j < 16; j++) {
      const p = group(g);
      p.rotation.y = ((j + 0.5) * pi) / 8;
      cyl(p, brass, 0, 0.61, 1.457, 0.033, 0.56);
      for (let y of [0.38, 0.83]) ball(p, iron, 0, y, 1.483, 0.055);
      for (let y of [1.388, 3.16]) box(p, brass, 0, y, 1.143, 0.047, 0.186, 0.054);
      if (j % 2 === 0) line(p, iron, 0.024, [0, 1.31, 1.146], [0, 3.25, 1.146]);
    }
    ring(g, brass, 0, 0.34, 0, 1.476, 0.039);
    for (let j = 0; j < 8; j++) {
      const a = (j * pi) / 4;
      cyl(g, iron, Math.sin(a) * 1.193, 2.26, Math.cos(a) * 1.193, 0.019, 1.86);
    }
    decal(g, 0, 0.69, 1.485, 0.46, 0.108, 'NORTH CAPE • 037');

    const core = new T.PointLight(0xffae52, 15, 7);
    core.position.set(0, 2.26, 0);
    g.add(core);
    const wheel = group(g, 0, 0.687, -1.56);
    wheel.rotation.y = pi;
    ring(wheel, rust, 0, 0, 0, 0.34, 0.032).rotation.x = 0;
    for (let j = 0; j < 8; j++) {
      const a = (j * pi) / 4;
      line(wheel, brass, 0.017, [0, 0, 0], [0.35 * Math.cos(a), 0.35 * Math.sin(a), 0]);
    }
    dial(wheel, 0, 0, 0, 0.14);
    for (let j = 0; j < 4; j++) {
      const buoy = group(g);
      buoy.rotation.y = pi * 0.25 + j * pi * 0.5;
      ring(buoy, rust, 0, 0.62, 4.86, 0.37, 0.096).rotation.x = 0;
      for (let k = 0; k < 4; k++) {
        let a = (k * pi) / 2;
        cyl(buoy, cream, 0.37 * Math.cos(a), 0.62 + 0.37 * Math.sin(a), 4.86, 0.1, 0.136).rotation.z = a;
      }
      ring(buoy, rope, 0, 0.62, 4.86, 0.495, 0.014).rotation.x = 0;
    }
    // Vent and hatch on the lee side
    box(g, green, 0, 0.067, 3.4, 1.7, 0.14, 1.55);
    for (let j = -5; j <= 5; j++) box(g, iron, j * 0.133, 0.154, 3.4, 0.068, 0.035, 1.26);
    for (let i = 0; i < 7; i++) ring(g, rope, 2.7, 0.029 + i * 0.052, 1.5, 0.4 + rand() * 0.025, 0.03);
    radio(g);
    scope(g);
    batch(g);
  }
  function ship(type) {
    const root = group(scene),
      sail = type === 0 || type === 4,
      freight = type === 3,
      liner = type === 1 || type === 5;
    const g = group(root),
      len = liner ? 28 : freight ? 23 : 17;
    const hullMap = texture(1536, 192, (c, w, h) => {
      const r = Nav.rng(type + 14);
      c.fillStyle = ['#21242a', '#253443', '#21534c', '#873a26', '#323338', '#222431'][type];
      c.fillRect(0, 0, w, h);
      c.globalAlpha = 0.23;
      c.globalCompositeOperation = 'overlay';
      for (let i = 0; i < 6; i++) c.drawImage(enamel.image, i * 256, 0, 256, h);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      for (let i = 0; i < 80; i++) {
        const x = r() * w;
        for (let j = 0; j < 12; j++) {
          c.fillStyle = 'rgba(175,83,37,' + r() * 0.13 + ')';
          c.fillRect(x + r() * 12, 0, r() * 4, 12 + r() * 138);
        }
      }
      for (let i = 0; i < 32; i++) {
        c.fillStyle = '#06101c70';
        c.fillRect(i * 48, 0, 1, h);
        for (let j = 2; j < h; j += 10) {
          c.fillStyle = '#ccd4bf50';
          c.fillRect(i * 48 + 3, j, 1, 3);
        }
      }
      c.fillStyle = '#d3a863';
      c.fillRect(0, 10, w, 4);
      c.fillRect(0, h - 5, w, 3);
      c.fillStyle = '#fff1cd';
      c.font = 'bold 41px Georgia';
      c.fillText('NC – 0' + (type + 1), 1202, 77, 114);
    });
    const paintHull = paint(0xffffff, 0.28, 0.59, hullMap);
    const fittings = group(g);
    const lantern = lit(0xffad4a);
    // Bow mooring winches and capstans
    for (let side of [-1, 1]) {
      const z = side * 1.62;
      for (let xx of [-0.78, 0.67]) {
        const x = len * xx;
        cyl(fittings, iron, x, 3.66, z, 0.36, 1.03);
        cyl(fittings, brass, x, 4.14, z, 0.48, 0.17);
        for (let j = 0; j < 4; j++) cyl(fittings, rope, x, 3.64 + j * 0.1, z, 0.395, 0.069);
      }
      const anchor = group(fittings, len * 0.81, 2.47, side * 2.97);
      anchor.rotation.y = side * 0.44;
      line(anchor, black, 0.091, [0, -0.73, 0], [0, 0.66, 0]);
      line(anchor, black, 0.096, [-0.42, 0.39, 0], [0.42, 0.39, 0]);
      cable(anchor, black, 0.097, [
        [-0.61, -0.25, 0],
        [0, -0.71, 0],
        [0.61, -0.25, 0],
      ]);
    }
    for (let i = -3; i <= 3; i++) {
      const x = len * (0.56 + i * 0.045);
      line(fittings, iron, 0.036, [x, 3.1, 3.62 - i * 0.17], [x, 4.13, 3.62 - i * 0.17]);
    }
    if (liner) {
      // Wheelhouse, roof deck, twin bridge wings and davit-mounted lifeboats
      bevel(fittings, cream, 5.7, 10.63, 0, 6.1, 1.75, 5.47, 0.19);
      box(fittings, iron, 5.7, 11.56, 0, 6.5, 0.19, 6.23);
      for (let j = -2; j <= 2; j++)
        box(fittings, j % 2 ? lantern : black, 8.79, 10.91, j * 1.02, 0.12, 0.71, 0.81);
      for (let side of [-1, 1]) {
        for (let j = 0; j < 5; j++)
          box(fittings, j === 0 ? black : warm, 3.29 + j * 1.2, 10.91, side * 2.76, 0.9, 0.69, 0.1);
        for (let floor = 0; floor < 3; floor++) {
          const y = 5.42 + floor * 2.27,
            z = (3.2 - floor * 0.27) * side,
            w = 16.5 - floor * 3.5;
          for (let i = -w; i <= w; i += 1.36) line(fittings, iron, 0.033, [i, y, z], [i, y + 0.86, z]);
          for (let h of [0.41, 0.84]) line(fittings, iron, 0.036, [-w, y + h, z], [w, y + h, z]);
        }
        for (let j = -2; j <= 2; j++) {
          for (let offset of [-1.34, 1.34]) {
            const x = j * 5 + offset;
            line(fittings, iron, 0.072, [x, 5.46, side * 2.77], [x, 8.56, side * 3.05]);
            line(fittings, cream, 0.078, [x, 8.56, side * 3.05], [x, 8.56, side * 4.18]);
            line(fittings, black, 0.039, [x, 8.56, side * 4.18], [x, 7.12, side * 4.18]);
          }
          const z = side * 4.12;
          mesh(fittings, bead, rust, j * 5, 6.95, z, 2.14, 0.51, 0.64);
          mesh(fittings, bead, cream, j * 5, 7.13, z, 2.21, 0.31, 0.69);
          box(fittings, oak, j * 5, 7.37, z, 3.72, 0.15, 1.04);
        }
      }
      for (let x of [12, 14, -12, -14]) {
        cyl(fittings, cream, x, 6, 0, 0.42, 1.35);
        cyl(fittings, rust, x, 6.69, 0, 0.41, 0.81).rotation.z = pi / 2;
      }
      for (let j = 0; j < (type === 5 ? 2 : 1); j++) {
        const x = -3 - j * 7;
        for (let s of [-1, 1])
          for (let side of [-1, 1])
            line(fittings, black, 0.035, [x, 13.26, side * 0.98], [x + 4 * s, 10, side * 2.17]);
        for (let k = 0; k < 5; k++) cyl(fittings, iron, x, 10 + k * 0.84, 0, 1.316, 0.072);
        cyl(fittings, black, x, 14.98, 0, 1.42, 0.25);
      }
    } else if (freight || type === 2) {
      for (let s of [-1, 1]) {
        const x = type === 2 ? 6 : 10;
        line(fittings, iron, 0.137, [x - 2, 3, s * 2.8], [x + 1, 11, s * 3.7]);
        line(fittings, brass, 0.11, [x + 4, 3, s * 2.4], [x + 1, 11, s * 3.7]);
        line(fittings, black, 0.045, [x + 1, 10.9, s * 3.7], [x + 1, 6, s * 3.7]);
        if (type === 2)
          for (let j = -3; j <= 3; j++) cyl(fittings, rust, -9 + j * 0.96, 3.76, s * 2.4, 0.41, 1.09);
      }
      line(fittings, iron, 0.114, [type === 2 ? 7 : 11, 11, 3.8], [type === 2 ? 7 : 11, 11, -3.8]);
    }
    // Lofted hull sections follow the sheer of the deck, with a raised bow.
    const stations = [
      [-1, 0.08, 0],
      [-0.9, 0.78, 0.22],
      [-0.63, 0.98, 0.05],
      [0.44, 1, 0],
      [0.72, 0.82, 0.28],
      [0.95, 0.28, 0.85],
      [1, 0, 1.2],
    ];
    function hull(low, high, m) {
      const coords = [];
      function station(i, y, sign) {
        let [x, b, h] = stations[i];
        return [x * len + (x > 0.8 ? y * 0.31 : 0), y + h, b * (3.3 + 0.28 * y) * sign];
      }
      for (let i = 0; i < stations.length - 1; i++) {
        for (let sign of [1, -1]) {
          const a = station(i, low, sign),
            b = station(i + 1, low, sign),
            c = station(i + 1, high, sign),
            d = station(i, high, sign);
          coords.push(...a, ...b, ...c, ...a, ...c, ...d);
          if (high === 3)
            coords.push(
              ...c,
              ...d,
              ...station(i, high, 0),
              ...c,
              ...station(i, high, 0),
              ...station(i + 1, high, 0),
            );
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
      const uv = [];
      for (let k = 0; k < coords.length; k += 3)
        uv.push(0.5 + coords[k] / (len * 2.1), k % 18 < 6 || k % 18 === 9 ? 0 : 1);
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      mesh(g, geo, m, 0, 0, 0);
    }
    hull(-2, 0.7, rust);
    hull(0.7, 2.74, paintHull);
    hull(2.74, 3, cream);
    for (let sign of [-1, 1]) {
      for (let i = -12; i <= 9; i++) {
        let x = (i * len) / 18,
          z = sign * (4.03 - Math.max(0, Math.abs(x / len) - 0.45) * 0.42);
        line(g, iron, 0.041, [x, 3, z], [x, 4, z]);
        if (i % 2 === 0) ball(g, warm, x, 2.12, z * 0.99, 0.122);
      }
      line(g, cream, 0.064, [-len * 0.67, 4, sign * 4.03], [len * 0.5, 4, sign * 4.03]);
      line(g, iron, 0.046, [len * 0.5, 4, sign * 4.03], [len + 0.8, 5.2, 0]);
    }
    if (!sail) {
      const x = freight ? -12 : 0;
      for (let i = 0; i < (liner ? 3 : 2); i++) {
        const w = liner ? 33 - i * 7 : 10 - i * 2;
        box(g, i === 0 && type === 2 ? green : cream, x, 4.22 + i * 2.27, 0, w, 2.4, 6 - i * 0.55);
        box(g, black, x, 5.42 + i * 2.27, 0, w + 0.45, 0.19, 6.47 - i * 0.55);
        for (let side of [-1, 1])
          for (let j = 1; j < w / 2; j++)
            box(
              g,
              j % 5 ? warm : black,
              x + j * 2 - w / 2,
              4.5 + i * 2.27,
              side * (3.085 - i * 0.275),
              1,
              0.91,
              0.06,
            );
      }
      for (let i = 0; i < (type === 5 ? 2 : 1); i++) {
        let xx = x - 3 - i * 7;
        cyl(g, rust, xx, liner ? 12 : 9, 0, 1.28, 5);
        cyl(g, black, xx, liner ? 14.2 : 11.2, 0, 1.36, 1.4);
        cyl(g, cream, xx, liner ? 13.3 : 10.3, 0, 1.31, 0.41);
      }
      if (freight)
        for (let j = 0; j < 4; j++)
          for (let k = 0; k < 2; k++) {
            const x = -3 + j * 5.5;
            box(g, [rust, green, iron][(j + k) % 3], x, 4.42 + k * 2.84, 0, 5.37, 2.8, 6.4);
            for (let b = 0; b < 10; b++)
              box(g, black, x - 2.5 + b * 0.54, 4.42 + k * 2.84, 3.21, 0.057, 2.75, 0.03);
          }
    } else {
      box(g, oak, -9, 4, 0, 7, 2, 5);
      box(g, cream, -9, 5.11, 0, 7.34, 0.22, 5.5);
      for (let i = -11; i < -6; i++) box(g, warm, i, 4.1, 2.53, 0.64, 0.78, 0.1);
      line(g, oak, 0.15, [13, 3.2, 0], [23, 6, 0]);
    }
    const canvasCloth = paint(
      0xfff9e6,
      0,
      0.91,
      texture(512, 256, (c, w, h) => {
        const shade = c.createLinearGradient(0, 0, 0, h);
        shade.addColorStop(0, '#948573');
        shade.addColorStop(0.48, '#e4d8ba');
        shade.addColorStop(1, '#b49e79');
        c.fillStyle = shade;
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#6d4d295e';
        for (let j = 0; j < 16; j++) c.fillRect(j * 32, 0, 2, h);
        c.fillRect(0, 5, w, 4);
        c.fillRect(0, h - 8, w, 4);
      }),
    );
    const masts = type === 4 ? [-10, 0, 10] : [-len * 0.65, len * 0.62];
    masts.forEach((x, i) => {
      const h = sail ? (i === 0 ? 20 : 24) : liner ? 18 : 15;
      line(g, oak, 0.18, [x, 3, 0], [x, h, 0]);
      line(g, black, 0.094, [x - 2, h - 3, 0], [x + 2, h - 3, 0]);
      for (let side of [-1, 1]) {
        line(g, black, 0.044, [x, h, 0], [x * 0.55, 3, side * 3.48]);
        line(g, black, 0.044, [x, h - 1, 0], [Math.sign(x) * len * 0.88, 3.18, side * 1.12]);
      }
      if (i) {
        const h0 = sail && i === 1 ? 19 : h - 0.6;
        for (let j = 0; j < 2; j++)
          cable(fittings, black, 0.031, [
            [x, h - 0.6, 0],
            [(x + masts[i - 1]) / 2, (h + h0) / 2 - 1.84 - j * 1.98, 0.3],
            [masts[i - 1], h0, 0],
          ]);
      }
      for (let side of [-1, 1]) {
        for (let j = -1; j <= 1; j++)
          line(fittings, black, 0.024, [x, h - 3.14, 0], [x + side * 2.3 + j * 1.24, 3, side * 3.28]);
        for (let j = 1; j < 14; j++) {
          const v = j / 14;
          line(
            fittings,
            black,
            0.022,
            [x + side * 2.3 * v - 1.24 * v, h - 3.14 - (h - 6.14) * v, side * 3.28 * v],
            [x + side * 2.3 * v + 1.24 * v, h - 3.14 - (h - 6.14) * v, side * 3.28 * v],
          );
        }
      }
      cyl(fittings, iron, x, h - 4, 0, 0.63, 0.23);
      cyl(fittings, oak, x, h - 3.7, 0, 0.57, 0.56);
      if (sail)
        for (let k = 0; k < 3; k++) {
          const w = (type === 4 ? 8.47 : 12.55) * (0.7 + k * 0.145),
            y = h - 2 - k * 4.27;
          line(g, oak, 0.115, [x - w / 2, y, 0], [x + w / 2, y, 0]);
          const cloth = new T.PlaneGeometry(w, 4, 15, 8),
            a = cloth.attributes.position;
          for (let v = 0; v < a.count; v++) {
            const u = a.getX(v),
              b = a.getY(v);
            a.setXYZ(
              v,
              u * (1 - b * 0.032),
              b - 0.38 * Math.cos((u * pi) / w),
              1.33 * Math.cos(b * 0.78) + 0.12 * Math.sin(u * 4.5) + 0.06 * Math.cos(u * 8),
            );
          }
          cloth.computeVertexNormals();
          mesh(g, cloth, canvasCloth, x, y - 2, 0.12).rotation.y = 0.22;
          for (let side of [-1, 1])
            line(fittings, black, 0.038, [x + w * 0.5 * side, y, 0], [x + side * 0.31 * w, 3.4, 3.6]);
        }
      const c = i ? jade : red;
      ball(g, c, x, h, 0, 0.27);
      glow(g, x, h + 0.08, 0.14, c.color, 5);
      const flag = new T.PlaneGeometry(2.77, 1.11, 12, 3),
        pos = flag.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        let u = pos.getX(j);
        pos.setY(j, pos.getY(j) + Math.sin(u * 3) * 0.1 - u * 0.12);
        pos.setZ(j, 0.34 * Math.sin(u * 3));
      }
      flag.computeVertexNormals();
      mesh(g, flag, i ? rust : cream, x + 1.34, h - 1, 0);
    });
    // Keep small hardware as a separate LOD; only resolve it at telescope scale.
    g.remove(fittings);
    root.add(fittings);
    batch(fittings);
    batch(g);
    const beacon = glow(
      root,
      sail ? -9 : freight ? -12 : 0,
      sail ? 4.1 : liner ? 9 : 6.7,
      4.1,
      0xffce78,
      11,
    );
    const smoke = [];
    if (!sail)
      for (let j = 0; j < (type === 5 ? 2 : 1); j++)
        for (let i = 0; i < 10; i++) {
          const puff = new T.Sprite(
            new T.SpriteMaterial({ map: bloom, color: 0x242333, opacity: 0.65, depthWrite: false }),
          );
          root.add(puff);
          smoke.push({ puff, x: (freight ? -15 : -3) - j * 7, y: liner ? 15 : 12, phase: i / 10 });
        }
    root.traverse((o) => {
      if (o.isMesh) o.layers.enable(1);
    });
    return { root, beacon, len, smoke, fittings };
  }
  function islands() {
    const g = group(scene),
      rock = stone;
    const boulder = chippedRock(1);
    const bluff = paint(0xb4afa7, 0.01, 0.92, granite);
    bluff.vertexColors = true;
    // Perpendicular cutouts keep distant tree crowns readable through the telescope.
    const crown = texture(128, 256, (c) => {
      const random = Nav.rng(932);
      c.fillStyle = '#22201a';
      c.fillRect(62, 12, 4, 244);
      for (let y = 208; y > 0; y -= 2) {
        for (const side of [-1, 1]) {
          const width = side * (4 + y * (0.09 + random() * 0.17));
          const shade = 32 + Math.floor(random() * 24);
          c.fillStyle = 'rgb(' + (shade - 15) + ',' + shade + ',' + (shade - 8) + ')';
          c.beginPath();
          c.moveTo(64, y);
          for (let k = 1; k <= 12; k++)
            c.lineTo(64 + (width * k) / 12, y + Math.abs(width) * k * 0.042 + random() * 10);
          c.lineTo(64, y + 18);
          c.fill();
        }
      }
    });
    const fir = new T.PlaneGeometry(2, 1),
      needles = new T.MeshBasicMaterial({ map: crown, alphaTest: 0.44, side: T.DoubleSide });
    const grove = Nav.rng(304);
    const grid = Array.from({ length: 65536 }, () => rand());
    function noise(x, y) {
      const i = Math.floor(x),
        j = Math.floor(y),
        u = x - i,
        v = y - j;
      const at = (a, b) => grid[(a & 255) + ((b & 255) << 8)];
      return (
        (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
        (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
      );
    }
    for (let j = 0; j < 14; j++) {
      const a = j * 0.421 + 0.59,
        r = 410 + rand() * 220,
        h = 19 + rand() * 53;
      const coast = group(g, r * Math.sin(a), -22, -r * Math.cos(a));
      coast.rotation.y = -a;
      const geo = new T.PlaneGeometry(285, 176, 69, 34);
      geo.rotateX(-pi / 2);
      let p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i) + rand() * 1.3,
          z = p.getZ(i) + rand();
        let y = 0;
        for (let k = 1; k <= 32; k *= 2) y += noise(x * k * 0.021 + j * 62, z * k * 0.02) / k;
        const ridge = x + 24 * Math.cos(z * 0.037 + j * 3);
        const falloff = Math.max(0, 1 - Math.hypot(ridge / 128, z / 83));
        const spine =
          0.76 +
          0.22 * Math.sin(j * 7 + x * 0.056 + z * 0.023) +
          0.18 * Math.cos(x * 0.092 - z * 0.03 + j);
        const bluffTop = Math.min(0.91, Math.pow(falloff, 0.54) * spine);

        p.setXYZ(i, x, bluffTop * h * (0.22 + 0.82 * y) - 9, z);
      }
      geo.computeVertexNormals();
      const uv = geo.attributes.uv;
      const colors = [],
        trees = [],
        normal = geo.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          z = p.getZ(i),
          y = p.getY(i);
        uv.setXY(i, (x + 0.27 * z) / 20, (y - 0.83 * z) / 16);
        const moss =
          T.MathUtils.smoothstep(normal.getY(i) + 0.26 * noise(0.07 * x, 0.08 * z), 0.76, 1.05) *
          T.MathUtils.smoothstep(y, 2, 9);
        const tone = 0.55 + 0.51 * noise(x * 0.11, z * 0.09);
        colors.push(tone * (1 - 0.64 * moss), tone * (1 - 0.45 * moss), tone * (1 - 0.67 * moss));
        if (moss > 0.43 && y < 41 && noise(x * 0.029 + j, z * 0.031) > 0.46 && grove() < 0.64) {
          const ht = 4 + grove() * 7;
          const matrix = new T.Matrix4()
            .makeScale(ht * 0.26, ht, ht * 0.26)
            .setPosition(x, y + ht * 0.31, z);
          trees.push(matrix, matrix.clone().multiply(new T.Matrix4().makeRotationY(pi / 2)));
        }
      }
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      mesh(coast, geo, bluff, 0, 0, 0);
      if (trees.length) {
        const stand = new T.InstancedMesh(fir, needles, trees.length);
        trees.forEach((m, i) => stand.setMatrixAt(i, m));
        coast.add(stand);
      }
      const hamlet = group(coast, 0, 1, 0);
      if (j % 3 === 0)
        for (let i = -5; i <= 5; i++) {
          const x = i * 10,
            z = 76 - Math.abs(x) * 0.082,
            y = 5 + Math.cos(i * 8) * 1.5;
          box(hamlet, i % 2 ? rust : cream, x, y / 2, z, 8.1, y, 7.5);
          for (let sign of [-1, 1]) {
            box(hamlet, iron, x, y + 0.92, z + sign * 1.99, 9, 0.56, 4.92).rotation.x = sign * 0.48;
            box(hamlet, black, x + sign * 2.05, y - 1.72, z + 3.78, 1.63, 1.75, 0.22);
            box(hamlet, warm, x + sign * 2.05, y - 1.72, z + 3.93, 1.26, 1.36, 0.13);
          }
          box(hamlet, stone, x + 2.6, y + 1.92, z, 1.1, 2.7, 1);
          box(hamlet, oak, x, 1.17, z + 3.81, 1.14, 2.4, 0.18);
        }
      if (j % 3 === 0) {
        box(coast, stone, 0, -0.53, 74, 123, 3.2, 19);
        for (let s of [-1, 1]) {
          const x = s * 52;
          cyl(hamlet, iron, x, 8, 81, 0.22, 15);
          line(hamlet, black, 0.124, [x, 15, 81], [x + 9, 16, 81]);
          line(hamlet, black, 0.095, [x, 15, 81], [x - 6, 6, 81]);
          line(hamlet, black, 0.064, [x + 9, 16, 81], [x + 9, 11, 81]);
        }
      }
      for (let i = -9; i <= 9; i++) {
        let x = i * 9,
          z = 62 - Math.abs(x) * 0.13;
        const cliff = mesh(coast, boulder, rock, x, -3, z, 9, rand() * 10 + 4, 16);
        cliff.rotation.z = rand() * 2;
        if (rand() > 0.48 || j % 3 === 0) continue;
        box(coast, stone, x, -0.7, z, 8, 3.2, 7);
        box(coast, cream, x, 4, z, 7, 8, 6);
        box(coast, iron, x, 8, z, 8, 1, 7);
        box(coast, warm, x, 6, z + 3.12, 2, 1, 0.31);
        glow(coast, x, 6, z + 3.6, 0xffac4b, 9);
      }
      batch(coast);
      coast.traverse((o) => {
        if (o.isMesh) o.layers.enable(1);
      });
    }
  }
  tower();
  islands();
  return {
    ships: Array.from({ length: 6 }, (_, i) => ship(i)),
    launch: () =>
      launchModels(scene, {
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
      }),
  };
}
