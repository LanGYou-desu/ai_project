'use strict';
const assert = require('node:assert/strict'),
  vm = require('node:vm'),
  fs = require('node:fs'),
  path = require('node:path');
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const { Nav, Repairs, Watches, Pilot } = vm.runInNewContext(
  ['story', 'navigation', 'repairs', 'pilot'].map((f) => read('js/' + f + '.js')).join('\n') +
    '\n;({Nav,Repairs,Watches,Pilot})',
);
let count = 0;
function check(condition, msg) {
  assert.ok(condition, msg);
  count++;
}
check(Watches.length === 12);
check(new Set(Watches.flatMap((w) => w.calls.map((c) => c[0]))).size === 36);
check(read('index.html').replaceAll('\r', '') === require('../build.js')(), 'run node build.js');
check(!/<(?:img|script) [^>]*src="(?!data:)/.test(read('index.html')), 'external assets');
for (let n = 0; n < 12; n++) {
  const w = Watches[n],
    fleet = Nav.fleet(n);
  check(w.calls.length === 3 && w.choices.length === 2 && w.secret.length > 10);
  check(fleet.length === 6 && new Set(fleet.map((f) => f.type)).size === 6);
  for (let i = 0; i < 3; i++) {
    const f = fleet[i];
    check(f.freq >= 320 && f.freq <= 465 && f.range >= 150 && f.range <= 280);
    check(/^[·–]{3,7}$/.test(f.code) && !Nav.signal(n, i).includes('undefined'));
    check(fleet.every((o) => o === f || Math.abs(Nav.diff(f.bearing, o.bearing)) > 24));
  }
  const map = Nav.chart(n),
    route = Nav.solve(map, map.start);
  check(route && route.length <= map.fuel);
  check(JSON.stringify(Nav.chart(n)) === JSON.stringify(map), 'chart stability');
  const final = route.reduce((s, d) => Nav.sail(map, s, d), map.start);
  check(final.p === map.end && final.k === map.buoys.length);
  check(!Nav.sail(map, map.start, 3) && !Nav.sail(map, map.start, 2), 'boundary');
  if (n % 2) {
    const j = Repairs.job(n),
      answer = j.solve(j.start);
    check(answer.length > 1);
    check(String(answer.reduce(j.apply, j.start)) === String(j.goal));
    check(
      j.actions.every((_, i) => j.solve(j.apply(j.start, i)) !== undefined),
      'repair dead end',
    );
  }
}
const m = { size: 3, tiles: '.~.→.#...'.split(''), end: 2, buoys: [8] },
  start = { p: 0, t: 0, k: 0 };
check(!Nav.sail(m, start, 1), 'low tide');
check(Nav.sail(m, Nav.sail(m, start, 4), 1).p === 1, 'wait for tide');
check(Nav.sail(m, start, 2).p === 4, 'current');
check(!Nav.sail(m, { ...start, p: 1 }, 1), 'locked port');
check(!Nav.sail(m, { ...start, p: 4 }, 1), 'rock');
check(Nav.diff(1, 358) === 3 && Nav.diff(359, 1) === -2);
const end = (a, last, secrets) =>
  Nav.ending({
    choices: [...Array(a).fill(0), ...Array(11 - a).fill(1), last],
    secrets: Array(secrets),
  })[0];
check(end(0, 1, 0) === '无名灯');
check(end(7, 0, 0) === '岸上的人');
check(end(0, 0, 12) === '一人归航');
check(end(9, 0, 12) === '万家灯火');

const { runSearch } = require('./helm');
for (let i = 0; i < 6; i++) {
  const m = Pilot.missions[i],
    p = Pilot.start(i);
  check(Pilot.recover(p) === 'gate');
  runSearch(
    Pilot,
    Nav,
    p,
    (keys, dt) => Pilot.step(p, keys, dt),
    (expected) => check(Pilot.recover(p) === expected),
  );
  check(p.bumps === 0, 'clear channel ' + i);
  check(p.checkpoint === m.course.length);
  const start = Pilot.start(i);
  start.checkpoint = m.course.length;
  check(Pilot.recover(start) === 'far');
  Object.assign(start, m.wreck, { speed: 8 });
  check(Pilot.recover(start) === 'fast' && !start.cargo);
  for (let j = 0; j < 15; j++) Pilot.step(start, { Space: true }, 0.05);
  check(Pilot.recover(start) === 'lift');
  const r = m.rocks[0];
  Object.assign(start, { x: r.x, z: r.z + r.r + 2.2, speed: 9, yaw: 0 });
  check(Pilot.step(start, { KeyW: true }, 0.05) === 'hit' && start.bumps === 1);
  check(Pilot.distance(start, r) >= r.r + 2);
}
console.log('通过：' + count + ' 项断言');
