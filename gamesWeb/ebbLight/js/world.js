'use strict';
function World(canvas) {
  const T = THREE,
    rad = Math.PI / 180;
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(65, 1, 0.15, 3000);
  const tex = document.querySelector('#clouds');
  const u = seascape(scene, tex),
    capture = seaMirror(T, renderer, scene, u);
  const env = new T.Texture(tex);
  env.mapping = T.EquirectangularReflectionMapping;
  env.colorSpace = T.SRGBColorSpace;
  env.needsUpdate = true;
  const cold = new T.Texture(document.getElementById('stormclouds'));
  cold.mapping = T.EquirectangularReflectionMapping;
  cold.colorSpace = T.SRGBColorSpace;
  cold.needsUpdate = true;
  scene.environment = env;
  const ambient = new T.HemisphereLight(0xfff1dc, 0x8fa4bd, 1.45),
    sun = new T.DirectionalLight(0xffcc93, 2.6);
  scene.add(ambient, sun);
  ambient.layers.enable(1);
  sun.layers.enable(1);
  sun.castShadow = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.1, far: 60 });
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.013;
  sun.shadow.mapSize.set(1024, 1024);
  const { ships, launch } = workshop(scene);
  let renderLaunch;
  const beam = new T.Mesh(
    new T.CylinderGeometry(15, 0.16, 230, 48, 1, true),
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { strength: { value: 1 } },
      vertexShader: `varying vec2 v;varying vec3 N,V;void main(){v=uv;N=normalMatrix*normal;
          vec4 pos=modelViewMatrix*vec4(position,1.);V=-pos.xyz;gl_Position=projectionMatrix*pos;}`,
      fragmentShader: `varying vec2 v;varying vec3 N,V;uniform float strength;
        void main(){
          float edge=abs(dot(normalize(N),normalize(V)));
          float soft=pow(smoothstep(.0,.99,edge),1.7);
          gl_FragColor=vec4(1.,.79,.45,strength*(.13+.21*soft)*edge*pow(1.-v.y,2.1));
        }`,
    }),
  );
  beam.geometry.translate(0, 115, 0);
  beam.position.y = 2.24;
  scene.add(beam);
  const rainGeo = new T.BufferGeometry(),
    rains = [];
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 24 - 12,
      y = Math.random() * 14 - 6,
      z = Math.random() * 24 - 12;
    rains.push(x, y, z, x + 0.063, y - 0.29, z);
  }
  rainGeo.setAttribute('position', new T.Float32BufferAttribute(rains, 3));
  const rain = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({ color: 0xcce6ff, transparent: true, opacity: 0.23, depthWrite: false }),
  );
  scene.add(rain);
  const birds = makeGulls(T, scene),
    beach = coastMask(T);
  u.surf.value = beach.tex;
  const player = { x: 0, z: -2.32, yaw: 0, pitch: -5, zoom: 0, beam: 0, lit: 0, keys: {}, bob: 0 };
  let fleet = [],
    watch = -1,
    quality = 1,
    elapsed = 0;
  function resize(q = quality) {
    quality = q;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6) * quality);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', () => resize());
  function load(n, force = false) {
    if (watch === n && !force) return;
    watch = n;
    fleet = Nav.fleet(n);
    elapsed = 0;
    const w = Watches[n].weather,
      night = w === '夜航' ? 1 : w === '风暴' ? 0.75 : w === '阵雨' ? 0.48 : w === '薄雾' ? 0.18 : 0;
    const storm = w === '风暴' ? 1 : w === '阵雨' ? 0.66 : 0;
    u.mist.value = w === '薄雾' ? 0.84 : 0;
    u.night.value = night;
    scene.environment = night > 0.3 ? cold : env;
    u.storm.value = storm;
    u.swell.value = 0.86 + storm * 0.72;
    u.sun.value = (n * 73 + 16) * rad;
    scene.fog = new T.FogExp2(
      night > 0.5 ? 0x34465b : w === '薄雾' ? 0x81959e : storm ? 0x415462 : 0x706b76,
      w === '薄雾' ? 0.00355 : 0.00231 + storm * 0.0006,
    );
    ambient.intensity = 1.55 - 0.84 * night;
    ambient.color.set(night > 0.5 ? 0xaaccff : 0xfff0de);
    sun.color.set(night > 0.5 ? 0x91bfff : 0xffcc92);
    sun.intensity = 2.73 - night * 1.73;
    sun.position.set(16 * Math.sin(u.sun.value), 6, -16 * Math.cos(u.sun.value));
    renderer.shadowMap.needsUpdate = true;
    rain.visible = storm > 0;
    player.lit = 0;
    player.x = 0;
    player.z = -2.32;
    player.yaw = (n * 73) % 360;
    player.pitch = -5;
    if (n) {
      player.x = Math.sin(player.yaw * rad) * 3.27;
      player.z = -Math.cos(player.yaw * rad) * 3.27;
      if (player.z < -2.25) {
        player.x = 0;
        player.z = -2.32;
      }
    }
  }
  function look(dx, dy) {
    player.yaw = Nav.mod(player.yaw + dx, 360);
    player.pitch = Math.max(-78, Math.min(80, player.pitch + dy));
  }
  function move(dt) {
    const p = player,
      k = p.keys,
      down = (key) => Number(!!k[key]);
    const turn = dt * (p.zoom ? 12 : 74);
    look(turn * (down('ArrowRight') - down('ArrowLeft')), turn * (down('ArrowUp') - down('ArrowDown')));
    if (p.zoom) return;
    const f = down('KeyW') - down('KeyS'),
      s = down('KeyD') - down('KeyA'),
      a = p.yaw * rad;
    const speed = ((k.ShiftLeft ? 3.9 : 2.38) * dt) / Math.max(1, Math.hypot(f, s));
    let x = p.x + (Math.sin(a) * f + Math.cos(a) * s) * speed,
      z = p.z + (Math.sin(a) * s - Math.cos(a) * f) * speed;
    for (let [ox, oz, r] of [
      [0, 0, 1.98],
      [-1.63, -3.65, 1.06],
      [1.58, -3.72, 0.64],
    ]) {
      const len = Math.hypot(x - ox, z - oz);
      if (len < r) {
        x = ox + ((x - ox) * r) / len;
        z = oz + ((z - oz) * r) / len;
      }
    }
    const l = Math.max(1, Math.hypot(x, z) / 4.66);
    p.x = x / l;
    p.z = z / l;
    p.bob += f || s ? dt * 9 : 0;
  }
  function update(dt, reduced, pilot = null, answered = 0) {
    const p = player;
    elapsed += dt;
    u.clock.value = elapsed;
    let time = elapsed;
    u.flash.value =
      !reduced && u.storm.value === 1
        ? Math.pow(Math.max(0, Math.sin(time * 0.39)), 180) * (0.28 + 0.21 * Math.cos(time * 39))
        : 0;
    rain.position.set(pilot?.x || 0, (pilot ? -19 : 3) - ((time * 12) % 5), pilot?.z || 0);
    for (let [i, b] of birds.entries()) {
      const a = time * 0.091 + i * 0.115 + Math.sin(i * 13) * 0.082;
      b.position.set(
        Math.sin(a) * 59 + Math.sin(i * 2) * 5,
        7 + Math.sin(i * 16) * 4 + Math.sin(time * 0.73 + i * 7),
        -Math.cos(a) * 59 + i * 1.66,
      );
      b.rotation.y = -a - Math.PI / 2;
      b.rotation.z = Math.cos(a) * 0.3;
      b.children[0].rotation.z =
        Math.sin(time * 5.5 + i * 7) * (0.14 + 0.28 * Math.max(0, Math.sin(time * 0.87 + i)));
      b.children[1].rotation.z = -b.children[0].rotation.z;
    }
    for (let [i, f] of fleet.entries()) {
      const { root, beacon, len, smoke, fittings } = ships[f.type];
      for (let { puff, x, y, phase } of smoke) {
        const age = (time * 0.117 + phase) % 1;
        puff.position.set(x - age * age * 23, y + age * 13, Math.sin(age * 8));
        puff.scale.setScalar(6 + age * 13);
        puff.material.opacity = 0.6 * (1 - age);
      }
      f.angle = Nav.mod(f.bearing + Math.sin(time * 0.073 + i) * f.drift, 360);
      const a = f.angle * rad;
      const range = f.range + (pilot ? 64 : 0);
      const confirmed = i < answered;
      beacon.material.color.set(confirmed ? 0x55ffac : 0xffce78);
      beacon.scale.setScalar(confirmed ? 17 : 11);
      root.position.set(
        range * Math.sin(a),
        -22 + Math.sin(time * 1.26 + i) * 0.38,
        -range * Math.cos(a),
      );
      fittings.visible =
        !!p.zoom || (!!pilot && Math.hypot(pilot.x - root.position.x, pilot.z - root.position.z) < 165);
      root.rotation.set(
        Math.sin(time + i) * 0.034,
        -a + 0.26 * Math.cos(i),
        Math.sin(time * 0.92 + i) * 0.024,
        'YXZ',
      );
      u.boats.value[i].set(root.position.x, root.position.z, len);
      beacon.material.opacity = 0.45 + 0.52 * Math.pow(Math.max(0, Math.sin(time * 3 + i)), 5);
      f.pitch = -Math.atan2(16.5, f.range - 5) / rad;
    }
    const a = p.yaw * rad;
    if (p.zoom) camera.position.set(Math.sin(a) * 5.19, 1.62, -Math.cos(a) * 5.19);
    else camera.position.set(p.x, 1.62 + (reduced ? 0 : Math.sin(p.bob) * 0.024), p.z);
    camera.rotation.set(p.pitch * rad, -a, 0, 'YXZ');
    const fov = p.zoom === 2 ? 7 : p.zoom ? 14 : 64;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const light = p.lit > 0 ? p.beam * rad : time * 0.14 + 2;
    p.lit = Math.max(0, p.lit - dt);
    u.lamp.value.set(Math.sin(light), -Math.cos(light), p.lit ? 1 : 0.36);
    beam.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      new T.Vector3(Math.sin(light), p.lit ? -0.112 : 0.011, -Math.cos(light)).normalize(),
    );
    beam.material.uniforms.strength.value = p.lit ? (p.zoom ? 0.17 : 1.32) : 0.39 + u.storm.value * 0.4;
    if (pilot && !renderLaunch) renderLaunch = launch();
    if (renderLaunch) renderLaunch(pilot, camera, time, u.swell.value, reduced);
    u.launch.value.set(
      pilot?.x || 0,
      pilot?.z || 0,
      pilot ? pilot.yaw * rad : 0,
      pilot ? pilot.speed : 0,
    );
    u.underway.value = pilot ? 1 : 0;
    beach.bake(pilot ? pilot.i : -1);
    capture(camera, time, quality, dt === 0);
    renderer.render(scene, camera);
  }
  function target() {
    return fleet.findIndex(
      (f) =>
        Math.abs(Nav.diff(player.yaw, f.angle)) < Math.atan2(ships[f.type].len * 0.93, f.range) / rad &&
        Math.abs(player.pitch - f.pitch) < 2.75,
    );
  }
  return {
    stats: () => [renderer.info.render.calls, renderer.info.render.triangles],
    player,
    load,
    look,
    move,
    resize,
    update,
    target,
    get fleet() {
      return fleet;
    },
  };
}
