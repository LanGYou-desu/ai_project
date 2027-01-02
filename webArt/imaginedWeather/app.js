(() => {
  const { FAMILIES: F, RANDOM_FEELINGS, INFERENCE } = window.YHJ_DATA;
  const $ = (s) => document.querySelector(s),
    lake = new Lake($('#lake')),
    sound = new WeatherSound();
  const keys = Object.keys(F),
    readings = ['temp', 'humidity', 'pressure', 'visibility'];
  const archiveKey = 'yhj.archive.v2',
    currentKey = 'yhj.current.v2',
    sequenceKey = 'yhj.sequence.v2';
  let persist = true;
  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      persist = false;
      return null;
    }
  }
  function write(key, s) {
    if (persist)
      try {
        localStorage.setItem(key, JSON.stringify(s));
      } catch {
        persist = false;
      }
  }
  const valid = (s) =>
    s &&
    Object.hasOwn(F, s.familyKey) &&
    Number.isFinite(s.seed) &&
    Number.isSafeInteger(s.no) &&
    ['titleA', 'titleB', 'id', 'input'].every((k) => typeof s[k] === 'string') &&
    readings.every((k) => Number.isFinite(s.readings?.[k]));
  function generate(input, key, no) {
    let seed = 125;
    for (const x of input + key + no) seed = (seed * 71 + x.codePointAt(0)) % 2147483647;
    let u = seed;
    const rnd = () => (u = (u * 16807) % 2147483647) / 2147483647;
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const f = F[key],
      name = pick(f.names),
      r = {};
    for (const k of readings) {
      const [a, b] = f.readings[k];
      r[k] = +(a + rnd() * (b - a)).toFixed(k === 'temp' || k === 'visibility' ? 1 : 0);
    }
    return {
      input,
      no,
      seed,
      id: 'lake-' + seed + '-' + no,
      familyKey: key,
      familyLabel: f.label,
      titleA: name.a,
      titleB: name.b,
      enName: name.en,
      description: pick(f.descriptions),
      condition: pick(f.conditions),
      sensation: pick(f.sensations),
      duration: pick(f.durations),
      createdAt: new Date().toISOString(),
      readings: r,
      palette: f.palettes[0],
    };
  }
  const previous = read(archiveKey),
    last = read(currentKey);
  const archive = Array.isArray(previous) ? previous.filter(valid) : [];
  if (previous !== null && (!Array.isArray(previous) || archive.length !== previous.length)) persist = false;
  let serial = Math.max(Number(read(sequenceKey)) || 0, ...archive.map((s) => s.no), valid(last) ? last.no : 0);
  let active = valid(last) ? last : archive[0] || generate('黄昏的山湖', 'fog', 1),
    hour = 2;
  const examples = keys.map((k, i) => generate(RANDOM_FEELINGS[i], k, i + 1));
  const menu = $('nav'),
    dialog = $('dialog'),
    out = $('output');
  const icons = [
    'M4 9h16M2 13h16M6 17h16M8 5h10',
    'M5 13a4 4 0 1 1 2-8a6 6 0 0 1 11 2a3 3 0 0 1 0 6ZM8 17l-2 4m8-4-2 4m8-4-2 4',
    'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3',
    'M14 2 4 14h7l-1 8 10-13h-7Z',
    'M5 12a7 7 0 1 0 14 0a7 7 0 0 0-14 0M12 1v2m0 18v2M1 12h2m18 0h2',
    'M2 8h11a3 3 0 1 0-3-3M5 12h14a3 3 0 1 0-2-5M2 16h11a3 3 0 1 1-3 3',
    'M13 2C17 9 6 10 8 5C-6 25 26 27 19 9L15 13Z',
  ];
  for (const [i, k] of keys.entries()) {
    const b = document.createElement('button');
    b.innerHTML =
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      icons[i] +
      '"/></svg>' +
      F[k].label;
    b.dataset.key = k;
    b.onclick = () => show(examples[i]);
    menu.append(b);
  }
  const title = (s) => s.titleA + s.titleB;
  function show(spec) {
    active = spec;
    const archived = archive.some((s) => s.id === spec.id);
    document.documentElement.style.setProperty('--tone', F[spec.familyKey].palettes[0].rim);
    $('#serial').textContent = archived ? 'NO. ' + String(spec.no).padStart(4, '0') : '山湖观测站　/　预览';
    $('h1').textContent = title(spec);
    $('#english').textContent = spec.enName;
    $('#story').textContent = spec.description;
    $('#feel').textContent = spec.condition + '　·　' + spec.duration;
    for (const b of menu.children) b.setAttribute('aria-pressed', String(b.dataset.key === spec.familyKey));
    lake.set(spec, hour);
    sound.updateSpec(spec);
    if (sound.active) sound.chime(spec);
    const offset = [-3, 2, 0, -1][hour];
    const r = spec.readings;
    $('#numbers').innerHTML = ['温度', '湿度', '气压', '能见度']
      .map(
        (l, i) =>
          '<div>' +
          l +
          '<b>' +
          [
            (r.temp + offset).toFixed(1) + '°',
            Math.min(100, Math.round(r.humidity)) + '%',
            Math.round(r.pressure) + ' hPa',
            r.visibility.toFixed(1) + ' km',
          ][i] +
          '</b></div>'
      )
      .join('');
    $('#forecast').replaceChildren();
    ['晨', '昼', '暮', '夜'].forEach((v, i) => {
      const b = document.createElement('button');
      b.textContent = v + ' ' + Math.round(r.temp + [-3, 2, 0, -1][i]) + '°';
      b.setAttribute('aria-pressed', String(hour === i));
      b.onclick = () => {
        hour = i;
        show(active);
      };
      $('#forecast').append(b);
    });
    out.textContent = archived ? '「' + spec.input + '」' : '';
    $('#open').textContent = '档案 ' + archive.length;
  }
  function collect(spec) {
    archive.unshift(spec);
    write(archiveKey, archive);
    write(currentKey, spec);
    write(sequenceKey, serial);
    show(spec);
    if (!persist) out.textContent = '本机存储不可用，仅在此页面保留。';
  }
  $('form').onsubmit = (e) => {
    e.preventDefault();
    const input =
      $('#feeling-input').value.trim() || RANDOM_FEELINGS[Math.floor(Math.random() * RANDOM_FEELINGS.length)];
    const scored = INFERENCE.map((v) => ({
      key: v.family,
      n: v.words.reduce((n, s) => n + (input.includes(s) ? s.length : 0), 0),
    })).sort((a, b) => b.n - a.n);
    collect(generate(input, scored[0].n ? scored[0].key : active.familyKey, ++serial));
    $('#feeling-input').value = '';
  };
  $('#audio').onclick = () => {
    if (sound.active) sound.disable();
    else sound.enable();
    $('#audio').textContent = sound.active ? '声场 · 开' : '声场 · 关';
    $('#audio').setAttribute('aria-pressed', String(sound.active));
  };
  let pair = [];
  const slider = $('#blend input');
  function blendUI() {
    $('#blend').hidden = pair.length !== 2;
    $('#weights').textContent =
      pair.length === 2
        ? pair[0].titleB + ' ' + (100 - slider.value) + '%　' + pair[1].titleB + ' ' + slider.value + '%'
        : '';
  }
  slider.oninput = blendUI;
  $('#mix').onclick = () => {
    if (pair.length !== 2) return;
    const [a, b] = pair,
      t = Number(slider.value) / 100,
      base = t < 0.5 ? a : b;
    const s = generate(title(a) + ' × ' + title(b) + ' · ' + slider.value + '%', base.familyKey, ++serial);
    s.titleA = a.titleA;
    s.titleB = b.titleB;
    s.enName = 'INTERSECTION';
    for (const key of readings) s.readings[key] = +(a.readings[key] * (1 - t) + b.readings[key] * t).toFixed(1);
    s.blend = [a.familyKey, b.familyKey, t];
    collect(s);
    dialog.close();
  };
  $('#open').onclick = () => {
    const box = $('#records');
    box.replaceChildren();
    pair = [];
    blendUI();
    if (!archive.length) box.textContent = '还没有收藏。先在观测站生成一场天气。';
    for (const s of archive) {
      const row = document.createElement('article'),
        b = document.createElement('button'),
        v = document.createElement('span'),
        check = document.createElement('input');
      b.textContent = title(s) + '　' + new Date(s.createdAt).toLocaleDateString();
      v.textContent = s.input;
      b.append(v);
      b.onclick = () => {
        show(s);
        write(currentKey, s);
        dialog.close();
      };
      check.type = 'checkbox';
      check.setAttribute('aria-label', '交汇 ' + title(s));
      check.onchange = () => {
        if (check.checked) pair.push(s);
        else pair = pair.filter((x) => x !== s);
        for (const x of box.querySelectorAll('input')) x.disabled = !x.checked && pair.length === 2;
        blendUI();
      };
      row.append(b, check);
      box.append(row);
    }
    dialog.showModal();
  };
  $('#close').onclick = () => dialog.close();
  $('#save').onclick = () => {
    const poster = document.createElement('canvas');
    poster.width = 1200;
    poster.height = 1600;
    const g = poster.getContext('2d'),
      src = lake.canvas;
    const z = Math.max(1200 / src.width, 1100 / src.height);
    g.fillStyle = '#14232d';
    g.fillRect(0, 0, 1200, 1600);
    g.drawImage(
      src,
      (1200 - z * src.width) * 0.74,
      (1100 - z * src.height) * 0.5,
      z * src.width,
      z * src.height
    );
    g.fillStyle = '#14232d';
    g.fillRect(0, 1100, 1200, 500);
    g.fillStyle = '#fff1d4';
    g.font = '76px serif';
    g.fillText(title(active), 72, 1236, 1056);
    g.font = '30px monospace';
    g.fillText(
      '臆候局　 /　' + active.enName + '　 /　' + ['清晨', '白昼', '黄昏', '夜晚'][hour],
      72,
      1316,
      1056
    );
    g.font = '34px serif';
    const lines = Array.from(active.input);
    for (let j = 0; j < 3; j++) g.fillText(lines.slice(j * 29, j * 29 + 29).join(''), 72, 1403 + j * 51, 1056);
    const a = document.createElement('a');
    a.download = title(active) + '.png';
    a.href = poster.toDataURL();
    a.click();
  };
  show(active);
})();
