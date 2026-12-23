/* NEON VICE — DOM HUD, phone, radio wheel, map, pause and story overlays. */
(function (root) {
  'use strict';
  const NV = root.NV = root.NV || {};

  function createUI(opts) {
    const data = opts.data;
    const world = opts.world;
    const sim = opts.sim;
    const audio = opts.audio;
    let game = null;
    let overlayStack = [];
    let phoneTab = 'messages';
    let phoneThread = null;
    let subQueue = [];
    let subActive = false;
    let subTimer = null;
    let areaTimer = null;
    let bannerTimer = null;
    let touchMode = false;
    let rainEnabled = true;
    let lastMapDraw = 0;

    function $(id) { return document.getElementById(id); }
    const el = {};
    [
      'world','hud','avatar','playerName','healthFill','armorFill','cash','cashDelta','radioChip','radioFreq','radioName',
      'districtName','missionTicker','missionStep','wanted','wantedStars','weather','weatherIcon','minimap','minimapDistrict',
      'objectiveBox','objectiveKicker','objectiveText','objectiveProgress','subtitle','subtitleWho','subtitleText','interactPrompt',
      'promptKey','promptText','speedValue','speedFill','gearValue','vehicleName','weaponChip','weaponIcon','weaponName','weaponAmmo',
      'toasts','areaBanner','areaName','areaCn','missionBanner','bannerKicker','bannerTitle','bannerEn',
      'boot','btnStart','btnAbout','cinematic','skipCinematic','cinKicker','cinTitle','cinEn','cinQuote','cinBy','cinProgress',
      'radioWheel','radioStations','radioNowFreq','radioNowName','radioNowTrack','phoneOverlay','phoneClock','phoneTitle','phoneEyebrow',
      'phoneTabs','phoneUnread','phoneScreen','mapOverlay','bigMap','mapMissionTitle','mapMissionSub','mapProgress','mapPhoneBtn',
      'mapFromLabel','mapToLabel',
      'weaponOverlay','weaponGrid','pauseOverlay','pauseDistrict','pauseMission','pauseWanted','pauseRadio','pauseCash','pauseTime',
      'toggleMusic','toggleRain','toggleTouch','missionOverlay','resultSub','resultStars','resultTime','resultWanted',
      'resultReward','resultAccuracy','btnFreeRoam','btnRestart','wastedOverlay','wastedTitle','wastedSub','btnRetry',
      'btnWastedTitle','aboutOverlay','touchControls','fade','speedo','touchActionLabel'
    ].forEach(function (id) { el[id] = $(id); });

    function on(node, event, fn, options) {
      if (node) node.addEventListener(event, fn, options);
    }

    function bindGame(g) { game = g; }

    function callGame(name) {
      if (game && typeof game[name] === 'function') {
        const args = Array.prototype.slice.call(arguments, 1);
        return game[name].apply(game, args);
      }
      return undefined;
    }

    function now() { return performance.now(); }

    // -------------------------------------------------------------------------
    // Radio wheel
    // -------------------------------------------------------------------------
    function buildRadioWheel() {
      if (!el.radioStations) return;
      el.radioStations.innerHTML = '';
      const count = data.STATIONS.length;
      data.STATIONS.forEach(function (station, index) {
        const angle = -90 + index * (360 / count);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'station-tile';
        b.dataset.station = station.id;
        b.style.setProperty('--ang', angle + 'deg');
        b.style.setProperty('--station', station.color);
        b.innerHTML = '<span class="st-top"><span class="st-freq">' + station.freq + ' MHz</span><span class="st-on"></span></span>' +
          '<strong>' + station.name + '</strong>' +
          '<small class="st-genre">' + station.genre + '</small>' +
          '<small>' + (station.id === 'off' ? station.tag : station.track) + '</small>';
        b.addEventListener('click', function () {
          audio && audio.click();
          selectStation(station.id);
          setTimeout(function () { closeOverlay('radioWheel'); }, 260);
        });
        el.radioStations.appendChild(b);
      });
      refreshRadio();
    }

    function refreshRadio() {
      const st = game && game.getRadio ? game.getRadio() : data.STATIONS[0];
      if (!st) return;
      if (el.radioFreq) el.radioFreq.textContent = st.freq;
      if (el.radioName) el.radioName.textContent = st.name;
      if (el.radioNowFreq) el.radioNowFreq.textContent = st.freq + ' MHz';
      if (el.radioNowName) el.radioNowName.textContent = st.name;
      if (el.radioNowTrack) el.radioNowTrack.textContent = st.track;
      if (el.radioStations) {
        Array.prototype.forEach.call(el.radioStations.children, function (tile) {
          tile.classList.toggle('active', tile.dataset.station === st.id);
        });
      }
      if (el.radioChip) el.radioChip.classList.toggle('muted', st.id === 'off');
    }

    function selectStation(id) {
      if (game) game.selectStation(id);
      refreshRadio();
      const st = data.STATIONS.filter(function (s) { return s.id === id; })[0];
      if (st && st.id !== 'off' && st.hostLines && st.hostLines.length) {
        toast(st.name + ' · ' + st.hostLines[Math.floor(Math.random() * st.hostLines.length)], { icon: 'radio' });
      } else if (st) {
        toast('电台已关闭。只剩引擎和雨。', { icon: 'radio' });
      }
    }

    function selectStationIndex(index) {
      const st = data.STATIONS[index];
      if (st) { selectStation(st.id); setTimeout(function () { closeOverlay('radioWheel'); }, 220); }
    }

    // -------------------------------------------------------------------------
    // Phone
    // -------------------------------------------------------------------------
    function contactById(id) {
      return data.CONTACTS.filter(function (c) { return c.id === id; })[0] || { name: id, color: '#ff5c8a', initial: '?', role: '' };
    }

    function unreadCount() {
      return data.PHONE_THREADS.reduce(function (n, t) { return n + (t.unread || 0); }, 0);
    }

    function renderPhone() {
      if (!el.phoneScreen) return;
      const unread = unreadCount();
      if (el.phoneUnread) {
        el.phoneUnread.hidden = unread <= 0;
        el.phoneUnread.textContent = unread;
      }
      if (el.phoneClock) el.phoneClock.textContent = game && game.getSnapshot ? game.getSnapshot().clock : '22:41';
      Array.prototype.forEach.call(el.phoneTabs.querySelectorAll('button'), function (b) {
        b.classList.toggle('active', b.dataset.phoneTab === phoneTab);
      });
      if (el.phoneEyebrow) {
        el.phoneEyebrow.textContent = phoneTab === 'mission' ? 'MISSIONS / 任务' : (phoneTab === 'contacts' ? 'CONTACTS / 联系人' : 'MESSAGES / 消息');
      }
      if (phoneTab === 'messages') renderMessages();
      else if (phoneTab === 'mission') renderMissionApp();
      else renderContacts();
    }

    function renderMessages() {
      let html = '';
      if (phoneThread) {
        const thread = data.PHONE_THREADS.filter(function (t) { return t.id === phoneThread; })[0];
        const c = contactById(phoneThread);
        if (!thread) { phoneThread = null; renderMessages(); return; }
        el.phoneTitle.textContent = c.name;
        html += '<div class="thread-head"><button type="button" id="phoneBack" aria-label="返回">‹</button><div class="contact-avatar" style="--c:' + c.color + '">' + c.initial + '</div><div><strong>' + c.name + '</strong><span>' + c.role + '</span></div></div>';
        html += '<div class="thread">';
        thread.messages.forEach(function (m) {
          html += '<div class="bubble ' + (m.from === 'me' ? 'me' : 'from') + '">' + escapeHtml(m.text) + '<time>' + m.time + '</time></div>';
        });
        html += '</div><div class="thread-foot">消息已读 · 回复功能在下一话开放</div>';
      } else {
        el.phoneTitle.textContent = '消息';
        data.PHONE_THREADS.forEach(function (thread) {
          const c = contactById(thread.id);
          const last = thread.messages[thread.messages.length - 1];
          html += '<div class="msg-contact" data-thread="' + thread.id + '">' +
            '<div class="contact-avatar" style="--c:' + c.color + '">' + c.initial + '</div>' +
            '<div class="msg-contact-main"><strong>' + c.name + '</strong><span>' + escapeHtml(last.text) + '</span></div>' +
            '<div class="msg-meta">' + last.time + (thread.unread ? '<b>' + thread.unread + '</b>' : '') + '</div></div>';
        });
        html += '<div class="thread-foot">以上均为原创虚构内容</div>';
      }
      el.phoneScreen.innerHTML = html;
      const back = $('phoneBack');
      if (back) on(back, 'click', function () { phoneThread = null; renderPhone(); });
      Array.prototype.forEach.call(el.phoneScreen.querySelectorAll('.msg-contact'), function (node) {
        on(node, 'click', function () {
          phoneThread = node.dataset.thread;
          const thread = data.PHONE_THREADS.filter(function (t) { return t.id === phoneThread; })[0];
          if (thread) thread.unread = 0;
          audio && audio.click();
          renderPhone();
        });
      });
    }

    function renderMissionApp() {
      el.phoneTitle.textContent = '任务';
      const snap = game && game.getSnapshot ? game.getSnapshot() : null;
      const mission = data.MISSION;
      const stepState = getObjectiveState(snap);
      let html = '<div class="mission-app"><div class="mission-app-card"><span class="m-num">ACT ' + mission.number + ' / ACTIVE</span><h3>' + mission.title + '</h3><div class="m-en">' + mission.en + '</div><p>' + mission.intro.line + '</p><div class="obj-list">';
      mission.steps.forEach(function (step, i) {
        const cls = stepState[i] === 'done' ? 'done' : (stepState[i] === 'active' ? 'active' : '');
        html += '<div class="' + cls + '"><i>' + (stepState[i] === 'done' ? '✓' : (i + 1)) + '</i><span>' + step.label + '</span></div>';
      });
      html += '</div></div>';
      html += '<div class="mission-app-card" style="opacity:.62"><span class="m-num">ACT ' + mission.next.number + ' / LOCKED</span><h3>' + mission.next.title + '</h3><div class="m-en">' + mission.next.en + '</div><p>' + mission.next.teaser + '</p></div>';
      html += '<div class="thread-foot">任务应用 · 由 VELVET OS 同步</div></div>';
      el.phoneScreen.innerHTML = html;
    }

    function renderContacts() {
      el.phoneTitle.textContent = '联系人';
      let html = '<div class="mission-app">';
      data.CONTACTS.forEach(function (c) {
        html += '<div class="phone-contact-card"><div class="contact-avatar" style="--c:' + c.color + '">' + c.initial + '</div><div><strong>' + c.name + '</strong><span>' + c.role + '</span></div><button type="button" data-contact="' + c.id + '">发消息</button></div>';
      });
      html += '<div class="thread-foot">部分联系人无法回拨</div></div>';
      el.phoneScreen.innerHTML = html;
      Array.prototype.forEach.call(el.phoneScreen.querySelectorAll('[data-contact]'), function (b) {
        on(b, 'click', function () {
          phoneTab = 'messages';
          phoneThread = b.dataset.contact;
          const thread = data.PHONE_THREADS.filter(function (t) { return t.id === phoneThread; })[0];
          if (thread) thread.unread = 0;
          renderPhone();
        });
      });
    }

    function getObjectiveState(snap) {
      const phase = snap ? snap.missionPhase : 'car';
      if (phase === 'car') return ['active', 'locked', 'locked'];
      if (phase === 'toMotel' || phase === 'pickup') return ['done', 'active', 'locked'];
      if (phase === 'escape') return ['done', 'done', 'active'];
      if (phase === 'done' || phase === 'free') return ['done', 'done', 'done'];
      return ['active', 'locked', 'locked'];
    }

    function escapeHtml(s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    // -------------------------------------------------------------------------
    // Weapon wheel
    // -------------------------------------------------------------------------
    function renderWeapons() {
      if (!el.weaponGrid) return;
      const snap = game && game.getSnapshot ? game.getSnapshot() : null;
      const current = snap ? snap.weaponId : 'pistol';
      el.weaponGrid.innerHTML = '';
      data.WEAPONS.forEach(function (w) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'weapon-card-ui' + (w.id === current ? ' active' : '');
        b.dataset.weapon = w.id;
        b.innerHTML = '<span class="w-key">' + w.key + '</span><span class="w-icon">' + w.icon + '</span><strong>' + w.name + '</strong><small>' + (w.ammo == null ? '无限' : (snap && snap.weaponId === w.id && snap.weaponAmmo != null ? snap.weaponAmmo : w.ammo) + ' 发') + '</small>';
        b.addEventListener('click', function () {
          audio && audio.click();
          if (game) game.selectWeapon(w.id);
          renderWeapons();
          setTimeout(function () { closeOverlay('weaponOverlay'); }, 180);
        });
        el.weaponGrid.appendChild(b);
      });
    }

    // -------------------------------------------------------------------------
    // Overlay stack
    // -------------------------------------------------------------------------
    function overlayEl(id) {
      return { radioWheel: el.radioWheel, phoneOverlay: el.phoneOverlay, mapOverlay: el.mapOverlay, weaponOverlay: el.weaponOverlay, pauseOverlay: el.pauseOverlay, aboutOverlay: el.aboutOverlay }[id];
    }

    function openOverlay(id, options) {
      options = options || {};
      const node = overlayEl(id);
      if (!node) return;
      if (overlayStack.indexOf(id) === -1) overlayStack.push(id);
      node.hidden = false;
      document.body.classList.add('overlay-open');
      if (id === 'radioWheel') { refreshRadio(); }
      if (id === 'phoneOverlay') { phoneTab = options.tab || phoneTab; phoneThread = null; renderPhone(); }
      if (id === 'weaponOverlay') renderWeapons();
      if (id === 'mapOverlay') { updateMap(); drawMap(true); }
      if (id === 'pauseOverlay') fillPauseStats();
      if (game && !options.silent) callGame('overlayOpened', id);
      if (options.focus !== false) {
        const focusable = node.querySelector('button');
        if (focusable) setTimeout(function () { focusable.focus({ preventScroll: true }); }, 40);
      }
    }

    function closeOverlay(id) {
      const target = id || overlayStack[overlayStack.length - 1];
      if (!target) return;
      const node = overlayEl(target);
      if (node) node.hidden = true;
      overlayStack = overlayStack.filter(function (x) { return x !== target; });
      if (!overlayStack.length) document.body.classList.remove('overlay-open');
      callGame('overlayClosed', target);
    }

    function closeTop() {
      if (!overlayStack.length) return false;
      closeOverlay(overlayStack[overlayStack.length - 1]);
      return true;
    }

    function closeAll(options) {
      overlayStack.forEach(function (id) {
        const node = overlayEl(id);
        if (node) node.hidden = true;
      });
      overlayStack = [];
      document.body.classList.remove('overlay-open');
      if (!(options && options.silent)) callGame('overlayClosed', 'all');
    }

    function isOverlayOpen() { return overlayStack.length > 0; }
    function topOverlay() { return overlayStack[overlayStack.length - 1] || null; }

    function fillPauseStats() {
      const snap = game && game.getSnapshot ? game.getSnapshot() : null;
      if (!snap) return;
      if (el.pauseMission) el.pauseMission.textContent = snap.missionActive ? data.MISSION.title : '自由驾驶';
      if (el.pauseDistrict) el.pauseDistrict.textContent = snap.district.name;
      if (el.pauseWanted) el.pauseWanted.textContent = snap.wanted > 0 ? '★'.repeat(snap.wanted) : '无';
      if (el.pauseRadio) el.pauseRadio.textContent = snap.radio.name;
      if (el.pauseCash) el.pauseCash.textContent = '$' + sim.formatMoney(snap.cash);
      if (el.pauseTime) el.pauseTime.textContent = sim.formatDuration(snap.playTime);
    }

    // -------------------------------------------------------------------------
    // HUD
    // -------------------------------------------------------------------------
    function updateHUD(snap) {
      if (!snap) return;
      const hp = Math.max(0, Math.min(1, snap.health / 100));
      const ar = Math.max(0, Math.min(1, snap.armor / 100));
      if (el.healthFill) el.healthFill.style.width = (hp * 100) + '%';
      if (el.armorFill) el.armorFill.style.width = (ar * 100) + '%';
      if (el.cash) el.cash.textContent = sim.formatMoney(snap.cash);
      if (el.wantedStars) {
        Array.prototype.forEach.call(el.wantedStars.children, function (star, i) {
          star.classList.toggle('on', i < snap.wanted);
        });
      }
      if (el.wanted) el.wanted.classList.toggle('has-wanted', snap.wanted > 0);
      if (el.districtName) el.districtName.textContent = snap.district.name + (snap.district.id === 'beach' ? '' : ' DISTRICT');
      if (el.minimapDistrict) el.minimapDistrict.textContent = snap.district.name;
      if (el.weather) el.weather.textContent = (rainEnabled ? '小雨' : '阴云') + ' · ' + snap.clock;
      if (el.weatherIcon) el.weatherIcon.textContent = rainEnabled ? '☂' : '☁';
      if (el.objectiveText) el.objectiveText.textContent = snap.objective || '自由驾驶';
      if (el.objectiveKicker) el.objectiveKicker.textContent = snap.missionPhase === 'free' ? 'FREE ROAM' : 'CURRENT OBJECTIVE';
      if (el.objectiveProgress) el.objectiveProgress.style.width = (snap.missionActive ? Math.max(0, Math.min(1, snap.objectiveProgress)) * 100 : 0) + '%';
      if (el.missionStep) el.missionStep.textContent = snap.missionActive ? (snap.stepIndex + 1) + ' / 03' : 'FREE';
      if (el.missionTicker) el.missionTicker.classList.toggle('is-free', !snap.missionActive);
      if (el.speedValue) el.speedValue.textContent = sim.pad3(snap.speed * (snap.inCar ? 1 : 0.55));
      if (el.speedFill) el.speedFill.style.width = Math.min(100, (snap.speed / 430) * 100) + '%';
      if (el.gearValue) el.gearValue.textContent = snap.inCar ? (snap.forwardSpeed < -5 ? 'R' : 'D') : 'W';
      if (el.vehicleName) el.vehicleName.textContent = !snap.inCar ? 'ON FOOT' : snap.surge ? '出弯加速' :
        snap.slide >= .32 ? '松手刹 · 回正给油' : snap.slide ? '漂移蓄能 '+Math.floor(snap.slide*100)+'%' : 'PEGASO GT';
      if (el.weaponName) el.weaponName.textContent = snap.weapon.name;
      if (el.weaponIcon) el.weaponIcon.textContent = snap.weapon.icon;
      if (el.weaponAmmo) el.weaponAmmo.textContent = snap.weapon.ammo == null ? '∞' : snap.weapon.ammo;
      if (el.radioFreq) el.radioFreq.textContent = snap.radio.freq;
      if (el.radioName) el.radioName.textContent = snap.radio.name;
      if (el.radioChip) el.radioChip.classList.toggle('muted', snap.radio.id === 'off');
      if (el.phoneClock) el.phoneClock.textContent = snap.clock;
      if (el.minimap) {
        world.drawMinimap(el.minimap, {
          player: snap.player, route: snap.route, marker: snap.marker, cops: snap.cops
        }, now());
      }
      const mapState = { player: snap.player, route: snap.route, marker: snap.marker, cops: snap.cops };
      // Big map animates at low frequency when visible, without stealing many frames.
      if (el.mapOverlay && !el.mapOverlay.hidden && now() - lastMapDraw > 220) {
        world.drawBigMap(el.bigMap, mapState, now());
        lastMapDraw = now();
      }
      if (el.pauseOverlay && !el.pauseOverlay.hidden) fillPauseStats();
    }

    function updatePrompt(prompt) {
      if (!el.interactPrompt) return;
      if (prompt && prompt.show) {
        el.promptKey.textContent = prompt.key || 'E';
        el.promptText.textContent = prompt.text || '互动';
        if (el.touchActionLabel) el.touchActionLabel.textContent = prompt.text || '互动';
        el.interactPrompt.classList.add('show');
      } else {
        if (el.touchActionLabel) el.touchActionLabel.textContent = '互动';
        el.interactPrompt.classList.remove('show');
      }
    }

    function say(who, text, dur) {
      if (!text) return;
      subQueue.push({ who: who, text: text, dur: dur || 3200 });
      if (!subActive) nextSubtitle();
    }

    function sayLines(lines) {
      (lines || []).forEach(function (line) { say(line.who, line.text, line.dur); });
    }

    function nextSubtitle() {
      if (!subQueue.length) {
        subActive = false;
        if (el.subtitle) el.subtitle.classList.remove('show');
        return;
      }
      const item = subQueue.shift();
      subActive = true;
      if (el.subtitleWho) el.subtitleWho.textContent = item.who || '';
      if (el.subtitleText) el.subtitleText.textContent = item.text || '';
      if (el.subtitle) el.subtitle.classList.add('show');
      if (subTimer) clearTimeout(subTimer);
      subTimer = setTimeout(function () {
        if (el.subtitle) el.subtitle.classList.remove('show');
        subTimer = setTimeout(function () {
          subActive = false;
          nextSubtitle();
        }, 180);
      }, item.dur);
    }

    function clearSubtitle() {
      subQueue = [];
      subActive = false;
      if (subTimer) { clearTimeout(subTimer); subTimer = null; }
      if (el.subtitle) el.subtitle.classList.remove('show');
    }

    function toast(text, options) {
      if (!el.toasts || !text) return;
      options = options || {};
      const node = document.createElement('div');
      node.className = 'toast';
      node.innerHTML = '<i style="background:' + (options.color || (options.icon === 'radio' ? 'var(--pink)' : 'var(--teal)')) + '"></i><span>' + escapeHtml(text) + '</span>';
      el.toasts.appendChild(node);
      while (el.toasts.children.length > 3) el.toasts.removeChild(el.toasts.firstChild);
      setTimeout(function () {
        node.classList.add('leaving');
        setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 320);
      }, options.duration || 4600);
    }

    function clearToasts() {
      if (el.toasts) el.toasts.innerHTML = '';
    }

    function showArea(district) {
      if (!el.areaBanner) return;
      // Never stack the district card under an active mission title.
      if (el.missionBanner && el.missionBanner.classList.contains('show')) return;
      el.areaName.textContent = district.name;
      el.areaCn.textContent = district.cn + (district.id === 'beach' ? '' : ' · 科斯塔维拉');
      el.areaBanner.classList.add('show');
      if (areaTimer) clearTimeout(areaTimer);
      areaTimer = setTimeout(function () { el.areaBanner.classList.remove('show'); }, 3200);
    }

    function showMissionBanner(kicker, title, en, duration) {
      if (!el.missionBanner) return;
      el.bannerKicker.textContent = kicker || 'ACTIVE JOB';
      el.bannerTitle.textContent = title || '潮汐线';
      el.bannerEn.textContent = en || 'TIDAL LINE';
      el.missionBanner.classList.add('show');
      if (bannerTimer) clearTimeout(bannerTimer);
      bannerTimer = setTimeout(function () { el.missionBanner.classList.remove('show'); }, duration || 4200);
    }

    function showHUD() {
      if (el.hud) { el.hud.classList.add('show'); el.hud.setAttribute('aria-hidden', 'false'); }
      document.body.classList.add('hud-on');
    }

    function hideHUD() {
      if (el.hud) { el.hud.classList.remove('show'); el.hud.setAttribute('aria-hidden', 'true'); }
      document.body.classList.remove('hud-on');
      updatePrompt(null);
    }

    function flashCash(delta) {
      if (!el.cashDelta || !delta) return;
      el.cashDelta.textContent = (delta > 0 ? '+' : '') + sim.formatMoney(delta);
      el.cashDelta.classList.add('show');
      setTimeout(function () { el.cashDelta.classList.remove('show'); }, 1800);
    }

    function setTouchMode(on) {
      touchMode = !!on;
      document.body.classList.toggle('touch-mode', touchMode);
      if (el.toggleTouch) el.toggleTouch.classList.toggle('on', touchMode);
      if (el.touchControls) el.touchControls.setAttribute('aria-hidden', !touchMode);
    }

    // -------------------------------------------------------------------------
    // Map
    // -------------------------------------------------------------------------
    function updateMap() {
      const snap = game && game.getSnapshot ? game.getSnapshot() : null;
      if (!snap) return;
      el.mapMissionTitle.textContent = snap.missionActive ? data.MISSION.title : '自由驾驶';
      el.mapMissionSub.textContent = snap.missionActive
        ? (snap.missionPhase === 'escape' ? '沿着金色路线抵达海盐车库。警力已介入，保持速度。' : snap.objective)
        : '城市已开放。电台、手机与地图仍可使用，第二话即将到来。';
      if (el.mapFromLabel) el.mapFromLabel.textContent = snap.missionActive && snap.missionPhase === 'escape' ? '潮汐旅馆' : '当前位置';
      if (el.mapToLabel) el.mapToLabel.textContent = snap.missionActive ? (snap.missionPhase === 'escape' ? '海盐车库' : '潮汐旅馆') : '自由驾驶';
      el.mapProgress.style.width = (snap.objectiveProgress * 100) + '%';
    }

    function drawMap(force) {
      if (!el.mapOverlay || el.mapOverlay.hidden) return;
      if (!force && now() - lastMapDraw < 220) return;
      const snap = game && game.getSnapshot ? game.getSnapshot() : null;
      if (!snap) return;
      world.drawBigMap(el.bigMap, { player: snap.player, route: snap.route, marker: snap.marker, cops: snap.cops }, now());
      lastMapDraw = now();
    }

    // -------------------------------------------------------------------------
    // Boot / cinematic / results
    // -------------------------------------------------------------------------
    function showBoot() {
      closeAll({ silent: true });
      clearSubtitle();
      clearToasts();
      hideHUD();
      if (el.boot) { el.boot.hidden = false; el.boot.classList.remove('is-hidden'); }
      if (el.cinematic) { el.cinematic.classList.remove('show'); el.cinematic.hidden = true; }
      if (el.missionOverlay) el.missionOverlay.hidden = true;
      if (el.wastedOverlay) el.wastedOverlay.hidden = true;
      document.body.classList.remove('overlay-open');
      document.body.classList.add('at-title');
    }

    function hideBoot() {
      if (!el.boot) return;
      el.boot.classList.add('is-hidden');
      document.body.classList.remove('at-title');
      setTimeout(function () { if (el.boot) el.boot.hidden = true; }, 850);
    }

    function showCinematic() {
      if (!el.cinematic) return;
      clearToasts();
      el.cinematic.hidden = false;
      el.cinematic.classList.add('show');
      el.cinematic.setAttribute('aria-hidden', 'false');
      if (el.cinProgress) el.cinProgress.style.width = '0%';
    }

    function hideCinematic() {
      if (!el.cinematic) return;
      el.cinematic.classList.remove('show');
      el.cinematic.setAttribute('aria-hidden', 'true');
      setTimeout(function () { if (el.cinematic) el.cinematic.hidden = true; }, 350);
    }

    function setCinematicProgress(p) {
      if (el.cinProgress) el.cinProgress.style.width = Math.max(0, Math.min(1, p)) * 100 + '%';
    }

    function showMissionComplete(stats) {
      closeAll({ silent: true });
      clearToasts();
      hideHUD();
      if (el.missionOverlay) el.missionOverlay.hidden = false;
      document.body.classList.add('overlay-open');
      if (el.resultSub) el.resultSub.textContent = stats.sub || '你接到了索尔，也接到了不该属于你们的账本。';
      if (el.resultTime) el.resultTime.textContent = sim.formatDuration(stats.time);
      if (el.resultWanted) el.resultWanted.textContent = stats.maxWanted > 0 ? '★'.repeat(stats.maxWanted) : '无';
      if (el.resultReward) el.resultReward.textContent = '$' + sim.formatMoney(stats.reward);
      if (el.resultAccuracy) el.resultAccuracy.textContent = stats.shots ? Math.round(stats.hits / stats.shots * 100) + '%' : '—';
      const rating = stats.rating == null ? 3 : stats.rating;
      if (el.resultStars) {
        Array.prototype.forEach.call(el.resultStars.children, function (star, i) {
          star.classList.toggle('on', i < rating);
        });
      }
    }

    function hideMissionComplete() {
      if (el.missionOverlay) el.missionOverlay.hidden = true;
      document.body.classList.remove('overlay-open');
    }

    function showWasted(title, sub) {
      closeAll({ silent: true });
      clearToasts();
      hideHUD();
      if (el.wastedOverlay) el.wastedOverlay.hidden = false;
      document.body.classList.add('overlay-open');
      if (el.wastedTitle) {
        el.wastedTitle.textContent = title || 'WASTED';
        el.wastedTitle.classList.toggle('busted', title === 'BUSTED');
      }
      if (el.wastedSub) el.wastedSub.textContent = sub || '科斯塔维拉从不缺故事，只是你的这一页写短了。';
    }

    function hideWasted() {
      if (el.wastedOverlay) el.wastedOverlay.hidden = true;
      document.body.classList.remove('overlay-open');
    }

    function fadeTo(fn, hold) {
      if (!el.fade) { if (fn) fn(); return; }
      el.fade.classList.add('show');
      setTimeout(function () {
        if (fn) fn();
        setTimeout(function () { el.fade.classList.remove('show'); }, hold || 200);
      }, 560);
    }

    function tick(dt, time) {
      if (el.mapOverlay && !el.mapOverlay.hidden) drawMap(false);
      if (touchMode) updateTouchPrompt();
    }

    function updateTouchPrompt() {
      // The game supplies prompt changes through updatePrompt; this keeps the
      // touch action button in sync with the same interaction state.
      if (!el.interactPrompt) return;
      const shown = el.interactPrompt.classList.contains('show');
      const b = $('touchInteract');
      if (b) b.classList.toggle('pressed', shown);
    }

    // -------------------------------------------------------------------------
    // Wiring
    // -------------------------------------------------------------------------
    function bindStaticEvents() {
      on(el.btnStart, 'click', function () {
        audio && audio.ensure();
        audio && audio.click();
        callGame('startStory');
      });
      on(el.btnAbout, 'click', function () { audio && audio.click(); openOverlay('aboutOverlay'); });
      on(el.skipCinematic, 'click', function () { audio && audio.click(); callGame('skipCinematic'); });
      on(el.radioChip, 'click', function () { if (game && game.canOpenUI && game.canOpenUI()) openOverlay('radioWheel'); });
      on(el.weaponChip, 'click', function () { if (game && game.canOpenUI && game.canOpenUI()) openOverlay('weaponOverlay'); });
      on(el.mapPhoneBtn, 'click', function () {
        closeOverlay('mapOverlay');
        openOverlay('phoneOverlay', { tab: 'messages' });
      });
      on(el.btnFreeRoam, 'click', function () { audio && audio.click(); hideMissionComplete(); callGame('continueFreeRoam'); });
      on(el.btnRestart, 'click', function () { audio && audio.click(); hideMissionComplete(); callGame('restartMission'); });
      on(el.btnRetry, 'click', function () { audio && audio.click(); hideWasted(); callGame('restartMission'); });
      on(el.btnWastedTitle, 'click', function () { hideWasted(); callGame('backToTitle'); });

      Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (b) {
        on(b, 'click', function () { audio && audio.click(); closeOverlay(b.dataset.close); });
      });

      on(el.phoneTabs, 'click', function (e) {
        const b = e.target.closest('button[data-phone-tab]');
        if (!b) return;
        phoneTab = b.dataset.phoneTab;
        phoneThread = null;
        audio && audio.click();
        renderPhone();
      });

      on(el.pauseOverlay, 'click', function (e) {
        const b = e.target.closest('button[data-ui]');
        if (!b) return;
        const action = b.dataset.ui;
        audio && audio.click();
        if (action === 'resume') closeOverlay('pauseOverlay');
        else if (action === 'map') { closeOverlay('pauseOverlay'); openOverlay('mapOverlay'); }
        else if (action === 'phone') { closeOverlay('pauseOverlay'); openOverlay('phoneOverlay', { tab: 'messages' }); }
        else if (action === 'radio') { closeOverlay('pauseOverlay'); openOverlay('radioWheel'); }
        else if (action === 'about') openOverlay('aboutOverlay');
        else if (action === 'title') callGame('backToTitle');
      });

      on(el.toggleMusic, 'click', function () {
        const muted = audio ? audio.toggleMute() : false;
        el.toggleMusic.classList.toggle('on', !muted);
        toast(muted ? '电台已静音。' : '电台已恢复。');
      });
      on(el.toggleRain, 'click', function () {
        rainEnabled = !rainEnabled;
        el.toggleRain.classList.toggle('on', rainEnabled);
        callGame('setRain', rainEnabled);
        toast(rainEnabled ? '雨又下起来了。' : '雨暂时停了。');
      });
      on(el.toggleTouch, 'click', function () {
        if (touchMode && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
          toast('触屏设备上需要保留触控按键。', { color: 'var(--gold)' });
          return;
        }
        setTouchMode(!touchMode);
      });
      on($('touchPause'), 'click', function () { if (game && game.canOpenUI && game.canOpenUI()) openOverlay('pauseOverlay'); });
      on($('touchRadio'), 'click', function () { if (game && game.canOpenUI && game.canOpenUI()) openOverlay('radioWheel'); });
      on($('touchPhone'), 'click', function () { if (game && game.canOpenUI && game.canOpenUI()) openOverlay('phoneOverlay', { tab: 'messages' }); });
      on($('touchMap'), 'click', function () { if (game && game.canOpenUI && game.canOpenUI()) openOverlay('mapOverlay'); });

      window.addEventListener('resize', function () { if (el.mapOverlay && !el.mapOverlay.hidden) drawMap(true); });
    }

    buildRadioWheel();
    bindStaticEvents();
    renderPhone();

    setTouchMode(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

    return {
      el: el,
      bindGame: bindGame,
      updateHUD: updateHUD,
      updatePrompt: updatePrompt,
      say: say,
      sayLines: sayLines,
      clearSubtitle: clearSubtitle,
      toast: toast,
      flashCash: flashCash,
      showArea: showArea,
      showMissionBanner: showMissionBanner,
      showHUD: showHUD,
      hideHUD: hideHUD,
      showBoot: showBoot,
      hideBoot: hideBoot,
      showCinematic: showCinematic,
      hideCinematic: hideCinematic,
      setCinematicProgress: setCinematicProgress,
      showMissionComplete: showMissionComplete,
      hideMissionComplete: hideMissionComplete,
      showWasted: showWasted,
      hideWasted: hideWasted,
      clearToasts: clearToasts,
      fadeTo: fadeTo,
      openOverlay: openOverlay,
      closeOverlay: closeOverlay,
      closeTop: closeTop,
      closeAll: closeAll,
      isOverlayOpen: isOverlayOpen,
      topOverlay: topOverlay,
      selectStation: selectStation,
      selectStationIndex: selectStationIndex,
      refreshRadio: refreshRadio,
      renderPhone: renderPhone,
      renderWeapons: renderWeapons,
      setTouchMode: setTouchMode,
      isTouchMode: function () { return touchMode; },
      tick: tick
    };
  }

  NV.ui = { createUI: createUI };
})(window);
