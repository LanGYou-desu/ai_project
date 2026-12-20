'use strict';
/* NEON VICE — zero-dependency browser-game checks. */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const read = function (rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); };

const data = require(path.join(ROOT, 'js/data.js'));
const sim = require(path.join(ROOT, 'js/sim.js'));
const world = require(path.join(ROOT, 'js/world.js'));

let passed = 0;
let failed = 0;
const failures = [];
let group = '';

function section(name) {
  group = name;
  console.log('\n[' + name + ']');
}

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  PASS  ' + name);
  } catch (err) {
    failed++;
    failures.push({ group: group, name: name, err: err });
    console.log('  FAIL  ' + name + ' — ' + err.message);
  }
}

section('静态入口');
const html = read('index.html');
const css = read('css/style.css');
const jsFiles = ['sim.js', 'data.js', 'world.js', 'audio.js', 'render.js', 'ui.js', 'game.js', 'main.js'];

test('入口文件存在且为中文页面', function () {
  assert.ok(html.length > 10000);
  assert.match(html, /<html lang="zh-CN">/);
  assert.match(html, /<meta charset="UTF-8">/);
  assert.match(html, /<meta name="viewport" content="[^"]*width=device-width/);
});

test('脚本按依赖顺序本地加载', function () {
  const mods = [];
  const re = /<script\s+src="([^"]+)"><\/script>/g;
  let match;
  while ((match = re.exec(html))) mods.push(match[1]);
  assert.deepStrictEqual(mods, jsFiles.map(function (name) { return 'js/' + name; }));
  mods.forEach(function (src) { assert.ok(fs.existsSync(path.join(ROOT, src)), src); });
});

