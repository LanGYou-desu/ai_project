/* LOOM · live weaving studio */
(function () {
  'use strict';
  const {
    weave: W,
    dsl: D,
    patterns: P,
    yarn: Y,
    fabric: F,
    draftview: DV,
    punchcards: PC,
    loomview: LV,
    audio,
  } = window.Loom;
  const $ = (id) => document.getElementById(id);
  const listen = (id, fn, event = 'click') => $(id).addEventListener(event, fn);
  const sound = audio.create(),
    SAVE_KEY = 'loom.draft.v1';
  const el = {},
    state = {
      tiles: P.tiles(),
      view3: { cs: 8, ox: 0, oy: 0 },
      dock: 'draft',
      view: 'real',
      grid: false,
      paint: false,
      invalid: false,
    };
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  let pinchLast = 0,
    plate = LV.motif('wave'),
    plateName = '水波',
    active = 'plate',
    selected = null;
  const fmt = (n, d = 2) => Number(n).toFixed(d);
  const loom = LV.create($('fabric'), {
    onSound: (k) => {
      if (sound.isEnabled()) sound[k]();
    },
    onPick() {
      syncRows();
      renderDock();
    },
  });
  const copyMatrix = (m) => m.map((row) => Uint8Array.from(row));
  const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  function saveDraft() {
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          code: el.editor.value,
          grid: state.grid,
          view: state.view,
          plate,
          plateName,
          count: +$('repeat').value,
          arrange: $('arrange').value,
          woven: loom.getWoven(),
        })
      );
    } catch {
      el.diagnostics.textContent = '无法在浏览器内保存，请复制程序。';
    }
  }
  function loadDraft() {
    try {
      const v = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (typeof v?.code === 'string') return v;
    } catch {}
  }
  function generate() {
    const matrix = LV.compose(plate, clamp(Math.floor(+$('repeat').value) || 2, 1, 5), $('arrange').value);
    const draft = W.build({
      liftplan: matrix,
      warpYarn: state.draft?.warpYarn || '#f6dab0',
      weftYarn: state.draft?.weftYarn || '#1c4652',
      title: plateName + ' · 提花',
    }).draft;
    return D.serialize(draft);
  }
  function drawPlate() {
    const c = $('tile').getContext('2d');
    c.fillStyle = '#e1d8c9';
    c.fillRect(0, 0, 504, 504);
    for (let y = 0; y < 12; y++)
      for (let x = 0; x < 12; x++) {
        c.fillStyle = plate[y][x] ? state.draft?.warpYarn || '#f6dab0' : state.draft?.weftYarn || '#1c4652';
        c.fillRect(x * 42 + 1, y * 42 + 1, 40, 40);
      }
    $('count').textContent = $('repeat').value + ' × ' + $('repeat').value;
  }
  function choose(page) {
    active = page;
    for (const id of ['source', 'plate', 'draft']) $(id).hidden = id !== page;
    for (const btn of $('design').querySelectorAll('button'))
      btn.classList.toggle('active', btn.dataset.page === page);
    if (page === 'draft') renderDock();
  }
  function syncRows() {
    const n = loom.getWoven(),
      max = loom.state.matrix.length;
    $('rows').textContent = n + ' / ' + max + ' 纬';
    $('seek').max = max;
    $('seek').value = n;
    $('loom-play').textContent = loom.isPlaying() ? '暂停' : n === max ? '开始织造' : n === 0 ? '开织' : '续织';
  }
  function run(opts = {}) {
    clearTimeout(state.dirtyTimer);
    state.dirtyTimer = null;
    const parsed = D.parse(el.editor.value),
      built = W.build(parsed.spec);
    const errors = parsed.errors.concat(built.errors);
    const warnings = parsed.warnings.concat(built.warnings);
    state.invalid = errors.length > 0;
    $('tileNote').textContent = '拖动涂绘会按花版重织整幅布。若想改动单针，请用手绘。';
    for (const id of [
      'btn-png',
      'loom-play',
      'loom-reset',
      'seek',
      'chk-paint',
      'loom-edit',
      'swap',
      'palette',
      'yarn0',
      'yarn1',
    ])
      $(id).disabled = state.invalid;
    el.diagnostics.innerHTML =
      errors
        .concat(warnings)
        .map(
          (e) =>
            '<div class="diag ' +
            (errors.includes(e) ? 'err' : 'warn') +
            '">' +
            (e.line ? '第 ' + e.line + ' 行 · ' : '') +
            esc(e.msg) +
            '</div>'
        )
        .join('') || '✓　程序有效 · 草稿自动保存';
    if (state.invalid) {
      state.paintMatrix = null;
      loom.pause();
      syncRows();
      saveDraft();
      return false;
    }
    state.draft = built.draft;
    state.origin = parsed.origin;
    state.analysis = W.analyze(state.draft, { library: state.tiles });
    state.paintMatrix = state.paint ? copyMatrix(state.analysis.matrix) : null;
    state.texture = null;
    const { warpCount: w, weftCount: h, warpYarn, weftYarn } = state.draft;
    loom.setMatrix(state.analysis.matrix, warpYarn, weftYarn);
    loom.seek(opts.woven ?? h);
    syncRows();
    el.title.textContent = state.draft.title;
    $('dims').textContent = w + ' × ' + h;
    [warpYarn, weftYarn].forEach((color, i) => {
      const hex = Y.normalizeColor(color);
      $('yarn' + i).value = hex;
      $('hex' + i).textContent = hex;
      $('reel' + i).style.cssText = '--dye:' + hex;
    });
    selected = null;
    $('trace').disabled = true;
    $('trace').textContent = '点布面查针脚';
    el.hint.textContent = state.paint ? '拖动手绘 · 自动写回' : '拖动平移 · 双击适应';
    if (!opts.keepView) fitView();
    drawPlate();
    renderAll();
    saveDraft();
    return true;
  }
  function fitCanvas(canvas, w, h) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var pw = Math.max(1, Math.round(w * dpr)),
      ph = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== pw) canvas.width = pw;
    if (canvas.height !== ph) canvas.height = ph;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { w: w, h: h, ctx: ctx };
  }

  function stageBox() {
    var r = el.stage.getBoundingClientRect();
    return { w: Math.max(60, r.width), h: Math.max(60, r.height) };
  }
  function fitView() {
    if (!state.analysis) return;
    var box = stageBox();
    var Wc = state.draft.warpCount,
      Hc = state.draft.weftCount;
    var cs = F.fitCellSize(Wc, Hc, box.w - 28, box.h - 28, 30);
    state.view3.cs = cs;
    state.view3.ox = (box.w - Wc * cs) / 2;
    state.view3.oy = (box.h - Hc * cs) / 2;
    updateZoomLabel();
  }
  function updateZoomLabel() {
    var base = state.analysis
      ? F.fitCellSize(state.draft.warpCount, state.draft.weftCount, stageBox().w - 28, stageBox().h - 28, 30)
      : 8;
    el.zoomLabel.textContent = Math.round((state.view3.cs / base) * 100) + '%';
  }

  function renderFabric() {
    if (!state.analysis || !el.stage.clientWidth) return;
    const box = stageBox();
    if (box.w !== state.w || box.h !== state.h || state.dpr !== window.devicePixelRatio) {
      state.w = box.w;
      state.h = box.h;
      state.dpr = window.devicePixelRatio;
      fitCanvas(el.fabric, box.w, box.h);
    }
    const real = state.view === 'real';
    const matrix = state.paintMatrix || state.analysis.matrix;
    if (!state.texture || state.real !== real || state.painting) {
      state.real = real;
      state.texture = F.texture(matrix, state.draft.warpYarn, state.draft.weftYarn, real);
    }
    loom.draw(box.w, box.h, {
      ...state.view3,
      cloth: state.texture,
      grid: state.grid,
      real,
      flat: state.paint,
    });
  }
  function renderDock() {
    if (active !== 'draft' || !state.analysis) return;
    const box = el.dockBody.getBoundingClientRect();
    const { ctx, w: width, h: height } = fitCanvas(el.dockCanvas, box.width, box.height);
    if (state.dock === 'draft') DV.draw(ctx, state.draft, { width, height, current: loom.getPick(), background: '#1f3230' });
    else PC.draw(ctx, state.analysis.matrix, { width, height, current: loom.getPick(), background: '#1f3230' });
  }
  function renderSide() {
    var a = state.analysis;
    if (!a) return;
    var cls = a.classify;

    el.identifyLabel.textContent = cls.label;
    var kv = [];
    kv.push(['最小循环', a.repeat.w + ' 经 × ' + a.repeat.h + ' 纬']);
    if (cls.regular) {
      kv.push([
        '组织参数',
        cls.regular.repeat + ' 枚 / 经浮 ' + cls.regular.warpFloat + ' / 飞数 ' + cls.regular.step,
      ]);
    }
    if (cls.block) kv.push(['方块尺寸', cls.block.a + ' 经 × ' + cls.block.b + ' 纬']);
    kv.push([
      '经面比例',
      fmt(cls.warpRatio * 100, 1) +
        '%（' +
        (cls.warpRatio > 0.55 ? '偏经面' : cls.warpRatio < 0.45 ? '偏纬面' : '接近平衡') +
        '）',
    ]);
    if (a.libraryMatch) kv.push(['纹样库比对', '命中「' + a.libraryMatch.name + '」']);
    if (cls.notes && cls.notes.length) kv.push(['说明', cls.notes.join('；')]);
    el.identifyKv.innerHTML = kv
      .map(function (r) {
        return '<li><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></li>';
      })
      .join('');

    var f = a.floats,
      it = a.interlacement;
    el.statsKv.innerHTML = [
      ['最大经浮长', f.warp.max + '（平均 ' + fmt(f.warp.mean, 2) + '）'],
      ['最大纬浮长', f.weft.max + '（平均 ' + fmt(f.weft.mean, 2) + '）'],
      ['经线交织次数', it.ends.min + ' – ' + it.ends.max + ' 次 / 循环'],
      ['纬线交织次数', it.picks.min + ' – ' + it.picks.max + ' 次 / 循环'],
      ['织物尺寸', state.draft.warpCount + ' × ' + state.draft.weftCount + ' 根'],
      [
        '织造方式',
        state.draft.liftplan
          ? '手绘提升计划（每纬独立控制）'
          : state.draft.shaftCount + ' 片综框 / ' + state.draft.treadleCount + ' 根踏杆',
      ],
    ]
      .map(function (r) {
        return '<li><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></li>';
      })
      .join('');

    renderHist(f);

    var warns = a.warnings;
    el.warnList.innerHTML = warns.length
      ? warns
          .map(function (w) {
            return '<li>' + esc(w) + '</li>';
          })
          .join('')
      : '<li class="none">结构上没发现明显问题</li>';

    renderSpec();
  }

  function renderHist(f) {
    var maxL = Math.max(4, f.warp.max, f.weft.max);
    var top = 1;
    for (var L = 1; L <= maxL; L++) top = Math.max(top, f.warp.hist[L] || 0, f.weft.hist[L] || 0);
    var html =
      '<div class="hist-legend"><span class="sw warp"></span>经浮长 <span class="sw weft"></span>纬浮长</div>';
    for (var k = 1; k <= maxL; k++) {
      var wv = f.warp.hist[k] || 0,
        tv = f.weft.hist[k] || 0;
      html +=
        '<div class="hist-row">' +
        '<span class="hist-l">' +
        k +
        '</span>' +
        '<span class="hist-track"><i class="warp" style="width:' +
        (wv / top) * 100 +
        '%"></i></span>' +
        '<span class="hist-track"><i class="weft" style="width:' +
        (tv / top) * 100 +
        '%"></i></span>' +
        '<span class="hist-n">' +
        wv +
        ' / ' +
        tv +
        '</span>' +
        '</div>';
    }
    el.hist.innerHTML = html;
  }

  function renderSpec() {
    var s = W.fabricSpec({
      endsPerCm: Number(el.specEpc.value),
      picksPerCm: Number(el.specPpc.value),
      warpTex: Number(el.specTw.value),
      weftTex: Number(el.specTf.value),
    });
    el.specKv.innerHTML = [
      ['克重', fmt(s.gsm, 1) + ' g/m²'],
      ['每米经纱', s.endsPerM + ' 根'],
      ['每米纬纱', s.picksPerM + ' 根'],
      ['纬密 / 经密', fmt(s.densityRatio, 2)],
      ['纱线直径', fmt(s.warpDia, 3) + ' / ' + fmt(s.weftDia, 3) + ' mm（按棉 ρ≈1.5）'],
      [
        '织物覆盖率',
        fmt(s.cover * 100, 1) +
          '%（经 ' +
          Math.round(s.coverWarp * 100) +
          '% / 纬 ' +
          Math.round(s.coverWeft * 100) +
          '%）',
      ],
    ]
      .map(function (r) {
        return '<li><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></li>';
      })
      .join('');
  }

  function renderAll() {
    renderFabric();
    renderDock();
    renderSide();
  }

  /* ================= 手绘提花 ================= */

  function stamp(cell) {
    var m = state.paintMatrix,
      y = cell.p,
      x = cell.e,
      mode = Number($('paint-symmetry').value);
    var bottom = m.length - 1 - y,
      right = m[y].length - 1 - x;
    m[y][x] = state.paintValue;
    if (mode >= 2) m[y][right] = state.paintValue;
    if (mode === 4) m[bottom][x] = m[bottom][right] = state.paintValue;
  }

  function applyPaint() {
    state.draft = W.build({
      liftplan: copyMatrix(state.paintMatrix),
      warpYarn: state.draft.warpYarn,
      weftYarn: state.draft.weftYarn,
      title: state.draft.title,
    }).draft;
  }
  function commitPaint() {
    el.editor.value = D.serialize(state.draft);
    updateGutter();
    run({ keepView: true });
  }
  function updateGutter() {
    var lines = el.editor.value.split('\n').length;
    var out = [];
    for (var i = 1; i <= lines; i++) out.push(i);
    el.gutter.textContent = out.join('\n');
    el.gutter.scrollTop = el.editor.scrollTop;
  }

  function exportPng() {
    if (state.dirtyTimer) run();
    if (!state.analysis || state.invalid) return;
    const { warpCount: w, weftCount: h, title } = state.draft;
    const cloth =
      state.texture ||
      F.texture(state.analysis.matrix, state.draft.warpYarn, state.draft.weftYarn, state.view === 'real');
    const scale = Math.max(1, Math.min(96, Math.floor(2880 / Math.max(w, h))));
    const cv = document.createElement('canvas');
    cv.width = Math.max(720, scale * w + 144);
    cv.height = scale * h + 246;
    const c = cv.getContext('2d');
    c.fillStyle = '#faf6ec';
    c.fillRect(0, 0, cv.width, cv.height);
    c.fillStyle = '#a34527';
    c.font = 'bold 32px Georgia';
    c.fillText('LOOM    /    ' + title, 72, 78, cv.width - 144);
    c.fillStyle = '#263936';
    c.font = '24px monospace';
    c.fillText(
      w +
        ' 经 × ' +
        h +
        ' 纬　 ·　' +
        state.analysis.classify.label +
        '　 ·　循环 ' +
        state.analysis.repeat.w +
        ' × ' +
        state.analysis.repeat.h,
      72,
      130,
      cv.width - 144
    );
    c.imageSmoothingEnabled = state.view === 'real';
    c.drawImage(cloth, (cv.width - scale * w) / 2, 168, w * scale, h * scale);
    const a = document.createElement('a');
    a.download = title.replace(/[\\/:*?"<>|]/g, '_') + '.png';
    a.href = cv.toDataURL();
    a.click();
  }
  function isMobileLayout() {
    return !!(window.matchMedia && window.matchMedia('(max-width: 940px)').matches);
  }

  function setMobileTab(name) {
    if (!name) return;
    document.body.setAttribute('data-mtab', name);
    Array.prototype.forEach.call(document.querySelectorAll('button[data-mtab]'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-mtab') === name);
    });
    if (name === 'fabric') {
      requestAnimationFrame(function () {
        fitView();
        renderAll();
      });
    } else if (name === 'editor') renderDock();
    else if (name === 'analysis') {
      renderSide();
    }
  }

  function bindMobileTabs() {
    Array.prototype.forEach.call(document.querySelectorAll('button[data-mtab]'), function (b) {
      b.addEventListener('click', function () {
        setMobileTab(b.getAttribute('data-mtab'));
      });
    });
    if (isMobileLayout()) setMobileTab('fabric');
    window.addEventListener('resize', function () {
      if (!isMobileLayout()) {
        document.body.removeAttribute('data-mtab');
      } else if (!document.body.getAttribute('data-mtab')) {
        setMobileTab('fabric');
      }
    });
  }

  function bind() {
    el.editor.addEventListener('input', function () {
      revisions.length = redo.length = 0;
      syncHistory();
      saveDraft();
      updateGutter();
      clearTimeout(state.dirtyTimer);
      state.dirtyTimer = setTimeout(function () {
        run();
      }, 320);
    });
    el.editor.addEventListener('scroll', function () {
      el.gutter.scrollTop = el.editor.scrollTop;
    });
    el.editor.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        run();
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        var s = el.editor.selectionStart,
          t = el.editor.value;
        el.editor.value = t.slice(0, s) + '  ' + t.slice(el.editor.selectionEnd);
        el.editor.selectionStart = el.editor.selectionEnd = s + 2;
        el.editor.dispatchEvent(new Event('input'));
      }
    });

    $('btn-run').addEventListener('click', function () {
      var ok = run();
      if (ok && isMobileLayout()) setMobileTab('fabric');
    });

    el.library.addEventListener('change', function () {
      var p = P.LIBRARY.filter(function (x) {
        return x.id === el.library.value;
      })[0];
      if (!p) return;
      checkpoint();
      el.editor.value = p.dsl;
      updateGutter();
      run();
      el.library.selectedIndex = 0;
      choose('source');
      if (isMobileLayout()) setMobileTab('fabric');
    });

    var segBtns = el.viewSeg.querySelectorAll('button');
    Array.prototype.forEach.call(segBtns, function (b) {
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(segBtns, function (x) {
          x.classList.remove('active');
        });
        b.classList.add('active');
        state.view = b.dataset.view;
        renderFabric();
        saveDraft();
      });
    });

    const revisions = [],
      redo = [];
    function syncHistory() {
      $('weave-undo').disabled = !revisions.length;
      $('weave-redo').disabled = !redo.length;
    }
    function restore(from, to) {
      if (!from.length || state.painting) return;
      to.push(capture());
      const old = from.pop();
      el.editor.value = old.code;
      plate = old.plate;
      plateName = old.name;
      $('repeat').value = old.count;
      $('arrange').value = old.arrange;
      priorCount = old.count;
      priorArrangement = old.arrange;
      updateGutter();
      run();
      syncHistory();
    }
    $('weave-undo').onclick = () => restore(revisions, redo);
    $('weave-redo').onclick = () => restore(redo, revisions);
    function capture() {
      return {
        code: el.editor.value,
        plate: plate.map((r) => r.slice()),
        name: plateName,
        count: $('repeat').value,
        arrange: $('arrange').value,
      };
    }
    function checkpoint() {
      if (revisions.at(-1)?.code !== el.editor.value) revisions.push(capture());
      if (revisions.length > 32) revisions.shift();
      redo.length = 0;
      syncHistory();
    }
    $('loom-edit').onchange = function () {
      const op = this.value;
      this.value = '';
      if (state.dirtyTimer) run();
      if (state.invalid || !state.analysis || !op) return;
      checkpoint();
      const cloth = copyMatrix(state.paintMatrix || state.analysis.matrix);
      if (op === 'quarter') cloth.reverse();
      cloth.forEach((row, y) => {
        if (op === 'mirror' || op === 'quarter') row.reverse();
        if (op === 'shift') {
          const source = row.slice();
          for (let x = 0; x < row.length; x++) row[(x + y) % row.length] = source[x];
        }
        for (let x = 0; x < row.length; x++) {
          if (op === 'invert') row[x] = 1 - row[x];
          if (op === 'repair') {
            const same = (axis) =>
              [1, 2, 3, 4].every((d) => (axis ? cloth[y - d]?.[x] : row[x - d]) === row[x]);
            if (same(true) || same(false)) row[x] = 1 - row[x];
          }
        }
      });
      state.paintMatrix = cloth;
      applyPaint();
      commitPaint();
      if (!state.paint) state.paintMatrix = null;
    };

    el.chkGrid.addEventListener('change', function () {
      state.grid = el.chkGrid.checked;
      renderFabric();
      saveDraft();
    });
    el.chkPaint.addEventListener('change', paintMode);
    function paintMode() {
      if (el.chkPaint.checked && state.analysis) {
        loom.seek(state.analysis.matrix.length);
        syncRows();
      }
      if (state.dirtyTimer) run();
      if (state.invalid) el.chkPaint.checked = false;
      state.paint = el.chkPaint.checked;
      $('paint-symmetry').hidden = !state.paint;
      if (state.paint && state.analysis) {
        state.paintMatrix = copyMatrix(state.analysis.matrix);
        el.stage.classList.add('painting');
        el.hint.textContent = '拖动绘制 · 抬起后自动写入程序';
      } else {
        el.stage.classList.remove('painting');
        el.hint.textContent = '滚轮缩放 · 拖拽平移 · 双击适应';
        state.paintMatrix = null;
      }
      renderFabric();
    }

    $('zoom-in').addEventListener('click', function () {
      zoomAt(1.25);
    });
    $('zoom-out').addEventListener('click', function () {
      zoomAt(1 / 1.25);
    });
    $('zoom-fit').addEventListener('click', function () {
      fitView();
      renderFabric();
    });

    el.fabric.addEventListener(
      'wheel',
      function (e) {
        e.preventDefault();
        var r = el.fabric.getBoundingClientRect();
        zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top);
      },
      { passive: false }
    );

    // Resample the strand between pointer events, including cells whose
    // original value already matches the brush. Mirror each step separately.
    let previousCell = null;
    function stroke(cell) {
      if (!cell) {
        previousCell = null;
        return;
      }
      const start = previousCell || cell;
      const dx = cell.e - start.e,
        dy = cell.p - start.p;
      const steps = Math.max(Math.abs(dx), Math.abs(dy));
      if (previousCell && !steps) return;
      previousCell = cell;
      if (!steps) stamp(cell);
      for (let i = 1; i <= steps; i++) {
        stamp({ e: start.e + Math.round((i * dx) / steps), p: start.p + Math.round((i * dy) / steps) });
      }
      renderFabric();
    }
    function endStroke() {
      if (!state.painting) return;
      state.painting = false;
      previousCell = null;
      applyPaint();
      commitPaint();
    }
    window.addEventListener('blur', endStroke);
    el.fabric.addEventListener('mousedown', function (e) {
      if (e.button > 0) return;
      if (state.dirtyTimer) run();
      var r = el.fabric.getBoundingClientRect();
      var mx = e.clientX - r.left,
        my = e.clientY - r.top;
      if (state.paint && state.paintMatrix) {
        var cell = F.cellAt(mx, my, {
          cellSize: state.view3.cs,
          ox: state.view3.ox,
          oy: state.view3.oy,
          matrix: state.paintMatrix,
        });
        if (cell) {
          checkpoint();
          state.painting = true;
          state.paintValue = state.paintMatrix[cell.p][cell.e] ? 0 : 1;
          stroke(cell);
        }
      } else {
        state.dragging = true;
        state.dragStart = { x: mx, y: my, ox: state.view3.ox, oy: state.view3.oy };
        el.stage.classList.add('dragging');
      }
    });

    window.addEventListener('mousemove', function (e) {
      var r = el.fabric.getBoundingClientRect();
      var mx = e.clientX - r.left,
        my = e.clientY - r.top;
      if (state.painting && state.paintMatrix) {
        var cell = F.cellAt(mx, my, {
          cellSize: state.view3.cs,
          ox: state.view3.ox,
          oy: state.view3.oy,
          matrix: state.paintMatrix,
        });
        stroke(cell);
      } else if (state.dragging) {
        state.view3.ox = state.dragStart.ox + (mx - state.dragStart.x);
        state.view3.oy = state.dragStart.oy + (my - state.dragStart.y);
        renderFabric();
      }
    });

    window.addEventListener('mouseup', function () {
      endStroke();
      if (state.dragging) {
        state.dragging = false;
        el.stage.classList.remove('dragging');
      }
    });

    el.fabric.addEventListener('dblclick', function () {
      if (!state.paint) {
        fitView();
        renderFabric();
      }
    });

    /* 触屏：单指平移 / 手绘，双指捏合缩放 */
    function touchPos(t) {
      var r = el.fabric.getBoundingClientRect();
      return { x: t.clientX - r.left, y: t.clientY - r.top };
    }
    function pinchDist(e) {
      var a = e.touches[0],
        b = e.touches[1];
      var dx = a.clientX - b.clientX,
        dy = a.clientY - b.clientY;
      return Math.sqrt(dx * dx + dy * dy);
    }
    el.fabric.addEventListener(
      'touchstart',
      function (e) {
        if (state.dirtyTimer) run();
        if (e.touches.length >= 2) {
          endStroke();
          pinchLast = pinchDist(e);
          state.dragging = false;
          el.stage.classList.remove('dragging');
          e.preventDefault();
          return;
        }
        var p = touchPos(e.touches[0]);
        if (state.paint && state.paintMatrix) {
          var cell = F.cellAt(p.x, p.y, {
            cellSize: state.view3.cs,
            ox: state.view3.ox,
            oy: state.view3.oy,
            matrix: state.paintMatrix,
          });
          if (cell) {
            checkpoint();
            state.painting = true;
            state.paintValue = state.paintMatrix[cell.p][cell.e] ? 0 : 1;
            stroke(cell);
          }
        } else {
          state.dragging = true;
          state.dragStart = { x: p.x, y: p.y, ox: state.view3.ox, oy: state.view3.oy };
          el.stage.classList.add('dragging');
        }
        e.preventDefault();
      },
      { passive: false }
    );

    el.fabric.addEventListener(
      'touchmove',
      function (e) {
        if (e.touches.length >= 2 && pinchLast > 0) {
          e.preventDefault();
          var d = pinchDist(e);
          var r = el.fabric.getBoundingClientRect();
          var cx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left;
          var cy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top;
          zoomAt(d / pinchLast, cx, cy);
          pinchLast = d;
          return;
        }
        if (e.touches.length !== 1) return;
        e.preventDefault();
        var p = touchPos(e.touches[0]);
        if (state.painting && state.paintMatrix) {
          var cell = F.cellAt(p.x, p.y, {
            cellSize: state.view3.cs,
            ox: state.view3.ox,
            oy: state.view3.oy,
            matrix: state.paintMatrix,
          });
          stroke(cell);
        } else if (state.dragging) {
          state.view3.ox = state.dragStart.ox + (p.x - state.dragStart.x);
          state.view3.oy = state.dragStart.oy + (p.y - state.dragStart.y);
          renderFabric();
        }
      },
      { passive: false }
    );

    function endTouch(e) {
      if (e.touches && e.touches.length > 0) {
        pinchLast = 0;
        state.dragging = false;
        el.stage.classList.remove('dragging');
        return;
      }
      pinchLast = 0;
      endStroke();
      if (state.dragging) {
        state.dragging = false;
        el.stage.classList.remove('dragging');
      }
    }
    el.fabric.addEventListener('touchend', endTouch);
    el.fabric.addEventListener('touchcancel', endTouch);

    for (const btn of $('design').querySelectorAll('button')) btn.onclick = () => choose(btn.dataset.page);
    for (const btn of $('dock-tabs').querySelectorAll('button'))
      btn.onclick = () => {
        state.dock = btn.dataset.dock;
        for (const other of $('dock-tabs').querySelectorAll('button'))
          other.classList.toggle('active', other === btn);
        renderDock();
      };
    function fromPlate(record = true) {
      if (record) checkpoint();
      el.editor.value = generate();
      updateGutter();
      run();
      $('tileNote').textContent = '已同步到布面。每一格对应 3 × 3 个交织点。';
    }
    for (const btn of $('motifs').querySelectorAll('button'))
      btn.onclick = () => {
        checkpoint();
        plate = LV.motif(btn.dataset.id);
        plateName = btn.dataset.id === 'blank' ? '自绘' : btn.textContent;
        fromPlate(false);
      };
    listen('commit', () => {
      fromPlate();
      if (isMobileLayout()) setMobileTab('fabric');
    });
    let priorCount = $('repeat').value,
      priorArrangement = $('arrange').value;
    for (const id of ['repeat', 'arrange'])
      listen(
        id,
        () => {
          checkpoint();
          const undo = revisions.at(-1);
          if (undo) {
            undo.count = priorCount;
            undo.arrange = priorArrangement;
          }
          priorCount = $('repeat').value;
          priorArrangement = $('arrange').value;
          fromPlate(false);
        },
        'change'
      );
    let strokeId = null,
      point,
      value;
    function drawTo(e) {
      if (e.pointerId !== strokeId) return;
      const r = $('tile').getBoundingClientRect(),
        x = clamp(Math.floor(((e.clientX - r.left) * 12) / r.width), 0, 11),
        y = clamp(Math.floor(((e.clientY - r.top) * 12) / r.height), 0, 11);
      if (!point) {
        point = [x, y];
        value = 1 - plate[y][x];
      }
      const steps = Math.max(1, Math.abs(x - point[0]), Math.abs(y - point[1]));
      for (let j = 1; j <= steps; j++)
        plate[Math.round(point[1] + ((y - point[1]) * j) / steps)][
          Math.round(point[0] + ((x - point[0]) * j) / steps)
        ] = value;
      point = [x, y];
      drawPlate();
    }
    listen(
      'tile',
      (e) => {
        if (e.button !== 0 || strokeId != null) return;
        checkpoint();
        strokeId = e.pointerId;
        point = null;
        $('tile').setPointerCapture(strokeId);
        drawTo(e);
      },
      'pointerdown'
    );
    listen('tile', drawTo, 'pointermove');
    listen(
      'tile',
      (e) => {
        if (e.pointerId !== strokeId) return;
        strokeId = null;
        plateName = '自绘';
        fromPlate(false);
      },
      'lostpointercapture'
    );
    function dye(warp, weft) {
      checkpoint();
      let code = el.editor.value;
      for (const [key, color] of [
        ['warp-yarn', warp],
        ['weft-yarn', weft],
      ]) {
        const re = new RegExp('^[ \\t]*' + key + '\\b.*$', 'gm');
        code = re.test(code) ? code.replace(re, key + ' ' + color) : key + ' ' + color + '\n' + code;
      }
      el.editor.value = code;
      updateGutter();
      run({ keepView: true, woven: loom.getWoven() });
    }
    for (const id of ['yarn0', 'yarn1']) listen(id, () => dye($('yarn0').value, $('yarn1').value), 'change');
    listen('swap', () => dye($('yarn1').value, $('yarn0').value));
    listen(
      'palette',
      () => {
        const p = Y.PALETTES[+el.palette.value];
        if (p && el.palette.value !== '') dye(p.warp, p.weft);
        el.palette.selectedIndex = 0;
      },
      'change'
    );
    function seek(index) {
      selected=null;
      $('trace').textContent='点布面查针脚';
      $('trace').disabled=true;
      $('hint').textContent='拖动平移 · 双击适应';
      if (state.paint) {
        el.chkPaint.checked = false;
        paintMode();
      }
      if (state.invalid) return;
      loom.seek(index);
      syncRows();
      renderFabric();
      renderDock();
      saveDraft();
    }
    listen('seek', () => seek(+$('seek').value), 'input');
    listen('loom-speed', () => loom.setSpeed(+$('loom-speed').value), 'input');
    listen('loom-reset', () => seek(0));
    listen('loom-play', () => {
      if (state.dirtyTimer && !run()) return;
      if(!loom.isPlaying())seek(loom.getWoven());
      if (state.paint) {
        el.chkPaint.checked = false;
        paintMode();
      }
      if (loom.isPlaying()) {
        loom.pause();
        saveDraft();
      } else {
        loom.play();
        state.lastT = 0;
        animate();
      }
      syncRows();
    });
    let pending = false;
    function animate() {
      if (!pending) {
        pending = true;
        requestAnimationFrame(frame);
      }
    }
    function frame(t) {
      pending = false;
      if (!loom.isPlaying()) return;
      loom.tick(state.lastT ? Math.min(0.08, (t - state.lastT) / 1000) : 0);
      state.lastT = t;
      renderFabric();
      if (loom.isPlaying()) animate();
      else saveDraft();
    }
    function trace(x, y) {
      if (state.dirtyTimer) run();
      if (state.paint || state.invalid || !state.analysis) return;
      const cell = F.cellAt(x, y, { ...state.view3, cellSize: state.view3.cs, matrix: state.analysis.matrix });
      if (!cell) return;
      const { p, e } = cell,
        d = state.draft;
      const k = (d.liftplan ? state.origin.lift[p] : state.origin.treadling) ?? -1;
      selected = k < 0 ? null : k;
      el.hint.textContent =
        '经 ' + (e + 1) + ' · 纬 ' + (p + 1) + '　' + (state.analysis.matrix[p][e] ? '经线在上' : '纬线在上');
      $('trace').disabled = k < 0;
      $('trace').textContent = k < 0 ? '查看针脚' : '程序第 ' + (k + 1) + ' 行 ↗';
    }
    el.fabric.addEventListener('pointerdown', (e) => {
      const r = el.fabric.getBoundingClientRect();
      trace(e.clientX - r.left, e.clientY - r.top);
    });
    listen('trace', () => {
      if (selected === null) return;
      choose('source');
      if (isMobileLayout()) setMobileTab('editor');
      const lines = el.editor.value.split('\n');
      const start = lines.slice(0, selected).reduce((n, l) => n + l.length + 1, 0);
      el.editor.focus();
      el.editor.setSelectionRange(start, start + lines[selected].length);
      el.editor.scrollTop = Math.max(0, selected * 22 - el.editor.clientHeight / 2);
    });
    listen('btn-png', exportPng);
    listen('btn-copy', async () => {
      try {
        await navigator.clipboard.writeText(el.editor.value);
        $('btn-copy').textContent = '已复制';
      } catch {
        el.editor.focus();
        el.editor.select();
        $('btn-copy').textContent = '请手动复制';
      }
      setTimeout(() => ($('btn-copy').textContent = '复制程序'), 1400);
    });
    listen('btn-sound', () => {
      sound.setEnabled(!sound.isEnabled());
      sound.resume();
      $('btn-sound').textContent = sound.isEnabled() ? '音效开' : '音效关';
    });
    listen('btn-help', () => {
      el.help.hidden = false;
    });
    listen('help-close', () => {
      el.help.hidden = true;
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') el.help.hidden = true;
    });
    for (const id of ['epc', 'ppc', 'tw', 'tf']) listen('spec-' + id, renderSpec, 'input');
    window.addEventListener('resize', () => {
      if (typeof ResizeObserver === 'undefined') fitView();
      renderAll();
    });
  }
  function zoomAt(factor, mx, my) {
    if (!state.analysis) return;
    var box = stageBox();
    if (mx == null) {
      mx = box.w / 2;
      my = box.h / 2;
    }
    var ncs = clamp(state.view3.cs * factor, 0.3, 48);
    state.view3.ox = mx - (mx - state.view3.ox) * (ncs / state.view3.cs);
    state.view3.oy = my - (my - state.view3.oy) * (ncs / state.view3.cs);
    state.view3.cs = ncs;
    updateZoomLabel();
    renderFabric();
  }

  function boot() {
    el.editor = $('editor');
    el.gutter = $('gutter');
    el.diagnostics = $('diagnostics');
    el.fabric = $('fabric');
    el.stage = $('stage');
    el.hint = $('hint');
    el.dock = document.querySelector('.dock');
    el.dockBody = document.querySelector('.dock-body');
    el.dockCanvas = $('dock-canvas');
    el.dockTabs = $('dock-tabs');
    el.loomControls = $('loom-controls');
    el.title = $('draft-title');
    el.viewSeg = $('view-seg');
    el.chkGrid = $('chk-grid');
    el.chkPaint = $('chk-paint');
    el.zoomLabel = $('zoom-label');
    el.identifyLabel = $('identify-label');
    el.identifyKv = $('identify-kv');
    el.statsKv = $('stats-kv');
    el.hist = $('hist');
    el.warnList = $('warn-list');
    el.specKv = $('spec-kv');
    el.specEpc = $('spec-epc');
    el.specPpc = $('spec-ppc');
    el.specTw = $('spec-tw');
    el.specTf = $('spec-tf');
    el.help = $('help');
    el.library = $('library');
    el.palette = $('palette');

    /* 纹样库下拉 */
    var groups = {};
    P.LIBRARY.forEach(function (p) {
      (groups[p.group] = groups[p.group] || []).push(p);
    });
    var html = '<option value="">选择纹样…</option>';
    Object.keys(groups).forEach(function (g) {
      html += '<optgroup label="' + g + '">';
      groups[g].forEach(function (p) {
        html += '<option value="' + p.id + '">' + p.name + '</option>';
      });
      html += '</optgroup>';
    });
    el.library.innerHTML = html;

    el.palette.innerHTML =
      '<option value="">换配色…</option>' +
      Y.PALETTES.map(function (p, i) {
        return '<option value="' + i + '">' + p.name + '</option>';
      }).join('');

    const saved = loadDraft();
    $('repeat').value = '2';
    $('arrange').value = 'repeat';
    if (saved) {
      if (saved.view === 'drawdown') state.view = 'drawdown';
      el.chkGrid.checked = state.grid = !!saved.grid;
      if (
        Array.isArray(saved.plate) &&
        saved.plate.length === 12 &&
        saved.plate.every((r) => Array.isArray(r) && r.length === 12 && r.every((x) => x === 0 || x === 1))
      ) {
        plate = saved.plate;
        plateName = String(saved.plateName || '自绘').split('\n')[0];
        $('repeat').value = clamp(+saved.count || 2, 1, 5);
        $('arrange').value = saved.arrange;
      }
    }
    el.editor.value = saved ? saved.code : generate();
    for (const btn of el.viewSeg.querySelectorAll('button'))
      btn.classList.toggle('active', btn.dataset.view === state.view);
    updateGutter();
    drawPlate();
    bind();
    bindMobileTabs();
    if (!run({ woven: saved?.woven })) {
      choose('source');
      if (isMobileLayout()) setMobileTab('editor');
    }
    if (typeof ResizeObserver !== 'undefined') {
      let prior = stageBox();
      const observer = new ResizeObserver(() => {
        const box = stageBox();
        if (
          !state.analysis ||
          !el.stage.clientWidth ||
          (Math.abs(box.w - prior.w) < 0.5 && Math.abs(box.h - prior.h) < 0.5)
        )
          return;
        const fit = F.fitCellSize(state.draft.warpCount, state.draft.weftCount, prior.w - 28, prior.h - 28, 30);
        const nextFit = F.fitCellSize(state.draft.warpCount, state.draft.weftCount, box.w - 28, box.h - 28, 30);
        if (Math.abs(nextFit - state.view3.cs) < 0.01) {
          prior = box;
          fitView();
          renderFabric();
          return;
        }
        if (Math.abs(fit - state.view3.cs) < 0.01) fitView();
        else {
          state.view3.ox += (box.w - prior.w) / 2;
          state.view3.oy += (box.h - prior.h) / 2;
          updateZoomLabel();
        }
        prior = box;
        renderFabric();
      });
      observer.observe(el.stage);
    }
    window.addEventListener('beforeunload', saveDraft);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
