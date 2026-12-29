'use strict';
const $ = (id) => document.getElementById(id);
const key = 'northcape.watch.1';
function read(k, d) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
}
function store(k, d) {
  try {
    localStorage.setItem(k, JSON.stringify(d));
  } catch {
    toast('未能写入本机存档，请保持本页开启');
  }
}
let save = read(key, null),
  s = save || Nav.fresh(),
  options = { sound: true, quality: 1, speed: 1, still: false, ...read(key + '.prefs', {}) };
let world = null,
  playing = false,
  modal = '',
  timer,
  last = 0,
  drag = null,
  chart,
  frequency = 390,
  secret = false;
let answer = '',
  transmission = 0,
  runTime = 0,
  assist = false;
const watch = () => Watches[s.n],
  ship = () => Nav.fleet(s.n)[s.i],
  pad = (n) => String(n).padStart(2, '0');
const number = (n) => String(n).padStart(3, '0');
const btn = (id, name, cls = '') =>
  '<button class="' + cls + '" data-do="' + id + '">' + name + '</button>';
const gold = (id, name) => btn(id, name, 'gold');
const back = () => btn('back', playing ? '回到环廊' : '返回');
function toast(text) {
  $('toast').textContent = text;
  $('toast').className = 'on';
  clearTimeout(timer);
  timer = setTimeout(() => ($('toast').className = ''), 3100);
}
function persist() {
  if (pilot) {
    logPilot();
    return;
  }
  if (!fromWatch && modal === 'landed') return;
  save = s;
  store(key, s);
}
function prefs() {
  store(key + '.prefs', options);
  $('slash').style.display = options.sound ? 'none' : '';
  if (master) master.gain.value = options.sound ? 0.36 : 0;
}
// Synthesize sea wash, radio noise and telegraph clicks locally.
let ctx, master, wash;
function sound() {
  if (!window.AudioContext || !options.sound) return;
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  ctx = new AudioContext();
  master = ctx.createGain();
  master.connect(ctx.destination);
  prefs();
  const b = ctx.createBuffer(1, 4 * ctx.sampleRate, ctx.sampleRate),
    arr = b.getChannelData(0);
  for (let i = 0; i < arr.length; i++) arr[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter();
  src.buffer = b;
  src.loop = true;
  filter.type = 'lowpass';
  filter.frequency.value = 570;
  wash = ctx.createGain();
  src.connect(filter).connect(wash).connect(master);
  wash.gain.value = 0.13;
  src.start();
}
function blip(hz = 740, len = 0.06) {
  if (!ctx || !options.sound) return;
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime;
  o.type = 'sine';
  o.frequency.value = hz;
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.165, t + 0.014);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(master);
  o.start();
  o.stop(t + len + 0.02);
}
function panel(type, content) {
  transmission++;
  modal = type;
  drag = null;
  if (world) world.player.keys = {};
  motorSound();
  document.exitPointerLock?.();
  $('toast').className = '';
  $('panel').className = type;
  $('panel').innerHTML = content;
  $('panel').scrollTop = 0;
  $('veil').hidden = false;
  $('hud').hidden = true;
}
function heading(label, title) {
  return '<div class="label">' + label + '</div><h2>' + title + '</h2>';
}
function menu() {
  fromWatch = false;
  $('toast').className = '';
  playing = false;
  modal = '';
  transmission++;
  document.exitPointerLock?.();
  $('home').hidden = false;
  $('hud').hidden = true;
  $('veil').hidden = true;
  $('start').innerHTML =
    (save ? (s.phase === 'end' ? '回看结局' : '继续值夜') : '开始值夜') + ' <span>⟶</span>';
  $('saveInfo').textContent = save ? '第 ' + pad(s.n + 1) + ' 班　/　' + watch().title : '';
  $('reset').hidden = !save;
}

