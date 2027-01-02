const { test } = require('node:test');
const assert = require('node:assert');
const engine = require('../js/shared/engine.js');
const data = require('../js/shared/data.js');

function play(actions, seed) {
  const g = engine.createGame(seed);
  for (const a of actions) {
    const r = engine.applyAction(g, a);
    assert.ok(!r.error, '动作失败: ' + JSON.stringify(a) + ' -> ' + r.error);
    if (r.done) break;
  }
  return g;
}
const S = (songId) => ({ type: 'song', songId });
const N = (tone) => ({ type: 'news', tone });
const C = (caller) => ({ type: 'call', caller });
const SIG = (which, choice) => ({ type: 'signal', which, choice });
const SIL = { type: 'silence' };
const F = (choice) => ({ type: 'final', choice });

test('临界精力下的回电当轮结算疲劳，机会用尽后仍可充电回应',()=>{
  const g=engine.createGame('coast');
  const band=engine.coverage(g).demand;
  engine.applyAction(g,{...N('neutral'),district:band});
  g.djStamina=11;
  assert(!engine.coverage(g).canCrank);
  g.djStamina=12;
  const reply={...N('neutral'),district:band,crank:true};
  assert(!engine.applyAction(g,reply).error);
  assert.equal(g.djStamina,0);
  assert(g.log.some(entry=>entry.turn===1 && entry.text.includes('你睡着了')));
  engine.applyAction(g,SIL);
  const next=engine.coverage(g).demand;
  engine.applyAction(g,{...N('neutral'),district:next});
  engine.applyAction(g,SIL);
  assert(!engine.applyAction(g,{...N('neutral'),district:next}).error);
  assert.equal(g.flags.rescues.reduce((a,b)=>a+b,0),2);
  assert(engine.isValidState(g));
});

test('中继回电可消耗一次体力应急，失败动作不得消耗机会',()=>{
  const g=engine.createGame('coast');
  const band=engine.coverage(g).demand;
  engine.applyAction(g,{...N('neutral'),district:band});
  assert(engine.coverage(g).canCrank);
  const snapshot=JSON.stringify(g);
  assert(engine.applyAction(g,{...N('unknown'),district:band,crank:true}).error);
  assert(engine.applyAction(g,{...SIL,district:band,crank:true}).error);
  assert.equal(JSON.stringify(g),snapshot);
  const normal=JSON.parse(snapshot);
  engine.applyAction(normal,N('neutral'));
  assert(!engine.applyAction(g,{...N('neutral'),district:band,crank:true}).error);
  assert.equal(g.djStamina,normal.djStamina-12);
  assert.equal(g.flags.rescues[band],1);
  assert.equal(engine.coverage(g).charge,0);
  assert(engine.isValidState(JSON.parse(JSON.stringify(g))));
  assert(engine.applyAction(g,{...N('neutral'),district:band,crank:true}).error);
  const invalid=JSON.parse(snapshot);
  invalid.flags.aerial.follow.band=42;
  assert(!engine.isValidState(invalid));
  invalid.flags.aerial.follow.band=band;
  invalid.log.push(null);
  assert(!engine.isValidState(invalid));
});

test('初始状态正确（含精力/种子变体）', () => {
  const g = engine.createGame('seedA');
  assert.strictEqual(g.turn, 0);
  assert.strictEqual(g.hope, 50);
  assert.strictEqual(g.djStamina, 70);
  assert.strictEqual(Object.keys(g.chars).length, 15);
  assert.ok(g.variants && Object.keys(g.variants).length === 12);
});
test('同一种子变体确定，不同种子变体不同', () => {
  const a = engine.createGame('x'), b = engine.createGame('x'), c = engine.createGame('y');
  assert.deepStrictEqual(a.variants, b.variants);
  assert.notDeepStrictEqual(a.variants, c.variants);
});

