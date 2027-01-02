/* ============================================================
 * NETIME · 谜题状态机（浏览器 / Node 通用）
 * 时间密钥 / 线索档案 / 提示链 / 成就 / 存档
 * ============================================================ */
(function (global) {
  'use strict';

  var Story = global.Story || {};

  function now() {
    return new Date().toLocaleString('zh-CN', { hour12: false });
  }

  function defaultState() {
    var eras = (Story.ERAS || []).map(function (e) {
      return e.id;
    });
    var unlocked = {};
    if (eras.length) unlocked[eras[0]] = true;
    return {
      version: 1,
      eraUnlocked: unlocked, // era -> bool
      keysFound: {}, // era -> char
      keyOrder: [], // [era...] 找到顺序
      passwordUnlocked: false,
      clues: [], // {id,title,text,time,era}
      visitedPages: [], // [pageId]
      hintsUsed: {}, // era -> count
      sourceViewed: [],
      analyzed: [],
      replies: [],
      pins: [], // [pageId]
      achievements: [], // [achievement id]
      lastPage: '',
      noteDraft: '',
      notes: [], // 玩家自记
    };
  }

  var SAVE_KEY = 'netime-save-v1';

  // 隐私模式 / 禁用 Cookie 时，连访问 localStorage 属性本身都可能抛错
  function getStore() {
    try {
      var s = global.localStorage;
      return s && typeof s === 'object' ? s : null;
    } catch (e) {
      return null;
    }
  }

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }
  function strArray(v) {
    return Array.isArray(v)
      ? v.filter(function (x) {
          return typeof x === 'string';
        })
      : [];
  }
  function boolMap(v) {
    var out = {};
    if (isPlainObject(v)) {
      Object.keys(v).forEach(function (k) {
        if (typeof v[k] === 'boolean') out[k] = v[k];
      });
    }
    return out;
  }
  function strMap(v) {
    var out = {};
    if (isPlainObject(v)) {
      Object.keys(v).forEach(function (k) {
        if (typeof v[k] === 'string') out[k] = v[k];
      });
    }
    return out;
  }
  function countMap(v) {
    var out = {};
    if (isPlainObject(v)) {
      Object.keys(v).forEach(function (k) {
        if (typeof v[k] === 'number' && isFinite(v[k]) && v[k] >= 0) out[k] = Math.floor(v[k]);
      });
    }
    return out;
  }

  // 读存档：JSON 损坏 / 字段类型不对 / 被别的脚本写坏，一律清洗后回退，绝不让存档把游戏搞崩
  function load() {
    var d = defaultState();
    var store = getStore();
    var raw = null;
    if (store && typeof store.getItem === 'function') {
      try {
        raw = store.getItem(SAVE_KEY);
      } catch (e) {
        raw = null;
      }
    }
    if (!raw) return d;
    var st;
    try {
      st = JSON.parse(raw);
    } catch (e) {
      return d;
    }
    if (!isPlainObject(st)) return d;

    if (typeof st.version === 'number' && isFinite(st.version)) d.version = st.version;
    var unlocked = boolMap(st.eraUnlocked);
    var first = (Story.ERAS || [])[0];
    if (first) unlocked[first.id] = true; // 第一段年代始终可用，否则玩家无路可走
    d.eraUnlocked = unlocked;
    d.keysFound = strMap(st.keysFound);
    d.keyOrder = strArray(st.keyOrder);
    d.passwordUnlocked = st.passwordUnlocked === true;
    d.clues = (Array.isArray(st.clues) ? st.clues : [])
      .filter(function (c) {
        return isPlainObject(c) && typeof c.id === 'string';
      })
      .map(function (c) {
        return {
          id: c.id,
          era: typeof c.era === 'string' ? c.era : '',
          title: typeof c.title === 'string' ? c.title : '',
          text: typeof c.text === 'string' ? c.text : '',
          pageId: typeof c.pageId === 'string' ? c.pageId : '',
          time: typeof c.time === 'string' ? c.time : '',
        };
      });
    d.visitedPages = strArray(st.visitedPages);
    d.hintsUsed = countMap(st.hintsUsed);
    d.sourceViewed = strArray(st.sourceViewed);
    d.analyzed = strArray(st.analyzed).filter((id) => Object.hasOwn(CASES, id) && CASES[id].tool);
    d.pins = strArray(st.pins).filter((id) => d.clues.some((c) => c.id === id));
    d.replies = strArray(st.replies).filter((x) => x.trim() && x.length <= 500);
    d.achievements = strArray(st.achievements);
    if (typeof st.lastPage === 'string') d.lastPage = st.lastPage.slice(0, 2048);
    if (typeof st.noteDraft === 'string') d.noteDraft = st.noteDraft;
    d.notes = (Array.isArray(st.notes) ? st.notes : [])
      .filter(function (n) {
        return isPlainObject(n) && typeof n.text === 'string';
      })
      .map(function (n) {
        var note = { text: n.text, time: typeof n.time === 'string' ? n.time : '' };
        if (typeof n.page === 'string') note.page = n.page.slice(0, 512);
        return note;
      });
    return d;
  }

  function save(state) {
    var store = getStore();
    if (store && typeof store.setItem === 'function') {
      try {
        store.setItem(SAVE_KEY, JSON.stringify(state));
        return true;
      } catch (e) {
        return false;
      }
    }
    return false;
  }

  function erase() {
    var store = getStore();
    if (store && typeof store.removeItem === 'function') {
      try {
        store.removeItem(SAVE_KEY);
      } catch (e) {
        /* 忽略 */
      }
    }
  }

  // Evidence always refers to the original in-game document, never to player markup.
  const CASES = {
    1995: {
      page: 'e1995_guestbook',
      tool: 'rot13',
      name: '跨年留言',
      trail: 'e1995_bbs_thread',
      labels: ['阅读夜猫子 BBS 告别帖', '找到顾言的留言板', '分析跨年留言', '验证第一枚密钥'],
    },
    2000: {
      page: 'e2000_lab',
      tool: 'morseDec',
      name: '源码注释',
      source: true,
      destination: 'e2000_lab_radio',
      labels: ['访问顾言的电子实验室', '查看网页源码', '分析注释中的信号', '前往隐藏电台', '验证第二枚密钥'],
    },
    2005: {
      page: 'e2005_blog',
      tool: 'acrostic',
      name: '博客正文',
      labels: ['找到《再见，互联网》', '分析六个段落的排列', '从评论中确认密钥'],
    },
    2010: {
      page: 'e2010_forum',
      tool: 'b64dec',
      name: '旧账号签名',
      destination: 'e2010_keeper',
      labels: ['阅读跨年夜寻人帖', '分析第三楼的签名', '搜寻签名对应的账号', '验证第四枚密钥'],
    },
    2025: {
      page: 'e2025_signal',
      labels: ['打开档案馆的信号页', '按年代拼出完整口令', '给三十年前的顾言回信'],
    },
  };
  function specimen(era) {
    const c = CASES[era],
      html = global.NetSites?.SITES[c?.page]?.html || '';
    switch (era) {
      case '1995':
        return html.match(/Gur svefg[^<]+/)?.[0].trim() || '';
      case '2000':
        return html.match(/([.\-]{3,}[.\- /]+?)\s*-->/)?.[1].trim() || '';
      case '2005':
        return Array.from(html.matchAll(/<p>([^<]+)<\/p>/g), (m) => m[1])
          .slice(0, 6)
          .join('\n');
      case '2010':
        return html.match(/<b>(b2J\w+)<\/b>/)?.[1] || '';
      default:
        return '';
    }
  }
  function readyToRead(era) {
    const c = CASES[era],
      s = Puzzle.state;
    return (
      !!c?.tool &&
      Puzzle.isEraUnlocked(era) &&
      s.visitedPages.includes(c.page) &&
      (!c.source || s.sourceViewed.includes(c.page))
    );
  }
  function analyze(era, tool, raw) {
    const c = CASES[era],
      target = specimen(era);
    if (!target || !readyToRead(era) || tool !== c.tool || String(raw).replace(/\r/g, '').trim() !== target)
      return false;
    if (!Puzzle.state.analyzed.includes(era)) {
      Puzzle.state.analyzed.push(era);
      Puzzle.save();
    }
    return true;
  }
  function steps(era) {
    const c = CASES[era],
      s = Puzzle.state;
    if (!c) return [];
    const found = (id) => s.visitedPages.includes(id);
    const solved = Puzzle.isEraSolved(era);
    const flags = [];
    if (c.trail) flags.push([found(c.trail), c.trail]);
    flags.push([found(c.page), c.page]);
    if (c.source) flags.push([s.sourceViewed.includes(c.page), c.page]);
    if (c.tool) flags.push([s.analyzed.includes(era), c.page]);
    if (c.destination) flags.push([found(c.destination), c.destination]);
    if (era === '2025')
      flags.push([s.passwordUnlocked, 'e2025_final'], [!!s.replies.length, 'e1995_guestbook']);
    else flags.push([solved, null]);
    return flags.map(([done, page], i) => ({ label: c.labels[i], done: !!done, page }));
  }
  function confirmEvidence(era, input) {
    if (era === '2025') {
      if (!Puzzle.state.visitedPages.includes(CASES[era].page) || !Puzzle.isEraUnlocked(era))
        return { ok: false, message: '请打开档案馆的信号页。' };
      return Puzzle.submitPassword(input);
    }
    const missing = steps(era)
      .slice(0, -1)
      .find((x) => !x.done);
    if (missing && !Puzzle.isEraSolved(era))
      return { ok: false, message: '还缺一条证据，请先' + missing.label };
    return Puzzle.submitKey(era, input);
  }
  function reply(text) {
    const body = String(text || '').trim();
    if (!body || body.length > 500 || !Puzzle.state.passwordUnlocked) return false;
    Puzzle.state.replies.push(body);
    Puzzle.save();
    return true;
  }

  var Puzzle = {
    CASES,
    steps,
    specimen,
    analyze,
    confirmEvidence,
    reply,
    state: null,
    init: function () {
      Puzzle.state = load();
      return Puzzle.state;
    },
    reset: function () {
      Puzzle.state = defaultState();
      erase();
      save(Puzzle.state);
      return Puzzle.state;
    },
    save: function () {
      return (Puzzle.saved = save(Puzzle.state));
    },

    /* ---------- 年代解锁 ---------- */
    isEraUnlocked: function (era) {
      return !!Puzzle.state.eraUnlocked[era];
    },
    isEraSolved: function (era) {
      return !!Puzzle.state.keysFound[era];
    },

    /* ---------- 密钥提交 ---------- */
    // 1995-2010：提交单字密钥；2025：提交完整口令
    submitKey: function (era, value) {
      var input = String(value || '').trim();
      if (era === '2025') return Puzzle.submitPassword(input);

      var expect = (Story.KEYS || {})[era];
      if (!expect) return { ok: false, message: '这个年代不需要密钥。' };
      if (!Puzzle.state.eraUnlocked[era])
        return { ok: false, message: era + ' 年的网络还没有解锁，先找回上一段年代的时间密钥。' };
      if (Puzzle.state.keysFound[era])
        return { ok: false, message: '第 ' + expect.index + ' 枚密钥已经找到过了。' };
      if (input !== expect.char) {
        return { ok: false, message: '密钥校验失败：不对，再想想。（提示：可以点「提示」）' };
      }
      // 成功
      Puzzle.state.keysFound[era] = expect.char;
      Puzzle.state.keyOrder.push(era);
      var next = Puzzle.nextEra(era);
      if (next) {
        Puzzle.state.eraUnlocked[next] = true;
        Puzzle.award('key' + expect.index);
      }
      // 全部年代解锁 → 成就
      var eras = (Story.ERAS || []).map(function (e) {
        return e.id;
      });
      if (
        eras.every(function (e) {
          return Puzzle.state.eraUnlocked[e];
        })
      ) {
        Puzzle.award('era5');
      }
      Puzzle.save();
      return {
        ok: true,
        next: next,
        message:
          '第 ' +
          expect.index +
          ' 枚密钥「' +
          expect.char +
          '」验证通过！' +
          (next ? ' ' + next + ' 年的网络已解锁。' : ''),
      };
    },

    submitPassword: function (value) {
      var input = String(value || '').trim();
      if (Puzzle.state.passwordUnlocked) return { ok: true, message: '信号已经解锁过了。' };
      if (input !== Story.PASSWORD) {
        return { ok: false, message: '口令错误。四个字，从 1995 到 2010，一路念下来。' };
      }
      Puzzle.state.passwordUnlocked = true;
      Puzzle.award('final');
      Puzzle.save();
      return { ok: true, message: '口令正确——锁开了。' };
    },

    // 下一个年代 id
    nextEra: function (era) {
      var eras = (Story.ERAS || []).map(function (e) {
        return e.id;
      });
      var i = eras.indexOf(era);
      if (i < 0 || i + 1 >= eras.length) return null;
      return eras[i + 1];
    },

    /* ---------- 线索档案 ---------- */
    addClue: function (page) {
      if (!page || !page.clue) return null;
      var exists = Puzzle.state.clues.some(function (c) {
        return c.id === page.clue.id;
      });
      if (exists) return null;
      var clue = {
        id: page.clue.id,
        era: page.era,
        title: page.clue.title,
        text: page.clue.text,
        pageId: page.id,
        time: now(),
      };
      Puzzle.state.clues.push(clue);
      Puzzle.save();
      return clue;
    },

    /* ---------- 访问记录 ---------- */
    visit: function (pageId) {
      if (!pageId) return false;
      if (Puzzle.state.visitedPages.indexOf(pageId) >= 0) return false;
      Puzzle.state.visitedPages.push(pageId);
      Puzzle.save();
      return true;
    },

    /* ---------- 提示 ---------- */
    useHint: function (era) {
      var all = (Story.HINTS || {})[era] || [];
      var used = Puzzle.state.hintsUsed[era] || 0;
      if (used >= all.length) return null;
      Puzzle.state.hintsUsed[era] = used + 1;
      Puzzle.save();
      return all[used];
    },

    /* ---------- 成就 ---------- */
    award: function (id) {
      if (Puzzle.state.achievements.indexOf(id) >= 0) return false;
      Puzzle.state.achievements.push(id);
      Puzzle.save();
      return true;
    },
    hasAchievement: function (id) {
      return Puzzle.state.achievements.indexOf(id) >= 0;
    },

    /* ---------- 笔记 ---------- */
    addNote: function (text, page) {
      var t = String(text || '').trim();
      if (!t) return null;
      var note = { text: t, time: now() };
      if (page) note.page = String(page).slice(0, 512);
      Puzzle.state.notes.push(note);
      Puzzle.save();
      return note;
    },
    removeNote: function (idx) {
      if (idx >= 0 && idx < Puzzle.state.notes.length) {
        Puzzle.state.notes.splice(idx, 1);
        Puzzle.save();
      }
    },
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Puzzle;
  } else {
    global.NetPuzzle = Puzzle;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
