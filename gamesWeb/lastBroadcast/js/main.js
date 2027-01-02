(() => {
  'use strict';
  const { data, engine, storage, synth } = window.LB;
  const $ = (id) => document.getElementById(id);
  const on = (id, fn, event = 'click') => $(id).addEventListener(event, fn);
  const show = (id, visible) => $(id).classList.toggle('hidden', !visible);
  const esc = (t) => String(t).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const read = (key) => {
    try {
      return JSON.parse(storage.get('lb-' + key));
    } catch {
      return null;
    }
  };
  const list = (key) => {
    const a = read(key);
    return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : [];
  };
  const put = (k, v) => storage.set('lb-' + k, JSON.stringify(v));
  const last = engine.TURN_COUNT - 1,
    mhz = (n) => (n / 10).toFixed(1);
  let game,
    history,
    band,
    crank,
    menu,
    ready = false,
    timer,
    lastVol = 70,
    playing = '',
    snapshot;
  function toast(message) {
    $('toast').textContent = message;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => ($('toast').textContent = ''), 3900);
  }
  function applyAmbient() {
    if (!game || game.done) {
      synth.ambientOff();
      return;
    }
    var t = game.turn;
    var p, noise;
    if (t <= 2) {
      p = { gain: 0.05, filterFreq: 800, lfoRate: 0.2 };
      noise = 0.05;
    } else if (t <= 4) {
      p = { gain: 0.09, filterFreq: 420, lfoRate: 0.3 };
      noise = 0.06;
    } else if (t === 5) {
      p = { gain: 0.11, filterFreq: 700, lfoRate: 0.9 };
      noise = 0.09;
    } else if (t <= 7) {
      p = { gain: 0.11, filterFreq: 2600, lfoRate: 0.25 };
      noise = 0.06;
    } else if (t <= 9) {
      p = { gain: 0.14, filterFreq: 160, lfoRate: 0.4 };
      noise = 0.03;
    } else {
      p = { gain: 0.06, filterFreq: 900, lfoRate: 0.18 };
      noise = 0.04;
    }
    synth.setAmbient(p);
    synth.setNoise(noise); // 底噪随剧情起伏：军队切频最吵，停电后最安静
  }

  var ACH = [
    { id: 'night1', name: '第一夜', desc: '完成一次完整的广播' },
    { id: 'nosilence', name: '从不沉默', desc: '一整夜没有沉默过' },
    { id: 'allhope', name: '全员振作', desc: '结束时有 10 位以上听众心情 ≥ 60' },
    { id: 'truth', name: '真相行者', desc: '说出过 3 次真相' },
    { id: 'request', name: '点歌大师', desc: '满足 3 次听众点播' },
    { id: 'endings', name: '结局收藏家', desc: '解锁全部 9 个结局' },
  ];

  function achDone() {
    try {
      var list = JSON.parse(storage.get('lb-ach') || '[]');
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }
  function achSave(list) {
    storage.set('lb-ach', JSON.stringify(list));
  }

  function achMet(id) {
    if (!game) return false;
    if (id === 'night1') return game.done;
    if (id === 'nosilence') return game.done && game.flags.silenceCount === 0;
    if (id === 'allhope')
      return (
        game.done &&
        Object.keys(game.chars).filter(function (k) {
          return game.chars[k].hope >= 60;
        }).length >= 10
      );
    if (id === 'truth') return game.flags.truthCount >= 3;
    if (id === 'request') return (game.flags.requestsFulfilled || 0) >= 3;
    if (id === 'endings') {
      try {
        return JSON.parse(storage.get('lb-endings') || '[]').length >= 9;
      } catch (e) {
        return false;
      }
    }
    return false;
  }

  function checkAch() {
    if (!game) return;
    var list = achDone();
    ACH.forEach(function (a) {
      if (list.indexOf(a.id) < 0 && achMet(a.id)) {
        list.push(a.id);
        toast('🏅 成就解锁：「' + a.name + '」——' + a.desc);
      }
    });
    achSave(list);
    var chip = $('achChip');
    if (chip) {
      chip.textContent = '🏅 ' + list.length;
      chip.classList.toggle('hidden', list.length === 0);
    }
  }

  function initialize() {
    if (ready) return;
    synth.ensure();
    ready = true;
    applyAmbient();
    if (data.CALLS.some((c) => c.turn === game.turn)) synth.ring();
  }
  document.addEventListener('pointerdown', initialize);
  document.addEventListener('keydown', initialize);
  function volume(value) {
    const n = Number.isFinite(+value) ? Math.min(100, Math.max(0, +value)) : 80;
    $('vol').value = n;
    if (n) lastVol = n;
    $('mute').textContent = n ? '音量' : '静音';
    $('mute').setAttribute('aria-label', n ? '关闭声音' : '打开声音');
    $('mute').title = n ? '点击静音' : '恢复声音';
    synth.setVolume(n / 100);
  }
  volume(storage.get('lb-vol') ?? 80);
  function changeVol(n) {
    volume(n);
    storage.set('lb-vol', String($('vol').value));
  }
  on('vol', () => changeVol($('vol').value), 'input');
  on('mute', () => changeVol(+$('vol').value ? 0 : lastVol));

  // Frequency is always an integer in tenths of MHz.
  for (let i = 0; i <= 10; i++) {
    const tick = document.createElement('span');
    tick.style.left = i * 10 + '%';
    tick.textContent = 88 + i * 2;
    $('scale').appendChild(tick);
  }
  function tune() {
    const value = +$('tuner').value;
    const r = engine.reception(game, band, value);
    $('freq').textContent = mhz(value);
    $('marker').style.left = (r.target - 880) / 2 + '%';
    $('target').textContent =
      '目标 ' +
      mhz(r.target) +
      ' MHz　' +
      (r.target === value ? '已对准' : value > r.target ? '← 调低' : '调高 →');
    $('lock').textContent = ['失锁', '微弱', '锁定'][r.level];
    $('lock').style.color = ['#ff9475', '#ffd189', '#99ead2'][r.level];
    $('tuner').setAttribute('aria-valuetext', mhz(value) + ' 兆赫');
  }
  on('tuner', tune, 'input');
  for (const [id, d] of [
    ['down', -1],
    ['up', 1],
  ])
    on(id, () => {
      $('tuner').value = Math.min(1080, Math.max(880, +$('tuner').value + d));
      tune();
    });
  function relay(i = -1, hand = false) {
    band = i;
    crank = hand;
    const plan = engine.coverage(game),
      f = plan.follow;
    const target = engine.reception(game, i, 0);
    $('tuner').value = target.target + (i < 0 || target.steps === 2 ? 0 : (game.turn + i) % 2 ? 2 : -2);
    tune();
    $('charge').textContent = '备用电力　' + plan.charge + ' / 6';
    $('relay').innerHTML = '';
    const channels = [{ label: '全城' }, ...plan.districts];
    channels.forEach(({ label, cost }, j) => {
      const k = j - 1,
        btn = document.createElement('button'),
        steps = game.flags.stations?.[k] || 0;
      const note =
        k === -1
          ? '回充 1'
          : (f?.band === k ? '回电' : plan.demand === k ? '求援' : steps === 2 ? '已修复' : '耗电') +
            ' · ' +
            cost;
      btn.setAttribute('aria-pressed', String(i === k));
      btn.setAttribute('data-band', k);
      btn.innerHTML = label + '<span>' + note + '</span>';
      btn.addEventListener('click', () => relay(k));
      $('relay').appendChild(btn);
    });
    const help = $('help');
    let info = f
      ? plan.message + ' 剩 ' + f.left + ' 轮。'
      : i < 0
        ? '选择求援区转播，或保持全城广播回充电力。'
        : '';
    if (i >= 0)
      info +=
        plan.districts[i].label +
        (target.steps === 2 ? ' 已恢复供电。' : ' 校准 ' + target.steps + '/2。调到目标频率再播出。');
    if (i >= 0 && !hand && plan.charge < channels[i + 1].cost) info += ' 电量不足。';
    if (hand) info += ' 已接入手摇发电机，播出将消耗 12 精力。';
    help.textContent = info;
    if (plan.canCrank) {
      const btn = document.createElement('button');
      btn.id = 'crank';
      btn.textContent = hand ? '取消手摇' : '手摇发电';
      btn.addEventListener('click', () => (hand ? relay() : relay(f.band, true)));
      help.appendChild(btn);
    }
  }
  const songs = () => data.SONGS.filter((s) => !s.hidden || game.flags.memorialUnlocked);
  const button = (type, text, hint = '', cls = '', disabled = false, attrs = '') =>
    '<button ' +
    (disabled ? 'disabled' : 'data-act="' + type + '"') +
    ' ' +
    attrs +
    ' class="' +
    cls +
    '">' +
    text +
    (hint ? '<span>' + hint + '</span>' : '') +
    '</button>';
  const sign = (n) => (n > 0 ? '+' : '') + n;
  function controls(next = 'main') {
    const actions = $('actions'),
      phone = $('phone'),
      items = engine.availableActions(game);
    const opened = next !== 'main',
      final = game.turn === last;
    const keep = menu === next ? actions.scrollTop : 0;
    menu = next;
    phone.innerHTML = '';
    actions.classList.toggle('menu', opened || final);
    let html = opened ? button('back', '←　返回调度台', '', 'back') : '';
    if (final) {
      html =
        '<textarea id="words" rows="2" maxlength="120" placeholder="写下最后想说的话（可选）" aria-label="最后留言"></textarea>';
      for (const a of items) html += button('final:' + a.choice, a.label, a.hint, 'wide');
    } else if (next === 'songs') {
      const favs = list('favs');
      const req = game.pendingRequest?.songId;
      const rank = (s) => (s.id === req ? 2 : favs.includes(s.id) ? 1 : 0);
      for (const s of songs().sort((a, b) => rank(b) - rank(a))) {
        const fav = favs.includes(s.id),
          locked = s.unlockTurn > game.turn;
        const hint = locked
          ? data.TURNS[s.unlockTurn].label + ' 解锁'
          : s.desc +
            '　希望 ' +
            sign(s.hope) +
            '　情绪 ' +
            sign(s.mood) +
            (engine.transition(game, s)?.text ? ' · ' + engine.transition(game, s).text : '');
        html +=
          '<div class="song">' +
          button('song:' + s.id, (req === s.id ? '点播 · ' : '') + s.title, hint, '', locked) +
          button(
            'fav',
            fav ? '★' : '☆',
            '',
            '',
            false,
            'data-id="' + s.id + '" aria-label="收藏' + s.title + '" aria-pressed="' + fav + '"'
          ) +
          '</div>';
      }
    } else if (next === 'news') {
      for (const [k, n] of Object.entries(data.NEWS)) html += button('news:' + k, n.label, n.text, 'wide');
    } else if (opened) {
      const signal = next === 'x' ? data.SIGNAL_X : data.SIGNAL_MILITARY;
      html += '<div>' + signal.text + '</div>';
      for (const o of signal.options) html += button('signal:' + next + ':' + o.id, o.label);
    } else {
      for (const a of items) {
        if (a.type === 'call') {
          const c = data.charById(a.caller),
            b = document.createElement('button');
          b.innerHTML =
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l4 5-2 3q2 4 6 6l3-2 5 4-2 3C11 22 2 13 2 5zM13 2v2q7 1 7 8h2Q22 3 13 2m0 5v2q2 0 3 3h2q0-4-5-5"/></svg><b>' +
            c.name +
            '</b><span>' +
            c.role +
            '</span><em>接听　↗</em>';
          b.addEventListener('click', () => act('call:' + c.id));
          phone.appendChild(b);
          html += button('call:' + c.id, '接听 · ' + c.name, '', 'wide mobileCall');
        }
        if (a.type === 'signal') html += button('menu:' + a.which, a.label, a.hint, 'signal', a.locked);
      }
      html +=
        button('menu:songs', '播放歌曲', songs().length + ' 首') +
        button('menu:news', '新闻播报', '选择措辞') +
        button('silence', '静默休息', '精力 +10');
    }
    actions.innerHTML = html;
    Array.from(actions.querySelectorAll('button[data-act]')).forEach((b) =>
      b.addEventListener('click', () => act(b.getAttribute('data-act'), b.getAttribute('data-id')))
    );
    actions.scrollTop = keep;
  }
  function act(token, id) {
    const [type, k, v] = token.split(':');
    if (type === 'menu') return controls(k);
    if (type === 'back') return controls();
    if (type === 'fav') {
      const prev = list('favs');
      game.flags.favs = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      put('favs', game.flags.favs);
      return controls('songs');
    }
    const action = { type, district: band, frequency: +$('tuner').value, crank: crank && type !== 'silence' };
    if (type === 'song') action.songId = k;
    if (type === 'news') action.tone = k;
    if (type === 'call') action.caller = k;
    if (type === 'signal') {
      action.which = k;
      action.choice = v;
    }
    if (type === 'final') {
      action.words = $('words').value;
      action.choice = k;
    }
    const start = game.log.length;
    const result = engine.applyAction(game, action);
    if (result.error) return toast(result.error);
    game.flags.batchStart = start;
    history.push({ hope: game.hope, mood: game.mood });
    initialize();
    synth.stopMusic();
    playing = '';
    if (type === 'song') {
      synth.startMusic(k);
      playing = data.songById(k).title;
    }
    applyAmbient();
    show('btnContinue', false);
    if (game.done) {
      storage.remove('lb-save');
      synth.startMusic('finalwaltz');
      finish();
      return;
    }
    const written = put('save', { game, history });
    if (!written) toast('无法写入存档，本轮只保留在当前页面');
    $('saveState').textContent = written
      ? '进度已保存　/　' + data.TURNS[game.turn].label
      : '进度只在当前页面保留';
    render();
    if (data.CALLS.some((c) => c.turn === game.turn)) synth.ring();
  }

  function render() {
    const turn = data.TURNS[game.turn],
      final = game.turn === last;
    $('turnLabel').textContent = turn.label;
    $('beat').textContent = turn.beat.replace(/^\d\d:\d\d。/, '');
    $('remaining').textContent = final ? '终局时刻' : '还剩 ' + ((22 - turn.hour + 24) % 24 || 24) + ' 小时';
    $('order').textContent = String(game.turn + 1).padStart(2, '0') + ' / 12';
    $('timeline').innerHTML = data.TURNS.map(
      (_, i) => '<i class="' + (i <= game.turn ? 'on' : '') + '"></i>'
    ).join('');
    for (const [k, v] of Object.entries({ hope: game.hope, mood: game.mood, stam: game.djStamina })) {
      $(k + 'Val').textContent = v;
      $(k).style.cssText = '--value:' + v + '%';
    }
    $('status').textContent = final ? '最后发言' : playing || '等待播出';
    $('log').innerHTML = '';
    for (const l of game.log.slice().reverse()) {
      const row = document.createElement('div');
      row.innerHTML = '<small>' + data.TURNS[l.turn].label + '</small>　' + esc(l.text);
      $('log').appendChild(row);
    }
    const request = game.pendingRequest;
    const notice = request
      ? data.charById(request.caller).name + ' 点了' + data.songById(request.songId).title + '。\n'
      : '';
    $('bulletin').textContent =
      notice +
      (game.turn
        ? game.log
            .slice(game.flags.batchStart ?? 0)
            .sort((a, b) => Number(b.type === 'signal') - Number(a.type === 'signal'))
            .map((l) => l.text)
            .join('\n')
        : '每轮只能选一件事。接听来电会占用本轮，下一轮可以播放听众点的歌。');
    $('bulletin').scrollTop = 0;
    controls();
    crank = false;
    band = -1;
    if (!final) relay();
    else {
      $('relay').innerHTML = '';
      $('help').textContent = '最后一次广播将送往所有街区。写下留言，再选择告别的方式。';
      $('charge').textContent = '全城联播';
      $('tuner').value = 955;
      tune();
    }
    for (const id of ['up', 'down', 'tuner']) $(id).disabled = final;
    snapshot = null;
  }
  function openPage(title, html) {
    $('readerTitle').textContent = title;
    $('pages').innerHTML = html || '';
    show('log', !html);
    $('reader').showModal();
    $('reader').scrollTop = 0;
  }
  const joined = (a) => a.map((t) => '<p>' + t + '</p>').join('');
  on('diary', () => openPage('值班日志', game.log.length ? null : '等待第一次播出。'));
  on('people', () =>
    openPage(
      '听众档案',
      joined(
        data.CHARACTERS.map(
          (c, i) =>
            '<b>' +
            c.name +
            '</b>　' +
            c.role +
            '　' +
            engine.coverage(game).districts[i % 3].label +
            ' · 希望 ' +
            game.chars[c.id].hope +
            '<br>' +
            c.intro
        )
      )
    )
  );
  on('book', () => {
    const done = list('endings'),
      ach = list('ach');
    openPage(
      '值班手册',
      joined([
        '每轮选择一项节目。接听会错过同轮其他来电。用点歌、安抚和新闻影响听众，静默可以恢复精力与电力。终局发言会决定结局。',
        '全城广播回充 1 格。转播至求援区，可触发限时回电。在两轮内再次转播到该区就能救援。重复选同一区多耗 1 格，电力不足时可为回电手摇发电一次。',
        '点击街区后拖动红针，或用加减键调到绿色指针。偏差不超过 0.3 MHz 仍可播出。对准同一区两次，该区永久少耗 1 格。修复全部三座中继台，可留下独立广播网。',
      ]) +
        '<h3>结局图鉴</h3>' +
        joined(
          Object.values(data.ENDINGS).map(
            (e) => (done.includes(e.id) ? '◆ ' + e.title : '◇ 未解锁') + '　' + e.conditions
          )
        ) +
        '<h3>值班成就</h3>' +
        joined(ACH.map((a) => (ach.includes(a.id) ? '◆ ' : '◇ ') + a.name + '　' + a.desc)) +
        '<h3>城中剪报</h3>' +
        joined(Object.values(data.WORLD_NOTES).map((n) => n.title + '　' + n.text))
    );
  });
  function finish() {
    const e = engine.ending(game).ending;
    const done = [...new Set([...list('endings'), e.id])];
    put('endings', done);
    const restored = game.flags.stations?.filter((n) => n === 2).length || 0;
    $('endTitle').textContent = e.title;
    $('endStory').textContent = [
      game.finalWords,
      e.epilogue,
      restored === 3 ? '天线另一端，三个街区开始互报平安。' : '',
    ]
      .filter(Boolean)
      .join('　');
    $('endUnlock').innerHTML =
      '结局图鉴 ' +
      done.length +
      '/9　修复中继 ' +
      restored +
      '/3　救援 ' +
      (game.flags.rescues || []).reduce((a, b) => a + b, 0) +
      ' 次';
    $('endFates').innerHTML = joined(data.CHARACTERS.map((c) => data.charFate(game, c)));
    show('ending', true);
    $('ending').scrollTop = 0;
    $('btnReplay').focus();
    toast('已解锁 · ' + e.epithet);
    checkAch();
  }
  function boot() {
    game = engine.createGame(String(Date.now()));
    game.flags.memorialUnlocked = data.memorialUnlocked(list('endings'));
    game.flags.favs = list('favs');
    history = [{ hope: game.hope, mood: game.mood }];
    playing = '';
    $('saveState').textContent = storage.available ? '每次播出后自动保存' : '进度只在当前页面保留';
    synth.stopMusic();
    if (ready) applyAmbient();
    show('ending', false);
    const prev = read('save');
    const hasSave = engine.isValidState(prev?.game);
    show('btnContinue', hasSave);
    if (hasSave) $('saveState').textContent = '新一轮播出会覆盖上次的进度';
    render();
    if (!storage.available) toast('本地存储不可用，进度仅在本页保留。');
  }
  on('btnContinue', () => {
    const prev = read('save');
    if (!engine.isValidState(prev?.game)) return toast('没有找到存档，或记录已经损坏。');
    game = prev.game;
    game.flags.favs = list('favs');
    game.flags.memorialUnlocked = data.memorialUnlocked(list('endings'));
    history = Array.isArray(prev.history) ? prev.history.slice(0, 12) : [];
    show('btnContinue', false);
    render();
    if (ready) applyAmbient();
    toast('已恢复 ' + data.TURNS[game.turn].label);
  });
  on('btnReplay', boot);
  on('print', () => {
    const text = game.log.map((l) => data.TURNS[l.turn].label + '　' + l.text).join('\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    link.download = '最后的广播.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
  boot();

  // Cache the painted skyline once per turn. Only antenna lights, weather and
  // the actual audio trace need to be drawn between turns.
  const city = $('city'),
    ctx = city.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function skyline() {
    const canvas = document.createElement('canvas');
    const w = (canvas.width = city.width),
      h = (canvas.height = city.height);
    const c = canvas.getContext('2d');
    const hour = data.TURNS[game.turn].hour;
    const day = hour >= 6 && hour <= 16,
      dusk = hour === 18 || hour === 6;
    let seed = 43167;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const fill = (color, x, y, a, b) => {
      c.fillStyle = color;
      c.fillRect(x, y, a, b);
    };
    function line(col, l, ...pts) {
      c.beginPath();
      c.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
      c.lineWidth = l;
      c.strokeStyle = col;
      c.stroke();
    }
    function dot(col, x, y, r) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    const sky = c.createLinearGradient(0, 0, 0, h);
    const colors = dusk
      ? ['#33375b', '#af6261', '#f9aa71', '#fee59e']
      : day
        ? ['#30678a', '#86bec9', '#f3dbb2', '#ae9281']
        : ['#091a27', '#1e4756', '#b26c58', '#f59c56'];
    colors.forEach((v, i) => sky.addColorStop([0, 0.46, 0.73, 1][i], v));
    fill(sky, 0, 0, w, h);
    if (!day) for (let i = 0; i < 310; i++) dot('#ffefd699', w * random(), h * 0.54 * random(), 1.2 * random());
    const xx = w * (0.65 + 0.035 * Math.sin(game.turn / 2)),
      yy = h * (0.31 + 0.067 * Math.sin(game.turn));
    c.save();
    c.translate(xx, yy);
    c.scale(((city.clientHeight || h) * w) / ((city.clientWidth || w) * h), 1);
    const r = 81;
    for (let i = 8; i > 0; i--) dot('#ffbc6f09', 0, 0, r + i * 18);
    dot(day ? '#fffbd1' : '#ffdfa4', 0, 0, r);
    c.clip();
    for (let i = 0; i < 74; i++) {
      const y = random() * 170 - 85;
      fill('#ff976a38', random() * 155 - 80, y, random() * 80, random() * 8);
    }
    c.restore();
    for (let i = 0; i < 52; i++) {
      const x = random() * w,
        y = 48 + random() * 252;
      for (let j = 0; j < 8; j++)
        fill(
          day ? '#ffffff17' : '#f4bd9710',
          x + random() * 120,
          y + random() * 16,
          random() * 154,
          1 + random() * 4
        );
    }
    // Four scales of rooftop silhouettes, plant rooms, aircraft lights and windows.
    for (let k = 0; k < 4; k++) {
      const base = ['#635455', '#423f47', '#1d303a', '#0c1d27'][k];
      for (let x = -20; x < w;) {
        const width = 18 + random() * 28 + k * 14;
        const y = h - 88 + k * 9 - (0.1 + random() ** 2) * (140 - 14 * k);
        fill(base, x, y, width, h - y);
        fill(base, x + width * 0.25, y - 9, width * 0.5, 10);
        fill('#f2ac7040', x, y, width, 2);
        fill('#00000032', x + width * 0.74, y, width * 0.26, h - y);
        if (random() > 0.57) {
          const top = y - 20 - random() * 44;
          fill(base, x + width * 0.49, top, 2, y - top);
          fill('#ffa785', x + width * 0.49, top, 2, 2);
          if (random() > 0.6) fill(base, x + width * 0.49 - 8, top + 5, 18, 2);
        }
        for (let b = 6; b < width - 5; b += 7 + k * 2)
          for (let a = y + 9; a < h; a += 10 + k * 2) {
            const on = random() < ((game.hope + 12) / 175) * (day ? 0.22 : 1) * (game.turn === 8 ? 0.13 : 1);
            fill(on ? (random() > 0.37 ? '#ffd591c0' : '#aedfd7a8') : '#8cc7db12', x + b, a, 3 + 2 * k, 3 + k);
          }
        x += width + random() * 10;
      }
    }
    const dark = '#101b24',
      orange = '#bb6244';
    c.save();
    c.translate(w * 0.814, 40);
    for (const s of [-1, 1]) {
      line('#151e27a0', 1, 0, 115, s * 230, 410);
      line('#151e27a0', 1, 0, 122, s * 171, 410);
    }
    const span = (y) => 6 + Math.pow(y / 292, 2) * 53;
    for (let i = 0; i < 10; i++) {
      const y = 77 + i * 29,
        a = span(y - 77),
        b = span(y - 48),
        col = i % 4 < 2 ? orange : dark;
      line(col, 4, -a, y, -b, y + 29, b, y + 29, a, y);
      line(col, 2, -a, y, b, y + 29);
      line(col, 2, a, y, -b, y + 29);
    }
    for (const y of [94, 161, 234]) {
      const width = span(y - 77) + 12;
      fill(dark, -width, y, width * 2, 9);
      fill('#e7a569', -width, y, width * 2, 2);
      for (let i = -width; i <= width; i += 6) fill(dark, i, y - 6, 1, 6);
      fill(dark, -width, y - 7, 2 * width, 1);
    }
    fill(dark, -3, 0, 6, 82);
    for (let j = 0; j < 6; j++) fill(j % 2 ? '#f1cd97' : orange, -4, 14 + j * 10, 8, 10);
    line(dark, 2, -8, 43, 8, 43);
    line(dark, 3, -8, 31, -8, 56);
    c.restore();
    // Suspended utility lines cross the near roofline.
    c.strokeStyle = dark;
    for (let i = 0; i < 3; i++) {
      c.lineWidth = 2 + i * 0.75;
      c.beginPath();
      c.moveTo(w * 0.6, 394 + i * 12);
      c.quadraticCurveTo(w * 0.81, 495 + i * 12, w, 134 + i * 24);
      c.stroke();
    }
    fill(dark, w * 0.939, 174, 12, 310);
    for (let j = 0; j < 3; j++) fill(dark, w * 0.939 - 32, 182 + j * 19, 76, 5);
    return canvas;
  }
  let previous = -100;
  function animate(t = 0) {
    requestAnimationFrame(animate);
    if (document.hidden || t - previous < (reduced ? 200 : 42)) return;
    previous = t;
    const w = city.width,
      h = city.height;
    if (!snapshot) snapshot = skyline();
    ctx.drawImage(snapshot, 0, 0);
    ctx.save();
    const time = reduced ? 0 : t;
    const x = w * 0.814;
    ctx.fillStyle = '#ff6844';
    ctx.shadowColor = '#ff4025';
    ctx.shadowBlur = 22;
    ctx.globalAlpha = 0.64 + 0.36 * Math.cos(time / 335);
    for (const [y, r] of [
      [40, 5],
      [136, 4],
      [203, 4],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    for (let j = 0; j < 3; j++)
      if (game.flags.stations?.[j] === 2) {
        ctx.fillStyle = '#9effca';
        for (let b = 0; b < 4; b++) ctx.fillRect(w * (0.49 + j * 0.16) + b * 7, h - 87, 4, 9);
      }
    if (!reduced && [0, 1, 2, 9].includes(game.turn)) {
      ctx.strokeStyle = '#beeef62b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 116; i++) {
        const y = ((i * 53 + time * (0.32 + 0.056 * (i % 5))) % (h + 28)) - 20,
          x = (i * 2113 - y * 0.32) % w;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 5, y + 16);
      }
      ctx.stroke();
    }
    const scope = $('scope'),
      c = scope.getContext('2d'),
      wave = synth.waveform();
    c.clearRect(0, 0, 400, 62);
    c.strokeStyle = '#95e3cb';
    c.lineWidth = 3;
    c.beginPath();
    for (let i = 0; i < 400; i++) {
      const displacement = wave
        ? (wave[Math.floor((wave.length * i) / 400)] - 128) * 1.8
        : Math.sin(i * 0.25) * Math.sin(i * 0.04) * 12;
      c.lineTo(i, 31 + Math.max(-29, Math.min(29, displacement)));
    }
    c.stroke();
  }
  if (ctx.drawImage) {
    window.addEventListener('resize', () => {
      snapshot = null;
    });
    requestAnimationFrame(animate);
  }
})();