test('回合推进：12 回合后结束', () => {
  const g = engine.createGame();
  for (let i = 0; i < 11; i++) engine.applyAction(g, S('nightstar'));
  assert.strictEqual(g.turn, 11);
  const r = engine.applyAction(g, F('hope'));
  assert.strictEqual(g.done, true);
  assert.ok(engine.ending(g));
});

test('点歌联动 + 点播达成计数', () => {
  const g = engine.createGame();
  engine.applyAction(g, S('nightstar'));
  engine.applyAction(g, N('neutral'));
  engine.applyAction(g, C('xiaoyu'));
  assert.strictEqual(g.pendingRequest.songId, 'starlet');
  engine.applyAction(g, S('starlet'));
  assert.strictEqual(g.flags.requestsFulfilled, 1);
  assert.ok(g.log.some(l => l.text.includes('等到了那首歌')));
});

test('听众支线：摇篮曲触发小雨支线', () => {
  const g = engine.createGame();
  engine.applyAction(g, S('starlet')); // lullaby → xiaoyu arc
  assert.ok(g.log.some(l => l.text.includes('小雨') && l.text.includes('最好的朋友')));
});

test('未接来电会留下错过提示', () => {
  const g = engine.createGame();
  for (let i = 0; i < 3; i++) engine.applyAction(g, N('neutral'));
  engine.applyAction(g, C('daye'));
  assert.ok(g.log.some(l => l.text.includes('阿婆没有再打来')));
});

test('精力惩罚与归零睡眠（D2）', () => {
  const g = engine.createGame();
  g.djStamina = 20;
  const before = g.hope;
  engine.applyAction(g, S('starlet')); // 效果 ×0.6
  assert.strictEqual(g.hope - before, Math.round(5 * 0.6));
  assert.ok(g.log.some(l => l.text.includes('有些走神')));
  g.djStamina = 0;
  const h2 = g.hope;
  engine.applyAction(g, N('neutral')); // +round(3*0.7) 又因睡着 -3
  assert.ok(g.hope < h2, '归零后应受到睡眠惩罚');
  assert.strictEqual(g.hope, h2 + 2 - 3);
  assert.ok(g.log.some(l => l.text.includes('你睡着了')));
});

test('收藏加成（D6）：flags.favs 中的歌 +1 希望', () => {
  const g = engine.createGame();
  g.flags.favs = ['starlet'];
  const before = g.hope;
  engine.applyAction(g, S('starlet'));
  assert.strictEqual(g.hope - before, 5 + 1);
  assert.ok(g.log.some(l => l.text.includes('收藏的歌')));
});

test('六种结局全部可达', () => {
  const dawn = play([S('starlet'), N('neutral'), C('xiaoyu'), N('neutral'), N('neutral'),
    SIG('military', 'ignore'), C('lily'), S('whitenoise'), N('neutral'), C('professor'), C('laozhou'), F('hope')]);
  assert.strictEqual(engine.computeEnding(dawn).id, 'dawn');

  const beacon = play([S('starlet'), N('soothe'), C('xiaoyu'), N('soothe'), N('soothe'),
    SIG('military', 'ignore'), C('lily'), S('whitenoise'), N('soothe'), C('professor'), C('laozhou'), F('hope')]);
  assert.strictEqual(engine.computeEnding(beacon).id, 'beacon');

  const signal = play([N('soothe'), S('nightstar'), N('soothe'), S('loveletter'), N('soothe'),
    SIG('military', 'ignore'), C('lily'), S('sunrise'), N('soothe'), C('professor'), SIG('x', 'decode'), F('truth')]);
  assert.strictEqual(signal.flags.signalDecoded, true);
  assert.strictEqual(engine.computeEnding(signal).id, 'signal');

  const afterglow = play([N('soothe'), S('starlet'), N('soothe'), S('whitenoise'), N('soothe'),
    SIG('military', 'ignore'), C('lily'), S('sunrise'), N('soothe'), C('professor'), SIG('x', 'decode'), F('truth')]);
  assert.strictEqual(engine.computeEnding(afterglow).id, 'afterglow');

  const fire = play([S('steelheart'), S('oldtape'), N('neutral'), S('steelheart'), N('neutral'),
    SIG('military', 'relay'), C('lily'), S('oldtape'), S('sunrise'), C('professor'), C('veteran'), F('companion')]);
  assert.strictEqual(engine.computeEnding(fire).id, 'fire');

  const dust = play(Array(11).fill(SIL).concat([F('silence')]));
  assert.strictEqual(engine.computeEnding(dust).id, 'dust');
});

