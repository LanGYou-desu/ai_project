/* UNLIT · 无光之城 — 游戏引擎（纯逻辑，无 DOM/音频）
 * 职责：章节流程、地图切换、移动碰撞、白杖回声、过街信号仿真、
 *       谜题结算、烹饪、记忆标记、知识卡、语音导航目标。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(
    require('./world.js'), require('./cane.js'), require('./audioscene.js'),
    require('./chapters.js'), require('./braille.js'), require('./money.js'), require('./rng.js')
  );
  else root.UNLIT_ENGINE = factory(root.UNLIT_WORLD, root.UNLIT_CANE, root.UNLIT_AUDIOSCENE,
    root.UNLIT_CHAPTERS, root.UNLIT_BRAILLE, root.UNLIT_MONEY, root.UNLIT_RNG);
})(typeof self !== 'undefined' ? self : this, function (World, Cane, AS, Chapters, Braille, Money, RNG) {
  'use strict';
  const TAU = Math.PI * 2;
  const STEP = 0.16;          // 每步移动距离（格）
  const TOUCH_RANGE = 1.5;
  const TOUCH_CONE = 1.5;
  const BLOCK_DIST = 0.62;    // 家具阻挡半径

  function create() {
    const e = {};
    // ---------- 状态 ----------
    e.chapterId = null; e.mapId = null; e.map = null;
    e.px = 0; e.py = 0; e.facing = 0;
    e.flags = {}; e.inventory = []; e.bought = [];
    e.factsUnlocked = []; e.memory = [];
    e.gameTime = 0; e.chapterTime = 0;
    e.mode = 'play'; e.puzzleId = null;
    e.dialogueNpc = null; e.dialogueIndex = 0;
    e.currentMessage = null; e.log = [];
    e.lastEcho = null;
    e.nearMiss = 0; e.crossAttempts = 0;
    e.cookStep = 0; e.boardHits = 0;
    e.stoveT = 0; e.panT = 0;
    e.audition = null;
    e.signal = { phase: 'red', t: 0 };
    e.crossing = null; e.cars = []; e.spawnTimers = []; e.immuneT = 0;
    e.gameOver = false;
    e.collected = {};           // 已拾取/已拿取的对象 id
    e.letterOk = { xx: false, shiyin: false };
    e.wasOnIsland = false;
    e.rng = RNG.create(42);
    e.onSay = null;             // 前端注入：说话回调
    e.onEvent = null;
    e.sayCount = 0;

    // ---------- 基础 ----------
    function cur() { return Chapters.get(e.chapterId); }
    function mapDef() { return cur().maps[e.mapId]; }
    function meta(id) { return cur().objects[id]; }

    function say(text, speaker) {
      e.currentMessage = { speaker: speaker || '墨（你）', text: String(text), at: e.gameTime };
      e.log.push(e.currentMessage);
      e.sayCount++;
      if (e.onSay) e.onSay(e.currentMessage);
      return e.currentMessage;
    }
    function emit(type, data) { if (e.onEvent) e.onEvent({ t: e.gameTime, type, data }); }

    function walkable(x, y) {
      const fx = Math.floor(x), fy = Math.floor(y);
      if (fx < 0 || fy < 0 || fx >= e.map.w || fy >= e.map.h) return false;
      const row = e.map.grid[fy];
      if (!row || row[fx] === '#') return false;
      for (const o of e.map.objects) {
        if (o.id === '__start__' || o.id === '__exit__') continue;
        const m = meta(o.id);
        if (m && (m.block || m.kind === 'door') && o.id !== 'elevDoorOut' && o.id !== 'elevDoorIn') {
          const dx = x - (o.x + 0.5), dy = y - (o.y + 0.5);
          if (dx * dx + dy * dy < BLOCK_DIST * BLOCK_DIST) return false;
        }
      }
      return true;
    }

    function move(dx, dy) {
      if (e.mode !== 'play') return { moved: false };
      const nx = e.px + dx * STEP, ny = e.py + dy * STEP;
      if (walkable(nx, ny)) { e.px = nx; e.py = ny; afterMove(); return { moved: true }; }
      if (walkable(nx, e.py)) { e.px = nx; afterMove(); return { moved: true, slid: true }; }
      if (walkable(e.px, ny)) { e.py = ny; afterMove(); return { moved: true, slid: true }; }
      return { moved: false, bumped: true };
    }
    function turn(dr) { e.facing = AS.normAngle(e.facing + dr); }

    function afterMove() { checkPortals(); checkStranger(); }

    // ---------- 地图/章节切换 ----------
    function loadMap(chapterId, mapId, x, y, facing) {
      const ch = Chapters.get(chapterId);
      const def = ch.maps[mapId];
      marker=null;
      e.chapterId = chapterId; e.mapId = mapId;
      e.map = World.parseMap(def.raw.split('\n'), def.legend || {});
      e.px = x; e.py = y; e.facing = facing;
      e.gameTime = 0;
      e.mode = 'play'; e.puzzleId = null; e.dialogueNpc = null; e.currentMessage = null;
      e.lastEcho = null; e.cars = []; e.crossing = null; e.spawnTimers = []; e.immuneT = 0; e.audition = null;
      e.signal = { phase: 'red', t: 0 };
      if (def.crossing) {
        e.crossing = def.crossing;
        e.signal = { phase: 'red', t: 0 };
        e.spawnTimers = e.crossing.roads.map(() => 0.8);
      }
      for (const f of (ch.facts || [])) unlockFact(f);
      emit('map', { chapterId, mapId });
    }

    function loadChapter(id) {
      const ch = Chapters.get(id);
      e.flags = {}; e.bought = []; e.memory = []; e.cookStep = 0; e.boardHits = 0;
      e.stoveT = 0; e.panT = 0; e.letterOk = { xx: false, shiyin: false };
      e.nearMiss = 0; e.crossAttempts = 0; e.gameOver = false; e.chapterTime = 0;
      const entry = ch.maps[ch.entryMap];
      const parsedEntry = World.parseMap(entry.raw.split('\n'), entry.legend || {});
      const start = parsedEntry.start || { x: 2, y: 2 };
      loadMap(id, ch.entryMap, start.x + 0.5, start.y + 0.5, entry.startFacing || 0);
      emit('chapter', { id });
      return e;
    }

    function advanceChapter() {
      const ch = cur();
      const outro = ch.outro || [];
      if (ch.next) {
        const n = ch.next;
        if (outro.length) say(outro[0], '旁白');
        loadMap(n.chapter, n.map, n.x + 0.5, n.y + 0.5, n.facing);
        e.chapterTime = 0;
        for (let i = 1; i < outro.length; i++) say(outro[i], '旁白');
        return true;
      }
      e.gameOver = true;
      return false;
    }

    // ---------- 交互 ----------
    function nearestTouchable() {
      let best = null;
      for (const o of e.map.objects) {
        if (o.id === '__start__' || o.id === '__exit__') continue;
        if (e.collected[o.id]) continue;
        const dx = o.x + 0.5 - e.px, dy = o.y + 0.5 - e.py;
        const d = AS.dist(e.px, e.py, o.x + 0.5, o.y + 0.5);
        if (d > TOUCH_RANGE) continue;
        const a = AS.relAngle(e.px, e.py, e.facing, o.x + 0.5, o.y + 0.5);
        if (d > 0.9 && !AS.isFacing(e.px, e.py, e.facing, o.x + 0.5, o.y + 0.5, TOUCH_CONE)) continue;
        if (!best || d < best.d) best = { obj: o, d, angle: a };
      }
      return best;
    }

    function touch() {
      const t = nearestTouchable();
      if (!t) return { found: false };
      const m = meta(t.obj.id) || {};
      if (m.touch) say(typeof m.touch === 'function' ? m.touch(e) : m.touch);
      return { found: true, obj: t.obj, meta: m, dist: t.d };
    }

    function interact() {
      if (e.mode !== 'play') return { noop: true };
      const t = nearestTouchable();
      if (!t) { say('你伸出手，摸了个空。'); return { found: false }; }
      const m = meta(t.obj.id) || {};
      const it = m.interact;
      if (!it) { touch(); return { found: true, interacted: false }; }
      return doInteract(t.obj, m, it);
    }

    function doInteract(obj, m, it) {
      switch (it.type) {
        case 'flag':
          e.flags[it.key] = it.value;
          if (it.after) say(it.after);
          emit('flag', it.key);
          return { ok: true };
        case 'pickup':
          if (!e.inventory.includes(it.item)) e.inventory.push(it.item);
          e.collected[obj.id] = true;
          if (it.after) say(it.after);
          return { ok: true };
        case 'function': {
          const res = it.fn(e);
          if (res && res.text) say(res.text);
          return { ok: true };
        }
        case 'puzzle': {
          e.mode = 'puzzle'; e.puzzleId = it.id;
          // 谜题若挂了 NPC（如收银员），先把他的台词念出来——否则这些台词永远听不到
          const p = cur().puzzles[it.id];
          if (p && p.npc) {
            const lines = (cur().dialogue && cur().dialogue[p.npc]) || [];
            if (lines.length) say(lines.map(l => l.text).join(''), lines[0].who);
          }
          say(openPuzzleText(it.id));
          emit('puzzle', it.id);
          return { ok: true, puzzle: it.id };
        }
        case 'dialogue':
          startDialogue(it.npc);
          return { ok: true };
        case 'exit': {
          const need = it.need || [];
          const missing = need.find(k => !e.flags[k]);
          if (missing) { say(it.failText || '还差一步。'); return { ok: false }; }
          advanceChapter();
          return { ok: true, exit: true };
        }
        case 'buy': {
          const needItems = ['大米', '番茄', '牛奶', '罐头'];
          if (!needItems.includes(it.item)) { say('这个今天用不上，先不拿了。'); return { ok: false }; }
          if (e.bought.includes(it.item)) { say('你已经拿过' + it.item + '了。'); return { ok: false }; }
          e.bought.push(it.item);
          e.collected[obj.id] = true;
          say('你摸到' + it.item + '，轻轻放进购物袋。' + (e.bought.length === 4 ? '四样都齐了，该去收银台了。' : '还差' + (4 - e.bought.length) + '样。'));
          return { ok: true };
        }
        case 'cook':
          return handleCook(it.step);
        default:
          return { ok: false };
      }
    }

    function openPuzzleText(id) {
      const p = cur().puzzles[id];
      if (!p) return '';
      return p.title + '。' + (p.desc || '');
    }

    // ---------- 对话 ----------
    function startDialogue(npc) {
      const ch = cur();
      const lines = (ch.dialogue && ch.dialogue[npc]) || [];
      if (!lines.length) { say('（没有人回应。）'); return; }
      e.mode = 'dialogue'; e.dialogueNpc = npc; e.dialogueIndex = 0;
      const l = lines[0];
      say(l.text, l.who);
    }
    function dialogueNext() {
      if (e.mode !== 'dialogue') return null;
      const lines = (cur().dialogue || {})[e.dialogueNpc] || [];
      e.dialogueIndex++;
      if (e.dialogueIndex >= lines.length) {
        const npc = e.dialogueNpc;
        e.mode = 'play'; e.dialogueNpc = null;
        if (npc === 'stranger') unlockFact('etiquette');
        emit('dialogueEnd', npc);
        return { done: true };
      }
      const l = lines[e.dialogueIndex];
      say(l.text, l.who);
      return l;
    }

    // ---------- 谜题 ----------
    function solvePuzzle(id, input) {
      if (e.mode !== 'puzzle' || e.puzzleId !== id) return { noop: true };
      const p = cur().puzzles[id];
      if (!p) return { noop: true };
      let ok = false;
      switch (id) {
        case 'elevCall': {
          ok = input === p.correct;
          if (ok) { e.flags.elevOpen = true; say(p.onSuccess); }
          else say(p.onFail);
          break;
        }
        case 'elevFloor': {
          ok = input === p.correct;
          if (ok) { e.flags.floor1 = true; say(p.onSuccess); }
          else say(p.onFail);
          break;
        }
        case 'pay': {
          const wallet = Money.wallet();
          const chosen = (input || []).map(id2 => wallet.find(w => w.id === id2)).filter(Boolean);
          const res = Money.pay(chosen, p.price);
          ok = res.ok;
          if (ok) { e.flags.paid = true; say(p.successText); }
          else say(p.failText + '（还差 ' + (res.short / 100).toFixed(1) + ' 元）');
          break;
        }
        case 'letter': {
          const word = String(input || '').toLowerCase().replace(/\s/g, '');
          if (word === 'xx' && !e.letterOk.xx) { e.letterOk.xx = true; say('你读出来了：两个 x——星星的缩写。'); ok = true; }
          else if (word === 'shiyin' && !e.letterOk.shiyin) { e.letterOk.shiyin = true; say('你读出来了：shiyin——试音。'); ok = true; }
          else if (word !== 'xx' && word !== 'shiyin') { say('指尖划过那些点，好像……还差一点。'); return { ok: false }; }
          if (e.letterOk.xx && e.letterOk.shiyin) { e.flags.letterRead = true; say(p.successText); }
          break;
        }
        case 'books': {
          ok = input === p.correct;
          if (ok) { e.flags.bookFound = true; say(p.successText); }
          else say(p.failText);
          break;
        }
        default: return { noop: true };
      }
      if (ok && id !== 'letter') { e.mode = 'play'; e.puzzleId = null; }
      else if (id === 'letter' && e.flags.letterRead) { e.mode = 'play'; e.puzzleId = null; }
      return { ok };
    }

    // ---------- 试音（实时节奏） ----------
    const AUDITION_LEAD = 0.9;        // 第一拍之前的准备时间（秒）
    const AUDITION_INTERVAL = 0.7;    // 拍间距
    const AUDITION_WINDOW = 0.35;     // 判定窗口（±秒）
    function beatAt(a, i) { return a.lead + i * a.interval; }
    function startAudition() {
      e.audition = {
        total: 4, idx: 0, t: 0, lead: AUDITION_LEAD, interval: AUDITION_INTERVAL,
        window: AUDITION_WINDOW, hits: 0, beats: [], done: false
      };
      e.mode = 'puzzle'; e.puzzleId = 'audition';
    }
    function updateAudition(dt) {
      const a = e.audition;
      if (!a || a.done) return;
      // 离开面板（Escape 等）即暂停：否则计时继续跑，失败后会自动把面板弹回来
      if (e.mode !== 'puzzle' || e.puzzleId !== 'audition') return;
      a.t += dt;
      while (a.idx < a.total && a.t >= beatAt(a, a.idx)) {
        const at = beatAt(a, a.idx);
        a.beats.push({ at, hit: false });
        emit('beat', { index: a.idx, at, accent: a.idx === 0 });  // 节拍器发声交给前端
        a.idx++;
      }
      if (a.idx >= a.total && a.t > beatAt(a, a.total - 1) + 0.5) {
        a.done = true;
        const ok = a.hits >= 3;
        if (ok) { e.flags.auditionDone = true; say(cur().puzzles.audition.successText); }
        else { say(cur().puzzles.audition.failText); }
        e.mode = 'play'; e.puzzleId = null; e.audition = null;
        if (!ok) startAudition();
      }
    }
    function auditionPress() {
      const a = e.audition;
      if (!a || a.done || e.mode !== 'puzzle' || e.puzzleId !== 'audition') return { hit: false };
      const now = a.t;
      for (let i = 0; i < a.beats.length; i++) {
        const b = a.beats[i];
        if (!b.hit && Math.abs(now - b.at) <= a.window) {
          b.hit = true; a.hits++;
          say('笃。', '节拍器');
          return { hit: true, beat: i };
        }
      }
      say('（你按得早了/晚了……）');
      return { hit: false };
    }
    function cancelAudition() {
      if (e.puzzleId !== 'audition') return false;
      e.audition = null; e.mode = 'play'; e.puzzleId = null;
      return true;
    }

    // ---------- 烹饪 ----------
    function handleCook(stepId) {
      const steps = cur().puzzles.cook.steps;
      const curStep = steps[e.cookStep];
      if (!curStep) { say('都做好了。'); return { ok: false }; }
      if (stepId !== curStep.id) { say('现在还不是做这个的时候。' + curStep.desc); return { ok: false }; }
      if (stepId === 'stove' && stoveIntensity() < 0.85) { say('水还没开——你听见气泡声正慢慢变密。'); return { ok: false }; }
      if (stepId === 'pan' && panIntensity() < 0.8) { say('锅还没热透，再等等那阵"滋啦"。'); return { ok: false }; }
      if (stepId === 'board') {
        e.boardHits++;
        emit('chop', { hits: e.boardHits });
        say('笃。' + (e.boardHits < 4 ? '（再切几刀：' + e.boardHits + '/4）' : ''));
        if (e.boardHits < 4) return { ok: false };
      }
      if (stepId === 'table') {
        say(cur().puzzles.cook.doneText);
        e.cookStep++;
        e.gameOver = true;
        emit('gameover');
        return { ok: true, done: true };
      }
      e.cookStep++;
      const next = steps[e.cookStep];
      say(next ? '好，下一步：' + next.name + '。' + next.desc : cur().puzzles.cook.doneText);
      return { ok: true };
    }
    function updateCook(dt) {
      const steps = cur().puzzles && cur().puzzles.cook && cur().puzzles.cook.steps;
      if (!steps || e.cookStep >= steps.length) return;
      const curStep = steps[e.cookStep];
      if (curStep.id === 'stove') e.stoveT += dt;
      if (curStep.id === 'pan') e.panT += dt;
    }

    // ---------- 过街仿真 ----------
    function updateCrossing(dt) {
      const c = e.crossing;
      if (!c) return;
      e.signal.t += dt;
      const red = c.signal.red, green = c.signal.green;
      if (e.signal.phase === 'red' && e.signal.t >= red) {
        e.signal.phase = 'green'; e.signal.t = 0;
        for (const car of e.cars) {
          const road = c.roads[car.lane];
          const span = [car.x, car.x + car.len];
          const inside = span[0] < road.stopLineOut && span[1] > road.stopLineIn;
          if (inside) { car.clearing = true; continue; }   // 已在路口中：继续驶离
          // 尚未到达停止线的车停下等待；已经越过路口的车继续开走
          const beforeLine = car.dir > 0 ? span[1] <= road.stopLineIn : span[0] >= road.stopLineOut;
          if (beforeLine) car.stopped = true;
        }
      } else if (e.signal.phase === 'green' && e.signal.t >= green) {
        e.signal.phase = 'red'; e.signal.t = 0;
        for (const car of e.cars) { car.stopped = false; car.clearing = false; }
      }
      if (e.signal.phase === 'red') {
        for (let li = 0; li < c.roads.length; li++) {
          const road = c.roads[li];
          e.spawnTimers[li] -= dt;
          const laneCount = e.cars.filter(car => car.lane === li).length;
          if (e.spawnTimers[li] <= 0) {
            e.spawnTimers[li] = 0.6 + e.rng.next() * 0.8;
            if (laneCount < 2) {
              for (let r = 0; r < road.rows.length; r++) {
                const dir = road.dirs[r];
                e.cars.push({ lane: li, row: road.rows[r], dir, x: dir > 0 ? -3 : e.map.w + 1, y: road.rows[r] + 0.5, speed: c.carSpeed, len: 2, stopped: false, clearing: false });
              }
            }
          }
        }
      }
      for (const car of e.cars) {
        if (car.stopped && !car.clearing) continue;
        car.x += car.dir * car.speed * dt;
        const road = c.roads[car.lane];
        // 驶离路口后恢复正常行驶（不原地冻结，否则车辆会停在路口边缘）
        if (car.clearing && car.dir > 0 && car.x > road.stopLineOut) car.clearing = false;
        if (car.clearing && car.dir < 0 && car.x + car.len < road.stopLineIn) car.clearing = false;
      }
      e.cars = e.cars.filter(car => car.x > -4 && car.x < e.map.w + 4);
      e.immuneT -= dt;
      if (e.immuneT <= 0) {
        const pfx = Math.floor(e.px), pfy = Math.floor(e.py);
        for (const car of e.cars) {
          if (car.row !== pfy) continue;
          if (pfx >= Math.floor(car.x) && pfx < Math.floor(car.x + car.len)) {
            e.nearMiss++;
            say('——！车！你被推回人行道。心跳得厉害。（按 H 可看提示）', '旁白');
            pushToSafeRow();
            e.immuneT = 1.5;
            emit('nearmiss');
            break;
          }
        }
      }
    }
    function pushToSafeRow() {
      const c = e.crossing;
      const roadRows = c.roads.flatMap(r => r.rows);
      let best = null, bestD = 99;
      for (let y = 1; y < e.map.h - 1; y++) {
        if (roadRows.includes(y)) continue;
        const d = Math.abs(y - e.py);
        if (d < bestD) { bestD = d; best = y; }
      }
      e.py = (best === null ? 1 : best) + 0.5;
    }
    function crossingClear() {
      const c = e.crossing;
      if (!c) return true;
      for (const car of e.cars) {
        const road = c.roads[car.lane];
        const span = [car.x, car.x + car.len];
        if (span[0] < road.stopLineOut && span[1] > road.stopLineIn) return false;
      }
      return true;
    }
    function beeperTick() {
      if (e.signal.phase === 'red') return { kind: 'red', every: 1.2 };
      return { kind: 'green', every: 0.18 };
    }

    // ---------- 传送门与事件 ----------
    function checkPortals() {
      for (const o of e.map.objects) {
        const dx = e.px - (o.x + 0.5), dy = e.py - (o.y + 0.5);
        if (Math.hypot(dx, dy) > 0.55) continue;
        if (o.id === '__exit__') {
          const need = exitNeed();
          if (need) { say('还不能走：' + need); continue; }
          advanceChapter();
          return;
        }
        const m = meta(o.id);
        if (!m) continue;
        if (m.kind === 'portal') {
          const it = m.interact;
          if (it && it.type === 'portal') {
            if (it.needFlag && !e.flags[it.needFlag]) {
              if (it.failText) say(it.failText);
              // 后退半步，但别把玩家推进墙里
              const bx = e.px - Math.cos(e.facing) * 0.3, by = e.py - Math.sin(e.facing) * 0.3;
              if (walkable(bx, by)) { e.px = bx; e.py = by; }
              continue;
            }
            loadMap(e.chapterId, it.map, it.x + 0.5, it.y + 0.5, it.facing);
            return;
          }
        }
      }
    }
    function exitNeed() {
      const ch = cur();
      if (ch.exitNeed) {
        const missing = ch.exitNeed.find(k => !e.flags[k]);
        if (missing) {
          const names = { letterRead: '读完那封信', bookFound: '找到那本书', auditionDone: '完成试音' };
          return names[missing] || '还有事没做完';
        }
      }
      return null;
    }
    function checkStranger() {
      if (e.mapId !== 'street' || e.flags.strangerDone) return;
      const fx = Math.floor(e.px), fy = Math.floor(e.py);
      if (fx >= 16 && fx <= 17 && fy >= 5 && fy <= 6) {
        e.flags.strangerDone = true;
        startDialogue('stranger');
      }
    }

    // ---------- 知识卡 / 记忆 / 提示 ----------
    function unlockFact(id) {
      if (!e.factsUnlocked.includes(id)) e.factsUnlocked.push(id);
    }
    function addMarker(type, x, y) {
      const id = 'm' + e.memory.length;
      e.memory.push({ id, type, x, y });
      return id;
    }
    function removeMarker(id) { e.memory = e.memory.filter(m => m.id !== id); }

    // ---------- 语音导航目标 ----------
    const NAV = {
      ch0: { order: ['alarmPhone', 'closet', 'door'], active: (id, e) => id === 'alarmPhone' ? !e.flags.alarmOff : id === 'closet' ? !e.flags.dressed : (e.flags.alarmOff && e.flags.dressed) },
      ch1: { order: ['keys', 'aptDoor', 'callPanel', 'elevDoorOut', 'floorPanel', 'elevDoorIn', 'doorman', '__exit__'], active: (id, e) => {
        if (id === 'keys') return !e.inventory.includes('keys');
        if (id === 'aptDoor') return e.mapId === 'apt' && !e.flags.locked;
        if (id === 'callPanel') return e.mapId === 'corridor' && !e.flags.elevOpen;
        if (id === 'elevDoorOut') return e.mapId === 'corridor' && e.flags.elevOpen;
        if (id === 'floorPanel') return e.mapId === 'elev' && !e.flags.floor1;
        if (id === 'elevDoorIn') return e.mapId === 'elev' && e.flags.floor1;
        if (id === 'doorman') return e.mapId === 'lobby' && !e.flags.metDoorman;
        if (id === '__exit__') return e.mapId === 'lobby';
        return false;
      } },
      ch2: { order: ['crossSignA'], active: () => true },
      ch3: { order: ['shelfRice', 'shelfTomato', 'shelfMilk', 'shelfCan', 'cashier', 'exitDoor'], active: (id, e) => {
        const names = { shelfRice: '大米', shelfTomato: '番茄', shelfMilk: '牛奶', shelfCan: '罐头' };
        if (names[id]) return !e.bought.includes(names[id]);
        if (id === 'cashier') return e.bought.length === 4 && !e.flags.paid;
        if (id === 'exitDoor') return e.flags.paid;
        return false;
      } },
      ch4: { order: ['letterTable', 'shelfA', 'boss', '__exit__'], active: (id, e) => {
        if (id === 'letterTable') return !e.flags.letterRead;
        if (id === 'shelfA') return e.flags.letterRead && !e.flags.bookFound;
        if (id === 'boss') return e.flags.letterRead && e.flags.bookFound && !e.flags.auditionDone;
        if (id === '__exit__') return e.flags.auditionDone;
        return false;
      } },
      ch5: { order: ['sink', 'stove', 'board', 'pan', 'table'], active: (id, e) => {
        const steps = cur().puzzles.cook.steps;
        return steps[e.cookStep] && steps[e.cookStep].id === id;
      } }
    };
    function bearing(a) {
      return ['正前方','右前方','右侧','右后方','正后方','左后方','左侧','左前方'][(Math.round(a*4/Math.PI)+8)%8];
    }
    // Follow the shortest traversable corridor. Return only the next turn for speech.
    function route(x,y){
      if(!e.map)return '';
      const {w,h}=e.map;
      const start=Math.floor(e.py)*w+Math.floor(e.px);
      const goal=Math.floor(y)*w+Math.floor(x);
      if(start===goal)return '';
      const from=new Int32Array(w*h).fill(-1);
      const q=[start];from[start]=start;
      for(let n=0;n<q.length && from[goal]<0;n++){
        const i=q[n],u=i%w,v=Math.floor(i/w);
        for(const [a,b] of [[u+1,v],[u-1,v],[u,v+1],[u,v-1]]){
          const j=b*w+a;
          if(a<0||a>=w||b<0||b>=h||from[j]!==-1)continue;
          if(j!==goal && !walkable(a+.5,b+.5))continue;
          from[j]=i;q.push(j);
        }
      }
      if(from[goal]<0)return '';
      const path=[goal];
      while(path.at(-1)!==start)path.push(from[path.at(-1)]);
      path.reverse();
      const first=path[1]-start;
      let steps=1;
      while(path[steps+1]-path[steps]===first)steps++;
      if(steps===path.length-1)return '';
      const dir=i=>bearing(Math.atan2(Math.trunc(i/w),i%w)-e.facing);
      return '先向'+dir(first)+'走约'+steps+'米，再向'+dir(path[steps+1]-path[steps])+'走。';
    }
    e.survey=()=>{
      if(!e.map)return [];
      return [-2,-1,0,1,2].map((n,i)=>{
        const angle=e.facing+Math.PI*n/4;
        let d=.125;
        for(;d<8;d+=.125){
          if(!walkable(e.px+Math.cos(angle)*d,e.py+Math.sin(angle)*d))break;
        }
        return {name:['左侧','左前','前方','右前','右侧'][i],distance:d};
      });
    };
    let marker=null;
    e.markHere=()=>{marker={x:e.px,y:e.py};return '记住了这里。按 B 听返回方向。';};
    e.returnBearing=()=>{
      if(!marker)return '按 Shift 加 B 记住当前的位置。';
      const x=marker.x-e.px,y=marker.y-e.py,d=Math.hypot(x,y);
      return d<0.5?'已回到标记点。':route(marker.x,marker.y)+'标记点在'+bearing(Math.atan2(y,x)-e.facing)+'，直线距离 '+d.toFixed(1)+' 米。';
    };
    function navTarget(directions=true) {
      const nav = NAV[e.chapterId];
      if (!nav) return null;
      for (const id of nav.order) {
        if (!nav.active(id, e)) continue;
        const objs = e.map.objects.filter(o => o.id === id);
        if (!objs.length) continue;
        // 同名对象可能有多份（如街口两个提示器）：永远指向最近的那一个
        let o = objs[0], bestD = Infinity;
        for (const cand of objs) {
          const cd = AS.dist(e.px, e.py, cand.x + 0.5, cand.y + 0.5);
          if (cd < bestD) { bestD = cd; o = cand; }
        }
        const dx = o.x + 0.5 - e.px, dy = o.y + 0.5 - e.py;
        const d = AS.dist(e.px, e.py, o.x + 0.5, o.y + 0.5);
        const a = AS.relAngle(e.px, e.py, e.facing, o.x + 0.5, o.y + 0.5);
        const dirText = (directions && route(o.x+.5,o.y+.5)) || bearing(a);
        return { id, name: (meta(id) || {}).name || '出口', x: o.x, y: o.y, d, dirText };
      }
      return null;
    }

    // ---------- 主更新 ----------
    function update(dt) {
      const d = Math.min(dt, 0.1);
      e.gameTime += d; e.chapterTime += d;
      if (e.mode !== 'puzzle' && e.mode !== 'dialogue') {
        updateCrossing(d);
        updateCook(d);
        checkStranger();
      }
      updateAudition(d);
    }

    // ---------- 强度（供前端做水开/油热的声音） ----------
    function stoveIntensity() { return Math.min(1, Math.max(0, (e.stoveT - 1) / 3.2)); }
    function panIntensity() { return Math.min(1, Math.max(0, (e.panT - 1) / 2.2)); }

    // ---------- 目标检查 ----------
    function goalDone() {
      switch (e.chapterId) {
        case 'ch0': return !!e.flags.alarmOff && !!e.flags.dressed;
        case 'ch1': return e.mapId === 'lobby';
        case 'ch2': return true;
        case 'ch3': return !!e.flags.paid;
        case 'ch4': return !!e.flags.letterRead && !!e.flags.bookFound && !!e.flags.auditionDone;
        case 'ch5': return e.gameOver;
        default: return false;
      }
    }

    // ---------- 存档（进度快照，供 localStorage 持久化） ----------
    const SAVE_VERSION = 1;
    function snapshot() {
      return {
        v: SAVE_VERSION,
        chapterId: e.chapterId, mapId: e.mapId,
        px: e.px, py: e.py, facing: e.facing,
        flags: { ...e.flags }, inventory: e.inventory.slice(), bought: e.bought.slice(),
        collected: { ...e.collected }, factsUnlocked: e.factsUnlocked.slice(),
        memory: e.memory.map(m => ({ ...m })),
        cookStep: e.cookStep, boardHits: e.boardHits, stoveT: e.stoveT, panT: e.panT,
        letterOk: { ...e.letterOk }, gameOver: e.gameOver, nearMiss: e.nearMiss
      };
    }
    function restore(snap) {
      if (!snap || snap.v !== SAVE_VERSION) return false;
      const ch = Chapters.get(snap.chapterId);
      if (!ch || !ch.maps || !Object.prototype.hasOwnProperty.call(ch.maps, snap.mapId)) return false;
      for (const key of ['inventory','bought','factsUnlocked','memory']) {
        if (snap[key] != null && !Array.isArray(snap[key])) return false;
      }
      const x = Number(snap.px), y = Number(snap.py);
      const rows = ch.maps[snap.mapId].raw.split('\n');
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 ||
          y >= rows.length || x >= rows[Math.floor(y)].length) return false;
      const facing = Number(snap.facing);
      loadMap(snap.chapterId, snap.mapId, x, y, Number.isFinite(facing) ? facing : 0);
      e.chapterTime = 0;
      e.flags = { ...(snap.flags || {}) };
      e.inventory = (snap.inventory || []).slice();
      e.bought = (snap.bought || []).slice();
      e.collected = { ...(snap.collected || {}) };
      e.factsUnlocked = (snap.factsUnlocked || []).slice();
      e.memory = (snap.memory || []).map(m => ({ ...m }));
      e.cookStep = snap.cookStep || 0;
      e.boardHits = snap.boardHits || 0;
      e.stoveT = snap.stoveT || 0;
      e.panT = snap.panT || 0;
      e.letterOk = { xx: false, shiyin: false, ...(snap.letterOk || {}) };
      e.gameOver = !!snap.gameOver;
      e.nearMiss = snap.nearMiss || 0;
      return true;
    }

    // ---------- API 装配 ----------
    e.loadChapter = loadChapter; e.loadMap = loadMap;
    e.move = move; e.turn = turn;
    e.tap = function () {
      const obs = e.map.objects.filter(o => { const m = meta(o.id); return m && (m.block || m.kind === 'door') && o.id !== 'elevDoorOut' && o.id !== 'elevDoorIn'; }).map(o => ({ x: o.x + 0.5, y: o.y + 0.5 }));
      e.lastEcho = Cane.tap(e.map.grid, e.px, e.py, e.facing, obs);
      return e.lastEcho;
    };
    e.touch = touch; e.interact = interact;
    e.solvePuzzle = solvePuzzle;
    e.startAudition = startAudition; e.auditionPress = auditionPress; e.cancelAudition = cancelAudition;
    e.startDialogue = startDialogue;
    e.snapshot = snapshot; e.restore = restore; e.SAVE_VERSION = SAVE_VERSION;
    e.dialogueNext = dialogueNext;
    e.update = update;
    e.say = say;
    e.unlockFact = unlockFact; e.addMarker = addMarker; e.removeMarker = removeMarker;
    e.navTarget = navTarget; e.goalDone = goalDone;
    e.signalPhase = () => e.signal.phase;
    e.crossingClear = crossingClear; e.beeperTick = beeperTick;
    e.stoveIntensity = stoveIntensity; e.panIntensity = panIntensity;
    e.hasItem = (id) => e.inventory.includes(id);
    e.wallet = () => Money.wallet();
    e.curChapter = cur; e.objMeta = meta; e.mapDef = mapDef;
    e.letterCells = (word) => Braille.textToCells(word);
    return e;
  }

  return { create, constants: { STEP, TOUCH_RANGE, TOUCH_CONE } };
});
