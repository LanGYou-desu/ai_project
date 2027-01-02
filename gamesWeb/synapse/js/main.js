(function (root) {
  'use strict';
  const NW = root.Synapse.network.Network;
  const TR = root.Synapse.trainer.Trainer;
  const DST = root.Synapse.datasets.DATASETS;
  const ED = root.Synapse.editor.SynapseEditor;
  const R = root.Synapse.render;
  const audio = root.Synapse.audio;
  const L = root.Synapse.losses;
  const TT = root.Synapse.tictactoe;

  const $ = function (id) {
    return document.getElementById(id);
  };

  const S = { sizes: {}, hp: {}, best: loadBest(), tool: 'probe', muted: false };
  function loadBest() {
    try {
      return JSON.parse(localStorage.getItem('synapse.best')) || {};
    } catch (e) {
      return {};
    }
  }
  function saveBest() {
    try {
      localStorage.setItem('synapse.best', JSON.stringify(S.best));
    } catch (e) {
      /* ignore */
    }
  }

  const CHALLENGES = [
    { id: 'xor', goal: 0.95, goalLabel: '准确率 ≥ 95%', hint: '一条直线分不开 → 必须有隐藏层，试试 2-4-1' },
    { id: 'moons', goal: 0.9, goalLabel: '准确率 ≥ 90%', hint: 'tanh 隐藏层 + 交叉熵，预设即可过关' },
    { id: 'spiral', goal: 0.8, goalLabel: '准确率 ≥ 80%', hint: '16 个神经元不够就加一层 / 加神经元' },
    { id: 'digits', goal: 0.9, goalLabel: '准确率 ≥ 90%', hint: 'softmax 输出 + 交叉熵，试着加深网络' },
    { id: 'tictactoe', goal: 0.8, goalLabel: '教师落子 ≥ 80%', hint: '训练完跟它对一局棋' },
  ];

  const CONCEPTS = [
    {
      t: '神经元 NEURON',
      b: '一个"小计算器"：把每个输入乘上权重再求和，加上偏置，最后过一个激活函数，吐出一个数字。',
      tip: '在织造台里选中一个神经元，试试改它的偏置。',
    },
    {
      t: '权重 WEIGHT',
      b: '每条连线上的"音量旋钮"：正权重放大信号，负权重把信号反过来。训练的本质就是不断拧这些旋钮。',
      tip: '点一条连线，看它的权重值；训练时它一直在变。',
    },
    {
      t: '偏置 BIAS',
      b: '神经元的"起跑线"：即使所有输入都是 0，偏置也决定它偏向激活还是沉默。',
      tip: '给某个神经元一个很大的偏置，观察输出层变化。',
    },
    {
      t: '激活函数 ACTIVATION',
      b: '给神经元注入"非线性"：sigmoid 压到 0~1，tanh 压到 -1~1，ReLU 直接砍掉负数。没有非线性，再多层也只是一条直线。',
      tip: '把隐藏层从 sigmoid 换成 tanh，感受收敛速度。',
    },
    {
      t: '前向传播 FORWARD',
      b: '数据从输入层开始，一层层加权求和、激活，最后在输出层得到预测。',
      tip: '移动探针，比较网络图不同层的响应。',
    },
    {
      t: '损失函数 LOSS',
      b: '量化"预测离答案有多远"：MSE 计算平方误差，交叉熵惩罚"信誓旦旦却答错"。损失越小，模型越好。',
      tip: '损失曲线在训练时实时下降，就是网络在变聪明。',
    },
    {
      t: '反向传播 BACKPROP',
      b: '从输出层开始，把损失的责任按链式法则一层层"分摊"回每个权重——谁对错误贡献大，谁被修得多。',
      tip: '这是整个沙盒最硬核的一块：梯度校验测试验证了它的正确性。',
    },
    {
      t: '梯度下降 GRADIENT DESCENT',
      b: '沿着"损失下降最快的方向"迈一小步，不断重复。就像摸黑下山：哪边陡就往哪边走。',
      tip: '把学习率调大，看损失曲线怎样震荡甚至起飞。',
    },
    {
      t: '学习率 LEARNING RATE',
      b: '一步迈多大：太大 → 在谷底来回震荡甚至发散；太小 → 蜗牛爬，半天学不会。',
      tip: '同一份数据，lr=0.01 和 lr=1.0 各试一次，对比曲线。',
    },
    {
      t: '动量 MOMENTUM',
      b: '像下坡的球带着惯性：保留上一次更新的势头，能冲过小坑、躲开震荡，更快更稳。',
      tip: '把动量改成 0 再训练，感受"没惯性的球"怎么爬。',
    },
    {
      t: '批大小与回合 BATCH & EPOCH',
      b: '一个"回合" = 把整个数据集过一遍；训练时按"批"分批计算梯度。批越大梯度越稳，但更新越少。',
      tip: 'XOR 只有 4 个样本，批大小填 4 就是全批训练。',
    },
    {
      t: '过拟合 OVERFITTING',
      b: '容量太大时，网络会"背答案"而不是学规律：训练集满分、换新数据就露馅。',
      tip: '给螺旋加一层，比较训练准确率和验证准确率。',
    },
    {
      t: '种子与确定性 SEED',
      b: '随机初始化、数据洗牌都由种子决定。同一种子 → 完全相同的随机序列 → 训练结果可复现。',
      tip: '同一网络同一超参，换一个种子看看结果差多少。',
    },
  ];

  function buildConceptCards() {
    const grid = $('concept-cards');
    grid.innerHTML = '';
    for (const c of CONCEPTS) {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML =
        '<div class="c-head"><span class="c-name">' +
        c.t +
        '</span></div>' +
        '<div class="c-body">' +
        c.b +
        '</div>' +
        '<div class="c-tip">试一试 · ' +
        c.tip +
        '</div>';
      grid.appendChild(card);
    }
  }

  function writeHPInputs() {
    $('hp-lr').value = S.hp.lr;
    $('hp-momentum').value = S.hp.momentum;
    $('hp-batch').value = S.hp.batch;
    $('hp-epochs').value = S.hp.epochs;
    $('hp-seed').value = S.hp.seed;
    $('hp-loss').value = S.hp.loss;
  }

  let vizRangeCache = null,
    vizRangeDs = null;
  function rangeOf(ds) {
    if (vizRangeDs === ds && vizRangeCache) return vizRangeCache;
    let xmin = Infinity,
      xmax = -Infinity,
      ymin = Infinity,
      ymax = -Infinity;
    for (const inp of ds.inputs) {
      if (inp[0] < xmin) xmin = inp[0];
      if (inp[0] > xmax) xmax = inp[0];
      if (inp[1] < ymin) ymin = inp[1];
      if (inp[1] > ymax) ymax = inp[1];
    }
    const px = (xmax - xmin) * 0.15 || 0.5,
      py = (ymax - ymin) * 0.15 || 0.5;
    vizRangeDs = ds;
    vizRangeCache = [xmin - px, xmax + px, ymin - py, ymax + py];
    return vizRangeCache;
  }

  const pct = (x) => (100 * x).toFixed(1) + '%';
  const notice = (s) => ($('notice').textContent = s);
  const viz = () => DST[S.dsId].viz;
  const clamp = (x, l, h) => Math.min(h, Math.max(l, x));
  const bounds = {
    lr: [0.0001, 5],
    momentum: [0, 0.999],
    batch: [1, 4096],
    epochs: [1, 20000],
    seed: [1, 999999],
  };
  function normalized(hp) {
    const out = { loss: hp.loss === 'mse' ? 'mse' : 'ce' };
    for (const [k, [a, b]] of Object.entries(bounds)) {
      const n = clamp(Number(hp[k]) || a, a, b);
      out[k] = ['lr', 'momentum'].includes(k) ? n : Math.trunc(n);
    }
    return out;
  }
  function updateHP() {
    const input = {};
    for (const key of Object.keys(S.hp)) input[key] = $('hp-' + key).value;
    const prev = S.hp;
    S.hp = normalized(input);
    writeHPInputs();
    if (prev.seed !== S.hp.seed) return reset();
    notice('已更新训练参数');
    if (prev.loss !== S.hp.loss) return prepare(S.net);
    S.trainer.updateOpts({ ...S.hp, batchSize: S.hp.batch });
    if (S.trainer.state.done) S.running = false;
    refresh();
  }
  function buildSets() {
    const names = ['异或', '双月', '螺旋', '手写数字', '井字棋'];
    const motifs = [
      '<circle cx="13" cy="8" r="5"/><circle cx="39" cy="30" r="5"/><path fill="#ffaf70" d="M39 1l7 7-7 7-7-7zM13 23l7 7-7 7-7-7z"/>',
      '<g fill="none" stroke="#65eed1" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 6"><path d="M4 20a14 14 0 0 1 28 0"/><path stroke="#ffaf70" d="M20 18a14 14 0 0 0 28 0"/></g>',
      [1, -1]
        .map((s) =>
          Array.from(
            { length: 17 },
            (_, i) =>
              '<circle fill="' +
              (s > 0 ? '#65eed1' : '#ffaf70') +
              '" cx="' +
              (26 + s * (3 + i) * Math.cos(0.35 * i)) +
              '" cy="' +
              (19 + s * (3 + i) * Math.sin(0.35 * i)) +
              '" r="1.7"/>'
          ).join('')
        )
        .join(''),
      [2, 5]
        .map((n, k) =>
          root.Synapse.datasets
            .glyphArray(n)
            .map((v, i) =>
              v
                ? '<rect fill="' +
                  (k ? '#ffaf70' : '#65eed1') +
                  '" x="' +
                  (4 + k * 25 + (i % 5) * 4) +
                  '" y="' +
                  (5 + Math.floor(i / 5) * 4) +
                  '" width="3" height="3"/>'
                : ''
            )
            .join('')
        )
        .join(''),
      '<path stroke="#7586a0" d="M19 1v36M32 1v36M6 12h40M6 25h40"/><path stroke="#ffaf70" stroke-width="2" d="M9 3l7 7m-7 0 7-7m19 24 7 7m-7 0 7-7"/><g fill="none" stroke="#65eed1" stroke-width="2"><circle cx="25.5" cy="18.5" r="4"/><circle cx="12.5" cy="31" r="4"/></g>',
    ];
    CHALLENGES.forEach(({ id }, i) => {
      const el = document.createElement('button');
      el.id = 'ds-' + id;
      el.innerHTML =
        '<svg aria-hidden="true" viewBox="0 0 52 38" fill="#65eed1">' +
        motifs[i] +
        '</svg><span>' +
        names[i] +
        '<small>' +
        id.toUpperCase() +
        '</small></span>';
      el.onclick = () => {
        if (S.dsId !== id || S.custom) loadDataset(id);
      };
      $('sets').appendChild(el);
    });
  }
  function loadDataset(id, imported) {
    const d = DST[id],
      p = d.preset;
    const ed = new ED({ inputCount: d.in, outputCount: d.out, outAct: d.outAct });
    p.layers.slice(1, -1).forEach((n, i) => ed.addHiddenLayer(i + 1, n, p.hiddenAct));
    ed.autoWire();
    const ds = d.make(p.seed);
    Object.assign(S, {
      dsId: id,
      editor: imported?.editor || ed,
      dataset: ds,
      base: ds.inputs.length,
      range: rangeOf(ds),
      validation: ['digits', 'moons', 'spiral'].includes(id) ? d.make(p.seed + 831) : null,
      hp: imported?.hp || normalized({ ...p, batch: p.batchSize }),
      custom: !!imported,
      imported: !!imported,
      ttt: null,
      sel: null,
      drag: null,
      wire: false,
      src: null,
      brush: null,
      probe: ds.inputs[0].slice(),
      digit: 3,
      ink: root.Synapse.datasets.glyphArray(3),
      tool: 'probe',
    });
    for (const [x, y, c] of imported?.points || []) {
      ds.inputs.push([x, y]);
      ds.targets.push([c]);
    }
    for (const c of CHALLENGES) $('ds-' + c.id).classList.toggle('on', c.id === id);
    $('ds-desc').textContent = d.desc;
    $('paint').hidden = d.viz !== 'boundary';
    $('digits').hidden = d.viz !== 'digits';
    $('mistakes').hidden = d.viz === 'tictactoe';
    $('wire').classList.remove('on');
    $('help').textContent = '点选节点或连线来编辑，拖动节点可重新排列';
    if (d.viz === 'tictactoe') newTTT(1);
    else updateVizHead();
    writeHPInputs();
    resize();
    prepare(imported?.net || S.editor.toNetwork(S.hp.seed));
    notice(CHALLENGES.find((c) => c.id === id).hint);
  }
  function reset() {
    prepare(S.editor.toNetwork(S.hp.seed));
    notice('已按当前结构和种子重置权重');
  }
  function clearSel() {
    S.sel = null;
    S.src = null;
    S.drag = null;
    $('node-panel').hidden = true;
  }
  function prepare(net) {
    clearSel();
    S.running = false;
    S.net = net;
    S.trainer = new TR(net, { ...S.hp, batchSize: S.hp.batch });
    S.trainer.prepare(S.dataset);
    S.cursor = 0;
    refresh();
  }
  function measure() {
    S.metrics = S.trainer.evaluate();
    S.valid = S.validation ? S.trainer.evaluate(S.validation) : null;
  }
  function refresh() {
    measure();
    const t = S.trainer,
      { epoch, history, done, diverged } = t.state,
      best = t.bestPoint?.entry,
      fork = t.fork?.state;
    $('st-epoch').textContent = epoch;
    $('total').textContent = ' / ' + S.hp.epochs;
    $('progress').style.width = Math.min(100, (epoch / S.hp.epochs) * 100) + '%';
    $('loss').textContent = S.metrics.loss.toFixed(4);
    $('acc').textContent = pct(S.metrics.acc);
    $('hold').hidden = !S.valid;
    $('val').textContent = S.valid ? pct(S.valid.acc) : '';
    $('count').textContent = S.dataset.inputs.length + ' 样本';
    $('dims').textContent = S.net.layers.join(' → ');
    $('goal').textContent = S.custom ? '自由实验' : challengeLabel();
    $('btn-train').textContent = S.running ? 'Ⅱ 暂停' : done ? '▶ 再训练' : epoch ? '▶ 继续训练' : '▶ 开始训练';
    $('step').disabled = S.running || done;
    $('save-fork').disabled = !epoch || diverged;
    $('load-fork').disabled = !fork;
    $('recover-best').disabled = !best;
    $('recover-best').textContent = '回到最佳 · ' + (best?.epoch || '—');
    const delta = fork ? S.metrics.loss - fork.loss : 0;
    $('fork-info').textContent = fork
      ? fork.epoch + ' 轮 · Δ ' + (delta > 0 ? '+' : '') + delta.toFixed(4)
      : '尚未记录';
    $('undo').disabled = S.dataset.inputs.length <= S.base;
    $('less').disabled = !S.editor.hiddenLayerCount();
    $('layer').disabled = S.editor.hiddenLayerCount() >= 5;
    $('mistakes').disabled = !S.metrics.mistakes.length;
    $('mistakes').textContent = '定位误判 · ' + S.metrics.mistakes.length;
    document
      .querySelectorAll('[data-tool]')
      .forEach((el) => el.classList.toggle('on', el.dataset.tool === S.tool));
    if (diverged) notice('训练发散，请回到最佳轮次或降低学习率重置');
    else if (done) notice('本次训练已完成，可增加轮次继续训练');
    draw();
  }
  function challengeLabel() {
    const c = CHALLENGES.find((c) => c.id === S.dsId),
      best = S.best[c.id] || 0;
    return (best >= c.goal ? '✓ 已达标' : '目标') + ' · ' + c.goalLabel + (best ? '　最高 ' + pct(best) : '');
  }
  function advance() {
    const e = S.trainer.runEpoch();
    if (e && !e.diverged && !S.custom && e.acc > (S.best[S.dsId] || 0)) {
      S.best[S.dsId] = e.acc;
      saveBest();
    }
    if (S.trainer.state.done) S.running = false;
  }
  let pending = false;
  function schedule() {
    if (pending || !S.running) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      if (!S.running) return;
      const start = performance.now();
      for (let i = 0; i < 3 && S.running && performance.now() - start < 10; i++) advance();
      refresh();
      schedule();
    });
  }
  function toggle() {
    if (!S.running) {
      if (S.trainer.state.done) reset();
      clearSel();
      audio.pop();
    }
    S.running = !S.running;
    notice(S.running ? '正在训练，可随时暂停或记录快照' : '训练已暂停');
    refresh();
    schedule();
  }
  function resize() {
    for (const key of ['net', 'viz', 'loss-cv']) {
      const el = $(key),
        w = el.clientWidth,
        h = el.clientHeight,
        r = Math.min(2, root.devicePixelRatio || 1);
      el.width = Math.round(w * r);
      el.height = Math.round(h * r);
      const g = el.getContext('2d');
      g.setTransform(r, 0, 0, r, 0, 0);
      S.sizes[key] = { w, h, g };
    }
    R.layout(S.editor, S.sizes.net.w, S.sizes.net.h);
  }
  function draw() {
    const { net: n, viz: v, 'loss-cv': l } = S.sizes;
    const kind = viz(),
      x = kind === 'boundary' ? S.probe : kind === 'digits' ? S.ink : S.ttt.board;
    const values = S.net.forward(x).a,
      p = values.at(-1);
    R.drawGraph(n.g, S.editor, S.net, S.sel, S.src, n.w, n.h, {
      values,
      time: S.running ? performance.now() : 0,
    });
    R.drawLoss(l.g, S.trainer.state.history, l.w, l.h);
    if (kind === 'boundary') {
      R.drawBoundary(v.g, S.net, S.dataset, v.w, v.h, S.range, S.probe, S.trainer.fork?.net);
      $('prediction').textContent = '(' + x.map((z) => z.toFixed(2)).join(', ') + ')　P(1) ' + pct(p[0]);
    } else if (kind === 'digits') {
      R.drawDigitsViz(v.g, S.net, v.w, v.h, S.ink);
      $('prediction').textContent = '预测 ' + L.labelOf(p) + ' · ' + pct(Math.max(...p));
    } else {
      R.drawTTT(v.g, S.ttt, v.w, v.h);
      $('prediction').textContent = '上方按钮可随时重新开局';
    }
  }

  function coords(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top - e.currentTarget.clientTop];
  }
  function sample(e, down) {
    if (viz() === 'tictactoe') return;
    const [x, y] = coords(e),
      { w, h } = S.sizes.viz;
    if (viz() === 'digits') {
      if (!down && S.brush == null) return;
      const size = R.board(w, h);
      const i = Math.floor((x - (w * 0.5 - size * 5) / 2) / size),
        j = Math.floor((y - (h - size * 7) / 2) / size);
      if (i < 0 || i >= 5 || j < 0 || j >= 7) return;
      const k = i + j * 5;
      if (down) {
        S.brush = Number(S.ink[k] < 0.5);
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      S.ink[k] = S.brush;
      draw();
      return;
    }
    if (!down && (!e.buttons || S.tool !== 'probe')) return;
    const [a, b, c, d] = S.range;
    S.probe = [a + clamp(x / w, 0, 1) * (b - a), d - clamp(y / h, 0, 1) * (d - c)];
    if (S.tool === 'probe') {
      draw();
      return;
    }
    if (S.dataset.inputs.length >= S.base + 500) return notice('已到新增样本上限');
    S.dataset.inputs.push(S.probe.slice());
    S.dataset.targets.push([Number(S.tool)]);
    S.custom = true;
    prepare(S.net);
    notice('样本已加入，保留当前权重重新统计。点击当前实验可恢复预设。');
  }
  function locate() {
    const list = S.metrics.mistakes;
    if (!list.length) return;
    S.running = false;
    const i = list[S.cursor++ % list.length].index,
      x = S.dataset.inputs[i];
    if (viz() === 'digits') S.ink = x.slice();
    else {
      S.probe = x.slice();
      S.tool = 'probe';
    }
    refresh();
    notice(
      '样本 ' +
        (i + 1) +
        '　实际 ' +
        L.labelOf(S.dataset.targets[i]) +
        '　预测 ' +
        L.labelOf(S.net.predict(x)) +
        '　按损失从高到低依次定位'
    );
  }
  function restructure(fn, full = false) {
    try {
      fn();
    } catch (err) {
      notice(err.message);
      return;
    }
    if (full) S.editor.autoWire();
    resize();
    reset();
  }
  function inspect(e) {
    const [x, y] = coords(e),
      ed = S.editor,
      node = R.hitNode(ed, x, y);
    S.running = false;
    if (S.wire) {
      if (!node) {
        S.src = null;
        refresh();
        return;
      }
      if (!S.src) {
        S.src = node.id;
        refresh();
        return;
      }
      const src = ed.node(S.src);
      S.src = null;
      if (Math.abs(src.layer - node.layer) !== 1) {
        notice('请选择相邻两层的节点');
        refresh();
        return;
      }
      const [a, b] = src.layer < node.layer ? [src, node] : [node, src];
      restructure(() => ed.toggleEdge(a.id, b.id));
      return;
    }
    clearSel();
    if (node) {
      S.sel = { type: 'node', nodeId: node.id };
      S.drag = { node, dx: x - node.pos.x, dy: y - node.pos.y };
      e.currentTarget.setPointerCapture(e.pointerId);
    } else {
      const edge = R.hitEdge(ed, x, y);
      if (edge) S.sel = { type: 'edge', edgeId: edge.id, fromId: edge.from, toId: edge.to };
    }
    showNodePanel();
    refresh();
  }
  function changeParam(fn) {
    fn();
    prepare(S.net);
    notice('参数已更新，保留其他权重重新统计');
  }
  function showNodePanel() {
    const p = $('node-panel');
    if (!S.sel) return;
    const ed = S.editor,
      n = ed.node(S.sel.nodeId);
    const el = n || ed.edgeBetween(S.sel.fromId, S.sel.toId);
    const l = n?.layer - 1,
      i = n ? ed.layers[n.layer].indexOf(n) : -1;
    const value = n ? (l >= 0 ? S.net.b[l][i] : null) : ed.getWeight(S.net, el);
    p.hidden = false;
    p.innerHTML =
      '<h3></h3>' +
      (n?.kind === 'hidden'
        ? '<select id="np-act" aria-label="激活函数">' + actOptions(n.activation) + '</select>'
        : '') +
      (value != null
        ? '<label class="row">' +
          (n ? '偏置' : '权重') +
          '<input type="number" step=".05" id="param" value="' +
          value.toFixed(5) +
          '"></label>'
        : '') +
      (!n || n.kind === 'hidden' ? '<button class="del" id="remove">删除</button>' : '');
    p.querySelector('h3').textContent = n
      ? n.label + ' · 第 ' + (n.layer + 1) + ' 层'
      : ed.node(el.from).label + ' → ' + ed.node(el.to).label;
    if (n?.kind === 'hidden')
      $('np-act').onchange = (e) =>
        changeParam(() => {
          n.activation = S.net.acts[l][i] = e.target.value;
        });
    if (value != null)
      $('param').onchange = (e) =>
        changeParam(() => {
          const v = clamp(Number(e.target.value) || 0, -100, 100);
          if (n) n.bias = S.net.b[l][i] = v;
          else ed.setWeight(S.net, el.from, el.to, v);
        });
    if (!n || n.kind === 'hidden')
      $('remove').onclick = () =>
        restructure(() => (n ? ed.removeNeuron(n.id) : ed.removeEdge(el.from, el.to)));
  }
  function actOptions(cur) {
    const acts = ['sigmoid', 'tanh', 'relu', 'leaky', 'identity'];
    let h = '';
    for (const a of acts)
      h += '<option value="' + a + '"' + (a === cur ? ' selected' : '') + '>' + a + '</option>';
    return h;
  }

  /* ================= 井字棋 ================= */
  function newTTT(userSide) {
    S.ttt = {
      board: new Array(9).fill(0),
      userSide: userSide == null ? 1 : userSide,
      turn: 1,
      over: false,
      msg: userSide === 1 ? '你执 ✕ 先手，点击棋盘落子' : '网络执 ✕ 先手…',
      winLine: null,
    };
    if (userSide === -1) queueMove();
    updateVizHead();
  }
  function updateVizHead() {
    const d = DST[S.dsId];
    if (!d) return;
    $('viz-title').textContent =
      d.viz === 'boundary' ? '决策边界' : d.viz === 'digits' ? '数字画板' : '井字棋对战';
    const sub = $('viz-sub');
    if (d.viz === 'tictactoe') {
      sub.innerHTML = '<button id="ttt-x">✕ 先手</button> <button id="ttt-o">◯ 后手</button>';
      $('ttt-x').addEventListener('click', function () {
        newTTT(1);
        draw();
      });
      $('ttt-o').addEventListener('click', function () {
        newTTT(-1);
        draw();
      });
    } else {
      sub.innerHTML = '';
    }
  }
  function onVizClick(e) {
    const d = DST[S.dsId];
    if (!d || d.viz !== 'tictactoe' || !S.ttt || !S.net) return;
    const t = S.ttt;
    if (t.over || t.turn !== t.userSide) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left,
      y = e.clientY - rect.top;
    const W = S.sizes.viz.w,
      H = S.sizes.viz.h;
    const size = Math.min(W - 40, H - 80);
    const ox = (W - size) / 2,
      oy = (H - size) / 2;
    const cw = size / 3;
    const c = Math.floor((x - ox) / cw),
      r = Math.floor((y - oy) / cw);
    if (r < 0 || r > 2 || c < 0 || c > 2) return;
    const idx = r * 3 + c;
    if (t.board[idx] !== 0) return;
    t.board[idx] = t.userSide;
    checkTTT();
    if (!t.over) {
      t.turn = -t.turn;
      t.msg = '网络思考中…';
      queueMove();
    }
    draw();
  }
  function netMove() {
    const t = S.ttt;
    if (!t || t.over || !S.net || t.turn === t.userSide) return;
    const mv = TT.predictMove(S.net, t.board);
    if (mv < 0) {
      t.over = true;
      t.msg = '平局 · 和棋';
      draw();
      return;
    }
    t.board[mv] = -t.userSide;
    checkTTT();
    if (!t.over) {
      t.turn = t.userSide;
      t.msg = '轮到你落子';
    }
    draw();
  }
  function checkTTT() {
    const t = S.ttt;
    const w = TT.winner(t.board);
    if (w !== 0) {
      t.over = true;
      t.winLine = winLineOf(t.board);
      t.msg = w === t.userSide ? '🎉 你赢了！' : '网络赢了，再来一局？';
      audio.tone(w === t.userSide ? 660 : 330, 0.25, 'sine', 0.06);
      return;
    }
    if (TT.full(t.board)) {
      t.over = true;
      t.msg = '平局 · 和棋';
    }
  }
  function winLineOf(board) {
    for (const ln of TT.LINES) {
      const a = board[ln[0]],
        b = board[ln[1]],
        c = board[ln[2]];
      if (a !== 0 && a === b && b === c) return ln;
    }
    return null;
  }

  function queueMove() {
    const board = S.ttt;
    setTimeout(() => {
      if (S.ttt === board) netMove();
    }, 280);
  }
  function saveState() {
    const data = {
      kind: 'SynapseSave',
      version: 2,
      points: S.dataset.inputs.slice(S.base).map((x, i) => [...x, S.dataset.targets[S.base + i][0]]),
      dsId: S.dsId,
      editor: S.editor.serialize(),
      net: S.net.serialize(),
      hp: {
        lr: S.hp.lr,
        momentum: S.hp.momentum,
        batch: S.hp.batch,
        epochs: S.hp.epochs,
        seed: S.hp.seed,
        loss: S.hp.loss,
      },
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'synapse-net.json';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function decode(data) {
    const d = DST[data.dsId],
      e = data.editor;
    if (
      data.kind !== 'SynapseSave' ||
      !Object.hasOwn(DST, data.dsId) ||
      !d ||
      !e ||
      e.inputCount !== d.in ||
      e.outputCount !== d.out ||
      e.outAct !== d.outAct ||
      !Array.isArray(e.layers) ||
      e.layers.length > 7 ||
      e.layers.length < 2 ||
      e.layers.some((col) => !Array.isArray(col) || !col.length || col.length > 40) ||
      !Array.isArray(e.edges) ||
      e.edges.length > 8500
    )
      throw Error('网络结构不符');
    if (
      !Array.isArray(data.net?.layers) ||
      data.net.layers.length !== e.layers.length ||
      data.net.layers.some((n, i) => n !== e.layers[i].length)
    )
      throw Error('网络维度不符');
    const net = NW.fromJSON(data.net);
    if (
      net.outAct !== d.outAct ||
      net.layers[0] !== d.in ||
      net.layers.at(-1) !== d.out ||
      net.layers.join() != e.layers.map((col) => col.length).join()
    )
      throw Error('网络维度不符');
    const editor = new ED({ inputCount: d.in, outputCount: d.out, outAct: d.outAct });
    net.acts.forEach((col, i) => editor.addHiddenLayer(i + 1, col.length, 'tanh'));
    const ids = new Map();
    e.layers.forEach((col, l) =>
      col.forEach((old, i) => {
        const n = editor.layers[l][i];
        if (ids.has(old.id) || !Number.isSafeInteger(old.id) || !Number.isFinite(old.bias))
          throw Error('节点无效');
        ids.set(old.id, n.id);
        if (n.kind === 'hidden') {
          const act = net.acts[l - 1][i];
          if (!['sigmoid', 'tanh', 'relu', 'leaky', 'identity'].includes(act)) throw Error('激活函数无效');
          n.activation = act;
        }
        n.bias = old.bias;
      })
    );
    for (const edge of e.edges) editor.addEdge(ids.get(edge.from), ids.get(edge.to));
    const { mask } = editor.toNetwork(1);
    mask.forEach((m, l) =>
      m.forEach((row, i) =>
        row.forEach((v, j) => {
          if (!v && net.W[l][i][j] !== 0) throw Error('权重与连线不符');
        })
      )
    );
    net.mask = mask;
    const points = data.points || [];
    if (
      !Array.isArray(points) ||
      points.length > 500 ||
      (points.length && d.viz !== 'boundary') ||
      points.some(
        (pt) =>
          !Array.isArray(pt) ||
          pt.length !== 3 ||
          ![0, 1].includes(pt[2]) ||
          pt.some((x) => !Number.isFinite(x) || Math.abs(x) > 10)
      )
    )
      throw Error('样本无效');
    if (!data.hp) throw Error('缺少超参数');
    return { editor, net, hp: normalized(data.hp), points };
  }
  async function loadFile(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 2e6) throw Error('文件超出 2 MB');
      const data = JSON.parse(await file.text());
      loadDataset(data.dsId, decode(data));
      notice('已导入模型，训练统计从当前权重开始');
    } catch (err) {
      notice('导入失败 · ' + err.message);
    }
  }
  function init() {
    buildSets();
    buildConceptCards();
    $('btn-train').onclick = toggle;
    $('step').onclick = () => {
      clearSel();
      notice('已训练一轮');
      advance();
      refresh();
    };
    $('btn-reset').onclick = reset;
    $('settings').onclick = () => {
      $('tuning').hidden = !$('tuning').hidden;
      $('settings').classList.toggle('on', !$('tuning').hidden);
    };
    for (const k of [...Object.keys(bounds), 'loss']) $('hp-' + k).onchange = updateHP;
    $('save-fork').onclick = () => {
      S.running = false;
      S.trainer.saveFork();
      refresh();
    };
    for (const [id, method] of [
      ['load-fork', 'restoreFork'],
      ['recover-best', 'restoreBest'],
    ]) {
      $(id).onclick = () => {
        if (S.trainer[method]()) {
          clearSel();
          S.running = false;
          S.net = S.trainer.net;
          notice('已恢复第 ' + S.trainer.state.epoch + ' 轮的模型与训练状态');
          refresh();
        }
      };
    }
    $('layer').onclick = () =>
      restructure(() => S.editor.addHiddenLayer(S.editor.layers.length - 1, 4, 'tanh'), true);
    $('less').onclick = () => restructure(() => S.editor.removeHiddenLayer(S.editor.layers.length - 2), true);
    $('neuron').onclick = () => {
      const ed = S.editor;
      if (!ed.hiddenLayerCount()) return $('layer').click();
      const n = ed.node(S.sel?.nodeId),
        i = n?.kind === 'hidden' ? n.layer : ed.layers.length - 2;
      if (ed.layers[i].length >= 35) return notice('每层最多 35 个节点');
      restructure(() => {
        const n = ed.addNeuron(i);
        for (const a of ed.layers[i - 1]) ed.addEdge(a.id, n.id);
        for (const b of ed.layers[i + 1]) ed.addEdge(n.id, b.id);
      });
    };
    $('wire').onclick = () => {
      clearSel();
      S.wire = !S.wire;
      $('wire').classList.toggle('on', S.wire);
      $('help').textContent = S.wire
        ? '依次点选相邻两层的节点，添加或移除连线'
        : '点选节点或连线来编辑，拖动节点可重新排列';
      draw();
    };
    $('full').onclick = () => restructure(() => S.editor.autoWire());
    $('disconnect').onclick = () => restructure(() => S.editor.clearEdges());
    $('net').onpointerdown = inspect;
    $('net').onpointermove = (e) => {
      if (!S.drag) return;
      const [x, y] = coords(e),
        { node, dx, dy } = S.drag;
      node.pos.x = clamp(x - dx, 22, S.sizes.net.w - 22);
      node.pos.y = clamp(y - dy, 34, S.sizes.net.h - 26);
      draw();
    };
    $('net').onlostpointercapture = () => (S.drag = null);
    $('viz').onpointerdown = (e) => sample(e, true);
    $('viz').onpointermove = (e) => sample(e, false);
    $('viz').onlostpointercapture = () => (S.brush = null);
    $('viz').onclick = onVizClick;
    $('mistakes').onclick = locate;
    document.querySelectorAll('[data-tool]').forEach(
      (el) =>
        (el.onclick = () => {
          S.tool = el.dataset.tool;
          refresh();
        })
    );
    $('undo').onclick = () => {
      if (S.dataset.inputs.length <= S.base) return;
      S.dataset.inputs.pop();
      S.dataset.targets.pop();
      S.custom = S.imported || S.dataset.inputs.length > S.base;
      notice('已撤销最近添加的样本，保留当前权重');
      prepare(S.net);
    };
    $('sample').onclick = () => {
      S.digit = (S.digit + 1) % 10;
      S.ink = root.Synapse.datasets.glyphArray(S.digit);
      draw();
    };
    $('clear').onclick = () => {
      S.ink.fill(0);
      draw();
    };
    $('btn-save').onclick = saveState;
    $('btn-load').onclick = () => $('file-load').click();
    $('file-load').onchange = loadFile;
    $('btn-mute').onclick = () => {
      S.muted = !S.muted;
      audio.setMuted(S.muted);
      $('btn-mute').textContent = S.muted ? '音效关' : '音效开';
    };
    $('learn').onclick = () => {
      S.running = false;
      refresh();
      $('manual').showModal();
    };
    $('close').onclick = () => $('manual').close();
    document.addEventListener('keydown', (e) => {
      if (
        e.code === 'Space' &&
        !e.repeat &&
        !$('manual').open &&
        !['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)
      ) {
        e.preventDefault();
        toggle();
      }
    });
    window.addEventListener('resize', () => {
      resize();
      draw();
    });
    loadDataset('moons');
  }
  init();
})(window);
