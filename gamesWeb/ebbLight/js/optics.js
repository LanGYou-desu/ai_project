'use strict';
// Periodic wave slopes in RG, crest height and aeration in BA. Mipmaps filter
// distant capillary waves before the fragment shader computes specular light.
function seaNormals(T) {
  const size = 512,
    mask = size - 1,
    random = Nav.rng(213);
  const data = new Uint8Array(size * size * 4),
    height = new Float32Array(size * size);
  for (let n = 4; n <= 256; n *= 2) {
    const grid = Float32Array.from({ length: n * n }, () => random() - 0.5);
    const smooth = (v) => v * v * (3 - 2 * v),
      w = Math.pow(4 / n, 0.88);
    for (let y = 0; y < size; y++) {
      const j = (y * n) / size,
        b = j | 0,
        v = smooth(j - b),
        c = (b + 1) % n;
      for (let x = 0; x < size; x++) {
        const i = (x * n) / size,
          a = i | 0,
          u = smooth(i - a),
          d = (a + 1) % n;
        height[y * size + x] +=
          w *
          ((1 - v) * ((1 - u) * grid[b * n + a] + u * grid[b * n + d]) +
            v * ((1 - u) * grid[c * n + a] + u * grid[c * n + d]));
      }
    }
  }
  const h = (x, y) => height[(x & mask) + size * (y & mask)];
  const byte = (x) => Math.min(255, Math.max(0, 128 + x));
  for (let y = 0, i = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      data[i++] = byte((h(x - 1, y) - h(x + 1, y)) * 1650);
      data[i++] = byte((h(x, y - 1) - h(x, y + 1)) * 1650);
      data[i++] = byte(h(x, y) * 155);
      data[i++] = byte((random() - 0.5) * 255);
    }
  const tex = new T.DataTexture(data, size, size);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.anisotropy = 2;
  tex.needsUpdate = true;
  return tex;
}
// Only above-water scenery is on layer 1. Project reflected world positions,
// not screen coordinates, so a moving camera can reuse the last capture.
function seaMirror(T, renderer, scene, u) {
  const camera = new T.PerspectiveCamera(),
    m = new T.Matrix4(),
    v = new T.Vector3(),
    origin = new T.Vector3();
  const plane = new T.Plane(),
    clip = new T.Vector4(),
    q = new T.Vector4(),
    bias = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const target = new T.WebGLRenderTarget(560, 320, { depthBuffer: true });
  camera.layers.set(1);
  let last = -10;
  return function (cam, time, quality, force) {
    if (quality < 0.7) {
      u.mirrorOn.value = 0;
      return;
    }
    if (!force && time > last && time - last < (quality < 1 ? 0.11 : 0.065)) return;
    last = time;
    target.setSize(
      Math.round(Math.min(768, 420 * cam.aspect) * quality),
      Math.round(Math.min(640, 768 / cam.aspect, 420) * quality),
    );
    cam.getWorldDirection(v);
    v.y *= -1;
    origin.copy(cam.position);
    origin.y = -44 - origin.y;
    camera.position.copy(origin);
    camera.up.set(0, 1, 0).applyQuaternion(cam.quaternion);
    camera.up.x *= -1;
    camera.up.z *= -1;
    camera.lookAt(v.add(origin));
    camera.updateMatrixWorld(true);
    camera.fov = cam.fov * 1.12;
    camera.aspect = cam.aspect;
    camera.far = 1250;
    camera.updateProjectionMatrix();
    // Move the near clipping plane to the sea surface so the underwater
    // foundations never obscure reflections of the buildings above them.
    plane.setComponents(0, 1, 0, 22).applyMatrix4(camera.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const p = camera.projectionMatrix.elements;
    q.set(Math.sign(clip.x) / p[0], Math.sign(clip.y) / p[5], -1, (1 + p[10]) / p[14]);
    const divisor = clip.dot(q);
    if (divisor < 0.001) {
      u.mirrorOn.value = 0;
      return;
    }
    clip.multiplyScalar(2 / divisor);
    p[2] = clip.x;
    p[6] = clip.y;
    p[10] = clip.z + 1;
    p[14] = clip.w;
    m.multiplyMatrices(bias, camera.projectionMatrix).multiply(camera.matrixWorldInverse);
    u.mirrorMatrix.value.copy(m);
    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 0);
    const shadowPending = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false;
    renderer.render(scene, camera);
    renderer.shadowMap.needsUpdate = shadowPending;
    renderer.setRenderTarget(null);
    renderer.setClearColor(0, 1);
    u.mirrorMap.value = target.texture;
    u.mirrorOn.value = 1;
  };
}

