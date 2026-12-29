'use strict';
(() => {
  const O = window.PrismOptics;
  const L = window.PrismLevels;
  const A = window.PrismAudio;
  const R = window.PrismRender;

  const STORAGE_KEY = 'prismChime.v1';
  const ICONS = {
    sound: '<svg viewBox="0 0 24 24"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.5a9.5 9.5 0 0 1 0 13"/></svg>',
    mute:  '<svg viewBox="0 0 24 24"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>',
    theme: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
    help:  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.4 9.3a2.8 2.8 0 0 1 5.3 1c0 1.8-2.7 2.2-2.7 4"/><circle cx="12" cy="17.3" r=".6" fill="currentColor"/></svg>',
    eye:   '<svg viewBox="0 0 24 24"><path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    save:  '<svg viewBox="0 0 24 24"><path d="M12 3v12m0 0l-4-4m4 4l4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>',
    prev:  '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>',
    next:  '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
    rotL:  '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    rotR:  '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>',
    undo:  '<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>',
    redo:  '<svg viewBox="0 0 24 24"><path d="M15 14l5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>',
    reset: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/></svg>',
    hint:  '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.7.6 1.2 1.3 1.3 2.1h4.4c.1-.8.6-1.5 1.3-2.1A6 6 0 0 0 12 3z"/></svg>',
    spark: '<svg viewBox="0 0 24 24"><path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/></svg>',
    spin:  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 7.5l2.6 1.5M17.2 15l2.6 1.5M4.2 16.5l2.6-1.5M17.2 9l2.6-1.5"/></svg>',
    color: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" opacity=".35"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    note:  '<svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    play:  '<svg viewBox="0 0 24 24"><polygon points="7,5 19,12 7,19"/></svg>',
    wipe:  '<svg viewBox="0 0 24 24"><path d="M20 20H7l-4-4 9.5-9.5a2.1 2.1 0 0 1 3 0L21 12a2.1 2.1 0 0 1 0 3L16 20"/></svg>',
  };

  const $ = id => document.getElementById(id);
  const canvas = $('stage');
  const ctx = canvas.getContext('2d');
  const audio = A.createAudio();

  function setIcon(el, name) {
    if (el && ICONS[name]) el.innerHTML = ICONS[name];
  }
  document.querySelectorAll('[data-icon]').forEach(el => setIcon(el, el.dataset.icon));

  function readStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return O.sanitizeSave(raw ? JSON.parse(raw) : null, L.LEVELS.length);
    } catch {
      return O.sanitizeSave(null, L.LEVELS.length);
    }
  }

  const save = readStorage();
  audio.setMuted(save.mute);

  const reducedMotion = typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    mode: save.mode,
    levelIdx: save.level,
    presetIdx: save.preset,
    theme: save.theme,
    scale: save.scale,
    pieces: [],
    selectedId: null,
    showHint: false,
    clean: false,
    paused: reducedMotion,
    clock: 0,
    solvedGlow: 0,
    levelSolvedAnnounced: false,
    ripples: [],
    undo: [],
    redo: [],
    level: L.LEVELS[save.level],
  };

  let trace = O.traceOptics([]);
  let tf = R.computeTransform(window.innerWidth || 960, window.innerHeight || 540);
  let prevLit = new Set();
  const bellCooldown = new Map();
  let toastTimer = null;
  let drag = null;
  let nextPieceUid = 1;

  function persist() {
    try {
      save.mode = state.mode;
      save.level = state.levelIdx;
      save.preset = state.presetIdx;
      save.theme = state.theme;
      save.scale = state.scale;
      save.mute = audio.isMuted();
      if (state.mode === 'sandbox') {
        save.sandbox = state.pieces.map(O.clonePiece);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // ignore private storage quota errors
    }
  }

  function showToast(msg, ms) {
    const el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, ms || 2200);
  }

  function snapshot() {
    return JSON.stringify(state.pieces.map(O.clonePiece));
  }

  function pushUndo(before) {
    if (before === snapshot()) return;
    state.undo.push(before);
    if (state.undo.length > 40) state.undo.shift();
    state.redo.length = 0;
    updateChrome();
  }

  function applySnapshot(snap) {
    const parsed = O.sanitizePieces(JSON.parse(snap));
    if (!parsed) return;
    state.pieces = parsed;
    if (state.selectedId && !state.pieces.some(p => p.id === state.selectedId)) {
      state.selectedId = null;
    }
    recompute(false);
    persist();
    updateChrome();
  }

  function spawnRipple(x, y, color, maxR) {
    state.ripples.push({ x, y, color, age: 0, life: 1.05, maxR: maxR || 76 });
    if (state.ripples.length > 36) state.ripples.shift();
  }

  function triggerBellChimes(newTrace, silent) {
    const nowLit = new Set();
    const now = state.clock;
    newTrace.bells.forEach((b, idx) => {
      if (!b.lit) return;
      nowLit.add(b.id);
      if (!prevLit.has(b.id)) {
        const last = bellCooldown.get(b.id) || -10;
        if (now - last > 0.16) {
          bellCooldown.set(b.id, now);
          const color = b.target === 'any' && b.colors.length ? b.colors[0] : b.target;
          const piece = state.pieces.find(p => p.id === b.id);
          spawnRipple(b.x, b.y, color, 84);
          if (!silent) {
            const freq = O.frequencyForBell(color, state.scale, piece ? piece.octave : 0, idx);
            audio.chime(freq, 0.24);
          }
        }
      }
    });
    prevLit = nowLit;
  }

  function recompute(silent) {
    trace = O.traceOptics(state.pieces);
    triggerBellChimes(trace, silent);

    if (state.mode === 'puzzle') {
      if (trace.solved) {
        if (!state.levelSolvedAnnounced) {
          state.levelSolvedAnnounced = true;
          save.solved[state.levelIdx] = true;
          persist();
          if (!silent) {
            const freqs = trace.bells.map((b, i) => {
              const c = b.target === 'any' && b.colors.length ? b.colors[0] : b.target;
              return O.frequencyForBell(c, state.scale, 0, i);
            });
            audio.chord(freqs);
            for (const b of trace.bells) {
              const c = b.target === 'any' && b.colors.length ? b.colors[0] : b.target;
              spawnRipple(b.x, b.y, c, 128);
            }
          }
          const isFinal = state.levelIdx === L.LEVELS.length - 1;
          showToast(isFinal ? '十二幕全数和鸣 · 穹顶星台已点亮' : `第 ${state.level.roman} 幕「${state.level.title}」已调谐`, 2800);
          updateChrome();
        }
      } else {
        state.levelSolvedAnnounced = false;
      }
    }
    updateBellDots();
  }

  function loadLevel(idx, silent) {
    state.mode = 'puzzle';
    state.levelIdx = ((idx % L.LEVELS.length) + L.LEVELS.length) % L.LEVELS.length;
    state.level = L.LEVELS[state.levelIdx];
    state.pieces = state.level.pieces.map(O.clonePiece);
    const firstInteractive = state.pieces.find(p => p.rotatable || p.movable);
    state.selectedId = firstInteractive ? firstInteractive.id : null;
    state.showHint = false;
    state.levelSolvedAnnounced = false;
    state.solvedGlow = 0;
    state.undo.length = 0;
    state.redo.length = 0;
    state.ripples.length = 0;
    prevLit = new Set();
    bellCooldown.clear();
    recompute(Boolean(silent));
    persist();
    updateChrome();
  }

  function loadSandboxPreset(idx, useSaved) {
    state.mode = 'sandbox';
    state.presetIdx = ((idx % L.PRESETS.length) + L.PRESETS.length) % L.PRESETS.length;
    const preset = L.PRESETS[state.presetIdx];
    state.level = null;
    state.showHint = false;
    state.levelSolvedAnnounced = false;
    state.solvedGlow = 0;
    state.undo.length = 0;
    state.redo.length = 0;
    state.ripples.length = 0;
    prevLit = new Set();
    bellCooldown.clear();

    if (useSaved && save.sandbox && save.sandbox.length) {
      state.pieces = save.sandbox.map(O.clonePiece);
    } else {
      state.pieces = preset.pieces.map(O.clonePiece);
      state.theme = preset.theme;
      state.scale = preset.scale;
    }
    const firstRot = state.pieces.find(p => p.type === 'prism' || p.type === 'mirror');
    state.selectedId = firstRot ? firstRot.id : null;
    recompute(true);
    persist();
    updateChrome();
  }

  function updateBellDots() {
    const wrap = $('bellDots');
    if (!wrap || state.mode !== 'puzzle') return;
    wrap.innerHTML = '';
    for (const b of trace.bells) {
      const dot = document.createElement('span');
      dot.className = 'bell-dot' + (b.lit ? ' lit' : '');
      const spec = O.COLORS[b.target] || O.COLORS.any;
      dot.style.setProperty('--dot-color', spec.hex);
      dot.title = `${spec.name}音铃：${b.lit ? '已共鸣' : '待调谐'}`;
      wrap.appendChild(dot);
    }
  }

  function updateChrome() {
    const isPuzzle = state.mode === 'puzzle';
    $('modePuzzle').setAttribute('aria-selected', String(isPuzzle));
    $('modeSandbox').setAttribute('aria-selected', String(!isPuzzle));
    $('puzzleDock').hidden = !isPuzzle;
    $('sandboxDock').hidden = isPuzzle;

    setIcon($('btnSound'), audio.isMuted() ? 'mute' : 'sound');
    setIcon($('btnPlay'), state.paused ? 'play' : 'pause');

    if (isPuzzle) {
      const lv = state.level;
      const doneMark = save.solved[state.levelIdx] ? ' · 已调谐' : '';
      $('chapterMeta').textContent = `CHAPTER ${lv.roman} · ${state.levelIdx + 1}/${L.LEVELS.length}${doneMark}`;
      $('chapterTitle').textContent = lv.title;
      $('captionText').textContent = state.showHint ? lv.hint : lv.subtitle;
      $('btnHint').setAttribute('aria-pressed', String(state.showHint));
      $('btnUndo').disabled = state.undo.length === 0;
      $('btnRedo').disabled = state.redo.length === 0;

      const sel = state.pieces.find(p => p.id === state.selectedId);
      const canRot = Boolean(sel && sel.rotatable);
      $('btnRotL').disabled = !canRot;
      $('btnRotR').disabled = !canRot;

      const nextBtn = $('btnSolvedNext');
      nextBtn.hidden = !trace.solved;
      nextBtn.querySelector('span').textContent = state.levelIdx === L.LEVELS.length - 1 ? '自由音匣' : '下一幕';
      updateBellDots();
    } else {
      const preset = L.PRESETS[state.presetIdx];
      $('presetMeta').textContent = `${preset.en} · ${state.presetIdx + 1}/${L.PRESETS.length}`;
      $('presetTitle').textContent = preset.name;
      const sel = state.pieces.find(p => p.id === state.selectedId);
      $('captionText').textContent = sel
        ? `已选中「${labelForType(sel.type)}」· 拖动移位，拖金柄或按 Q/E 旋转${sel.speed ? ` · 发条 ${sel.speed}°/s` : ''}`
        : preset.subtitle;
      const scaleObj = O.SCALES.find(s => s.id === state.scale) || O.SCALES[0];
      $('scaleName').textContent = scaleObj.name;
      $('btnSpin').disabled = !sel || !sel.rotatable;
      $('btnSpin').setAttribute('aria-pressed', String(Boolean(sel && sel.speed)));
      $('btnColor').disabled = !sel || !['lantern', 'filter', 'bell'].includes(sel.type);
      $('btnDelete').disabled = !sel;
    }
  }

  function labelForType(t) {
    return {
      lantern: '星灯',
      prism: '棱镜',
      mirror: '银镜',
      splitter: '分光镜',
      filter: '移色晶',
      blocker: '黑曜石柱',
      bell: '水晶音铃',
    }[t] || '元件';
  }

  function rotateSelected(deltaDeg) {
    const sel = state.pieces.find(p => p.id === state.selectedId);
    if (!sel || !sel.rotatable) return;
    audio.unlock();
    const before = snapshot();
    sel.angle = O.normAngle(sel.angle + deltaDeg);
    audio.click(true);
    recompute(false);
    pushUndo(before);
    persist();
    updateChrome();
  }

  function addSandboxPiece(type) {
    audio.unlock();
    if (state.pieces.length >= 44) {
      showToast('星台元件已达上限');
      return;
    }
    const jitter = (nextPieceUid * 37) % 140 - 70;
    const pos = O.clampToTable(O.STAGE_CX + jitter, O.STAGE_CY + ((nextPieceUid * 53) % 100 - 50));
    const colorPool = ['ruby', 'amber', 'emerald', 'cyan', 'violet'];
    const piece = O.clonePiece({
      id: 'u_' + type + '_' + (nextPieceUid++),
      type,
      x: pos.x,
      y: pos.y,
      angle: type === 'mirror' || type === 'splitter' ? 45 : 0,
      color: type === 'lantern' ? 'white' : (type === 'filter' || type === 'bell' ? colorPool[nextPieceUid % colorPool.length] : 'white'),
      movable: true,
      rotatable: type !== 'bell' && type !== 'filter' && type !== 'blocker',
      speed: 0,
    });
    state.pieces.push(piece);
    state.selectedId = piece.id;
    audio.click(true);
    recompute(false);
    persist();
    updateChrome();
    showToast(`已放置${labelForType(type)}`);
  }

  function cycleSelectedColor() {
    const sel = state.pieces.find(p => p.id === state.selectedId);
    if (!sel) return;
    audio.unlock();
    const seq = sel.type === 'lantern'
      ? ['white', 'ruby', 'amber', 'emerald', 'cyan', 'violet']
      : sel.type === 'bell'
        ? ['ruby', 'amber', 'emerald', 'cyan', 'violet', 'any']
        : ['ruby', 'amber', 'emerald', 'cyan', 'violet'];
    const idx = seq.indexOf(sel.color);
    sel.color = seq[(idx + 1) % seq.length];
    audio.click(true);
    recompute(false);
    persist();
    updateChrome();
    showToast(`${labelForType(sel.type)}已换作「${O.COLORS[sel.color].name}」`);
  }

  function cycleSelectedSpin() {
    const sel = state.pieces.find(p => p.id === state.selectedId);
    if (!sel || !sel.rotatable) return;
    audio.unlock();
    const speeds = [0, 18, 36, -18, -36];
    const idx = speeds.indexOf(sel.speed || 0);
    sel.speed = speeds[(idx + 1) % speeds.length];
    if (sel.speed !== 0 && state.paused) {
      state.paused = false;
    }
    audio.click(true);
    persist();
    updateChrome();
    showToast(sel.speed === 0 ? '已关闭发条自转' : `发条转速：${sel.speed > 0 ? '+' : ''}${sel.speed}°/s`);
  }

  function deleteSelected() {
    if (state.mode !== 'sandbox' || !state.selectedId) return;
    const idx = state.pieces.findIndex(p => p.id === state.selectedId);
    if (idx < 0) return;
    state.pieces.splice(idx, 1);
    state.selectedId = null;
    audio.click(false);
    recompute(false);
    persist();
    updateChrome();
  }

  function cycleTheme() {
    const idx = O.THEMES.findIndex(t => t.id === state.theme);
    const next = O.THEMES[(idx + 1) % O.THEMES.length];
    state.theme = next.id;
    persist();
    showToast(`光景：${next.name}`);
  }

  function cycleScale() {
    const idx = O.SCALES.findIndex(s => s.id === state.scale);
    const next = O.SCALES[(idx + 1) % O.SCALES.length];
    state.scale = next.id;
    persist();
    updateChrome();
    audio.unlock();
    audio.chord([0, 2, 4].map(i => O.frequencyForBell(O.BANDS[i].id, state.scale, 0, i)));
    showToast(`音阶：${next.name}`);
  }

  function exportArtwork() {
    const portrait = window.innerHeight > window.innerWidth;
    const [w, h] = R.exportDimensions(portrait);
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    R.renderScene(octx, w, h, state, trace, { clean: true, exportMode: true });
    off.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const tag = state.mode === 'puzzle' ? state.level.id : L.PRESETS[state.presetIdx].id;
      a.href = url;
      a.download = `prism-chime-${tag}-${w}x${h}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast(`已导出 ${w} × ${h} 留影`);
    }, 'image/png');
  }

  // Pointer & Touch interaction on Canvas
  function pointerToWorld(e) {
    const rect = canvas.getBoundingClientRect();
    return R.screenToWorld(e.clientX - rect.left, e.clientY - rect.top, tf);
  }

  canvas.addEventListener('pointerdown', e => {
    audio.unlock();
    if (state.clean) {
      state.clean = false;
      document.body.classList.remove('clean');
      return;
    }
    const w = pointerToWorld(e);

    // 1. Check if grabbing the rotation dial / knob of currently selected piece
    const sel = state.pieces.find(p => p.id === state.selectedId);
    if (sel && sel.rotatable) {
      const dialR = sel.type === 'mirror' || sel.type === 'splitter' ? 54 : 46;
      const rad = sel.angle * O.DEG;
      const kx = sel.x + Math.cos(rad) * dialR;
      const ky = sel.y + Math.sin(rad) * dialR;
      const dCenter = O.dist(w.x, w.y, sel.x, sel.y);
      const dKnob = O.dist(w.x, w.y, kx, ky);
      if (dKnob <= 22 || (dCenter >= 28 && dCenter <= dialR + 18)) {
        drag = {
          kind: 'rotate',
          piece: sel,
          before: snapshot(),
          lastSnap: Math.round(sel.angle / 15),
          pointerId: e.pointerId,
        };
        canvas.setPointerCapture(e.pointerId);
        canvas.classList.add('dragging');
        return;
      }
    }

    // 2. Hit test pieces
    const hit = O.hitTestPiece(state.pieces, w.x, w.y);
    if (hit) {
      if (hit.movable || hit.rotatable || state.mode === 'sandbox') {
        state.selectedId = hit.id;
        audio.click(false);
        updateChrome();
        if (hit.movable) {
          drag = {
            kind: 'move',
            piece: hit,
            dx: hit.x - w.x,
            dy: hit.y - w.y,
            before: snapshot(),
            pointerId: e.pointerId,
          };
          canvas.setPointerCapture(e.pointerId);
          canvas.classList.add('dragging');
        } else if (hit.rotatable) {
          // Direct grab-to-rotate on fixed-pivot optical pieces!
          drag = {
            kind: 'rotate',
            piece: hit,
            before: snapshot(),
            lastSnap: Math.round(hit.angle / 15),
            pointerId: e.pointerId,
          };
          canvas.setPointerCapture(e.pointerId);
          canvas.classList.add('dragging');
        }
      } else if (hit.type === 'bell') {
        // Playful touch: tapping any crystal bell plucks its note!
        const c = hit.color === 'any' ? 'white' : hit.color;
        const idx = state.pieces.filter(p => p.type === 'bell').indexOf(hit);
        audio.chime(O.frequencyForBell(c, state.scale, hit.octave, idx), 0.24);
        spawnRipple(hit.x, hit.y, c, 72);
      }
    } else {
      state.selectedId = null;
      updateChrome();
    }
  });

  canvas.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const w = pointerToWorld(e);
    if (drag.kind === 'move') {
      const clamped = O.clampToTable(w.x + drag.dx, w.y + drag.dy);
      drag.piece.x = clamped.x;
      drag.piece.y = clamped.y;
      recompute(false);
    } else if (drag.kind === 'rotate') {
      const rawDeg = Math.atan2(w.y - drag.piece.y, w.x - drag.piece.x) / O.DEG;
      const step = e.shiftKey ? 1 : 15;
      const nextAngle = O.snapAngle(rawDeg, step);
      if (nextAngle !== drag.piece.angle) {
        drag.piece.angle = nextAngle;
        const detent = Math.round(nextAngle / 15);
        if (detent !== drag.lastSnap) {
          drag.lastSnap = detent;
          audio.click(true);
        }
        recompute(false);
        updateChrome();
      }
    }
  });

  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.pointerId)) return;
    pushUndo(drag.before);
    persist();
    drag = null;
    canvas.classList.remove('dragging');
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey) return;
    const sel = state.pieces.find(p => p.id === state.selectedId);
    if (!sel || !sel.rotatable) return;
    e.preventDefault();
    rotateSelected(e.deltaY > 0 ? 15 : -15);
  }, { passive: false });

  // Buttons wiring
  $('modePuzzle').addEventListener('click', () => loadLevel(state.levelIdx, true));
  $('modeSandbox').addEventListener('click', () => loadSandboxPreset(state.presetIdx, Boolean(save.sandbox)));
  $('btnSound').addEventListener('click', () => {
    const nextMuted = !audio.isMuted();
    audio.setMuted(nextMuted);
    if (!nextMuted) audio.unlock();
    persist();
    updateChrome();
    showToast(nextMuted ? '已静音' : '声音已开启');
  });
  $('btnTheme').addEventListener('click', cycleTheme);
  $('btnHelp').addEventListener('click', () => $('guideModal').showModal());
  $('btnCloseGuide').addEventListener('click', () => $('guideModal').close());
  $('guideModal').addEventListener('click', e => {
    if (e.target === $('guideModal')) $('guideModal').close();
  });
  $('btnClearProgress').addEventListener('click', () => {
    save.solved = Array(L.LEVELS.length).fill(false);
    save.sandbox = null;
    persist();
    $('guideModal').close();
    loadLevel(0, true);
    showToast('已清除通关记录');
  });
  $('btnHide').addEventListener('click', () => {
    state.clean = !state.clean;
    document.body.classList.toggle('clean', state.clean);
    if (state.clean) showToast('轻点画面或按 Esc 恢复界面', 1600);
  });
  $('btnSave').addEventListener('click', exportArtwork);

  $('btnPrev').addEventListener('click', () => loadLevel(state.levelIdx - 1, true));
  $('btnNext').addEventListener('click', () => loadLevel(state.levelIdx + 1, true));
  $('btnSolvedNext').addEventListener('click', () => {
    if (state.levelIdx === L.LEVELS.length - 1) loadSandboxPreset(0, false);
    else loadLevel(state.levelIdx + 1, true);
  });
  $('btnRotL').addEventListener('click', () => rotateSelected(-15));
  $('btnRotR').addEventListener('click', () => rotateSelected(15));
  $('btnUndo').addEventListener('click', () => {
    if (!state.undo.length) return;
    state.redo.push(snapshot());
    applySnapshot(state.undo.pop());
  });
  $('btnRedo').addEventListener('click', () => {
    if (!state.redo.length) return;
    state.undo.push(snapshot());
    applySnapshot(state.redo.pop());
  });
  $('btnReset').addEventListener('click', () => {
    const before = snapshot();
    state.pieces = state.level.pieces.map(O.clonePiece);
    state.levelSolvedAnnounced = false;
    recompute(true);
    pushUndo(before);
    updateChrome();
    showToast('已重置本幕');
  });
  $('btnHint').addEventListener('click', () => {
    state.showHint = !state.showHint;
    updateChrome();
  });

  // Sandbox buttons
  $('btnPresetPrev').addEventListener('click', () => loadSandboxPreset(state.presetIdx - 1, false));
  $('btnPresetNext').addEventListener('click', () => loadSandboxPreset(state.presetIdx + 1, false));
  document.querySelectorAll('[data-add]').forEach(btn => {
    btn.addEventListener('click', () => addSandboxPiece(btn.dataset.add));
  });
  $('btnSpin').addEventListener('click', cycleSelectedSpin);
  $('btnColor').addEventListener('click', cycleSelectedColor);
  $('btnDelete').addEventListener('click', deleteSelected);
  $('btnScale').addEventListener('click', cycleScale);
  $('btnPlay').addEventListener('click', () => {
    state.paused = !state.paused;
    updateChrome();
    showToast(state.paused ? '发条已暂停' : '发条运转中');
  });
  $('btnClear').addEventListener('click', () => {
    state.pieces = [
      O.clonePiece({ id: 'u_l0', type: 'lantern', x: 180, y: 310, angle: 0, color: 'white', movable: true, rotatable: true }),
    ];
    state.selectedId = 'u_l0';
    recompute(true);
    persist();
    updateChrome();
    showToast('已清空音匣，留下一盏星灯');
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', e => {
    if ($('guideModal').open) {
      if (e.key === 'Escape') $('guideModal').close();
      return;
    }
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) $('btnRedo').click();
      else $('btnUndo').click();
      return;
    }
    if (e.key === 'Escape' && state.clean) {
      state.clean = false;
      document.body.classList.remove('clean');
      return;
    }
    const k = e.key.toLowerCase();
    if (k === 'q' || e.key === 'ArrowLeft') { e.preventDefault(); rotateSelected(e.shiftKey ? -5 : -15); }
    else if (k === 'e' || e.key === 'ArrowRight') { e.preventDefault(); rotateSelected(e.shiftKey ? 5 : 15); }
    else if (k === 'r' && state.mode === 'puzzle') $('btnReset').click();
    else if (k === 'm') $('btnSound').click();
    else if (k === 't') cycleTheme();
    else if (k === 'h') $('btnHide').click();
    else if (k === 's' && !mod) { e.preventDefault(); exportArtwork(); }
    else if (e.key === ' ' && state.mode === 'sandbox') { e.preventDefault(); $('btnPlay').click(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && state.mode === 'sandbox') { deleteSelected(); }
  });

  // Responsive canvas sizing + Animation Loop
  let width = 0, height = 0, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth || 960;
    height = window.innerHeight || 540;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  window.addEventListener('resize', resize);
  resize();

  let lastTs = performance.now();
  function drawFrame() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tf = R.renderScene(ctx, width, height, state, trace, { clean: state.clean });
  }

  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;

    if (!state.paused) {
      state.clock += dt;
      if (state.mode === 'sandbox' && O.stepClockwork(state.pieces, dt)) {
        recompute(false);
      }
    }

    // Update ripples & solved glow
    const targetGlow = (state.mode === 'puzzle' && trace.solved) ? 1 : 0;
    state.solvedGlow += (targetGlow - state.solvedGlow) * Math.min(1, dt * 4);
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      state.ripples[i].age += dt;
      if (state.ripples[i].age >= state.ripples[i].life) state.ripples.splice(i, 1);
    }

    drawFrame();
    requestAnimationFrame(loop);
  }

  // Boot into saved mode
  if (state.mode === 'sandbox') loadSandboxPreset(state.presetIdx, Boolean(save.sandbox));
  else loadLevel(state.levelIdx, true);

  // Expose minimal inspection hooks for browser verification tests
  window.__prism = {
    get state() { return state; },
    get trace() { return trace; },
    get save() { return save; },
    loadLevel,
    loadSandboxPreset,
    rotateSelected,
    drawFrame,
  };

  requestAnimationFrame(loop);
})();