test('新增三结局可达：纪念日/夜莺/灯塔', () => {
  // 纪念日（隐藏）：基础 6 结局已收集（模拟）
  const g0 = engine.createGame();
  g0.flags.memorialUnlocked = true;
  for (let i = 0; i < 11; i++) engine.applyAction(g0, S('nightstar'));
  g0.hope = 55;
  engine.applyAction(g0, F('hope'));
  assert.strictEqual(engine.computeEnding(g0).id, 'memorial');

  // 夜莺：摇篮曲 + 陪伴 + 接小雨(T2)与双胞胎(T1)
  const g1 = play([S('starlet'), C('twins'), C('xiaoyu'), N('neutral'), N('neutral'),
    SIG('military', 'ignore'), C('lily'), S('whitenoise'), N('neutral'), C('professor'), C('laozhou'), F('companion')]);
  assert.ok(g1.flags.answered.xiaoyu && g1.flags.answered.twins, '应接到小雨与双胞胎');
  assert.strictEqual(engine.computeEnding(g1).id, 'nightingale');

  // 灯塔：希望 + 解码 + 无摇篮曲 + 沉默过一次（避免命中「不灭的电波」）
  const g2 = play([N('neutral'), S('nightstar'), N('neutral'), S('loveletter'), SIL,
    SIG('military', 'ignore'), C('lily'), S('sunrise'), N('neutral'), C('professor'), SIG('x', 'decode'), F('hope')]);
  assert.strictEqual(g2.flags.lullaby, false);
  assert.ok(g2.flags.silenceCount > 0);
  assert.strictEqual(engine.computeEnding(g2).id, 'lighthouse');
});

test('结局路线图（D1）：9 条路线、条件可达可查', () => {
  const g = engine.createGame();
  const roadmap = engine.endingConditions(g);
  assert.strictEqual(Object.keys(roadmap).length, 9);
  Object.keys(roadmap).forEach(k => {
    assert.ok(roadmap[k].length >= 1);
    roadmap[k].forEach(c => assert.strictEqual(typeof c.met, 'boolean'));
  });
});

test('T5 未处理军队信号时自动接管', () => {
  const g = engine.createGame();
  for (let i = 0; i <= 5; i++) engine.applyAction(g, S('nightstar'));
  assert.strictEqual(g.flags.militaryHandled, true);
  assert.ok(g.log.some(l => l.type === 'signal' && l.text.includes('军队')));
});

test('未接温教授电话时 FREQUENCY X 不可解码', () => {
  const g = play([N('soothe'), S('nightstar'), N('soothe'), S('whitenoise'), N('soothe'),
    SIG('military', 'ignore'), C('lily'), S('loveletter'), S('oldtape'), S('sunrise'), SIG('x', 'decode'), F('truth')]);
  assert.strictEqual(g.flags.signalDecoded, false);
  assert.notStrictEqual(engine.computeEnding(g).id, 'signal');
});

test('完全相同剧本产生完全相同结果（确定性，含变体）', () => {
  const script = [S('starlet'), N('neutral'), C('xiaoyu'), N('neutral'), N('neutral'),
    SIG('military', 'ignore'), C('lily'), S('whitenoise'), N('neutral'), C('professor'), C('laozhou'), F('hope')];
  assert.deepStrictEqual(play(script, 'z'), play(script, 'z'));
});