// Store the surf zone once per route. A single filtered lookup replaces a loop
// over all the reefs in every water fragment.
function coastMask(T) {
  const size = 768,
    span = 384,
    field = new Uint8Array(size * size);
  const tex = new T.DataTexture(field, size, size, T.RedFormat);
  tex.magFilter = tex.minFilter = T.LinearFilter;
  let route;
  function bake(i) {
    if (i === route) return;
    route = i;
    field.fill(0);
    const rocks = i < 0 ? [] : Pilot.missions[i].rocks;
    for (const { x, z, r } of [{ x: 0, z: 0, r: 9 }, ...rocks]) {
      const cx = Math.round((x / span + 0.5) * size),
        cy = Math.round((z / span + 0.5) * size);
      const range = Math.ceil((r + 6) * 2);
      for (let y = -range; y <= range; y++)
        for (let dx = -range; dx <= range; dx++) {
          const a = Math.atan2(y, dx);
          const radius = r * (0.91 + 0.085 * Math.sin(5 * a + x) + 0.065 * Math.cos(8 * a - z));
          const d = Math.max(0, Math.hypot(dx, y) * 0.5 - radius);
          const k = (y + cy) * size + cx + dx;
          field[k] = Math.max(field[k], Math.round(255 * Math.exp(-d * 0.58)));
        }
    }
    tex.needsUpdate = true;
  }
  bake(-1);
  return { tex, bake };
}

// One indexed mesh per wing. Dark outer primaries distinguish the wingtips
// even at the two telescope magnifications.
function makeGulls(T, scene) {
  const white = new T.MeshStandardMaterial({ color: 0xc9c7bf, roughness: 0.83, side: T.DoubleSide });
  const black = new T.MeshStandardMaterial({ color: 0x18212b, side: T.DoubleSide });
  const bill = new T.MeshStandardMaterial({ color: 0xe19537 });
  const body = new T.SphereGeometry(1, 10, 7);
  function part(g, m, x, y, z, w, h, d) {
    const o = new T.Mesh(body, m);
    o.scale.set(w, h, d);
    o.position.set(x, y, z);
    g.add(o);
  }
  const wings = [-1, 1].map((s) => {
    const geo = new T.BufferGeometry(),
      pts = [],
      indices = [];
    for (const [x, y, left, right] of [
      [0, 0, -0.09, 0.14],
      [0.17, 0.06, -0.14, 0.134],
      [0.39, 0.142, -0.17, 0.076],
      [0.52, 0.127, -0.142, 0.061],
      [0.72, 0.07, -0.02, 0.077],
      [0.845, -0.007, 0.056, 0.128],
      [0.966, -0.06, 0.154, 0.169],
    ]) {
      pts.push(s * x, y, left, s * x, y + 0.024, (left + right) / 2, s * x, y, right);
    }
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 2; j++) {
        const k = i * 3 + j;
        indices.push(k, k + 3, k + 1, k + 1, k + 3, k + 4);
      }
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    geo.setIndex(indices);
    geo.addGroup(0, 48, 0);
    geo.addGroup(48, 24, 1);
    geo.computeVertexNormals();
    return geo;
  });
  return Array.from({ length: 10 }, (_, i) => {
    const g = new T.Group();
    scene.add(g);
    for (const wing of wings) g.add(new T.Mesh(wing, [white, black]));
    part(g, white, 0, 0, 0, 0.073, 0.073, 0.26);
    part(g, white, 0, 0.025, -0.206, 0.063, 0.061, 0.094);
    part(g, bill, 0, 0.018, -0.306, 0.024, 0.018, 0.077);
    part(g, white, 0, 0, 0.24, 0.102, 0.015, 0.163);
    return g;
  });
}
