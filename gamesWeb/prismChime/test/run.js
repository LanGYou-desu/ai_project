'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const O = require('../js/optics');
const L = require('../js/levels');
const R = require('../js/render');

let count = 0;
function check(name, fn) {
  fn();
  count++;
  console.log('✓', name);
}

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');

check('离线单文件与源码构建一致', () => {
  assert.equal(html, require('../build')());
});

check('入口完全离线，无外链资源或预制图片', () => {
  assert.doesNotMatch(html, /<img\b|data:image|<script src=|<link rel="stylesheet"|fetch\(/);
});

check('银镜反射遵守入射角等于反射角', () => {
  const pieces = [
    O.clonePiece({ id: 'l', type: 'lantern', x: 100, y: 200, angle: 0, color: 'white' }),
    O.clonePiece({ id: 'm', type: 'mirror',  x: 400, y: 200, angle: 45 }),
    O.clonePiece({ id: 'b', type: 'bell',    x: 400, y: 450, color: 'any' }),
  ];
  const tr = O.traceOptics(pieces);
  assert.equal(tr.segments.length, 2);
  assert.equal(tr.solved, true);
  assert.ok(Math.abs(tr.segments[1].x2 - 400) < 1);
  assert.ok(tr.segments[1].y2 > 450);
});

check('棱镜将白光精确色散为五道光谱色带', () => {
  const pieces = [
    O.clonePiece({ id: 'l', type: 'lantern', x: 120, y: 310, angle: 0, color: 'white' }),
    O.clonePiece({ id: 'p', type: 'prism',   x: 340, y: 310, angle: 0 }),
  ];
  const tr = O.traceOptics(pieces);
  const externalColors = new Set(tr.segments.filter(s => !s.internal).map(s => s.color));
  for (const band of O.BANDS) assert.ok(externalColors.has(band.id), '缺少光谱 ' + band.id);
});

check('分光镜同时产生透射光与反射光', () => {
  const pieces = [
    O.clonePiece({ id: 'l', type: 'lantern',  x: 150, y: 200, angle: 0, color: 'white' }),
    O.clonePiece({ id: 's', type: 'splitter', x: 420, y: 200, angle: 45 }),
    O.clonePiece({ id: 'b1', type: 'bell',    x: 700, y: 200, color: 'any' }),
    O.clonePiece({ id: 'b2', type: 'bell',    x: 420, y: 440, color: 'any' }),
  ];
  const tr = O.traceOptics(pieces);
  assert.equal(tr.litCount, 2);
  assert.equal(tr.solved, true);
});

check('移色晶将光束染作目标色，异色光不能点亮音铃', () => {
  const wrong = O.traceOptics([
    O.clonePiece({ id: 'l', type: 'lantern', x: 150, y: 300, angle: 0, color: 'white' }),
    O.clonePiece({ id: 'f', type: 'filter',  x: 400, y: 300, color: 'ruby' }),
    O.clonePiece({ id: 'b', type: 'bell',    x: 700, y: 300, color: 'cyan' }),
  ]);
  assert.equal(wrong.solved, false);
  assert.equal(wrong.bells[0].wrong, true);

  const right = O.traceOptics([
    O.clonePiece({ id: 'l', type: 'lantern', x: 150, y: 300, angle: 0, color: 'white' }),
    O.clonePiece({ id: 'f', type: 'filter',  x: 400, y: 300, color: 'cyan' }),
    O.clonePiece({ id: 'b', type: 'bell',    x: 700, y: 300, color: 'cyan' }),
  ]);
  assert.equal(right.solved, true);
  assert.equal(right.bells[0].lit, true);
});

check('黑曜石柱可靠遮挡光线并终止传播', () => {
  const tr = O.traceOptics([
    O.clonePiece({ id: 'l', type: 'lantern', x: 150, y: 300, angle: 0, color: 'white' }),
    O.clonePiece({ id: 'k', type: 'blocker', x: 400, y: 300, r: 30 }),
    O.clonePiece({ id: 'b', type: 'bell',    x: 700, y: 300, color: 'any' }),
  ]);
  assert.equal(tr.solved, false);
  assert.equal(tr.segments.length, 1);
  assert.ok(tr.segments[0].x2 < 400);
});

check('发条自转按转速推进角度并归一化到 [0, 360)', () => {
  const pieces = [O.clonePiece({ id: 'p', type: 'prism', x: 500, y: 300, angle: 350, speed: 30 })];
  assert.equal(O.stepClockwork(pieces, 0.5), true);
  assert.equal(pieces[0].angle, 5);
});

for (const lv of L.LEVELS) {
  check(`第 ${lv.roman} 幕「${lv.title}」初始未解且标准解法全铃共鸣`, () => {
    const initial = lv.pieces.map(O.clonePiece);
    const r0 = O.traceOptics(initial);
    assert.equal(r0.solved, false, lv.id + ' 初始状态不应已通关');
    const solvedPieces = lv.pieces.map(O.clonePiece);
    for (const s of lv.solution) {
      const target = solvedPieces.find(p => p.id === s.id);
      assert.ok(target, lv.id + ' 缺少解法元件 ' + s.id);
      Object.assign(target, s);
    }
    const r1 = O.traceOptics(solvedPieces);
    assert.equal(r1.solved, true, lv.id + ' 标准解法未点亮全部音铃');
    assert.equal(r1.litCount, r1.totalBells);
  });
}

check('三组自由音匣预设在发条运转中均可持续触发音铃', () => {
  for (const preset of L.PRESETS) {
    const ps = preset.pieces.map(O.clonePiece);
    let hits = 0;
    for (let i = 0; i < 60; i++) {
      hits += O.traceOptics(ps).litCount;
      O.stepClockwork(ps, 0.25);
    }
    assert.ok(hits >= 12, preset.id + ' 触发次数不足: ' + hits);
  }
});

check('存档与元件反序列化拒绝越界、非法类型与重复标识', () => {
  assert.equal(O.sanitizePieces([{ id: 'a', type: 'laser', x: 500, y: 300 }]), null);
  assert.equal(O.sanitizePieces([{ id: 'a', type: 'mirror', x: 5000, y: 300 }]), null);
  assert.equal(O.sanitizePieces([{ id: 'a', type: 'mirror', x: NaN, y: 300 }]), null);
  assert.equal(O.sanitizePieces([
    { id: 'dup', type: 'mirror', x: 200, y: 200 },
    { id: 'dup', type: 'prism', x: 300, y: 300 },
  ]), null);
  const cleaned = O.sanitizeSave({ level: 99, mode: 'hack', theme: 'bad', scale: 'bad', solved: [1, 0, true] }, 12);
  assert.equal(cleaned.level, 0);
  assert.equal(cleaned.mode, 'puzzle');
  assert.equal(cleaned.theme, 'observatory');
  assert.equal(cleaned.scale, 'pentatonic');
  assert.equal(cleaned.solved[0], true);
  assert.equal(cleaned.solved[1], false);
  assert.equal(cleaned.solved[2], true);
});

check('音阶频率单调递增且横竖屏导出分辨率均为 4K', () => {
  const freqs = O.BANDS.map((b, i) => O.frequencyForBell(b.id, 'pentatonic', 0, i));
  for (let i = 1; i < freqs.length; i++) assert.ok(freqs[i] > freqs[i - 1]);
  assert.deepEqual(R.exportDimensions(false), [3840, 2160]);
  assert.deepEqual(R.exportDimensions(true), [2160, 3840]);
});

console.log(count + ' 项通过，0 项失败');
