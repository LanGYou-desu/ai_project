/* LASTBROADCAST · 末日电台 —— 仿真引擎（无随机，完全确定） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./data.js'));
  else { root.LB = root.LB || {}; root.LB.engine = factory(root.LB.data); }
})(typeof self !== 'undefined' ? self : this, function (data) {
  'use strict';

  var TURN_COUNT = data.TURNS.length; // 12

  // 局内种子随机（新闻变体用）
  function makeRng(seedStr) {
    var h = 2166136261 >>> 0;
    var s = String(seedStr);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    var a = h >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v) { return Math.max(0, Math.min(100, v)); }

  function createGame(seed) {
    var chars = {};
    data.CHARACTERS.forEach(function (c) { chars[c.id] = { hope: c.state, flags: {} }; });
    var rnd = makeRng(seed || 'default');
    var variants = {};
    for (var t = 0; t < TURN_COUNT; t++) variants[t] = Math.floor(rnd() * (data.TURN_INTERLUDES[t] ? data.TURN_INTERLUDES[t].length : 1));
    return {
      seed: seed || 'default',
      variants: variants,
      turn: 0,
      hope: 50, mood: 50,
      chars: chars,
      flags: {
        lullaby: false, nostalgic: false, truthCount: 0, requestsFulfilled: 0,
        signalDecoded: false, professorMet: false,
        laozhouHonored: false, veteranHonored: false,
        militaryHandled: false, silenceCount: 0,
        answered: {}, memorialUnlocked: false
      },
      djStamina: 70,          // 你的精力 0-100
      pendingRequest: null,   // { caller, songId } 上一回合的点歌请求
      lowStaminaNoted: false, fatigueNoted: false,
      arcsShown: {},
      finalWords: null,
      log: [], finalChoice: null, done: false
    };
  }

  function log(state, text, type) {
    state.log.push({ turn: state.turn, text: text, type: type || 'info' });
  }

  function songById(id) { return data.songById(id); }

  // 歌曲 -> 会被影响的听众（按曲目缓存，避免每次播放都重新匹配 15 位听众）
  var SONG_MATCH_CACHE = {};
  function songMatches(song) {
    var cached = SONG_MATCH_CACHE[song.id];
    if (cached) return cached;
    var list = [];
    data.CHARACTERS.forEach(function (c) {
      var matches = 0;
      song.tags.forEach(function (t) { if (c.likes.indexOf(t) >= 0) matches++; });
      if (matches > 0) list.push({ id: c.id, matches: matches });
    });
    SONG_MATCH_CACHE[song.id] = list;
    return list;
  }

  // 歌曲对听众的影响（低精力时效果打折）
  function transition(state,song) {
    var prev=state.flags.previousTrack;
    if(!prev || prev.turn!==state.turn-1 || (state.pendingRequest && state.pendingRequest.songId===song.id)) return null;
    var from=songById(prev.id);
    if(!from)return null;
    if(from.id===song.id)return {delta:-2,text:'重复播出，听众转台 · 希望 −2'};
    var overlap=song.tags.filter(function(t){return from.tags.indexOf(t)>=0;});
    if(overlap.length)return {delta:2,text:'同主题串联 · 希望 +2'};
    if(state.mood>65 && song.mood<0)return {delta:3,text:'在高潮后留白 · 希望 +3'};
    return null;
  }

  function applySong(state, song) {
    var effect = transition(state,song);
    var f = state.djStamina < 30 ? 0.6 : 1;
    if (f < 1 && !state.fatigueNoted) { state.fatigueNoted = true; log(state, '（你太累了，歌放得有些走神。）', 'silence'); }
    state.hope = clamp(state.hope + Math.round(song.hope * f));
    state.mood = clamp(state.mood + Math.round(song.mood * f));
    state.djStamina = clamp(state.djStamina - 3);
    songMatches(song).forEach(function (hit) {
      var st = state.chars[hit.id];
      if (!st) return;
      st.hope = clamp(st.hope + Math.round((hit.matches * 2 + (song.hope > 0 ? 1 : 0)) * f));
    });
    if (song.tags.indexOf('lullaby') >= 0) state.flags.lullaby = true;
    if (song.tags.indexOf('nostalgic') >= 0) state.flags.nostalgic = true;
    // Consecutive songs can form a set. Requests always take priority.
    if(effect) {
      state.hope=clamp(state.hope+effect.delta);
      log(state,effect.text,'song');
    }
    state.flags.previousTrack={id:song.id,turn:state.turn};
    // 点歌联动：上一回合来电者点的歌，此刻放给他/她
    if (state.pendingRequest && state.pendingRequest.songId === song.id) {
      var who = state.chars[state.pendingRequest.caller];
      if (who) {
        who.hope = clamp(who.hope + 6);
        state.hope = clamp(state.hope + 2);
        state.flags.requestsFulfilled = (state.flags.requestsFulfilled || 0) + 1;
        log(state, '（' + data.charById(state.pendingRequest.caller).name + '等到了那首歌。）', 'call');
      }
      state.pendingRequest = null;
    } else if (state.pendingRequest) {
      log(state, '（你没有放' + data.charById(state.pendingRequest.caller).name + '点的那首歌。她轻轻叹了口气。）', 'call');
      state.pendingRequest = null;
    }
    // 收藏加成（D6）：播放收藏过的歌（收藏列表来自 localStorage，必须容错）
    if (Array.isArray(state.flags.favs) && state.flags.favs.indexOf(song.id) >= 0) {
      state.hope = clamp(state.hope + 1);
      log(state, '（这是你收藏的歌——它听起来格外有力。）', 'song');
    }
  }

  function applyNews(state, tone) {
    var n = data.NEWS[tone];
    var f = state.djStamina < 30 ? 0.7 : 1;
    state.hope = clamp(state.hope + Math.round(n.hope * f));
    state.mood = clamp(state.mood + Math.round(n.mood * f));
    state.djStamina = clamp(state.djStamina - 5);
    if (tone === 'soothe') {
      data.CHARACTERS.forEach(function (c) {
        if (c.id === 'lin' || c.id === 'professor') state.chars[c.id].hope = clamp(state.chars[c.id].hope - 2);
        else state.chars[c.id].hope = clamp(state.chars[c.id].hope + 1);
      });
    } else if (tone === 'truth') {
      state.flags.truthCount++;
      state.chars.lin.hope = clamp(state.chars.lin.hope + 5);
      state.chars.professor.hope = clamp(state.chars.professor.hope + 5);
      state.chars.laozhou.hope = clamp(state.chars.laozhou.hope - 1);
    }
  }

  function applyCall(state, callerId) {
    var call = null;
    for (var i = 0; i < data.CALLS.length; i++) {
      if (data.CALLS[i].turn === state.turn && data.CALLS[i].caller === callerId) { call = data.CALLS[i]; break; }
    }
    if (!call) return { error: '该来电此时不可用' };
    var st = state.chars[callerId];
    var f = state.djStamina < 30 ? 0.8 : 1;
    st.hope = clamp(st.hope + Math.round(4 * f));
    state.djStamina = clamp(state.djStamina - 4);
    if (callerId === 'xiaoyu') st.hope = clamp(st.hope + (state.flags.lullaby ? 8 : 2));
    if (callerId === 'professor') state.flags.professorMet = true;
    if (callerId === 'laozhou') state.flags.laozhouHonored = true;
    if (callerId === 'veteran') state.flags.veteranHonored = true;
    state.flags.answered[callerId] = true;
    if (call.request) {
      // 上一通电话的点歌还没放，就先被这一通顶掉了——留下痕迹，别让玩家悄悄丢东西
      if (state.pendingRequest) {
        var prev = data.charById(state.pendingRequest.caller);
        log(state, '（' + (prev ? prev.name : '有人') + '点的那首歌，最终没有等到。）', 'call');
      }
      state.pendingRequest = { caller: callerId, songId: call.request };
    }
    log(state, call.line + '\n你回答：' + call.reply, 'call');
    return {};
  }

  function applySignal(state, which, choice) {
    if (which === 'military') {
      if (state.turn !== data.SIGNAL_MILITARY.turn) return { error: '军队还没有切频' };
      var m = data.SIGNAL_MILITARY;
      var opt = null;
      m.options.forEach(function (o) { if (o.id === choice) opt = o; });
      if (!opt) return { error: '未知选择' };
      state.flags.militaryHandled = true;
      var f2 = state.djStamina < 30 ? 0.7 : 1;
      state.mood = clamp(state.mood + Math.round(opt.mood * f2));
      state.hope = clamp(state.hope + Math.round(opt.hope * f2));
      state.djStamina = clamp(state.djStamina - 6);
      log(state, m.text + '\n' + opt.result, 'signal');
      return {};
    }
    if (which === 'x') {
      if (state.turn !== data.SIGNAL_X.turn) return { error: 'FREQUENCY X 还没出现' };
      var x = data.SIGNAL_X;
      if (!state.flags.professorMet) { log(state, x.locked, 'signal'); return { locked: true }; }
      var ox = null;
      x.options.forEach(function (o) { if (o.id === choice) ox = o; });
      if (!ox) return { error: '未知选择' };
      state.hope = clamp(state.hope + ox.hope);
      state.mood = clamp(state.mood + ox.mood);
      state.djStamina = clamp(state.djStamina - 6);
      if (choice === 'decode') state.flags.signalDecoded = true;
      log(state, x.text + '\n' + ox.result, 'signal');
      return {};
    }
    return { error: '未知信号' };
  }

  function applyFinal(state, action) {
    var choice = action.choice;
    var ok = false;
    data.FINAL_OPTIONS.forEach(function (o) { if (o.id === choice) ok = true; });
    if (!ok) return { error: '未知选择' };
    state.finalChoice = choice;
    if (action.words && String(action.words).trim()) {
      state.finalWords = String(action.words).trim().slice(0, 120);
      log(state, '你说：「' + state.finalWords + '」', 'final');
    }
    var texts = {
      hope: '你按下麦克风，说：「天会亮的。在那之前——请听我说完最后一首歌。」你放了一整晚的歌。',
      truth: '你按下麦克风，把你知道的一切都说了出来。电波穿过封锁，抵达每一个还醒着的耳朵。',
      companion: '你按下麦克风，只说了一句：「我在。我一直都在。」然后你念了每一个来电者的名字。',
      silence: '你放下麦克风。指示灯暗下去。你坐在这间小小的广播室里，听完了整个城市的沉默。'
    };
    log(state, texts[choice], 'final');
    state.done = true;
    return {};
  }

  // 回合结束时自动事件（第 5 回合军队接管）
  function autoEvents(state, turnJustFinished) {
    if (turnJustFinished === 5 && !state.flags.militaryHandled) {
      state.flags.militaryHandled = true;
      state.mood = clamp(state.mood + data.SIGNAL_MILITARY.autoMood);
      log(state, data.SIGNAL_MILITARY.auto, 'signal');
    }
  }

  // 应用一个动作；返回 { done } 或 { error }
  // The station can redirect limited reserve power to a district each turn.
  const districts=['港区','旧城','山麓'];
  // The centre of each relay drifts by tenths of a MHz. Save progress, not
  // the transient pointer position, so reloading a turn never rerolls it.
  function reception(state, band, frequency) {
    const steps = state.flags.stations?.[band] || 0;
    const drift = (state.turn * 7 + state.variants[state.turn] * 3 + 4 * band) % 13 - 6;
    const target = band === -1 ? 955 : [905, 979, 1045][band] + (steps === 2 ? 0 : drift);
    const distance = Math.abs(frequency - target);
    return { target, steps, level: distance === 0 ? 2 : distance <= 3 ? 1 : 0 };
  }
  function coverage(state) {
    const a=state.flags.aerial||{charge:4,chain:0,last:-1};
    const demand=(state.turn*2+state.variants[state.turn])%3;
    const calls=['码头有船返航。请再播一次引航频率。','诊所接到一批伤员。需要再确认一次地址。','山路塌方。请继续引导车队绕行。'];
    const follow=a.follow;
    const needed=follow?(a.last===follow.band?3:2):0;
    const canCrank=!!follow && a.charge<needed && !state.flags.cranked && state.djStamina>=12;
    return {charge:a.charge,chain:a.chain,last:a.last,demand,follow,canCrank,message:follow?calls[follow.band]:'',

      districts:districts.map((label,i)=>({
        label,cost:(i===a.last?3:2)-(state.flags.stations?.[i]===2?1:0),people:data.CHARACTERS.filter((_,j)=>j%3===i).map(c=>c.id)
      }))};
  }
  function transmit(state,action,plan){
    if(action.type==='final')return;
    const a=state.flags.aerial={charge:plan.charge,last:-1,chain:0};
    if(action.crank){
      state.flags.cranked=true;
      state.djStamina=clamp(state.djStamina-12);
      a.charge=plan.districts[action.district].cost;
      log(state,'手摇发电机接入中继，消耗 12 点精力。','signal');
    }
    const band=action.district;
    const follow=plan.follow;
    if(follow){
      const reached=action.type!=='silence'&&band===follow.band;
      if(reached){
        const zone=plan.districts[band];
        const rescues=state.flags.rescues ||= [0,0,0];
        rescues[band]++;
        const result=['引航灯重亮，最后一艘渡船靠岸。','救护车找到了诊所，走廊里响起脚步声。','山腰传来两声喇叭，车队越过了塌方。'];
        for(const id of zone.people)state.chars[id].hope=clamp(state.chars[id].hope+8);
        state.hope=clamp(state.hope+5);
        log(state,result[band]+' 当地 +8，全城 +5。','signal');
      }else if(follow.left>1)a.follow={band:follow.band,left:follow.left-1};
      else log(state,districts[follow.band]+' 没再回话。','signal');
    }
    if(action.type==='silence'||!Number.isInteger(band)||!plan.districts[band]){
      a.charge=Math.min(6,a.charge+(action.type==='silence'?3:1));
      return;
    }
    const target=plan.districts[band];
    a.charge-=target.cost; a.last=band;
    if(action.frequency!==undefined){
      const link = reception(state,band,action.frequency);
      if(link.level===2 && link.steps<2){
        const stations = state.flags.stations ||= [0,0,0];
        stations[band]++;
        if(stations[band]===2){
          const sounds=['港口传来汽笛声。','医院走廊的收音机响了。','气象站送来了风向数据。'];
          state.hope=clamp(state.hope+4);
          log(state,sounds[band]+target.label+' 恢复供电，往后每次少耗 1 格，全城希望 +4。','signal');
          if(stations.every(n=>n===2)) log(state,'三座中继台彼此应答。即便主台停播，城市依然能听见彼此。','signal');
        }else log(state,target.label+' 已校准一次，再对准一次即可恢复中继台。','signal');
      }else if(link.level===1) log(state,'载波不稳，消息已送达，校准进度未变。','signal');
    }
    const linked=band===plan.demand;
    if(linked&&!follow&&state.turn+2<TURN_COUNT-1){
      a.follow={band,left:2};
      log(state,target.label+' 请求两轮内再中继一次。','signal');
    }
    a.chain=linked?plan.chain+1:0;
    const gain=linked?6:3;
    for(const id of target.people) state.chars[id].hope=clamp(state.chars[id].hope+gain);
    const bonus=linked?Math.min(4,a.chain+1):0;
    state.hope=clamp(state.hope+bonus);
    log(state,'中继 / '+target.label+' · 区内听众 +'+gain+(linked?' · 接力 '+a.chain+'，全城 +'+bonus:''),'signal');
  }
  function applyAction(state, action) {
    if (!action || typeof action.type !== 'string') return { error: '未知动作' };
    if (state.done) return { done: true, error: '广播已结束' };
    // 最后一个回合只有"最后发言"，其余动作会让回合号越界（日志/UI 会读到不存在的时段）
    if (state.turn >= TURN_COUNT - 1 && action.type !== 'final') {
      return { error: '已经是最后一刻，只能做最后的发言' };
    }
    if (action.type === 'final' && state.turn !== TURN_COUNT - 1) {
      return { error: '还没到终局时刻' };
    }
    const plan=coverage(state);
    if(action.district!==undefined&&(!Number.isInteger(action.district)||action.district< -1||action.district>=districts.length))
      return {error:'无效的中继地区'};
    if(action.frequency!==undefined && action.type!=='silence' && action.type!=='final'){
      if(!Number.isInteger(action.frequency)||action.frequency<880||action.frequency>1080||action.district==null)
        return {error:'请选定广播频段'};
      if(!reception(state,action.district,action.frequency).level)
        return {error:'没有收到载波，调到目标频率附近再播出'};
    }
    if(action.crank && (!plan.canCrank || action.district!==plan.follow.band || ['silence','final'].includes(action.type)))
      return {error:'手摇发电只用于当前电力不足的回电'};
    if(!action.crank && action.type!=='silence' && action.type!=='final' && plan.districts[action.district]?.cost>plan.charge)
      return {error:'备用电力不足，请切回全城广播或静默充电'};
    var result = {};
    if (action.type === 'song') {
      var s = songById(action.songId);
      if (!s) return { error: '未知歌曲' };
      applySong(state, s);
      log(state, '你播放了《' + s.title.replace(/《|》/g, '') + '》：' + s.desc, 'song');
    } else if (action.type === 'news') {
      var n = Object.hasOwn(data.NEWS,action.tone) && data.NEWS[action.tone];
      if (!n) return { error: '未知播报' };
      applyNews(state, action.tone);
      log(state, n.text, 'news');
    } else if (action.type === 'call') {
      result = applyCall(state, action.caller);
      if (result.error) return result;
    } else if (action.type === 'signal') {
      result = applySignal(state, action.which, action.choice);
      if (result.error) return result;
    } else if (action.type === 'silence') {
      state.flags.silenceCount++;
      state.mood = clamp(state.mood - 1);
      state.hope = clamp(state.hope - 2);
      state.djStamina = clamp(state.djStamina + 10);
      log(state, '你关掉了麦克风，沉默了一夜。窗外很安静。你睡了一会儿。', 'silence');
    } else if (action.type === 'final') {
      result = applyFinal(state, action);
      return result; // 终局动作不推进回合
    } else {
      return { error: '未知动作' };
    }
    // 未接来电提示（同回合没接到的电话）
    if (action.type !== 'call') {
      data.CALLS.forEach(function (c) {
        if (c.turn === state.turn && c.missed) log(state, c.missed, 'call');
      });
    } else {
      data.CALLS.forEach(function (c) {
        if (c.turn === state.turn && c.caller !== action.caller && c.missed) log(state, c.missed, 'call');
      });
    }
    transmit(state,action,plan);
    // 精力过低时的疲惫提示
    if (state.djStamina < 25 && !state.lowStaminaNoted) {
      state.lowStaminaNoted = true;
      log(state, '你的眼皮越来越重。你靠在调音台上，差点睡着。', 'silence');
    }
    // 精力归零：真的睡着了（D2）
    if (state.djStamina === 0) {
      state.hope = clamp(state.hope - 3);
      log(state, '你睡着了。城市的夜里，少了一段广播。', 'silence');
    }
    // 推进回合
    var finished = state.turn;
    state.turn++;
    if (state.turn >= TURN_COUNT) { state.done = true; }
    autoEvents(state, finished);
    // 新回合的意外插曲（按局变体）
    if (state.turn > 0 && state.turn < TURN_COUNT) {
      var pool = data.TURN_INTERLUDES[state.turn];
      var interlude = pool ? pool[state.variants[state.turn] % pool.length] : '';
      if (interlude) log(state, '（' + interlude + '）', 'interlude');
    }
    // 听众支线（A5）
    data.ARCS.forEach(function (arc, idx) {
      var key = idx;
      if (state.arcsShown[key]) return;
      if (arc.cond && arc.cond(state)) {
        state.arcsShown[key] = true;
        log(state, '💌 ' + data.charById(arc.char).name + '：' + arc.text, 'call');
      }
    });
    return { done: state.done };
  }

  // 当前回合可用动作（供 UI 渲染）
  function availableActions(state) {
    if (state.done) return [];
    var list = [];
    if (state.turn === TURN_COUNT - 1) {
      data.FINAL_OPTIONS.forEach(function (o) {
        list.push({ type: 'final', choice: o.id, label: o.label, hint: o.hint });
      });
      return list;
    }
    list.push({ type: 'song', label: '播放歌曲' });
    list.push({ type: 'news', label: '新闻播报' });
    data.CALLS.forEach(function (c) { if (c.turn === state.turn) list.push({ type: 'call', caller: c.caller, label: '接听来电 · ' + data.charById(c.caller).name }); });
    if (state.turn === data.SIGNAL_MILITARY.turn) list.push({ type: 'signal', which: 'military', label: '回应军用电台' });
    if (state.turn === data.SIGNAL_X.turn) {
      // 没接温教授的电话时也列出来，但标记 locked：UI 会渲染成"听不懂"的灰按钮，而不是让这条文案永远看不见
      var met = !!state.flags.professorMet;
      list.push({
        type: 'signal', which: 'x', locked: !met,
        label: met ? '解码 FREQUENCY X' : 'FREQUENCY X · 听不懂',
        hint: met ? '' : data.SIGNAL_X.locked
      });
    }
    list.push({ type: 'silence', label: '沉默' });
    return list;
  }

  function cityPhase(hope) {
    if (hope >= 70) return 'bright';
    if (hope >= 40) return 'dim';
    if (hope >= 20) return 'dark';
    return 'ruin';
  }

  function computeEnding(state) {
    var f = state.flags;
    if (state.finalChoice === 'silence' || state.hope < 20) return data.ENDINGS.dust;
    if (f.memorialUnlocked && state.finalChoice !== 'silence' && state.hope >= 40) return data.ENDINGS.memorial;
    if (state.finalChoice === 'hope' && f.silenceCount === 0 && state.hope >= 75) return data.ENDINGS.beacon;
    if (state.finalChoice === 'hope' && f.signalDecoded && !f.lullaby) return data.ENDINGS.lighthouse;
    if (state.finalChoice === 'hope' && f.lullaby && state.hope >= 50) return data.ENDINGS.dawn;
    if (state.finalChoice === 'truth' && f.signalDecoded && f.lullaby) return data.ENDINGS.afterglow;
    if (state.finalChoice === 'truth' && f.signalDecoded) return data.ENDINGS.signal;
    if (state.finalChoice === 'companion' && f.lullaby && f.answered && f.answered.xiaoyu && f.answered.twins) return data.ENDINGS.nightingale;
    if (state.finalChoice === 'companion' && (f.laozhouHonored || f.veteranHonored)) return data.ENDINGS.fire;
    // 兜底
    if (state.finalChoice === 'companion') {
      if (state.hope >= 50) return data.ENDINGS.fire;
      return data.ENDINGS.dust;
    }
    if (state.finalChoice === 'hope') {
      if (state.hope >= 50) return data.ENDINGS.dawn;
      return data.ENDINGS.fire;
    }
    if (state.finalChoice === 'truth') {
      if (f.signalDecoded) return data.ENDINGS.signal;
      if (state.hope >= 50) return data.ENDINGS.fire;
      return data.ENDINGS.dust;
    }
    return data.ENDINGS.dust;
  }

  function ending(state) {
    if (!state.done) return null;
    return { ending: computeEnding(state), log: state.log, finalChoice: state.finalChoice };
  }

  // 结局路线图（D1）：每条结局还差哪些条件
  function endingConditions(state) {
    var f = state.flags;
    return {
      beacon: [
        { label: '从未沉默', met: f.silenceCount === 0 },
        { label: '城市希望 ≥ 75', met: state.hope >= 75 },
        { label: '终局选择「希望」', met: state.finalChoice === 'hope' }
      ],
      dawn: [
        { label: '播放过摇篮曲', met: f.lullaby },
        { label: '城市希望 ≥ 50', met: state.hope >= 50 },
        { label: '终局选择「希望」', met: state.finalChoice === 'hope' }
      ],
      afterglow: [
        { label: '解码 FREQUENCY X', met: f.signalDecoded },
        { label: '播放过摇篮曲', met: f.lullaby },
        { label: '终局选择「真相」', met: state.finalChoice === 'truth' }
      ],
      signal: [
        { label: '解码 FREQUENCY X', met: f.signalDecoded },
        { label: '终局选择「真相」', met: state.finalChoice === 'truth' }
      ],
      fire: [
        { label: '接听老周或老兵', met: f.laozhouHonored || f.veteranHonored },
        { label: '终局选择「陪伴」', met: state.finalChoice === 'companion' }
      ],
      dust: [
        { label: '终局沉默 或 希望 < 20', met: state.finalChoice === 'silence' || state.hope < 20 }
      ],
      memorial: [
        { label: '隐藏结局：已收集全部基础结局', met: !!f.memorialUnlocked },
        { label: '终局未选择沉默', met: state.finalChoice !== 'silence' },
        { label: '城市希望 ≥ 40', met: state.hope >= 40 }
      ],
      nightingale: [
        { label: '播放过摇篮曲', met: f.lullaby },
        { label: '接听小雨', met: !!(f.answered && f.answered.xiaoyu) },
        { label: '接听双胞胎', met: !!(f.answered && f.answered.twins) },
        { label: '终局选择「陪伴」', met: state.finalChoice === 'companion' }
      ],
      lighthouse: [
        { label: '解码 FREQUENCY X', met: f.signalDecoded },
        { label: '未播放摇篮曲', met: !f.lullaby },
        { label: '终局选择「希望」', met: state.finalChoice === 'hope' }
      ]
    };
  }

  // 存档校验（B6/健壮性）：旧存档、被手改过的存档都不该让界面崩掉
  function isValidState(s) {
    if (!s || typeof s !== 'object') return false;
    const record=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
    const meter=v=>Number.isFinite(v)&&v>=0&&v<=100;
    const validBand=b=>Number.isInteger(b)&&b>=0&&b<districts.length;
    if(!Number.isInteger(s.turn)||s.turn<0||s.turn>=TURN_COUNT||s.done!==false)return false;
    if(![s.hope,s.mood,s.djStamina].every(meter))return false;
    if(!record(s.flags)||!record(s.flags.answered)||!record(s.chars)||!record(s.arcsShown)||!record(s.variants))return false;
    if(s.pendingRequest&&(!data.charById(s.pendingRequest.caller)||!songById(s.pendingRequest.songId)))return false;
    if(s.flags.cranked!=null && typeof s.flags.cranked!=='boolean')return false;
    if(s.flags.rescues!=null && (!Array.isArray(s.flags.rescues)||s.flags.rescues.length!==3||
      !s.flags.rescues.every(n=>Number.isInteger(n)&&n>=0&&n<=s.turn)))return false;
    if(s.flags.batchStart!=null && (!Number.isInteger(s.flags.batchStart)||s.flags.batchStart<0||
      !Array.isArray(s.log)||s.flags.batchStart>s.log.length))return false;
    const stations=s.flags.stations;
    if(stations!=null && (!Array.isArray(stations)||stations.length!==3||
      !stations.every(n=>Number.isInteger(n)&&n>=0&&n<=2)||stations.reduce((a,b)=>a+b,0)>s.turn))return false;
    const a=s.flags.aerial;
    if(a!=null){
      if(!Number.isInteger(a.charge)||a.charge<0||a.charge>6||!Number.isInteger(a.chain)||a.chain<0||a.chain>s.turn)return false;
      if(a.last!==-1&&!validBand(a.last))return false;
      if(a.follow&&(!validBand(a.follow.band)||![1,2].includes(a.follow.left)))return false;
    }
    for(let i=0;i<TURN_COUNT;i++)if(!Number.isInteger(s.variants[i])||s.variants[i]<0||
      s.variants[i]>=(data.TURN_INTERLUDES[i]?.length||1))return false;
    if(!Array.isArray(s.log)||s.log.some(l=>!record(l)||typeof l.text!=='string'||typeof l.type!=='string'||
      !Number.isInteger(l.turn)||l.turn<0||l.turn>s.turn))return false;
    for (var i = 0; i < data.CHARACTERS.length; i++) {
      var st = s.chars[data.CHARACTERS[i].id];
      if (!st || !meter(st.hope)||!record(st.flags)) return false;
    }
    return true;
  }

  return {
    TURN_COUNT: TURN_COUNT,
    createGame: createGame, applyAction: applyAction,
    coverage, reception, transition: transition, availableActions: availableActions, computeEnding: computeEnding,
    ending: ending, endingConditions: endingConditions, cityPhase: cityPhase,
    isValidState: isValidState
  };
});
