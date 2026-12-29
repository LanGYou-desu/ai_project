'use strict';
// Inspection coordinates use the deck's local x and z axes. Puzzles share
// a breadth-first hint search, so a suggestion always starts at the current state.
const Repairs = (() => {
  const jobs = [
    ['南侧检修舱', 0, 3.4, '阀门渗水。舱盖上有人用粉笔写着“钟声一停，抽干底舱”。', 0],
    [
      '北侧透镜手轮',
      0,
      -1.66,
      '灯束扫过水面，小岛消失了。把三个联动齿轮对准零位，才能让光束避开它。',
      1,
    ],
    [
      '西北收报机',
      -1.63,
      -3.65,
      '过载烧断了继电器。把九个触点全部点亮，听筒里就能重新传来母亲的声音。',
      2,
    ],
    ['东南侧盘绳', 2.7, 1.5, '盘绳下面的供液泵卡住了。产房还在等电，分出两份等量的冷却液。', 0],
    [
      '东北望远镜',
      1.58,
      -3.72,
      '目镜里重叠着两片海。三组齿轮之间的错位，让每个灯塔都多出了一个影子。',
      1,
    ],
    [
      '西南救生圈',
      -3.44,
      3.44,
      '救生圈背面嵌着一块老式发报板。只剩最后几处触点，就能让岸上听见我们。',
      2,
    ],
  ];
  function job(n) {
    const [name, x, z, text, kind] = jobs[(n - 1) / 2],
      hard = n >= 7;
    let start, goal, actions, cap;
    if (kind === 0) {
      cap = hard ? [12, 7, 5] : [8, 5, 3];
      start = [...cap];
      start[1] = start[2] = 0;
      goal = [cap[0] / 2, cap[0] / 2, 0];
      actions = [
        [0, 1],
        [0, 2],
        [1, 0],
        [1, 2],
        [2, 0],
        [2, 1],
      ];
    } else if (kind === 1) {
      start = hard ? [1, 1, 1] : [2, 3, 1];
      goal = [0, 0, 0];
      actions = [0, 1, 2];
    } else {
      goal = Array(9).fill(1);
      start = goal.slice();
      actions = goal.map((_, i) => i);
    }
    function apply(state, i) {
      const next = state.slice();
      if (kind === 0) {
        const [a, b] = actions[i],
          amount = Math.min(next[a], cap[b] - next[b]);
        next[a] -= amount;
        next[b] += amount;
      } else if (kind === 1) {
        next[i] = (next[i] + 1) % 6;
        if (i < 2) next[i + 1] = (next[i + 1] + 5) % 6;
      } else {
        for (let j = 0; j < 9; j++)
          if (Math.abs((i % 3) - (j % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3)) <= 1)
            next[j] ^= 1;
      }
      return next;
    }
    if (kind === 2) for (let j of hard ? [0, 1, 2, 4, 6, 7, 8] : [0, 2, 4, 7]) start = apply(start, j);
    function solve(state) {
      const queue = [[state, []]],
        seen = new Set();
      for (let [cur, path] of queue) {
        if (String(cur) === String(goal)) return path;
        if (seen.has(String(cur))) continue;
        seen.add(String(cur));
        for (let i = 0; i < actions.length; i++) queue.push([apply(cur, i), path.concat(i)]);
      }
    }
    return { name, x, z, text, kind, cap, actions, start, goal, apply, solve };
  }
  return { job };
})();
