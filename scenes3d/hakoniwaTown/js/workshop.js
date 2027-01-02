'use strict';
// A batch belongs to a single moving part or district. Share the primitive
// buffers and bake local transforms into the instance data once, at load time.
function workshop(T) {
  const primitives = new Map(),
    pen = new T.Object3D();
  const color = new T.Color();
  const paint = new T.MeshLambertMaterial();
  const glow = new T.MeshBasicMaterial({ toneMapped: false });
  const glass = new T.MeshStandardMaterial({ metalness: 0.32, roughness: 0.23 });
  function kit(parent, name, x = 0, y = 0, z = 0, yaw = 0) {
    const node = new T.Group(),
      bins = new Map();
    node.position.set(x, y, z);
    node.rotation.y = yaw;
    node.name = name;
    parent.add(node);
    function place(key, create, tint, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, mat = paint) {
      if (!primitives.has(key)) primitives.set(key, create());
      let bin = bins.get(key + ':' + mat.id);
      if (!bin) {
        bin = { geo: primitives.get(key), mat, items: [] };
        bins.set(key + ':' + mat.id, bin);
      }
      pen.position.set(x, y, z);
      pen.rotation.set(rx, ry, rz, 'YXZ');
      pen.scale.set(w, h, d);
      pen.updateMatrix();
      bin.items.push([pen.matrix.clone(), tint]);
    }
    const box = (...args) => place('box', () => new T.BoxGeometry(), ...args);
    const round = (...args) => place('round', () => new T.SphereGeometry(1, 16, 10), ...args);
    const gem = (...args) => place('gem', () => new T.IcosahedronGeometry(1, 0), ...args);
    function cyl(c, x, y, z, r, h, top = r, n = 24, rx = 0, ry = 0, rz = 0, mat) {
      const ratio = Math.round((top / r) * 1000) / 1000;
      place(
        'c' + n + ':' + ratio,
        () => new T.CylinderGeometry(ratio, 1, 1, n),
        c,
        x,
        y,
        z,
        r,
        h,
        r,
        rx,
        ry,
        rz,
        mat
      );
    }
    function bar(c, a, b, r, mat) {
      const [x, y, z] = a,
        dx = b[0] - x,
        dy = b[1] - y,
        dz = b[2] - z;
      box(
        c,
        x + dx / 2,
        y + dy / 2,
        z + dz / 2,
        Math.hypot(dx, dy, dz),
        r,
        r,
        0,
        Math.atan2(-dz, dx),
        Math.atan2(dy, Math.hypot(dx, dz)),
        mat
      );
    }
    function finish() {
      for (const { geo, mat, items } of bins.values()) {
        const mesh = new T.InstancedMesh(geo, mat, items.length);
        for (let i = 0; i < items.length; i++) {
          mesh.setMatrixAt(i, items[i][0]);
          mesh.setColorAt(i, color.set(items[i][1]));
        }
        mesh.castShadow = mesh.receiveShadow = mat !== glow;
        node.add(mesh);
      }
      bins.clear();
      return node;
    }
    return { node, box, round, cyl, gem, bar, finish };
  }
  return { kit, glow, glass, paint };
}