test('样式表与图标均为本地或内联资源', function () {
  assert.match(html, /<link rel="stylesheet" href="css\/style.css">/);
  assert.match(html, /rel="icon" href="data:image\/svg\+xml,/);
  assert.doesNotMatch(html, /(?:src|href)="https?:\/\//i);
  assert.doesNotMatch(css, /url\(\s*['"]?https?:\/\//i);
  assert.doesNotMatch(css, /@import\s+url\(\s*['"]?https?:/i);
});

test('关键交互节点齐全', function () {
  ['world', 'hud', 'touchControls', 'touchPhone', 'touchMap', 'touchRadio', 'touchPause',
    'phoneOverlay', 'mapOverlay', 'radioWheel', 'pauseOverlay', 'weaponOverlay',
    'missionOverlay', 'wastedOverlay', 'aboutOverlay', 'btnStart', 'btnFreeRoam'].forEach(function (id) {
    assert.match(html, new RegExp('id="' + id + '"'), id);
  });
});

test('舞台禁止焦点滚动，避免镜头被裁成黑边', function () {
  assert.match(css, /#app\s*\{[^}]*overflow:\s*clip/);
  assert.match(css, /\.grain\s*\{[^}]*position:\s*fixed/);
});

test('页面 ID 无重复', function () {
  const ids = [];
  const re = /\sid="([^"]+)"/g;
  let match;
  while ((match = re.exec(html))) ids.push(match[1]);
  const dupes = ids.filter(function (id, index) { return ids.indexOf(id) !== index; });
  assert.deepStrictEqual(dupes, [], '重复 ID: ' + dupes.join(', '));
});

test('所有脚本可被解析', function () {
  jsFiles.forEach(function (file) {
    const source = read('js/' + file);
    new vm.Script(source, { filename: file });
  });
});

test('说明文档包含运行与测试入口', function () {
  const readme = read('README.md');
  assert.match(readme, /NEON VICE/);
  assert.match(readme, /零依赖/);
  assert.match(readme, /node test\/run\.js/);
});

section('数据与内容');
test('任务元数据完整', function () {
  assert.strictEqual(data.MISSION.id, 'tidal-line');
  assert.strictEqual(data.MISSION.title, '潮汐线');
  assert.strictEqual(data.MISSION.en, 'TIDAL LINE');
  assert.strictEqual(data.MISSION.reward, 2500);
  assert.strictEqual(data.MISSION.steps.length, 3);
  assert.deepStrictEqual(data.MISSION.steps.map(function (s) { return s.id; }), ['car', 'motel', 'garage']);
  ['enterCar', 'toMotel', 'pickup', 'escape', 'free'].forEach(function (key) {
    assert.ok(data.MISSION.objectives[key], key);
  });
  assert.strictEqual(data.MISSION.next.unlocked, false);
});

test('电台数据唯一且可播放', function () {
  assert.ok(data.STATIONS.length >= 6);
  const ids = data.STATIONS.map(function (s) { return s.id; });
  assert.strictEqual(new Set(ids).size, ids.length);
  assert.ok(ids.includes('nova') && ids.includes('off'));
  assert.strictEqual(data.STATIONS[0].freq, '98.6');
  const freqs = data.STATIONS.filter(function (s) { return s.id !== 'off'; }).map(function (s) { return s.freq; });
  assert.strictEqual(new Set(freqs).size, freqs.length);
  data.STATIONS.forEach(function (station) {
    assert.ok(station.name && station.genre && station.track);
    assert.ok(Array.isArray(station.hostLines));
  });
  data.STATIONS.filter(function (s) { return s.id !== 'off'; }).forEach(function (station) {
    assert.ok(station.bpm >= 0);
    assert.ok(Array.isArray(station.scale));
    assert.match(station.color, /^#[0-9a-f]{6}$/i);
  });
  data.STATIONS.filter(function (s) { return s.bpm > 0; }).forEach(function (station) {
    assert.ok(station.scale.length > 0);
  });
});

test('手机消息与联系人自洽', function () {
  assert.strictEqual(data.CONTACTS.length, 4);
  const contactIds = data.CONTACTS.map(function (c) { return c.id; });
  assert.strictEqual(new Set(contactIds).size, contactIds.length);
  assert.strictEqual(data.PHONE_THREADS.length, 4);
  const unread = data.PHONE_THREADS.reduce(function (n, t) { return n + (t.unread || 0); }, 0);
  assert.strictEqual(unread, 4);
  data.PHONE_THREADS.forEach(function (thread) {
    assert.ok(contactIds.includes(thread.id), thread.id);
    assert.ok(thread.messages.length >= 2);
    thread.messages.forEach(function (msg) {
      assert.ok(msg.time && msg.text);
      assert.ok(msg.from === 'me' || contactIds.includes(msg.from));
    });
  });
});

test('武器数值与快捷键完整', function () {
  assert.strictEqual(data.WEAPONS.length, 4);
  assert.deepStrictEqual(data.WEAPONS.map(function (w) { return w.key; }), ['1', '2', '3', '4']);
  assert.strictEqual(new Set(data.WEAPONS.map(function (w) { return w.id; })).size, 4);
  data.WEAPONS.forEach(function (weapon) {
    assert.ok(weapon.name && weapon.icon);
    assert.ok(weapon.damage > 0 && weapon.speed > 0 && weapon.rate > 0);
  });
});

test('七个行政区无重叠且拼满整座城市', function () {
  assert.strictEqual(data.DISTRICTS.length, 7);
  const sum = data.DISTRICTS.reduce(function (area, d) { return area + d.w * d.h; }, 0);
  assert.strictEqual(sum, world.WORLD.w * world.WORLD.h);
  for (let i = 0; i < data.DISTRICTS.length; i++) {
    const a = data.DISTRICTS[i];
    assert.ok(a.w > 0 && a.h > 0 && a.name && a.cn);
    assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= world.WORLD.w && a.y + a.h <= world.WORLD.h);
    for (let j = i + 1; j < data.DISTRICTS.length; j++) {
      const b = data.DISTRICTS[j];
      const overlapW = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const overlapH = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      assert.ok(!(overlapW > 0 && overlapH > 0), a.id + ' 与 ' + b.id + ' 重叠');
    }
  }
});

test('每个行政区中心都能被正确命中', function () {
  data.DISTRICTS.forEach(function (d) {
    const hit = world.districtAt(d.x + d.w / 2, d.y + d.h / 2);
    assert.strictEqual(hit.id, d.id);
  });
});

section('数学与车辆物理');
test('基础数学与角度归一化', function () {
  assert.strictEqual(sim.clamp(7, 0, 3), 3);
  assert.strictEqual(sim.clamp(-2, 0, 3), 0);
  assert.strictEqual(sim.lerp(10, 20, 0.25), 12.5);
  assert.ok(Math.abs(sim.damp(0, 1, 10, 0.1) - (1 - Math.exp(-1))) < 1e-12);
  assert.strictEqual(sim.dist(0, 0, 3, 4), 5);
  assert.strictEqual(sim.len(6, 8), 10);
  assert.ok(Math.abs(sim.normalizeAngle(Math.PI * 3) + Math.PI) < 1e-9);
  assert.ok(Math.abs(sim.normalizeAngle(-Math.PI * 3) + Math.PI) < 1e-9);
  const a = sim.angleLerp(Math.PI * 0.9, -Math.PI * 0.9, 0.5);
  assert.ok(Math.abs(Math.abs(a) - Math.PI) < 0.2);
});

test('种子随机数可复现且在范围内', function () {
  const a = sim.mulberry32(1234);
  const b = sim.mulberry32(1234);
  for (let i = 0; i < 12; i++) {
    const x = a();
    assert.ok(x >= 0 && x < 1);
    assert.strictEqual(x, b());
  }
  assert.notStrictEqual(sim.mulberry32(1)(), sim.mulberry32(2)());
});

test('金额、时钟与时长格式', function () {
  assert.strictEqual(sim.formatMoney(0), '0');
  assert.strictEqual(sim.formatMoney(1240), '1,240');
  assert.strictEqual(sim.formatMoney(1234567), '1,234,567');
  assert.strictEqual(sim.formatMoney(-9), '0');
  assert.strictEqual(sim.pad3(7), '007');
  assert.strictEqual(sim.pad3(123), '123');
  assert.strictEqual(sim.formatClock(0), '00:00');
  assert.strictEqual(sim.formatClock(1361), '22:41');
  assert.strictEqual(sim.formatClock(1441), '00:01');
  assert.strictEqual(sim.formatDuration(65), '01:05');
});

test('线段距离与折线长度', function () {
  const p = sim.pointSegmentDistance(5, 10, 0, 0, 10, 0);
  assert.strictEqual(p.distance, 10);
  assert.strictEqual(p.x, 5);
  assert.strictEqual(p.t, 0.5);
  assert.strictEqual(sim.pathLength([{ x: 0, y: 0 }, { x: 3, y: 4 }, { x: 3, y: 14 }]), 15);
});

test('圆形与矩形碰撞', function () {
  const rect = { x: 0, y: 0, w: 100, h: 40 };
  assert.strictEqual(sim.circleRect(120, 20, 10, rect), null);
  assert.strictEqual(sim.circleRect(50, 100, 10, rect), null);
  const hit = sim.circleRect(103, 20, 10, rect);
  assert.ok(hit && hit.depth > 0 && hit.nx > 0);
  const inside = sim.circleRect(50, 20, 10, rect);
  assert.ok(inside && inside.inside === true && inside.depth > 0);
});

test('车辆从静止加速并保持上限', function () {
  const car = sim.createCar({ angle: 0 });
  for (let i = 0; i < 120; i++) sim.stepCar(car, { throttle: 1, steer: 0 }, 1 / 60);
  assert.ok(car.x > 100);
  assert.ok(car.speed > 100);
  assert.ok(car.forwardSpeed <= car.spec.maxSpeed + 0.001);
});

test('转向只在移动时生效', function () {
  const parked = sim.createCar({ angle: 0 });
  sim.stepCar(parked, { throttle: 0, steer: 1 }, 1 / 60);
  assert.strictEqual(parked.angle, 0);
  const moving = sim.createCar({ angle: 0 });
  for (let i = 0; i < 60; i++) sim.stepCar(moving, { throttle: 1, steer: 0 }, 1 / 60);
  const before = moving.angle;
  for (let i = 0; i < 45; i++) sim.stepCar(moving, { throttle: 0.5, steer: 1 }, 1 / 60);
  assert.notStrictEqual(moving.angle, before);
  assert.ok(moving.x > 0);
});

test('倒车与手刹', function () {
  const reverse = sim.createCar({ angle: 0 });
  for (let i = 0; i < 60; i++) sim.stepCar(reverse, { throttle: -1, steer: 0 }, 1 / 60);
  assert.ok(reverse.x < 0);
  assert.ok(reverse.forwardSpeed < 0);
  const car = sim.createCar({ angle: 0 });
  for (let i = 0; i < 60; i++) sim.stepCar(car, { throttle: 1, steer: 0 }, 1 / 60);
  const speedBefore = car.speed;
  for (let i = 0; i < 20; i++) sim.stepCar(car, { throttle: 0, steer: 0, handbrake: true }, 1 / 60);
  assert.ok(car.speed < speedBefore);
});

test('矩形碰撞会推出车辆并造成伤害', function () {
  const car = sim.createCar({ angle: 0 });
  car.x = -35; car.y = 0; car.vx = 120; car.vy = 0;
  const damage = sim.resolveCarRect(car, { x: -30, y: -30, w: 60, h: 60 }, 25);
  assert.ok(damage > 0);
  assert.ok(car.x < -50);
  assert.ok(car.health < 100);
  assert.ok(car.speed < 120);
});

test('圆形碰撞与三点路径', function () {
  const hit = sim.collideCircles({ x: 0, y: 0, radius: 10 }, { x: 15, y: 0, radius: 10 });
  assert.ok(hit && Math.abs(hit.depth - 5) < 1e-9);
  assert.strictEqual(sim.collideCircles({ x: 0, y: 0, radius: 2 }, { x: 10, y: 0, radius: 2 }), null);
  assert.strictEqual(sim.pathLength([{ x: 0, y: 0 }, { x: 0, y: 0 }]), 0);
});

section('程序化城市与路线');
test('城市对象数量与边界', function () {
  assert.strictEqual(world.WORLD.w, 4800);
  assert.strictEqual(world.WORLD.h, 3400);
  assert.strictEqual(world.BLOCKS.length, 30);
  assert.ok(world.BUILDINGS.length >= 60);
  assert.ok(world.PARKS.length >= 3);
  assert.ok(world.PALM_SPOTS.length >= 40);
  world.BUILDINGS.forEach(function (b) {
    assert.ok(b.w > 0 && b.h > 0 && b.cx > 0 && b.cy > 0);
    assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= world.WORLD.w && b.y + b.h <= world.WORLD.h);
  });
  assert.ok(world.V_ROADS.length >= 5 && world.H_ROADS.length >= 4);
  assert.deepStrictEqual(world.V_ROADS.slice().sort(function (a, b) { return a - b; }), world.V_ROADS);
  assert.deepStrictEqual(world.H_ROADS.slice().sort(function (a, b) { return a - b; }), world.H_ROADS);
});

test('关键地点归属正确', function () {
  assert.strictEqual(world.districtAt(world.LOCATIONS.start.x, world.LOCATIONS.start.y).id, 'centro');
  assert.strictEqual(world.districtAt(world.LOCATIONS.motel.x, world.LOCATIONS.motel.y).id, 'marea');
  assert.strictEqual(world.districtAt(world.LOCATIONS.garage.x, world.LOCATIONS.garage.y).id, 'oro');
  assert.strictEqual(world.districtAt(4400, 1200).id, 'beach');
  assert.strictEqual(world.districtAt(2200, 100).id, 'aurora');
  assert.strictEqual(world.districtAt(3300, 2900).id, 'salar');
  const labels = new Set(world.DISTRICTS.map(function (d) { return d.name; }));
  assert.strictEqual(labels.size, 7);
});

test('路网寻路包含精确起终点', function () {
  const from = world.LOCATIONS.start;
  const to = world.LOCATIONS.motel;
  const route = world.roadPath(from, to);
  assert.ok(route.length >= 3);
  assert.deepStrictEqual(route[0], { x: from.x, y: from.y });
  assert.deepStrictEqual(route[route.length - 1], { x: to.x, y: to.y });
  assert.ok(world.pathLength(route) > 1000);
  for (let i = 1; i < route.length; i++) {
    assert.ok(sim.dist(route[i - 1].x, route[i - 1].y, route[i].x, route[i].y) > 0);
  }
  const garageRoute = world.roadPath(to, world.LOCATIONS.garage);
  assert.ok(world.pathLength(garageRoute) > world.pathLength(route));
});

test('最近路点与路线进度', function () {
  assert.strictEqual(world.nearestNode(world.V_ROADS[0], world.H_ROADS[0]), 0);
  assert.strictEqual(world.nearestNode(world.V_ROADS[1], world.H_ROADS[0]), 1);
  const from = world.LOCATIONS.start;
  const to = world.LOCATIONS.motel;
  const route = world.roadPath(from, to);
  assert.strictEqual(world.routeProgress(route, from.x, from.y), 0);
  assert.strictEqual(world.routeProgress(route, to.x, to.y), 1);
  const middle = route[Math.floor(route.length / 2)];
  const progress = world.routeProgress(route, middle.x, middle.y);
  assert.ok(progress > 0 && progress < 1);
  assert.strictEqual(world.routeProgress(null, 0, 0), 0);
});

test('Node 环境不会尝试创建地图位图', function () {
  assert.strictEqual(world.buildMapBitmap(), null);
});

test('地图颜色与工具输出合法', function () {
  assert.match(world.shade('#204060', 12), /^#[0-9a-f]{6}$/);
  assert.match(world.rgba('#204060', 0.5), /^rgba\(32,64,96,0\.5\)$/);
  const view = { x: world.BUILDINGS[0].cx, y: world.BUILDINGS[0].cy, w: 1000, h: 700, zoom: 1 };
  assert.strictEqual(world.buildingInView(world.BUILDINGS[0], view), true);
  const farBuilding = world.BUILDINGS.find(function (b) { return b.cx > 1000; });
  assert.strictEqual(world.buildingInView(farBuilding, { x: 0, y: 0, w: 100, h: 100, zoom: 1 }), false);
});

section('运行时语法与入口');
test('核心文件没有明显临时调试残留', function () {
  jsFiles.forEach(function (file) {
    const source = read('js/' + file);
    assert.doesNotMatch(source, /debugger\s*;/);
    assert.doesNotMatch(source, /console\.log\(['"]TODO/);
  });
});

test('模块导出面完整', function () {
  ['formatMoney', 'stepCar', 'circleRect', 'pathLength'].forEach(function (name) {
    assert.strictEqual(typeof sim[name], 'function');
  });
  ['roadPath', 'districtAt', 'drawMinimap', 'drawBigMap'].forEach(function (name) {
    assert.strictEqual(typeof world[name], 'function');
  });
  assert.ok(Array.isArray(world.DISTRICTS));
});

test('Node 语法检查全部通过', function () {
  jsFiles.forEach(function (file) {
    const result = spawnSync(process.execPath, ['--check', path.join(ROOT, 'js', file)], { encoding: 'utf8' });
    assert.strictEqual(result.status, 0, file + ': ' + (result.stderr || ''));
  });
});

console.log('\n========================================');
console.log('NEON VICE tests: ' + passed + ' passed, ' + failed + ' failed');
console.log('========================================');
if (failed) {
  failures.forEach(function (f) {
    console.log('\nFAIL [' + f.group + '] ' + f.name + '\n  ' + (f.err.stack || f.err.message));
  });
  process.exit(1);
}
