/* ============================================================
 * NETIME · 主控制器（浏览器专用）
 * 浏览器外壳 / 年代切换 / 拨号动画 / 工具箱 / 线索档案 / 提示 / 存档
 * ============================================================ */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  var E = window.NetEngine, P = window.NetPuzzle, S = window.Story;

  /* ==================== 工具函数 ==================== */
  /* ---------- 轻量音效（WebAudio，无素材） ---------- */
  var audioCtx = null;
  var muted = false;
  try { muted = localStorage.getItem('netime_muted') === '1'; } catch (e) { /* ignore */ }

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
    } catch (e) { return null; }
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
    if (kind === 'nav') { tone(520, 0.06, 'square', 0.018, 700); }
    else if (kind === 'ok' || kind === 'clue') { tone(660, 0.1, 'sine', 0.04, 880); tone(1040, 0.16, 'sine', 0.035, 1320, 0.08); }
    else if (kind === 'ach') { tone(523, 0.12, 'triangle', 0.045); tone(659, 0.12, 'triangle', 0.045, 0, 0.1); tone(784, 0.24, 'triangle', 0.05, 0, 0.2); }
    else if (kind === 'warn') { tone(220, 0.14, 'sawtooth', 0.025, 160); }
    else { tone(440, 0.05, 'sine', 0.015); }
  }

  function flashSaved(text) {
    var el = $('saveState');
    if (!el) return;
    el.dataset.failed=String(!P.saved);
    el.textContent = P.saved?(text || '已保存'):'未保存';
    el.classList.add('show');
    clearTimeout(flashSaved._t);
    flashSaved._t = setTimeout(function () { el.classList.remove('show'); }, 1600);
  }

  function showToast(msg, type) {
    var wrap = $('toastWrap');
    var t = document.createElement('div');
    t.className = 'toast ' + (type || 'info');
    t.innerHTML = E.escapeHtml(msg);
    wrap.appendChild(t);
    sfx(type === 'ok' || type === 'clue' ? type : type || 'info');
    if (!P.saved || type === 'ok' || type === 'clue' || type === 'ach') flashSaved();
    setTimeout(function () { t.classList.add('out'); }, 3800);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 4300);
  }

  function currentEra() { return E.state.era; }

  // 每个年代的浏览器品牌（标题栏）
  var BRANDS = {
    '1995': 'Netscape Navigator 3.0',
    '2000': 'Internet Explorer 5.0',
    '2005': 'Internet Explorer 6.0',
    '2010': 'Internet Explorer 8.0',
    '2025': 'NETIME Archive Browser'
  };

  /* ==================== 年代导航 ==================== */
  function renderEraNav() {
    var nav = $('eraNav');
    nav.innerHTML = '';
    S.ERAS.forEach(function (era) {
      var btn = document.createElement('button');
      btn.className = 'era-btn';
      btn.dataset.era = era.id;
      var locked = !P.isEraUnlocked(era.id);
      var solved = era.id === '2025' ? P.state.passwordUnlocked : P.isEraSolved(era.id);
      var active = era.id === currentEra();
      var status;
      if (locked) status = '<span class="st-lock">🔒 待解锁</span>';
      else if (solved) status = '<span class="st-done">✓ 密钥已得</span>';
      else if (active) status = '<span class="st-now">◉ 当前年代</span>';
      else status = '<span class="st-explore">探索中…</span>';
      btn.innerHTML =
        '<span class="tl-dot"></span>' +
        '<span class="era-main">' +
          '<span class="era-row1"><span class="era-year">' + era.id + '</span>' +
          '<span class="era-name">' + era.label + '</span></span>' +
          '<span class="era-tag">' + era.tagline + '</span>' +
        '</span>' +
        status;
      if (active) btn.classList.add('active');
      if (locked) btn.classList.add('locked');
      if (solved) btn.classList.add('solved');
      btn.title = era.year + ' · ' + era.tagline;
      btn.addEventListener('click', function () {
        switchEra(era.id);
        closeDrawers();
      });
      nav.appendChild(btn);
    });
  }

  function switchEra(era) {
    if (!P.isEraUnlocked(era)) {
      showToast('🔒 ' + era + ' 年的网络还没有解锁，先找到对应年代的时间密钥。', 'warn');
      var lockedBtn = document.querySelector('.era-btn.locked[data-era="' + era + '"]');
      if (lockedBtn) { lockedBtn.classList.add('shake'); setTimeout(function () { lockedBtn.classList.remove('shake'); }, 600); }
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
    var era = page.era || currentEra();
    var eraDef = S.ERAS.filter(function (e) { return e.id === era; })[0];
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
    if(E.state.era!==era){E.state.era=era;renderEraNav();}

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
    const location=page.url + (query ? '?q=' + encodeURIComponent(query) : '');
    $('urlBar').value = location;
    P.state.lastPage=location.slice(0,2048);
    P.save();
    document.title = page.title + ' - NETIME';

    // 页面内容
    var pageEl = $('page');
    pageEl.className = 'page page-' + era;
    pageEl.innerHTML = page.html;
    pageEl.scrollTop = 0;

    // 已解锁的信号页：直接展示信号内容，而不是锁表单
    if (page.id === 'e2025_signal' && P.state.passwordUnlocked) {
      var finPage = window.NetSites && window.NetSites.SITES['e2025_final'];
      if (finPage) {
        pageEl.innerHTML = finPage.html;
        $('pageTitle').textContent = '信号 · 网络之声永存';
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
    refreshKeyHint();
    refreshKeyProgress();

    // 信号页聚焦
    if (page.id === 'e2025_signal') {
      var pw = document.getElementById('pw-input');
      if (pw) setTimeout(function () { pw.focus(); }, 300);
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
    var token = ++loadingToken;   // 快速连点年代时，旧的拨号动画不得再结束遮罩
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
      if (i >= steps.length) { setTimeout(finish, fast ? 10 : 300); return; }
      txt.innerHTML = '<div>' + steps[i] + '</div>' + txt.innerHTML;
      i++;
      setTimeout(next, fast ? 5 : 220 + Math.random() * 140); // 每步约 0.22~0.36s
    })();
    // 跳过：点「跳过」按钮，或点对话框外的空白处
    var skip = $('loadingSkip');
    if (skip) skip.onclick = finish;
    ov.onclick = function (e) { if (e.target === ov) finish(); };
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
    if(probe.page?.id==='e2025_final' && !P.state.passwordUnlocked){
      showToast('请先在信号页输入口令。','warn');
      return;
    }
    var res = E.navigate(input);
    if (res.notFound) {
      $('pageTitle').textContent = '404';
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
    if (!q) { showToast('请输入要搜索的关键词。', 'warn'); return; }
    var sp = E.eraSearchPage(currentEra());
    if (!sp) { showToast(currentEra() + ' 年还没有搜索引擎。', 'warn'); return; }
    go(sp.url + '?q=' + encodeURIComponent(q));
  }

  /* ==================== 查看源代码 ==================== */
  function toggleSource() {
    var ov = $('viewSourceOverlay');
    if (ov.classList.contains('hidden')) {
      var page = E.current();
      if (!page) { showToast('当前页面不存在，没有源代码可以看。', 'warn'); return; }
      $('sourceTitle').textContent = 'view-source: ' + page.url;
      $('sourceCode').textContent = page.html;
      ov.classList.remove('hidden');
      if (P.award('source')) {
        refreshAch();
        showToast('📄 成就达成：源代码侦探', 'ach');
      }
    } else {
      ov.classList.add('hidden');
    }
  }

  /* ==================== 解码工具箱 ==================== */
  var TOOL_NAMES = {
    rot13: 'ROT13 解码/编码',
    b64enc: 'Base64 编码',
    b64dec: 'Base64 解码',
    morseEnc: '摩斯 编码',
    morseDec: '摩斯 解码',
    acrostic: '藏头检测',
    freq: '字符统计'
  };

  function applyTool(name, input) {
    var T = window.NETools;
    switch (name) {
      case 'rot13': return T.rot13(input);
      case 'b64enc': return T.b64encodeUtf8(input);
      case 'b64dec': return T.b64decodeUtf8(input);
      case 'morseEnc': return T.morseEncode(input);
      case 'morseDec': return T.morseDecode(input);
      case 'acrostic': {
        var firsts = T.firstCharsOfLines(input);
        return '每段首字连读：' + firsts + '\n\n（共 ' + firsts.length + ' 段）';
      }
      case 'freq': {
        var freq = T.charFreq(input);
        if (!freq.length) return '（没有可统计的字符）';
        return freq.slice(0, 20).map(function (f) { return f.char + ' : ' + f.count; }).join('\n');
      }
      default: return '';
    }
  }

  function bindTools() {
    var sel = $('toolSelect');
    Object.keys(TOOL_NAMES).forEach(function (k) {
      var o = document.createElement('option');
      o.value = k; o.textContent = TOOL_NAMES[k];
      sel.appendChild(o);
    });
    $('btnDecode').addEventListener('click', function () {
      var input = $('toolInput').value;
      if (!input.trim()) { showToast('先把要解码的内容粘贴进来。', 'warn'); return; }
      var out;
      try { out = applyTool(sel.value, input); }
      catch (e) { out = '（解码出错：' + e.message + '）'; }
      $('toolOutput').textContent = out;
    });
  }

  /* ==================== 密钥录入 ==================== */
  function refreshKeyHint() {
    var era = currentEra();
    var hint = $('keyHint');
    if (era === '2025') {
      hint.innerHTML = P.state.passwordUnlocked
        ? '<span class="ok">信号已解锁 ✓</span>'
        : '2025 年不需要单字密钥：请在档案馆「信号」页输入<b>四个字的完整口令</b>。';
    } else {
      var k = S.KEYS[era];
      if (!k) { hint.innerHTML = ''; return; }
      if (P.isEraSolved(era)) {
        hint.innerHTML = '<span class="ok">第 ' + k.index + ' 枚密钥「' + k.char + '」已找到 ✓</span>';
      } else {
        hint.innerHTML = '当前年代需要：第 <b>' + k.index + '</b> 枚密钥（单字）。' +
          '<br>根据线索与工具箱的解码结果，把它填进右侧输入框。';
      }
    }
  }

  function refreshKeyProgress() {
    var wrap = $('keyProgress');
    wrap.innerHTML = '';
    Object.keys(S.KEYS).sort(function (a, b) { return S.KEYS[a].index - S.KEYS[b].index; })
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

  function submitKey() {
    var era = currentEra();
    var input = $('keyInput').value;
    if (!input.trim()) { showToast('请先输入密钥。', 'warn'); return; }
    var res = P.submitKey(era, input);
    if (res.ok) {
      $('keyInput').value = '';
      showToast('🔑 ' + res.message, 'ok');
      refreshKeyHint();
      refreshKeyProgress();
      renderEraNav();
      // 检查是否全部解锁
      var allUnlocked = S.ERAS.every(function (e) { return P.isEraUnlocked(e.id); });
      if (allUnlocked && !P.hasAchievement('era5')) {
        P.award('era5');
        refreshAch();
        showToast('🕰️ 成就达成：穿越五年', 'ach');
      }
      if (res.next) {
        setTimeout(function () { switchEra(res.next); }, 1200);
      }
    } else {
      showToast(res.message, 'warn');
    }
  }

  /* ==================== 提示 ==================== */
  function showHint() {
    var era = currentEra();
    var h = P.useHint(era);
    var box = $('hintText');
    if (h) {
      var used = P.state.hintsUsed[era] || 0;
      box.innerHTML = '<b>提示 ' + used + '/' + (S.HINTS[era] ? S.HINTS[era].length : 0) + '</b>　' + h;
    } else {
      box.innerHTML = '没有更多提示了。再仔细翻翻这个年代的网页吧。';
    }
  }

  /* ==================== 线索档案 ==================== */
  const pinned=new Set();
  let archiveSearch='';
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
    const input=document.createElement('input');
    input.type='search'; input.placeholder='按年代、标题、原文检索';input.value=archiveSearch;
    input.setAttribute?.('aria-label','检索证据');
    input.style.cssText='width:100%;padding:8px;background:#101923;border:1px solid #526476;color:#dbe9ef';
    const filter=()=>{
      archiveSearch=input.value.trim().toLowerCase();
      list.querySelectorAll?.('.clue-item').forEach(el=>el.style.display=el.textContent.toLowerCase().includes(archiveSearch)?'':'none');
    };
    input.oninput=filter;list.appendChild(input);
    if(pinned.size){
      const compare=document.createElement('div');
      compare.style.cssText='border-left:2px solid #f4c079;padding:10px;margin:10px 0;white-space:pre-wrap;line-height:1.75;color:#f5d8a5';
      const parts=clues.filter(c=>pinned.has(c.id)).sort((a,b)=>String(a.era).localeCompare(String(b.era)));
      compare.textContent=parts.map(c=>c.era+'  /  '+c.title+'\\n'+c.text).join('\\n↓\\n');
      const timeline=compare.textContent;
      // Only index discovered excerpts. Hidden pages must never leak clues.
      const hits=new Map();
      for(const c of parts){
        const words=new Set((c.title+' '+c.text).toLowerCase().match(/[a-z0-9_]{3,}|[\u4e00-\u9fff]{2,}/g)||[]);
        const terms=new Set();
        for(const w of words){
          if(/^[a-z0-9_]/.test(w))terms.add(w);
          else for(let n=2;n<=Math.min(6,w.length);n++)for(let i=0;i<=w.length-n;i++)terms.add(w.slice(i,i+n));
        }
        for(const word of terms)hits.set(word,(hits.get(word)||0)+1);
      }
      const matches=[...hits.keys()].filter(w=>hits.get(w)>1).sort((a,b)=>hits.get(b)-hits.get(a)||b.length-a.length);
      const shown=[];
      for(const word of matches){
        if(shown.some(x=>x.includes(word)))continue;
        shown.push(word);
        const term=document.createElement('button');
        term.textContent=word+' ×'+hits.get(word);
        term.onclick=()=>{input.value=word;filter();};
        compare.appendChild(term);
        if(shown.length>=6)break;
      }
      const save=document.createElement('button');
      save.textContent='将时间线写入笔记';save.onclick=()=>{P.addNote(timeline+(shown.length?'\n共同线索 · '+shown.join(' / '):''));refreshNotes();reportSave('时间线已归档');};
      compare.append(document.createElement('br'),save);list.appendChild(compare);
    }
    clues.forEach(function (c) {
      var item = document.createElement('div');
      item.className = 'clue-item';
      item.innerHTML = '<div class="clue-head"><span class="era-badge">' + E.escapeHtml(c.era) + '</span> ' + E.escapeHtml(c.title) +
        ' <span class="clue-time">' + E.escapeHtml(c.time) + '</span></div>' +
        '<div class="clue-text">' + E.escapeHtml(c.text) + '</div>';
      const pin=document.createElement('button');pin.textContent=pinned.has(c.id)?'移出时间线':'加入时间线';
      pin.onclick=()=>{if(pinned.has(c.id))pinned.delete(c.id);else pinned.add(c.id); refreshClues();};
      item.appendChild(pin);
      const origin=window.NetSites?.SITES[c.pageId];
      if(origin?.url){
        const open=document.createElement('button');open.textContent='回看原页';open.onclick=()=>{go(origin.url);closeDrawers();};item.appendChild(open);
      }
      list.appendChild(item);
    });
    filter();
  }

  /* ==================== 笔记 ==================== */
  let deletedNote=null;
  function noteStatus(text){
    if(!P.saved)flashSaved();
    $('noteStatus').dataset.failed=String(!P.saved);
    $('noteStatus').textContent=P.saved?text:'仅本页保留，写入失败';
  }
  function reportSave(text){
    noteStatus('');
    showToast(P.saved?text:'浏览器写入失败，请在离开前复制笔记。',P.saved?'ok':'warn');
  }
  function refreshNotes() {
    const term=$('noteSearch').value.trim().toLowerCase();
    let count=0;
    var list = $('noteList');
    list.innerHTML = '';
    P.state.notes.slice().reverse().forEach(function (n, rev) {
      const source=n.page && E.resolve(n.page).page;
      const label=source?source.era+' · '+source.title:'';
      if(term && ![n.text,n.page,label].join(' ').toLowerCase().includes(term))return;
      count++;
      var idx = P.state.notes.length - 1 - rev;
      var item = document.createElement('div');
      item.className = 'note-item';
      item.innerHTML = '<div class="note-text">' + E.escapeHtml(n.text) + '</div>' +
        '<div class="note-foot"><span>' + E.escapeHtml(n.time) + (source ? ' <button data-revisit="'+idx+'">'+E.escapeHtml(label)+' ↗</button>' : '') + '</span> <button data-idx="' + idx + '" class="note-del">删除</button></div>';
      list.appendChild(item);
    });
    $('noteCount').textContent=count+' / '+P.state.notes.length;
    if(!count)list.innerHTML='<p class="dim">'+(term?'没有找到相关笔记。':'保存第一条笔记，随时返回线索页。')+'</p>';
    list.querySelectorAll('[data-revisit]').forEach(function(btn){
      btn.onclick=function(){
        var note=P.state.notes[Number(btn.dataset.revisit)];
        if(note && note.page){go(note.page);closeDrawers();}
      };
    });
    list.querySelectorAll('.note-del').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const idx=Number(btn.dataset.idx);
        deletedNote={idx,note:P.state.notes[idx]};
        P.removeNote(idx);
        $('noteUndo').hidden=false;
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
      el.innerHTML = '<span class="ach-icon">' + a.icon + '</span><span class="ach-name">' + a.name + '</span>' +
        '<span class="ach-desc">' + a.desc + '</span>';
      list.appendChild(el);
    });
    var badge = $('achBadge');
    if (badge) badge.textContent = earned > 0 ? ' (' + earned + '/' + S.ACHIEVEMENTS.length + ')' : '';
  }

  /* ==================== 弹窗 ==================== */
  function showModal(id) { $(id).classList.remove('hidden'); }
  function hideModal(id) { $(id).classList.add('hidden'); }

  function buildHelp() {
    return '<h3>🕰️ 怎么玩</h3>' +
      '<p><b>目标：</b>沿顾言在 5 个年代留下的足迹，收集 4 枚时间密钥（网·络·之·声），' +
      '最后在 2025 年的档案馆输入四字口令「网络之声」，接收信号。</p>' +
      '<p><b>每个年代：</b>先找到该年代的关键页面 → 解开一个小谜题（ROT13 / 摩斯 / 藏头 / Base64）→ ' +
      '把密钥填进右侧「时间密钥」输入框 → 下一个年代解锁。</p>' +
      '<ul>' +
      '<li>🖱️ 点击页面里的链接浏览（1995 年的网站链接真的会跳转）；</li>' +
      '<li>⌨️ 地址栏可以<b>手动输入网址</b>——隐藏页面只能靠猜/靠解码得到（未解锁的年代进不去）；</li>' +
      '<li>🔍 每个年代都有搜索引擎，线索里的关键词可以搜；</li>' +
      '<li>📄 <b>查看源代码</b>：老站长喜欢把话写进 HTML 注释里；</li>' +
      '<li>🧰 右侧「解码工具箱」：ROT13 / Base64 / 摩斯 / 藏头 / 字符统计；</li>' +
      '<li>📌 关键发现会自动记入「案件档案」；卡住了就点「提示」。</li>' +
      '</ul>' +
      '<p class="dim">进度自动保存在浏览器 localStorage 中，可随时「重置进度」重玩。</p>';
  }

  /* ==================== 抽屉 / 开机 / 快捷键 ==================== */
  function closeDrawers() {
    document.body.classList.remove('left-open', 'right-open');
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

  function startBoot() {
    var ov = $('bootOverlay');
    if (!ov) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      ov.classList.add('done');
      setTimeout(function () { if (ov.parentNode) ov.remove(); }, 520);
    }
    ov.addEventListener('click', finish);
    setTimeout(finish, reduce ? 350 : 1900);
  }

  function bindShortcuts() {
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select';
      if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); $('btnBack').click(); return; }
      if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); $('btnFwd').click(); return; }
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
    startBoot();
    bindDrawers();
    bindShortcuts();
    renderEraNav();
    bindTools();
    refreshClues();
    refreshNotes();
    refreshAch();
    refreshKeyProgress();

    // 导航按钮
    $('btnGo').addEventListener('click', function () { go($('urlBar').value); });
    $('urlBar').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') go($('urlBar').value);
    });
    $('btnBack').addEventListener('click', function () { var p = E.back(); if (p) loadPage(p, E.state.currentQuery, false); });
    $('btnFwd').addEventListener('click', function () { var p = E.forward(); if (p) loadPage(p, E.state.currentQuery, false); });
    $('btnHome').addEventListener('click', function () { var h = E.eraHome(currentEra()); if (h) go(h); });
    $('btnSource').addEventListener('click', toggleSource);
    $('btnSearch').addEventListener('click', doSearch);
    $('searchBox').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') doSearch(); });

    // 窗口按钮 / 标签页关闭（彩蛋）
    function closeEasterEgg() {
      showToast('✕ 关不掉——你已经被困在时间里了 📻', 'warn');
    }
    document.querySelectorAll('.win-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-act');
        if (act === 'close') closeEasterEgg();
        else if (act === 'min') showToast('─ 最小化？时间机器上没有这个按钮。', 'info');
        else showToast('□ 最大化？' + currentEra() + ' 年的浏览器已经够大了。', 'info');
      });
    });
    document.querySelectorAll('.tb-x').forEach(function (btn) {
      btn.addEventListener('click', closeEasterEgg);
    });

    // 右侧标签页切换
    document.querySelectorAll('.tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var name = btn.getAttribute('data-tab');
        document.querySelectorAll('.tab').forEach(function (b) { b.classList.remove('active'); });
        document.querySelectorAll('.tab-pane').forEach(function (p) { p.classList.remove('active'); });
        btn.classList.add('active');
        var pane = document.getElementById('tab-' + name);
        if (pane) pane.classList.add('active');
      });
    });

    // 密钥 / 提示 / 笔记 / 存档
    $('btnKey').addEventListener('click', submitKey);
    $('keyInput').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') submitKey(); });
    $('btnHint').addEventListener('click', showHint);
    const notes=$('notesInput');
    notes.value=P.state.noteDraft;
    notes.addEventListener('input',function(){
      P.state.noteDraft=notes.value;
      P.save();
      noteStatus(notes.value?'草稿已存':'');
    });
    notes.addEventListener('keydown',function(e){
      if(!e.isComposing && (e.ctrlKey||e.metaKey) && e.key==='Enter'){
        e.preventDefault();$('btnNote').click();
      }
    });
    $('noteSearch').addEventListener('input',refreshNotes);
    $('noteUndo').addEventListener('click',function(){
      if(!deletedNote)return;
      P.state.notes.splice(deletedNote.idx,0,deletedNote.note);
      deletedNote=null;this.hidden=true;
      P.save();refreshNotes();noteStatus('');
    });
    $('btnNote').addEventListener('click', function () {
      if(!notes.value.trim()){showToast('写点什么再保存吧。','warn');return;}
      P.state.noteDraft='';
      P.addNote(notes.value,E.state.currentId?P.state.lastPage:null);
      notes.value='';$('noteSearch').value='';
      refreshNotes();reportSave('笔记已保存');
    });
    $('btnSave').addEventListener('click', function () { P.save(); reportSave('进度已保存'); });
    var soundBtn = $('btnSound');
    if (soundBtn) {
      soundBtn.textContent = muted ? '🔇' : '🔊';
      if (soundBtn.setAttribute) soundBtn.setAttribute('aria-pressed', muted ? 'false' : 'true');
      soundBtn.addEventListener('click', function () {
        muted = !muted;
        try { localStorage.setItem('netime_muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
        soundBtn.textContent = muted ? '🔇' : '🔊';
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
    $('helpClose').addEventListener('click', function () { hideModal('helpModal'); });
    $('introStart').addEventListener('click', function () {
      hideModal('introModal');
      if (P.award('start')) { refreshAch(); showToast('📻 信号接入', 'ach'); }
    });

    // 页面内事件委托（链接 / 表单）
    $('page').addEventListener('click', function (ev) {
      var a = ev.target.closest ? ev.target.closest('a') : null;
      if (a) {
        var href = a.getAttribute('href') || '';
        if (href === 'javascript:void(0)') {
          var act = a.getAttribute('data-netime');
          if (act === 'home') { var h = E.eraHome(currentEra()); if (h) go(h); }
          return;
        }
        ev.preventDefault();
        go(href);
      }
    });
    $('page').addEventListener('submit', function (ev) {
      var form = ev.target;
      var act = form.getAttribute('data-netime');
      if (!act) return;
      ev.preventDefault();
      if (act === 'unlock') {
        var val = form.querySelector('input') ? form.querySelector('input').value : '';
        var res = P.submitPassword(val);
        if (res.ok) {
          showToast('🔓 ' + res.message, 'ok');
          refreshKeyProgress();
          setTimeout(function () { go('e2025_final'); }, 900);
        } else {
          showToast('❌ ' + res.message, 'warn');
          var msg = document.getElementById('lock-msg');
          if (msg) msg.textContent = '口令错误，请重试。';
        }
      } else if (act === 'reply') {
        var txt = form.querySelector('textarea') ? form.querySelector('textarea').value : '';
        showToast('✉️ 留言已寄出（将在 1995 年送达）。' + (txt ? '「' + txt.slice(0, 24) + '…」' : ''), 'ok');
        if (form.querySelector('textarea')) form.querySelector('textarea').value = '';
      }
    });

    // 查看源代码关闭
    $('sourceClose').addEventListener('click', function () { $('viewSourceOverlay').classList.add('hidden'); });
    $('viewSourceOverlay').addEventListener('click', function (ev) {
      if (ev.target === this) this.classList.add('hidden');
    });

    // 开场白
    if (!P.hasAchievement('start')) {
      var introHtml = '<h3>来自 1995 年</h3>' +
        '<div class="postmark">NETIME &nbsp; / &nbsp; 31 DEC 2025</div>' +
        '<p>深夜，邮箱里出现一封没有署名的信。</p>' +
        '<blockquote>「1995 年 12 月 31 日午夜，网络之声最后一次广播。有人在等你。」<br><b>http://archive.netvoice.cn/</b></blockquote>' +
        '<p>把时钟拨回三十年前，沿着程序员顾言的足迹，拼出五个年代里失落的消息。</p>' +
        '<details><summary>展开原信</summary>' + S.INTRO.filter(Boolean).map(function (line) {
          return '<p>' + line + '</p>';
        }).join('') + '</details>';
      $('introBody').innerHTML = introHtml;
      showModal('introModal');
    }

    // Resume a visited, still unlocked source. Keep search terms across reloads.
    const resume=E.resolve(P.state.lastPage).page;
    const allowed=resume && P.state.visitedPages.includes(resume.id) && P.isEraUnlocked(resume.era)
      && (resume.id!=='e2025_final'||P.state.passwordUnlocked);
    var res=allowed?E.navigate(P.state.lastPage):E.switchEra('1995');
    E.state.era=res.page.era;
    renderEraNav();
    refreshKeyHint();
    loadPage(res.page, res.query, !allowed);

    // 自动保存
    window.addEventListener('beforeunload', function () { P.save(); });

    // 供测试/调试使用的钩子
    window.NETimeApp = { go: go, switchEra: switchEra };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