test('终局留言与回合插曲', () => {
  const g = engine.createGame('q');
  for (let i = 0; i < 11; i++) engine.applyAction(g, S('nightstar'));
  engine.applyAction(g, { type: 'final', choice: 'hope', words: '天会亮的。' });
  assert.strictEqual(g.finalWords, '天会亮的。');
  assert.ok(g.log.some(l => l.type === 'final' && l.text.includes('天会亮的')));
  assert.ok(g.log.some(l => l.type === 'interlude'));
});

test('charFate 覆盖全部听众（E3）', () => {
  const fresh = engine.createGame();
  const happy = engine.createGame();
  Object.keys(happy.chars).forEach(k => { happy.chars[k].hope = 90; });
  const sad = engine.createGame();
  Object.keys(sad.chars).forEach(k => { sad.chars[k].hope = 5; });
  data.CHARACTERS.forEach(c => {
    const f1 = data.charFate(fresh, c), f2 = data.charFate(happy, c), f3 = data.charFate(sad, c);
    assert.ok(f1 && f1.length > 0, c.id + ' 应有命运文案');
    assert.ok(f2 && f2.length > 0);
    assert.ok(f3 && f3.length > 0);
  });
  // 至少部分角色因状态不同而命运不同
  let diff = 0;
  data.CHARACTERS.forEach(c => {
    if (data.charFate(happy, c) !== data.charFate(sad, c)) diff++;
  });
  assert.ok(diff >= 3, '至少 3 位听众命运随状态变化，实际 ' + diff);
});

test('终局回合只能做最后发言：其他动作被拒绝，日志回合号不越界', () => {
  const g = engine.createGame();
  for (let i = 0; i < 11; i++) engine.applyAction(g, S('nightstar'));
  const r = engine.applyAction(g, S('oldtape'));      // 曾会推进到 turn=12 并写出越界日志
  assert.ok(r.error, '最后一刻不应接受播放歌曲');
  assert.strictEqual(g.turn, 11);
  assert.strictEqual(g.done, false);
  assert.ok(g.log.every(l => data.TURNS[l.turn]), '所有日志都必须落在合法时段内');
  const r2 = engine.applyAction(g, F('hope'));
  assert.ok(!r2.error);
  assert.strictEqual(g.done, true);
  assert.ok(g.log.every(l => data.TURNS[l.turn]));
});

test('未到终局不能提前做最后发言（否则第 1 幕就能直接拿结局）', () => {
  const g = engine.createGame();
  const r = engine.applyAction(g, F('hope'));
  assert.ok(r.error, '第 1 幕不应接受终局发言');
  assert.strictEqual(g.done, false);
  assert.strictEqual(g.finalChoice, null);
});

test('军队切频 / FREQUENCY X 只能在自己的回合处理', () => {
  const g = engine.createGame();
  assert.ok(engine.applyAction(g, SIG('military', 'ignore')).error, 'T0 不该能处理军队切频');
  assert.strictEqual(g.flags.militaryHandled, false);
  assert.ok(engine.applyAction(g, SIG('x', 'decode')).error, 'T0 不该能解码 X');
  assert.strictEqual(g.turn, 0);
  for (let i = 0; i < 5; i++) engine.applyAction(g, S('nightstar'));
  assert.strictEqual(g.turn, data.SIGNAL_MILITARY.turn);
  assert.ok(!engine.applyAction(g, SIG('military', 'ignore')).error, 'T5 应可处理军队切频');
  assert.strictEqual(g.flags.militaryHandled, true);
});

test('存档校验：结构完整才可恢复（旧版本/被改坏的存档一律拒绝）', () => {
  const good = engine.createGame();
  assert.strictEqual(engine.isValidState(good), true);
  assert.strictEqual(engine.isValidState(JSON.parse(JSON.stringify(good))), true);
  assert.strictEqual(engine.isValidState(null), false);
  assert.strictEqual(engine.isValidState({}), false);
  const missing = JSON.parse(JSON.stringify(good)); delete missing.chars.lily;
  assert.strictEqual(engine.isValidState(missing), false);
  const badTurn = JSON.parse(JSON.stringify(good)); badTurn.turn = 99;
  assert.strictEqual(engine.isValidState(badTurn), false);
  const badLog = JSON.parse(JSON.stringify(good)); badLog.log = {};
  assert.strictEqual(engine.isValidState(badLog), false);
});

