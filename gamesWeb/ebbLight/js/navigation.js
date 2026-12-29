'use strict';
const Nav = (() => {
  const types = ['双桅帆船', '蒸汽客轮', '渔拖船', '货轮', '三桅帆船', '双烟囱邮轮'];
  const mod = (v, n) => ((v % n) + n) % n,
    diff = (a, b) => mod(a - b + 180, 360) - 180;
  function rng(seed) {
    return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  }
  function fleet(n) {
    const random = rng(171 + n * 1307);
    const slots = [0, 1, 2, 3, 4, 5],
      pick = (a) => a.splice(Math.floor(random() * a.length), 1)[0];
    const kinds = [0, 1, 2, 3, 4, 5];
    return Array.from({ length: 6 }, (_, i) => {
      let slot = n === 0 && !i ? slots.shift() : pick(slots),
        type = n === 0 && !i ? kinds.splice(1, 1)[0] : pick(kinds);
      return {
        slot,
        type,
        bearing: mod(6 + n * 73 + slot * 60 + (n || i ? Math.floor(random() * 28) - 14 : 0), 360),
        range: Math.round(150 + random() * 130),
        drift: (i % 2 ? -1 : 1) * (n + 1) * 0.43,
        freq: 320 + Math.floor(random() * 145),
        code: Array.from({ length: 3 + Math.floor((n + i) / 3) }, () =>
          random() > 0.5 ? '–' : '·',
        ).join(''),
      };
    });
  }
  function signal(n, i) {
    let f = fleet(n)[i],
      prev = fleet(n)[i - 1];
    if (n < 2) return '方位 ' + f.bearing + '°';
    if (i === 0 || n % 3 === 0)
      return (
        ['正北', '东北', '正东', '东南', '正南', '西南', '正西', '西北'][
          Math.round(f.bearing / 45) % 8
        ] + '象限'
      );
    let d = diff(f.bearing, prev.bearing);
    return '上一基准 ' + prev.bearing + '° ' + (d < 0 ? '逆' : '顺') + '时针 ' + Math.abs(d) + '°';
  }
  // Each command advances one tide. Arrows on a chart carry the vessel one extra cell.
  const moves = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, 0],
  ];
  function sail(map, s, dir) {
    const { size, tiles, buoys } = map,
      t = (s.t + 1) % 2;
    let x = s.p % size,
      y = Math.floor(s.p / size),
      k = s.k;
    function step(d) {
      x += moves[d][0];
      y += moves[d][1];
      if (x < 0 || x >= size || y < 0 || y >= size) return false;
      const p = y * size + x,
        c = tiles[p];
      if (c === '#' || (c === '~' && t !== 0) || (p === map.end && k < buoys.length)) return false;
      if (p === buoys[k]) k++;
      return true;
    }
    if (!step(dir)) return null;
    const current = '↑→↓←'.indexOf(tiles[y * size + x]);
    if (current >= 0 && !step(current)) return null;
    return { p: y * size + x, t, k };
  }
  function solve(map, start) {
    let queue = [[start, []]],
      seen = new Set();
    for (let i = 0; i < queue.length; i++) {
      const [s, path] = queue[i],
        id = s.p + ':' + s.t + ':' + s.k;
      if (seen.has(id)) continue;
      seen.add(id);
      if (s.p === map.end) return path;
      for (let d = 0; d < 5; d++) {
        const next = sail(map, s, d);
        if (next) queue.push([next, path.concat(d)]);
      }
    }
    return null;
  }
  function chart(n) {
    const size = 6 + Math.floor(n / 3),
      length = size * size,
      random = rng(1936 + n * 1307);
    for (let attempt = 0; attempt < 2000; attempt++) {
      const tiles = Array.from({ length }, () => {
        const roll = random();
        if (roll < 0.18) return '#';
        if (n > 0 && roll < 0.31) return '~';
        if (n >= 3 && roll < 0.46) return '↑→↓←'[Math.floor(random() * 4)];
        return '.';
      });
      const start = { p: length - size, k: 0, t: 0 },
        end = size - 1,
        buoys = [];
      while (buoys.length < 1 + Math.floor(n / 4)) {
        const p = 1 + Math.floor(random() * (length - 2));
        if (p !== start.p && p !== end && !buoys.includes(p)) buoys.push(p);
      }
      for (const p of [start.p, end, ...buoys]) tiles[p] = '.';
      const map = { size, tiles, start, end, buoys },
        solution = solve(map, start);
      if (solution && solution.length >= size * 2 - 2 + n && solution.length <= size * 5)
        return { ...map, fuel: solution.length + Math.max(2, 6 - Math.floor(n / 2)) };
    }
    throw Error('航路生成失败');
  }
  const endings = [
    [
      '无名灯',
      '我在塔顶接了班。铜牌上最后一行慢慢长出我的名字。每年十月，都有一个穿红雨衣的女人划船来，在塔下放一只盛着热汤的罐子。',
    ],
    [
      '岸上的人',
      '码头挤满了迎船的人。他们从我手里接过母亲，喊出她的名字。太阳升起时，拆除队只在礁石上捡到一块干干净净的玻璃。',
    ],
    [
      '一人归航',
      '我牵着她走到路的尽头。镇上谁也没认出我们。风吹过来，手里只剩一件空雨衣。口袋里还有一张双人船票。',
    ],
    [
      '万家灯火',
      '十二封暗电报被我接成了一个完整的回路。每一扇窗都亮了一秒。没有人需要接班。我和母亲一起走进早餐铺，老板给我们添了两副碗筷。',
    ],
  ];
  function ending(s) {
    const shore = s.choices.filter((c) => c === 0).length;
    return endings[
      s.secrets.length === 12 && shore >= 6 ? 3 : s.choices[11] === 1 ? 0 : shore >= 7 ? 1 : 2
    ];
  }
  function fresh() {
    return { n: 0, i: 0, phase: 'radio', choices: [], secrets: [], route: [], mistakes: 0, seconds: 0 };
  }
  return { types, diff, mod, rng, fleet, signal, sail, solve, chart, ending, fresh };
})();
