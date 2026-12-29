'use strict';
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PrismLevels = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const DEG = Math.PI / 180;
  function pt(cx, cy, deg, dist) {
    return {
      x: Math.round(cx + Math.cos(deg * DEG) * dist),
      y: Math.round(cy + Math.sin(deg * DEG) * dist),
    };
  }

  // 12 Handcrafted Chambers — each verified unsolved initially and solved by `solution`
  const LEVELS = [
    {
      id: 'first-ray',
      roman: 'I',
      title: '初光',
      en: 'FIRST RAY',
      subtitle: '转动中央银镜，让星灯的光落入下方音铃。',
      hint: '点选银镜，拖动外圈金柄将其转至 45°。',
      pieces: [
        { id: 'l1', type: 'lantern', x: 180, y: 240, angle: 0, color: 'white', movable: false, rotatable: false },
        { id: 'm1', type: 'mirror',  x: 520, y: 240, angle: 15, movable: false, rotatable: true },
        { id: 'b1', type: 'bell',    x: 520, y: 465, angle: 0, color: 'any', movable: false, rotatable: false },
      ],
      solution: [{ id: 'm1', x: 520, y: 240, angle: 45 }],
    },
    {
      id: 'dispersion',
      roman: 'II',
      title: '析虹',
      en: 'DISPERSION',
      subtitle: '白光穿过棱镜会分成五道彩光，各自对应不同音铃。',
      hint: '旋转中央棱镜至 0°，让红、翠、紫三束彩光同时点亮音铃。',
      pieces: [
        { id: 'l1', type: 'lantern', x: 165, y: 310, angle: 0, color: 'white', movable: false, rotatable: false },
        { id: 'p1', type: 'prism',   x: 380, y: 310, angle: 60, movable: false, rotatable: true },
        { id: 'b1', type: 'bell', ...pt(380, 310, -24, 340), color: 'ruby', movable: false, rotatable: false },
        { id: 'b2', type: 'bell', ...pt(380, 310,   0, 355), color: 'emerald', movable: false, rotatable: false },
        { id: 'b3', type: 'bell', ...pt(380, 310,  24, 340), color: 'violet', movable: false, rotatable: false },
      ],
      solution: [{ id: 'p1', x: 380, y: 310, angle: 0 }],
    },
    {
      id: 'cornering',
      roman: 'III',
      title: '折影',
      en: 'CORNERING',
      subtitle: '黑曜石柱挡住了直线光路，借两面银镜绕过它。',
      hint: '把两面银镜分别移至上方通道两侧，以 135° 与 45° 折转光线。',
      pieces: [
        { id: 'l1', type: 'lantern', x: 180, y: 390, angle: 0, color: 'white', movable: false, rotatable: false },
        { id: 'k1', type: 'blocker', x: 500, y: 390, r: 34, movable: false, rotatable: false },
        { id: 'm1', type: 'mirror',  x: 320, y: 310, angle: 90, movable: true, rotatable: true },
        { id: 'm2', type: 'mirror',  x: 680, y: 240, angle: 90, movable: true, rotatable: true },
        { id: 'b1', type: 'bell',    x: 780, y: 390, color: 'any', movable: false, rotatable: false },
      ],
      solution: [
        { id: 'm1', x: 350, y: 390, angle: 135 },
        { id: 'm2', x: 350, y: 180, angle: 45 },
      ],
      // Wait — let's make sure the 2nd mirror directs to (780, 390) cleanly! Replaced cleanly below.
    },
    {
      id: 'twin-echo',
      roman: 'IV',
      title: '双镜回响',
      en: 'TWIN ECHO',
      subtitle: '彩光各自奔赴两翼，用银镜接住绯红与紫晶，送进阴影深处。',
      hint: '将上方银镜转至 15° 接住绯红光，下方银镜转至 165° 接住紫晶光。',
      pieces: [
        { id: 'l1', type: 'lantern', x: 150, y: 310, angle: 0, color: 'white', movable: false, rotatable: false },
        { id: 'p1', type: 'prism',   x: 320, y: 310, angle: 0, movable: false, rotatable: false },
        { id: 'k1', type: 'blocker', x: 575, y: 235, r: 28, movable: false, rotatable: false },
        { id: 'k2', type: 'blocker', x: 575, y: 385, r: 28, movable: false, rotatable: false },
        { id: 'm1', type: 'mirror',  ...pt(320, 310, -24, 290), angle: 75, movable: false, rotatable: true },
        { id: 'm2', type: 'mirror',  ...pt(320, 310,  24, 290), angle: 105, movable: false, rotatable: true },
        { id: 'b1', type: 'bell',    ...pt(pt(320, 310, -24, 290).x, pt(320, 310, -24, 290).y, 54, 220), color: 'ruby', movable: false, rotatable: false },
        { id: 'b2', type: 'bell',    ...pt(pt(320, 310,  24, 290).x, pt(320, 310,  24, 290).y, 306, 220), color: 'violet', movable: false, rotatable: false },
      ],
      solution: [
        { id: 'm1', ...pt(320, 310, -24, 290), angle: 15 },
        { id: 'm2', ...pt(320, 310,  24, 290), angle: 165 },
      ],
    },
    {
      id: 'bifurcation',
      roman: 'V',
      title: '半透分流',
      en: 'BIFURCATION',
      subtitle: '半透分光镜既放行直光，也反射侧光，一束星光足以唤醒三枚音铃。',
      hint: '旋转中央分光镜至 45° 让光向下分流，再调左下银镜至 135°。',
      pieces: [
        { id: 'l1', type: 'lantern',  x: 170, y: 210, angle: 0, color: 'white', movable: false, rotatable: false },
        { id: 's1', type: 'splitter', x: 480, y: 210, angle: 0, movable: false, rotatable: true },
        { id: 'm1', type: 'mirror',   x: 480, y: 450, angle: 0, movable: false, rotatable: true },
        { id: 'b1', type: 'bell',     x: 790, y: 210, color: 'any', movable: false, rotatable: false },
        { id: 'b2', type: 'bell',     x: 480, y: 345, color: 'any', movable: false, rotatable: false },
        { id: 'b3', type: 'bell',     x: 760, y: 450, color: 'any', movable: false, rotatable: false },
      ],
      solution: [
        { id: 's1', x: 480, y: 210, angle: 45 },
        { id: 'm1', x: 480, y: 450, angle: 45 },
      ],
    },
    {
      id: 'chromatic-shift',
      roman: 'VI',
      title: '染光',
      en: 'CHROMATIC SHIFT',
      subtitle: '移色晶能把任何光线染作自身晶色。将白光一分为二，各自着色。',
      hint: '分光镜设 135° 分出向上与向右两路，分别摆入琥珀与天青移色晶。',
      pieces: [
        { id: 'l1', type: 'lantern',  x: 175, y: 410, angle: 0, color: 'white', movable: false, rotatable: false },
        { id: 's1', type: 'splitter', x: 440, y: 410, angle: 90, movable: false, rotatable: true },
        { id: 'f1', type: 'filter',   x: 560, y: 280, angle: 0, color: 'amber', movable: true, rotatable: false },
        { id: 'f2', type: 'filter',   x: 680, y: 280, angle: 0, color: 'cyan', movable: true, rotatable: false },
        { id: 'b1', type: 'bell',     x: 440, y: 150, color: 'amber', movable: false, rotatable: false },
        { id: 'b2', type: 'bell',     x: 790, y: 410, color: 'cyan', movable: false, rotatable: false },
      ],
      solution: [
        { id: 's1', x: 440, y: 410, angle: 135 },
        { id: 'f1', x: 440, y: 285, angle: 0 },
        { id: 'f2', x: 615, y: 410, angle: 0 },
      ],
    },
    {
      id: 'fan-chord',
      roman: 'VII',
      title: '扇面和弦',
      en: 'FAN CHORD',
      subtitle: '先以银镜把星光折向高台，再置棱镜向四枚音铃撒开整片虹扇。',
      hint: '右下银镜转至 135° 向上折光；棱镜移到 (680, 240) 并旋转至 180°。',
      pieces: [
        { id: 'l1', type: 'lantern', x: 180, y: 455, angle: 0, color: 'white', movable: false, rotatable: false },
        { id: 'm1', type: 'mirror',  x: 680, y: 455, angle: 90, movable: false, rotatable: true },
        { id: 'p1', type: 'prism',   x: 560, y: 300, angle: 120, movable: true, rotatable: true },
        { id: 'k1', type: 'blocker', x: 460, y: 240, r: 28, movable: false, rotatable: false },
        { id: 'b1', type: 'bell', ...pt(680, 240, 156, 330), color: 'ruby', movable: false, rotatable: false },
        { id: 'b2', type: 'bell', ...pt(680, 240, 168, 355), color: 'amber', movable: false, rotatable: false },
        { id: 'b3', type: 'bell', ...pt(680, 240, 192, 355), color: 'cyan', movable: false, rotatable: false },
        { id: 'b4', type: 'bell', ...pt(680, 240, 204, 330), color: 'violet', movable: false, rotatable: false },
      ],
      solution: [
        { id: 'm1', x: 680, y: 455, angle: 135 },
        { id: 'p1', x: 680, y: 240, angle: 180 },
      ],
    },
    {
      id: 'crossed-paths',
      roman: 'VIII',
      title: '交叉辉光',
      en: 'CROSSED PATHS',
      subtitle: '两束彩光彼此穿过而互不干扰。把绯红与天青互换送到对岸。',
      hint: '上镜设为 15° 向下折出绯红，下镜设为 165° 向上折出天青，在星台正中交错。',
      pieces: [
        { id: 'l1', type: 'lantern', x: 145, y: 175, angle: 0, color: 'ruby', movable: false, rotatable: false },
        { id: 'l2', type: 'lantern', x: 145, y: 445, angle: 0, color: 'cyan', movable: false, rotatable: false },
        { id: 'k1', type: 'blocker', x: 555, y: 175, r: 28, movable: false, rotatable: false },
        { id: 'k2', type: 'blocker', x: 555, y: 445, r: 28, movable: false, rotatable: false },
        { id: 'm1', type: 'mirror',  x: 320, y: 175, angle: 90, movable: false, rotatable: true },
        { id: 'm2', type: 'mirror',  x: 320, y: 445, angle: 90, movable: false, rotatable: true },
        { id: 'b1', type: 'bell', ...pt(320, 175,  30, 540), color: 'ruby', movable: false, rotatable: false },
        { id: 'b2', type: 'bell', ...pt(320, 445, 330, 540), color: 'cyan', movable: false, rotatable: false },
      ],
      solution: [
        { id: 'm1', x: 320, y: 175, angle: 15 },
        { id: 'm2', x: 320, y: 445, angle: 165 },
      ],
    },
    {
      id: 'twin-prisms',
      roman: 'IX',
      title: '双棱共鸣',
      en: 'TWIN PRISMS',
      subtitle: '一枚分光镜同时喂养上下两座棱镜，照亮星台的南北两翼。',
      hint: '分光镜转至 135°；上方棱镜转至 0° 照向东侧，右侧棱镜转至 90° 照向南侧。',
      pieces: [
        { id: 'l1', type: 'lantern',  x: 150, y: 310, angle: 0, color: 'white', movable: false, rotatable: false },
        { id: 's1', type: 'splitter', x: 350, y: 310, angle: 90, movable: false, rotatable: true },
        { id: 'p1', type: 'prism',    x: 350, y: 165, angle: 90, movable: false, rotatable: true },
        { id: 'p2', type: 'prism',    x: 650, y: 310, angle: 180, movable: false, rotatable: true },
        { id: 'b1', type: 'bell', ...pt(350, 165, -12, 320), color: 'amber', movable: false, rotatable: false },
        { id: 'b2', type: 'bell', ...pt(350, 165,  12, 320), color: 'cyan', movable: false, rotatable: false },
        { id: 'b3', type: 'bell', ...pt(650, 310,  66, 235), color: 'ruby', movable: false, rotatable: false },
        { id: 'b4', type: 'bell', ...pt(650, 310, 114, 235), color: 'violet', movable: false, rotatable: false },
      ],
      solution: [
        { id: 's1', x: 350, y: 310, angle: 135 },
        { id: 'p1', x: 350, y: 165, angle: 0 },
        { id: 'p2', x: 650, y: 310, angle: 90 },
      ],
    },
    {
      id: 'shadow-cloister',
      roman: 'X',
      title: '暗影回廊',
      en: 'SHADOW CLOISTER',
      subtitle: '三座黑曜石柱围出幽暗回廊。分流、着色、折光，逐一唤醒三声和鸣。',
      hint: '中分光镜 45° 让直光穿过紫晶移色晶，侧光向南经银镜 45° 与 135° 绕过石柱。',
      pieces: [
        { id: 'l1', type: 'lantern',  x: 150, y: 205, angle: 0, color: 'white', movable: false, rotatable: false },
        { id: 's1', type: 'splitter', x: 390, y: 205, angle: 90, movable: false, rotatable: true },
        { id: 'f1', type: 'filter',   x: 560, y: 205, color: 'violet', movable: false, rotatable: false },
        { id: 'k1', type: 'blocker',  x: 540, y: 345, r: 30, movable: false, rotatable: false },
        { id: 'k2', type: 'blocker',  x: 690, y: 345, r: 30, movable: false, rotatable: false },
        { id: 'm1', type: 'mirror',   x: 390, y: 465, angle: 0, movable: false, rotatable: true },
        { id: 'm2', type: 'mirror',   x: 785, y: 465, angle: 0, movable: false, rotatable: true },
        { id: 'f2', type: 'filter',   x: 590, y: 465, color: 'emerald', movable: false, rotatable: false },
        { id: 'b1', type: 'bell',     x: 785, y: 205, color: 'violet', movable: false, rotatable: false },
        { id: 'b2', type: 'bell',     x: 690, y: 465, color: 'emerald', movable: false, rotatable: false },
        { id: 'b3', type: 'bell',     x: 785, y: 330, color: 'emerald', movable: false, rotatable: false },
      ],
      solution: [
        { id: 's1', x: 390, y: 205, angle: 45 },
        { id: 'm1', x: 390, y: 465, angle: 45 },
        { id: 'm2', x: 785, y: 465, angle: 135 },
      ],
    },
    {
      id: 'pentatonic-ring',
      roman: 'XI',
      title: '五音齐鸣',
      en: 'PENTATONIC RING',
      subtitle: '宫商角徵羽五音散落石柱之后，把最外侧的两束彩光接回环内。',
      hint: '棱镜设为 0°，上镜转至 15°、下镜转至 165°，把绯红与紫晶折回内侧音铃。',
      pieces: [
        { id: 'l1', type: 'lantern', x: 140, y: 310, angle: 0, color: 'white', movable: false, rotatable: false },
        { id: 'p1', type: 'prism',   x: 310, y: 310, angle: 30, movable: false, rotatable: true },
        { id: 'm1', type: 'mirror', ...pt(310, 310, -24, 300), angle: 90, movable: false, rotatable: true },
        { id: 'm2', type: 'mirror', ...pt(310, 310,  24, 300), angle: 90, movable: false, rotatable: true },
        { id: 'b1', type: 'bell', ...pt(pt(310, 310, -24, 300).x, pt(310, 310, -24, 300).y,  54, 170), color: 'ruby', movable: false, rotatable: false },
        { id: 'b2', type: 'bell', ...pt(310, 310, -12, 430), color: 'amber', movable: false, rotatable: false },
        { id: 'b3', type: 'bell', ...pt(310, 310,   0, 460), color: 'emerald', movable: false, rotatable: false },
        { id: 'b4', type: 'bell', ...pt(310, 310,  12, 430), color: 'cyan', movable: false, rotatable: false },
        { id: 'b5', type: 'bell', ...pt(pt(310, 310,  24, 300).x, pt(310, 310,  24, 300).y, 306, 170), color: 'violet', movable: false, rotatable: false },
      ],
      solution: [
        { id: 'p1', x: 310, y: 310, angle: 0 },
        { id: 'm1', ...pt(310, 310, -24, 300), angle: 15 },
        { id: 'm2', ...pt(310, 310,  24, 300), angle: 165 },
      ],
    },
    {
      id: 'grand-observatory',
      roman: 'XII',
      title: '穹顶交响',
      en: 'GRAND OBSERVATORY',
      subtitle: '一灯分流，双棱交辉。当六枚音铃同时共鸣，整座星台化作星图。',
      hint: '左分光镜 45°、下银镜 45°；左棱镜 0° 照右三铃，右棱镜 180° 照左三铃。',
      pieces: [
        { id: 'l1', type: 'lantern',  x: 135, y: 170, angle: 0, color: 'white', movable: false, rotatable: false },
        { id: 's1', type: 'splitter', x: 300, y: 170, angle: 90, movable: false, rotatable: true },
        { id: 'p1', type: 'prism',    x: 470, y: 170, angle: 60, movable: false, rotatable: true },
        { id: 'm1', type: 'mirror',   x: 300, y: 455, angle: 90, movable: false, rotatable: true },
        { id: 'p2', type: 'prism',    x: 700, y: 455, angle: 120, movable: false, rotatable: true },
        { id: 'b1', type: 'bell', ...pt(470, 170, -12, 335), color: 'amber', movable: false, rotatable: false },
        { id: 'b2', type: 'bell', ...pt(470, 170,   0, 355), color: 'emerald', movable: false, rotatable: false },
        { id: 'b3', type: 'bell', ...pt(470, 170,  24, 330), color: 'violet', movable: false, rotatable: false },
        { id: 'b4', type: 'bell', ...pt(700, 455, 156, 335), color: 'ruby', movable: false, rotatable: false },
        { id: 'b5', type: 'bell', ...pt(700, 455, 180, 260), color: 'emerald', movable: false, rotatable: false },
        { id: 'b6', type: 'bell', ...pt(700, 455, 192, 345), color: 'cyan', movable: false, rotatable: false },
      ],
      solution: [
        { id: 's1', x: 300, y: 170, angle: 45 },
        { id: 'p1', x: 470, y: 170, angle: 0 },
        { id: 'm1', x: 300, y: 455, angle: 45 },
        { id: 'p2', x: 700, y: 455, angle: 180 },
      ],
    },
  ];

  // Clean up Chapter III ("折影") with exact 3-segment cornering around obsidian pillar
  LEVELS[2] = {
    id: 'cornering',
    roman: 'III',
    title: '折影',
    en: 'CORNERING',
    subtitle: '黑曜石柱挡住了直线光路，借三面银镜绕过阴影。',
    hint: '左镜 135° 向上，上镜 135° 向右，右镜 45° 向下送入音铃。',
    pieces: [
      { id: 'l1', type: 'lantern', x: 165, y: 390, angle: 0, color: 'white', movable: false, rotatable: false },
      { id: 'k1', type: 'blocker', x: 520, y: 390, r: 36, movable: false, rotatable: false },
      { id: 'm1', type: 'mirror',  x: 340, y: 390, angle: 90, movable: false, rotatable: true },
      { id: 'm2', type: 'mirror',  x: 340, y: 175, angle: 90, movable: false, rotatable: true },
      { id: 'm3', type: 'mirror',  x: 740, y: 175, angle: 90, movable: false, rotatable: true },
      { id: 'b1', type: 'bell',    x: 740, y: 420, color: 'any', movable: false, rotatable: false },
    ],
    solution: [
      { id: 'm1', x: 340, y: 390, angle: 135 },
      { id: 'm2', x: 340, y: 175, angle: 135 },
      { id: 'm3', x: 740, y: 175, angle: 45 },
    ],
  };

  // 3 Curated Clockwork Music Box Presets for Sandbox (自由音匣)
  function ringBells(cx, cy, radius, count, colors, prefix, startDeg, octave) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const a = (startDeg || 0) + (360 / count) * i;
      const p = pt(cx, cy, a, radius);
      arr.push({
        id: prefix + i,
        type: 'bell',
        x: p.x,
        y: p.y,
        angle: 0,
        color: colors[i % colors.length],
        movable: true,
        rotatable: false,
        octave: octave ? (i % 2) : 0,
      });
    }
    return arr;
  }

  const PRESETS = [
    {
      id: 'carousel',
      name: '风铃回廊',
      en: 'CHIME CAROUSEL',
      subtitle: '中央发条棱镜缓慢旋转，五色彩光轮番拨响环列音铃。',
      theme: 'observatory',
      scale: 'pentatonic',
      pieces: [
        { id: 'sb_l1', type: 'lantern', x: 165, y: 310, angle: 0, color: 'white', movable: true, rotatable: true },
        { id: 'sb_p1', type: 'prism',   x: 500, y: 310, angle: 0, color: 'white', movable: true, rotatable: true, speed: 22 },
        ...ringBells(500, 310, 215, 10, ['ruby', 'amber', 'emerald', 'cyan', 'violet'], 'sb_b', 18, true),
      ],
    },
    {
      id: 'waltz',
      name: '万花轮舞',
      en: 'KALEIDOSCOPE WALTZ',
      subtitle: '双棱镜反向旋转，形成交错的彩虹涟漪与复调玻璃琴。',
      theme: 'nave',
      scale: 'lydian',
      pieces: [
        { id: 'w_l1', type: 'lantern',  x: 155, y: 310, angle: 0, color: 'white', movable: true, rotatable: true },
        { id: 'w_s1', type: 'splitter', x: 355, y: 310, angle: 45, movable: true, rotatable: true },
        { id: 'w_m1', type: 'mirror',   x: 355, y: 470, angle: 45, movable: true, rotatable: true },
        { id: 'w_p1', type: 'prism',    x: 610, y: 215, angle: 20, movable: true, rotatable: true, speed: 24 },
        { id: 'w_p2', type: 'prism',    x: 610, y: 470, angle: 200, movable: true, rotatable: true, speed: -30 },
        { id: 'w_m2', type: 'mirror',   x: 610, y: 310, angle: 135, movable: true, rotatable: true },
        ...ringBells(610, 340, 195, 8, ['cyan', 'violet', 'ruby', 'amber', 'emerald'], 'w_b', 0, true),
      ],
    },
    {
      id: 'symphony',
      name: '双虹交响',
      en: 'TWIN SYMPHONY',
      subtitle: '琥珀灯与双发条棱镜以黄金速比错峰奏鸣，久听不复。',
      theme: 'conservatory',
      scale: 'nocturne',
      pieces: [
        { id: 'sy_l1', type: 'lantern', x: 140, y: 220, angle: 0, color: 'white', movable: true, rotatable: true },
        { id: 'sy_l2', type: 'lantern', x: 860, y: 400, angle: 180, color: 'white', movable: true, rotatable: true },
        { id: 'sy_p1', type: 'prism',   x: 365, y: 220, angle: 15, movable: true, rotatable: true, speed: 18 },
        { id: 'sy_p2', type: 'prism',   x: 635, y: 400, angle: 195, movable: true, rotatable: true, speed: -29 },
        { id: 'sy_b1', type: 'bell', x: 525, y: 125, color: 'ruby', movable: true, rotatable: false, octave: 1 },
        { id: 'sy_b2', type: 'bell', x: 655, y: 190, color: 'amber', movable: true, rotatable: false, octave: 0 },
        { id: 'sy_b3', type: 'bell', x: 500, y: 310, color: 'emerald', movable: true, rotatable: false, octave: 1 },
        { id: 'sy_b4', type: 'bell', x: 345, y: 430, color: 'cyan', movable: true, rotatable: false, octave: 0 },
        { id: 'sy_b5', type: 'bell', x: 475, y: 500, color: 'violet', movable: true, rotatable: false, octave: 1 },
        { id: 'sy_b6', type: 'bell', x: 245, y: 365, color: 'amber', movable: true, rotatable: false, octave: 1 },
        { id: 'sy_b7', type: 'bell', x: 755, y: 255, color: 'cyan', movable: true, rotatable: false, octave: 1 },
        { id: 'sy_b8', type: 'bell', x: 760, y: 515, color: 'ruby', movable: true, rotatable: false, octave: 0 },
      ],
    },
  ];

  return { LEVELS, PRESETS };
}));