function previousChoice() {
  return s.n > 0 ? s.choices[s.n - 1] : null;
}
function openChart() {
  chart = Nav.chart(s.n);
  if (previousChoice() === 0) chart.fuel += 2;
}
function ensureWorld() {
  sound();
  try {
    if (!world) world = World($('sea'));
  } catch (err) {
    console.error(err);
    toast('无法启动三维画面，请开启浏览器硬件加速后重试');
    return;
  }
  world.resize(options.quality);
  return true;
}
function begin() {
  if (!ensureWorld()) return;
  world.load(s.n);
  playing = true;
  $('home').hidden = true;
  openChart();
  if (s.phase === 'end') ending();
  else if (!save) brief();
  else if (s.phase === 'decision') decision();
  else if (s.phase === 'after') after();
  else resume();
}
function brief() {
  const w = watch();
  panel(
    'brief',
    heading(
      'WATCH　' + pad(s.n + 1) + '　 /　 ' + w.year + ' 年　 ·　 ' + w.time + '　 ·　 ' + w.weather,
      w.title,
    ) +
      '<blockquote>' +
      w.intro +
      '</blockquote><p>' +
      (s.n === 0
        ? '我是北岬的最后一名守灯人。今晚要收听三封来电，找到海上的船，向它们发出灯语，再画一条进港航线。'
        : previousChoice() === 0
          ? '镇民把两桶备用燃油送到了码头。本班引航燃油 +2。'
          : '塔里的旧译码机重新动了起来。本班发灯时可额外查看回电顺序。') +
      '</p><div class="row">' +
      gold('enter', '登上环廊　→') +
      btn('manual', '值班手册') +
      '</div>',
  );
}
function task() {
  const w = watch(),
    text = {
      repair: '巡检设备',
      radio: '接收第 ' + (s.i + 1) + ' 封电报',
      find: '寻找「' + (w.calls[s.i]?.[0] || '') + '」',
      chart: '为船队规划航线',
      decision: '处理值班电文',
      after: '查阅交班记录',
      end: '查看结局',
    }[s.phase];
  const hint =
    s.phase === 'repair'
      ? Repairs.job(s.n).name + ' · 靠近后按 E'
      : s.phase === 'find'
        ? Nav.types[ship().type] + '　/　' + Nav.signal(s.n, s.i)
        : s.phase === 'radio'
          ? '打开电台，调谐至信号峰值'
          : s.phase === 'chart'
            ? '三船已确认，打开海图引航'
            : '打开日志继续';
  $('task').innerHTML =
    '<div class="label">' +
    pad(s.n + 1) +
    '　/　' +
    w.title +
    '　 ·　' +
    w.time +
    '</div><strong>' +
    text +
    '</strong><div>' +
    hint +
    '</div>';
}
function controls() {
  const p = world.player;
  $('hud').className = p.zoom ? 'zoom' : '';
  $('controls').innerHTML = [
    ['action', 'E', s.phase === 'find' ? '识别' : '操作'],
    ['zoom', 'F', p.zoom ? '放下镜筒' : '望远镜'],
    ...(p.zoom ? [['mag', 'Z', p.zoom === 1 ? '高倍' : '低倍']] : [['radio', 'R', '电台']]),
    ['archive', 'J', '日志'],
    ['hint', 'H', '提示'],
    ['pause', 'P', '暂停'],
  ]
    .map(([id, k, t]) => btn(id, '<kbd>' + k + '</kbd>' + t))
    .join('');
}
function resume() {
  transmission++;
  modal = '';
  $('veil').hidden = true;
  $('hud').hidden = false;
  if (pilot) {
    pilotControls();
    return;
  }
  task();
  controls();
}
function pause() {
  if (pilot) return pilotAction('pause');
  panel(
    'pause',
    heading('NORTH CAPE　/　' + watch().weather, '暂停值夜') +
      '<p>进度已自动保存。累计值班 ' +
      Math.floor(s.seconds / 60) +
      ' 分钟。</p><div class="row">' +
      gold('back', '继续') +
      btn('manual', '值班手册') +
      btn('settings', '设置') +
      btn('home', '回标题') +
      '</div>',
  );
}
function manual() {
  panel(
    'manual',
    heading('FIELD GUIDE　/　037', '值班手册') +
      `
 <p><b>环廊</b>　WASD 行走，Shift 快走。拖动画面或用方向键转头。点击画面可锁定鼠标，Esc 释放。P 暂停。触屏可拖动观察，用左下角方向键行走。</p>
 <p><b>接报</b>　按 R 或在收报机旁按 E。调节频率直到信号稳定。每班还有一条藏在高频段的暗电，在交班前都能收取。</p>
 <p><b>寻船</b>　正北为 000°，顺时针增加。按 F 切换到塔顶望远镜，Z 或滚轮调倍率。转向来电方位，再稍微向下瞄准船身，按 E 识别。信号会随风漂移，H 可请求定位。</p>
 <p><b>灯语</b>　看船灯长短闪烁，按屏幕规则回电。可重播、查看抄本或删除上一拍。错误不会丢失船只。</p>
 <p><b>出海</b>　部分班次交班时可驾驶救援艇。所有航线也可从标题页直接进入，进度单独保存。</p>
 <p><b>巡检</b>　偶数班次回灯后，放下镜筒，按指示沿环廊行走。靠近并面向设备按 E，调整阀门、齿轮或继电器。直线距离仅供参考，遇到塔芯请绕行。</p>
 <p><b>海图</b>　接齐三艘船后按 E。按序经过浮标，再抵达港口。潮位每步切换，原地等潮也会耗油。搁浅可撤销。</p>
 <p><b>交班</b>　你的抉择会影响镇上的记忆与结局。J 查阅已收电文。重开前请注意本机只有一份值班存档。</p>` +
      btn('return', '返回'),
  );
}
let returnTo = '';
function settings() {
  panel(
    'settings',
    heading('PREFERENCES', '游戏设置') +
      `
 <label>画面精度<select id="quality"><option value=".55">流畅 · 关闭倒影</option><option value=".8">均衡 · 简化倒影</option><option value="1">精细 · 实时倒影</option></select></label>
 <label>转向灵敏度<input id="speed" type="range" min=".3" max="2" step=".1"></label>
 <label>关闭闪电和步行晃动<input type="checkbox" id="still"></label>
 <label>海浪与设备音效<input type="checkbox" id="audio"></label>` +
      btn('return', '完成'),
  );
  $('quality').value = options.quality === 1 ? '1' : String(options.quality).slice(1);
  $('speed').value = options.speed;
  $('still').checked = options.still;
  $('audio').checked = options.sound;
  $('quality').onchange = (e) => {
    options.quality = Number(e.target.value);
    world?.resize(options.quality);
    frame.dirty = true;
    prefs();
  };
  $('speed').oninput = (e) => {
    options.speed = +e.target.value;
    prefs();
  };
  $('still').onchange = (e) => {
    options.still = e.target.checked;
    prefs();
  };
  $('audio').onchange = (e) => {
    options.sound = e.target.checked;
    prefs();
    sound();
  };
}
function archive(n = s.n) {
  const w = Watches[n],
    done = n < s.n ? 3 : s.i + Number(s.phase === 'find');
  const calls = w.calls
    .map(([name, msg], i) =>
      i < done
        ? '<p><b>' + name + '　/　' + Nav.types[Nav.fleet(n)[i].type] + '</b><br>' + msg + '</p>'
        : '<p class="dim">——　待收报　——</p>',
    )
    .join('');
  panel(
    'archive',
    heading('LOGBOOK　/　' + pad(n + 1) + '　·　暗电 ' + s.secrets.length + ' / 12', w.title) +
      '<div class="pages">' +
      Watches.map((_, i) =>
        i <= s.n ? btn('log' + i, pad(i + 1), i === n ? 'selected' : '') : '<span>·</span>',
      ).join('') +
      '</div>' +
      '<blockquote>' +
      w.intro +
      '</blockquote>' +
      calls +
      Pilot.missions
        .map((m, i) =>
          m.n === n && logbook().best[i]
            ? '<p><b>已打捞　' + m.title + '</b><br>' + m.letter + '</p>'
            : '',
        )
        .join('') +
      (s.secrets.includes(n) ? '<p><b>暗电　</b>' + w.secret + '</p>' : '') +
      (n < s.choices.length
        ? '<p><b>' + w.choices[s.choices[n]] + '</b><br>' + w.after[s.choices[n]] + '</p>'
        : '') +
      back(),
  );
}
function advice() {
  if (s.phase === 'repair') {
    toast('顺着栏杆绕塔移动，距离小于 1.9 米后转向目标。W 向前，A / D 侧移');
    return;
  }
  if (s.phase !== 'find') {
    toast(s.phase === 'radio' ? '按 R 打开电台，拖动频率滑杆' : '按 E 继续本班任务');
    return;
  }
  const f = world.fleet[s.i];
  let delta = Nav.diff(f.angle, world.player.yaw);
  toast(
    '目标 ' +
      number(Math.round(f.angle) % 360) +
      '°　' +
      (Math.abs(delta) < 3
        ? '向下瞄准船体'
        : (delta > 0 ? '向右' : '向左') + '转 ' + Math.round(Math.abs(delta)) + '°') +
      '　·　俯角 ' +
      Math.round(-f.pitch) +
      '°',
  );
}
function dialTarget() {
  return secret ? 480 + ((s.n * 23 + 11) % 51) : ship().freq;
}
function radio(hidden = false) {
  secret = hidden;
  if (!secret && s.phase !== 'radio') {
    if (s.secrets.includes(s.n)) {
      toast('本班没有其他待收电文');
      return;
    }
    secret = true;
  }
  frequency = secret ? 470 : 350;
  panel(
    'radio',
    heading('Nº 037　/　RADIO RECEIVER', secret ? '隐藏波段' : '海岸收报机') +
      '<div class="receiver"><div id="reading"></div><div class="meter"><div id="needle"></div></div><div class="row"><button data-do="minus">−</button><input aria-label="频率" type="range" id="dial" min="300" max="540" value="' +
      frequency +
      '"><button data-do="plus">＋</button></div><div id="level"></div></div>' +
      '<p>拖动滑杆寻找信号峰值，方向键微调。搜索范围 ' +
      (secret ? '480 — 530' : '320 — 465') +
      ' kHz。</p><div class="row">' +
      gold('receive', '接收电文') +
      (!s.secrets.includes(s.n) && s.phase === 'radio'
        ? btn('switch', secret ? '回主频' : '搜暗电')
        : '') +
      btn('dialhint', '提示') +
      back() +
      '</div>',
  );
  $('dial').oninput = (e) => tune(+e.target.value);
  tune(frequency);
}
function tune(v) {
  frequency = Math.max(300, Math.min(540, v));
  $('dial').value = frequency;
  const d = Math.abs(frequency - dialTarget()),
    level = Math.max(1, Math.round(100 * Math.exp(-d / 24)));
  $('reading').innerHTML = frequency + ' <small>kHz</small>';
  $('needle').style.left = (frequency - 300) / 2.4 + '%';
  $('level').innerHTML =
    '<div><i style="width:' + level + '%"></i></div>' + (d <= 1 ? '信号稳定' : '信号 ' + level + '%');
  blip(210 + level * 5, 0.055);
}
function receive() {
  if (Math.abs(frequency - dialTarget()) > 1) {
    toast('杂音太大，再调近一些');
    return;
  }
  const w = watch();
  if (secret) {
    if (!s.secrets.includes(s.n)) s.secrets.push(s.n);
    persist();
    panel(
      'message',
      heading('ARCHIVE　/　' + pad(s.n + 1), '磁带残片') +
        '<blockquote>' +
        w.secret +
        '</blockquote>' +
        back(),
    );
    return;
  }
  s.phase = 'find';
  persist();
  panel(
    'message',
    heading(w.year + '　/　来电 0' + (s.i + 1), '「' + w.calls[s.i][0] + '」') +
      '<blockquote>' +
      w.calls[s.i][1] +
      '</blockquote><p>' +
      Nav.types[ship().type] +
      '　 ·　' +
      Nav.signal(s.n, s.i) +
      '</p><p>按 F 举起望远镜，拖动或用方向键寻找船只。瞄准船身按 E 核对。</p>' +
      gold('back', '开始搜索　→'),
  );
}
function reply() {
  const f = ship(),
    reverse = s.n % 4 === 2 || s.n % 4 === 3,
    flip = s.n % 4 === 1 || s.n % 4 === 3;
  let code = reverse ? [...f.code].reverse().join('') : f.code;
  return {
    rule: (reverse ? '倒序' : '顺序') + (flip ? '，长短互换' : '，照原样') + '回电',
    code: flip ? [...code].map((c) => (c === '·' ? '–' : '·')).join('') : code,
  };
}
function lantern() {
  answer = '';
  assist = false;
  panel(
    'lantern',
    heading('OPTICAL LINK　/　' + number(ship().bearing) + '°', watch().calls[s.i][0] + '号 · 灯语') +
      '<div class="lamp"><div id="bulb"></div><div><b id="shutter">接收来光</b><div id="transcript"></div></div></div><p>' +
      reply().rule +
      '。请观察 ' +
      ship().code.length +
      ' 次闪光。</p><div id="tape"></div>' +
      '<div class="row">' +
      gold('short', '短闪　·　[A]') +
      gold('long', '长闪　–　[D]') +
      btn('erase', '退格') +
      '</div><div class="row">' +
      btn('replay', '重播') +
      btn('copy', '抄本') +
      (previousChoice() === 1 ? btn('decode', '译码机') : '') +
      back() +
      '</div>',
  );
  showTape();
  replay();
}
function replay() {
  const token = ++transmission;
  let delay = 270;
  $('shutter').textContent = '接收来光';
  $('bulb').className = '';
  for (const [i, c] of [...ship().code].entries()) {
    const length = c === '·' ? 230 : 670;
    setTimeout(() => {
      if (token !== transmission) return;
      $('bulb').className = 'on';
      $('shutter').textContent = i + 1 + '　/　' + (c === '·' ? '短闪' : '长闪');
      blip(630, length / 1000);
    }, delay);
    setTimeout(() => {
      if (token === transmission) $('bulb').className = '';
    }, delay + length);
    delay += length + 335;
  }
  setTimeout(() => {
    if (token === transmission) $('shutter').textContent = '等待回电';
  }, delay);
}
function showTape() {
  $('tape').textContent = [...answer.padEnd(ship().code.length, '_')].join(' ');
}
function send(c) {
  answer += c;
  showTape();
  blip(430, c === '·' ? 0.14 : 0.47);
  if (answer.length < ship().code.length) return;
  if (answer !== reply().code) {
    s.mistakes++;
    answer = '';
    showTape();
    toast('应答不符，请核对规则或打开抄本');
    return;
  }
  const name = watch().calls[s.i][0];
  world.player.beam = world.player.yaw;
  world.player.lit = 1.8;
  s.i++;
  s.phase = s.i !== 3 ? 'radio' : s.n % 2 ? 'repair' : 'chart';
  if (s.phase === 'repair') world.player.zoom = 0;
  persist();
  resume();
  toast(
    '「' +
      name +
      '」已回灯　·　' +
      (s.phase === 'repair'
        ? '设备报警，请沿环廊巡检'
        : s.i === 3
          ? '按 E 打开海图'
          : '按 R 接收下一封来电'),
  );
}
function point() {
  return s.route.at(-1) || chart.start;
}
function mapPanel() {
  const { size, tiles, end, buoys, fuel } = chart,
    pos = point();
  const cells = tiles
    .map((t, i) => {
      let text = t === '.' ? '' : t,
        m = 'water';
      if (t === '#') {
        m = 'rock';
        text = '▲';
      }
      if (t === '~') {
        m = 'shoal';
        text = '≈';
      }
      if (buoys.includes(i)) {
        m = 'buoy';
        text = buoys.indexOf(i) + 1;
      }
      if (i === end) {
        m = 'port';
        text = '港';
      }
      if (s.route.some((q) => q.p === i) || i === chart.start.p) m += ' trail';
      if (i === pos.p) {
        m += ' boat';
        text = '◆';
      }
      return btn('cell' + i, text, m);
    })
    .join('');
  panel(
    'map',
    heading('PILOT CHART　/　' + pad(s.n + 1), '引航海图') +
      '<div class="mapLayout"><div class="board" style="--n:' +
      size +
      '">' +
      cells +
      '</div><div class="legend"><b>燃油 ' +
      (fuel - s.route.length) +
      '　浮标 ' +
      pos.k +
      ' / ' +
      buoys.length +
      '</b>' +
      '<p>点击相邻格，或用方向键移动 ◆。按数字顺序经过浮标，再进入港口。▲ 为礁石。</p>' +
      (s.n
        ? '<p>≈ 浅滩仅在涨潮时可进入。每步换潮，停船耗一步。' +
          (s.n > 2 ? '箭头会额外推动一格，不连推。' : '') +
          '</p>'
        : '') +
      '<b>下一步　' +
      (pos.t ? '涨潮' : '退潮') +
      '</b><div class="row">' +
      btn('wait', '停船') +
      btn('undo', '撤销') +
      btn('guide', '问航') +
      btn('clear', '重画') +
      '</div>' +
      back() +
      '</div></div>',
  );
}
function step(d) {
  if (s.route.length >= chart.fuel) {
    toast('燃油不足，请撤销或重画');
    return;
  }
  const next = Nav.sail(chart, point(), d);
  if (!next) {
    toast('无法通行，请检查潮位、浮标顺序和礁石');
    return;
  }
  s.route.push(next);
  if (next.p === chart.end) {
    s.phase = 'decision';
    decision();
  } else mapPanel();
  persist();
}
function decision() {
  const w = watch();
  panel(
    'decision',
    heading('DISPATCH　/　' + w.year, '三船已入港') +
      '<blockquote>' +
      w.dilemma +
      '</blockquote><div class="decide">' +
      btn('left', 'Ⅰ　' + w.choices[0] + (s.n === 11 ? '' : '<small>镇上　·　下一班燃油 +2</small>')) +
      btn(
        'right',
        'Ⅱ　' + w.choices[1] + (s.n === 11 ? '' : '<small>塔内　·　下一班启用译码机</small>'),
      ) +
      '</div><div class="row">' +
      offer() +
      (!s.secrets.includes(s.n) ? btn('back', '先去收听本班暗电') : '') +
      '</div>',
  );
}
function after() {
  panel(
    'after',
    heading('LOG　/　' + pad(s.n + 1), watch().choices[s.choices[s.n]]) +
      '<blockquote>' +
      watch().after[s.choices[s.n]] +
      '</blockquote>' +
      gold('next', s.n === 11 ? '迎接黎明' : '交班　→'),
  );
}
function ending() {
  const [title, msg] = Nav.ending(s);
  panel(
    'ending',
    heading('DAWN　 /　 06:00', title) +
      '<blockquote>' +
      msg +
      '</blockquote><p>36 艘归船　 ·　 ' +
      s.secrets.length +
      ' 封暗电　 ·　 ' +
      Math.floor(s.seconds / 60) +
      ' 分钟</p>' +
      '<p>结局受你的交班选择、留在镇上的记忆和暗电收集数影响。</p><div class="row">' +
      btn('archive', '航海日志') +
      gold('home', '返回标题') +
      '</div>',
  );
}
function zoom() {
  world.player.zoom = world.player.zoom ? 0 : 1;
  controls();
}
function action() {
  if (s.phase === 'repair') inspect();
  else if (s.phase === 'radio') radio();
  else if (s.phase === 'find') {
    if (!world.player.zoom) {
      zoom();
      return;
    }
    const target = world.target();
    if (target === s.i) lantern();
    else if (target < 0) toast('把准星对准船身。按 H 获取实时方位');
    else toast('这是一艘' + Nav.types[world.fleet[target].type] + '，与来电船型不符');
  } else if (s.phase === 'chart') mapPanel();
  else if (s.phase === 'decision') decision();
  else if (s.phase === 'after') after();
  else ending();
}
function leave() {
  if (pilot) {
    resume();
    return;
  }
  if (!playing) menu();
  else if (s.phase === 'end') ending();
  else resume();
}
function photograph() {
  if (!playing || modal || !world) return;
  // Read in the same turn as the draw. WebGL can discard the buffer afterwards.
  world.update(0, options.still, pilot, pilot ? 0 : s.i);
  const name = pilot ? '航线' + (pilot.i + 1) : '值夜' + (s.n + 1);
  $('sea').toBlob((blob) => {
    if (!blob) return toast('照片生成失败，请降低画面精度再试');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = '北岬-' + name + '-' + Date.now() + '.png';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    toast('已生成照片　·　' + name);
  });
}
function act(id) {
  if (id === 'photo') return photograph();
  if (id === 'voyages') {
    fromWatch = false;
    missionList();
    return;
  }
  if (id.startsWith('sail')) {
    fromWatch = playing;
    sailBrief(+id.slice(4));
    return;
  }
  if (id.startsWith('launch')) {
    startPilot(+id.slice(6));
    return;
  }
  if (id === 'mooring' || id === 'list') {
    stopPilot();
    return;
  }
  if (id === 'restartSail') {
    panel(
      'resetPilot',
      heading('SAR / 037', '重走本次航线？') +
        '<p>本次船位和计时会重置，最佳纪录不变。</p><div class="row">' +
        btn('back', '取消') +
        gold('again', '重新出海') +
        '</div>',
    );
    return;
  }
  if (id === 'again') {
    const i = pilot.i;
    delete logbook().runs[i];
    startPilot(i);
    return;
  }
  if (pilot && !modal && !['sound', 'full'].includes(id)) return pilotAction(id);
  if (id.startsWith('fix')) {
    fix(id.slice(3));
    return;
  }
  if (id.startsWith('log')) {
    archive(+id.slice(3));
    return;
  }
  if (id.startsWith('cell')) {
    const pos = point().p,
      to = +id.slice(4),
      delta = to - pos;
    let d = [-chart.size, 1, chart.size, -1, 0].indexOf(delta);
    if (d >= 0 && Math.abs((pos % chart.size) - (to % chart.size)) <= 1) step(d);
    else toast('每次只能走到上下左右相邻的一格');
    return;
  }
  switch (id) {
    case 'start':
      begin();
      break;
    case 'enter':
      persist();
      resume();
      break;
    case 'reset':
      panel(
        'reset',
        heading('NEW WATCH', '从第一班重新开始？') +
          '<p>这会覆盖本机已有的值班记录。</p><div class="row">' +
          btn('back', '取消') +
          gold('confirm', '重新开始') +
          '</div>',
      );
      break;
    case 'confirm':
      s = Nav.fresh();
      save = null;
      store(key, null);
      if (world) {
        world.player.zoom = 0;
        world.load(0, true);
      }
      begin();
      break;
    case 'home':
      if (playing) persist();
      menu();
      break;
    case 'full':
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen?.().catch(() => toast('浏览器暂不支持全屏'));
      break;
    case 'sound':
      options.sound = !options.sound;
      prefs();
      sound();
      toast(options.sound ? '环境音已开' : '已静音');
      break;
    case 'manual':
    case 'settings':
      returnTo = modal;
      id === 'manual' ? manual() : settings();
      break;
    case 'return':
      if (returnTo === 'pause' || returnTo === 'rest') pause();
      else if (returnTo === 'brief') brief();
      else leave();
      break;
    case 'archive':
      archive();
      break;
    case 'back':
      leave();
      break;
    case 'pause':
      pause();
      break;
    case 'action':
      action();
      break;
    case 'hint':
      advice();
      break;
    case 'zoom':
      zoom();
      break;
    case 'mag':
      world.player.zoom = world.player.zoom === 1 ? 2 : 1;
      controls();
      break;
    case 'radio':
      radio();
      break;
    case 'minus':
    case 'plus':
      tune(frequency + (id === 'plus' ? 1 : -1));
      break;
    case 'receive':
      receive();
      break;
    case 'switch':
      radio(!secret);
      break;
    case 'dialhint':
      toast('中心频率约 ' + Math.round(dialTarget() / 5) * 5 + ' kHz');
      break;
    case 'replay':
      replay();
      break;
    case 'short':
    case 'long':
      send(id === 'short' ? '·' : '–');
      break;
    case 'decode':
      $('transcript').textContent = '回电　' + [...reply().code].join(' ');
      break;
    case 'erase':
      answer = answer.slice(0, -1);
      showTape();
      break;
    case 'copy':
      assist = !assist;
      $('transcript').textContent = assist ? '来光　' + [...ship().code].join(' ') : '';
      break;
    case 'wait':
      step(4);
      break;
    case 'guide': {
      const path = Nav.solve(chart, point());
      toast(
        !path || path.length > chart.fuel - s.route.length
          ? '剩余燃油无法抵港，请撤销几步或重画'
          : '建议下一步　' + ['向上 ↑', '向右 →', '向下 ↓', '向左 ←', '停船等潮'][path[0]],
      );
      break;
    }
    case 'undo':
    case 'clear':
      if (id === 'undo') s.route.pop();
      else s.route = [];
      persist();
      mapPanel();
      break;
    case 'left':
    case 'right':
      s.choices[s.n] = id === 'left' ? 0 : 1;
      s.phase = 'after';
      persist();
      after();
      break;
    case 'next':
      if (s.n === 11) {
        s.phase = 'end';
        ending();
      } else {
        s.n++;
        s.i = 0;
        s.phase = 'radio';
        s.route = [];
        world.player.zoom = 0;
        world.load(s.n);
        openChart();
        brief();
      }
      persist();
      break;
  }
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-do]');
  if (!button) return;
  if (button.dataset.do !== 'sound') sound();
  blip(290, 0.036);
  act(button.dataset.do);
});
addEventListener('keydown', (e) => {
  if (!playing) {
    if (e.code === 'Escape' && modal) act(modal === 'sortie' ? 'list' : 'back');
    return;
  }
  const k = e.code;
  if (k === 'KeyC' && (e.ctrlKey || e.metaKey)) return;
  if (modal) {
    if (e.repeat && modal !== 'radio') return;
    if (k === 'Escape' && ['sortie', 'landed'].includes(modal)) {
      stopPilot();
      return;
    }
    if (k === 'Escape' && !['decision', 'after', 'ending', 'brief'].includes(modal)) {
      act(['manual', 'settings'].includes(modal) ? 'return' : 'back');
      return;
    }
    if (e.target.tagName === 'BUTTON' && k === 'Enter') return;
    if (modal === 'radio') {
      if (k.startsWith('Arrow')) {
        e.preventDefault();
        tune(frequency + (['ArrowLeft', 'ArrowDown'].includes(k) ? -1 : 1));
      } else if (k === 'Enter') {
        e.preventDefault();
        receive();
      }
    } else if (modal === 'lantern') {
      const id = { KeyA: 'short', KeyD: 'long', Backspace: 'erase' }[k];
      if (id) act(id);
    } else if (modal === 'map') {
      const dir = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'Space'].indexOf(k);
      if (dir >= 0) {
        e.preventDefault();
        step(dir);
      }
    }
    return;
  }
  e.preventDefault();
  world.player.keys[k] = true;
  if (e.repeat) return;
  if (pilot && k === 'Space') return;
  const id = {
    KeyF: 'zoom',
    KeyC: 'photo',
    KeyZ: 'mag',
    KeyE: 'action',
    Space: 'action',
    KeyR: 'radio',
    KeyJ: 'archive',
    KeyP: 'pause',
    Escape: 'pause',
    KeyH: 'hint',
  }[k];
  if (id) act(id);
});
addEventListener('keyup', (e) => {
  if (world) world.player.keys[e.code] = false;
});
window.addEventListener('blur', () => {
  drag = null;
  if (world) world.player.keys = {};
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing && !modal) {
    persist();
    pause();
  }
});
window.addEventListener('pagehide', () => {
  if (playing) persist();
});
const canvas = $('sea');
canvas.onpointerdown = (e) => {
  if (modal || !playing || document.pointerLockElement) return;
  drag = { x: e.clientX, y: e.clientY, len: 0 };
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if ((!drag && !document.pointerLockElement) || modal || !playing) return;
  const dx = drag ? e.clientX - drag.x : e.movementX,
    dy = drag ? e.clientY - drag.y : e.movementY;
  if (drag) {
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.len += Math.abs(dx) + Math.abs(dy);
  }
  const k =
    options.speed *
    (world.player.zoom === 2 ? 0.026 : world.player.zoom ? 0.057 : 0.19) *
    (e.pointerType === 'touch' ? 1.87 : 1);
  if (pilot) {
    pilot.look = Math.max(-110, Math.min(110, pilot.look + dx * k));
    pilot.pitch = Math.max(-34, Math.min(50, pilot.pitch - dy * k));
  } else world.look(dx * k, -dy * k);
};
canvas.onpointerup = (e) => {
  if (drag && drag.len < 4 && e.pointerType === 'mouse' && !modal)
    canvas.requestPointerLock?.()?.catch(() => {});
  drag = null;
};
canvas.onpointercancel = () => (drag = null);
canvas.onwheel = (e) => {
  if (playing && !modal && !pilot) {
    world.player.zoom = Math.max(0, Math.min(2, world.player.zoom - Math.sign(e.deltaY)));
    controls();
  }
};
for (const b of document.querySelectorAll('[data-key]')) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    world.player.keys[b.dataset.key] = true;
  };
  b.onlostpointercapture = () => (world.player.keys[b.dataset.key] = false);
}
let prevBearing = -1;
function overlay() {
  const p = world.player,
    yaw = Math.round(pilot ? pilot.yaw : p.yaw) % 360;
  if (yaw !== prevBearing) {
    prevBearing = yaw;
    $('heading').textContent = number(yaw) + '°';
    let marks = '';
    for (let i = Math.floor(yaw / 5) * 5 - 45; i <= yaw + 45; i += 5) {
      const a = Nav.mod(i, 360);
      marks +=
        '<span style="left:' +
        (50 + (i - yaw) * 1.27) +
        '%">' +
        (a % 15 ? '' : a % 90 === 0 ? ['北', '东', '南', '西'][a / 90] : a) +
        '</span>';
    }
    $('ticks').innerHTML = marks;
  }
  if (pilot) {
    pilotHUD();
    return;
  }
  let id = world.target(),
    description = p.zoom ? (p.zoom === 1 ? '× 5' : '× 10') + '　' + p.pitch.toFixed(1) + '°' : '';
  if (p.zoom && id >= 0)
    description += '　 /　' + Nav.types[world.fleet[id].type] + '　' + world.fleet[id].range + ' m';
  $('identify').textContent = description;
  let line = '';
  if (s.phase === 'repair') {
    const { job, d, angle, near } = proximity();
    line = p.zoom
      ? 'F　放下镜筒'
      : near
        ? 'E　检查' + job.name
        : (Math.abs(angle) < 16 ? '↑ 前方' : angle < 0 ? '↶ 左转' : '↷ 右转') +
          '　' +
          job.name +
          '　' +
          d.toFixed(1) +
          ' m';
  } else if (p.zoom && s.phase === 'find') line = id >= 0 ? 'E　核对船只' : '转动镜筒　 ·　 H 请求方位';
  else if (s.phase === 'radio') line = 'R　打开收报机';
  else if (s.phase === 'find') line = 'F　举起望远镜';
  else line = 'E　' + (s.phase === 'chart' ? '打开海图' : '交班');
  if (!p.zoom && s.n === 0 && !s.i && runTime < 16 && innerWidth > 720)
    line += '　 ·　拖动环顾　WASD 行走';
  $('prompt').textContent = line;
}
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.12, (now - last) / 1000 || 0);
  last = now;
  if (!playing || document.hidden) return;
  if (
    !pilot &&
    modal !== 'sortie' &&
    modal !== 'landed' &&
    !['pause', 'settings', 'ending', 'brief'].includes(modal)
  )
    s.seconds += dt;
  if (!modal) {
    runTime += dt;
    if (pilot) drive(dt);
    else world.move(dt);
    motorSound();
  }
  if (wash) wash.gain.value = (modal ? 0.09 : 0.21) + 0.044 * Math.sin(now * 0.0018);
  if (!modal || frame.dirty || frame.mode !== modal) {
    world.update(modal ? 0 : dt, options.still, pilot, pilot ? 0 : s.i);
    frame.dirty = false;
    if (!modal) overlay();
  }
  frame.mode = modal;
}
window.addEventListener('resize', () => (frame.dirty = true));
prefs();
menu();
requestAnimationFrame(frame);

