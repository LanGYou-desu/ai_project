/* ECO-ARK · 主控制器：菜单 / 章节流程 / 沙盒 / 交互 / 存档 / 成就 / 渲染循环 */
(function () {
  'use strict';
  var SPEC = window.ECOARK.species;
  var SIM = window.ECOARK.sim;
  var CHAPTERS = window.ECOARK.chapters;
  var KNOW = window.ECOARK.knowledge;
  var View = window.ECOARK.view;
  var Charts = window.ECOARK.charts;
  var Audio = window.ECOARK.audio;
  var Timeflow = window.ECOARK.timeflow;
  var SaveFile = window.ECOARK.savefile;

  var SAVE_KEY = 'ecoark_save_v1';
  var ACH_KEY = 'ecoark_achievements_v1';

  var G = {
    mode: 'menu',           // menu | campaign | sandbox
    chapter: 1,
    sim: null,
    chState: null,
    chResult: null,
    paused: true,
    speed: 4,               // 1 2 4 8 16（单位：年/秒）
    tool: 'plant',
    selected: 'grass',
    eventChance: 0.014,
    actions: [],            // {m: month, a: 'place'|'remove'|'fertilize'|'irrigate'|'event'|'paint', ...}
    stars: {},              // chapter -> stars
    achievements: {},
    seed: 'ark-' + Date.now().toString(36),
    scripted: [],           // {m: month, ev: id}
    clock: null,            // 时间步进器（固定步长累加器）
    lastFrame: 0,
    brushPos: null,
    vinePeak: 0
  };

  // ---------- DOM ----------
  var $ = function (id) { return document.getElementById(id); };
  var els = {};
  var speciesPanel, toolBar, objPanel, logPanel, metricPanel, chartCanvas, canvasWrap, hoverTip;
  var pendingCompleteTimer = null;

  // ---------- 工具函数 ----------
  function fmt(v, d) { return v == null ? '—' : Number(v).toFixed(d == null ? 1 : d); }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function clearPendingComplete() {
    if (pendingCompleteTimer) { clearTimeout(pendingCompleteTimer); pendingCompleteTimer = null; }
  }

  // ---------- 初始化 ----------
  function boot() {
    ['chapterPill', 'clock', 'btnPause', 'btnSpeed1', 'btnSpeed2', 'btnSpeed4', 'btnSpeed8', 'btnSpeed16',
      'btnBook', 'btnSave', 'btnSound', 'btnMenu'].forEach(function (id) { els[id] = $(id); });
    canvasWrap = $('canvasWrap');
    hoverTip = $('hoverTip');
    speciesPanel = $('speciesPanel');
    toolBar = $('toolbar');
    objPanel = $('objectives');
    logPanel = $('log');
    metricPanel = $('metrics');
    chartCanvas = $('chartCanvas');

    G.clock = Timeflow.createClock(G.speed);
    var viewOk = View.init($('canvas'));
    var chartOk = Charts.init(chartCanvas);
    if (!viewOk) console.warn('ECO-ARK：Canvas 2D 不可用，画布渲染与涂抹已禁用。');
    if (!chartOk) console.warn('ECO-ARK：曲线画布不可用，种群曲线已禁用。');
    loadPersist();
    bindUI();
    showMenu();
    requestAnimationFrame(loop);
  }

  // ---------- 持久化 ----------
  function loadPersist() {
    try {
      var s = localStorage.getItem(ACH_KEY);
      if (s) {
        var a = JSON.parse(s);
        if (a && typeof a === 'object' && !Array.isArray(a)) G.achievements = a;
      }
    } catch (e) { G.achievements = {}; }
    try {
      var sv = localStorage.getItem(SAVE_KEY);
      var d = sv ? JSON.parse(sv) : null;
      G.saveData = SaveFile.validate(d) ? d : null;
      if (G.saveData && d.stars && typeof d.stars === 'object') G.stars = Object.assign({}, d.stars);
    } catch (e) { G.saveData = null; }
  }

  function saveGame() {
    if (!G.sim) return false;
    var data = {
      v: SaveFile.VERSION, mode: G.mode, chapter: G.chapter, seed: G.seed,
      eventChance: G.eventChance, actions: G.actions,
      stars: G.stars, chState: SaveFile.serializeState(G.chState),
      scripted: G.scripted, vinePeak: G.vinePeak || 0,
      month: G.sim.month
    };
    try {
      var snapshot = JSON.stringify(data);
      localStorage.setItem(SAVE_KEY, snapshot);
      G.saveData = JSON.parse(snapshot);   // 立刻生效：返回主菜单即可看到「继续上次的方舟」
      return true;
    } catch (e) { return false; }
  }
  function persistAchievements() {
    try { localStorage.setItem(ACH_KEY, JSON.stringify(G.achievements)); } catch (e) { /* ignore */ }
  }

  // ---------- 菜单 ----------
  function showMenu() {
    G.mode = 'menu';
    setPaused(true);
    var veil = $('pauseVeil');
    if (veil) veil.classList.add('hidden');
    clearPendingComplete();   // 防止延迟的章节结算弹窗盖在主菜单上
    var starsTotal = 0;
    Object.keys(G.stars || {}).forEach(function (k) { starsTotal += Number(G.stars[k]) || 0; });
    var achCount = Object.keys(G.achievements || {}).length;
    var html = '<div class="menu-bg"></div><div class="menu-card">' +
      '<h1>生态方舟</h1>' +
      '<h2>ECO–ARK　／　2097</h2>' +
      '<p class="menu-sub">2097 年，苔原星生态崩溃。你作为方舟管理员，将亲手重建从苔藓到狼群的完整食物网，并让它挺过冰期、陨石与入侵物种——整整一百二十年。</p>' +
      '<div class="menu-stats">' +
      '<span>星级 ' + starsTotal + '/18</span>' +
      '<span>成就 ' + achCount + '/12</span>' +
      '<span>21 种物种 · 6 章剧情</span>' +
      '</div>' +
      '<div class="menu-btns">' +
      '<button class="btn primary big" data-act="campaign">重建苔原星　→</button>' +
      '<button class="btn big" data-act="sandbox">自由演化</button>' +
      (G.saveData ? '<button class="btn big" data-act="continue">继续上次的方舟</button>' : '') +
      '<button class="btn big" data-act="book">生态图鉴</button>' +
      '</div>' +
      '<p class="menu-tip">试着从湖边开渠，沿岸播下第一片草地。</p>' +
      '</div>';
    var wrap = el('div', 'modal-overlay', html);
    wrap.querySelectorAll('[data-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var act = b.getAttribute('data-act');
        wrap.remove();
        if (act === 'campaign') startCampaign();
        else if (act === 'sandbox') startSandbox();
        else if (act === 'continue') loadGame();
        else if (act === 'book') showBook();
      });
    });
    document.body.appendChild(wrap);
  }

  // ---------- 章节流程 ----------
  function startCampaign() {
    G.mode = 'campaign';
    G.chapter = 1;
    G.seed = 'campaign-' + Date.now().toString(36);
    G.stars = {};
    G.vinePeak = 0;
    beginChapter();
  }

  function startSandbox() {
    G.mode = 'sandbox';
    G.chapter = 0;
    G.seed = 'sandbox-' + Date.now().toString(36);
    G.eventChance = 0.02;
    G.vinePeak = 0;
    var wrap = el('div', 'modal-overlay', '<div class="menu-card small">' +
      '<h2>🔬 沙盒模式</h2>' +
      '<label>自然事件频率：</label><select id="sbEv"><option value="0.008">平静</option><option value="0.02" selected>正常</option><option value="0.045">激烈</option></select>' +
      '<div class="menu-btns"><button class="btn primary" id="sbGo">开始演化</button></div>' +
      '</div>');
    document.body.appendChild(wrap);
    wrap.querySelector('#sbGo').addEventListener('click', function () {
      G.eventChance = parseFloat(wrap.querySelector('#sbEv').value);
      wrap.remove();
      newSim(true);
    });
  }

  function beginChapter() {
    var ch = CHAPTERS.byNo(G.chapter);
    // 章节专属脚本事件
    G.scripted = [];
    if (G.chapter === 4) G.scripted.push({ m: 24, ev: 'iceage' });       // 第 2 年冰期
    if (G.chapter === 5) G.scripted.push({ m: 6, ev: 'vine' });          // 半年后藤蔓入侵
    newSim(false);
    showChapterIntro(ch);
  }

  function showChapterIntro(ch) {
    var objHtml = ch.objectives.map(function (o, i) {
      return '<div class="obj-item"><span class="obj-num">' + (i + 1) + '</span><span>' + o.desc + '</span></div>';
    }).join('');
    var wrap = el('div', 'modal-overlay', '<div class="menu-card chapter-card">' +
      '<div class="ch-badge">第 ' + ch.no + ' 章</div>' +
      '<h2>' + ch.title + '</h2>' +
      '<p class="ch-intro">' + ch.intro + '</p>' +
      '<div class="ch-brief">' + ch.briefing + '</div>' +
      '<div class="obj-list">' + objHtml + '</div>' +
      '<div class="ch-hint">💡 ' + ch.hint + '</div>' +
      '<div class="menu-btns"><button class="btn primary big" id="chGo">开始重建 →</button></div>' +
      '</div>');
    document.body.appendChild(wrap);
    wrap.querySelector('#chGo').addEventListener('click', function () {
      wrap.remove();
      setPaused(false);
      if (ch.no === 1) {
        setTimeout(function () {
          flashTip('👆 先在左侧选择物种，再在培养皿上拖动放置；按空格控制时间流动');
        }, 450);
      }
    });
  }

  function showChapterComplete(ch, rating) {
    G.paused = true;
    G.stars[ch.no] = rating.stars;
    persistAchievements();
    var starsHtml = '★★★'.slice(0, rating.stars) + '☆☆☆'.slice(rating.stars);
    var knowledge = ch.unlockKnowledge.map(function (kid) {
      var k = KNOW.byId(kid);
      return k ? '<div class="know-card"><div class="know-title">' + k.icon + ' ' + k.title + '</div><div class="know-text">' + k.text + '</div><div class="know-see">🔍 ' + k.howToSee + '</div></div>' : '';
    }).join('');
    var isLast = ch.no >= CHAPTERS.total;
    var wrap = el('div', 'modal-overlay', '<div class="menu-card chapter-card complete">' +
      '<h2>✅ 章节完成 · ' + ch.name + '</h2>' +
      '<div class="stars">' + starsHtml + '</div>' +
      '<div class="ch-intro">' + (isLast ? '苔原星终于迎来了真正意义上的春天。你的方舟，通过了最终考验。' : '生态系统在「' + ch.name + '」中站稳了脚跟。新的物种与知识已经解锁。') + '</div>' +
      '<div class="know-list">' + knowledge + '</div>' +
      '<div class="menu-btns">' +
      (isLast
        ? '<button class="btn primary big" data-next="final">🏆 查看最终评级</button>'
        : '<button class="btn primary big" data-next="next">第 ' + (ch.no + 1) + ' 章 · ' + CHAPTERS.byNo(ch.no + 1).name + ' →</button>') +
      '<button class="btn" data-next="sandbox">进入沙盒继续玩</button>' +
      '</div>' +
      '</div>');
    document.body.appendChild(wrap);
    wrap.querySelectorAll('[data-next]').forEach(function (b) {
      b.addEventListener('click', function () {
        wrap.remove();
        var nx = b.getAttribute('data-next');
        if (nx === 'next') { G.chapter++; beginChapter(); }
        else if (nx === 'final') showFinal();
        else if (nx === 'sandbox') startSandbox();
      });
    });
    if (isLast) unlock('ark_architect');
  }

  function showFinal() {
    var total = Object.values(G.stars).reduce(function (a, b) { return a + b; }, 0);
    var grade = total >= 16 ? 'S' : total >= 13 ? 'A' : total >= 9 ? 'B' : 'C';
    var gradeText = { S: '传奇方舟管理员', A: '资深方舟管理员', B: '合格方舟管理员', C: '见习方舟管理员' }[grade];
    var achCount = Object.keys(G.achievements).length;
    var wrap = el('div', 'modal-overlay', '<div class="menu-card chapter-card complete">' +
      '<h1 style="font-size:34px">🌍 千年方舟 · 终章</h1>' +
      '<div class="stars big">⭐ ' + total + ' / 18</div>' +
      '<div class="grade">评级：<b>' + grade + '</b> · ' + gradeText + '</div>' +
      '<div class="ch-intro">六章重建全部完成。苔原星从一片龟裂的荒原，重新拥有了草原、森林、湖泊与奔跑的生命。'
      + '生态学告诉我们：能量永远从阳光流向生命，而生命——总会找到自己的路。</div>' +
      '<div class="ch-intro">🏆 已解锁成就 ' + achCount + ' / 12。图鉴中还有 ' + KNOW.CONCEPTS.length + ' 条生态学知识等待你探索。</div>' +
      '<div class="menu-btns">' +
      '<button class="btn primary big" data-n="again">再来一轮剧情</button>' +
      '<button class="btn big" data-n="sandbox">沙盒自由演化</button>' +
      '<button class="btn big" data-n="book">📖 图鉴</button>' +
      '</div></div>');
    document.body.appendChild(wrap);
    wrap.querySelectorAll('[data-n]').forEach(function (b) {
      b.addEventListener('click', function () {
        wrap.remove();
        var n = b.getAttribute('data-n');
        if (n === 'again') startCampaign();
        else if (n === 'sandbox') startSandbox();
        else if (n === 'book') showBook();
      });
    });
  }

  // ---------- 模拟初始化 ----------
  function newSim(sandbox) {
    clearPendingComplete();
    G.actions = [];
    G.scripted = sandbox ? [] : G.scripted || [];
    var opts = {
      seed: G.seed + (G.mode === 'campaign' ? ':ch' + G.chapter : ''),
      w: 84, h: 54,
      eventChance: G.eventChance
    };
    G.sim = SIM.createSim(opts);
    G.chState = sandbox ? null : CHAPTERS.createState(G.chapter);
    G.chResult = null;
    if (G.clock) G.clock.acc = 0;
    setPaused(true);
    els.chapterPill.textContent = sandbox ? '🔬 沙盒模式' : CHAPTERS.byNo(G.chapter).title;
    updateClock();
    renderSpeciesList();
    renderObjectives();
    renderMetrics();
    renderLog();
  }

  // ---------- 主循环 ----------
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!G.sim || G.mode === 'menu') { G.lastFrame = ts; return; }
    var dt = G.lastFrame ? (ts - G.lastFrame) : 16;
    G.lastFrame = ts;
    if (!G.paused) {
      // 固定步长累加器：1×=12 月/秒、4×=48 月/秒……余数保留到下一帧
      var steps = Timeflow.advance(G.clock, dt);
      for (var i = 0; i < steps && !G.paused; i++) stepOnce();
    }
    renderFrame();
  }

  function stepOnce() {
    var sim = G.sim;
    // 脚本事件
    for (var i = G.scripted.length - 1; i >= 0; i--) {
      if (G.scripted[i].m <= sim.month) {
        sim.triggerEvent(G.scripted[i].ev);
        G.actions.push({ m: sim.month, a: 'event', ev: G.scripted[i].ev });
        G.scripted.splice(i, 1);
      }
    }
    sim.step();
    if (sim.month % SIM.MONTHS_PER_YEAR === 0) {
      // 章节目标推进
      if (G.mode === 'campaign' && G.chState) {
        G.chResult = CHAPTERS.update(G.chapter, sim, G.chState);
        renderObjectives();
        if (G.chResult.allDone) {
          G.paused = true;
          var rating = CHAPTERS.rate(G.chapter, sim, G.chState, G.chResult);
          clearPendingComplete();
          pendingCompleteTimer = setTimeout(function () {
            pendingCompleteTimer = null;
            showChapterComplete(CHAPTERS.byNo(G.chapter), rating);
          }, 400);
        }
      }
      // 沙盒年份成就
      if (G.mode === 'sandbox' && sim.year >= 100) unlock('centurion');
      var st = sim.getStats();
      if (st.aliveSpecies >= 8) unlock('biodiversity_8');
      if (st.stability >= 0.9) unlock('stable_90');
      // 冰期 / 藤蔓 / 级联成就
      if (st.activeEvents.some(function (e) { return e.name === '冰期'; })) unlock('ice_survivor');
      G.vinePeak = Math.max(G.vinePeak || 0, CHAPTERS.vineCoverage(sim));
      if (G.vinePeak > 0.15 && CHAPTERS.vineCoverage(sim) < 0.1) unlock('vine_defender');
      if (G.mode === 'campaign' && G.chapter === 3 && G.chState && G.chState.cascadeObserved) unlock('cascade');
    }
  }

  function updateClock() {
    if (!G.sim) return;
    var st = G.sim.getStats();
    els.clock.textContent = '第 ' + st.year + ' 年 · ' + st.season + ' · ' + fmt(st.temp, 0) + '℃';
  }

  function renderFrame() {
    if (!G.sim) return;
    var st = G.sim.getStats();
    var hoverTile = null;
    if (G.brushPos) {
      var picked = View.pick(G.sim, G.brushPos.clientX, G.brushPos.clientY);
      if (picked) hoverTile = picked;
    }
    View.render(G.sim, {
      hoverTile: hoverTile,
      brush: G.tool === 'inspect' ? null : {
        pos: hoverTile,
        radius: 1.6,
        color: G.tool === 'remove' ? '#ff5a5a' : (G.tool === 'fertilize' ? '#e8c76a' : (SPEC.byId(G.selected) ? SPEC.byId(G.selected).color : '#fff'))
      }
    });
    Charts.render(G.sim);
    Audio.setEnv(st);
    // 面板每帧刷新一次即可（此前每个模拟月都重建一次 DOM）
    renderMetrics();
    renderLog();
    updateClock();
    if (hoverTile) updateHoverTip(hoverTile);
    else if (hoverTip) hoverTip.style.display = 'none';
  }

  function updateHoverTip(tile) {
    var info = View.tileInfo(G.sim, tile.x, tile.y);
    var canvasEl = $('canvas');
    var rect = canvasEl ? canvasEl.getBoundingClientRect() : { left: 0, top: 0 };
    var lines = ['<b>' + info.terrain + '</b>',
      '💧 ' + fmt(info.moisture, 2) + ' · 养分 ' + fmt(info.nutrients, 2),
      info.reserve > 0 ? '蓄水保护剩余 ' + info.reserve + ' 个月' : null,
      info.carcass > 0.02 ? '🪦 尸体 ' + fmt(info.carcass, 2) : null,
      info.plants.length ? '🌿 ' + info.plants.join('，') : null,
      info.animals.length ? info.animals.join(' ') : null].filter(Boolean);
    hoverTip.innerHTML = lines.join('<br>');
    hoverTip.style.display = 'block';
    // 跟随鼠标
    var mx = G.brushPos ? G.brushPos.clientX - rect.left + 14 : 10;
    var my = G.brushPos ? G.brushPos.clientY - rect.top + 14 : 10;
    hoverTip.style.left = mx + 'px';
    hoverTip.style.top = my + 'px';
  }

  // ---------- 交互：画布 ----------
  function bindCanvas() {
    var canvas = $('canvas');
    if (!canvas) return;   // Canvas 不可用时降级：仅保留面板玩法
    var painting = false;
    canvas.addEventListener('mousedown', function (e) {
      Audio.resume();
      G.channelStart=null;
      painting = true;
      paint(e);
    });
    window.addEventListener('mousemove', function (e) {
      G.brushPos = { clientX: e.clientX, clientY: e.clientY };
      if (painting) paint(e);
    });
    window.addEventListener('mouseup', function () { painting = false; });
    canvas.addEventListener('mouseleave', function () { G.brushPos = null; });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    // 触屏
    canvas.addEventListener('touchstart', function (e) {
      G.channelStart=null;
      Audio.resume();
      e.preventDefault();
      var t = e.touches[0];
      G.brushPos = { clientX: t.clientX, clientY: t.clientY };
      paint(t);
    }, { passive: false });
    canvas.addEventListener('touchmove', function (e) {
      e.preventDefault();
      var t = e.touches[0];
      G.brushPos = { clientX: t.clientX, clientY: t.clientY };
      paint(t);
    }, { passive: false });
  }

  function paint(e) {
    if (!G.sim || G.mode === 'menu') return;
    var picked = View.pick(G.sim, e.clientX, e.clientY);
    if (!picked) { G.channelStart=null; return; }
    var sim = G.sim;
    if (G.tool === 'inspect') return;
    if (G.tool === 'dig' || G.tool === 'fill') {
      // Rasterise the stroke in four-connected steps so fast swipes cannot leave diagonal gaps.
      const endX=Math.floor(picked.x),endY=Math.floor(picked.y);
      const start=G.channelStart?.tool===G.tool?G.channelStart:{x:endX,y:endY};
      let x=start.x,y=start.y,changed=false;
      const dx=Math.abs(endX-x),dy=Math.abs(endY-y);
      for(let i=0;i<=dx+dy;i++){
        if(sim.dig(x,y,G.tool==='fill')){
          G.actions.push({m:sim.month,a:G.tool,x,y});
          changed=true;
        }
        if(x===endX && y===endY) break;
        if(x!==endX && (y===endY || (1+2*Math.abs(start.x-x))*dy <= (1+2*Math.abs(start.y-y))*dx)) x+=Math.sign(endX-x);
        else y+=Math.sign(endY-y);
      }
      G.channelStart={x:endX,y:endY,tool:G.tool};
      if(changed)renderMetrics();
      return;
    }
    if(G.tool==='cistern'){
      if(G.channelStart?.tool==='cistern')return;
      G.channelStart={tool:'cistern'};
      const x=Math.floor(picked.x),y=Math.floor(picked.y);
      if(sim.cistern(x,y)){
        G.actions.push({m:sim.month,a:'cistern',x,y});
        renderMetrics();
        flashTip(sim.cisterns[y*sim.w+x]?'蓄水池建成 · 通水每月蓄一格，断流自动放水':'蓄水池已拆除');
      }else flashTip('请选择无水车的水渠，最多三座蓄水池');
      return;
    }
    if (G.tool === 'pump') {
      if(G.channelStart?.tool==='pump')return;
      G.channelStart={tool:'pump'};
      const x=Math.floor(picked.x),y=Math.floor(picked.y);
      if(sim.pump(x,y)){
        G.actions.push({m:sim.month,a:'pump',x,y});
        renderMetrics();
      }
      else flashTip('请点选已有水渠，最多设置三架水车');
      return;
    }
    if (G.tool === 'irrigate') {
      if(sim.irrigateAt(picked.x,picked.y)) G.actions.push({m:sim.month,a:'irrigate',x:picked.x,y:picked.y});
      return;
    }
    if (G.tool === 'remove') {
      sim.removeAt(picked.x, picked.y, 1.6);
      G.actions.push({ m: sim.month, a: 'remove', x: picked.x, y: picked.y });
      return;
    }
    if (G.tool === 'fertilize') {
      sim.fertilizeAt(picked.x, picked.y, 2);
      G.actions.push({ m: sim.month, a: 'fertilize', x: picked.x, y: picked.y });
      return;
    }
    var sp = SPEC.byId(G.selected);
    if (!sp) return;
    var ok = sim.paintAt(G.selected, picked.x, picked.y, 0.4);
    if (ok) {
      G.actions.push({ m: sim.month, a: 'paint', id: G.selected, x: picked.x, y: picked.y });
      if (sp.type === 'plant') {
        G.chState && (G.chState.placedSet[sp.id] = true);
        unlock('first_plant');
        if (plantCoverage(sim) >= 0.5) unlock('green_50');
      } else {
        var hc = CHAPTERS.herbCount(sim);
        if (hc >= 100) unlock('herd');
        var pc = CHAPTERS.predCount(sim);
        if (pc >= 30) unlock('apex_boom');
        if (plantCoverage(sim) > 0.01 && hc > 0 && pc > 0) unlock('web3');
      }
    } else {
      flashTip('该物种不适合在这里生长（地形/水分不适）');
    }
  }

  function plantCoverage(sim) {
    return CHAPTERS.plantCoverage(sim);
  }

  function flashTip(msg) {
    var t = el('div', 'flash-tip', msg);
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 1800);
  }

  // ---------- 物种面板 ----------
  function renderSpeciesList() {
    if (!speciesPanel) return;
    speciesPanel.innerHTML = '';
    // 分解者为系统物种（腐殖质循环内建），不参与直接放置
    var unlocked = (G.mode === 'sandbox' ? SPEC.ALL : SPEC.unlocked(G.chapter))
      .filter(function (s) { return s.type !== 'decomposer'; });
    // 换章 / 重开剧情后，当前选中物种可能尚未解锁：回退到第一个可用植物
    var stillOk = unlocked.some(function (s) { return s.id === G.selected; });
    if (!stillOk) {
      var fallback = unlocked.filter(function (s) { return s.type === 'plant'; })[0] || unlocked[0];
      if (fallback) G.selected = fallback.id;
    }
    var plants = unlocked.filter(function (s) { return s.type === 'plant'; });
    var animals = unlocked.filter(function (s) { return s.type !== 'plant'; });
    speciesPanel.appendChild(el('div', 'panel-title', '🌿 植物（' + plants.length + '）'));
    plants.forEach(function (sp) { speciesPanel.appendChild(speciesCard(sp)); });
    speciesPanel.appendChild(el('div', 'panel-title', '🐾 动物（' + animals.length + '）'));
    animals.forEach(function (sp) { speciesPanel.appendChild(speciesCard(sp)); });
    selectSpecies(G.selected);
  }

  function speciesCard(sp) {
    var d = document.createElement('div');
    d.className = 'species-card' + (sp.invasive ? ' invasive' : '');
    d.setAttribute('data-id', sp.id);
    var statLine = sp.type === 'plant'
      ? '生长 ' + fmt(sp.growth * 100, 0) + '%/月 · 能量 ' + sp.food
      : '体型 ' + fmt(sp.M, 1) + ' · 寿命 ' + sp.lifespan + ' 月';
    d.innerHTML = '<span class="sp-emoji">' + sp.emoji + '</span>' +
      '<span class="sp-name">' + sp.name + '</span>' +
      '<span class="sp-stat">' + statLine + '</span>';
    d.addEventListener('click', function () { selectSpecies(sp.id); });
    return d;
  }

  // 工具与物种选择共用一套高亮状态，避免「除草按钮亮着却在种植物」
  function setTool(tool) {
    G.tool = tool;
    if (toolBar) {
      toolBar.querySelectorAll('[data-tool]').forEach(function (x) {
        x.classList.toggle('active', x.getAttribute('data-tool') === tool);
      });
    }
  }

  function selectSpecies(id) {
    var sp = SPEC.byId(id);
    if (!sp) return;
    G.selected = id;
    setTool(sp.type === 'plant' ? 'plant' : 'animal');
    if (speciesPanel) {
      speciesPanel.querySelectorAll('.species-card').forEach(function (c) {
        c.classList.toggle('selected', c.getAttribute('data-id') === id);
      });
    }
    var detail = $('speciesDetail');
    if (detail) {
      var terrainText = sp.type === 'plant'
        ? Object.keys(sp.terrain).filter(function (t) { return sp.terrain[t] > 0.05; })
            .sort(function (a, b) { return sp.terrain[b] - sp.terrain[a]; })
            .map(function (t) { return SPEC.TERRAIN_NAMES[t]; }).join('、')
        : sp.terrain.map(function (t) { return SPEC.TERRAIN_NAMES[t]; }).join('、');
      var diet = sp.type === 'herbivore' ? '食：' + sp.diet.map(function (x) { return SPEC.byId(x).name; }).join('、')
        : sp.type === 'predator' ? '猎：' + sp.prey.map(function (x) { return SPEC.byId(x).name; }).join('、')
        : '生产者';
      detail.innerHTML = '<div class="detail-name">' + sp.emoji + ' ' + sp.name + '</div>' +
        '<div class="detail-desc">' + sp.desc + '</div>' +
        '<div class="detail-stats">' +
        '<span>栖息地：' + terrainText + '</span>' +
        '<span>温度 ' + sp.tempMin + '~' + sp.tempMax + '℃ · 湿度 ' + sp.moistMin + '~' + sp.moistMax + '</span>' +
        '<span>' + diet + '</span>' +
        '</div>';
    }
  }

  // ---------- 工具栏 ----------
  function bindToolbar() {
    if (!toolBar) return;
    toolBar.querySelectorAll('[data-tool]').forEach(function (b) {
      b.addEventListener('click', function () {
        var tool = b.getAttribute('data-tool');
        setTool(tool);
        if (tool === 'remove') flashTip('拖动画笔清除植物与动物');
        if (tool === 'dig') flashTip('从水边向外画渠，四向接通最多 18 格。灌溉邻地，渠底会流失养分。');
        if (tool === 'fill') flashTip('填平渠道回收额度。下游断流后会变成土色。');
        if(tool==='cistern') flashTip('在渠上建池或拆池。满池可在断流时供水 6 个月，最远覆盖 9 格。');
        if(tool==='pump') flashTip('点选水渠架设或拆除水车。养分达到 14% 时，水压恢复到 18 格。');
    if (tool === 'irrigate') flashTip('局部消耗 12% 养分，保水六个月，已覆盖的地块不会重复消耗');
        if (tool === 'fertilize') flashTip('施肥提升土壤养分');
      });
    });
  }

  // ---------- 目标面板 ----------
  function renderObjectives() {
    if (!objPanel) return;
    if (G.mode === 'sandbox') {
      objPanel.innerHTML = '<div class="obj-none">🔬 沙盒模式：自由放置物种，观察演化。目标：让 8 种以上物种共存并保持稳定。</div>';
      return;
    }
    if (G.mode !== 'campaign') {
      objPanel.innerHTML = '<div class="obj-none">章节目标即将加载…</div>';
      return;
    }
    // 尚未满一年时先展示章节目标清单（避免开局显示「即将加载」）
    if (!G.chResult) {
      var pending = CHAPTERS.byNo(G.chapter);
      if (!pending) { objPanel.innerHTML = '<div class="obj-none">章节目标即将加载…</div>'; return; }
      objPanel.innerHTML = '<div class="obj-head">📋 ' + pending.title + ' · 目标</div>' +
        pending.objectives.map(function (o) {
          return '<div class="obj-item"><span class="obj-ck">⏳</span>' +
            '<span class="obj-desc">' + o.desc + '</span>' +
            '<div class="obj-bar"><div class="obj-fill" style="width:0%"></div></div></div>';
        }).join('') +
        '<div class="obj-foot">演化满一年后开始结算进度…</div>';
      return;
    }
    var ch = G.chResult.chapter;
    var html = '<div class="obj-head">📋 ' + ch.title + ' · 目标</div>';
    html += Object.keys(G.chResult.objectives).map(function (k) {
      var o = G.chResult.objectives[k];
      return '<div class="obj-item' + (o.done ? ' done' : '') + '">' +
        '<span class="obj-ck">' + (o.done ? '✅' : '⏳') + '</span>' +
        '<span class="obj-desc">' + o.desc + '</span>' +
        '<div class="obj-bar"><div class="obj-fill" style="width:' + Math.round(o.prog * 100) + '%"></div></div>' +
        '</div>';
    }).join('');
    html += '<div class="obj-foot">' + (G.chResult.allDone ? '🎉 全部完成！请前往结算。' : '继续演化，直到目标全部点亮…') + '</div>';
    objPanel.innerHTML = html;
  }

  // ---------- 指标面板 ----------
  function renderMetrics() {
    if (!metricPanel || !G.sim) return;
    var st = G.sim.getStats();
    var plantsPct = Math.round(plantCoverage(G.sim) * 100);
    var alive = st.aliveSpecies;
    metricPanel.innerHTML =
      '<div class="metric"><span class="m-label">通水 / 渠长</span><span class="m-val">'+G.sim.supplied+' / '+G.sim.channelCount+' · 额度 72</span></div>' +
      (G.sim.cisterns.includes(1)?'<div class="metric"><span class="m-label">各池储量 · 月</span><span class="m-val">'+
        Array.from(G.sim.cisterns,(v,i)=>v?(G.sim.releasing[i]?'↓':'')+G.sim.reserve[i]+'/6':'').filter(Boolean).join(' · ')+'</span></div>':'')+
      '<div class="metric"><span class="m-label">总生物量</span><span class="m-val">' + fmt(st.totalBiomass, 0) + '</span></div>' +
      '<div class="metric"><span class="m-label">植物覆盖</span><span class="m-val">' + plantsPct + '%</span></div>' +
      '<div class="metric"><span class="m-label">动物个体</span><span class="m-val">' + st.animalsTotal + '</span></div>' +
      '<div class="metric"><span class="m-label">物种多样性</span><span class="m-val">' + alive + ' 种</span></div>' +
      '<div class="metric"><span class="m-label">稳定性</span><span class="m-val">' + fmt(st.stability, 2) + '</span>' +
      '<div class="mini-bar"><div style="width:' + Math.round(st.stability * 100) + '%"></div></div></div>' +
      '<div class="metric"><span class="m-label">气温 / 降水</span><span class="m-val">' + fmt(st.temp, 0) + '℃ / ' + fmt(st.rain, 2) + '</span></div>' +
      '<div class="metric"><span class="m-label">土壤养分</span><span class="m-val">' + fmt(st.nutrientsAvg, 2) + '</span></div>' +
      (st.activeEvents.length ? '<div class="event-alert">' + st.activeEvents.map(function (e) { return '⚠️ ' + e.name; }).join('<br>') + '</div>' : '');
  }

  // ---------- 日志 ----------
  function renderLog() {
    if (!logPanel || !G.sim) return;
    var logs = G.sim.log.slice(-6).reverse();
    logPanel.innerHTML = logs.map(function (l) {
      return '<div class="log-line ' + l.kind + '">' + l.text + '</div>';
    }).join('') || '<div class="log-line">等待事件…</div>';
  }

  // ---------- 成就 ----------
  var ACHIEVEMENTS = {
    first_plant: { icon: '🌱', name: '初次播种', desc: '亲手种下第一株植物' },
    green_50: { icon: '🌍', name: '绿意盎然', desc: '植物覆盖率一度达到 50%' },
    herd: { icon: '🐇', name: '牧群建立', desc: '食草动物总数超过 100' },
    web3: { icon: '🕸️', name: '三层食物网', desc: '植物 + 食草 + 捕食同时存在' },
    apex_boom: { icon: '🐺', name: '顶级繁衍', desc: '捕食者总数超过 30' },
    ice_survivor: { icon: '❄️', name: '冰期幸存者', desc: '在冰期事件中存活下来' },
    vine_defender: { icon: '🪢', name: '藤蔓克星', desc: '把入侵藤蔓压制到 10% 以下' },
    biodiversity_8: { icon: '🌈', name: '生物多样性', desc: '8 种物种同时存活' },
    stable_90: { icon: '🛡️', name: '稳固方舟', desc: '生态系统稳定性达到 0.9' },
    centurion: { icon: '⏳', name: '百年守望', desc: '生态运行满 100 年' },
    cascade: { icon: '🦅', name: '营养级联', desc: '见证捕食者压低谷食草动物（第 3 章）' },
    ark_architect: { icon: '🏆', name: '方舟建筑师', desc: '完成全部 6 章剧情' }
  };

  function unlock(id) {
    var a = ACHIEVEMENTS[id];
    if (!a || G.achievements[id]) return;
    G.achievements[id] = true;
    persistAchievements();
    var t = el('div', 'ach-toast', a.icon + ' 成就解锁：' + a.name);
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }

  // ---------- 图鉴 ----------
  function showBook() {
    var wrap = el('div', 'modal-overlay', '<div class="menu-card book-card">' +
      '<div class="book-tabs"><button class="tab active" data-t="species">物种图鉴</button><button class="tab" data-t="concept">生态学知识</button></div>' +
      '<div id="bookBody" class="book-body"></div>' +
      '<div class="menu-btns"><button class="btn" data-close="1">关闭</button></div></div>');
    document.body.appendChild(wrap);
    var body = wrap.querySelector('#bookBody');
    function renderSpecies() {
      body.innerHTML = '<div class="book-grid">' + SPEC.ALL.map(function (sp) {
        var meta;
        if (sp.type === 'plant') meta = '生产者 · 能量 ' + sp.food + (sp.growth ? ' · 生长 ' + fmt(sp.growth * 100, 0) + '%' : '');
        else if (sp.type === 'herbivore') meta = '食草动物 · 体型 ' + fmt(sp.M, 1);
        else if (sp.type === 'predator') meta = '捕食者 · 体型 ' + fmt(sp.M, 1);
        else meta = '分解者 · 尸体 → 养分（系统自动运作）';
        return '<div class="book-species' + (sp.invasive ? ' invasive' : '') + '">' +
          '<div class="bs-head">' + sp.emoji + ' ' + sp.name + (sp.invasive ? ' ⚠️' : '') + '</div>' +
          '<div class="bs-desc">' + sp.desc + '</div>' +
          '<div class="bs-meta">' + meta +
          (sp.unlock > 0 && sp.unlock <= 6 ? ' · 第 ' + sp.unlock + ' 章解锁' : '') + '</div></div>';
      }).join('') + '</div>';
    }
    function renderConcept() {
      body.innerHTML = '<div class="book-grid concepts">' + KNOW.CONCEPTS.map(function (k) {
        return '<div class="book-concept">' +
          '<div class="bs-head">' + k.icon + ' ' + k.title + ' <span class="unlock-tag">第 ' + k.unlock + ' 章</span></div>' +
          '<div class="bs-desc">' + k.text + '</div>' +
          '<div class="bs-see">🔍 ' + k.howToSee + '</div></div>';
      }).join('') + '</div>';
    }
    renderSpecies();
    wrap.querySelectorAll('.tab').forEach(function (b) {
      b.addEventListener('click', function () {
        wrap.querySelectorAll('.tab').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        if (b.getAttribute('data-t') === 'species') renderSpecies(); else renderConcept();
      });
    });
    wrap.querySelector('[data-close]').addEventListener('click', function () { wrap.remove(); });
  }

  // ---------- 存档面板 ----------
  function showSavePanel() {
    var wrap = el('div', 'modal-overlay', '<div class="menu-card small">' +
      '<h2>💾 存档与种子</h2>' +
      '<div class="ch-intro">种子：<code></code></div>' +
      '<div class="ch-intro">当前：' + (G.mode === 'campaign' ? '第 ' + G.chapter + ' 章' : '沙盒') + ' · 已记录 ' + G.actions.length + ' 个操作（可完整重放）</div>' +
      '<div class="menu-btns">' +
      '<button class="btn primary" data-a="save">保存</button>' +
      '<button class="btn" data-a="close">关闭</button>' +
      '</div></div>');
    document.body.appendChild(wrap);
    wrap.querySelector('code').textContent = G.seed;
    wrap.querySelector('[data-a="save"]').addEventListener('click', function () {
      var ok = saveGame();
      wrap.querySelector('.ch-intro').textContent = ok ? '✅ 已保存到浏览器' : '⚠️ 保存失败（存储已满或不可用）';
    });
    wrap.querySelector('[data-a="close"]').addEventListener('click', function () { wrap.remove(); });
  }

  // ---------- 读档 ----------
  async function loadGame() {
    if (!SaveFile.validate(G.saveData)) { G.saveData = null; showMenu(); return; }
    // Playing after a restore must not mutate the checkpoint or consume its pending events.
    var d = JSON.parse(JSON.stringify(G.saveData));
    const overlay = el('div', 'modal-overlay', '<div class="menu-card small"><h2>正在恢复方舟</h2>' +
      '<p role="status"></p><button class="btn">返回主菜单</button></div>');
    document.body.appendChild(overlay);
    let cancelled = false;
    overlay.querySelector('button').onclick = function () { cancelled = true; };
    const progress = overlay.querySelector('p');
    try {
      const sim = await replay(d, function (month) {
        progress.textContent = '重放生态记录　' + month + ' / ' + d.month + ' 月';
        return !cancelled;
      });
      if (!sim || cancelled) { showMenu(); return; }
      resumeGame(d, sim);
    } catch (error) {
      console.warn('无法重放方舟记录', error);
      showMenu();
      const message = document.querySelector('[data-act="continue"]');
      if(message) message.textContent = '记录无法恢复 · 重试';
    } finally { overlay.remove(); }
  }

  function resumeGame(d, sim) {
    G.mode = d.mode; G.chapter = d.chapter; G.seed = d.seed;
    G.eventChance = typeof d.eventChance === 'number' ? d.eventChance : 0.014;
    G.stars = (d.stars && typeof d.stars === 'object') ? d.stars : {};
    G.actions = d.actions;
    G.sim = sim;
    G.chResult = null;
    G.chState = G.mode === 'campaign' ? SaveFile.deserializeState(d.chState) : null;
    G.scripted = Array.isArray(d.scripted) ? d.scripted : [];
    G.vinePeak = typeof d.vinePeak === 'number' ? d.vinePeak : 0;
    if (G.clock) G.clock.acc = 0;
    setPaused(true);
    els.chapterPill.textContent = G.mode === 'campaign' ? CHAPTERS.byNo(G.chapter).title : '🔬 沙盒模式';
    if (G.mode === 'campaign' && G.chState) {
      G.chResult = CHAPTERS.update(G.chapter, G.sim, G.chState);
    }
    renderSpeciesList();
    renderObjectives();
    renderMetrics();
    renderLog();
    updateClock();
  }

  // Reconstruct into a private simulation. Yield during long histories so that
  // returning to the menu never leaves a half-replayed simulation in G.
  async function replay(d, report) {
    const sim = SIM.createSim({
      seed: d.seed + (d.mode === 'campaign' ? ':ch' + d.chapter : ''),
      w: 84, h: 54, eventChance: d.eventChance ?? 0.014
    });
    const actions = d.actions.slice().sort((a,b) => a.m - b.m);
    let cursor = 0;
    for (;;) {
      if (!report(sim.month)) return null;
      const stop = performance.now() + 10;
      do {
        const a = actions[cursor];
        if (!a || a.m > sim.month) {
          if (sim.month >= d.month) return sim;
          sim.step();
          continue;
        }
        cursor++;
        switch (a.a) {
          case 'paint': sim.paintAt(a.id,a.x,a.y,0.4); break;
          case 'remove': sim.removeAt(a.x,a.y,1.6); break;
          case 'dig': case 'fill': sim.dig(a.x,a.y,a.a==='fill'); break;
          case 'cistern': sim.cistern(a.x,a.y); break;
          case 'pump': sim.pump(a.x,a.y); break;
          case 'irrigate': sim.irrigateAt(a.x,a.y); break;
          case 'fertilize': sim.fertilizeAt(a.x,a.y,2); break;
          case 'event': sim.triggerEvent(a.ev); break;
          default: throw new Error('未知的方舟记录');
        }
      } while (performance.now() < stop);
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
  }

  // ---------- 顶部按钮 ----------
  function setPaused(paused) {
    G.paused = paused;
    if (els.btnPause) els.btnPause.textContent = paused ? '▶' : '⏸';
    var veil = $('pauseVeil');
    if (veil) veil.classList.toggle('hidden', !paused || G.mode === 'menu' || !G.sim);
  }

  function bindUI() {
    bindCanvas();
    bindToolbar();
    if (els.btnPause) els.btnPause.addEventListener('click', function () { setPaused(!G.paused); });
    [['btnSpeed1', 1], ['btnSpeed2', 2], ['btnSpeed4', 4], ['btnSpeed8', 8], ['btnSpeed16', 16]].forEach(function (pair) {
      var b = $(pair[0]);
      if (!b) return;
      b.addEventListener('click', function () {
        G.speed = pair[1];
        Timeflow.setSpeed(G.clock, pair[1]);
        document.querySelectorAll('.speed-btn').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
      });
    });
    els.btnBook.addEventListener('click', showBook);
    els.btnSave.addEventListener('click', showSavePanel);
    els.btnSound.addEventListener('click', function () {
      var m = !Audio.isMuted();
      Audio.setMuted(m);
      els.btnSound.textContent = m ? '🔇' : '🔊';
    });
    els.btnMenu.addEventListener('click', function () {
      if (G.mode === 'menu' || document.querySelector('.modal-overlay')) return;
      const wasPaused = G.paused;
      setPaused(true);
      const wrap = el('div','modal-overlay','<div class="menu-card small"><h2>返回主菜单</h2>' +
        '<p role="status">保存将替换上次记录。直接返回会丢弃未保存的进度。</p><div class="menu-btns">' +
        '<button class="btn primary" data-exit="save">保存并返回</button>' +
        '<button class="btn" data-exit="discard">直接返回</button>' +
        '<button class="btn" data-exit="cancel">继续游玩</button></div></div>');
      document.body.appendChild(wrap);
      wrap.querySelector('[data-exit="cancel"]').focus();
      wrap.onclick = function (event) {
        const choice = event.target.dataset.exit;
        if (!choice) return;
        if (choice === 'save' && !saveGame()) {
          wrap.querySelector('[role=status]').textContent = '保存失败，请检查浏览器可用空间。';
          return;
        }
        wrap.remove();
        if (choice === 'cancel') setPaused(wasPaused);
        else showMenu();
      };
    });
    // 键盘：空格/1-5/静音/图鉴/存档
    window.addEventListener('keydown', function (e) {
      if (!G.sim || G.mode === 'menu' || document.querySelector('[data-exit]')) return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.code === 'Space' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        setPaused(!G.paused);
        return;
      }
      if (e.key >= '1' && e.key <= '5') {
        var speeds = [1, 2, 4, 8, 16];
        var b = $('btnSpeed' + speeds[Number(e.key) - 1]);
        if (b) b.click();
      } else if (e.key === 'm' || e.key === 'M') {
        els.btnSound.click();
      } else if (e.key === 'b' || e.key === 'B') {
        showBook();
      } else if (e.key === 's' || e.key === 'S') {
        showSavePanel();
      } else if (e.key === 'Escape') {
        els.btnMenu.click();
      }
    });
    Audio.setMuted(false);
    els.btnSound.textContent = '🔊';
  }

  // ---------- 启动 ----------
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
