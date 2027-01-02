export { Atelier, reflection, planeVertex, planeFragment, orbitControls };
function Atelier(T, scene) {
  const pi = Math.PI,
    V = (...a) => new T.Vector3(...a),
    tint = new T.Color(),
    pen = new T.Object3D();
  let seed = 8471;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const geo = new Map(),
    body = new T.MeshLambertMaterial(),
    lit = new T.MeshBasicMaterial();
  function batch(name, x = 0, y = 0, z = 0, ry = 0, parent = scene) {
    const root = new T.Group(),
      bins = new Map();
    root.name = name;
    root.position.set(x, y, z);
    root.rotation.y = ry;
    parent.add(root);
    function put(key, make, c, x, y, z, w, h, d, ry = 0, rz = 0, rx = 0, m = body) {
      if (!geo.has(key)) geo.set(key, make());
      const k = key + '_' + m.id;
      if (!bins.has(k)) bins.set(k, { geometry: geo.get(key), m, parts: [] });
      pen.position.set(x, y, z);
      pen.scale.set(w, h, d);
      pen.rotation.set(rx, ry, rz, 'YXZ');
      pen.updateMatrix();
      bins.get(k).parts.push([pen.matrix.clone(), c]);
    }
    const box = (...a) => put('b', () => new T.BoxGeometry(), ...a);
    const gem = (...a) => put('g', () => new T.IcosahedronGeometry(1, 0), ...a);
    const ball = (...a) => put('s', () => new T.SphereGeometry(1, 16, 10), ...a);
    function cyl(c, x, y, z, r, h, m = body, top = 1, rz = 0, rx = 0, n = 16) {
      put('d' + top + ':' + n, () => new T.CylinderGeometry(top, 1, 1, n), c, x, y, z, r, h, r, 0, rz, rx, m);
    }
    function beam(c, a, b, w, m = body) {
      let [x, y, z] = a,
        X = b[0] - x,
        Y = b[1] - y,
        Z = b[2] - z;
      box(
        c,
        x + X / 2,
        y + Y / 2,
        z + Z / 2,
        Math.hypot(X, Y, Z) + w * 0.32,
        w,
        w,
        Math.atan2(-Z, X),
        Math.atan2(Y, Math.hypot(X, Z)),
        0,
        m
      );
    }
    function finish() {
      for (const { geometry, m, parts } of bins.values()) {
        const mesh = new T.InstancedMesh(geometry, m, parts.length);
        parts.forEach(([matrix, c], i) => {
          mesh.setMatrixAt(i, matrix);
          mesh.setColorAt(i, tint.set(c));
        });
        mesh.castShadow = mesh.receiveShadow = m === body;
        root.add(mesh);
      }
      bins.clear();
      return root;
    }
    return { root, box, beam, cyl, ball, gem, finish };
  }
  const quad = new T.PlaneGeometry(1, 1),
    maps = new Map();
  function plaque(parent, x, y, z, w, h, angle, id, draw) {
    if (!maps.has(id)) {
      const cv = document.createElement('canvas');
      cv.width = Math.max(96, Math.round(768 * Math.min(1, w / h)));
      cv.height = Math.max(96, Math.round(768 * Math.min(1, h / w)));
      draw(cv.getContext('2d'), cv.width, cv.height);
      const tex = new T.CanvasTexture(cv);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      maps.set(id, new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.1 }));
    }
    const mesh = new T.Mesh(quad, maps.get(id));
    mesh.scale.set(w, h, 1);
    mesh.position.set(x, y, z);
    mesh.rotation.y = angle;
    parent.add(mesh);
    return mesh;
  }
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d'),
    gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [u, a] of [
    [0, 1],
    [0.12, 0.56],
    [0.39, 0.16],
    [0.7, 0.035],
    [1, 0],
  ])
    gradient.addColorStop(u, 'rgba(255,255,255,' + a + ')');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 128, 128);
  const haloTex = new T.CanvasTexture(cv);
  function halo(parent, x, y, z, size, color, power = 0.56) {
    const m = new T.SpriteMaterial({
      map: haloTex,
      color,
      opacity: power,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const spr = new T.Sprite(m);
    spr.position.set(x, y, z);
    spr.scale.set(size, size, 1);
    parent.add(spr);
    return spr;
  }
  return { batch, pi, V, rand, lit, body, plaque, halo };
}
// Use the same scene from a camera reflected across y=0. Sampling in
// projected world coordinates keeps highlights attached as the viewer moves.
function reflection(T, renderer, scene, camera, ground, quality = 0.55) {
  const buffer = new T.WebGLRenderTarget(1, 1),
    mirror = new T.PerspectiveCamera();
  const matrix = new T.Matrix4(),
    dir = new T.Vector3(),
    up = new T.Vector3();
  const water = ground.material.uniforms;
  water.mirrorMap = { value: buffer.texture };
  water.matrix = { value: matrix };
  function resize() {
    const w = Math.min(1360, Math.ceil(innerWidth * quality)),
      h = Math.ceil((w * innerHeight) / innerWidth);
    buffer.setSize(w, h);
  }
  resize();
  addEventListener('resize', resize);
  return () => {
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.position.copy(camera.position);
    mirror.position.y *= -1;
    camera.getWorldDirection(dir);
    dir.y *= -1;
    up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    up.y *= -1;
    mirror.up.copy(up);
    mirror.lookAt(dir.add(mirror.position));
    mirror.updateMatrixWorld();
    matrix.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
    ground.visible = false;
    renderer.setRenderTarget(buffer);
    renderer.render(scene, mirror);
    renderer.setRenderTarget(null);
    ground.visible = true;
  };
}
const planeVertex = `
 uniform mat4 matrix;
 varying vec4 ref;
 varying vec3 point;
 void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  point=world.xyz;
  ref=matrix*world;
  gl_Position=projectionMatrix*viewMatrix*world;
 }`;
const planeFragment = `
 uniform sampler2D mirrorMap;
 uniform float time;
 varying vec4 ref;
 varying vec3 point;
 float hash(vec2 p){
   vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
 }
 float noise(vec2 p){
  vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }`;

function orbitControls(T, canvas, camera, presets) {
  const target = new T.Vector3(),
    to = new T.Vector3();
  const down = new Map(),
    held = new Set();
  let a = 0,
    b = 0,
    r = 1,
    A = 0,
    P = 0,
    R = 1,
    index = 0,
    auto = false;
  const clamp = T.MathUtils.clamp;
  function choose(i, snap = false) {
    index = i;
    const [x, y, z, angle, pitch, dist, ratio] = presets[i];
    to.set(x, y, z);
    A = angle;
    P = pitch;
    R = dist * Math.max(1, (ratio || 1) / camera.aspect);
    if (snap) {
      target.copy(to);
      a = A;
      b = P;
      r = R;
    }
    document
      .querySelectorAll('[data-v]')
      .forEach((n) => n.setAttribute('aria-pressed', String(+n.dataset.v === index)));
  }
  for (const e of document.querySelectorAll('[data-v]')) e.onclick = () => choose(+e.dataset.v);
  function zoom(f) {
    R = clamp(R * f, presets.min, presets.max);
  }
  function pan(x, z) {
    to.x += Math.cos(A) * x + Math.sin(A) * z;
    to.z += -Math.sin(A) * x + Math.cos(A) * z;
    to.x = clamp(to.x, -presets.span, presets.span);
    to.z = clamp(to.z, -presets.span, presets.span);
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(e.deltaY * 0.001));
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    auto = false;
    canvas.setPointerCapture(e.pointerId);
    down.set(e.pointerId, e);
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = (e) => down.delete(e.pointerId);
  canvas.onpointermove = (e) => {
    const p = down.get(e.pointerId);
    if (!p) return;
    down.set(e.pointerId, e);
    if (down.size === 2) {
      const other = [...down.values()].find((q) => q !== e);
      const d = (q) => Math.max(1, Math.hypot(other.clientX - q.clientX, other.clientY - q.clientY));
      zoom(d(p) / d(e));
      return;
    }
    const dx = e.clientX - p.clientX,
      dy = e.clientY - p.clientY;
    if (e.buttons === 2) pan((-dx * r) / innerHeight, (dy * r) / innerHeight);
    else {
      A -= dx * 0.0041;
      P = clamp(P + dy * 0.004, 0.021, 1.397);
    }
  };
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    held.add(e.code);
    if (e.repeat) return;
    if (e.code === 'KeyH') document.body.classList.toggle('hide');
    if (e.code === 'Escape') choose(0);
    if (/^Digit[1-9]$/.test(e.code) && presets[+e.key - 1]) choose(+e.key - 1);
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => held.clear());
  const tour = document.querySelector('#tour');
  if (tour) tour.onclick = () => (auto = !auto);
  function update(dt) {
    if (auto) A += dt * 0.069;
    if (tour) tour.setAttribute('aria-pressed', String(auto));
    const speed = dt * R * 0.59,
      axis = (a, b) => Number(held.has('Key' + a)) - Number(held.has('Key' + b));
    if (held.size) {
      pan(axis('D', 'A') * speed, axis('S', 'W') * speed);
      to.y = clamp(to.y + axis('E', 'Q') * speed, 0.14, presets.span);
    }
    const f = 1 - Math.exp(-dt * 5.1);
    a += (A - a) * f;
    b += (P - b) * f;
    r += (R - r) * f;
    target.lerp(to, f);
    camera.position.set(
      target.x + r * Math.cos(b) * Math.sin(a),
      target.y + r * Math.sin(b),
      target.z + r * Math.cos(b) * Math.cos(a)
    );
    camera.lookAt(target);
  }
  const resize = () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    choose(index, true);
    update(0);
  };
  addEventListener('resize', resize);
  resize();
  return {
    choose,
    update,
    focus: (p) => {
      to.copy(p);
      R = Math.min(R, presets[0][5] * 0.5);
    },
  };
}
