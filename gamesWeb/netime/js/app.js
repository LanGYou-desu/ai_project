/* ============================================================
 * NETIME · 主控制器（浏览器专用）
 * 浏览器外壳 / 年代切换 / 拨号动画 / 工具箱 / 线索档案 / 提示 / 存档
 * ============================================================ */
(function () {
  'use strict';

  var $ = function (id) {
    return document.getElementById(id);
  };

  var E = window.NetEngine,
    P = window.NetPuzzle,
    S = window.Story;

  /* ==================== 工具函数 ==================== */
  /* ---------- 轻量音效（WebAudio，无素材） ---------- */
  var audioCtx = null;
  var muted = false;
  try {
    muted = localStorage.getItem('netime_muted') === '1';
  } catch (e) {
    /* ignore */
  }

  function ensureAudio() {
    if (muted) return null;
    try {
      if (!audioCtx) {
        var Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        audioCtx = new Ctor();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    } catch (e) {
      return null;
    }
  }

  function tone(freq, dur, type, gain, endFreq, delay) {
    var ac = ensureAudio();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.05, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function sfx(kind) {
    if (muted) return;
    if (kind === 'nav') {
      tone(520, 0.06, 'square', 0.018, 700);
    } else if (kind === 'ok' || kind === 'clue') {
      tone(660, 0.1, 'sine', 0.04, 880);
      tone(1040, 0.16, 'sine', 0.035, 1320, 0.08);
    } else if (kind === 'ach') {
      tone(523, 0.12, 'triangle', 0.045);
      tone(659, 0.12, 'triangle', 0.045, 0, 0.1);
      tone(784, 0.24, 'triangle', 0.05, 0, 0.2);
    } else if (kind === 'warn') {
      tone(220, 0.14, 'sawtooth', 0.025, 160);
    } else {
      tone(440, 0.05, 'sine', 0.015);
    }
  }

  function flashSaved(text) {
    var el = $('saveState');
    if (!el) return;
    el.dataset.failed = String(!P.saved);
    el.textContent = P.saved ? text || '已保存' : '未保存';
    el.classList.add('show');
    clearTimeout(flashSaved._t);
    flashSaved._t = setTimeout(function () {
      el.classList.remove('show');
    }, 1600);
  }

  function showToast(msg, type) {
    var wrap = $('toastWrap');
    wrap.innerHTML = '';
    var t = document.createElement('div');
    t.className = 'toast ' + (type || 'info');
    t.innerHTML = E.escapeHtml(msg);
    wrap.appendChild(t);
    sfx(type === 'ok' || type === 'clue' ? type : type || 'info');
    if (!P.saved || type === 'ok' || type === 'clue' || type === 'ach') flashSaved();
    setTimeout(function () {
      t.classList.add('out');
    }, 2700);
    setTimeout(function () {
      if (t.parentNode) t.parentNode.removeChild(t);
    }, 3000);
  }

  function currentEra() {
    return E.state.era;
  }

  // 每个年代的浏览器品牌（标题栏）
  var BRANDS = {
    1995: 'Netscape Navigator 3.0',
    2000: 'Internet Explorer 5.0',
    2005: 'Internet Explorer 6.0',
    2010: 'Internet Explorer 8.0',
    2025: 'NETIME Archive Browser',
  };

  /* ==================== 年代导航 ==================== */

  function renderEraNav() {
    const nav = $('eraNav');
    nav.innerHTML = '';
    for (const era of S.ERAS) {
      const b = document.createElement('button'),
        active = era.id === currentEra();
      const solved = era.id === '2025' ? P.state.passwordUnlocked : P.isEraSolved(era.id);
      const lock = !P.isEraUnlocked(era.id);
      b.className = 'era-btn' + (active ? ' active' : '') + (solved ? ' solved' : '') + (lock ? ' locked' : '');
      b.dataset.era = era.id;
      b.innerHTML = '<b>' + era.id + '</b><span>' + (solved ? '✓ ' : '') + era.label + '</span>';
      b.title = lock ? '待解锁' : era.tagline;
      b.onclick = () => {
        if (era.id === currentEra()) go(era.home);
        else switchEra(era.id);
      };
      nav.appendChild(b);
    }
  }
  let shownEra;
  function updateCase() {
    const era = currentEra(),
      c = P.CASES[era],
      page = E.current(),
      st = P.state;
    if (shownEra !== era) {
      shownEra = era;
      for (const id of ['keyInput', 'toolInput', 'searchBox']) $(id).value = '';
      $('toolOutput').textContent = '';
      $('sampleLabel').textContent = '从网页提取片段，或手动输入原文';
      $('follow').hidden = true;
      $('toolSelect').value = '';
      $('searchBox').disabled = $('btnSearch').disabled = era === '2025';
      $('searchBox').placeholder = era === '2025' ? '档案馆离线' : '搜索本年代…';
    }
    const steps = P.steps(era),
      next = steps.find((x) => !x.done);
    const solved = era === '2025' ? st.passwordUnlocked : P.isEraSolved(era);
    $('tasks').innerHTML = '';
    steps.forEach((step, i) => {
      const b = document.createElement('button');
      b.innerHTML = '<i>' + (step.done ? '✓' : String(i + 1).padStart(2, '0')) + '</i>' + step.label;
      b.className = step.done ? 'done' : step === next ? 'now' : '';
      b.disabled = !step.done || !step.page;
      b.onclick = () => {
        go(step.page);
        closeDrawers();
      };
      $('tasks').appendChild(b);
    });
    $('track').textContent = era + ' / ' + steps.filter((x) => x.done).length + ' · ' + steps.length;
    const canSample = page?.id === c.page && !!c.tool;
    $('pick').hidden = !canSample;
    $('pick').textContent = c.source ? '检查源码' : '提取' + c.name;
    $('lead').textContent = next?.label || '本年代调查完成';
    if (era !== '2025' && solved && !next) $('lead').textContent = '调查完成 · 可在上方切换年代';
    if (era === '2025' && st.passwordUnlocked && st.replies.length) {
      $('lead').textContent = '回信已归档，可回到 1995 年留言板查收';
      $('pick').hidden = false;
      $('pick').textContent = '查收回信';
    }
    $('keyHint').textContent = solved
      ? era === '2025'
        ? '信号已接收'
        : '已确认密钥「' + S.KEYS[era].char + '」'
      : $('lead').textContent;
    $('keyInput').disabled = solved;
    $('keyInput').placeholder = era === '2025' ? '四字口令' : '输入时间密钥';
    $('btnKey').disabled = solved;
    const used = st.hintsUsed[era] || 0;
    $('hintText').innerHTML = S.HINTS[era]
      .slice(0, used)
      .map((x, i) => '<p>0' + (i + 1) + '　' + x + '</p>')
      .join('');
    $('btnHint').disabled = used >= S.HINTS[era].length;
    $('btnHint').textContent = '查看提示　' + used + ' / ' + S.HINTS[era].length;
    refreshKeyProgress();
    renderEraNav();
    refreshAch();
  }
  function openReader() {
    document.querySelector('[data-tab="tools"]')?.click();
    document.body?.classList.add('right-open');
    $('right').scrollTop = 0;
  }
  function sample() {
    const era = currentEra(),
      c = P.CASES[era];
    if (E.current()?.id !== c.page || !c.tool) return;
    if (c.source && !P.state.sourceViewed.includes(c.page)) return;
    $('viewSourceOverlay').classList.add('hidden');
    $('sampleLabel').textContent = era + ' · ' + c.name + '　请选择分析方法';
    $('toolInput').value = P.specimen(era);
    $('toolOutput').textContent = '';
    $('follow').hidden = true;
    $('toolSelect').value = '';
    openReader();
    $('toolSelect').focus();
  }
  function follow(era) {
    const b = $('follow');
    b.hidden = false;
    if (era === '1995') {
      b.textContent = '核对第一枚密钥';
      b.onclick = () => {
        $('keyInput').focus();
        $('keyHint').textContent = 'WANG 是电台名称中哪个字的拼音？';
      };
    } else if (era === '2000') {
      b.textContent = '访问实验室的 radio.html';
      b.onclick = () => {
        closeDrawers();
        go('e2000_lab_radio');
      };
    } else if (era === '2005') {
      b.textContent = '查看博客评论';
      b.onclick = () => {
        closeDrawers();
        go('e2005_blog');
        $('page').querySelector('table')?.scrollIntoView({ block: 'center' });
      };
    } else if (era === '2010') {
      b.textContent = '用此账号搜索';
      b.onclick = () => {
        closeDrawers();
        $('searchBox').value = $('toolOutput').textContent.trim();
        doSearch();
      };
    }
  }
  function readSource() {
    const ov = $('viewSourceOverlay'),
      page = E.current();
    if (!ov.classList.contains('hidden')) return ov.classList.add('hidden');
    if (!page) return showToast('没有可以查看的源码', 'warn');
    const c = P.CASES[currentEra()];
    $('sourceTitle').textContent = page.url;
    $('sourceCode').textContent =
      page.id === 'e2005_blog' && !P.state.analyzed.includes('2005') && !P.isEraSolved('2005')
        ? page.html.replace(/<table[\s\S]*?<\/table>/i, '<!-- 评论区尚未恢复 -->')
        : page.html;
    $('sourceCode').scrollTop = 0;
    $('pickSource').hidden = !c.source || page.id !== c.page;
    if (!P.state.sourceViewed.includes(page.id)) {
      P.state.sourceViewed.push(page.id);
      P.save();
    }
    P.award('source');
    updateCase();
    ov.classList.remove('hidden');
  }
  function switchEra(era) {
    if (!P.isEraUnlocked(era)) {
      showToast('🔒 ' + era + ' 年的网络还没有解锁，先找到对应年代的时间密钥。', 'warn');
      var lockedBtn = document.querySelector('.era-btn.locked[data-era="' + era + '"]');
      if (lockedBtn) {
        lockedBtn.classList.add('shake');
        setTimeout(function () {
          lockedBtn.classList.remove('shake');
        }, 600);
      }
      return;
    }
    if (era === currentEra()) return;
    var res = E.switchEra(era);
    renderEraNav();
    $('statusBar').textContent = '正在穿越时间…… ' + era + ' 年';
    loadPage(res.page, res.query, true);
  }

  /* ==================== 页面加载与渲染 ==================== */
  function loadPage(page, query, isEraSwitch) {
    if (!page) return;
    loadingToken++;
    $('loadingOverlay').classList.add('hidden');
    $('viewSourceOverlay').classList.add('hidden');
    var era = page.era || currentEra();
    var eraDef = S.ERAS.filter(function (e) {
      return e.id === era;
    })[0];
    // 只有「进入拨号年代」时才播拨号动画；年代内翻页 / 非拨号年代一律秒开
    if (isEraSwitch && eraDef && eraDef.dialup) {
      showLoading(['正在拨号连接……', '调制解调器握手……', '已连接 52.8 Kbps，正在下载页面……'], function () {
        renderPage(page, query, true);
      });
    } else {
      renderPage(page, query, false);
    }
  }

  function renderPage(page, query, isEraSwitch) {
    var era = page.era || currentEra();
    if (E.state.era !== era) {
      E.state.era = era;
      renderEraNav();
    }

    // 浏览器外壳
    $('browser').className = 'browser era-' + era;
    if (isEraSwitch) {
      var browserEl = $('browser');
      browserEl.classList.remove('era-switch');
      void browserEl.offsetWidth;
      browserEl.classList.add('era-switch');
    }
    var brandEl = $('browserBrand');
    if (brandEl) brandEl.textContent = BRANDS[era] || 'NETIME';
    var tabEl = $('tabTitle');
    if (tabEl) tabEl.textContent = page.title;
    $('pageTitle').textContent = page.title;
    const location = page.url + (query ? '?q=' + encodeURIComponent(query) : '');
    $('urlBar').value = location;
    P.state.lastPage = location.slice(0, 2048);
    P.save();
    document.title = page.title + ' - NETIME';

    // 页面内容
    var pageEl = $('page');
    pageEl.className = 'page page-' + era;
    pageEl.innerHTML = page.html;
    if (page.id === 'e1995_guestbook' && P.state.replies.length) {
      const post = document.createElement('section');
      post.className = 'echo';
      post.innerHTML =
        '<b>收到来自未来的回信</b>' + P.state.replies.map((x) => '<p>' + E.escapeHtml(x) + '</p>').join('');
      pageEl.prepend(post);
    }
    if (page.id === 'e2025_final') pageEl.querySelector('textarea')?.setAttribute('maxlength', '500');
    if (era === '2005' && page.id === 'e2005_blog' && !P.state.analyzed.includes(era) && !P.isEraSolved(era)) {
      const table = pageEl.querySelector('table');
      if (table) {
        table.hidden = true;
        const msg = document.createElement('p');
        msg.textContent = '评论数据尚未恢复，请提取并分析博客正文。';
        table.before(msg);
      }
    }
    pageEl.scrollTop = 0;

    // 已解锁的信号页：直接展示信号内容，而不是锁表单
    if (page.id === 'e2025_signal' && P.state.passwordUnlocked) {
      var finPage = window.NetSites && window.NetSites.SITES['e2025_final'];
      if (finPage) {
        pageEl.innerHTML = finPage.html;
        $('pageTitle').textContent = $('tabTitle').textContent = finPage.title;
        pageEl.querySelector('textarea')?.setAttribute('maxlength', '500');
      }
    }
    // 档案馆导航里的「已锁定」字样随解锁状态更新
    if (page.id === 'e2025_archive' && P.state.passwordUnlocked) {
      pageEl.innerHTML = pageEl.innerHTML.replace('信号（已锁定）', '信号（已解锁）');
    }

    // 搜索页注入结果
    if (page.isSearch) {
      var box = document.getElementById('search-results');
      if (box) box.innerHTML = E.resultsHtml(era, query);
    }

    // 状态栏
    $('statusBar').textContent = '完成 · ' + (page.url || '') + ' · ' + era + ' 年';

    // 首次访问
    var isNewVisit = P.visit(page.id);
    if (isNewVisit) {
      var clue = P.addClue(page);
      if (clue) {
        refreshClues();
        showToast('📌 新线索已收入案件档案：' + clue.title, 'clue');
      }
    }

    // 更新各面板
    refreshNavButtons();
    updateCase();
    if (page.isSearch) $('searchBox').value = query || '';

    // 信号页聚焦
    if (page.id === 'e2025_signal') {
      var pw = document.getElementById('pw-input');
      if (pw)
        setTimeout(function () {
          pw.focus();
        }, 300);
    }
  }

  function refreshNavButtons() {
    $('btnBack').disabled = !E.canBack();
    $('btnFwd').disabled = !E.canForward();
  }

  var loadingToken = 0;

  function showLoading(steps, done) {
    var ov = $('loadingOverlay');
    var txt = $('loadingText');
    var token = ++loadingToken; // 快速连点年代时，旧的拨号动画不得再结束遮罩
    ov.classList.remove('hidden');
    txt.innerHTML = '';
    var fast = window.__NETIME_FAST === true; // 测试快速模式
    var finished = false;
    function finish() {
      if (finished || token !== loadingToken) return;
      finished = true;
      ov.classList.add('hidden');
      done();
    }
    var i = 0;
    (function next() {
      if (finished || token !== loadingToken) return;
      if (i >= steps.length) {
        setTimeout(finish, fast ? 10 : 300);
        return;
      }
      txt.innerHTML = '<div>' + steps[i] + '</div>' + txt.innerHTML;
      i++;
      setTimeout(next, fast ? 5 : 220 + Math.random() * 140); // 每步约 0.22~0.36s
    })();
    // 跳过：点「跳过」按钮，或点对话框外的空白处
    var skip = $('loadingSkip');
    if (skip) skip.onclick = finish;
    ov.onclick = function (e) {
      if (e.target === ov) finish();
    };
  }

  /* ==================== 导航 ==================== */
  function go(input) {
    // 先探测目标页面属于哪个年代：未解锁的年代不允许通过手输网址进入（否则可跳过全部谜题）
    var probe = E.resolve(input);
    if (probe.page && !P.isEraUnlocked(probe.page.era)) {
      showToast('🔒 ' + probe.page.era + ' 年的网络还没有解锁，先按时间顺序找回时间密钥。', 'warn');
      $('statusBar').textContent = '无法访问 ' + probe.page.era + ' 年 · 该年代尚未解锁';
      return;
    }
    if (probe.page?.id === 'e2025_final' && !P.state.passwordUnlocked) {
      showToast('请先在信号页输入口令。', 'warn');
      return;
    }
    var res = E.navigate(input);
    if (res.notFound) {
      loadingToken++;
      $('loadingOverlay').classList.add('hidden');
      $('viewSourceOverlay').classList.add('hidden');
      updateCase();
      $('pageTitle').textContent = $('tabTitle').textContent = '404';
      $('urlBar').value = input;
      $('browser').className = 'browser era-' + currentEra();
      $('page').className = 'page page-' + currentEra();
      $('page').innerHTML = E.notFoundHtml(currentEra(), res.url);
      $('statusBar').textContent = '无法显示该网页';
      refreshNavButtons();
      return;
    }
    loadPage(res.page, res.query, false);
  }

  function doSearch() {
    var q = $('searchBox').value.trim();
    if (!q) {
      showToast('请输入要搜索的关键词。', 'warn');
      return;
    }
    var sp = E.eraSearchPage(currentEra());
    if (!sp) {
      showToast(currentEra() + ' 年档案馆不支持搜索。', 'warn');
      return;
    }
    go(sp.url + '?q=' + encodeURIComponent(q));
  }

  /* ==================== 解码工具箱 ==================== */
  var TOOL_NAMES = {
    rot13: 'ROT13 解码/编码',
    b64enc: 'Base64 编码',
    b64dec: 'Base64 解码',
    morseEnc: '摩斯 编码',
    morseDec: '摩斯 解码',
    acrostic: '藏头检测',
    freq: '字符统计',
  };

  function applyTool(name, input) {
    var T = window.NETools || window.NetTools;
    switch (name) {
      case 'rot13':
        return T.rot13(input);
      case 'b64enc':
        return T.b64encodeUtf8(input);
      case 'b64dec':
        return T.b64decodeUtf8(input);
      case 'morseEnc':
        return T.morseEncode(input);
      case 'morseDec':
        return T.morseDecode(input);
      case 'acrostic': {
        var firsts = T.firstCharsOfLines(input);
        return '每段首字连读：' + firsts + '\n\n（共 ' + firsts.length + ' 段）';
      }
      case 'freq': {
        var freq = T.charFreq(input);
        if (!freq.length) return '（没有可统计的字符）';
        return freq
          .slice(0, 20)
          .map(function (f) {
            return f.char + ' : ' + f.count;
          })
          .join('\n');
      }
      default:
        return '';
    }
  }

  function bindTools() {
    const sel = $('toolSelect');
    sel.innerHTML =
      '<option value="">选择分析方法</option>' +
      Object.keys(TOOL_NAMES)
        .map((k) => '<option value="' + k + '">' + TOOL_NAMES[k] + '</option>')
        .join('');
    const clear = () => {
      $('toolOutput').textContent = '';
      $('follow').hidden = true;
    };
    sel.onchange = clear;
    $('toolInput').oninput = clear;
    $('btnDecode').onclick = () => {
      clear();
      const era = currentEra(),
        raw = $('toolInput').value;
      if (!raw.trim() || !sel.value) return showToast('请填入片段并选择分析方法', 'warn');
      let result;
      try {
        result = applyTool(sel.value, raw);
      } catch (err) {
        $('toolOutput').textContent = '无法读取 · ' + err.message;
        return;
      }
      $('toolOutput').textContent = result;
      if (P.analyze(era, sel.value, raw)) {
        $('tape').classList.add('playing');
        setTimeout(() => $('tape').classList.remove('playing'), 2100);
        $('sampleLabel').textContent = '✓ 已核对原文 · ' + P.CASES[era].name;
        if (era === '2005' && E.current()?.id === 'e2005_blog') renderPage(E.current(), null, false);
        else updateCase();
        follow(era);
        sfx('clue');
      } else if (raw.trim() === P.specimen(era)) $('sampleLabel').textContent = '尚未匹配，请尝试另一种方法';
    };
    $('pickSource').onclick = sample;
    $('pick').onclick = () => {
      if (currentEra() === '2025') return go('e1995_guestbook');
      if (P.CASES[currentEra()].source) return readSource();
      sample();
    };
  }
  function refreshKeyProgress() {
    var wrap = $('keyProgress');
    wrap.innerHTML = '';
    Object.keys(S.KEYS)
      .sort(function (a, b) {
        return S.KEYS[a].index - S.KEYS[b].index;
      })
      .forEach(function (era) {
        var found = P.isEraSolved(era);
        var el = document.createElement('span');
        el.className = 'kp' + (found ? ' found' : '');
        el.textContent = found ? S.KEYS[era].char : '？';
        el.title = (found ? '已找到' : '未找到') + '第 ' + S.KEYS[era].index + ' 枚密钥（' + era + ' 年）';
        wrap.appendChild(el);
      });
    var pw = document.createElement('span');
    pw.className = 'kp pw' + (P.state.passwordUnlocked ? ' found' : '');
    pw.textContent = P.state.passwordUnlocked ? '✓' : '锁';
    pw.title = P.state.passwordUnlocked ? '信号已解锁' : '2025 年档案馆的锁';
    wrap.appendChild(pw);
  }

  function submitKey(value) {
    const era = currentEra();
    const res = P.confirmEvidence(era, typeof value === 'string' ? value : $('keyInput').value);
    if (!res.ok) {
      showToast(res.message, 'warn');
      const msg = document.getElementById('lock-msg');
      if (msg) msg.textContent = res.message;
      return;
    }
    closeDrawers();
    showToast(res.message, 'ok');
    $('keyInput').value = '';
    if (res.next) switchEra(res.next);
    else go('e2025_final');
    updateCase();
  }
  function showHint() {
    P.useHint(currentEra());
    updateCase();
  }

  const pinned = new Set();
  let archiveSearch = '';
  function refreshClues() {
    var list = $('clueList');
    list.innerHTML = '';
    var clues = P.state.clues.slice().reverse();
    var cntEl = $('clueCount');
    if (cntEl) cntEl.textContent = clues.length;
    if (!clues.length) {
      list.innerHTML = '<div class="empty">还没有线索。浏览网页时，重要发现会自动记录在这里。</div>';
      return;
    }
    const input = document.createElement('input');
    input.type = 'search';
    input.placeholder = '按年代、标题、原文检索';
    input.value = archiveSearch;
    input.setAttribute?.('aria-label', '检索证据');
    input.style.cssText = 'width:100%;padding:8px;background:#101923;border:1px solid #526476;color:#dbe9ef';
    const filter = () => {
      archiveSearch = input.value.trim().toLowerCase();
      list
        .querySelectorAll?.('.clue-item')
        .forEach(
          (el) => (el.style.display = el.textContent.toLowerCase().includes(archiveSearch) ? '' : 'none')
        );
    };
    input.oninput = filter;
    list.appendChild(input);
    if (pinned.size) {
      const compare = document.createElement('div');
      compare.style.cssText =
        'border-left:2px solid #f4c079;padding:10px;margin:10px 0;white-space:pre-wrap;line-height:1.75;color:#f5d8a5';
      const parts = clues
        .filter((c) => pinned.has(c.id))
        .sort((a, b) => String(a.era).localeCompare(String(b.era)));
      compare.textContent = parts.map((c) => c.era + '  /  ' + c.title + '\\n' + c.text).join('\\n↓\\n');
      const timeline = compare.textContent;
      // Only index discovered excerpts. Hidden pages must never leak clues.
      const hits = new Map();
      for (const c of parts) {
        const words = new Set(
          (c.title + ' ' + c.text).toLowerCase().match(/[a-z0-9_]{3,}|[\u4e00-\u9fff]{2,}/g) || []
        );
        const terms = new Set();
        for (const w of words) {
          if (/^[a-z0-9_]/.test(w)) terms.add(w);
          else
            for (let n = 2; n <= Math.min(6, w.length); n++)
              for (let i = 0; i <= w.length - n; i++) terms.add(w.slice(i, i + n));
        }
        for (const word of terms) hits.set(word, (hits.get(word) || 0) + 1);
      }
      const matches = [...hits.keys()]
        .filter((w) => hits.get(w) > 1)
        .sort((a, b) => hits.get(b) - hits.get(a) || b.length - a.length);
      const shown = [];
      for (const word of matches) {
        if (shown.some((x) => x.includes(word))) continue;
        shown.push(word);
        const term = document.createElement('button');
        term.textContent = word + ' ×' + hits.get(word);
        term.onclick = () => {
          input.value = word;
          filter();
        };
        compare.appendChild(term);
        if (shown.length >= 6) break;
      }
      const save = document.createElement('button');
      save.textContent = '将时间线写入笔记';
      save.onclick = () => {
        P.addNote(timeline + (shown.length ? '\n共同线索 · ' + shown.join(' / ') : ''));
        refreshNotes();
        reportSave('时间线已归档');
      };
      compare.append(document.createElement('br'), save);
      list.appendChild(compare);
    }
    clues.forEach(function (c) {
      var item = document.createElement('div');
      item.className = 'clue-item';
      item.innerHTML =
        '<div class="clue-head"><span class="era-badge">' +
        E.escapeHtml(c.era) +
        '</span> ' +
        E.escapeHtml(c.title) +
        ' <span class="clue-time">' +
        E.escapeHtml(c.time) +
        '</span></div>' +
        '<div class="clue-text">' +
        E.escapeHtml(c.text) +
        '</div>';
      const pin = document.createElement('button');
      pin.textContent = pinned.has(c.id) ? '移出时间线' : '加入时间线';
      pin.onclick = () => {
        if (pinned.has(c.id)) pinned.delete(c.id);
        else pinned.add(c.id);
        P.state.pins = [...pinned];
        P.save();
        refreshClues();
      };
      item.appendChild(pin);
      const origin = window.NetSites?.SITES[c.pageId];
      if (origin?.url) {
        const open = document.createElement('button');
        open.textContent = '回看原页';
        open.onclick = () => {
          go(origin.url);
          closeDrawers();
        };
        item.appendChild(open);
      }
      list.appendChild(item);
    });
    filter();
  }

  /* ==================== 笔记 ==================== */
  let deletedNote = null;
  function noteStatus(text) {
    if (!P.saved) flashSaved();
    $('noteStatus').dataset.failed = String(!P.saved);
    $('noteStatus').textContent = P.saved ? text : '仅本页保留，写入失败';
  }
  function reportSave(text) {
    noteStatus('');
    showToast(P.saved ? text : '浏览器写入失败，请在离开前复制笔记。', P.saved ? 'ok' : 'warn');
  }
  function refreshNotes() {
    const term = $('noteSearch').value.trim().toLowerCase();
    let count = 0;
    var list = $('noteList');
    list.innerHTML = '';
    P.state.notes
      .slice()
      .reverse()
      .forEach(function (n, rev) {
        const source = n.page && E.resolve(n.page).page;
        const label = source ? source.era + ' · ' + source.title : '';
        if (term && ![n.text, n.page, label].join(' ').toLowerCase().includes(term)) return;
        count++;
        var idx = P.state.notes.length - 1 - rev;
        var item = document.createElement('div');
        item.className = 'note-item';
        item.innerHTML =
          '<div class="note-text">' +
          E.escapeHtml(n.text) +
          '</div>' +
          '<div class="note-foot"><span>' +
          E.escapeHtml(n.time) +
          (source ? ' <button data-revisit="' + idx + '">' + E.escapeHtml(label) + ' ↗</button>' : '') +
          '</span> <button data-idx="' +
          idx +
          '" class="note-del">删除</button></div>';
        list.appendChild(item);
      });
    $('noteCount').textContent = count + ' / ' + P.state.notes.length;
    if (!count)
      list.innerHTML =
        '<p class="dim">' + (term ? '没有找到相关笔记。' : '保存第一条笔记，随时返回线索页。') + '</p>';
    list.querySelectorAll('[data-revisit]').forEach(function (btn) {
      btn.onclick = function () {
        var note = P.state.notes[Number(btn.dataset.revisit)];
        if (note && note.page) {
          go(note.page);
          closeDrawers();
        }
      };
    });
    list.querySelectorAll('.note-del').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const idx = Number(btn.dataset.idx);
        deletedNote = { idx, note: P.state.notes[idx] };
        P.removeNote(idx);
        $('noteUndo').hidden = false;
        noteStatus('');
        refreshNotes();
      });
    });
  }

  /* ==================== 成就 ==================== */
  function refreshAch() {
    var list = $('achList');
    list.innerHTML = '';
    var earned = 0;
    S.ACHIEVEMENTS.forEach(function (a) {
      var has = P.hasAchievement(a.id);
      if (has) earned++;
      var el = document.createElement('div');
      el.className = 'ach-item' + (has ? ' earned' : '');
      el.innerHTML =
        '<span class="ach-icon">' +
        (has ? '✓' : '○') +
        '</span><span class="ach-name">' +
        (has ? a.name : '未发现') +
        '</span>' +
        '<span class="ach-desc">' +
        (has ? a.desc : '尚未解锁') +
        '</span>';
      list.appendChild(el);
    });
    var badge = $('achBadge');
    if (badge) badge.textContent = earned > 0 ? ' (' + earned + '/' + S.ACHIEVEMENTS.length + ')' : '';
  }

  /* ==================== 弹窗 ==================== */
  function showModal(id) {
    $(id).classList.remove('hidden');
  }
  function hideModal(id) {
    $(id).classList.add('hidden');
  }

  function buildHelp() {
    return '<h2>接收手册</h2><p>按年代重走顾言留下的网页。左侧档案列出调查步骤，已找到的证据可以点回原页。</p><p>1995 年从东方资讯台的夜猫子 BBS 开始。打开告别帖，顺着链接进顾言的主页。遇到可取样的页面时，网页下方会出现提取按钮。</p><p>选择合适的方法分析原文，按结果继续调查。找到本年代的单字后，在收听记录中验证。遇到困难时，可逐条展开提示。</p><p>所有内容在本地模拟，笔记、回信与进度保存在这台设备的浏览器中。切换年代使用顶部调谐刻度。</p><p>快捷键　/ 搜索　? 帮助　Esc 收起　Alt + 左右键 浏览历史</p>';
  }
  function closeDrawers() {
    document.body?.classList.remove('left-open', 'right-open');
  }

  function bindDrawers() {
    var leftBtn = $('btnLeftDrawer');
    var rightBtn = $('btnRightDrawer');
    var overlay = $('drawerOverlay');
    if (!leftBtn || !rightBtn) return;
    leftBtn.addEventListener('click', function () {
      document.body.classList.toggle('left-open');
      document.body.classList.remove('right-open');
    });
    rightBtn.addEventListener('click', function () {
      document.body.classList.toggle('right-open');
      document.body.classList.remove('left-open');
    });
    if (overlay) overlay.addEventListener('click', closeDrawers);
    // 给两个侧栏加移动端收起按钮
    ['left', 'right'].forEach(function (id) {
      var aside = $(id);
      if (!aside) return;
      var b = document.createElement('button');
      b.className = 'drawer-close';
      b.type = 'button';
      b.textContent = '✕ 收起面板';
      b.addEventListener('click', closeDrawers);
      if (typeof aside.insertBefore === 'function') aside.insertBefore(b, aside.firstChild);
      else if (typeof aside.appendChild === 'function') aside.appendChild(b);
    });
  }

  function bindShortcuts() {
    document.addEventListener('keydown', function (e) {
      var tag = ((e.target && e.target.tagName) || '').toLowerCase();
      if (!$('introModal').classList.contains('hidden') && $('helpModal').classList.contains('hidden')) return;
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select';
      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        $('btnBack').click();
        return;
      }
      if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        $('btnFwd').click();
        return;
      }
      if (e.key === 'Escape') {
        closeDrawers();
        hideModal('helpModal');
        $('viewSourceOverlay').classList.add('hidden');
        return;
      }
      if (typing) return;
      if (e.key === '/') {
        e.preventDefault();
        var sb = $('searchBox');
        if (sb) sb.focus();
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        $('helpBody').innerHTML = buildHelp();
        showModal('helpModal');
        return;
      }
      if ((e.key === 's' || e.key === 'S') && !$('loadingOverlay').classList.contains('hidden')) {
        var skip = $('loadingSkip');
        if (skip) skip.click();
      }
    });
  }

  /* ==================== 初始化 ==================== */
  function init() {
    P.init();
    for (const id of P.state.pins) pinned.add(id);
    bindDrawers();
    bindShortcuts();
    renderEraNav();
    bindTools();
    refreshClues();
    refreshNotes();
    refreshAch();
    refreshKeyProgress();

    // 导航按钮
    $('btnGo').addEventListener('click', function () {
      go($('urlBar').value);
    });
    $('urlBar').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') go($('urlBar').value);
    });
    $('btnBack').addEventListener('click', function () {
      var p = E.back();
      if (p) loadPage(p, E.state.currentQuery, false);
    });
    $('btnFwd').addEventListener('click', function () {
      var p = E.forward();
      if (p) loadPage(p, E.state.currentQuery, false);
    });
    $('btnHome').addEventListener('click', function () {
      var h = E.eraHome(currentEra());
      if (h) go(h);
    });
    $('btnSource').addEventListener('click', readSource);
    $('btnSearch').addEventListener('click', doSearch);
    $('searchBox').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') doSearch();
    });

    // 右侧标签页切换
    document.querySelectorAll('.tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var name = btn.getAttribute('data-tab');
        document.querySelectorAll('.tab').forEach(function (b) {
          b.classList.remove('active');
        });
        document.querySelectorAll('.tab-pane').forEach(function (p) {
          p.classList.remove('active');
        });
        btn.classList.add('active');
        var pane = document.getElementById('tab-' + name);
        if (pane) pane.classList.add('active');
      });
    });

    // 密钥 / 提示 / 笔记 / 存档
    $('btnKey').addEventListener('click', submitKey);
    $('keyInput').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') submitKey();
    });
    $('btnHint').addEventListener('click', showHint);
    const notes = $('notesInput');
    notes.value = P.state.noteDraft;
    notes.addEventListener('input', function () {
      P.state.noteDraft = notes.value;
      P.save();
      noteStatus(notes.value ? '草稿已存' : '');
    });
    notes.addEventListener('keydown', function (e) {
      if (!e.isComposing && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        $('btnNote').click();
      }
    });
    $('noteSearch').addEventListener('input', refreshNotes);
    $('noteUndo').addEventListener('click', function () {
      if (!deletedNote) return;
      P.state.notes.splice(deletedNote.idx, 0, deletedNote.note);
      deletedNote = null;
      this.hidden = true;
      P.save();
      refreshNotes();
      noteStatus('');
    });
    $('btnNote').addEventListener('click', function () {
      if (!notes.value.trim()) {
        showToast('写点什么再保存吧。', 'warn');
        return;
      }
      P.state.noteDraft = '';
      P.addNote(notes.value, E.state.currentId ? P.state.lastPage : null);
      notes.value = '';
      $('noteSearch').value = '';
      refreshNotes();
      reportSave('笔记已保存');
    });
    $('btnSave').addEventListener('click', function () {
      P.save();
      reportSave('进度已保存');
    });
    var soundBtn = $('btnSound');
    if (soundBtn) {
      soundBtn.textContent = muted ? '静音' : '音效';
      if (soundBtn.setAttribute) soundBtn.setAttribute('aria-pressed', muted ? 'false' : 'true');
      soundBtn.addEventListener('click', function () {
        muted = !muted;
        try {
          localStorage.setItem('netime_muted', muted ? '1' : '0');
        } catch (e) {
          /* ignore */
        }
        soundBtn.textContent = muted ? '静音' : '音效';
        if (soundBtn.setAttribute) soundBtn.setAttribute('aria-pressed', muted ? 'false' : 'true');
        if (!muted) sfx('ok');
        showToast(muted ? '🔇 音效已关闭' : '🔊 音效已开启', 'info');
      });
    }
    document.addEventListener('pointerdown', ensureAudio, { once: true });
    $('btnReset').addEventListener('click', function () {
      if (window.confirm('确定要重置全部进度吗？线索、密钥、成就都会被清空。')) {
        P.reset();
        window.location.reload();
      }
    });
    $('btnHelp').addEventListener('click', function () {
      $('helpBody').innerHTML = buildHelp();
      showModal('helpModal');
    });
    $('helpClose').addEventListener('click', function () {
      hideModal('helpModal');
    });
    $('introStart').addEventListener('click', function () {
      hideModal('introModal');
      $('layout').inert = false;
      $('topbar').inert = false;
      $('eraNav').inert = false;
      if (P.award('start')) {
        refreshAch();
        showToast('📻 信号接入', 'ach');
      }
    });

    // 页面内事件委托（链接 / 表单）
    $('page').addEventListener('click', function (ev) {
      var a = ev.target.closest ? ev.target.closest('a') : null;
      if (a) {
        var href = a.getAttribute('href') || '';
        if (href === 'javascript:void(0)') {
          var act = a.getAttribute('data-netime');
          if (act === 'home') {
            var h = E.eraHome(currentEra());
            if (h) go(h);
          }
          return;
        }
        ev.preventDefault();
        go(href);
      }
    });

    $('page').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const form = ev.target;
      const act = form.getAttribute('data-netime');
      if (act === 'unlock') return submitKey(form.querySelector('input').value);
      if (act === 'reply') {
        const el = form.querySelector('textarea');
        if (!P.reply(el.value)) return showToast('请写下 1 到 500 个字', 'warn');
        el.value = '';
        updateCase();
        reportSave('回信已送达 1995 年留言板');
      }
    });
    // 查看源代码关闭
    $('sourceClose').addEventListener('click', function () {
      $('viewSourceOverlay').classList.add('hidden');
    });
    $('viewSourceOverlay').addEventListener('click', function (ev) {
      if (ev.target === this) this.classList.add('hidden');
    });
    $('letter').onclick = () => {
      $('helpBody').innerHTML =
        '<h2>未署名的来信</h2>' +
        S.INTRO.filter(Boolean)
          .map((x) => '<p>' + x + '</p>')
          .join('');
      showModal('helpModal');
    };
    if (!P.hasAchievement('start')) {
      $('layout').inert = true;
      $('topbar').inert = true;
      $('eraNav').inert = true;
      showModal('introModal');
    } else hideModal('introModal');
    const resume = E.resolve(P.state.lastPage).page;
    const allowed =
      resume &&
      P.state.visitedPages.includes(resume.id) &&
      P.isEraUnlocked(resume.era) &&
      (resume.id !== 'e2025_final' || P.state.passwordUnlocked);
    var res = allowed ? E.navigate(P.state.lastPage) : E.switchEra('1995');
    E.state.era = res.page.era;
    renderEraNav();
    updateCase();
    loadPage(res.page, res.query, !allowed);

    // 自动保存
    window.addEventListener('beforeunload', function () {
      P.save();
    });

    // 供测试/调试使用的钩子
    window.NETimeApp = { go: go, switchEra: switchEra };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
