/* LINGUA · 语言演化博物馆 —— 前端主逻辑（全功能版） */
(function () {
  'use strict';
  var GW = window.LINGUA;
  var world = GW.world,
    lex = GW.lexicon,
    glyphs = GW.glyphs,
    treeview = GW.treeview;
  var lyricsMod = GW.lyrics,
    tts = new URLSearchParams(location.search).get('silent') === '1' ? { speak() {}, stop() {} } : GW.tts,
    storage = GW.storage;

  var REDUCED = false;
  try {
    REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  var state = {
    history: null,
    selected: null,
    cursor: 20,
    focus: '水',
    target: 'root',
    tab: 'words',
    playing: false,
    timer: null,
    hovered: null,
    dragging: false,
    search: '',
    catFilter: 'all',
    speed: 1,
    opts: { extraWords: [], ruleScale: 1, grammarScale: 1, extraSplits: [] },
    memo: {},
    visited: {},
    etymCount: 0,
  };

  var $ = function (id) {
    return document.getElementById(id);
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function findBranch(h, id) {
    for (var i = 0; i < h.branches.length; i++) if (h.branches[i].id === id) return h.branches[i];
    return null;
  }

  // 借词标记：日志首条是借词，也可能是「本族词被借词替换」后追加的条目
  function loanNoteOf(branch, gloss) {
    var log = branch && branch.wordLog ? branch.wordLog[gloss] : null;
    if (!log) return null;
    for (var i = 0; i < log.length; i++) if (log[i].epoch <= state.cursor && log[i].note) return log[i].note;
    return null;
  }

  // 分享链接 / 创作台参数一律先规整，缺字段、类型错误都不会让页面崩溃
  function normalizeOpts(o) {
    var src = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
    var num = function (v) {
      var n = typeof v === 'number' ? v : parseFloat(v);
      return isFinite(n) ? Math.max(0, Math.min(2, n)) : 1;
    };
    return {
      legacyStart: src.legacyStart === true,
      extraWords: Array.isArray(src.extraWords) ? src.extraWords.slice() : [],
      ruleScale: num(src.ruleScale),
      grammarScale: num(src.grammarScale),
      extraSplits: Array.isArray(src.extraSplits) ? src.extraSplits.slice() : [],
    };
  }

  var PRESETS = [
    { name: '雾语', seed: 'fog-lingua', intro: '海雾里的渔村语言：元音柔和，弱化与插音频繁。' },
    { name: '霜语', seed: 'frost-lingua', intro: '极北部落的语言：词尾清化与脱落盛行，词形利落。' },
    { name: '星河语', seed: 'star-lingua', intro: '高原观星部族的语言：颚化与双元音丰富。' },
    { name: '盐语', seed: 'salt-lingua', intro: '海岸商路的语言：借词多、语法简化得快。' },
    { name: '铁语', seed: 'iron-lingua', intro: '山间铁匠部族的语言：辅音硬朗、重叠与浊化常见。' },
    { name: '潮语', seed: 'tide-lingua', intro: '潮汐平原的语言：元音推移剧烈，词形漂移大。' },
  ];

  var CAT_COLOR = {
    nature: '#7a8a5a',
    body: '#a0552f',
    family: '#8b5a2b',
    people: '#5b6a8b',
    action: '#8a6d3b',
    object: '#4a6741',
    abstract: '#7a4a8b',
    number: '#a03a2a',
    time: '#3f6f8f',
    animal: '#2f6f55',
    color: '#b56576',
    emotion: '#c96f2e',
    direction: '#5b8a6b',
  };

  var ACH = [
    { id: 'first', name: '初入馆', desc: '第一次走进博物馆' },
    { id: 'split', name: '看见分裂', desc: '时间轴越过公元 300 年（第一次分裂）' },
    { id: 'loan', name: '遇见借词', desc: '时间轴越过第一波借词' },
    { id: 'writing', name: '见证文字', desc: '时间轴越过文字诞生（公元 500 年）' },
    { id: 'branches', name: '踏遍七脉', desc: '浏览过全部 7 个分支' },
    { id: 'collector', name: '馆藏家', desc: '收藏 3 门语言' },
    { id: 'creator', name: '造物者', desc: '在创作台添加了自定义词根' },
    { id: 'scholar', name: '语言学者', desc: '追踪过 5 个词的词源' },
  ];

  function urlParams() {
    var p = new URLSearchParams(location.search);
    return { lang: p.get('lang'), seed: p.get('seed'), w: p.get('w'), view: p.get('view') };
  }

  function pickDefaultBranch(h) {
    var best = h.branches[0],
      maxBorn = -1;
    h.branches.forEach(function (b) {
      if (b.bornEpoch > maxBorn) {
        maxBorn = b.bornEpoch;
        best = b;
      }
    });
    return best.id;
  }

  function bookmark() {
    const { pin, selected, cursor, focus, target, catFilter, search, changesOnly, tab } = state;
    return {
      version: 2,
      branch: selected,
      target,
      cursor,
      focus,
      category: catFilter,
      search,
      tab,
      pin: pin ? { id: pin.id, epoch: pin.epoch, changesOnly } : null,
    };
  }
  function restoreView(view) {
    const h = state.history;
    const v = view && typeof view === 'object' ? view : {};
    state.target = findBranch(h, v.target)?.id || findBranch(h, v.branch)?.id || pickDefaultBranch(h);
    state.cursor = Number.isInteger(v.cursor) ? Math.min(h.totalEpochs, Math.max(0, v.cursor)) : h.totalEpochs;
    state.selected = world.routeAt(h, state.target, state.cursor).id;
    state.visited = { [state.selected]: true };
    state.focus = typeof v.focus === 'string' && Object.hasOwn(h.cats, v.focus) ? v.focus : '水';
    state.catFilter =
      typeof v.category === 'string' && Object.hasOwn(lex.CATS, v.category) ? v.category : 'all';
    state.search = typeof v.search === 'string' ? v.search.slice(0, 80) : '';
    state.pin = null;
    state.changesOnly = false;
    const p = v.pin,
      b = p && findBranch(h, p.id);
    if (b && Number.isInteger(p.epoch) && p.epoch >= b.bornEpoch && p.epoch <= h.totalEpochs) {
      state.pin = { history: h, id: b.id, epoch: p.epoch, name: b.name };
      state.changesOnly = p.changesOnly === true;
    }
    state.tab = [
      'words',
      'cognates',
      'grammar',
      'events',
      'writing',
      'loan',
      'lyrics',
      'atlas',
      'sandbox',
    ].includes(v.tab)
      ? v.tab
      : 'words';
    for (const id of ['data-ba', 'data-bb']) $('tab-cognates').setAttribute(id, '');
    tabs();
  }
  function tabs() {
    document.querySelectorAll('.tabs button').forEach((b) => {
      const active = b.getAttribute('data-tab') === state.tab;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active);
    });
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.id === 'tab-' + state.tab));
  }
  function evolveLang(name, seed, restoring, view) {
    if (state.playing) togglePlay();
    state.memo = {};
    state.draft = null;
    state.hovered = null;
    const h = world.evolve({ ...state.opts, name, seed });
    state.history = h;
    state.opts = normalizeOpts(h.sandbox);
    restoreView(view);
    $('epochSlider').max = h.totalEpochs;
    $('focus').innerHTML = Object.keys(h.cats)
      .map((g) => '<option value="' + esc(g) + '">' + esc(g) + '</option>')
      .join('');
    renderAll();
    checkAch();
    if (!restoring) savePos();
  }
  function wordsAtCached(branchId, epoch) {
    var key = branchId + '@' + epoch;
    if (!state.memo[key]) {
      var w = world.wordsAt(state.history, branchId, epoch);
      state.memo[key] = w;
    }
    return state.memo[key];
  }

  function renderTree() {
    const h = state.history,
      cv = $('treeCanvas'),
      ctx = cv.getContext('2d');
    const ratio = Math.min(window.devicePixelRatio || 1, 2),
      w = cv.clientWidth,
      height = 44 + h.branches.length * 42;
    cv.style.height = height + 'px';
    if (cv.width !== Math.round(w * ratio)) cv.width = Math.round(w * ratio);
    if (cv.height !== Math.round(height * ratio)) cv.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    treeview.render(cv, h, {
      selected: state.selected,
      cursorEpoch: state.cursor,
      hovered: state.hovered,
      focus: state.focus,
      pin: state.pin,
    });
  }
  function follow(g) {
    state.focus = g;
    renderDynamic();
    savePos();
  }
  function specimen() {
    const { history: h, selected: id, focus: g, cursor: e } = state;
    const b = findBranch(h, id),
      w = wordsAtCached(id, e)?.[g]?.word;
    $('epochSlider').value = e;
    $('epochLabel').textContent = '公元 ' + e * h.yearsPerEpoch + ' 年';
    $('focus').value = g;
    $('wordNow').textContent = w || '—';
    $('trace').disabled = !w;
    const written = b.writing != null && e >= b.writing;
    $('wordMeta').textContent = g + ' · ' + (w ? (written ? '文字' : '图画') : '此时尚无记录');
    const ctx = $('seal').getContext('2d');
    ctx.clearRect(0, 0, 144, 144);
    if (w)
      glyphs.draw(ctx, written ? glyphs.scriptMark(w) : glyphs.pictogram(g), 72, 72, 108, {
        lineWidth: 0.048,
        color: '#fff5dc',
      });
    else {
      ctx.font = '68px serif';
      ctx.fillStyle = '#fff5dc';
      ctx.fillText('?', 52, 96);
    }
    const dest = findBranch(h, state.target);
    const chain = world.traceEtymology(h, dest.id, g);
    $('pathName').textContent = (b.id === 'root' ? '原语部' : b.name) + ' · ' + g;
    $('pathHint').textContent = (b === dest ? '' : '追溯至 ' + dest.name + ' 的祖先 · ') + '点词形回到变化当年';
    $('path').innerHTML =
      chain
        .map((s, i) => {
          const current = s.epoch <= e && (!chain[i + 1] || chain[i + 1].epoch > e);
          return (
            '<button data-epoch="' +
            s.epoch +
            '" aria-current="' +
            current +
            '"><small>' +
            s.year +
            ' 年</small><strong>' +
            esc(s.form) +
            '</strong><small>' +
            esc(s.note || s.rules.join('、') || '原始词形') +
            '</small></button>'
          );
        })
        .join('') || '<span>该分支没有这个词，换一个部落试试。</span>';
    $('path')
      .querySelectorAll('button')
      .forEach((btn) => (btn.onclick = () => setCursor(+btn.dataset.epoch)));
    const current = $('path').querySelector('[aria-current="true"]');
    if (current)
      $('path').scrollLeft = current.offsetLeft - $('path').clientWidth / 2 + current.offsetWidth / 2;
  }
  function renderLegend() {
    var el = $('treeLegend');
    if (!el || !state.history) return;
    var colors = treeview.colorIndex(state.history);
    var html = '';
    state.history.branches.forEach(function (b) {
      var color = treeview.BRANCH_COLORS[colors[b.id] % treeview.BRANCH_COLORS.length];
      html +=
        '<button class="legend-chip" aria-pressed="' +
        (b.id === state.selected) +
        '" data-branch="' +
        b.id +
        '"><i style="background:' +
        color +
        '"></i>' +
        esc(b.name) +
        '</button>';
    });
    el.innerHTML = html;
    el.querySelectorAll('.legend-chip').forEach(function (c) {
      c.addEventListener('click', function () {
        selectBranch(c.getAttribute('data-branch'));
      });
    });
  }

  function renderEraChips() {
    const h = state.history,
      events = [];
    let auto = 0;
    for (const sp of h.splits)
      events.push({
        epoch: sp.epoch,
        id: sp.children[0],
        label: sp.manual ? '手动分裂' : ['洪水分裂', '翻山分裂', '海升分裂'][auto++],
      });
    for (const l of h.loans)
      events.push({
        epoch: l.epoch,
        id: l.branchId,
        label: (l.note.split('·')[1] || '骑兵') + '借词',
        g: l.words[0],
      });
    events.push({ epoch: h.writing.epoch, label: '文字诞生' });
    events.sort((a, b) => a.epoch - b.epoch);
    $('eraChips').innerHTML = events
      .map(
        (ev, i) =>
          '<button data-index="' +
          i +
          '" aria-current="' +
          (state.cursor === ev.epoch) +
          '"><b>' +
          ev.epoch * h.yearsPerEpoch +
          '</b>' +
          esc(ev.label) +
          '</button>'
      )
      .join('');
    $('eraChips')
      .querySelectorAll('button')
      .forEach(
        (btn) =>
          (btn.onclick = () => {
            const ev = events[btn.dataset.index];
            if (ev.g) state.focus = ev.g;
            if (ev.id) state.target = ev.id;
            setCursor(ev.epoch);
          })
      );
  }
  function renderHeader() {
    $('langTitle').textContent = state.history.name;
    $('langTitle').title = state.history.seed;
    renderAchCounter();
  }
  function renderWords() {
    const el = $('tab-words'),
      h = state.history,
      b = findBranch(h, state.selected);
    const w = wordsAtCached(b.id, state.cursor),
      pin = state.pin;
    const before = pin
      ? wordsAtCached(pin.id, pin.epoch)
      : Object.fromEntries(
          Object.entries(h.branches[0].wordLog).map(([g, log]) => [g, { word: log[0].form, cat: h.cats[g] }])
        );
    const ph = world.phonemeInventory(w);
    const years = (e) => e * h.yearsPerEpoch + ' 年';
    const category = Object.entries(lex.CATS)
      .map(([id, name]) => '<option value="' + id + '">' + esc(name) + '</option>')
      .join('');
    let top =
      '<div class="row heading"><h2>' +
      esc(b.name) +
      '</h2><span class="cat">' +
      Object.keys(w).length +
      ' 词 · ' +
      (ph.vowels.length + ph.consonants.length) +
      ' 音位</span>';
    top += pin
      ? '<button id="clear-pin">结束对照</button>'
      : '<button id="freeze-words" class="primary">固定此刻对照</button>';
    top += '</div>';
    if (pin)
      top +=
        '<section class="word-compare"><div class="row">' +
        esc(pin.name) +
        ' · ' +
        years(pin.epoch) +
        '<button id="swap-pin">⇄ 交换</button>' +
        esc(b.name) +
        ' · ' +
        years(state.cursor) +
        '</div><div class="row"><span id="counts"></span><button id="only-diff" aria-pressed="' +
        state.changesOnly +
        '">' +
        (state.changesOnly ? '全部词形' : '只看变化') +
        '</button></div></section>';
    el.innerHTML =
      top +
      '<div class="searchbar"><input type="search" id="wordSearch" aria-label="搜索词表" placeholder="搜索词义或两边的词形" maxlength="80" value="' +
      esc(state.search) +
      '"><select id="category" aria-label="词义类别"><option value="all">全部类别</option>' +
      category +
      '</select><button id="btnRandom">随机一词</button></div>' +
      '<details class="phoneme"><summary>音系档案 · ' +
      ph.consonants.length +
      ' 个辅音，' +
      ph.vowels.length +
      ' 个元音</summary><p>辅音 ' +
      ph.consonants.join(' ') +
      '　元音 ' +
      ph.vowels.join(' ') +
      '</p><canvas id="phCurve" aria-label="音位数量随时间演化曲线"></canvas></details>' +
      '<table><thead><tr><th>词义</th><th>类别</th><th>' +
      (pin ? '固定词形' : '原始词形') +
      '</th><th>' +
      years(state.cursor) +
      '</th><th>追踪</th></tr></thead><tbody id="entries"></tbody></table>';
    function currentPin() {
      return { id: b.id, name: b.name, epoch: state.cursor, history: h };
    }
    if (pin) {
      $('swap-pin').onclick = () => {
        state.pin = currentPin();
        state.target = pin.id;
        setCursor(pin.epoch);
      };
      $('clear-pin').onclick = () => {
        state.pin = null;
        state.changesOnly = false;
        renderDynamic();
        savePos();
      };
      $('only-diff').onclick = () => {
        state.changesOnly = !state.changesOnly;
        renderWords();
        savePos();
      };
    } else
      $('freeze-words').onclick = () => {
        state.pin = currentPin();
        renderDynamic();
        savePos();
      };
    function populate() {
      const { rows, totals } = world.compareWords(before, w, state.search, state.catFilter);
      if (pin) setCounts(totals);
      const matches = rows.filter((r) => !pin || !state.changesOnly || r.kind !== 'same');
      const board = $('entries');
      board.innerHTML =
        matches
          .map(
            (r) =>
              '<tr class="wordrow ' +
              r.kind +
              '" data-gloss="' +
              esc(r.gloss) +
              '"><td><button data-info>' +
              esc(r.gloss) +
              '</button></td><td>' +
              esc(lex.CATS[r.cat] || '其他') +
              '</td><td class="proto">' +
              esc(r.left || '—') +
              '</td><td class="word">' +
              esc(r.right || '—') +
              '</td><td><button data-follow>词谱</button></td></tr>'
          )
          .join('') || '<tr><td colspan="5">当前条件下没有匹配的词。试试切换年代或类别。</td></tr>';
      board.querySelectorAll('.wordrow').forEach(
        (tr) =>
          (tr.onclick = (ev) => {
            const word = tr.dataset.gloss;
            if (!w[word] && pin) {
              state.target = pin.id;
              setCursor(pin.epoch);
            }
            if (ev.target.closest('[data-follow]')) {
              follow(word);
              $('pathName').scrollIntoView({ block: 'center' });
            } else showWordCard(word);
          })
      );
      $('btnRandom').disabled = !matches.length;
      $('btnRandom').onclick = () => {
        const r = matches[Math.floor(Math.random() * matches.length)];
        if (!r) return;
        if (!r.right && pin) {
          state.target = pin.id;
          setCursor(pin.epoch);
        }
        showWordCard(r.gloss);
      };
    }
    function setCounts(n) {
      $('counts').textContent =
        '变形 ' + n.changed + ' · 新增 ' + n.added + ' · 仅固定侧 ' + n.missing + ' · 未变 ' + n.same;
    }
    $('wordSearch').oninput = (e) => {
      if (!e.isComposing) {
        state.search = e.target.value;
        populate();
        savePos();
      }
    };
    $('category').value = state.catFilter;
    $('category').onchange = (e) => {
      state.catFilter = e.target.value;
      populate();
      savePos();
    };
    populate();
    drawPhonemeCurve();
  }
  function drawPhonemeCurve() {
    var cv = $('phCurve');
    if (!cv) return;
    var h = state.history;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = cv.parentElement ? Math.max(1, cv.parentElement.clientWidth - 8) : 400,
      H = 76;
    if (cv.width !== Math.round(W * dpr)) cv.width = Math.round(W * dpr);
    if (cv.height !== Math.round(H * dpr)) cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#faf3e2';
    ctx.fillRect(0, 0, W, H);
    var counts = [];
    for (var e = 0; e <= h.totalEpochs; e++) {
      var w = wordsAtCached(state.selected, e);
      if (!w) counts.push(null);
      else {
        var ph = world.phonemeInventory(w);
        counts.push(ph.consonants.length + ph.vowels.length);
      }
    }
    var max = 10,
      min = 99;
    counts.forEach(function (c) {
      if (c != null) {
        if (c > max) max = c;
        if (c < min) min = c;
      }
    });
    if (min === 99) return;
    max += 2;
    function px(i) {
      return 20 + (i / h.totalEpochs) * (W - 40);
    }
    function py(v) {
      return H - 12 - ((v - min + 1) / (max - min + 2)) * (H - 24);
    }
    ctx.strokeStyle = '#c9b78a';
    ctx.lineWidth = 1;
    for (var v = min; v <= max; v++) {
      ctx.beginPath();
      ctx.moveTo(16, py(v));
      ctx.lineTo(W - 16, py(v));
      ctx.stroke();
    }
    ctx.strokeStyle = '#a03a2a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    var started = false;
    counts.forEach(function (c, i) {
      if (c == null) return;
      if (!started) {
        ctx.moveTo(px(i), py(c));
        started = true;
      } else ctx.lineTo(px(i), py(c));
    });
    ctx.stroke();
    var last = counts.length - 1;
    while (last >= 0 && counts[last] == null) last--;
    if (last >= 0) {
      ctx.fillStyle = '#a03a2a';
      ctx.beginPath();
      ctx.arc(px(last), py(counts[last]), 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b5638';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('音位数', 12, 10);
    ctx.fillText('0年', 20, H - 2);
    ctx.fillText('1000年', W - 34, H - 2);
  }

  // 音变图鉴
  function renderAtlas() {
    var el = $('tab-atlas');
    var h = state.history;
    var soundsMod = GW.sounds;
    var agg = {};
    soundsMod.RULES.forEach(function (r) {
      agg[r.id] = { rule: r, total: 0, branches: {} };
    });
    h.branches.forEach(function (b) {
      for (var rid in b.soundCounts) {
        // 以分支 id 聚合（名字可能因词形趋同而重复）
        if (agg[rid]) {
          agg[rid].total += b.soundCounts[rid];
          agg[rid].branches[b.id] = { name: b.name, n: b.soundCounts[rid] };
        }
      }
    });
    var list = Object.keys(agg).map(function (id) {
      return agg[id];
    });
    list.sort(function (a, b) {
      return b.total - a.total;
    });
    var discovered = list.filter(function (x) {
      return x.total > 0;
    }).length;
    var html =
      '<p class="cat" style="margin-bottom:8px">音变图鉴 · 已发现 <b style="color:#a03a2a">' +
      discovered +
      '</b> / ' +
      list.length +
      ' 条音变（按各分支使用统计）</p>';
    list.forEach(function (x) {
      var got = x.total > 0;
      var branchesHtml = Object.keys(x.branches)
        .map(function (id) {
          return esc(x.branches[id].name) + '×' + x.branches[id].n;
        })
        .join('、');
      html +=
        '<div class="grammar-card rule-card" data-rule="' +
        x.rule.id +
        '" style="cursor:pointer;' +
        (got ? '' : 'opacity:.55') +
        '"><h4>' +
        (got ? '' : '') +
        ' ' +
        x.rule.name +
        (got ? ' · 共 ' + x.total + ' 次' : ' · 待发现') +
        '</h4>' +
        '<p>' +
        x.rule.desc +
        '</p>' +
        (got ? '<div class="real">涉及分支：' + branchesHtml + '</div>' : '') +
        '<div class="real">' +
        x.rule.real +
        '</div></div>';
    });
    el.innerHTML = html;
    el.querySelectorAll('.rule-card').forEach(function (c) {
      c.addEventListener('click', function () {
        var id = c.getAttribute('data-rule');
        var r = null;
        GW.sounds.RULES.forEach(function (x) {
          if (x.id === id) r = x;
        });
        if (r) showRuleCard(r);
      });
    });
  }

  // 语言名片
  function languageCard() {
    var h = state.history;
    var branch = findBranch(h, state.selected);
    var g = world.grammarAt(h, state.selected, state.cursor);
    var w = wordsAtCached(state.selected, state.cursor);
    var ph = world.phonemeInventory(w);
    var feats = [];
    feats.push('语序 ' + g.wordOrder);
    if (g.plural) feats.push('复数' + g.plural);
    if (g.dual) feats.push('双数' + g.dual);
    if (g.articles) feats.push('有冠词');
    if (g.gender) feats.push('名词分阴阳');
    if (g.classifier) feats.push('量词' + g.classifier);
    if (g.evidential) feats.push('传闻标记');
    if (g.honorific) feats.push('敬语');
    if (g.onom) feats.push('拟声词');
    if (g.redup) feats.push('叠词');
    if (g.compounding) feats.push('复合词化');
    if (!feats.length) feats.push('语法质朴');
    var text =
      '《' +
      h.name +
      '》：' +
      (branch ? branch.name : '') +
      '，以 ' +
      (ph.consonants.length + ph.vowels.length) +
      ' 个音位呼吸的千年语言，' +
      feats.join('、') +
      '，' +
      (h.loans.length ? '历经 ' + h.loans.length + ' 波借词' : '几乎没有借词') +
      '，' +
      (h.writing ? '公元' + h.writing.epoch * h.yearsPerEpoch + '年诞生文字' : '没有文字') +
      '。种子：' +
      h.seed;
    return text;
  }

  function emptyBranch() {
    var b = findBranch(state.history, state.selected);
    return (
      '<div class="empty"><div class="empty-ic"></div><p>「' +
      esc(b ? b.name : '') +
      '」在公元 ' +
      state.cursor * state.history.yearsPerEpoch +
      ' 年尚未诞生（诞生于公元 ' +
      (b ? b.bornEpoch * state.history.yearsPerEpoch : '—') +
      ' 年）。</p>' +
      '<button data-jump="' +
      (b ? b.bornEpoch : 0) +
      '" class="empty-btn">跳到它的诞生年代</button></div>'
    );
  }

  var G_LABEL = [
    [
      'wordOrder',
      '语序',
      function (v) {
        return v;
      },
    ],
    [
      'plural',
      '复数标记',
      function (v) {
        return v || '无';
      },
    ],
    [
      'dual',
      '双数标记',
      function (v) {
        return v || '无';
      },
    ],
    [
      'past',
      '过去时标记',
      function (v) {
        return v || '无';
      },
    ],
    [
      'progressive',
      '进行体标记',
      function (v) {
        return v || '无';
      },
    ],
    [
      'perfect',
      '完成体标记',
      function (v) {
        return v || '无';
      },
    ],
    [
      'classifier',
      '量词',
      function (v) {
        return v || '无';
      },
    ],
    [
      'articles',
      '冠词',
      function (v) {
        return v ? '有（那个/一个）' : '无';
      },
    ],
    [
      'genitive',
      '属格标记',
      function (v) {
        return v || '无';
      },
    ],
    [
      'question',
      '疑问标记',
      function (v) {
        return v || '无';
      },
    ],
    [
      'negation',
      '否定标记',
      function (v) {
        return v || '无';
      },
    ],
    [
      'postpos',
      '后置词',
      function (v) {
        return v || '无';
      },
    ],
    [
      'passive',
      '被动语态',
      function (v) {
        return v ? '有' : '无';
      },
    ],
    [
      'evidential',
      '传闻标记',
      function (v) {
        return v || '无';
      },
    ],
    [
      'gender',
      '名词性类',
      function (v) {
        return v || '无';
      },
    ],
    [
      'pronouns',
      '代词系统',
      function (v) {
        return v ? '完善' : '未完善';
      },
    ],
    [
      'honorific',
      '敬语',
      function (v) {
        return v ? '有' : '无';
      },
    ],
    [
      'onom',
      '拟声词',
      function (v) {
        return v ? '有' : '无';
      },
    ],
    [
      'redup',
      '叠词',
      function (v) {
        return v ? '有' : '无';
      },
    ],
    [
      'compounding',
      '复合词化',
      function (v) {
        return v ? '有' : '无';
      },
    ],
    [
      'numerals',
      '数词系统',
      function (v) {
        return v;
      },
    ],
  ];

  function renderGrammar() {
    var el = $('tab-grammar');
    var g = world.grammarAt(state.history, state.selected, state.cursor);
    var branch = findBranch(state.history, state.selected);
    var html = '';
    G_LABEL.forEach(function (row) {
      html += '<div class="grammar-card"><h4>' + row[1] + '：' + row[2](g[row[0]]) + '</h4>';
      if (row[0] === 'wordOrder')
        html +=
          '<p>例：' +
          (g.wordOrder === 'SVO' ? '猎人 杀死 狼' : g.wordOrder === 'SOV' ? '猎人 狼 杀死' : '杀死 猎人 狼') +
          '</p>';
      if (row[0] === 'plural') html += '<p>例：狼' + (g.plural || '') + '</p>';
      if (row[0] === 'dual') html += '<p>例：眼' + (g.dual || '') + '</p>';
      if (row[0] === 'past') html += '<p>例：唱' + (g.past || '') + '</p>';
      if (row[0] === 'negation') html += '<p>例：吃' + (g.negation || '') + '</p>';
      if (row[0] === 'classifier') html += '<p>例：鱼 三' + (g.classifier || '') + '</p>';
      if (row[0] === 'postpos') html += '<p>例：山' + (g.postpos || '') + '</p>';
      html += '</div>';
    });
    var ge = branch.events.filter(function (e) {
      return e.type === 'grammar' && e.epoch <= state.cursor;
    });
    if (ge.length) {
      html += '<h4 style="margin:10px 0 6px;color:#8b5a2b">语法演化史</h4>';
      ge.forEach(function (e) {
        html +=
          '<div class="event-item grammar"><span class="year">公元' +
          e.epoch * state.history.yearsPerEpoch +
          '年</span>' +
          '<div class="en">' +
          e.name +
          '</div><div class="de">' +
          (e.flavor || e.detail) +
          '</div></div>';
      });
    }
    el.innerHTML = html;
  }

  function renderEvents() {
    var el = $('tab-events');
    var h = state.history;
    var branch = findBranch(h, state.selected);
    var list = world.branchTimeline(h, state.selected).filter((s) => s.epoch <= state.cursor);
    var soundsMod = GW.sounds;
    var html = '<h4 style="margin-bottom:8px">「' + esc(branch.name) + '」的编年史</h4>';
    if (!list.length) html += '<p class="cat">（尚无记录）</p>';
    list.forEach(function (e) {
      if (e.epoch > state.cursor) return;
      var realHtml = '';
      if (e.type === 'sound') {
        var reals = [];
        e.name.split('、').forEach(function (nm) {
          soundsMod.RULES.forEach(function (r) {
            if (r.name === nm && r.real) reals.push(r.real);
          });
        });
        if (reals.length) realHtml = '<div class="real">' + reals.join('<br>') + '</div>';
      }
      html +=
        '<div class="event-item ' +
        e.type +
        '"><span class="year">公元' +
        e.epoch * h.yearsPerEpoch +
        '年</span>' +
        '<div class="en">' +
        esc(e.name) +
        '</div><div class="de">' +
        esc(e.detail || e.flavor) +
        '</div>' +
        realHtml +
        '</div>';
    });
    el.innerHTML = html;
  }

  function renderWriting() {
    var el = $('tab-writing');
    var h = state.history;
    var w = wordsAtCached(state.selected, state.cursor);
    if (!w) {
      el.innerHTML = emptyBranch();
      return;
    }
    var glosses = Object.keys(w);
    var pick = state.focus;
    if (glosses.indexOf(pick) < 0) pick = glosses[0];
    el.setAttribute('data-pick', pick);
    var opts = glosses
      .map(function (g) {
        return (
          '<option value="' +
          esc(g) +
          '"' +
          (g === pick ? ' selected' : '') +
          '>' +
          esc(g) +
          '（' +
          esc(w[g].word) +
          '）</option>'
        );
      })
      .join('');
    var cat = el.getAttribute('data-cat') || 'nature';
    var html =
      '<div class="writing-pick"><select id="writingSel">' +
      opts +
      '</select></div>' +
      '<div class="stage-row">' +
      '<div class="writing-stage"><canvas id="ws-pic" width="120" height="120"></canvas><div class="cap">图画阶段 · 象形</div></div>' +
      '<div class="writing-stage"><canvas id="ws-sim" width="120" height="120"></canvas><div class="cap">简化阶段 · 笔画化</div></div>' +
      '<div class="writing-stage"><canvas id="ws-script" width="120" height="120"></canvas><div class="cap">文字阶段 · 字母化</div></div>' +
      '</div>' +
      '<p class="cat" style="margin-top:8px">' +
      (h.writing ? '公元' + h.writing.epoch * h.yearsPerEpoch + '年，' + esc(h.writing.flavor) : '') +
      '</p>' +
      '<h4 style="margin:14px 0 6px;color:#8b5a2b">甲骨展柜 · 整类字形</h4>' +
      '<div class="writing-pick"><select id="catSel">' +
      Object.keys(lex.CATS)
        .map(function (c) {
          return '<option value="' + c + '">' + lex.CATS[c] + '</option>';
        })
        .join('') +
      '</select></div><div id="glyphGrid" class="glyph-grid"></div>';
    el.innerHTML = html;
    var sel = $('writingSel');
    sel.addEventListener('change', function () {
      follow(sel.value);
    });
    var word = w[pick].word;
    ['ws-pic', 'ws-sim', 'ws-script'].forEach(function (id, i) {
      var cv = $(id);
      var ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, 120, 120);
      glyphs.drawStage(ctx, pick, word, ['picture', 'simple', 'script'][i], 60, 60, 95);
    });
    var catSel = $('catSel');
    catSel.value = cat;
    catSel.addEventListener('change', function () {
      el.setAttribute('data-cat', catSel.value);
      renderWriting();
    });
    renderGlyphGrid(el, cat);
  }

  // 甲骨展柜的字形只由词义决定：栅格化一次后复用，避免每次拖动时间轴都重画 24 个 canvas
  var picTiles = {};
  function picTile(gloss) {
    var hit = picTiles[gloss];
    if (hit) return hit;
    var cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 128; // 2× 超采样后缩放，边缘更干净
    var ctx = cv.getContext('2d');
    ctx.scale(2, 2);
    glyphs.drawStage(ctx, gloss, '', 'picture', 32, 32, 52);
    if (Object.keys(picTiles).length >= 512) picTiles = {};
    picTiles[gloss] = cv;
    return cv;
  }

  function renderGlyphGrid(el, cat) {
    var grid = $('glyphGrid');
    if (!grid) return;
    var w = wordsAtCached(state.selected, state.cursor);
    var words = Object.keys(w).filter(function (g) {
      return w[g].cat === cat;
    });
    if (!words.length) {
      grid.innerHTML = '<span class="cat">该类别暂无词汇。</span>';
      return;
    }
    var html = '';
    words.forEach(function (g) {
      html +=
        '<div class="glyph-cell"><canvas data-g="' +
        esc(g) +
        '" width="64" height="64"></canvas><div class="gl">' +
        esc(g) +
        '</div></div>';
    });
    grid.innerHTML = html;
    grid.querySelectorAll('canvas').forEach(function (cv) {
      var ctx = cv.getContext('2d');
      ctx.drawImage(picTile(cv.getAttribute('data-g')), 0, 0, 64, 64);
      cv.parentElement.onclick = () => follow(cv.getAttribute('data-g'));
    });
  }

  function renderLoan() {
    const { history: h, cursor: e } = state;
    const el = $('tab-loan');
    el.innerHTML =
      h.loans
        .filter((l) => l.epoch <= e)
        .map((l) => {
          const b = findBranch(h, l.branchId),
            w = wordsAtCached(b.id, e);
          return (
            '<section class="grammar-card"><h4>' +
            esc(l.note) +
            ' · ' +
            l.epoch * h.yearsPerEpoch +
            ' 年 · ' +
            esc(b.name) +
            '</h4><p>' +
            esc(l.flavor) +
            '</p><div class="row">' +
            l.words
              .map(
                (g) =>
                  '<button data-branch="' +
                  b.id +
                  '" data-gloss="' +
                  esc(g) +
                  '">' +
                  esc(g) +
                  ' · ' +
                  esc(w[g]?.word) +
                  '</button>'
              )
              .join('') +
            '</div></section>'
          );
        })
        .join('') ||
      '<p>尚未发生借词。<button data-jump="' + h.loans[0].epoch + '">前往第一次借词</button></p>';
    el.querySelectorAll('[data-gloss]').forEach(
      (btn) =>
        (btn.onclick = () => {
          state.focus = btn.dataset.gloss;
          selectBranch(btn.dataset.branch);
          showWordCard(state.focus);
        })
    );
  }
  function renderLyrics() {
    var el = $('tab-lyrics');
    var w = wordsAtCached(state.selected, state.cursor);
    if (!w) {
      el.innerHTML = emptyBranch();
      return;
    }
    var g = world.grammarAt(state.history, state.selected, state.cursor);
    var songs = lyricsMod.lyricsFor(w, g);
    if (!songs.length) {
      el.innerHTML =
        '<div class="empty"><div class="empty-ic"></div><p>这个分支缺少拼歌谣所需的词（战士/狼/月亮/渔夫/火…）——试试其他分支或种子。</p></div>';
      return;
    }
    var html =
      '<p class="cat" style="margin-bottom:8px">用「' +
      state.history.name +
      '」公元 ' +
      state.cursor * state.history.yearsPerEpoch +
      ' 年的词形拼成的歌谣：</p>';
    songs.forEach(function (s, i) {
      html +=
        '<div class="song-card"><h4>' +
        s.title +
        '</h4>' +
        '<div class="song-line">' +
        s.line +
        '</div>' +
        '<div class="song-gloss">' +
        s.gloss +
        '</div>' +
        '<div class="song-zh">「' +
        s.zh +
        '」</div>' +
        '<button class="say-btn" data-word="' +
        s.line.split(' ').join('') +
        '">试听</button></div>';
    });
    el.innerHTML = html;
    el.querySelectorAll('.say-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        tts.speak(b.getAttribute('data-word'));
      });
    });
  }
  function renderSandbox() {
    const { history: h, opts: o, cursor: e, selected: id } = state;
    const b = findBranch(h, id);
    const draft = (state.draft ??= {
      roots: o.extraWords.map((w) => [w.gloss, w.word, w.cat].join(':')).join('\n'),
      rule: Math.round(o.ruleScale * 100),
      grammar: Math.round(o.grammarScale * 100),
      splits: o.extraSplits.slice(),
      name: h.name,
      seed: h.seed,
    });
    const scale = (key, label, v) =>
      '<label class="sb-row">' +
      label +
      '<input type="range" id="' +
      key +
      '" min="0" max="200" value="' +
      v +
      '"><output id="' +
      key +
      'V">' +
      v +
      '%</output></label>';
    $('tab-sandbox').innerHTML =
      '<h2>演化实验室</h2><p class="cat">在同一时间点试算另一套演化规则，应用前不改动当前馆藏。</p>' +
      '<div class="fields"><label>语言名称<input id="sbName" maxlength="32" value="' +
      esc(draft.name) +
      '"></label><label>演化种子<input id="sbSeed" maxlength="48" value="' +
      esc(draft.seed) +
      '"></label></div>' +
      '<label>自定义词根<textarea id="sbWords" rows="3" placeholder="龙:draka:animal">' +
      esc(draft.roots) +
      '</textarea></label>' +
      '<p class="cat">每行一词，例如 龙:draka:animal。类别可省略。</p>' +
      '<details><summary>类别代码</summary>' +
      Object.entries(lex.CATS)
        .map(([key, name]) => esc(name) + ' ' + key)
        .join(' · ') +
      '</details>' +
      scale('sbRule', '音变频率', draft.rule) +
      scale('sbGram', '语法频率', draft.grammar) +
      '<div class="row"><button id="sbSplit">＋ 在 ' +
      e * h.yearsPerEpoch +
      ' 年分裂 ' +
      esc(b.name) +
      '</button><span id="splitCount"></span><button id="undoSplit">撤回末次分裂</button></div>' +
      '<div class="row actions"><button id="preview">预演结果</button><button class="primary" id="sbApply">应用并演化</button><button id="discard">还原表单</button></div><div id="sbHint" role="status"></div>';
    function status() {
      $('splitCount').textContent = draft.splits.length + ' / ' + world.MAX_EXTRA_SPLITS;
      $('undoSplit').disabled = !draft.splits.length;
      $('sbSplit').disabled = draft.splits.length >= world.MAX_EXTRA_SPLITS;
      $('sbHint').textContent = '';
    }
    status();
    for (const [key, prop] of Object.entries({
      sbRule: 'rule',
      sbGram: 'grammar',
      sbWords: 'roots',
      sbName: 'name',
      sbSeed: 'seed',
    })) {
      $(key).oninput = () => {
        draft[prop] = $(key).value;
        if (['rule', 'grammar'].includes(prop)) $(key + 'V').textContent = draft[prop] + '%';
        status();
      };
    }
    $('discard').onclick = () => {
      state.draft = null;
      renderSandbox();
    };
    $('undoSplit').onclick = () => {
      draft.splits.pop();
      status();
    };
    $('sbSplit').onclick = () => {
      draft.splits.push({ epoch: e, branchId: id });
      status();
      simulate(false);
    };
    function simulate(commit) {
      const extraWords = [],
        seen = new Set(Object.keys(lex.protoLexicon()));
      const fail = (message) => {
        $('sbHint').textContent = message;
      };
      for (const [i, line] of draft.roots.split('\n').entries()) {
        if (!line.trim()) continue;
        const parts = line.split(/[:：]/).map((x) => x.trim());
        let [gloss, word, cat] = parts;
        if (
          !gloss ||
          gloss.length > 24 ||
          !/^[a-z]{1,40}$/i.test(word || '') ||
          parts.length > 3 ||
          (cat && !Object.hasOwn(lex.CATS, cat))
        )
          return fail('第 ' + (i + 1) + ' 行格式有误。词形限 1 至 40 个英文字母，类别请看代码表。');
        if (seen.has(gloss)) return fail('「' + gloss + '」已在词表中，请换一个新词义。');
        seen.add(gloss);
        extraWords.push({ gloss, word, cat: cat || 'object' });
      }
      if (extraWords.length > world.MAX_EXTRA_WORDS)
        return fail('最多加入 ' + world.MAX_EXTRA_WORDS + ' 个词根。');
      if (!draft.name.trim() || !draft.seed.trim()) return fail('请填写语言名与演化种子。');
      const trial = world.evolve({
        name: draft.name,
        seed: draft.seed,
        extraWords,
        ruleScale: draft.rule / 100,
        grammarScale: draft.grammar / 100,
        extraSplits: draft.splits,
        legacyStart: o.legacyStart,
      });
      if (
        trial.sandbox.extraWords.length !== extraWords.length ||
        trial.sandbox.extraWords.some((w, i) => w.gloss !== extraWords[i].gloss)
      )
        return fail('有词根包含不支持的符号，请检查后重试。');
      if (trial.sandbox.extraSplits.length !== draft.splits.length)
        return fail('存在尚未诞生的分支，请撤回无效分裂。');
      const dest = world.routeAt(trial, id, e),
        now = world.wordsAt(trial, dest.id, e);
      const { rows, totals: n } = world.compareWords(wordsAtCached(id, e), now);
      const count =
        trial.branches.length + ' 个分支 · 变形 ' + n.changed + ' · 新增 ' + n.added + ' · 缺失 ' + n.missing;
      if (!commit) {
        const changed = rows
          .filter((r) => r.kind !== 'same')
          .sort((a, b) => Number(b.kind === 'added') - Number(a.kind === 'added'));
        const grammar = world.grammarAt(trial, dest.id, e);
        $('sbHint').innerHTML =
          '<h4>' +
          e * h.yearsPerEpoch +
          ' 年 · ' +
          esc(dest.name) +
          ' · ' +
          esc(grammar.wordOrder) +
          '</h4>' +
          count +
          '<div class="samples">' +
          changed
            .slice(0, 8)
            .map(
              (r) =>
                '<span>' + esc(r.gloss) + '　' + esc(r.left || '—') + ' → ' + esc(r.right || '—') + '</span>'
            )
            .join('') +
          '</div>';
        return;
      }
      const view = bookmark();
      const added = extraWords.find((r) => !o.extraWords.some((a) => a.gloss === r.gloss));
      if (added) view.focus = added.gloss;
      state.opts = trial.sandbox;
      evolveLang(trial.name, trial.seed, false, view);
      $('sbHint').textContent = '已应用 · ' + count;
    }
    $('preview').onclick = () => simulate(false);
    $('sbApply').onclick = () => simulate(true);
  }
  function renderCognates() {
    var el = $('tab-cognates');
    var h = state.history;
    var w = wordsAtCached(state.selected, state.cursor);
    if (!w) {
      el.innerHTML = emptyBranch();
      return;
    }
    var glosses = Object.keys(w);
    var pick = state.focus;
    if (glosses.indexOf(pick) < 0) pick = glosses[0];
    el.setAttribute('data-pick', pick);
    var opts = glosses
      .map(function (g) {
        return '<option value="' + esc(g) + '"' + (g === pick ? ' selected' : '') + '>' + esc(g) + '</option>';
      })
      .join('');
    var cog = world.cognates(h, pick, state.cursor);
    var html =
      '<div class="writing-pick"><select id="cogSel">' +
      opts +
      '</select>' +
      '　<span class="cat">原始词形：<b>' +
      esc(cog.proto || '—') +
      '</b> · 点击行可跳到对应分支</span></div>';
    html += '<table><thead><tr><th>分支</th><th>词形</th><th>分化自</th></tr></thead><tbody>';
    cog.rows.forEach(function (r) {
      var branch = findBranch(h, r.branchId);
      var note = '';
      if (branch && branch.parentId) {
        var p = findBranch(h, branch.parentId);
        note = '「' + esc(p ? p.name : '') + '」→ ' + branch.bornEpoch * h.yearsPerEpoch + '年';
      } else note = '原语';
      html +=
        '<tr class="wordrow" data-branch="' +
        r.branchId +
        '"><td>' +
        esc(r.branchName) +
        '</td><td class="word">' +
        esc(r.word) +
        '</td><td class="cat">' +
        note +
        '</td></tr>';
    });
    html += '</tbody></table>';
    el.innerHTML = html;
    var sel = $('cogSel');
    sel.addEventListener('change', function () {
      follow(sel.value);
    });
    el.querySelectorAll('.wordrow').forEach(function (tr) {
      tr.addEventListener('click', function () {
        selectBranch(tr.getAttribute('data-branch'));
      });
    });
    // 双分支对比
    var ba = el.getAttribute('data-ba') || state.selected;
    var bb = el.getAttribute('data-bb') || 'root';
    var branchOpts = h.branches
      .map(function (b) {
        return (
          '<option value="' + b.id + '"' + (b.id === ba ? ' selected' : '') + '>' + esc(b.name) + '</option>'
        );
      })
      .join('');
    var branchOpts2 = h.branches
      .map(function (b) {
        return (
          '<option value="' + b.id + '"' + (b.id === bb ? ' selected' : '') + '>' + esc(b.name) + '</option>'
        );
      })
      .join('');
    var cmp =
      '<h4 style="margin:16px 0 6px;color:#8b5a2b">方言对比 · ' +
      state.cursor * h.yearsPerEpoch +
      ' 年</h4>' +
      '<div class="writing-pick"><select id="cmpA">' +
      branchOpts +
      '</select> ⇄ <select id="cmpB">' +
      branchOpts2 +
      '</select></div>';
    var wa = wordsAtCached(ba, state.cursor),
      wb = wordsAtCached(bb, state.cursor);
    if (wa && wb) {
      // 两个分支的词表可能不同（借词只进入某些分支），对比时取并集
      var keys = Object.keys(wa);
      Object.keys(wb).forEach(function (g) {
        if (keys.indexOf(g) < 0) keys.push(g);
      });
      // Compare graphemes so an IPA combining mark stays with its base.
      const segment = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null;
      const letters = (s) =>
        segment ? Array.from(segment.segment(s.normalize()), (x) => x.segment) : Array.from(s.normalize());
      function similarity(a, b) {
        const x = letters(a),
          y = letters(b);
        let prev = Array.from({ length: y.length + 1 }, (_, i) => i);
        for (let i = 1; i <= x.length; i++) {
          const cur = [i];
          for (let j = 1; j <= y.length; j++)
            cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + Number(x[i - 1] !== y[j - 1])));
          prev = cur;
        }
        return Math.round(100 * (1 - prev[y.length] / Math.max(x.length, y.length, 1)));
      }
      var diff = 0;
      let scored = 0,
        total = 0;
      var rows = keys
        .map(function (g) {
          var a = wa[g] ? wa[g].word : '—',
            b2 = wb[g] ? wb[g].word : '—';
          const score = wa[g] && wb[g] ? similarity(a, b2) : null;
          if (score !== null) {
            scored++;
            total += score;
          }
          var isDiff = a !== b2;
          if (isDiff) diff++;
          return (
            '<tr' +
            (isDiff ? ' class="diff"' : '') +
            '><td>' +
            esc(g) +
            '</td><td class="word">' +
            esc(a) +
            '</td><td class="word">' +
            esc(b2) +
            '</td><td>' +
            (score === null ? '—' : score + '%') +
            '</td></tr>'
          );
        })
        .join('');
      var nameA = findBranch(h, ba),
        nameB = findBranch(h, bb);
      cmp +=
        '<div class="cat">同源词差异：<b style="color:#a03a2a">' + diff + '</b> / ' + keys.length + ' 词</div>';
      if (scored)
        cmp +=
          '<p class="cat">共有 ' +
          scored +
          ' 词 · 平均字形相似度 ' +
          Math.round(total / scored) +
          '%（按编辑距离计算）</p>';
      cmp +=
        '<table><thead><tr><th>词义</th><th>' +
        esc(nameA ? nameA.name : '') +
        '</th><th>' +
        esc(nameB ? nameB.name : '') +
        '</th><th>相似度</th></tr></thead><tbody>' +
        rows +
        '</tbody></table>';
    } else {
      cmp += '<p class="cat">所选分支在公元' + state.cursor * h.yearsPerEpoch + '年尚未诞生。</p>';
    }
    el.insertAdjacentHTML('beforeend', cmp);
    var cmpA = $('cmpA'),
      cmpB = $('cmpB');
    if (cmpA)
      cmpA.addEventListener('change', function () {
        el.setAttribute('data-ba', cmpA.value);
        renderCognates();
      });
    if (cmpB)
      cmpB.addEventListener('change', function () {
        el.setAttribute('data-bb', cmpB.value);
        renderCognates();
      });
  }

  // ---------- 详情弹层 ----------
  function showPanel(html) {
    var card = $('detailCard');
    card.innerHTML = html;
    $('detailPanel').classList.remove('hidden');
    var close = card.querySelector('[data-close]');
    if (close)
      close.addEventListener('click', function () {
        $('detailPanel').classList.add('hidden');
      });
    card.querySelectorAll('.say-btn').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        tts.speak(b.getAttribute('data-word'));
      });
    });
  }

  function showWordCard(gloss) {
    var h = state.history;
    var w = wordsAtCached(state.selected, state.cursor);
    if (!w || !w[gloss]) return;
    var entry = w[gloss];
    var proto = h.branches[0].wordLog[gloss]?.[0]?.form || '—';
    var chain = world.traceEtymology(h, state.selected, gloss, state.cursor);
    var cog = world.cognates(h, gloss, state.cursor);
    var cat = entry.cat || 'object';
    var branch = findBranch(h, state.selected);
    var changes = chain.filter(function (c) {
      return c.rules.length > 0;
    }).length;
    state.etymCount++; // 「语言学者」成就依赖这个计数
    checkAch();
    var html =
      '<button class="close" data-close="1" aria-label="关闭">✕</button>' +
      '<h2 style="color:#a03a2a;margin-bottom:6px">' +
      esc(gloss) +
      ' <span class="cat-chip" style="background:' +
      (CAT_COLOR[cat] || '#999') +
      '">' +
      (lex.CATS[cat] || '其他') +
      '</span></h2>' +
      '<p class="cat">「' +
      esc(branch ? branch.name : '') +
      '」· 公元 ' +
      state.cursor * h.yearsPerEpoch +
      ' 年</p>' +
      '<p>原始词形：<b>' +
      esc(proto) +
      '</b> → 当前词形：<b style="color:#a03a2a">' +
      esc(entry.word) +
      '</b> <button class="say-btn" data-word="' +
      esc(entry.word) +
      '">试听</button></p>' +
      '<p class="cat">同源词：' +
      cog.rows.length +
      ' 个分支仍在说这个词' +
      (changes ? ' · 经历 ' + changes + ' 次音变' : '') +
      '</p>' +
      '<div class="stage-row">' +
      '<div class="writing-stage"><canvas data-g="' +
      esc(gloss) +
      '" data-stage="picture" width="84" height="84"></canvas><div class="cap">图画</div></div>' +
      '<div class="writing-stage"><canvas data-g="' +
      esc(gloss) +
      '" data-stage="simple" width="84" height="84"></canvas><div class="cap">简化</div></div>' +
      '<div class="writing-stage"><canvas data-g="' +
      esc(gloss) +
      '" data-stage="script" width="84" height="84"></canvas><div class="cap">文字</div></div>' +
      '</div>' +
      '<h4 style="margin:10px 0 6px;color:#8b5a2b">词源追踪</h4>';
    var steps = [];
    chain.forEach(function (c) {
      var rules = c.rules.length ? '<span class="rules">' + esc(c.rules.join('·')) + '</span>' : '';
      var label = c.initial && c.epoch === 0 ? '原始词形' : '公元' + c.year + '年';
      if (c.note) label += '·' + esc(c.note);
      if (c.replaced) label += '（替换 ' + esc(c.replaced) + '）';
      steps.push(
        '<div class="etym-step"><span class="yr">' +
          label +
          '</span><span class="form">' +
          esc(c.form) +
          '</span>' +
          rules +
          '</div>'
      );
    });
    html += steps.join('<div class="etym-arrow">↓</div>');
    showPanel(html);
    // Scrub the spoken record and jump straight to the corresponding epoch.
    const stages = chain.filter((v, i) => !i || chain[i - 1].form !== v.form);
    if (stages.length) {
      const panel = document.createElement('section');
      panel.innerHTML =
        '<b>声音档案</b>　<output></output><input type="range" min="0" aria-label="历史词形" style="width:100%"><button>试听此时读音</button> <button>回到此年代</button>';
      const slider = panel.querySelector('input'),
        [play, jump] = panel.querySelectorAll('button');
      slider.max = stages.length - 1;
      slider.value = slider.max;
      const entryAt = () => stages[Number(slider.value)];
      slider.oninput = () => {
        const current = entryAt();
        panel.querySelector('output').textContent = '公元 ' + current.year + ' 年 · ' + current.form;
      };
      slider.oninput();
      play.onclick = () => tts.speak(entryAt().form);
      jump.onclick = () => {
        const cursor = entryAt().epoch;
        state.focus = gloss;
        state.target = branch.id;
        $('detailPanel').classList.add('hidden');
        setCursor(cursor);
      };
      $('detailCard').querySelector('.stage-row').after(panel);
    }
    var canvases = $('detailCard').querySelectorAll('canvas');
    canvases.forEach(function (cv) {
      var ctx = cv.getContext('2d');
      glyphs.drawStage(ctx, cv.getAttribute('data-g'), entry.word, cv.getAttribute('data-stage'), 42, 42, 68);
    });
  }

  function showRuleCard(rule) {
    var h = state.history;
    var html =
      '<button class="close" data-close="1" aria-label="关闭">✕</button>' +
      '<h2 style="color:#a03a2a;margin-bottom:8px">' +
      rule.name +
      '</h2>' +
      '<p style="line-height:1.9">' +
      rule.desc +
      '</p>' +
      '<div class="real" style="margin-top:8px">' +
      rule.real +
      '</div>' +
      '<p class="cat" style="margin-top:8px">时代窗口：公元 ' +
      rule.epochLo * h.yearsPerEpoch +
      '~' +
      rule.epochHi * h.yearsPerEpoch +
      ' 年 · 每词触发概率 ~' +
      Math.round(rule.prob * 100) +
      '%</p>';
    showPanel(html);
  }

  // ---------- 时间轴 ----------

  function setCursor(e, auto = false) {
    if (!auto && state.playing) togglePlay();
    const h = state.history;
    state.cursor = Math.min(h.totalEpochs, Math.max(0, Math.round(e)));
    state.selected = world.routeAt(h, state.target, state.cursor).id;
    state.visited[state.selected] = true;
    renderDynamic();
    savePos();
    checkAch();
  }
  function togglePlay() {
    if (state.playing) {
      state.playing = false;
      clearInterval(state.timer);
      $('btnPlay').textContent = '播放';
      return;
    }
    if (state.cursor === state.history.totalEpochs) setCursor(0);
    state.playing = true;
    $('btnPlay').textContent = 'Ⅱ 暂停';
    state.timer = setInterval(() => {
      setCursor(state.cursor + 1, true);
      if (state.cursor >= state.history.totalEpochs) togglePlay();
    }, 1000 / state.speed);
  }
  function achDone() {
    try {
      var list = JSON.parse(storage.get('lingua-ach') || '[]');
      return Array.isArray(list) ? list.filter((id) => ACH.some((a) => a.id === id)) : [];
    } catch (e) {
      return [];
    }
  }
  function achSave(list) {
    storage.set('lingua-ach', JSON.stringify(list));
  }

  function achMet(id) {
    var h = state.history;
    if (id === 'first') return true;
    if (id === 'split') return h.splits.length > 0 && state.cursor >= h.splits[0].epoch;
    if (id === 'loan') return h.loans.length > 0 && state.cursor >= h.loans[0].epoch;
    if (id === 'writing') return state.cursor >= (h.writing ? h.writing.epoch : 99);
    if (id === 'branches') return Object.keys(state.visited).length >= h.branches.length;
    if (id === 'collector') return loadGallery().length >= 3;
    if (id === 'creator') return state.opts.extraWords.length > 0;
    if (id === 'scholar') return state.etymCount >= 5;
    return false;
  }

  function checkAch() {
    if (!state.history) return;
    var list = achDone();
    ACH.forEach(function (a) {
      if (list.indexOf(a.id) < 0 && achMet(a.id)) {
        list.push(a.id);
        toast('成就解锁：「' + a.name + '」——' + a.desc);
      }
    });
    achSave(list);
    renderAchCounter();
    renderAchRow();
  }

  function renderAchCounter() {
    var c = $('achCounter');
    if (!c) return;
    c.textContent = '成就 ' + achDone().length + '/' + ACH.length;
  }
  function renderAchRow() {
    var row = $('achRow');
    if (!row) return;
    var list = achDone();
    if (!list.length) {
      row.innerHTML = '<span class="cat">成就：去探索吧——分裂、借词、文字、收藏、创作都在等你。</span>';
      return;
    }
    row.innerHTML =
      '成就：' +
      list
        .map(function (id) {
          var a = ACH.find(function (x) {
            return x.id === id;
          });
          return '<span class="g-item" title="' + (a ? a.desc : '') + '">' + (a ? a.name : id) + '</span>';
        })
        .join('');
  }

  // ---------- 馆藏 ----------
  function loadGallery() {
    try {
      var list = JSON.parse(storage.get('lingua-gallery') || '[]');
      return Array.isArray(list) ? list.filter(validLanguage) : [];
    } catch (e) {
      return [];
    }
  }
  function saveGallery(list) {
    return storage.set('lingua-gallery', JSON.stringify(list.slice(0, 30)));
  }

  function renderGallery() {
    var list = loadGallery();
    var el = $('gallery');
    if (!list.length) {
      el.innerHTML = '<span class="cat">（空）——点击右上角「收藏」保存你的语言</span>';
      return;
    }
    el.innerHTML = '';
    list.forEach(function (item, i) {
      var s = document.createElement('span');
      s.className = 'g-item';
      s.textContent = '「' + item.name + '」·' + item.seed + (item.view?.pin ? ' · 对照' : '');
      s.title = '点击重新打开';
      if (item.opts) {
        var opts = normalizeOpts(item.opts);
        s.title +=
          ' · 词根 ' +
          opts.extraWords.length +
          ' · 音变 ' +
          Math.round(opts.ruleScale * 100) +
          '% · 分裂 ' +
          opts.extraSplits.length;
      }
      s.addEventListener('click', function () {
        state.opts = normalizeOpts(item.opts);
        if (!item.view?.version) state.opts.legacyStart = true;
        evolveLang(item.name, item.seed, false, item.view);
        $('langTitle').scrollIntoView?.({ block: 'center' });
      });
      var del = document.createElement('span');
      del.textContent = ' ×';
      del.style.color = '#a03a2a';
      del.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var l = loadGallery();
        l.splice(i, 1);
        saveGallery(l);
        renderGallery();
      });
      s.appendChild(del);
      el.appendChild(s);
    });
  }

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () {
      t.classList.add('hidden');
    }, 2400);
  }

  // ---------- 交互 ----------
  function renderPresets() {
    var sel = $('presetSel');
    PRESETS.forEach(function (p, i) {
      var o = document.createElement('option');
      o.value = i;
      o.textContent = p.name + ' · ' + p.intro.slice(0, 12) + '…';
      sel.appendChild(o);
    });
  }

  function bind() {
    $('menu').addEventListener('click', (ev) => {
      if (ev.target.tagName === 'BUTTON') $('menu').open = false;
    });
    $('prev').onclick = () => setCursor(state.cursor - 1);
    $('next').onclick = () => setCursor(state.cursor + 1);
    $('focus').onchange = () => follow($('focus').value);
    $('trace').onclick = () => showWordCard(state.focus);
    $('treeCanvas').addEventListener('pointercancel', () => (state.dragging = false));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && state.playing) togglePlay();
    });
    $('presetSel').addEventListener('change', function () {
      var i = +this.value;
      if (this.value === '') return;
      if (isNaN(i) || !PRESETS[i]) return;
      state.opts = { extraWords: [], ruleScale: 1, grammarScale: 1, extraSplits: [] };
      evolveLang(PRESETS[i].name, PRESETS[i].seed);
      toast('已进入「' + PRESETS[i].name + '」：' + PRESETS[i].intro);
      this.value = '';
    });
    $('btnReevolve').addEventListener('click', function () {
      var seed = Math.floor(Math.random() * 1e9).toString(36) + Date.now().toString(36);
      evolveLang(world.generateName(GW.rng.makeRng(seed)), seed);
      toast('新的种子，新的平行世界');
    });
    $('btnRename').addEventListener('click', function () {
      var n = prompt('给这门语言起个新名字：', state.history.name);
      if (n && n.trim()) evolveLang(n.trim(), state.history.seed);
    });
    $('btnShare').addEventListener('click', function () {
      var pageUrl =
        location.protocol === 'file:'
          ? 'https://play.langyousaikyo.top/lingua/'
          : location.origin + location.pathname;
      var url =
        pageUrl +
        '?lang=' +
        encodeURIComponent(state.history.name) +
        '&seed=' +
        encodeURIComponent(state.history.seed);
      var o = state.opts;
      if (
        o.legacyStart ||
        o.extraWords.length ||
        o.ruleScale !== 1 ||
        o.grammarScale !== 1 ||
        o.extraSplits.length
      ) {
        url +=
          '&w=' +
          encodeURIComponent(
            JSON.stringify({
              legacyStart: o.legacyStart,
              extraWords: o.extraWords,
              ruleScale: o.ruleScale,
              grammarScale: o.grammarScale,
              extraSplits: o.extraSplits,
            })
          );
      }
      url += '&view=' + encodeURIComponent(JSON.stringify(bookmark()));
      function manualCopy() {
        prompt('复制当前视图链接', url);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          toast('当前视图链接已复制');
        }, manualCopy);
      } else manualCopy();
    });
    $('btnExport').addEventListener('click', exportLanguage);
    $('btnWiki').addEventListener('click', exportWiki);
    $('btnCard').addEventListener('click', function () {
      var text = languageCard();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          function () {
            toast('语言名片已复制：' + text.slice(0, 40) + '…');
          },
          () => prompt('复制这份语言名片：', text)
        );
      } else {
        prompt('复制这份语言名片：', text);
      }
    });
    $('btnGuide').addEventListener('click', function () {
      $('intro').classList.remove('hidden');
    });
    $('btnIntroOk').addEventListener('click', function () {
      $('intro').classList.add('hidden');
      storage.set('lingua-intro-seen', '1');
    });
    $('achCounter').addEventListener('click', function () {
      showAchPanel();
    });
    $('btnAchClose').addEventListener('click', function () {
      $('achPanel').classList.add('hidden');
    });
    ['intro', 'achPanel', 'detailPanel'].forEach(function (id) {
      $(id).addEventListener('click', function (ev) {
        if (ev.target === $(id)) $(id).classList.add('hidden');
      });
    });
    $('btnSave').addEventListener('click', function () {
      var list = loadGallery();
      var settings = JSON.stringify(state.opts);
      var dup = list.findIndex(function (x) {
        return (
          x.name === state.history.name &&
          x.seed === state.history.seed &&
          JSON.stringify(normalizeOpts(x.opts)) === settings
        );
      });
      if (dup >= 0) list.splice(dup, 1);
      list.unshift({
        name: state.history.name,
        seed: state.history.seed,
        opts: state.opts,
        view: bookmark(),
        at: Date.now(),
      });
      var saved = saveGallery(list);
      renderGallery();
      toast(saved ? '已收藏「' + state.history.name + '」' : '存储不可用，收藏仅在本页有效');
      checkAch();
    });
    $('btnPlay').addEventListener('click', togglePlay);
    $('epochSlider').addEventListener('input', function () {
      setCursor(+this.value);
    });
    $('speedGroup')
      .querySelectorAll('button')
      .forEach(function (b) {
        b.addEventListener('click', function () {
          state.speed = +b.getAttribute('data-s');
          $('speedGroup')
            .querySelectorAll('button')
            .forEach(function (x) {
              x.classList.toggle('active', x === b);
            });
          if (state.playing) {
            togglePlay();
            togglePlay();
          }
        });
      });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        $('intro').classList.add('hidden');
        $('achPanel').classList.add('hidden');
        $('detailPanel').classList.add('hidden');
        $('menu').open = false;
        return;
      }
      if (/INPUT|SELECT|TEXTAREA|BUTTON|SUMMARY/.test(ev.target.tagName)) return;
      if (ev.code === 'Space') {
        ev.preventDefault();
        togglePlay();
      } else if (ev.code === 'ArrowLeft') {
        ev.preventDefault();
        setCursor(state.cursor - (ev.shiftKey ? 10 : 1));
      } else if (ev.code === 'ArrowRight') {
        ev.preventDefault();
        setCursor(state.cursor + (ev.shiftKey ? 10 : 1));
      } else if (ev.key === 'Escape') {
        $('intro').classList.add('hidden');
        $('achPanel').classList.add('hidden');
        $('detailPanel').classList.add('hidden');
      }
    });
    // 语系树：点选 + 拖拽刮擦
    $('treeCanvas').addEventListener('pointerdown', function (ev) {
      var cv = ev.target;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var rect = cv.getBoundingClientRect();
      var hit = treeview.hitTest(cv, state.history, state, ev.clientX - rect.left, ev.clientY - rect.top, dpr);
      if (hit.epoch != null) {
        if (hit.branchId) state.target = hit.branchId;
        setCursor(hit.epoch);
      } else if (hit.branchId) selectBranch(hit.branchId);
      state.dragging = true;
      try {
        cv.setPointerCapture(ev.pointerId);
      } catch (e) {}
    });
    $('treeCanvas').addEventListener('pointermove', function (ev) {
      var cv = ev.target;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var rect = cv.getBoundingClientRect();
      var hit = treeview.hitTest(cv, state.history, state, ev.clientX - rect.left, ev.clientY - rect.top, dpr);
      if (!state.dragging && hit.branchId !== state.hovered) {
        state.hovered = hit.branchId || null;
        renderTree();
      }
      if (state.dragging && hit.epoch != null) setCursor(hit.epoch);
    });
    $('treeCanvas').addEventListener('pointerup', function () {
      state.dragging = false;
    });
    $('treeCanvas').addEventListener('pointerleave', function () {
      if (state.hovered) {
        state.hovered = null;
        renderTree();
      }
    });
    // 空态跳转按钮
    document.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-jump]');
      if (t) setCursor(+t.getAttribute('data-jump'));
    });
    document.querySelectorAll('.tabs button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.tab = btn.getAttribute('data-tab');

        tabs();
        renderTab();
        savePos();
        document.querySelector('.tabwrap').scrollTop = 0;
      });
    });
    // 回到顶部
    var tabwrap = document.querySelector('.tabwrap');
    if (tabwrap) {
      tabwrap.addEventListener('scroll', function () {
        $('btnTop').classList.toggle('hidden', tabwrap.scrollTop < 120);
      });
      $('btnTop').addEventListener('click', function () {
        tabwrap.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
      });
    }
    window.addEventListener('resize', function () {
      if (state.history) {
        renderTree();
        renderLegend();
      }
    });
  }

  function selectBranch(id) {
    const b = findBranch(state.history, id);
    if (!b) return;
    state.target = id;
    setCursor(Math.max(b.bornEpoch, state.cursor));
  }
  function showAchPanel() {
    var list = achDone();
    var html = '';
    ACH.forEach(function (a) {
      var got = list.indexOf(a.id) >= 0;
      html +=
        '<div class="grammar-card" style="' +
        (got ? '' : 'opacity:.55') +
        '"><h4>' +
        (got ? '' : '') +
        ' ' +
        a.name +
        '</h4><p>' +
        a.desc +
        '</p></div>';
    });
    $('achList').innerHTML = html;
    $('achPanel').classList.remove('hidden');
  }

  // ---------- 导出（D4） ----------
  function exportLanguage() {
    var h = state.history;
    var data = {
      name: h.name,
      seed: h.seed,
      totalYears: h.totalEpochs * h.yearsPerEpoch,
      sandbox: h.sandbox,
      branches: h.branches.map(function (b) {
        return {
          id: b.id,
          name: b.name,
          parentId: b.parentId,
          bornYear: b.bornEpoch * h.yearsPerEpoch,
          grammar: world.grammarAt(h, b.id, h.totalEpochs),
          words: world.wordsAt(h, b.id, h.totalEpochs),
        };
      }),
      events: h.events.map(function (e) {
        return { year: e.epoch * h.yearsPerEpoch, type: e.type, name: e.name, detail: e.detail };
      }),
      loans: h.loans,
      writing: h.writing ? h.writing.epoch * h.yearsPerEpoch : null,
    };
    download('lingua-' + h.name + '-' + h.seed + '.json', JSON.stringify(data, null, 2), 'application/json');
    toast('已导出《' + h.name + '》的语言档案');
  }

  function exportWiki() {
    var h = state.history;
    var cv = $('treeCanvas');
    var img = '';
    try {
      img = cv.toDataURL('image/png');
    } catch (e) {}
    var year = h.totalEpochs;
    var branchSections = h.branches
      .map(function (b) {
        var w = world.wordsAt(h, b.id, year);
        var rows = Object.keys(w)
          .sort()
          .map(function (g) {
            return '<tr><td>' + esc(g) + '</td><td>' + esc(w[g].word) + '</td></tr>';
          })
          .join('');
        var g = world.grammarAt(h, b.id, year);
        return (
          '<h3>' +
          esc(b.name) +
          '（公元' +
          b.bornEpoch * h.yearsPerEpoch +
          '年诞生）</h3>' +
          '<p>语法：' +
          esc(JSON.stringify(g)) +
          '</p><table><tr><th>词义</th><th>词形</th></tr>' +
          rows +
          '</table>'
        );
      })
      .join('');
    var chrono = h.events
      .slice()
      .sort(function (a, b) {
        return a.epoch - b.epoch;
      })
      .slice(0, 40)
      .map(function (e) {
        return (
          '<li>公元' + e.epoch * h.yearsPerEpoch + '年 · ' + esc(e.name) + ' — ' + esc(e.detail || '') + '</li>'
        );
      })
      .join('');
    var loans = h.loans
      .map(function (l) {
        return (
          '<li>公元' +
          l.epoch * h.yearsPerEpoch +
          '年 · ' +
          esc(l.note) +
          '：' +
          esc(l.words.join('、')) +
          '</li>'
        );
      })
      .join('');
    var html =
      '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>' +
      esc(h.name) +
      ' · 语言维基</title>' +
      '<style>body{font-family:serif;max-width:820px;margin:0 auto;padding:24px;color:#3a2c1a;background:#f3ead8}table{border-collapse:collapse;width:100%}td,th{border:1px solid #c9b78a;padding:4px 8px}img{max-width:100%}h1{color:#a03a2a}</style></head><body>' +
      '<h1>' +
      esc(h.name) +
      '</h1><p>种子：<code>' +
      esc(h.seed) +
      '</code> · 一千年 · ' +
      h.branches.length +
      ' 个分支</p>' +
      (img ? '<img alt="语系树" src="' + img + '">' : '') +
      '<h2>编年史</h2><ul>' +
      chrono +
      '</ul>' +
      '<h2>借词史</h2><ul>' +
      (loans || '<li>无</li>') +
      '</ul>' +
      '<h2>分支</h2>' +
      branchSections +
      '</body></html>';
    download('lingua-' + h.name + '-wiki.html', html, 'text/html;charset=utf-8');
    toast('已导出《' + h.name + '》维基页');
  }

  function download(name, content, type) {
    var blob = new Blob([content], { type: type });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
  }

  // ---------- 渲染 ----------
  function renderTab() {
    if (state.tab === 'words') renderWords();
    else if (state.tab === 'cognates') renderCognates();
    else if (state.tab === 'grammar') renderGrammar();
    else if (state.tab === 'events') renderEvents();
    else if (state.tab === 'writing') renderWriting();
    else if (state.tab === 'loan') renderLoan();
    else if (state.tab === 'lyrics') renderLyrics();
    else if (state.tab === 'atlas') renderAtlas();
    else renderSandbox();
  }

  // 增量渲染（C3）：时间轴移动时只更新受影响区域

  function renderDynamic() {
    if (!state.history) return;
    specimen();
    renderTree();
    renderLegend();
    renderEraChips();
    renderTab();
  }
  function renderAll() {
    renderHeader();
    renderDynamic();
  }
  // ---------- 启动 ----------
  function savePos() {
    try {
      storage.set(
        'lingua-pos',
        JSON.stringify({
          name: state.history.name,
          seed: state.history.seed,
          ...bookmark(),
          opts: state.opts,
        })
      );
    } catch (e) {}
  }
  function validLanguage(item) {
    return (
      item && typeof item.name === 'string' && (typeof item.seed === 'string' || Number.isFinite(item.seed))
    );
  }
  function loadPos() {
    try {
      var data = JSON.parse(storage.get('lingua-pos') || 'null');
      return validLanguage(data) ? data : null;
    } catch (e) {
      return null;
    }
  }

  function boot() {
    bind();
    renderPresets();
    var p = urlParams();
    if (p.w) {
      // 分享链接里的参数可能被改坏：解析失败或类型不对都不能让页面崩掉
      var parsed = null;
      try {
        parsed = JSON.parse(p.w);
      } catch (e) {
        parsed = null;
      }
      state.opts = normalizeOpts(parsed);
    }
    var saved = !p.lang && !p.seed && !p.w ? loadPos() : null;
    if (saved) state.opts = normalizeOpts(saved.opts);
    var name = p.lang || (saved ? saved.name : PRESETS[0].name);
    var seed = p.seed || (saved ? saved.seed : PRESETS[0].seed);
    var view = saved;
    if (p.view && (p.lang || p.seed)) {
      try {
        view = JSON.parse(p.view);
      } catch (e) {
        view = null;
      }
    }
    if ((saved || p.view || p.lang || p.seed) && !view?.version) state.opts.legacyStart = true;
    evolveLang(name, seed, true, view);
    renderGallery();
    checkAch();
  }

  boot();
})();