test('新来电会顶掉还没兑现的点歌，并留下提示（不再悄悄丢失）', () => {
  const g = engine.createGame();
  engine.applyAction(g, S('nightstar'));
  engine.applyAction(g, N('neutral'));
  engine.applyAction(g, C('xiaoyu'));
  assert.strictEqual(g.pendingRequest.songId, 'starlet');
  engine.applyAction(g, C('daye'));
  assert.strictEqual(g.pendingRequest.songId, 'oldtape');
  assert.ok(g.log.some(l => l.text.includes('小雨') && l.text.includes('最终没有等到')),
    '应提示上一首点播没等到');
});

test('availableActions：终局只给最后发言；X 锁定项带提示；无死字段', () => {
  const g = engine.createGame();
  const t0 = engine.availableActions(g);
  assert.deepStrictEqual(t0.map(a => a.type), ['song', 'news', 'call', 'silence']);
  assert.strictEqual(Object.prototype.hasOwnProperty.call(t0[0], 'unlockable'), false);

  const gx = engine.createGame();
  for (let i = 0; i < 10; i++) engine.applyAction(gx, S('nightstar'));
  const x = engine.availableActions(gx).filter(a => a.which === 'x')[0];
  assert.ok(x, 'T10 应列出 FREQUENCY X');
  assert.strictEqual(x.locked, true, '没接温教授时应标记为听不懂');
  assert.ok(x.hint.includes('温教授'));

  engine.applyAction(gx, S('nightstar'));
  assert.strictEqual(gx.turn, engine.TURN_COUNT - 1);
  assert.deepStrictEqual(engine.availableActions(gx).map(a => a.type), ['final', 'final', 'final', 'final']);
});

test('收藏列表异常（非数组/空）不会让播放崩溃', () => {
  const g = engine.createGame();
  g.flags.favs = { starlet: true };
  assert.ok(!engine.applyAction(g, S('starlet')).error);
  g.flags.favs = null;
  assert.ok(!engine.applyAction(g, S('starlet')).error);
});

test('极端动作序列（随机 200 局）：不抛异常、状态不越界、日志时段合法', () => {
  // 固定种子的 LCG，保证可复现
  let s = 123456789;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const pick = arr => arr[Math.floor(rnd() * arr.length)];
  const randAction = () => {
    const kinds = ['song', 'news', 'call', 'signal', 'silence', 'final', 'bogus'];
    const k = pick(kinds);
    if (k === 'song') return S(pick(data.SONGS).id);
    if (k === 'news') return N(pick(['soothe', 'neutral', 'truth']));
    if (k === 'call') return C(pick(data.CHARACTERS).id);
    if (k === 'signal') return SIG(pick(['military', 'x', 'weird']), pick(['relay', 'ignore', 'decode', 'bogus']));
    if (k === 'final') return F(pick(['hope', 'truth', 'companion', 'silence', 'bogus']));
    if (k === 'bogus') return { type: 'bogus' };
    return SIL;
  };
  for (let game = 0; game < 200; game++) {
    const g = engine.createGame('fuzz' + game);
    for (let step = 0; step < 14; step++) {
      assert.doesNotThrow(() => engine.applyAction(g, randAction()), '第 ' + game + ' 局第 ' + step + ' 步不应抛异常');
      assert.ok(g.hope >= 0 && g.hope <= 100, 'hope 越界: ' + g.hope);
      assert.ok(g.mood >= 0 && g.mood <= 100, 'mood 越界: ' + g.mood);
      assert.ok(g.djStamina >= 0 && g.djStamina <= 100, '精力越界: ' + g.djStamina);
      assert.ok(g.turn >= 0 && g.turn < engine.TURN_COUNT, '回合号越界: ' + g.turn);
      assert.ok(g.log.every(l => data.TURNS[l.turn]), '日志时段越界');
      Object.keys(g.chars).forEach(id => {
        assert.ok(g.chars[id].hope >= 0 && g.chars[id].hope <= 100, id + ' 心情越界');
      });
      if (g.done) { assert.ok(engine.computeEnding(g).id, '结束后必须有结局'); break; }
    }
  }
});

