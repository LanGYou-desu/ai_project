/* The pattern plate and the moving shuttle share the same lift plan. */
(function (root) {
  'use strict';
  const PHASE = { SHED: 0.23, FLY: 0.53, BEAT: 0.24 };
  const clamp = (v, a, b) => Math.min(b, Math.max(v, a));
  // Faces of a jacquard pattern use opposed five-over-one bindings. Both
  // faces are tied down, unlike a binary enlargement of the pattern.
  function compose(tile, count, arrangement) {
    const n = tile.length;
    if (
      !Number.isInteger(count) ||
      count < 1 ||
      count > 5 ||
      n < 1 ||
      n > 16 ||
      !tile.every((r) => r.length === n)
    )
      throw Error('花版尺寸不合适');
    const repeat = n * 3;
    const pins = [0, 3, 1, 5, 2, 4];
    return Array.from({ length: repeat * count }, (_, y) =>
      Uint8Array.from({ length: repeat * count }, (_, x) => {
        let u = Math.floor(x / 3),
          v = Math.floor(y / 3);
        if (arrangement === 'step' && Math.floor(v / n) % 2) u += Math.floor(n / 2);
        if (arrangement === 'mirror') {
          if (Math.floor(u / n) % 2) u = n - 1 - (u % n);
          if (Math.floor(v / n) % 2) v = n - 1 - (v % n);
        }
        const front = tile[v % n][u % n];
        return front ? x % 6 !== pins[y % 6] : x % 6 === pins[(y + 3) % 6];
      })
    );
  }
  function motif(id) {
    return Array.from({ length: 12 }, (_, j) =>
      Array.from({ length: 12 }, (_, i) => {
        const x = Math.min(i, 11 - i),
          y = Math.min(j, 11 - j);
        const d = x + y;
        if (id === 'wave') return +(Math.floor(j + 2.8 * Math.cos((i * Math.PI) / 6) + 6) % 6 < 3);
        if (id === 'plaid') return +((x === 1 || x === 2 || x === 5) !== (y === 1 || y === 2 || y === 5));
        if (id === 'kite') return +(d === 5 || d >= 8 || d < 2);
        if (id === 'blank') return 0;
        return +(d <= 1 || d === 4 || (d >= 6 && d < 10 && x !== y && Math.min(x, y) >= 2));
      })
    );
  }
  function create(canvas, opts = {}) {
    const ctx = canvas.getContext('2d');
    const state = {
      pick: 0,
      t: 0,
      woven: 0,
      playing: false,
      speed: 1,
      matrix: [],
      warpColor: '#253958',
      weftColor: '#efdcb4',
    };
    function seek(index) {
      state.playing = false;
      state.woven = clamp(Math.floor(index) || 0, 0, state.matrix.length);
      state.pick = Math.min(state.woven, Math.max(0, state.matrix.length - 1));
      state.t = 0;
    }
    function setMatrix(m, warp, weft) {
      state.matrix = m;
      state.warpColor = warp;
      state.weftColor = weft;
      seek(0);
    }
    function play() {
      if (!state.matrix.length) return;
      if (state.woven === state.matrix.length) seek(0);
      state.playing = true;
    }
    function tick(dt) {
      if (!state.playing || !Number.isFinite(dt) || dt <= 0) return;
      let remaining = dt * state.speed * 3.2;
      while (state.playing && remaining > 0) {
        const last = state.t,
          step = Math.min(1 - last, remaining);
        remaining -= step;
        state.t += step;
        if (last === 0) opts.onSound?.('shed');
        if (last < PHASE.SHED && state.t >= PHASE.SHED) opts.onSound?.('fly');
        if (last < 1 - PHASE.BEAT && state.t >= 1 - PHASE.BEAT) opts.onSound?.('beat');
        if (state.t >= 1) {
          state.t = 0;
          state.woven++;
          if (state.woven === state.matrix.length) state.playing = false;
          else state.pick = state.woven;
          opts.onPick?.(state.pick, state.woven);
        }
      }
    }
    // Coordinates are in CSS pixels. Cache the finished textile once and
    // unveil it at the cloth fell while the reed beats each new pick.
    function draw(w, h, view) {
      const { matrix: m, warpColor: warp, weftColor: weft, woven, t, pick } = state;
      if (!m.length) return;
      const c = ctx,
        cols = m[0].length,
        rows = m.length;
      const cs = view?.cs || Math.min((w - 28) / cols, (h - 28) / rows);
      const width = cs * cols,
        height = cs * rows,
        x = view?.ox ?? (w - width) / 2,
        y = view?.oy ?? (h - height) / 2;
      c.clearRect(0, 0, w, h);
      const rect = (col, x, y, w, h) => {
        c.fillStyle = col;
        c.fillRect(x, y, w, h);
      };
      const line = (col, n, x, y, x1, y1) => {
        c.strokeStyle = col;
        c.lineWidth = n;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x1, y1);
        c.stroke();
      };
      function timber(x, y, length, thickness, vertical) {
        c.save();
        c.translate(x, y);
        if (vertical) c.rotate(Math.PI / 2);
        const g = c.createLinearGradient(0, 0, 0, thickness);
        ['#79442a', '#eac095', '#b97b4e', '#a4653c', '#734328', '#452d21'].forEach((col, i) =>
          g.addColorStop([0, 0.09, 0.28, 0.58, 0.88, 1][i], col)
        );
        rect(g, 0, 0, length, thickness);
        for (let i = 0; i < 37; i++) {
          const start = (((i * 37) % 53) / 53) * length;
          rect(
            i % 2 ? '#f9dd9938' : '#5f2a1938',
            start,
            (i * 7) % thickness,
            Math.min(length - start, 18 + i * 3),
            0.6
          );
        }
        c.restore();
      }
      function pin(a, b, r) {
        for (const [rad, col] of [
          [r + 1, '#3c2014'],
          [r, '#cd9756'],
          [r * 0.76, '#ffe2a1'],
          [r * 0.6, '#b78143'],
        ]) {
          c.fillStyle = col;
          c.beginPath();
          c.arc(a, b, rad, 0, Math.PI * 2);
          c.fill();
        }
        line('#694426', 1, a - r * 0.45, b + r * 0.3, a + r * 0.45, b - r * 0.3);
      }
      c.save();
      if (!view?.flat) {
        const span = Math.max(width + 12, Math.min(w - 36, width + 90));
        const left = x + width / 2 - span / 2;
        for (const side of [left - 9, left + span - 9]) {
          timber(side + 18, 0, h, 18, true);
          for (let j = 24; j < h - 18; j += 18) rect('#341e15ae', side + 8, j, 3, 3);
        }
        for (const edge of [y - 14, y + height + 1]) {
          timber(left - 12, edge, span + 24, 13);
          for (const side of [left, left + span]) pin(side, edge + 6.5, 4);
        }
      }
      const completed = !!view?.flat || woven === rows;
      const end = y + height,
        cut = completed ? end : y + woven * cs;
      if (!completed) {
        const shed = Math.sin(Math.PI * 0.5 * clamp(t / PHASE.SHED, 0, 1)) * clamp((1 - t) / PHASE.BEAT, 0, 1);
        const flight = clamp((t - PHASE.SHED) / PHASE.FLY, 0, 1);
        const pct = 0.5 - 0.5 * Math.cos(flight * Math.PI);
        const speed = pick % 2 ? 1 - pct : pct;
        const gap = Math.min(41, (end - cut) * 0.6);
        const beat = clamp((t - 1 + PHASE.BEAT) / PHASE.BEAT, 0, 1);
        const shuttleX = x + width * speed,
          shuttleY = cut + gap * (1 - beat);
        const thread = (i, raised) => {
          const center = x + cs * (i + 0.5);
          const thick = Math.min(2.4, cs * (raised ? 0.43 : 0.27));
          line(raised ? warp : '#21191391', thick, center, cut, center, end + 2);
          line(
            raised ? '#ffeccb66' : warp,
            Math.min(1, thick * 0.7),
            center - 0.45,
            cut,
            center - 0.45,
            end + 2
          );
          if (raised && shed > 0) line('#ffecaf88', 1, center, cut, center, shuttleY + gap * shed * 0.33);
        };
        for (let i = 0; i < cols; i++) if (!m[pick][i]) thread(i, false);
        line(weft, 2, pick % 2 ? x + width : x, cut + 1, shuttleX, shuttleY);
        const size = clamp(width * 0.23, 47, 112);
        c.save();
        c.translate(shuttleX, shuttleY);
        c.scale(size / 100, size / 100);
        c.beginPath();
        c.moveTo(-53, 0);
        c.quadraticCurveTo(0, -22, 53, 0);
        c.quadraticCurveTo(0, 22, -53, 0);
        c.fillStyle = '#c2783a';
        c.fill();
        c.strokeStyle = '#603416';
        c.lineWidth = 2;
        c.stroke();
        rect('#502913', -29, -6, 58, 12);
        rect(weft, -22, -5, 44, 10);
        for (let j = -21; j < 22; j += 2) rect('#40231455', j, -5, 0.7, 10);
        pin(-37, 0, 2);
        pin(37, 0, 2);
        c.restore();
        c.globalAlpha = 0.73;
        for (let i = 0; i < cols; i++) if (m[pick][i]) thread(i, true);
        c.globalAlpha = 1;
        timber(x - 9, Math.min(end, shuttleY + 12 * (1 - beat)), width + 18, 6);
      }
      if (view?.cloth) {
        if (!view.flat) {
          c.save();
          c.shadowColor = '#100900bb';
          c.shadowBlur = 12;
          c.shadowOffsetY = 3;
          rect('#382e20', x, y, width, cut - y);
          c.restore();
          for (const edge of [x - 1.6, x + width + 0.4]) {
            rect(warp, edge, y, 1.2, cut - y);
            for (let j = 0; j < Math.min(woven, rows); j += 2) rect(weft, edge, y + j * cs, 1.2, cs);
          }
        }
        c.save();
        c.beginPath();
        c.rect(x, y, width, Math.max(0, cut - y));
        c.clip();
        c.imageSmoothingEnabled = view.real;
        c.drawImage(view.cloth, x, y, width, height);
        c.restore();
      }
      if (view?.grid && cs >= 4) {
        for (let i = 0; i <= cols; i++) line('#19181459', 0.75, x + cs * i, y, x + cs * i, end);
        for (let i = 0; i <= rows; i++) line('#19181459', 0.75, x, y + i * cs, x + width, y + i * cs);
      }
      c.restore();
    }
    return {
      state,
      setMatrix,
      draw,
      tick,
      seek,
      play,
      pause() {
        state.playing = false;
      },
      reset() {
        seek(0);
      },
      getPick: () => state.pick,
      getWoven: () => state.woven,
      isPlaying: () => state.playing,
      setSpeed(s) {
        if (Number.isFinite(s)) state.speed = clamp(s, 0.2, 4);
      },
    };
  }
  const api = { PHASE, create, compose, motif };
  root.Loom = root.Loom || {};
  root.Loom.loomview = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
