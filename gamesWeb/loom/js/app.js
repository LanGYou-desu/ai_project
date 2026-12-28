'use strict';
/* LOOM · 界面控制器 */
(function () {
  'use strict';
  var L = window.Loom;
  var W = L.weave, D = L.dsl, P = L.patterns, Y = L.yarn, F = L.fabric,
      DV = L.draftview, PC = L.punchcards, LV = L.loomview;

  var el = {};
  var sound = L.audio.create();
  var state = {
    draft: null, analysis: null, tiles: null,
    view: 'real', grid: false, paint: false,
    paintMatrix: null, painting: false, paintValue: 1,
    dock: 'cards', anim: null, animPick: -1, lastT: 0, dirtyTimer: null,
    view3: { cs: 8, ox: 0, oy: 0 }, dragging: false, dragStart: null
  };
  var SAVE_KEY = 'loom.draft.v1';
  var pinchLast = 0;

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fmt(n, d) { return Number(n).toFixed(d == null ? 2 : d); }

  /* ================= 画布尺寸（考虑高分屏） ================= */
  function fitCanvas(canvas, w, h) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var pw = Math.max(1, Math.round(w * dpr)), ph = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== pw) canvas.width = pw;
    if (canvas.height !== ph) canvas.height = ph;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { w: w, h: h, ctx: ctx };
  }

  /* ================= 草稿自动保存 ================= */
  function saveDraft() {
    if (!el.editor) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        code: el.editor.value,
        view: state.view,
        grid: state.grid
      }));
    } catch (e) { /* 隐私模式 / 配额不足时静默降级 */ }
  }

  function loadDraft() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || typeof obj.code !== 'string') return null;
      return obj;
    } catch (e) { return null; }
  }

  /* ================= 运行织造程序 ================= */
  function run(opts) {
    opts = opts || {};
    clearTimeout(state.dirtyTimer);
    state.dirtyTimer = null;
    saveDraft();
    var parsed = D.parse(el.editor.value);
    var built = W.build(parsed.spec);
    var errors = parsed.errors.concat(built.errors.map(function (e) { return { line: 0, msg: e.msg }; }));
    renderDiagnostics(errors, parsed.warnings.concat(built.warnings.map(function (e) { return { line: 0, msg: e.msg }; })));
    state.invalid=errors.length>0;
    if (state.invalid) { state.paintMatrix=null; return false; }

    state.draft = built.draft;
    state.analysis = W.analyze(built.draft, { library: state.tiles });
    /* 手绘模式下重新织了程序，画布要跟上新织物 */
    state.paintMatrix = (state.paint && state.analysis) ? copyMatrix(state.analysis.matrix) : null;
    state.animPick = -1;
    el.title.textContent = built.draft.title || '';
    if(!opts.keepView)fitView();
    renderAll();
    if (state.anim) { state.anim.setMatrix(state.analysis.matrix, built.draft.warpYarn, built.draft.weftYarn); state.anim.reset(); }
    return true;
  }

  function renderDiagnostics(errors, warnings) {
    var html = '';
    for (var i = 0; i < errors.length; i++) {
      html += '<div class="diag err">' + (errors[i].line ? '第 ' + errors[i].line + ' 行 · ' : '') + esc(errors[i].msg) + '</div>';
    }
    for (var j = 0; j < warnings.length; j++) {
      html += '<div class="diag warn">' + (warnings[j].line ? '第 ' + warnings[j].line + ' 行 · ' : '') + esc(warnings[j].msg) + '</div>';
    }
    if (!html) html = '<div class="diag ok">✓ 程序没问题，织机正在运转</div>';
    el.diagnostics.innerHTML = html;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  /* ================= 视图缩放 ================= */
  function stageBox() {
    var r = el.stage.getBoundingClientRect();
    return { w: Math.max(60, r.width), h: Math.max(60, r.height) };
  }
  function fitView() {
    if (!state.analysis) return;
    var box = stageBox();
    var Wc = state.draft.warpCount, Hc = state.draft.weftCount;
    var cs = F.fitCellSize(Wc, Hc, box.w - 28, box.h - 28, 30);
    state.view3.cs = cs;
    state.view3.ox = (box.w - Wc * cs) / 2;
    state.view3.oy = (box.h - Hc * cs) / 2;
    updateZoomLabel();
  }
  function updateZoomLabel() {
    var base = state.analysis ? F.fitCellSize(state.draft.warpCount, state.draft.weftCount, stageBox().w - 28, stageBox().h - 28, 30) : 8;
    el.zoomLabel.textContent = Math.round(state.view3.cs / base * 100) + '%';
  }

  /* ================= 渲染：织物 ================= */
  function renderFabric() {
    var box = stageBox();
    var c = fitCanvas(el.fabric, box.w, box.h);
    var m = state.paintMatrix || (state.analysis ? state.analysis.matrix : null);
    if (!m) return;
    F.draw(c.ctx, {
      matrix: m,
      warpColor: state.draft.warpYarn,
      weftColor: state.draft.weftYarn,
      cellSize: state.view3.cs,
      ox: state.view3.ox,
      oy: state.view3.oy,
      mode: state.view,
      grid: state.grid,
      highlight: (state.dock === 'loom' && state.animPick >= 0) ? state.animPick : null,
      crisp: state.view3.cs < 5
    });
    if (state.paint) {
      c.ctx.strokeStyle = 'rgba(200,162,74,0.85)';
      c.ctx.lineWidth = 2;
      c.ctx.strokeRect(state.view3.ox - 1.5, state.view3.oy - 1.5,
        state.draft.warpCount * state.view3.cs + 3, state.draft.weftCount * state.view3.cs + 3);
    }
  }

  /* ================= 渲染：底部坞 ================= */
  function renderDock() {
    var box = el.dockBody.getBoundingClientRect();
    var c = fitCanvas(el.dockCanvas, Math.max(60, box.width), Math.max(60, box.height));
    state.dockSize = { w: c.w, h: c.h };
    if (!state.analysis) return;
    if (state.dock === 'cards') {
      PC.draw(c.ctx, state.paintMatrix || state.analysis.matrix, {
        width: c.w, height: c.h, current: state.animPick, background: '#14100c'
      });
    } else if (state.dock === 'draft') {
      DV.draw(c.ctx, state.draft, { width: c.w, height: c.h, background: '#17120d' });
    } else if (state.dock === 'loom' && state.anim) {
      state.anim.draw(c.w, c.h);
    }
  }

  /* ================= 渲染：右侧分析 ================= */
  function renderSide() {
    var a = state.analysis;
    if (!a) return;
    var cls = a.classify;

    el.identifyLabel.textContent = cls.label;
    var kv = [];
    kv.push(['最小循环', a.repeat.w + ' 经 × ' + a.repeat.h + ' 纬']);
    if (cls.regular) {
      kv.push(['组织参数', cls.regular.repeat + ' 枚 / 经浮 ' + cls.regular.warpFloat + ' / 飞数 ' + cls.regular.step]);
    }
    if (cls.block) kv.push(['方块尺寸', cls.block.a + ' 经 × ' + cls.block.b + ' 纬']);
    kv.push(['经面比例', fmt(cls.warpRatio * 100, 1) + '%（' + (cls.warpRatio > 0.55 ? '偏经面' : cls.warpRatio < 0.45 ? '偏纬面' : '接近平衡') + '）']);
    if (a.libraryMatch) kv.push(['纹样库比对', '命中「' + a.libraryMatch.name + '」']);
    if (cls.notes && cls.notes.length) kv.push(['说明', cls.notes.join('；')]);
    el.identifyKv.innerHTML = kv.map(function (r) {
      return '<li><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></li>';
    }).join('');

    var f = a.floats, it = a.interlacement;
    el.statsKv.innerHTML = [
      ['最大经浮长', f.warp.max + '（平均 ' + fmt(f.warp.mean, 2) + '）'],
      ['最大纬浮长', f.weft.max + '（平均 ' + fmt(f.weft.mean, 2) + '）'],
      ['经线交织次数', it.ends.min + ' – ' + it.ends.max + ' 次 / 循环'],
      ['纬线交织次数', it.picks.min + ' – ' + it.picks.max + ' 次 / 循环'],
      ['织物尺寸', state.draft.warpCount + ' × ' + state.draft.weftCount + ' 根'],
      ['织造方式', state.draft.liftplan ? '手绘提升计划（每纬独立控制）' : (state.draft.shaftCount + ' 片综框 / ' + state.draft.treadleCount + ' 根踏杆')]
    ].map(function (r) { return '<li><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></li>'; }).join('');

    renderHist(f);

    var warns = a.warnings;
    el.warnList.innerHTML = warns.length
      ? warns.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('')
      : '<li class="none">结构上没发现明显问题</li>';

    renderSpec();
  }

  function renderHist(f) {
    var maxL = Math.max(4, f.warp.max, f.weft.max);
    var top = 1;
    for (var L = 1; L <= maxL; L++) top = Math.max(top, f.warp.hist[L] || 0, f.weft.hist[L] || 0);
    var html = '<div class="hist-legend"><span class="sw warp"></span>经浮长 <span class="sw weft"></span>纬浮长</div>';
    for (var k = 1; k <= maxL; k++) {
      var wv = f.warp.hist[k] || 0, tv = f.weft.hist[k] || 0;
      html += '<div class="hist-row">' +
        '<span class="hist-l">' + k + '</span>' +
        '<span class="hist-track"><i class="warp" style="width:' + (wv / top * 100) + '%"></i></span>' +
        '<span class="hist-track"><i class="weft" style="width:' + (tv / top * 100) + '%"></i></span>' +
        '<span class="hist-n">' + wv + ' / ' + tv + '</span>' +
        '</div>';
    }
    el.hist.innerHTML = html;
  }

  function renderSpec() {
    var s = W.fabricSpec({
      endsPerCm: Number(el.specEpc.value), picksPerCm: Number(el.specPpc.value),
      warpTex: Number(el.specTw.value), weftTex: Number(el.specTf.value)
    });
    el.specKv.innerHTML = [
      ['克重', fmt(s.gsm, 1) + ' g/m²'],
      ['每米经纱', s.endsPerM + ' 根'],
      ['每米纬纱', s.picksPerM + ' 根'],
      ['纬密 / 经密', fmt(s.densityRatio, 2)],
      ['纱线直径', fmt(s.warpDia, 3) + ' / ' + fmt(s.weftDia, 3) + ' mm（按棉 ρ≈1.5）'],
      ['织物覆盖率', fmt(s.cover * 100, 1) + '%（经 ' + Math.round(s.coverWarp * 100) + '% / 纬 ' + Math.round(s.coverWeft * 100) + '%）']
    ].map(function (r) { return '<li><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></li>'; }).join('');
  }

  function renderAll() {
    renderFabric();
    renderDock();
    renderSide();
  }

  /* ================= 手绘提花 ================= */
  function copyMatrix(src) {
    var m = [];
    for (var p = 0; p < src.length; p++) {
      var row = new Uint8Array(src[p].length);
      row.set(src[p]);
      m.push(row);
    }
    return m;
  }
  function stamp(cell) {
    var m=state.paintMatrix, y=cell.p, x=cell.e, mode=Number($('paint-symmetry').value);
    var bottom=m.length-1-y, right=m[y].length-1-x;
    m[y][x]=state.paintValue;
    if(mode>=2)m[y][right]=state.paintValue;
    if(mode===4)m[bottom][x]=m[bottom][right]=state.paintValue;
  }
  function applyPaint() {
    var draft = W.build({ liftplan: copyMatrix(state.paintMatrix), warpYarn: state.draft.warpYarn, weftYarn: state.draft.weftYarn, title: state.draft.title }).draft;
    state.draft = draft;
    state.analysis = W.analyze(draft, { library: state.tiles });
    renderFabric();
    renderDock();
    renderSide();
  }
  function commitPaint() {
    var text = D.serialize(state.draft);
    el.editor.value = text;
    updateGutter();
    run({keepView:true});
  }

  /* ================= 编辑器行号 ================= */
  function updateGutter() {
    var lines = el.editor.value.split('\n').length;
    var out = [];
    for (var i = 1; i <= lines; i++) out.push(i);
    el.gutter.textContent = out.join('\n');
    el.gutter.scrollTop = el.editor.scrollTop;
  }

  /* ================= 导出 ================= */
  function exportPng() {
    if (!state.analysis) return;
    var m = state.paintMatrix || state.analysis.matrix;
    var Wc = m[0].length, Hc = m.length;
    var cs = clamp(Math.floor(900 / Math.max(Wc, Hc)), 3, 40);
    var pad = 40, head = 74;
    var cw = Wc * cs + pad * 2, chh = Hc * cs + pad * 2 + head;
    var cv = document.createElement('canvas');
    var dpr = 2;
    cv.width = cw * dpr; cv.height = chh * dpr;
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#14100c';
    ctx.fillRect(0, 0, cw, chh);
    ctx.fillStyle = '#e8dcc4';
    ctx.font = '600 22px ui-serif, Georgia, serif';
    ctx.fillText(state.draft.title || '未命名织物', pad, 40);
    ctx.fillStyle = 'rgba(232,220,196,0.6)';
    ctx.font = '13px ui-monospace, Menlo, Consolas, monospace';
    var cls = state.analysis.classify;
    ctx.fillText(Wc + ' 经 × ' + Hc + ' 纬 · 循环 ' + state.analysis.repeat.w + '×' + state.analysis.repeat.h +
      ' · ' + cls.label + ' · 最大浮长 ' + state.analysis.floats.maxFloat, pad, 60);
    F.draw(ctx, {
      matrix: m, warpColor: state.draft.warpYarn, weftColor: state.draft.weftYarn,
      cellSize: cs, ox: pad, oy: head + pad, mode: state.view, grid: state.grid
    });
    var a = document.createElement('a');
    a.download = (state.draft.title || 'loom-fabric').replace(/[\\/:*?"<>|]/g, '_') + '.png';
    a.href = cv.toDataURL('image/png');
    a.click();
  }

  /* ================= 事件 ================= */
  /* ================= 移动端标签 ================= */
  function isMobileLayout() {
    return !!(window.matchMedia && window.matchMedia('(max-width: 940px)').matches);
  }

  function setMobileTab(name) {
    if (!name) return;
    document.body.setAttribute('data-mtab', name);
    Array.prototype.forEach.call(document.querySelectorAll('[data-mtab]'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-mtab') === name);
    });
    if (name === 'fabric') {
      requestAnimationFrame(function () { fitView(); renderAll(); });
    } else if (name === 'analysis') {
      renderSide();
    }
  }

  function bindMobileTabs() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-mtab]'), function (b) {
      b.addEventListener('click', function () { setMobileTab(b.getAttribute('data-mtab')); });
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
      revisions.length=redo.length=0;
      syncHistory();
      saveDraft();
      updateGutter();
      clearTimeout(state.dirtyTimer);
      state.dirtyTimer = setTimeout(function () { run(); }, 320);
    });
    el.editor.addEventListener('scroll', function () { el.gutter.scrollTop = el.editor.scrollTop; });
    el.editor.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
      if (e.key === 'Tab') {
        e.preventDefault();
        var s = el.editor.selectionStart, t = el.editor.value;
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
      var p = P.LIBRARY.filter(function (x) { return x.id === el.library.value; })[0];
      if (!p) return;
      checkpoint();
      el.editor.value = p.dsl;
      updateGutter();
      run();
      el.library.selectedIndex = 0;
    });

    el.palette.addEventListener('change', function () {
      var p = Y.PALETTES[Number(el.palette.value)];
      if (!p) return;
      var text = el.editor.value
        .replace(/^warp-yarn.*$/m, 'warp-yarn ' + p.warp)
        .replace(/^weft-yarn.*$/m, 'weft-yarn ' + p.weft);
      if (text.indexOf('warp-yarn') < 0) text += '\nwarp-yarn ' + p.warp + '\nweft-yarn ' + p.weft;
      else if (text.indexOf('weft-yarn') < 0) text += '\nweft-yarn ' + p.weft;
      checkpoint();
      el.editor.value = text;
      updateGutter();
      run();
      el.palette.selectedIndex = 0;
    });

    var segBtns = el.viewSeg.querySelectorAll('button');
    Array.prototype.forEach.call(segBtns, function (b) {
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(segBtns, function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        state.view = b.dataset.view;
        renderFabric();
        saveDraft();
      });
    });

    const revisions=[],redo=[];
    function syncHistory(){
      $('weave-undo').disabled=!revisions.length;
      $('weave-redo').disabled=!redo.length;
    }
    function restore(from,to){
      if(!from.length || state.painting)return;
      to.push(el.editor.value);
      el.editor.value=from.pop();
      updateGutter();
      run();
      syncHistory();
    }
    $('weave-undo').onclick=()=>restore(revisions,redo);
    $('weave-redo').onclick=()=>restore(redo,revisions);
    function checkpoint(){
      if(revisions.at(-1)!==el.editor.value)revisions.push(el.editor.value);
      if(revisions.length>32)revisions.shift();
      redo.length=0;
      syncHistory();
    }
    $('loom-edit').onchange=function(){
      const op=this.value; this.value='';
      if(state.dirtyTimer)run();
      if(state.invalid || !state.analysis || !op)return;
      checkpoint();
      const cloth=copyMatrix(state.paintMatrix||state.analysis.matrix);
      if(op==='quarter')cloth.reverse();
      cloth.forEach((row,y)=>{
        if(op==='mirror'||op==='quarter')row.reverse();
        if(op==='shift'){
          const source=row.slice();
          for(let x=0;x<row.length;x++)row[(x+y)%row.length]=source[x];
        }
        for(let x=0;x<row.length;x++){
          if(op==='invert')row[x]=1-row[x];
          if(op==='repair'){
            const same=axis=>[1,2,3,4].every(d=>(axis?cloth[y-d]?.[x]:row[x-d])===row[x]);
            if(same(true)||same(false))row[x]=1-row[x];
          }
        }
      });
      state.paintMatrix=cloth; applyPaint(); commitPaint();
      if(!state.paint)state.paintMatrix=null;
    };
    el.chkGrid.addEventListener('change', function () { state.grid = el.chkGrid.checked; renderFabric(); saveDraft(); });
    el.chkPaint.addEventListener('change', function () {
      if(state.dirtyTimer)run();
      if(state.invalid)el.chkPaint.checked=false;
      state.paint = el.chkPaint.checked;
      $('paint-symmetry').hidden=!state.paint;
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
    });

    $('zoom-in').addEventListener('click', function () { zoomAt(1.25); });
    $('zoom-out').addEventListener('click', function () { zoomAt(1 / 1.25); });
    $('zoom-fit').addEventListener('click', function () { fitView(); renderFabric(); });

    el.fabric.addEventListener('wheel', function (e) {
      e.preventDefault();
      var r = el.fabric.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });

    // Resample the strand between pointer events, including cells whose
    // original value already matches the brush. Mirror each step separately.
    let previousCell=null;
    function stroke(cell){
      if(!cell){previousCell=null;return;}
      const start=previousCell||cell;
      const dx=cell.e-start.e,dy=cell.p-start.p;
      const steps=Math.max(Math.abs(dx),Math.abs(dy));
      if(previousCell && !steps)return;
      previousCell=cell;
      if(!steps)stamp(cell);
      for(let i=1;i<=steps;i++){
        stamp({e:start.e+Math.round(i*dx/steps),p:start.p+Math.round(i*dy/steps)});
      }
      renderFabric();
    }
    function endStroke(){
      if(!state.painting)return;
      state.painting=false;
      previousCell=null;
      applyPaint();
      commitPaint();
    }
    window.addEventListener('blur',endStroke);
    el.fabric.addEventListener('mousedown', function (e) {
      if(e.button>0)return;
      if(state.dirtyTimer)run();
      var r = el.fabric.getBoundingClientRect();
      var mx = e.clientX - r.left, my = e.clientY - r.top;
      if (state.paint && state.paintMatrix) {
        var cell = F.cellAt(mx, my, { cellSize: state.view3.cs, ox: state.view3.ox, oy: state.view3.oy, matrix: state.paintMatrix });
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
      var mx = e.clientX - r.left, my = e.clientY - r.top;
      if (state.painting && state.paintMatrix) {
        var cell = F.cellAt(mx, my, { cellSize: state.view3.cs, ox: state.view3.ox, oy: state.view3.oy, matrix: state.paintMatrix });
        stroke(cell);
      } else if (state.dragging) {
        state.view3.ox = state.dragStart.ox + (mx - state.dragStart.x);
        state.view3.oy = state.dragStart.oy + (my - state.dragStart.y);
        renderFabric();
      }
    });

    window.addEventListener('mouseup', function () {
      endStroke();
      if (state.dragging) { state.dragging = false; el.stage.classList.remove('dragging'); }
    });

    el.fabric.addEventListener('dblclick', function () { if(!state.paint){fitView();renderFabric();} });

    /* 触屏：单指平移 / 手绘，双指捏合缩放 */
    function touchPos(t) {
      var r = el.fabric.getBoundingClientRect();
      return { x: t.clientX - r.left, y: t.clientY - r.top };
    }
    function pinchDist(e) {
      var a = e.touches[0], b = e.touches[1];
      var dx = a.clientX - b.clientX, dy = a.clientY - b.clientY;
      return Math.sqrt(dx * dx + dy * dy);
    }
    el.fabric.addEventListener('touchstart', function (e) {
      if(state.dirtyTimer)run();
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
        var cell = F.cellAt(p.x, p.y, { cellSize: state.view3.cs, ox: state.view3.ox, oy: state.view3.oy, matrix: state.paintMatrix });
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
    }, { passive: false });

    el.fabric.addEventListener('touchmove', function (e) {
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
        var cell = F.cellAt(p.x, p.y, { cellSize: state.view3.cs, ox: state.view3.ox, oy: state.view3.oy, matrix: state.paintMatrix });
        stroke(cell);
      } else if (state.dragging) {
        state.view3.ox = state.dragStart.ox + (p.x - state.dragStart.x);
        state.view3.oy = state.dragStart.oy + (p.y - state.dragStart.y);
        renderFabric();
      }
    }, { passive: false });

    function endTouch(e) {
      if (e.touches && e.touches.length > 0) {
        pinchLast = 0;
        state.dragging = false;
        el.stage.classList.remove('dragging');
        return;
      }
      pinchLast = 0;
      endStroke();
      if (state.dragging) { state.dragging = false; el.stage.classList.remove('dragging'); }
    }
    el.fabric.addEventListener('touchend', endTouch);
    el.fabric.addEventListener('touchcancel', endTouch);

    /* 底部坞切换 */
    Array.prototype.forEach.call(el.dockTabs.querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(el.dockTabs.querySelectorAll('button'), function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        state.dock = b.dataset.dock;
        el.loomControls.hidden = state.dock !== 'loom';
        if (el.dock) el.dock.classList.toggle('tall', state.dock === 'draft');
        if (state.dock === 'loom' && !state.anim) initLoom();
        if (state.dock === 'loom' && state.anim && state.analysis) {
          state.anim.setMatrix(state.analysis.matrix, state.draft.warpYarn, state.draft.weftYarn);
        }
        renderDock();
        renderFabric();
      });
    });

    $('loom-play').addEventListener('click', function () {
      if (!state.anim) initLoom();
      if (state.anim.isPlaying()) { state.anim.pause(); this.textContent = '▶ 开织'; }
      else { state.anim.play(); this.textContent = '❚❚ 暂停'; }
    });
    $('loom-reset').addEventListener('click', function () {
      if (!state.anim) return;
      state.anim.reset();
      state.animPick = -1;
      renderDock(); renderFabric();
      $('loom-play').textContent = '▶ 开织';
    });
    $('loom-speed').addEventListener('input', function () {
      if (state.anim) state.anim.setSpeed(Number(this.value));
    });

    $('btn-png').addEventListener('click', exportPng);
    $('btn-copy').addEventListener('click', function () {
      var btn = this;
      navigator.clipboard.writeText(el.editor.value).then(function () {
        btn.textContent = '已复制 ✓';
        setTimeout(function () { btn.textContent = '复制程序'; }, 1400);
      }, function () { btn.textContent = '复制失败'; });
    });
    $('btn-sound').addEventListener('click', function () {
      var on = !sound.isEnabled();
      sound.setEnabled(on);
      sound.resume();
      this.textContent = on ? '🔊' : '🔇';
      this.classList.toggle('on', on);
    });
    $('btn-help').addEventListener('click', function () {
      el.help.hidden = !el.help.hidden;
    });
    $('help-close').addEventListener('click', function () { el.help.hidden = true; });

    Array.prototype.forEach.call(document.querySelectorAll('.spec-grid input'), function (i) {
      i.addEventListener('input', renderSpec);
    });

    window.addEventListener('resize', function () {
      fitView();
      renderAll();
    });
  }

  function zoomAt(factor, mx, my) {
    if (!state.analysis) return;
    var box = stageBox();
    if (mx == null) { mx = box.w / 2; my = box.h / 2; }
    var ncs = clamp(state.view3.cs * factor, 0.3, 48);
    state.view3.ox = mx - (mx - state.view3.ox) * (ncs / state.view3.cs);
    state.view3.oy = my - (my - state.view3.oy) * (ncs / state.view3.cs);
    state.view3.cs = ncs;
    updateZoomLabel();
    renderFabric();
  }

  /* ================= 织机动画 ================= */
  function initLoom() {
    if (!state.analysis) return;
    state.anim = LV.create(el.dockCanvas, {
      onPick: function (pick, woven) {
        state.animPick = pick;
        renderFabric();
        if (state.dock === 'cards') renderDock();
      },
      onSound: function (kind) { if (sound.isEnabled()) sound[kind](); }
    });
    state.anim.setMatrix(state.analysis.matrix, state.draft.warpYarn, state.draft.weftYarn);
    state.anim.setSpeed(Number($('loom-speed').value));
  }

  function loop(t) {
    var dt = state.lastT ? Math.min(0.06, (t - state.lastT) / 1000) : 0;
    state.lastT = t;
    if (state.dock === 'loom' && state.anim && state.anim.isPlaying()) {
      state.anim.tick(dt);
      var ds = state.dockSize || {};
      state.anim.draw(ds.w, ds.h);
    }
    requestAnimationFrame(loop);
  }

  /* ================= 启动 ================= */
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
    P.LIBRARY.forEach(function (p) { (groups[p.group] = groups[p.group] || []).push(p); });
    var html = '<option value="">选择纹样…</option>';
    Object.keys(groups).forEach(function (g) {
      html += '<optgroup label="' + g + '">';
      groups[g].forEach(function (p) { html += '<option value="' + p.id + '">' + p.name + '</option>'; });
      html += '</optgroup>';
    });
    el.library.innerHTML = html;

    el.palette.innerHTML = '<option value="">换配色…</option>' + Y.PALETTES.map(function (p, i) {
      return '<option value="' + i + '">' + p.name + '</option>';
    }).join('');

    state.tiles = P.tiles();
    var saved = loadDraft();
    el.editor.value = saved ? saved.code :
      P.LIBRARY.filter(function (p) { return p.id === 'twill22'; })[0].dsl;
    if (saved) {
      if (saved.view === 'drawdown') state.view = 'drawdown';
      state.grid = !!saved.grid;
      el.chkGrid.checked = state.grid;
    }
    Array.prototype.forEach.call(el.viewSeg.querySelectorAll('button'), function (b) {
      b.classList.toggle('active', b.dataset.view === state.view);
    });
    updateGutter();
    bind();
    bindMobileTabs();
    run();
    // The toolbar wraps when drawing controls appear. Observe its actual
    // remaining area, including after a phone rotation and late font layout.
    if(typeof ResizeObserver!=='undefined'){
      let prior=stageBox();
      const observer=new ResizeObserver(()=>{
        const box=stageBox();
        if(!state.analysis||!el.stage.clientWidth||
           (Math.abs(box.w-prior.w)<.5&&Math.abs(box.h-prior.h)<.5))return;
        const fit=F.fitCellSize(state.draft.warpCount,state.draft.weftCount,prior.w-28,prior.h-28,30);
        if(Math.abs(fit-state.view3.cs)<.01)fitView();
        else{
          state.view3.ox+=(box.w-prior.w)/2;
          state.view3.oy+=(box.h-prior.h)/2;
          updateZoomLabel();
        }
        prior=box;
        renderFabric();
      });
      observer.observe(el.stage);
    }
    window.addEventListener('beforeunload', saveDraft);
    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
