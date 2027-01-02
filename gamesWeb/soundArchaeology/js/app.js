'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const set = (id, str) => {
    $(id).textContent = str;
  };
  const press = (id, flag) => $(id).setAttribute('aria-pressed', !!flag);
  const node = (type, str) => {
    const el = document.createElement(type);
    el.textContent = str;
    return el;
  };
  const pick = (id, f) => ($(id).onclick = f);
  const time = (n) => n.toFixed(2).padStart(5, '0');
  const PROG_KEY = 'af_progress_v1',
    NOTES_KEY = 'af_notes';
  const voices = {},
    clipCache = new Map(),
    voiceSr = VOICE_SR;
  let ctx,
    lab,
    views,
    active,
    test = false,
    bypass = false,
    mark = null,
    map,
    drag = null;
  const params = ['type', 'freq', 'q', 'db', 'boost', 'gate', 'volume', 'speed', 'band'];
  const defaults = {
    type: 'allpass',
    freq: 500,
    q: 7,
    db: 0,
    boost: 0,
    gate: 0,
    volume: -12,
    speed: 1,
    band: 0,
  };
  function write(key, str) {
    try {
      localStorage.setItem(key, str);
    } catch {
      set('warning', '本机存储不可用，刷新前请抄下证据。');
    }
  }
  function read(key) {
    try {
      return localStorage.getItem(key) || '';
    } catch {
      return '';
    }
  }
  function load() {
    let p;
    try {
      p = JSON.parse(read(PROG_KEY));
    } catch {}
    const solved = CASE_ORDER.filter((id) => Array.isArray(p?.solved) && p.solved.includes(id));
    const next = CASE_ORDER.find((id) => !solved.includes(id));
    const last = solved.includes(p?.last) || p?.last === next ? p.last : next || 'case1';
    const files = {};
    for (const id of CASE_ORDER) {
      const f = p?.files?.[id];
      files[id] = {
        pins: Array.isArray(f?.pins)
          ? f.pins.filter((m) => typeof m?.name === 'string' && Number.isFinite(m.at)).slice(0, 40)
          : [],
        state: f?.state,
        hints: Math.max(0, Math.min(CASES[id].hints.length, parseInt(f?.hints) || 0)),
      };
    }
    return { last, solved, files };
  }
  const progress = load();
  function file() {
    return progress.files[active.id];
  }
  function snapshot() {
    const p = { at: lab.getFrac(), reverse: lab.reversed, loop: lab.loop, range: lab.range?.slice(), bypass };
    for (const id of params) p[id] = $(id).value;
    return p;
  }
  function save() {
    if (!active) return;
    if (!test) file().state = snapshot();
    write(PROG_KEY, JSON.stringify(progress));
  }
  function b64ToArrayBuffer(b64) {
    const bin = atob(b64);
    const ab = new ArrayBuffer(bin.length);
    const u8 = new Uint8Array(ab);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return ab;
  }

  // 解码内嵌语音素材。
  // 关键：decodeAudioData() 会把数据重采样到目标上下文的采样率，所以
  //   1) 优先用一个 22050Hz 的 OfflineAudioContext 解码，素材保持原生采样率；
  //   2) 退回主上下文解码时，把 buf.sampleRate 一起返回，交给 cases.js 换算。
  // 否则在 48kHz 设备上，语音会被当成 22050Hz 播放 → 拉长/降调 2.18 倍。
  async function decodeVoice(b64, targetSr) {
    const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (OfflineCtx) {
      try {
        const off = new OfflineCtx(1, 1, targetSr);
        const buf = await off.decodeAudioData(b64ToArrayBuffer(b64));
        return { data: buf.getChannelData(0), sr: buf.sampleRate };
      } catch (e) {
        /* 退回主上下文 */
      }
    }
    const buf = await ctx.decodeAudioData(b64ToArrayBuffer(b64));
    return { data: buf.getChannelData(0), sr: buf.sampleRate };
  }

  function buildCaseClip(c) {
    const cached = clipCache.get(c.id);
    if (cached) return cached;
    const data = buildCaseAudio(c, voices, voiceSr);
    const buf = ctx.createBuffer(1, data.length, c.sr);
    buf.copyToChannel(data, 0);
    clipCache.set(c.id, buf);
    return buf;
  }

  function fmtHz(v) {
    return v >= 1000 ? (v / 1000).toFixed(1).replace(/\.0$/, '') + 'kHz' : v + 'Hz';
  }
  const FREQ_MIN = 50,
    FREQ_MAX = 20000;
  function freqToSlider(f) {
    return Math.round((1000 * Math.log(f / FREQ_MIN)) / Math.log(FREQ_MAX / FREQ_MIN));
  }
  function sliderToFreq(v) {
    return Math.round(FREQ_MIN * Math.pow(FREQ_MAX / FREQ_MIN, v / 1000));
  }

  // Hann-windowed, normalised correlations on a short centre slice.
  function pitch(samples, lo, hi, rate) {
    const stride = Math.max(1, Math.floor(rate / 10000));
    const sr = rate / stride;
    const len = Math.min(1536, Math.floor((hi - lo) / stride));
    const start = Math.floor((hi + lo - len * stride) / 2);
    const x = Float32Array.from({ length: len }, (_, i) => samples[start + i * stride]);
    const mean = x.reduce((a, b) => a + b, 0) / len;
    for (let i = 0; i < len; i++) x[i] = (x[i] - mean) * (0.5 - 0.5 * Math.cos((i * 2 * Math.PI) / (len - 1)));
    let peak = 0.51,
      period = 0,
      last = 0,
      prev = 0;
    for (let lag = Math.floor(sr / 1400); lag <= Math.min(len / 3, sr / 60); lag++) {
      let cross = 0,
        power = 0;
      for (let i = lag; i < len; i++) {
        cross += x[i] * x[i - lag];
        power += x[i] ** 2 + x[i - lag] ** 2;
      }
      const r = (2 * cross) / (power + 1e-9);
      if (last > peak && last > prev && last >= r) {
        peak = last;
        period = lag - 1;
      }
      prev = last;
      last = r;
    }
    return period ? Math.round(sr / period) : 0;
  }

  // ---------- 自检模式（?selftest=1，供无头浏览器验证音频管线） ----------

  const SELFTEST = /[?&]selftest=1/.test(location.search);

  function selftestReport(msg) {
    let el = document.getElementById('selftest');
    if (!el) {
      el = document.createElement('div');
      el.id = 'selftest';
      el.style.cssText =
        'position:fixed;bottom:0;left:0;z-index:99999;background:#000;color:#0f0;font:12px monospace;padding:4px;white-space:pre-wrap;';
      document.body.appendChild(el);
    }
    el.textContent = msg;
  }

  if (SELFTEST) {
    window.addEventListener('error', (e) => {
      selftestReport('JS-ERROR: ' + e.message + ' @' + (e.filename || '') + ':' + e.lineno);
    });
    window.addEventListener('unhandledrejection', (e) => {
      selftestReport('PROMISE-REJECT: ' + (e.reason && e.reason.message ? e.reason.message : e.reason));
    });
    window.addEventListener('load', () => {
      setTimeout(() => {
        try {
          $('boot-btn').click();
        } catch (err) {
          selftestReport('BOOT-CLICK-ERROR: ' + err);
        }
      }, 200);
    });
  }

  // ---------- 启动 ----------

  // Procedural coastal panorama. Draw once per size, without a perpetual background loop.
  function harbor(cv, chapter = 0) {
    const w = (cv.width = Math.round(cv.clientWidth * Math.min(2, devicePixelRatio))),
      h = (cv.height = Math.round(cv.clientHeight * Math.min(2, devicePixelRatio)));
    if (!w || !h) return;
    const g = cv.getContext('2d'),
      narrow = !chapter && w / h < 1.1;
    const H = narrow ? h * 0.61 : h,
      y = H * 0.76,
      x = w * (narrow ? 0.72 : 0.76),
      s = Math.min(w * 1.6, H) / 900;
    let seed = 112 + chapter * 43;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const dot = (a, b, r, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(a, b, r, 0, Math.PI * 2);
      g.fill();
    };
    const line = (a, b, c, d, color, weight = 1) => {
      g.lineWidth = weight;
      g.strokeStyle = color;
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(c, d);
      g.stroke();
    };
    const glow = (a, b, size, color) => {
      const gr = g.createRadialGradient(a, b, 0, a, b, size);
      gr.addColorStop(0, color);
      gr.addColorStop(1, color.slice(0, 7) + '00');
      dot(a, b, size, gr);
    };
    const sky = g.createLinearGradient(0, 0, 0, H);
    [
      '#04101d',
      '#0c303f',
      ['#41868c', '#416481', '#995744', '#566190', '#577f92', '#458981', '#bd755b'][chapter],
      '#9babb0',
      '#194252',
      '#041321',
    ].forEach((v, i) => sky.addColorStop([0, 0.36, 0.66, 0.759, 0.76, 1][i], v));
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 820; i++) dot(r() * w, r() * y, 0.2 + r() * s, '#d1f7ff60');
    const mx = x + Math.min(w * 0.12, 155 * s),
      my = y - 410 * s;
    glow(mx, my, 225 * s, '#bafcfa59');
    dot(mx, my, 37 * s, '#daf7ed');
    glow(mx, my, 60 * s, '#fffada65');
    for (let i = 0; i < 130; i++) {
      g.save();
      g.translate(r() * w, r() * y);
      g.scale(1, 0.07 + r() * 0.11);
      glow(0, 0, (80 + r() * 450) * s, '#0824383b');
      g.restore();
    }
    const beacon = y - 553 * s;
    for (let i = 1; i < 6; i++) {
      g.strokeStyle = '#aff5ed24';
      g.lineWidth = 0.85 * s;
      g.beginPath();
      g.arc(x, beacon, 66 * s * i, 0, 7);
      g.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const a = x + (i - 2.5) * w * 0.17;
      for (let j = 0; j < 100; j++) {
        const u = a + r() * w * 0.17,
          b = (20 + r() * 68) * s;
        g.fillStyle = '#173849';
        g.fillRect(u, y - b, s * (4 + r() * 16), b);
        if (r() < 0.3) dot(u, y - b, 1.5 * s, '#ffac7f');
      }
    }
    for (let band = 0; band < 3; band++) {
      let shift = 0;
      const color = ['#16394a', '#102939', '#091b27'][band];
      for (let i = 0; i < w; i++) {
        shift = shift * 0.985 + (r() - 0.5) * s * 2;
        const d = i / s;
        const z =
          y -
          (118 -
            band * 36 +
            Math.sin(d / 93 + band) * 24 +
            Math.cos(d / 27) * 6 +
            Math.sin(d / 207) * 35 +
            shift);
        g.fillStyle = color;
        g.fillRect(i, z, 1, Math.max(0, y - z));
        if (r() < 0.13) {
          const b = z - 14 * r() * s;
          line(i, z + 2, i, b, color, 3 * s);
          if (r() < 0.26) dot(i, b, 1.4 * s, '#ffd392');
        }
      }
    }
    for (let i = 0; i < 120; i++) {
      const a = r() * w,
        c = r() < 0.35 ? '#ffb475' : '#8fe4ed',
        b = y - 18 * r() * s;
      dot(a, b, 1.6 * s, c);
      glow(a, b, 10 * s, c + '77');
      for (let j = 0; j < 26; j++) {
        const deep = r() ** 3,
          left = a + (r() - 0.5) * (7 + deep * 38) * s;
        line(left, y + deep * 178 * s, left + r() * s * 14, y + deep * 178 * s, c + '52', s);
      }
    }
    for (let i = 0; i < 2200; i++) {
      const u = r() * w,
        v = y + r() * (h - y);
      line(u, v, u + r() * s * 38, v, '#70c2cd20', 0.8 * s);
    }
    g.save();
    g.translate(x, beacon);
    g.scale(s, s);
    const ink = '#071520',
      steel = '#1c3947';
    line(0, 0, 0, 430, ink, 5);
    for (const side of [-1, 1]) {
      for (const n of [110, 220, 350]) line(0, n, side * (430 - n * 0.5), 536, '#092132a8', 1);
      for (let i = 0; i < 16; i++) {
        const a = 65 + i * 28,
          d = 7 + Math.pow(i / 16, 2) * 58,
          e = 7 + Math.pow((i + 1) / 16, 2) * 58;
        line(side * d, a, side * e, a + 28, ink, 4);
        line(side * d, a, -side * e, a + 28, ink, 2);
        line(-d, a, d, a, steel, 3);
      }
      for (let i = 0; i < 3; i++) line(side * 9, 12 + i * 14, side * 9, 21 + i * 14, ink, 4);
    }
    for (const [pos, d] of [
      [70, 21],
      [177, 31],
      [284, 46],
      [395, 62],
    ]) {
      g.fillStyle = ink;
      g.fillRect(-d, pos, 2 * d, 10);
      line(-d, pos - 6, d, pos - 6, ink, 1.5);
      for (let j = -d; j <= d; j += 5) line(j, pos - 6, j, pos, ink);
      for (let j = -d + 3; j < d; j += 8) line(j, pos + 5, j + 4, pos + 5, '#ffcc89', 2);
      dot(-d, pos - 3, 2.5, '#ff6736');
      glow(-d, pos - 3, 16, '#ff513dad');
    }
    g.fillStyle = ink;
    g.fillRect(-104, 470, 230, 83);
    g.fillRect(-64, 452, 157, 50);
    for (let j = -97; j < 123; j += 16) line(j, 480, j + 7, 480, r() < 0.55 ? '#ffc177' : '#364d59', 5);
    glow(0, 0, 44, '#ff513ddf');
    dot(0, 0, 5, '#fff7bd');
    g.restore();
    for (let i = 0; i < (w * h) / 24; i++) {
      g.fillStyle = r() < 0.5 ? '#e6ffff13' : '#00112224';
      g.fillRect(w * r(), h * r(), 1.5, 1.5);
    }
    if (chapter === 1 || chapter === 2)
      for (let i = 0; i < 160; i++) {
        let a = r() * w,
          b = r() * h;
        line(a, b, a - 6, b + 16, '#a0dfff40');
      }
  }

  function mix() {
    const hz = sliderToFreq(+$('freq').value),
      type = $('type').value;
    for (const id of ['freq', 'q', 'db'])
      $(id).disabled = type === 'allpass' || (id === 'db' && type !== 'peaking');
    set('freqVal', fmtHz(hz));
    set('qVal', +$('q').value / 10);
    for (const id of ['db', 'boost', 'volume']) set(id + 'Val', $(id).value + ' dB');
    const gate = +$('gate').value;
    set('gateVal', gate ? gate + '%' : '关');
    lab.setFilterType(bypass ? 'allpass' : type);
    lab.setFilterFreq(hz);
    lab.setFilterQ(+$('q').value / 10);
    lab.setFilterGainDb(+$('db').value);
    lab.setGate(gate / 100, !bypass && gate > 0);
    lab.setBoostDb(bypass ? 0 : +$('boost').value);
    lab.setMasterDb(+$('volume').value);
    press('bypass', bypass);
    set('bypass', bypass ? '恢复处理' : '对比原声');
  }
  function spectrum() {
    const limit = +$('band').value;
    map = LabViews.sourceMap(lab.buffer, limit);
    LabViews.paintMap($('map'), map);
    set('hz', fmtHz(Math.round(map.top)));
    if (views.live) views.spec.setFMax(limit);
    detail();
  }
  function detail() {
    const r = lab.range;
    $('loupe').hidden = views.live || !r || !!views.wave.preview;
    if ($('loupe').hidden) return;
    const cv = $('detail'),
      src = $('map');
    cv.width = Math.min(1600, Math.max(512, src.width));
    cv.height = src.height;
    cv.getContext('2d').drawImage(
      src,
      r[0] * src.width,
      0,
      (r[1] - r[0]) * src.width,
      src.height,
      0,
      0,
      cv.width,
      cv.height
    );
  }
  function monitor(on) {
    views.live = !!on && views.scopeAvailable;
    $('source').hidden = views.live;
    if (map) detail();
    $('spec').hidden = !views.live;
    press('live', views.live);
    set('live', views.live ? '返回原谱' : '实时监听');
    if (views.live) views.spec.setFMax(+$('band').value);
    set('probe', views.live ? '输出信号 · 随播放滚动' : '点按定位 · 拖选复听');
  }
  function update() {
    set('play', lab.playing ? 'Ⅱ 暂停' : '▶ 播放');
    press('loop', lab.loop);
    press('reverse', lab.reversed);
    set('mark', mark === null ? '设起点 A' : '设终点 B');
    $('clear').disabled = !lab.range && mark === null;
    const range = views.wave.preview || lab.range;
    $('shade').hidden = !range;
    if (!views.wave.preview) detail();
    if (range) {
      const [a, b] = range;
      $('shade').style.left = a * 100 + '%';
      $('shade').style.width = (b - a) * 100 + '%';
      const buf = lab.buffer;
      const hz = views.wave.preview
        ? 0
        : pitch(buf.getChannelData(0), Math.floor(a * buf.length), Math.floor(b * buf.length), buf.sampleRate);
      set(
        'selection',
        time(a * lab.duration) + ' – ' + time(b * lab.duration) + ' s' + (hz ? ' · 约 ' + hz + ' Hz' : '')
      );
    } else set('selection', mark === null ? '' : 'A · ' + time(mark * lab.duration) + ' s');
    tick();
  }
  let stamp;
  function tick() {
    const frac = lab.getFrac(),
      t = time(frac * lab.duration);
    if (t !== stamp) {
      stamp = t;
      set('time', t);
      $('cursor').style.left = frac * 100 + '%';
    }
  }
  function restore(p = {}) {
    lab.stop();
    mark = drag = views.wave.preview = null;
    for (const id of params) {
      const v = p?.[id];
      $(id).value = v ?? defaults[id];
      if ($(id).value === '') $(id).value = defaults[id];
    }
    bypass = !!p?.bypass;
    mix();
    lab.setRange();
    lab.setReversed(!!p?.reverse);
    lab.setSpeed(+$('speed').value);
    if (Array.isArray(p?.range)) lab.setRange(...p.range.slice(0, 2));
    if (!lab.range) lab.setLoop(!!p?.loop);
    lab.seekFrac(Number.isFinite(p?.at) ? p.at : lab.origin());
    monitor(false);
    spectrum();
    update();
  }
  function loadTape(buffer, p) {
    lab.setClip(buffer);
    set(
      'clip',
      test ? '测试信号　/　' + fmtHz(buffer.sampleRate) : active.code + '　/　' + fmtHz(buffer.sampleRate)
    );
    set('duration', '/ ' + time(lab.duration) + ' s');
    $('ruler').replaceChildren(
      ...Array.from({ length: 7 }, (_, i) => node('span', ((lab.duration * i) / 6).toFixed(1)))
    );
    $('pin').querySelector('button').disabled = test;
    $('annotation').disabled = test;
    $('back').hidden = !test;
    restore(p);
  }
  function navigate() {
    const next = CASE_ORDER.find((id) => !progress.solved.includes(id));
    set('progress', (lab.silent ? '静音 · ' : '') + progress.solved.length + ' / 6 已破译');
    $('cases').replaceChildren(
      ...CASE_ORDER.map((id) => {
        const c = CASES[id],
          ok = progress.solved.includes(id),
          btn = node('button', c.title);
        btn.disabled = !ok && id !== next;
        btn.prepend(node('b', c.code + (ok ? ' ✓' : btn.disabled ? ' 锁定' : '')));
        btn.setAttribute('aria-current', id === active.id);
        btn.onclick = () => openCase(id);
        return btn;
      })
    );
    const solved = progress.solved.includes(active.id);
    $('answer').hidden = $('hint').hidden = solved;
    $('next').hidden = !(solved && next);
    $('next').onclick = () => openCase(next);
    set('result', solved ? '已破译 · ' + active.answerLabel + '。' + active.note : '');
    if (solved && active.epilogue) for (const line of active.epilogue) $('result').append(node('p', line));
    const n = file().hints;
    $('help').replaceChildren(...(solved ? [] : active.hints.slice(0, n).map((x) => node('p', x))));
    $('hint').disabled = n >= active.hints.length;
    set('hint', '提示 ' + n + ' / ' + active.hints.length);
  }
  function openCase(id) {
    save();
    active = CASES[id];
    progress.last = id;
    test = false;
    $('guess').value = $('annotation').value = '';
    $('files').parentElement.open = false;
    set('code', active.code + '　' + active.tag);
    set('title', active.title);
    set('story', active.backstory[0]);
    $('files').replaceChildren(
      ...[...active.backstory.slice(1), ...active.evidence.map((e) => e.label + '　' + e.text)].map((x) =>
        node('p', x)
      )
    );
    set('question', active.question);
    harbor($('photo'), CASE_ORDER.indexOf(id) + 1);
    loadTape(buildCaseClip(active), file().state ?? { band: id === 'case3' ? 3000 : 0 });
    navigate();
    pins();
    save();
  }
  function pins() {
    const all = file().pins;
    set('count', all.length + ' / 40');
    $('pins').replaceChildren(
      ...all.map((m, i) => {
        const div = node('div', '');
        div.className = 'row';
        const when = (n) => time(n * active.duration);
        const text = Array.isArray(m.range) ? m.range.map(when).join('–') : when(m.at);
        const btn = node('button', text + ' s　' + m.name);
        btn.onclick = () => {
          if (test) {
            test = false;
            loadTape(buildCaseClip(active), m);
          } else restore(m);
          if (lab.range) lab.stop();
          update();
          save();
        };
        const del = node('button', '移除');
        del.setAttribute('aria-label', '移除记录 ' + (i + 1));
        del.onclick = () => {
          all.splice(i, 1);
          pins();
          save();
        };
        div.append(btn, del);
        return div;
      })
    );
  }
  function wire() {
    const back = node('button', '返回原录音');
    back.id = 'back';
    $('clip').after(back);
    back.onclick = () => openCase(active.id);
    pick('manual', () => $('guide').showModal());
    pick('hint', () => {
      file().hints++;
      navigate();
      save();
    });
    $('answer').onsubmit = (e) => {
      e.preventDefault();
      if (progress.solved.includes(active.id)) return;
      if (!active.accepts.some((a) => normalizeAnswer(a) === normalizeAnswer($('guess').value))) {
        set('result', '与物证不符。试试另一种处理方式，或查看提示。');
        return;
      }
      lab.pause();
      update();
      progress.solved.push(active.id);
      navigate();
      save();
    };
    $('notes').value = read(NOTES_KEY);
    $('notes').oninput = () => write(NOTES_KEY, $('notes').value);
    $('pin').onsubmit = (e) => {
      e.preventDefault();
      if (test) return;
      const pinsList = file().pins;
      if (pinsList.length >= 40) {
        set('count', '记录已满，请先移除一条');
        return;
      }
      pinsList.unshift({
        ...snapshot(),
        name:
          $('annotation').value.trim() ||
          $('type').selectedOptions[0].textContent + ' ' + lab.speed + '×' + (lab.reversed ? ' 倒放' : ''),
      });
      $('annotation').value = '';
      pins();
      save();
    };
    for (const id of params)
      $(id).oninput = () => {
        if (id === 'speed') lab.setSpeed(+$('speed').value);
        else if (id === 'band') spectrum();
        else {
          if (id !== 'volume') bypass = false;
          mix();
        }
        save();
      };
    function action(id, f) {
      pick(id, () => {
        f();
        update();
        save();
      });
    }
    action('play', () => lab.togglePlay());
    action('stop', () => lab.stop());
    action('reverse', () => lab.setReversed(!lab.reversed));
    action('loop', () => {
      mark = null;
      lab.setLoop(!lab.loop);
    });
    action('mark', () => {
      const now = lab.getFrac();
      if (mark === null) {
        lab.setRange();
        mark = now;
      } else if (Math.abs(now - mark) * lab.duration > 0.08) {
        lab.setRange(mark, now);
        mark = null;
      } else set('probe', '请先移动到另一处');
    });
    action('clear', () => {
      mark = null;
      lab.setRange();
    });
    action('bypass', () => {
      bypass = !bypass;
      mix();
    });
    action('reset', () => {
      for (const id of ['type', 'freq', 'q', 'db', 'gate', 'boost']) $(id).value = defaults[id];
      bypass = false;
      mix();
    });
    $('live').disabled = !views.scopeAvailable;
    pick('live', () => monitor(!views.live));
    function locate(value) {
      if (lab.range && (value < lab.range[0] || value > lab.range[1])) lab.setRange();
      lab.seekFrac(value);
      update();
      save();
    }
    for (const el of [$('wave'), $('source')]) {
      const position = (e) => {
        const box = el.getBoundingClientRect();
        return Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
      };
      el.onpointerdown = (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        el.setPointerCapture(e.pointerId);
        drag = position(e);
      };
      el.onpointermove = (e) => {
        if (!e.isPrimary) return;
        const now = position(e),
          rect = el.getBoundingClientRect();
        if (el.id === 'source')
          set(
            'probe',
            time(now * lab.duration) +
              ' s · ' +
              fmtHz(Math.round(map.top * Math.max(0, Math.min(1, (rect.bottom - e.clientY) / rect.height))))
          );
        if (drag === null) return;
        views.wave.preview =
          Math.abs(now - drag) * rect.width > 4 ? [Math.min(drag, now), Math.max(drag, now)] : null;
        update();
      };
      el.onpointercancel = () => {
        drag = views.wave.preview = null;
        update();
      };
      el.onpointerup = (e) => {
        if (!e.isPrimary || drag === null) return;
        const start = drag,
          now = position(e);
        drag = views.wave.preview = null;
        if (Math.abs(start - now) * el.clientWidth > 4 && Math.abs(start - now) * lab.duration > 0.08) {
          lab.setRange(start, now);
          mark = null;
          update();
          save();
        } else locate(now);
      };
    }
    document.addEventListener('keydown', (e) => {
      if (
        $('guide').open ||
        e.target.closest('input,textarea,select,button,summary') ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey
      )
        return;
      if (e.code === 'Space') {
        e.preventDefault();
        $('play').click();
      }
      if (['ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
        locate(lab.getFrac() + (e.code === 'ArrowRight' ? 0.5 : -0.5) / lab.duration);
      }
    });
    const m = $('morse');
    m.oninput = () => set('decoded', Morse.decode(m.value.replaceAll('·', '.').replaceAll('—', '-')));
    Array.from($('keys').children).forEach(
      (btn, i) =>
        (btn.onclick = () => {
          m.value = (i === 5 ? '' : i === 4 ? m.value.slice(0, -1) : m.value + ['.', '-', ' ', ' / '][i]).slice(
            0,
            m.maxLength
          );
          m.oninput();
        })
    );
    for (const [c, s] of [...Morse.REF_LETTERS.flat(), ...Morse.REF_DIGITS])
      $('codes').append(node('span', c + ' ' + s));
    pick('generate', () => {
      const type = $('gen').value,
        freq = Math.min(20000, Math.max(50, +$('tone').value || 1200));
      $('tone').value = freq;
      const text =
        $('genText')
          .value.toUpperCase()
          .replace(/[^A-Z0-9 -]/g, '')
          .trim() || (type === 'morse' ? 'SOS' : 'ECHO');
      const sr = 44100;
      let data;
      if (type === 'sine') data = Synth.sine(freq, Math.floor(3 * sr), sr, 0.02, 0.3);
      else if (type === 'noise') data = Synth.noise(Math.floor(3 * sr), 7);
      else if (type === 'morse') data = Synth.morseSignal(text, sr, { freq, dot: 0.09, gain: 0.7 });
      else data = Synth.fontToneImage(text, sr, { colDur: 0.045, fBase: 700, fStep: 150, gain: 0.5 });
      const buf = ctx.createBuffer(1, data.length, sr);
      buf.copyToChannel(Synth.normalize(data, 0.8), 0);

      save();
      test = true;
      loadTape(buf, { volume: $('volume').value, band: type === 'image' ? 3000 : 0 });
      $('track').scrollIntoView({ block: 'center' });
    });
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        lab.pause();
        update();
        save();
        views.stop();
      } else views.start();
    });
  }
  function redraw() {
    if (!$('boot').hidden) harbor($('bay'));
    else if (active) {
      harbor($('photo'), CASE_ORDER.indexOf(active.id) + 1);
      views.wave._resize();
      if (views.live) views.spec._resize();
    }
  }
  let pending;
  window.addEventListener('resize', () => {
    clearTimeout(pending);
    pending = setTimeout(redraw, 110);
  });
  redraw();
  if (read(PROG_KEY)) set('boot-btn', '继续调查　→');
  pick('boot-btn', async () => {
    $('boot-btn').disabled = true;
    set('boot-status', '正在解码录音…');
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      for (const k of Object.keys(VOICE_ASSETS)) {
        const v = await decodeVoice(VOICE_ASSETS[k], VOICE_SR);
        voices[k] = prepareVoice(v.data, v.sr);
      }
      const silent = SELFTEST || new URLSearchParams(location.search).get('silent') === '1';
      lab = new AudioLab(ctx, { silent });
      lab.silent = silent;
      $('boot').hidden = true;
      $('app').hidden = false;
      views = new LabViews($('wave'), $('spec'), lab.master, ctx);
      views.setFracFn(() => lab.getFrac());
      views.wave.rangeFn = () => views.wave.preview || lab.range;
      lab.onClip = (buffer) => {
        views.wave.preview = null;
        views.wave.setTimeline(buffer);
      };
      lab.onEnded = () => {
        update();
        save();
      };
      views.onTick = tick;
      wire();
      openCase(progress.last);
      views.start();
      // 自检：真实播放并采样抓取的音频流，验证音频确实在流动
      if (SELFTEST) {
        window.__lab = lab; // 调试钩子
        window.__views = views; // 调试钩子
        selftestReport(
          'ctx=' +
            ctx.state +
            ' sr=' +
            ctx.sampleRate +
            ' voices=' +
            Object.keys(voices).length +
            ' voiceSr=' +
            voiceSr +
            ' scope=' +
            views.scopeAvailable +
            ' clip=' +
            lab.duration.toFixed(2) +
            's'
        );
        setTimeout(() => {
          try {
            lab.play();
            setTimeout(() => {
              selftestReport(
                'RESULT ctx=' +
                  ctx.state +
                  ' sr=' +
                  ctx.sampleRate +
                  ' voices=' +
                  Object.keys(voices).length +
                  ' voiceSr=' +
                  voiceSr +
                  ' scope=' +
                  views.scopeAvailable +
                  ' clip=' +
                  lab.duration.toFixed(2) +
                  's' +
                  ' playing=' +
                  lab.playing +
                  ' streamRMS=' +
                  views.tapRms().toFixed(3) +
                  ' filter=' +
                  lab.filter.type +
                  ' vol=' +
                  lab.master.gain.value.toFixed(2)
              );
            }, 1200);
          } catch (err) {
            selftestReport('PLAY-FAIL: ' + ((err && err.message) || err));
          }
        }, 400);
      }
    } catch (err) {
      views?.stop();
      ctx?.close();
      $('boot').hidden = false;
      $('app').hidden = true;
      $('boot-btn').disabled = false;
      set('boot-status', '未能启动音频，请重试。' + err.message);
      if (SELFTEST) selftestReport('ERROR ' + err.stack);
    }
  });
})();
