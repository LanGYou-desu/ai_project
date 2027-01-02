/* LINGUA · Chronological river map. Drawing and pointer picking share one layout. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LINGUA = root.LINGUA || {};
    root.LINGUA.treeview = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const BRANCH_COLORS = [
    '#23564f',
    '#bd5131',
    '#326c93',
    '#87641e',
    '#75426d',
    '#608342',
    '#ae554d',
    '#26696e',
  ];
  const memory = new WeakMap();
  function arrange(h) {
    if (memory.has(h)) return memory.get(h);
    const children = {},
      lanes = {},
      colors = {},
      order = [],
      byId = {};
    for (const [i, b] of h.branches.entries()) {
      byId[b.id] = b;
      children[b.id] = [];
      colors[b.id] = i % BRANCH_COLORS.length;
      if (b.parentId) children[b.parentId].push(b.id);
    }
    // A subtree stays together. Later forks lie inside earlier ones.
    function visit(id) {
      const kids = children[id];
      kids.filter((_, i) => i % 2 === 0).forEach(visit);
      order.push(id);
      kids
        .filter((_, i) => i % 2 === 1)
        .reverse()
        .forEach(visit);
    }
    visit(h.branches[0].id);
    order.forEach((id, i) => (lanes[id] = i / Math.max(1, order.length - 1)));
    const tree = { lanes, colors, order, byId };
    memory.set(h, tree);
    return tree;
  }
  const layout = (h) => arrange(h).lanes;
  const colorIndex = (h) => arrange(h).colors;
  function project(canvas, h, dpr = canvas.clientWidth ? canvas.width / canvas.clientWidth : 1) {
    const w = canvas.width / dpr,
      height = canvas.height / dpr;
    const x0 = 24,
      x1 = w - (w < 480 ? 98 : 144),
      step = (x1 - x0) / h.totalEpochs;
    const { lanes, order } = arrange(h),
      row = (height - 44) / order.length;
    return {
      w,
      height,
      x0,
      x1,
      row,
      step,
      x: (e) => x0 + e * step,
      y: (id) => 10 + row * (0.5 + lanes[id] * (order.length - 1)),
    };
  }
  function fit(s, n) {
    return s.length <= n ? s : s.slice(0, n - 1) + '…';
  }
  function render(canvas, h, state) {
    const ctx = canvas.getContext('2d');
    const { x, y, w, height, x0, x1, step, row } = project(canvas, h);
    const { byId, colors } = arrange(h);
    const now = state.cursorEpoch,
      focus = state.focus || '水',
      compact = w < 480;
    const color = (id) => BRANCH_COLORS[colors[id]];
    const selected = state.selected;
    const ancestors = new Map();
    let b = byId[selected],
      end = now;
    while (b) {
      ancestors.set(b.id, end);
      end = b.bornEpoch;
      b = byId[b.parentId];
    }
    const line = (a, b, c, d, ink, width = 1) => {
      ctx.strokeStyle = ink;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.lineTo(c, d);
      ctx.stroke();
    };
    const point = (a, b, r, ink) => {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(a, b, r, 0, Math.PI * 2);
      ctx.fill();
    };
    ctx.save();
    ctx.clearRect(0, 0, w, height);
    ctx.font = '12px Georgia,serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#645e4e';
    const interval = compact ? 5 : 4;
    for (let e = 0; e <= h.totalEpochs; e++) {
      const xx = x(e);
      if (e % interval === 0) {
        line(xx, 8, xx, height - 32, '#77694030');
        ctx.fillText(String(e * h.yearsPerEpoch), xx, height - 13);
      }
      line(xx, height - 32, xx, height - 28, '#998972');
    }
    const pin = state.pin;
    if (pin) {
      ctx.setLineDash([3, 4]);
      line(x(pin.epoch), 5, x(pin.epoch), height - 32, '#964a26');
      ctx.setLineDash([]);
    }
    ctx.lineCap = 'round';
    for (const branch of h.branches) {
      const { id, parentId, bornEpoch } = branch;
      const ink = color(id),
        yy = y(id),
        a = x(bornEpoch);
      const chosen = id === selected,
        hover = id === state.hovered;
      const active = ancestors.has(id),
        alive = now >= bornEpoch;
      if (chosen || hover) {
        ctx.fillStyle = ink + '12';
        ctx.fillRect(x1 + 8, yy - row * 0.45, w - x1 - 9, row * 0.9);
      }
      if (parentId) {
        const base = y(parentId);
        ctx.strokeStyle = ink;
        ctx.globalAlpha = active ? 1 : alive ? 0.67 : 0.25;
        ctx.lineWidth = active ? 3 : 1.7;
        ctx.beginPath();
        ctx.moveTo(a, base);
        ctx.bezierCurveTo(a + step * 0.38, base, a - step * 0.38, yy, a, yy);
        ctx.stroke();
        ctx.globalAlpha = 1;
        point(a, base, 4, ink);
        point(a, base, 1.6, '#fff9ed');
      }
      line(a, yy, x1, yy, ink + '38', 1.6);
      if (alive) {
        line(a, yy, x(now), yy, ink + 'b0', hover ? 3 : 1.7);
        if (active) line(a, yy, x(ancestors.get(id)), yy, ink, 3.5);
      }
      const log = branch.wordLog[focus] || [];
      let form = '';
      for (const s of log) {
        if (s.epoch > now) break;
        form = s.form;
        if (s.epoch < bornEpoch || !s.epoch) continue;
        point(x(s.epoch), yy, active ? 4.6 : 3.3, ink);
        point(x(s.epoch), yy, active ? 2.5 : 1.7, '#fff6d9');
      }
      if (alive) point(x(now), yy, chosen ? 5 : 3, ink);
      const label = x1 + 16,
        name = parentId ? branch.name : '原语部';
      ctx.fillStyle = alive ? ink : '#857d70';
      ctx.textAlign = 'left';
      ctx.font = (chosen ? 'bold ' : '') + (compact ? '12' : '13') + 'px system-ui';
      ctx.fillText(fit(name, compact ? 8 : 14), label, yy - 8, w - label - 4);
      ctx.font = 'italic bold ' + (compact ? '14' : '16') + 'px Georgia,serif';
      ctx.fillText(
        alive ? fit(form || '—', 16) : bornEpoch * h.yearsPerEpoch + ' 年',
        label,
        yy + 8,
        w - label - 4
      );
    }
    line(x(now), 6, x(now), height - 32, '#b45330', 1.25);
    if (pin && byId[pin.id]) {
      ctx.strokeStyle = '#a85526';
      ctx.lineWidth = 2;
      ctx.strokeRect(x(pin.epoch) - 6, y(pin.id) - 6, 12, 12);
    }
    point(x(now), y(selected), 7.5, '#fff9ed');
    point(x(now), y(selected), 5, '#b94429');
    ctx.restore();
  }
  function hitTest(canvas, h, state, px, py, dpr) {
    const { x0, x1, y, row, step, w } = project(canvas, h, dpr);
    if (px < x0 - 8 || px > w) return {};
    const hit = {};
    if (px <= x1 + 7) hit.epoch = Math.min(h.totalEpochs, Math.max(0, Math.round((px - x0) / step)));
    const nearest = h.branches.find(
      (b) => Math.abs(y(b.id) - py) < row / 2 && (hit.epoch == null || b.bornEpoch <= hit.epoch)
    );
    if (nearest) hit.branchId = nearest.id;
    return hit;
  }
  return { layout, colorIndex, project, render, hitTest, BRANCH_COLORS };
});
