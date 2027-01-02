'use strict';
(function (root) {
  const { tictactoe: TT, losses: L, datasets } = root.Synapse;
  const C = { cyan: '#5deed1', magenta: '#ffab71', text: '#edf6ff', bg: '#0e1728', muted: '#94a7c4' };
  function layout(editor, W, H) {
    const margin = Math.min(65, W * 0.14);
    editor.layers.forEach((col, l) =>
      col.forEach((n, i) => {
        const span = Math.min(H - 74, (col.length - 1) * Math.min(99, H * 0.33));
        n.pos.x = margin + ((W - 2 * margin) * l) / (editor.layers.length - 1);
        n.pos.y = H / 2 + span * (i / Math.max(1, col.length - 1) - 0.5);
        n.radius = Math.min(19, Math.max(3, (span / Math.max(1, col.length - 1)) * 0.34 || 19));
      })
    );
  }
  function line(g, x, y, u, v, color, w = 1) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.strokeStyle = color;
    g.lineWidth = w;
    g.stroke();
  }
  function dot(g, x, y, r, color, stroke, w = 1) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = w;
      g.stroke();
    }
  }
  function label(g, s, x, y, color = C.muted, size = 11) {
    g.fillStyle = color;
    g.font = size + 'px Consolas, monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(s, x, y);
  }
  function spline(a, b, t) {
    const u = t * t * (3 - 2 * t);
    return [a.x + (b.x - a.x) * (0.5 * t + 0.5 * u), a.y + (b.y - a.y) * u];
  }
  function drawGraph(g, editor, net, sel, wire, W, H, { values = [], time = 0 } = {}) {
    g.clearRect(0, 0, W, H);
    g.save();
    g.fillStyle = '#61779836';
    for (let y = 10; y < H; y += 18) for (let x = 9; x < W; x += 18) g.fillRect(x, y, 1.4, 1.4);
    const nodes = new Map();
    const dense = editor.edges.length > 80;
    editor.layers.forEach((col, l) => {
      const x = col[0].pos.x;
      line(g, x, 26, x, H - 20, '#6ea6de1a');
      label(g, (l === 0 ? 'IN' : l === editor.layers.length - 1 ? 'OUT' : 'H' + l) + ' · ' + col.length, x, 16);
      col.forEach((n, i) => nodes.set(n.id, { n, i, l }));
    });
    for (const e of editor.edges) {
      const { n: from, i, l } = nodes.get(e.from),
        to = nodes.get(e.to);
      const a = from.pos,
        b = to.n.pos,
        w = net.W[l][to.i][i],
        power = Math.tanh(Math.abs(w) * 0.9);
      const on = sel?.edgeId === e.id || [e.from, e.to].includes(wire || sel?.nodeId);
      const color = w >= 0 ? C.cyan : C.magenta;
      const d = (b.x - a.x) / 6;
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.bezierCurveTo(a.x + d, a.y, b.x - d, b.y, b.x, b.y);
      g.lineWidth = on ? 2.8 : dense ? 0.75 : 1 + power * 1.8;
      g.globalAlpha = on ? 1 : sel || wire ? 0.08 : dense ? 0.05 + power * 0.2 : 0.23 + power * 0.61;
      g.strokeStyle = color;
      g.stroke();
      const signal = Math.tanh(Math.abs((values[l]?.[i] || 0) * w));
      if ((on || (!dense && !sel && signal > 0.04)) && time) {
        const [x, y] = spline(a, b, (time * 0.00085 + e.id * 0.39) % 1);
        dot(g, x, y, 1.6 + signal * 1.6, '#fff');
      }
    }
    g.globalAlpha = 1;
    for (const { n, i, l } of nodes.values()) {
      const { x, y } = n.pos,
        r = n.radius,
        val = values[l]?.[i] || 0;
      const on = sel?.nodeId === n.id || wire === n.id;
      const color =
        n.kind === 'input' ? '#9dbbff' : n.kind === 'output' ? '#dbc3ff' : val >= 0 ? C.cyan : C.magenta;
      const power = Math.tanh(Math.abs(val));
      if (r >= 6) {
        g.shadowBlur = on ? 23 : 5 + power * 14;
        g.shadowColor = color;
      }
      dot(g, x, y, r, '#0b1729', on ? 'white' : color, on ? 3 : 1.4);
      g.shadowBlur = 0;
      if (on) dot(g, x, y, r + 4, 'transparent', '#ffffff99');
      dot(g, x, y, Math.max(1, r - 3), color + Math.round(18 + power * 155).toString(16));
      if (r >= 12) label(g, n.kind === 'output' && editor.outputCount > 1 ? i : n.label, x, y, C.text, 12);
      if (r >= 15 && W > 360) label(g, val.toFixed(2), x, y + r + 11, color);
    }
    g.restore();
  }
  function hitNode(editor, x, y) {
    let best = null,
      d = Infinity;
    for (const n of editor.layers.flat()) {
      const dist = Math.hypot(n.pos.x - x, n.pos.y - y);
      if (dist < Math.max(n.radius + 5, 10) && dist < d) {
        d = dist;
        best = n;
      }
    }
    return best;
  }
  function hitEdge(editor, x, y) {
    let best = null,
      dist = 6;
    for (const e of editor.edges) {
      const a = editor.node(e.from).pos,
        b = editor.node(e.to).pos;
      let p = [a.x, a.y];
      for (let i = 1; i <= 24; i++) {
        const q = spline(a, b, i / 24),
          d = pointSegDist(x, y, ...p, ...q);
        if (d < dist) {
          best = e;
          dist = d;
        }
        p = q;
      }
    }
    return best;
  }
  function pointSegDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1,
      dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function drawLoss(g, h, W, H) {
    g.clearRect(0, 0, W, H);
    for (let i = 1; i < 5; i++) line(g, 0, (H * i) / 5, W, (H * i) / 5, '#33415a99');
    if (h.length < 2) {
      label(g, 'LOSS / ACC', W / 2, H / 2, C.muted, 10);
      return;
    }
    const max = Math.max(...h.map((e) => e.loss), 0.001);
    for (const key of ['loss', 'acc']) {
      g.beginPath();
      h.forEach((e, i) =>
        g.lineTo((i * W) / (h.length - 1), H - 2 - (e[key] * (H - 4)) / (key === 'loss' ? max : 1))
      );
      g.lineWidth = 1.8;
      g.strokeStyle = key === 'loss' ? C.magenta : C.cyan;
      g.stroke();
    }
  }
  // Interpolate crossings inside each grid cell so the contour stays smooth when enlarged.
  const fields = new WeakMap();
  function field(net, range) {
    const key = JSON.stringify([net.W, net.b, net.acts, net.outAct, range]);
    if (fields.get(net)?.key === key) return fields.get(net);
    const [a, b, c, d] = range,
      N = 55,
      cv = document.createElement('canvas');
    cv.width = cv.height = N + 1;
    const g = cv.getContext('2d'),
      values = [],
      segments = [];
    for (let j = 0; j <= N; j++) {
      const row = [];
      for (let i = 0; i <= N; i++) {
        const v = net.predict([a + ((b - a) * i) / N, d + ((c - d) * j) / N])[0];
        row.push(v);
        const rgb = v < 0.5 ? [25, 122, 114] : [164, 78, 54],
          t = Math.abs(v - 0.5) * 2;
        g.fillStyle = 'rgb(' + rgb.map((k, i) => Math.round([19, 31, 54][i] * (1 - t) + k * t)).join(',') + ')';
        g.fillRect(i, j, 1, 1);
      }
      values.push(row);
    }
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const p = [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ],
          cut = [];
        p.forEach(([x, y], k) => {
          const [u, v] = p[(k + 1) % 4],
            m = values[y][x],
            n = values[v][u];
          if (m < 0.5 === n < 0.5) return;
          const t = (0.5 - m) / (n - m);
          cut.push([(x + (u - x) * t) / N, (y + (v - y) * t) / N]);
        });
        for (let k = 0; k < cut.length; k += 2) segments.push([cut[k], cut[k + 1]]);
      }
    const out = { key, cv, segments };
    fields.set(net, out);
    return out;
  }
  function drawBoundary(g, net, ds, W, H, range, probe, fork) {
    const [a, b, c, d] = range,
      X = (x) => (W * (x - a)) / (b - a),
      Y = (y) => (H * (d - y)) / (d - c);
    const f = field(net, range);
    g.save();
    g.drawImage(f.cv, 0.5, 0.5, 55, 55, 0, 0, W, H);
    for (let i = 1; i < 8; i++) {
      line(g, 0, (i * H) / 8, W, (i * H) / 8, '#e2efff12');
      line(g, (i * W) / 8, 0, (i * W) / 8, H, '#e2efff12');
    }
    line(g, X(0), 0, X(0), H, '#e2efff40');
    line(g, 0, Y(0), W, Y(0), '#e2efff40');
    for (const model of fork ? [fork, net] : [net]) {
      g.beginPath();
      for (const [[x, y], [u, v]] of field(model, range).segments) {
        g.moveTo(x * W, y * H);
        g.lineTo(u * W, v * H);
      }
      g.setLineDash(model === net ? [] : [2, 4]);
      g.lineWidth = model === net ? 2 : 1.4;
      g.strokeStyle = model === net ? '#f6f3df' : '#bbafff';
      g.shadowBlur = 7;
      g.shadowColor = '#c6dfff';
      g.stroke();
      g.shadowBlur = 0;
    }
    const r = ds.inputs.length < 12 ? 8 : W < 400 ? 3.6 : 4.5;
    ds.inputs.forEach(([x, y], i) => {
      if (ds.targets[i][0]) {
        g.save();
        g.translate(X(x), Y(y));
        g.rotate(Math.PI / 4);
        g.fillStyle = C.magenta;
        g.strokeStyle = '#351b1c';
        g.lineWidth = 1.2;
        g.fillRect(-r, -r, r * 2, r * 2);
        g.strokeRect(-r, -r, r * 2, r * 2);
        g.restore();
      } else dot(g, X(x), Y(y), r, C.cyan, '#09262c', 1.4);
    });
    if (probe) {
      const x = X(probe[0]),
        y = Y(probe[1]);
      dot(g, x, y, r + 5, '#ffffff11', '#fff', 2);
      dot(g, x, y, r + 7, 'transparent', '#121826bb');
    }
    g.restore();
  }
  function board(W, H) {
    return Math.floor(Math.min((W * 0.49 - 16) / 5, (H - 32) / 7));
  }
  function drawDigitsViz(g, net, W, H, ink = datasets.glyphArray(5)) {
    g.clearRect(0, 0, W, H);
    const cell = board(W, H),
      x = (W * 0.5 - cell * 5) / 2,
      y = (H - cell * 7) / 2;
    ink.forEach((v, i) => {
      g.fillStyle = v > 0.5 ? C.cyan : '#24314a';
      g.fillRect(x + (i % 5) * cell, y + Math.floor(i / 5) * cell, cell - 2, cell - 2);
    });
    const p = net.predict(ink);
    p.forEach((v, i) => {
      const y = 16 + ((H - 32) * (i + 0.5)) / 10;
      label(g, i, W * 0.54, y, C.text, 13);
      line(g, W * 0.59, y, W - 44, y, '#2b384e', 7);
      line(g, W * 0.59, y, W * 0.59 + (W * 0.41 - 44) * v, y, i === L.argmax(p) ? C.magenta : C.cyan, 7);
      label(g, Math.round(100 * v) + '%', W - 22, y);
    });
  }
  function drawTTT(ctx, ttt, W, H) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);
    const size = Math.min(W - 40, H - 80);
    const ox = (W - size) / 2,
      oy = (H - size) / 2;
    // 棋盘线
    ctx.strokeStyle = C.muted;
    ctx.lineWidth = 2;
    const cw = size / 3;
    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(ox + i * cw, oy);
      ctx.lineTo(ox + i * cw, oy + size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ox, oy + i * cw);
      ctx.lineTo(ox + size, oy + i * cw);
      ctx.stroke();
    }
    // 落子
    ctx.font = cw * 0.62 + 'px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 9; i++) {
      const r = Math.floor(i / 3),
        c = i % 3;
      const cx = ox + c * cw + cw / 2,
        cy = oy + r * cw + cw / 2;
      if (ttt.board[i] === 1) {
        ctx.fillStyle = C.cyan;
        ctx.fillText('✕', cx, cy + 2);
      } else if (ttt.board[i] === -1) {
        ctx.fillStyle = C.magenta;
        ctx.fillText('◯', cx, cy + 2);
      }
    }
    // 高亮胜线
    const w = TT.winner(ttt.board);
    if (w !== 0 && ttt.winLine) {
      const [a, b, c] = ttt.winLine;
      ctx.strokeStyle = w === 1 ? C.cyan : C.magenta;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ox + (a % 3) * cw + cw / 2, oy + Math.floor(a / 3) * cw + cw / 2);
      ctx.lineTo(ox + (c % 3) * cw + cw / 2, oy + Math.floor(c / 3) * cw + cw / 2);
      ctx.stroke();
    }
    // 状态
    ctx.fillStyle = C.text;
    ctx.font = '14px "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(ttt.msg, W / 2, H - 10);
    // 提示
    ctx.fillStyle = C.muted;
    ctx.font = '11px "Microsoft YaHei", sans-serif';
    ctx.fillText('点击棋盘落子（你 ' + (ttt.userSide === 1 ? '✕ 先手' : '◯ 后手') + '）', W / 2, oy - 8);
  }

  root.Synapse = root.Synapse || {};
  root.Synapse.render = {
    board,
    layout: layout,
    drawGraph: drawGraph,
    hitNode: hitNode,
    hitEdge: hitEdge,
    drawLoss: drawLoss,
    drawBoundary: drawBoundary,
    drawDigitsViz: drawDigitsViz,
    drawTTT: drawTTT,
  };
})(window);