test('歌曲对听众的影响与逐位匹配一致（曲目匹配缓存的等价性）', () => {
  const clamp = v => Math.max(0, Math.min(100, v));
  data.SONGS.forEach(song => {
    const g = engine.createGame();
    const before = {};
    data.CHARACTERS.forEach(c => { before[c.id] = g.chars[c.id].hope; });
    assert.ok(!engine.applyAction(g, S(song.id)).error, song.id);
    data.CHARACTERS.forEach(c => {
      const matches = song.tags.filter(t => c.likes.indexOf(t) >= 0).length;
      const expected = matches > 0 ? clamp(before[c.id] + matches * 2 + (song.hope > 0 ? 1 : 0)) : before[c.id];
      assert.strictEqual(g.chars[c.id].hope, expected, song.id + ' / ' + c.id);
    });
  });
});

test('频率失锁、越界或动作无效时不推进时间也不扣电', () => {
  const g = engine.createGame('tune');
  const before = JSON.stringify(g);
  const target = engine.reception(g, 1, 0).target;
  for (const frequency of [target + 4, target - 4, NaN, '955', null, 879, 1081]) {
    assert.ok(engine.applyAction(g, { type: 'news', tone: 'neutral', district: 1, frequency }).error);
    assert.strictEqual(JSON.stringify(g), before);
  }
  assert.ok(!engine.applyAction(g, { type: 'news', tone: 'neutral', district: 1, frequency: target + 3 }).error);
  assert.strictEqual(g.flags.stations, undefined);
  assert.strictEqual(engine.coverage(g).charge, 2);
});

test('精确调谐可完成三处修复，存档续播后仍节电，失真读数被拒绝', () => {
  let g = engine.createGame('network');
  for (const district of [0,1,-1,-1,2,-1,0,1,-1,2]) {
    const frequency = engine.reception(g, district, 0).target;
    const action = district < 0 ? {type:'silence'} : {type:'news',tone:'neutral',district,frequency};
    assert.ok(!engine.applyAction(g, action).error);
    g = JSON.parse(JSON.stringify(g));
    assert.ok(engine.isValidState(g));
  }
  assert.deepStrictEqual(g.flags.stations, [2,2,2]);
  assert.deepStrictEqual(engine.coverage(g).districts.map(d=>d.cost), [1,1,2]);
  assert.ok(g.log.some(l=>l.text.includes('三座中继台')));
  for (const invalid of [[3,0,0], [1,1], [1,1,0.1], 'bad']) {
    g.flags.stations=invalid;
    assert.strictEqual(engine.isValidState(g), false);
  }
});

test('求援回电可用手摇发电完成第二次校准且不会重复扣精力', () => {
  const g=engine.createGame('rescue');
  const district=engine.coverage(g).demand;
  for(const crank of [false,true]){
    const frequency=engine.reception(g,district,0).target;
    assert.strictEqual(engine.coverage(g).canCrank,crank);
    assert.ok(!engine.applyAction(g,{type:'news',tone:'neutral',district,frequency,crank}).error);
  }
  assert.strictEqual(g.flags.rescues[district],1);
  assert.strictEqual(g.flags.stations[district],2);
  assert.strictEqual(engine.coverage(g).charge,0);
  assert.strictEqual(engine.coverage(g).canCrank,false);
});
