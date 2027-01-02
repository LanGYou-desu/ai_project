(() => {
  const $ = (s) => document.querySelector(s);
  const canvas = $('canvas'),
    g = canvas.getContext('2d', { alpha: false }),
    space = document.createElement('canvas');
  const { sin, cos, PI, floor, min, max } = Math;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const local = document.body.hasAttribute('data-preview') || location.protocol === 'file:';
  const map = $('#map'),
    letter = $('#letter'),
    book = $('#list'),
    field = $('#wish-text');
  let letters = [],
    index = 0,
    total = 0,
    tour = null,
    points = [],
    seed = 1,
    W,
    H,
    dpr,
    stamp = 0;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const id = (n) => String(n).padStart(3, '0');
  const date = (w) =>
    w.ts ? new Date(w.ts * 1000).toLocaleDateString('zh-CN').replaceAll('/', '.') : '星海样信';
  const text = (s, t) => ($(s).textContent = t);
  const hint = (s) => text('#notice', s);
  function glow(c, x, y, r, rgb, a) {
    const q = c.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    q.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.fillStyle = q;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function star(c, x, y, r, k) {
    c.beginPath();
    c.moveTo(x, y - r);
    for (const [u, v] of [
      [0.7, 0],
      [0, 1],
      [-0.7, 0],
      [0, -1],
    ])
      c.quadraticCurveTo(x, y, x + r * u, y + r * v);
    c.fillStyle = k;
    c.fill();
  }
  function planet(c, x, y, R) {
    c.save();
    c.translate(x, y);
    c.rotate(-0.31);
    glow(c, 0, 0, R * 1.8, '239,130,135', 0.23);
    function bands(front) {
      for (let i = 0; i < 86; i++) {
        const r = R * (1.23 + i * 0.012);
        c.beginPath();
        c.ellipse(0, 0, r, r * 0.173, 0, front ? 0 : PI, front ? PI : 2 * PI);
        c.strokeStyle =
          i % 7 === 0 ? '#fff6d593' : i > 56 && i < 64 ? '#9e678922' : i > 72 ? '#ffc89266' : '#e39fb460';
        c.lineWidth = random() * R * 0.023;
        c.stroke();
      }
    }
    bands(false);
    c.save();
    c.beginPath();
    c.arc(0, 0, R, 0, PI * 2);
    c.clip();
    const form = c.createLinearGradient(0, -R, 0, R);
    ['#fff0bf', '#ffbc83', '#fa8a68', '#bc506c', '#5b3561', '#1a254e'].forEach((k, i) =>
      form.addColorStop(i / 5, k)
    );
    c.fillStyle = form;
    c.fillRect(-R, -R, 2 * R, 2 * R);
    for (let i = 0; i < 127; i++) {
      const yy = (random() * 2 - 1) * R;
      c.beginPath();
      c.ellipse(0, yy - R * 2.8, R * 5, R * 2.8, 0, 0, PI);
      c.strokeStyle = i % 3 ? '#fff5ce22' : '#9d395a26';
      c.lineWidth = random() * R * 0.068;
      c.stroke();
    }
    const shade = c.createRadialGradient(-R * 0.76, -R * 0.68, R * 0.14, -R * 0.75, -R * 0.63, R * 1.86);
    shade.addColorStop(0, '#ffe77c00');
    shade.addColorStop(0.54, '#42245540');
    shade.addColorStop(0.82, '#100f40bf');
    shade.addColorStop(1, '#161444');
    c.fillStyle = shade;
    c.fillRect(-R, -R, 2 * R, 2 * R);
    c.restore();
    bands(true);
    c.restore();
  }
  function rebuild() {
    W = innerWidth;
    H = innerHeight;
    dpr = min(2, devicePixelRatio, Math.sqrt(2600000 / (W * H)));
    canvas.width = space.width = W * dpr;
    canvas.height = space.height = H * dpr;
    const c = space.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed = 155;
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#050922');
    bg.addColorStop(0.62, '#1e1751');
    bg.addColorStop(1, '#0a1230');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);
    const mobile = W <= 740,
      scale = min(W, H);
    c.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 280; j++) {
      const u = random(),
        x = u * W,
        y = H * ((mobile ? 0.52 : 0.73) - u * 0.62) + H * (random() - 0.5) * 0.24;
      glow(
        c,
        x,
        y,
        (0.02 + random() ** 2 * 0.215) * scale,
        ['97,66,220', '225,78,109', '56,128,215', '133,67,202'][j % 4],
        0.042 + random() * 0.1
      );
    }
    for (let i = 0; i < 19000; i++) {
      const u = random(),
        x = u * W,
        y = H * ((mobile ? 0.52 : 0.73) - u * 0.62) + H * (random() + random() + random() - 1.5) * 0.24;
      const r = random() ** 6 * 1.35 + 0.2;
      c.fillStyle = i % 3 ? '#d6d9ff68' : '#ffbe8755';
      c.fillRect(x, y, r, r);
    }
    for (let i = 0; i < 1750; i++) {
      const x = W * random(),
        y = H * random(),
        r = random() ** 8 * 2 + 0.3;
      c.fillStyle = i % 2 ? '#fee6b4ad' : '#a7cffde0';
      c.fillRect(x, y, r, r);
      if (i % 26 === 0) {
        glow(c, x, y, 9, '149,214,255', 0.48);
        star(c, x, y, 2 + r * 2, '#ffedbd');
      }
    }
    c.globalCompositeOperation = 'source-over';
    planet(c, W * (mobile ? 0.23 : 0.238), H * (mobile ? 0.187 : 0.32), scale * (mobile ? 0.101 : 0.126));
    const img = c.getImageData(0, 0, space.width, space.height);
    for (let j = 0; j < img.data.length; j += 4) {
      const noise = (random() - 0.5) * 10;
      for (let i = 0; i < 3; i++) img.data[j + i] += noise;
    }
    c.putImageData(img, 0, 0);
    place();
  }
  function paint(time) {
    const t = reduced.matches ? 0 : time * 0.001;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(space, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed = 55;
    for (let i = 0; i < 65; i++) {
      const x = W * random(),
        y = H * random();
      star(g, x, y, 3 + 2.5 * cos(i + t * 1.74), '#fff5d7');
    }
    for (let j = 0; j < 2; j++) {
      const f = (t + 4 * j) % 11;
      if (f > 1.8 || !f) continue;
      const X = W * (0.84 - 0.34 * j) - 314 * f,
        Y = H * (0.02 + 0.22 * j) + 129 * f + 19 * f * f;
      g.globalAlpha = min(1, f * 4, (1.8 - f) * 3);
      for (let i = 0; i < 93; i++) {
        const u = i / 152,
          r = 1.7 * (1 - i / 94);
        g.fillStyle = i < 28 ? '#fffbd6' : '#ffad97';
        g.beginPath();
        g.arc(X + 314 * u, Y - u * 129 - 19 * u * (2 * f - u), r, 0, 2 * PI);
        g.fill();
      }
      glow(g, X, Y, 21, '255,226,155', 0.8);
      g.globalAlpha = 1;
    }
    g.beginPath();
    g.strokeStyle = '#ffde9096';
    g.lineWidth = 1;
    g.setLineDash([3, 5]);
    g.lineDashOffset = -t * 6;
    for (const pt of points) g.lineTo(pt.x, pt.y);
    g.stroke();
    g.setLineDash([]);
    const active = points.find((b) => b.i === index);
    if (active) glow(g, active.x, active.y, 62 + sin(t * 2.5) * 10, '255,195,106', 0.49);
  }
  function tick(now) {
    if (!reduced.matches && now - stamp > 32) {
      stamp = now;
      paint(now);
    }
    requestAnimationFrame(tick);
  }
  function place() {
    const { width: w, height: h, top, left } = map.getBoundingClientRect();
    const cols = max(1, min(4, floor(w / 79))),
      rows = max(1, min(3, floor(h / 88)));
    const batch = cols * rows,
      start = floor(index / batch) * batch;
    const page = letters.slice(start, start + batch);
    const layout = [
      [0.13, 0.58],
      [0.31, 0.24],
      [0.59, 0.45],
      [0.8, 0.19],
      [0.94, 0.52],
      [0.71, 0.82],
      [0.37, 0.79],
    ];
    points = [];
    map.replaceChildren();
    page.forEach((wish, j) => {
      const i = start + j;
      const row = floor(j / cols),
        col = row % 2 ? cols - 1 - (j % cols) : j % cols;
      const [a, b] =
        page.length <= 7 && w >= 290 && h >= 276
          ? layout[j]
          : [(col + 0.5 + 0.116 * sin(j * 7)) / cols, (row + 0.46 + 0.09 * cos(j * 3)) / rows];
      const x = w * a,
        y = h * b;
      points.push({ x: left + x, y: top + y, i });
      const button = document.createElement('button');
      button.className = 'star';
      button.setAttribute('aria-label', '阅读星信 ' + id(i + 1));
      button.setAttribute('aria-current', String(i === index));
      button.innerHTML = '<span>✦</span><small>' + id(i + 1) + '</small>';
      button.style.left = x + 'px';
      button.style.top = y + 'px';
      button.onclick = () => {
        stop();
        select(i);
        map.children[j]?.focus({ preventScroll: true });
      };
      map.append(button);
    });
    paint(performance.now());
  }
  function select(n) {
    index = letters.length ? (n + letters.length) % letters.length : 0;
    const wish = letters[index];
    text('#no', wish ? 'LETTER　' + id(index + 1) + ' / ' + id(letters.length) : 'STELLAR POST');
    text('time', wish ? date(wish) : '');
    text('#message', wish ? wish.t : '夜空还空着。来寄出这里的第一封星信吧。');
    for (const b of ['#prev', '#next', '#tour']) $(b).disabled = letters.length < 2;
    $('#copy').disabled = !wish;
    text('#index', '星信簿 ' + total);
    place();
  }
  function stop() {
    clearInterval(tour);
    tour = null;
    text('#tour', '自动巡游');
    $('#tour').setAttribute('aria-pressed', 'false');
  }
  for (const [s, i] of [
    ['#prev', -1],
    ['#next', 1],
  ])
    $(s).onclick = () => {
      stop();
      select(index + i);
    };
  $('#tour').onclick = () => {
    if (tour) return stop();
    text('#tour', '停止巡游');
    $('#tour').setAttribute('aria-pressed', 'true');
    tour = setInterval(() => {
      if (!document.hidden) select(index + 1);
    }, 6000);
  };
  $('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(letters[index].t);
      hint('星信已复制');
    } catch {
      const range = document.createRange();
      range.selectNodeContents($('#message'));
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(range);
      hint('已选中文字，可手动复制');
    }
  };
  function search() {
    const q = $('input').value.trim().toLowerCase(),
      box = $('#matches');
    box.replaceChildren();
    letters.forEach((w, i) => {
      if (q && !w.t.toLowerCase().includes(q) && !id(i + 1).includes(q)) return;
      const b = document.createElement('button'),
        n = document.createElement('small');
      n.textContent = id(i + 1) + '　' + date(w);
      b.append(n, w.t);
      b.onclick = () => {
        book.close();
        select(i);
      };
      box.append(b);
    });
    if (!box.children.length) box.textContent = '没有找到星信';
  }
  $('input').oninput = search;
  $('#index').onclick = () => {
    stop();
    $('input').value = '';
    search();
    book.showModal();
    $('input').focus();
  };
  $('#write').onclick = () => {
    stop();
    letter.showModal();
    field.focus();
  };
  for (const btn of document.querySelectorAll('[data-close]'))
    btn.onclick = () => btn.closest('dialog').close();
  field.oninput = () => {
    const n = Array.from(field.value.trim()).length;
    text('#count', n + ' / 80');
    $('#send').disabled = n === 0 || n > 80;
    text('output', '');
  };
  $('form').onsubmit = async (e) => {
    e.preventDefault();
    const t = field.value.trim();
    if (!t || Array.from(t).length > 80 || $('#send').disabled) return;
    $('#send').disabled = true;
    field.readOnly = true;
    try {
      let result;
      if (local) result = { wish: { t, ts: Date.now() / 1000, id: 'p' + total }, count: total + 1 };
      else {
        const response = await fetch('/api/wishes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: t }),
        });
        result = await response.json();
        if (!response.ok || !result.ok) throw Error(result.error || '寄信失败，草稿已保留。');
      }
      total = result.count;
      letters.unshift(result.wish);
      if (!local) letters.length = min(letters.length, 400);
      field.value = '';
      field.oninput();
      letter.close();
      select(0);
      hint(local ? '已投递到本页，刷新后清空。' : '已保存到这台邮局');
    } catch (err) {
      text('output', err.message);
      $('#send').disabled = false;
    } finally {
      field.readOnly = false;
    }
  };
  addEventListener('keydown', (e) => {
    if (letter.open || book.open || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') $('#prev').click();
    if (e.key === 'ArrowRight') $('#next').click();
  });
  async function init() {
    field.oninput();
    text(
      '#privacy',
      local
        ? '体验模式 · 星信仅在本页显示，刷新后清空。'
        : '星信会在本机服务中公开展示，请勿填写隐私信息。每 12 秒可投递一封。'
    );
    hint(local ? '体验模式 · 刷新后清空' : '本机邮局');
    $('#write').disabled = true;
    if (local) {
      letters = [
        '晚风吹到阳台时，我忽然想起那年夏天，我们骑车去看海。',
        '给未来的我，愿你依然会为一场日落停下脚步。',
        '晚班车上的陌生人，谢谢你帮我留下那个靠窗的位置。',
        '窗台那株薄荷又长出两片叶子了。',
        '星光走了很远才到这里，你可以慢慢来。',
        '今天终于学会了游泳。明天，去更深一点的地方。',
        '那封一直没有寄出的信，今晚交给星星。',
      ].map((t, i) => ({ id: 'example' + i, t }));
      total = letters.length;
    } else {
      try {
        const response = await fetch('/api/wishes?scope=all', { cache: 'no-store' });
        const data = await response.json();
        if (!response.ok || !data.ok) throw Error();
        letters = data.wishes.reverse();
        total = data.count;
      } catch {
        hint('星信读取失败，请检查本地服务后刷新。');
        text('#message', '暂时无法连接邮局。');
        return;
      }
    }
    select(0);
    $('#write').disabled = false;
  }
  addEventListener('resize', rebuild);
  reduced.addEventListener('change', () => paint(0));
  rebuild();
  init();
  requestAnimationFrame(tick);
})();
