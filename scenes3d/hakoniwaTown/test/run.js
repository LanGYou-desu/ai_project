'use strict';
const assert = require('node:assert/strict');
const { createWorld } = require('./stub');
const w = createWorld(),
  { el, places, sandbox } = w;
const { scene, camera, renderer, state, harbor } = sandbox.town;
assert.equal(sandbox.THREE.REVISION, '158');
assert.ok(w.scripts.includes('vendor/three.min.js'));
assert.equal(places.length, 5);
assert.equal(harbor.routes.length, 9);
assert.equal(harbor.hands.length, 8);
assert.equal(harbor.shore.length, 6);
assert.ok(renderer.shadowMap.enabled);
assert.ok(renderer.dpr <= 1.8);
let batches = 0,
  instances = 0;
scene.traverse((m) => {
  if (!m.isInstancedMesh) return;
  batches++;
  instances += m.count;
  assert.ok(m.instanceColor.array.every(Number.isFinite), m.name);
  assert.ok(m.instanceMatrix.array.every(Number.isFinite), m.name);
  assert.ok(m.geometry.getAttribute('position').array.every(Number.isFinite));
});
assert.ok(instances > 3000 && batches < 300);
function verifyScene() {
  assert.ok(camera.matrixWorld.elements.every(Number.isFinite));
  scene.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite), o.name));
  assert.equal(w.frames.size, 1);
}
w.run(5);
verifyScene();
const initial = state.minute;
el('pause').click();
w.run(10);
assert.equal(state.minute, initial);
el('rate').value = '3';
el('pause').click();
w.run(60);
assert.ok(Math.abs(state.minute - initial - 24) < 0.01);
el('pause').click();
for (const minute of [0, 360, 600, 1080, 1200, 1439]) {
  el('hour').oninput({ target: { value: minute } });
  w.run(3);
  verifyScene();
  assert.equal(
    el('clock').textContent,
    [Math.floor(minute / 60), minute % 60].map((n) => String(n).padStart(2, '0')).join(':')
  );
  assert.ok(Math.abs(harbor.hands[1][0].rotation.z + (Math.PI * 2 * minute) / 60) < 0.0001);
}
const particles = scene.children.find((o) => o.isPoints);
el('fx').click();
w.run();
assert.ok(!particles.visible);
el('fx').click();
w.run(300);
assert.ok(particles.visible);
el('dawn').click();
w.run(2);
assert.ok(!particles.visible);
const pos = harbor.routes[0].position.clone();
el('move').click();
w.run(10);
assert.ok(pos.equals(harbor.routes[0].position));
el('move').click();
w.run(10);
assert.ok(!pos.equals(harbor.routes[0].position));
for (const [i, place] of places.entries()) {
  place.click();
  w.run(40);
  verifyScene();
  assert.equal(state.view, i);
  assert.equal(places.filter((p) => p.getAttribute('aria-pressed') === 'true').length, 1);
}
places[4].click();
assert.equal(state.person, 1);
w.emit('keydown', { code: 'Escape' });
assert.equal(state.view, 0);
const canvas = el('scene');
const evt = (id, x, y) => ({ pointerId: id, clientX: x, clientY: y, buttons: 1 });
canvas.onpointerdown(evt(1, 30, 30));
canvas.onpointermove(evt(1, 300, 100));
canvas.onpointerdown(evt(2, 310, 100));
canvas.onpointermove(evt(2, 300, 100));
w.run(3);
verifyScene();
canvas.onpointercancel(evt(2, 0, 0));
canvas.onpointerup(evt(1, 0, 0));
canvas.onwheel({ deltaY: -5000, preventDefault() {} });
w.run(30);
verifyScene();
for (const [width, height] of [
  [320, 568],
  [390, 844],
  [1366, 820],
]) {
  sandbox.innerWidth = width;
  sandbox.innerHeight = height;
  w.emit('resize');
  w.run(3);
  assert.equal(camera.aspect, width / height);
  verifyScene();
}
w.emit('pagehide');
assert.equal(w.frames.size, 0);
w.emit('pageshow');
w.emit('pageshow');
w.run();
verifyScene();
const failed = createWorld(true);
assert.ok(failed.el('error').textContent.includes('WebGL'));
assert.equal(failed.frames.size, 0);
console.log('PASS  Harbor / ' + instances + ' pieces, ' + batches + ' batches, ' + w.renders + ' frames');
