'use strict';
function startTown(T) {
  const el = (id) => document.getElementById(id),
    canvas = el('scene');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(35, 1, 0.3, 620);
  scene.fog = new T.Fog(0xc0e7ef, 103, 212);
  const sun = new T.DirectionalLight(0xffecc4, 2.32);
  sun.position.set(-25, 51, 24);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 2, far: 122 });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.027;
  sun.shadow.bias = -0.00018;
  const sky = new T.HemisphereLight(0xfffcfc, 0xc4ab9a, 1.8);
  scene.add(sky, sun);
  const h = clockHarbor(T, scene),
    ocean = lagoon(T, scene, h),
    animate = harborLife(T, scene, h);
  const views = [
    [0, 6.8, 0, 0.28, 0.51, 85],
    [-1, 13, -5, -0.39, 0.21, 39],
    [0, 3, 13, 0.05, 0.22, 31],
    [17, 7, 12.7, 0.6, 0.22, 31],
    [0, 0, 0, 0.18, 0.54, 6.2],
  ];
  const state = { view: 0, person: 0, minute: 579, playing: true, move: true, fx: true, auto: false };
  const desired = new T.Vector3(),
    target = new T.Vector3();
  let yaw = 0,
    pitch = 0,
    radius = 0,
    a,
    b,
    r;
  const viewsUI = [...document.querySelectorAll('[data-v]')];
  function view(i, snap = false) {
    if (!snap && i === 4 && state.view === 4) state.person = (state.person + 1) % h.routes.length;
    state.view = i;
    document.body.classList.toggle('detail', i > 0);
    const [x, y, z, v, p, d] = views[i];
    desired.set(x, y, z);
    a = v;
    b = p;
    r = d * Math.max(1, (i === 0 ? 1.29 : 0.81) / camera.aspect);
    if (snap) {
      target.copy(desired);
      yaw = a;
      pitch = b;
      radius = r;
    }
    viewsUI.forEach((node, n) => node.setAttribute('aria-pressed', String(n === i)));
  }
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.8));
    renderer.setSize(innerWidth, innerHeight, false);
    scene.fog.near = Math.max(103, 96 / camera.aspect);
    scene.fog.far = scene.fog.near + 115;
    view(state.view, true);
  }
  resize();
  window.addEventListener('resize', resize);
  viewsUI.forEach((node, i) => (node.onclick = () => view(i)));
  function toggle(k) {
    state[k] = !state[k];
    el(k).setAttribute('aria-pressed', String(state[k]));
  }
  for (const k of ['auto', 'move', 'fx']) {
    el(k).setAttribute('aria-pressed', String(state[k]));
    el(k).onclick = () => toggle(k);
  }
  const pointers = new Map(),
    clamp = T.MathUtils.clamp;
  function zoom(s) {
    r = clamp(r * s, 4, Math.max(129, 132 / camera.aspect));
  }
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(0.001 * e.deltaY));
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
    if (state.auto) toggle('auto');
  };
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => pointers.delete(e.pointerId);
  canvas.onpointermove = (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    pointers.set(e.pointerId, e);
    const dx = e.clientX - prev.clientX,
      dy = e.clientY - prev.clientY;
    if (pointers.size === 2) {
      const other = [...pointers.values()].find((q) => q !== e);
      const dist = (q) => Math.max(1, Math.hypot(q.clientX - other.clientX, q.clientY - other.clientY));
      zoom(dist(prev) / dist(e));
    } else if (e.buttons === 2) {
      desired.x -= r * (dx * Math.cos(a) + dy * Math.sin(a)) * 0.001;
      desired.z += r * (dx * Math.sin(a) - dy * Math.cos(a)) * 0.001;
    } else {
      a -= dx * 0.006;
      b = clamp(b + dy * 0.006, 0.065, 1.42);
    }
  };
  el('pause').onclick = () => {
    state.playing = !state.playing;
    el('pause').textContent = state.playing ? 'Ⅱ' : '▶';
    el('pause').setAttribute('aria-label', state.playing ? '暂停时间' : '继续时间');
  };
  el('hour').oninput = (e) => (state.minute = Number(e.target.value));
  el('dawn').onclick = () => (state.minute = [390, 600, 1065, 1260].find((v) => v > state.minute + 4) ?? 390);
  const details = document.querySelector('details');
  document.addEventListener('pointerdown', (e) => {
    if (!details.contains(e.target)) details.open = false;
  });
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      if (details.open) details.open = false;
      else view(0);
    }
    if (e.code === 'Space' && !e.repeat && e.target === document.body) {
      e.preventDefault();
      el('pause').click();
    }
  });
  el('shot').onclick = () => {
    renderer.render(scene, camera);
    const link = document.createElement('a');
    link.download = 'Clock-Harbor.png';
    link.href = canvas.toDataURL();
    link.click();
  };
  el('full').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
  const daySky = new T.Color(0xb9e6ed),
    darkSky = new T.Color(0x162347),
    duskSky = new T.Color(0xffac81);
  const dir = new T.Vector3(),
    look = new T.Vector3();
  let last = 0,
    t = 0,
    id = 0,
    lastMinute = -1;
  function frame(now) {
    const dt = Math.min(0.06, (now - last) / 1000);
    last = now;
    if (state.move) t += dt;
    if (state.auto) a += dt * 0.104;
    if (state.playing) state.minute = (state.minute + dt * Number(el('rate').value) * 8) % 1440;
    const min = Math.floor(state.minute),
      hour = state.minute / 60;
    const elevation = Math.sin(((hour - 6) * Math.PI) / 12);
    const day = T.MathUtils.smoothstep(elevation, -0.17, 0.23),
      dusk = Math.exp(-elevation * elevation * 39);
    if (min !== lastMinute) {
      lastMinute = min;
      el('clock').textContent = [Math.floor(min / 60), min % 60]
        .map((n) => String(n).padStart(2, '0'))
        .join(':');
      el('hour').value = min;
      el('dawn').textContent = day < 0.4 ? '☾' : '☀';
      document.body.classList.toggle('night', day < 0.4);
    }
    scene.fog.color
      .copy(darkSky)
      .lerp(daySky, day)
      .lerp(duskSky, dusk * 0.74);
    scene.background = scene.fog.color;
    sky.intensity = 0.64 + day * 1.39;
    sky.color.setRGB(0.29 + 0.71 * day, 0.46 + 0.54 * day, 1);
    sun.intensity = 0.24 + day * 2.16;
    sun.color.setRGB(1, 0.88 - 0.48 * dusk, 0.68 - 0.49 * dusk);
    ocean.time.value = t;
    ocean.day.value = day;
    ocean.sunset.value = dusk;
    h.glow.color.setRGB(1, 0.91 - 0.16 * day, 0.76 - 0.32 * day);
    animate(t, hour, day, state.fx);
    if (state.view === 4) {
      desired.copy(h.routes[state.person].position);
      desired.y += 1.04;
    }
    const f = 1 - Math.exp(-dt * 5);
    yaw += (a - yaw) * f;
    pitch += (b - pitch) * f;
    radius += (r - radius) * f;
    target.lerp(desired, f);
    look.copy(target);
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    camera.position.copy(look).addScaledVector(dir, radius);
    camera.lookAt(look);
    renderer.render(scene, camera);
    id = requestAnimationFrame(frame);
  }
  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(id);
    id = 0;
  });
  window.addEventListener('pageshow', () => {
    if (!id) {
      last = performance.now();
      id = requestAnimationFrame(frame);
    }
  });
  frame(0);
  return { scene, renderer, camera, state, view, harbor: h };
}
try {
  window.town = startTown(THREE);
} catch (error) {
  document.getElementById('error').hidden = false;
  document.getElementById('error').textContent = '小镇未能载入，请检查浏览器的 WebGL 支持。';
  console.error(error);
}