function proximity() {
  const job = Repairs.job(s.n),
    p = world.player,
    dx = job.x - p.x,
    dz = job.z - p.z;
  const d = Math.hypot(dx, dz),
    angle = Nav.diff((Math.atan2(dx, -dz) * 180) / Math.PI, p.yaw);
  return { job, d, angle, near: d <= 1.87 && Math.abs(angle) < 68 };
}
function inspect() {
  const { job, d, angle, near } = proximity();
  if (world.player.zoom) {
    zoom();
    return;
  }
  if (!near) {
    toast('沿环廊走到' + job.name + '附近，面向它按 E');
    return;
  }
  if (!s.gear) s.gear = job.start;
  const { kind, cap, actions, goal } = job;
  let body = '';
  if (kind === 0) {
    body =
      '<p>倾倒至来源罐空或接收罐满。目标容量　' +
      goal.join(' / ') +
      ' L</p><div class="tankset">' +
      s.gear
        .map(
          (v, j) =>
            '<div style="--fill:' +
            (100 * v) / cap[j] +
            '%">' +
            '甲乙丙'[j] +
            '<br>' +
            v +
            ' / ' +
            cap[j] +
            '</div>',
        )
        .join('') +
      '</div><div class="puzzle">' +
      actions.map(([a, b], i) => btn('fix' + i, '甲乙丙'[a] + ' → ' + '甲乙丙'[b])).join('') +
      '</div>';
  } else if (kind === 1) {
    body =
      '<p>点击一组读数加一，右邻读数减一。刻度在 0 至 5 之间循环，目标全部归零。</p><div class="puzzle gears">' +
      s.gear
        .map((x, i) => btn('fix' + i, '<span style="transform:rotate(' + x * 60 + 'deg)"></span>' + x))
        .join('') +
      '</div>';
  } else {
    body =
      '<p>点击触点切换自身和上下左右的通断。全部点亮即可。</p><div class="puzzle relays">' +
      s.gear.map((v, i) => btn('fix' + i, i + 1, v ? 'selected' : '')).join('') +
      '</div>';
  }
  panel(
    'inspect',
    heading('MAINTENANCE　/　' + pad(s.n + 1), job.name) +
      '<p>' +
      job.text +
      '</p>' +
      body +
      '<div class="row">' +
      btn('fixhint', '提示') +
      btn('fixreset', '复位') +
      back() +
      '</div>',
  );
}
function fix(command) {
  const j = Repairs.job(s.n);
  if (command === 'hint') {
    const path = j.solve(s.gear);
    if (!path) return toast('请先复位');
    const step = path[0],
      name =
        j.kind === 0 ? j.actions[step].map((x) => '甲乙丙'[x]).join(' → ') : '第 ' + (step + 1) + ' 个';
    toast('下一步　' + name);
    return;
  }
  s.gear = command === 'reset' ? j.start : j.apply(s.gear, +command);
  if (String(s.gear) === String(j.goal)) {
    delete s.gear;
    s.phase = 'chart';
    resume();
    toast('巡检完成　 ·　 按 E 引航');
  } else inspect();
  persist();
}
