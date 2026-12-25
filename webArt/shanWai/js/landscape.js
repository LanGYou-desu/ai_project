'use strict';

const ShanWai = (() => {
  // paper, horizon, sun, successive ridges, lake, reflections, foreground, highlight
  const colors = [
    ['青岚', 'ece6d5 fff3d9 e75a36 c5c6b4 99b2a9 618d8b 396e74 225360 123a45 c9d6c4 519197 092d37 ffe4ac'],
    ['丹霞', 'f4dfc2 fceed3 d94521 e7b289 ce896a b66146 954331 6e332f 422a2a eac59e b96c4c 281f27 ffe3ac'],
    ['黛紫', 'eadfe2 ffe6cd e97c60 c6b9bd a19bb4 7b789c 5b567a 473c62 302b4b e1cbcc 8c7f9e 231e3a ffeac4'],
    ['水墨', 'e9e6de faf7ef bc4430 c9cac4 abaeaa 898f8b 626a68 414b4b 293434 d9dad3 909d99 162022 fff4d6'],
    ['月白', '162840 78869c fff1c2 65788d 415875 2f4563 1c344d 15273e 0b2035 7594aa 203e60 07172b ffeacf']
  ];
  const palettes = colors.map(([name, row], index) => {
    const [paper, fog, sun, ...tones] = row.split(' ').map(x => '#' + x);
    const [water, deep, ink, glint] = tones.splice(6);
    return {name, paper, fog, sun, hills: tones, water, deep, ink, glint, night: index === 4};
  });

  const titles = [
    ['云岫归帆','远山收暮色，孤帆载晚风。'],
    ['溪山平远','山从云里出，水向画中流。'],
    ['松涛晚照','日色穿林薄，松声到岸迟。'],
    ['千峰暮雪','千峰藏素影，一水抱寒天。'],
    ['烟波深处','舟行烟水外，山在有无间。'],
    ['秋水长风','雁影横秋水，长天入一舟。'],
    ['翠微行舟','一棹分山色，双峰落水心。'],
    ['叠嶂浮光','回峰分晓色，碎影逐波生。'],
    ['晴岚远渡','岚开千嶂远，风送片帆轻。'],
    ['寒江孤屿','寒江生暮霭，小屿独擎松。'],
    ['栖霞静渚','霞停芳渚上，山入白云深。'],
    ['清溪入画','闲云随水去，青嶂倚天长。']
  ];

  function random(seed) {
    let n = seed >>> 0;
    return () => {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      return n / 4294967296;
    };
  }
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const first = {seed: 217, palette: 0, height: 55, mist: 52, woods: 65, sunX: 61, sunY: 30};
  function normalize(data = {}) {
    const result = {};
    for (const [k, [lo, hi]] of Object.entries({
      seed: [1,9999], palette: [0, palettes.length - 1], height: [0,100], mist: [0,100],
      woods: [0,100], sunX: [10,90], sunY: [15,55]
    })) {
      const n = data?.[k];
      result[k] = Number.isFinite(n) ? clamp(Math.round(n),lo,hi) : first[k];
    }
    return result;
  }
  const key = state => Object.values(normalize(state)).join('-');
  function decode(str) {
    if (!/^\d{1,4}(-\d{1,3}){6}$/.test(str)) return null;
    const parts = str.split('-').map(Number);
    const state = normalize(Object.fromEntries(Object.keys(first).map((k,i) => [k,parts[i]])));
    return key(state) === str ? state : null;
  }
  function title(s) {
    const id = (s.seed - 1) % titles.length;
    const [name, verse] = titles[id];
    if (s.palette !== 4) return [name, verse];
    return [['霁月清江','寒江夜渡','月白风清','夜雨松溪'][id % 4], '一溪浮月白，万岭入夜深。'];
  }
  function layout(s, w, h) {
    const narrow = clamp((1.15 - w/h) * 1.5,0,1);
    const r = random(s.seed * 709);
    const peak = s.seed === first.seed ? .825 : .68 + r()*.27;
    const boat = s.seed === first.seed ? .545 : .433 + r()*.191;
    const level = .681 + narrow*.022;
    const size = Math.min(w*1.05,h);
    return {
      narrow, peak, boat, level, size,
      sun: {x: w*s.sunX/100, y: h*(s.sunY/100 + narrow*.066),
        radius: Math.min(w*.112,h*.098)},
      boatY: level+.079, scale: 1+(s.height-55)*.008
    };
  }
  return {first, palettes, random, clamp, normalize, key, decode, title, layout};
})();
if (typeof module !== 'undefined') module.exports = ShanWai;
