'use strict';
// Side voyages own their save slot. An interrupted sortie cannot overwrite a watch.
const voyageKey = 'northcape.rescue.1';
let voyages,
  pilot = null,
  fromWatch = false,
  motor,
  motorGain,
  nextSave = 0;
function logbook() {
  if (!voyages) voyages = read(voyageKey, { runs: {}, best: {} });
  return voyages;
}
function logPilot() {
  if (pilot) logbook().runs[pilot.i] = pilot;
  store(voyageKey, logbook());
}
function formatTime(t) {
  return Math.floor(t / 60) + '′' + pad(Math.floor(t) % 60) + '″';
}
function salvageIndex() {
  return Pilot.missions.findIndex((m) => m.n === s.n);
}
function offer() {
  let i = salvageIndex();
  return i < 0
    ? ''
    : btn('sail' + i, '出海搜寻　·　' + Pilot.missions[i].title + (logbook().best[i] ? '　✓' : ''));
}
function bonus() {
  return Object.keys(logbook().best).length === 6
    ? '<blockquote><b>冲洗后的底片</b><br>把六件遗物摊在暗房的红灯下，我终于看清照片的另一半。母亲手里拿着两张去内陆的车票。背面写着：“等你学会自己靠岸，就换我坐在艇首了。”</blockquote>'
    : '';
}
function missionList() {
  const { best, runs } = logbook();
  panel(
    'voyages',
    heading('SEARCH & RECOVERY　 /　' + Object.keys(best).length + ' OF 6', '海上搜寻') +
      '<p>驾驶北岬救援艇，寻找母亲留下的六件遗物。出海记录与主线分开保存。</p><div class="routes">' +
      Pilot.missions
        .map((m, i) =>
          btn(
            'sail' + i,
            '<b>0' +
              (i + 1) +
              '</b>　' +
              m.title +
              '<small>' +
              Watches[m.n].weather +
              '　' +
              (runs[i]
                ? '继续'
                : best[i]
                  ? '✓ ' + formatTime(best[i].score)
                  : m.course.length + ' 道浮标') +
              '</small>',
          ),
        )
        .join('') +
      '</div>' +
      bonus() +
      btn('back', '返回标题'),
  );
}
function sailBrief(i) {
  const m = Pilot.missions[i],
    { best, runs } = logbook();
  panel(
    'sortie',
    heading('SAR 037　/　' + Watches[m.n].weather + '　 ·　' + Watches[m.n].time, m.title) +
      '<blockquote>' +
      m.intro +
      '</blockquote><p>按住 <b>W</b> 加速，<b>A / D</b> 转舵，<b>S</b> 倒车。雷达上方是艇首，金点是目标。依次从红绿浮标中间通过，避开灰色礁石。</p>' +
      '<p>在浮筏和码头附近松开油门，用<b>空格</b>刹停。相距 10 米内、航速低于 4.9 节时按 <b>E</b> 操作。返航可以自由选路。触礁每次加罚 10 秒。</p>' +
      (best[i] ? '<p>最佳用时　' + formatTime(best[i].score) + '　 ·　 ' + m.letter + '</p>' : '') +
      '<div class="row">' +
      gold('launch' + i, runs[i] ? '继续出海' : '解缆出海') +
      btn('list', fromWatch ? '回交班页' : '所有航线') +
      '</div>',
  );
}
function startPilot(i) {
  if (!ensureWorld()) return;
  pilot = logbook().runs[i] || Pilot.start(i);
  pilot.speed = 0;
  pilot.turn = 0;
  nextSave = pilot.time + 4;
  world.player.zoom = 0;
  world.load(Pilot.missions[i].n, true);
  playing = true;
  $('home').hidden = true;
  resume();
  logPilot();
}
function stopPilot() {
  if (pilot) logPilot();
  pilot = null;
  if (fromWatch) {
    world.load(s.n, true);
    decision();
  } else {
    menu();
    missionList();
  }
}
function pilotControls() {
  $('hud').className = 'atsea';
  $('controls').innerHTML = [
    ['action', 'E', '打捞 / 靠泊'],
    ['brake', '空格', '刹停'],
    ['forward', 'F', '正视'],
    ['hint', 'H', '帮助'],
    ['pause', 'P', '暂停'],
  ]
    .map(([id, k, t]) => btn(id, '<kbd>' + k + '</kbd>' + t))
    .join('');
  $('task').innerHTML =
    '<div class="label">SAR 037　/　' +
    Pilot.missions[pilot.i].title +
    '</div><strong id="leg"></strong><div id="fixInfo"></div>';
}
function pilotAction(id) {
  if (id === 'forward' || id === 'zoom') {
    pilot.look = 0;
    pilot.pitch = -10;
    return;
  }
  if (id === 'brake') {
    pilot.speed = 0;
    return;
  }
  if (id === 'hint') {
    toast('W 前进　A / D 转舵　S 倒车　·　沿金点航行，返航绕开灰色礁石');
    return;
  }
  if (id === 'pause') {
    logPilot();
    panel(
      'rest',
      heading('SAR　 /　 RESCUE', '停机待命') +
        '<p>已记住当前船位。松开油门或按空格减速，按 F 将视线转回艇首。可原地转向。</p><div class="row">' +
        gold('back', '继续出海') +
        btn('settings', '设置') +
        btn('restartSail', '重走航线') +
        btn('mooring', '暂离') +
        '</div>',
    );
    return;
  }
  if (id !== 'action') return;
  const m = Pilot.missions[pilot.i],
    event = Pilot.recover(pilot);
  if (event === 'lift') {
    pilot.speed = 0;
    logPilot();
    blip(870, 0.45);
    panel(
      'pickup',
      heading('RECOVERED　/　037', m.title) +
        '<blockquote>' +
        m.letter +
        '</blockquote><p>物件已系在前甲板。现在可以自由选路，沿灯塔方向返回金点标记的码头。</p>' +
        gold('back', '启程返航'),
    );
  } else if (event === 'dock') {
    const { i, time, bumps } = pilot,
      score = time + bumps * 10;
    const { best, runs } = logbook();
    const improved = !best[i] || score < best[i].score;
    if (improved) best[i] = { time, bumps, score };
    delete runs[i];
    pilot = null;
    logPilot();
    panel(
      'landed',
      heading('NORTH CAPE　/　' + Object.keys(best).length + ' OF 6', '平安靠岸') +
        '<blockquote>' +
        m.letter +
        '</blockquote><p>航行 ' +
        formatTime(time) +
        '　 ·　 触礁 ' +
        bumps +
        ' 次　 ·　 计时 ' +
        formatTime(score) +
        (improved ? '　 新纪录' : '') +
        '</p>' +
        bonus() +
        gold('mooring', fromWatch ? '交班' : '返回航线'),
    );
  } else
    toast(
      { gate: '先依次通过闪光浮标', far: '请靠近至 10 米以内', fast: '航速过快，松开油门并刹停' }[event],
    );
}
function drive(dt) {
  const event = Pilot.step(pilot, world.player.keys, dt);
  if (event) {
    if (event === 'gate') {
      blip(840, 0.24);
      logPilot();
    } else if (event === 'limit') toast('已到航区边界，转舵返回');
    else {
      blip(93, 0.52);
      toast('擦撞礁石　＋10 秒　·　倒车或转舵脱离');
    }
  }
  if (pilot.time >= nextSave) {
    logPilot();
    nextSave = pilot.time + 4;
  }
}
function motorSound() {
  if (!ctx) return;
  if (!motor && pilot) {
    motor = ctx.createOscillator();
    motor.type = 'triangle';
    motorGain = ctx.createGain();
    motorGain.gain.value = 0;
    motor.connect(motorGain).connect(master);
    motor.start();
  }
  if (!motor) return;
  const speed = pilot ? Math.abs(pilot.speed) : 0;
  motor.frequency.setTargetAtTime(
    38 + speed * 5 + Math.sin(ctx.currentTime * 19) * 1.5,
    ctx.currentTime,
    0.05,
  );
  motorGain.gain.setTargetAtTime(
    pilot && !modal && !document.hidden ? 0.083 + speed * 0.015 : 0,
    ctx.currentTime,
    0.06,
  );
}
function pilotHUD() {
  const p = pilot,
    t = Pilot.target(p),
    m = Pilot.missions[p.i],
    speed = Math.abs(p.speed) * 1.944;
  const leg = t.gate
    ? '通过浮标 ' + (p.checkpoint + 1) + ' / ' + m.course.length
    : p.cargo
      ? '返航靠泊'
      : '打捞漂流箱';
  $('leg').textContent = leg;
  $('fixInfo').textContent =
    (p.speed < -0.1 ? '倒车 ' : '') +
    speed.toFixed(1) +
    ' kn　 ·　 ' +
    formatTime(p.time + p.bumps * 10);
  $('identify').textContent = '';
  $('prompt').textContent =
    !t.gate && t.distance <= 10
      ? Math.abs(p.speed) > 2.5
        ? '空格　刹停'
        : p.cargo
          ? 'E　系缆靠泊'
          : 'E　打捞遗物'
      : (Math.abs(t.delta) < 5
          ? '↑ 直行'
          : (t.delta < 0 ? '↶ 左转 ' : '↷ 右转 ') + Math.round(Math.abs(t.delta)) + '°') +
        '　 ·　 ' +
        Math.ceil(t.distance) +
        ' m' +
        (p.time < 8 && innerWidth > 750 ? '　 ·　W 前进　A / D 转向' : '');
  const c = $('radar').getContext('2d'),
    a = (p.yaw * Math.PI) / 180;
  c.clearRect(0, 0, 340, 340);
  c.save();
  c.translate(170, 170);
  function circle(x, y, r, fill) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    } else c.stroke();
  }
  c.lineWidth = 2;
  c.strokeStyle = '#ffd99c7a';
  circle(0, 0, 166, '#03171ed9');
  circle(0, 0, 166);
  c.clip();
  c.strokeStyle = '#71b9b155';
  circle(0, 0, 55);
  circle(0, 0, 110);
  c.beginPath();
  c.moveTo(0, -165);
  c.lineTo(0, 165);
  c.moveTo(-165, 0);
  c.lineTo(165, 0);
  c.stroke();
  const xy = (q) => [
    ((q.x - p.x) * Math.cos(a) + (q.z - p.z) * Math.sin(a)) * 2.25,
    ((q.z - p.z) * Math.cos(a) - (q.x - p.x) * Math.sin(a)) * 2.25,
  ];
  for (const q of m.rocks) circle(...xy(q), (q.r + 1.5) * 2.25, '#9da5a5');
  circle(...xy({ x: 0, z: 0 }), 24, '#8c8271');
  for (const q of m.course) circle(...xy(q), 5, '#81cec1');
  const [x, y] = xy(t.point),
    f = Math.max(1, Math.hypot(x, y) / 150);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(x / f, y / f);
  c.strokeStyle = '#e8b058';
  c.setLineDash([5, 7]);
  c.stroke();
  circle(x / f, y / f, 10, '#ffbf47');
  c.beginPath();
  c.moveTo(0, -17);
  c.lineTo(12, 13);
  c.lineTo(0, 8);
  c.lineTo(-12, 13);
  c.closePath();
  c.fillStyle = 'white';
  c.fill();
  c.restore();
}
