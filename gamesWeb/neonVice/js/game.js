/* NEON VICE — game state, driving, mission flow and cinematic prologue.
 * Original crime-saga concept; no GTA6 assets or story material.
 */
(function (root) {
  'use strict';
  const NV = root.NV = root.NV || {};
  const TAU = Math.PI * 2;

  function createGame(opts) {
    const sim = opts.sim;
    const world = opts.world;
    const data = opts.data;
    const audio = opts.audio;
    const ui = opts.ui;

    const canvas = document.getElementById('world');
    const ctx = canvas.getContext('2d');
    const keys = Object.create(null);
    const touch = { gas: false, brake: false, handbrake: false, firing: false, stickX: 0, stickY: 0, active: false };
    const mouse = { x: 0, y: 0, active: false };
    let W = 1, H = 1, dpr = 1;
    let hudAccumulator = 0;
    let touchBound = false;
    let stickPointer = null;

    const state = {
      mode: 'attract',
      savedMode: null,
      overlayDepth: 0,
      time: 0,
      playTime: 0,
      missionTime: 0,
      clock: 22 * 60 + 41,
      player: {
        x: world.LOCATIONS.player.x, y: world.LOCATIONS.player.y, angle: 0, aim: 0,
        health: 100, speed: 0, walk: 0, moving: false, radius: 14, damageCooldown: 0
      },
      car: null,
      inCar: false,
      traffic: [],
      cops: [],
      peds: [],
      bullets: [],
      particles: [],
      sol: null,
      phase: 'car',
      missionActive: true,
      route: null,
      marker: null,
      routeStartDist: 1,
      wanted: 0,
      maxWanted: 0,
      cash: 1240,
      armor: 50,
      weaponId: 'pistol',
      ammo: { pistol: 48, smg: 120, shotgun: 18 },
      cooldown: 0,
      firing: false,
      shots: 0,
      hits: 0,
      radioId: 'nova',
      rain: true,
      rainDrops: [],
      camera: { x: 2500, y: 1700, zoom: 0.65, fromX: 0, fromY: 0, fromZoom: 0, shake: 0 },
      cinematic: { t: 0, dur: 6.4, from: null },
      district: null,
      lastDistrict: null,
      prompt: null,
      dialogue: { nearMotel: false, wanted: false, nearGarage: false },
      timers: [],
      cutscene: 0,
      copSpawnTimer: 0,
      wantedDecay: 0,
      bustTimer: 0,
      damageFlash: 0,
      wantedFlash: 0,
      hitCooldown: 0,
      smokeCooldown: 0,
      busy: false
    };

    // -------------------------------------------------------------------------
    // Small helpers
    // -------------------------------------------------------------------------
    function clamp(v, a, b) { return sim.clamp(v, a, b); }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
    function distance(a, b) { return dist(a.x, a.y, b.x, b.y); }
    function dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }
    function activePos() { return state.inCar ? state.car : state.player; }
    function baseZoom() {
      if (W < 620) return 0.79;
      if (W < 980) return 0.86;
      return clamp(H / 950, 0.86, 1.0);
    }
    function radioStation() {
      return data.STATIONS.filter(function (s) { return s.id === state.radioId; })[0] || data.STATIONS[0];
    }
    function weapon() {
      return data.WEAPONS.filter(function (w) { return w.id === state.weaponId; })[0] || data.WEAPONS[1];
    }
    function objectiveText() {
      if (state.phase === 'car') return data.MISSION.objectives.enterCar;
      if (state.phase === 'toMotel') return data.MISSION.objectives.toMotel;
      if (state.phase === 'pickup') return data.MISSION.objectives.pickup;
      if (state.phase === 'escape') return data.MISSION.objectives.escape;
      if (state.phase === 'free') return data.MISSION.objectives.free;
      return data.MISSION.objectives.free;
    }
    function stepIndex() {
      if (state.phase === 'car') return 0;
      if (state.phase === 'toMotel' || state.phase === 'pickup') return 1;
      if (state.phase === 'escape') return 2;
      return 2;
    }
    function currentDistrict() {
      const p = activePos();
      return world.districtAt(p.x, p.y);
    }
    function isMissionPhase(p) { return state.phase === p; }
    function markPoint(loc, icon) {
      return { x: loc.x, y: loc.y, radius: loc.radius || 110, icon: icon || '◆' };
    }
    function clearInput() {
      for (const k in keys) delete keys[k];
      state.firing = false;
      touch.firing = false;
      touch.gas = false;
      touch.brake = false;
      touch.handbrake = false;
      touch.stickX = 0;
      touch.stickY = 0;
      if (stickPointer != null) { stickPointer = null; resetStickVisual(); }
    }
    function nowMs() { return state.time * 1000; }

    // -------------------------------------------------------------------------
    // Scene reset
    // -------------------------------------------------------------------------
    function resetScene() {
      state.car = sim.createCar({
        x: world.LOCATIONS.car.x, y: world.LOCATIONS.car.y, angle: world.LOCATIONS.car.angle,
        color: '#1f2834', name: 'PEGASO GT', kind: 'player', health: 100,
        spec: { maxSpeed: 430, accel: 276, brake: 620, turnRate: 2.45, grip: 7.8 }
      });
      state.player.x = world.LOCATIONS.player.x;
      state.player.y = world.LOCATIONS.player.y;
      state.player.angle = 0;
      state.player.aim = 0;
      state.player.health = 100;
      state.player.speed = 0;
      state.player.walk = 0;
      state.player.moving = false;
      state.inCar = false;
      state.phase = 'car';
      state.missionActive = true;
      state.route = null;
      state.marker = { x: state.car.x, y: state.car.y, radius: 105, icon: 'E' };
      state.routeStartDist = 1;
      state.wanted = 0;
      state.maxWanted = 0;
      state.cash = 1240;
      state.armor = 50;
      state.weaponId = 'pistol';
      state.ammo = { pistol: 48, smg: 120, shotgun: 18 };
      state.cooldown = 0;
      state.shots = 0;
      state.hits = 0;
      state.playTime = 0;
      state.missionTime = 0;
      state.clock = 22 * 60 + 41;
      state.traffic = [];
      state.cops = [];
      state.peds = [];
      state.bullets = [];
      state.particles = [];
      state.sol = null;
      state.dialogue = { nearMotel: false, wanted: false, nearGarage: false };
      state.timers = [];
      state.cutscene = 0;
      state.copSpawnTimer = 0;
      state.wantedDecay = 0;
      state.bustTimer = 0;
      state.damageFlash = 0;
      state.wantedFlash = 0;
      state.hitCooldown = 0;
      state.smokeCooldown = 0;
      state.district = world.districtAt(state.player.x, state.player.y);
      state.lastDistrict = null;
      state.radioId = 'nova';
      spawnTraffic(24);
      spawnPeds(18);
      refreshHud();
    }

    function randomCarColor() {
      return pick(['#7d8288', '#8c5960', '#c6b79c', '#536d7d', '#756b91', '#b0b8b3', '#9c6b4f', '#3f4958', '#8e9e92']);
    }

    function spawnTraffic(n) {
      for (let i = 0; i < n; i++) {
        const vertical = Math.random() < 0.5;
        const dir = Math.random() < 0.5 ? 1 : -1;
        let x, y, angle;
        if (vertical) {
          const road = pick(world.V_ROADS);
          x = road + dir * 30;
          y = rnd(80, world.WORLD.h - 80);
          angle = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          const road = pick(world.H_ROADS);
          y = road - dir * 30;
          x = rnd(80, world.WORLD.w - 80);
          angle = dir > 0 ? 0 : Math.PI;
        }
        if (dist(x, y, state.car.x, state.car.y) < 240) { i--; continue; }
        state.traffic.push({
          x, y, angle, kind: 'traffic', color: randomCarColor(),
          speed: rnd(80, 150), cruise: rnd(80, 150), vertical, dir,
          wrecked: false, wreckTimer: 0, health: 26, radius: 20, honk: 0
        });
      }
    }

    function spawnPeds(n) {
      for (let i = 0; i < n; i++) {
        let x, y, attempts = 0;
        do {
          if (Math.random() < 0.22) {
            x = rnd(world.BEACH_X + 50, world.WATER_X - 40);
            y = rnd(80, world.WORLD.h - 80);
          } else {
            const block = pick(world.BLOCKS);
            const side = Math.floor(Math.random() * 4);
            if (side === 0) { x = rnd(block.x + 12, block.x + block.w - 12); y = block.y + 10; }
            else if (side === 1) { x = block.x + block.w - 10; y = rnd(block.y + 12, block.y + block.h - 12); }
            else if (side === 2) { x = rnd(block.x + 12, block.x + block.w - 12); y = block.y + block.h - 10; }
            else { x = block.x + 10; y = rnd(block.y + 12, block.y + block.h - 12); }
          }
          attempts++;
        } while (attempts < 8 && insideBuilding(x, y, 18));
        state.peds.push({
          x, y, angle: rnd(0, TAU), speed: rnd(16, 32), color: pick(['#596779', '#7b5a57', '#5d6e61', '#8c8368', '#4a5365']),
          skin: pick(['#c99072', '#a57154', '#e0b18c', '#7f5745']), moving: true, walk: rnd(0, TAU),
          pause: rnd(0, 5), flee: 0
        });
      }
    }

    function insideBuilding(x, y, pad) {
      for (let i = 0; i < world.BUILDINGS.length; i++) {
        const b = world.BUILDINGS[i];
        if (x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad) return b;
      }
      return null;
    }

    function insideAnyBuilding(x, y, pad) {
      return !!insideBuilding(x, y, pad == null ? 0 : pad);
    }

    // -------------------------------------------------------------------------
    // Camera
    // -------------------------------------------------------------------------
    function attractCameraTarget() {
      const t = state.time;
      return {
        x: 2450 + Math.sin(t * 0.045) * 780 + Math.sin(t * 0.017) * 260,
        y: 1700 + Math.cos(t * 0.036) * 520,
        zoom: W < 620 ? 0.68 : 0.62
      };
    }

    function clampCamera(cam) {
      const halfW = W / 2 / cam.zoom;
      const halfH = H / 2 / cam.zoom;
      cam.x = world.WORLD.w > halfW * 2 ? clamp(cam.x, halfW, world.WORLD.w - halfW) : world.WORLD.w / 2;
      cam.y = world.WORLD.h > halfH * 2 ? clamp(cam.y, halfH, world.WORLD.h - halfH) : world.WORLD.h / 2;
    }

    function targetPlayCamera(dt) {
      const p = activePos();
      const target = { x: p.x, y: p.y, zoom: baseZoom() };
      if (state.inCar) {
        target.x += state.car.vx * 0.38;
        target.y += state.car.vy * 0.38;
        target.zoom *= 1 - clamp(state.car.speed / 430, 0, 1) * 0.075;
        if (state.cutscene > 0) target.zoom *= 1.035;
      } else {
        target.x += Math.cos(state.player.aim) * 34;
        target.y += Math.sin(state.player.aim) * 34;
        target.zoom *= 1.045;
      }
      if (state.camera.shake > 0) state.camera.shake = Math.max(0, state.camera.shake - dt * 2.7);
      return target;
    }

    function updateCamera(dt, snap) {
      const cam = state.camera;
      let target;
      if (state.mode === 'attract') {
        target = attractCameraTarget();
      } else if (state.mode === 'cinematic') {
        const p = clamp(state.cinematic.t / state.cinematic.dur, 0, 1);
        const e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        const from = state.cinematic.from || { x: cam.x, y: cam.y, zoom: cam.zoom };
        const to = { x: state.car.x + 55, y: state.car.y - 26, zoom: baseZoom() };
        cam.x = sim.lerp(from.x, to.x, e);
        cam.y = sim.lerp(from.y, to.y, e);
        cam.zoom = sim.lerp(from.zoom, to.zoom, e);
        return;
      } else {
        target = targetPlayCamera(dt);
      }
      if (snap) {
        cam.x = target.x; cam.y = target.y; cam.zoom = target.zoom;
      } else {
        const rate = state.mode === 'attract' ? 1.6 : 5.2;
        cam.x = sim.damp(cam.x, target.x, rate, dt);
        cam.y = sim.damp(cam.y, target.y, rate, dt);
        cam.zoom = sim.damp(cam.zoom, target.zoom, 3.2, dt);
      }
      clampCamera(cam);
    }

    // -------------------------------------------------------------------------
    // Snapshot for HUD
    // -------------------------------------------------------------------------
    function getSnapshot() {
      const car = state.car;
      const weaponData = weapon();
      const district = currentDistrict();
      let progress = 0;
      if (state.phase === 'toMotel' || state.phase === 'pickup') {
        progress = clamp(1 - dist(car.x, car.y, world.LOCATIONS.motel.x, world.LOCATIONS.motel.y) / state.routeStartDist, 0, .96);
      } else if (state.phase === 'escape') {
        progress = clamp(1 - dist(car.x, car.y, world.LOCATIONS.garage.x, world.LOCATIONS.garage.y) / Math.max(1, state.routeStartDist), 0, .98);
      } else if (state.phase === 'free') progress = 1;
      else progress = 0.04;
      const health = state.inCar ? (car ? car.health : 0) : state.player.health;
      const speed = state.inCar ? (car ? car.speed : 0) : Math.abs(state.player.speed);
      return {
        mode: state.mode,
        phase: state.phase,
        health: health,
        armor: state.armor,
        cash: state.cash,
        wanted: state.wanted,
        speed: speed,
        slide: state.inCar && car ? car.charge : 0,
      surge: state.inCar && car ? car.surge : 0,
      forwardSpeed: state.inCar && car ? car.forwardSpeed : state.player.speed,
        inCar: state.inCar,
        weapon: { id: weaponData.id, name: weaponData.name, icon: weaponData.icon, ammo: weaponData.ammo == null ? null : state.ammo[weaponData.id] },
        weaponId: weaponData.id,
        weaponAmmo: weaponData.ammo == null ? null : state.ammo[weaponData.id],
        radio: radioStation(),
        clock: sim.formatClock(state.clock),
        district: district,
        objective: objectiveText(),
        objectiveProgress: progress,
        missionActive: state.missionActive,
        missionPhase: state.phase,
        stepIndex: stepIndex(),
        route: state.route,
        marker: state.marker,
        cops: state.cops,
        player: { x: activePos().x, y: activePos().y, angle: state.inCar ? state.car.angle : state.player.aim },
        playTime: state.playTime,
        shots: state.shots,
        hits: state.hits
      };
    }

    function refreshHud() {
      if (state.mode === 'play' || state.mode === 'free' || state.mode === 'paused') {
        ui.updateHUD(getSnapshot());
      }
    }

    // -------------------------------------------------------------------------
    // Story / mode changes
    // -------------------------------------------------------------------------
    function resetOverlayDepth() {
      state.overlayDepth = 0;
      state.savedMode = null;
      document.body.classList.remove('overlay-open');
    }

    function startStory() {
      audio.ensure();
      audio.setStation(state.radioId);
      ui.closeAll({ silent: true });
      ui.hideBoot();
      ui.hideMissionComplete();
      ui.hideWasted();
      ui.clearSubtitle();
      resetOverlayDepth();
      resetScene();
      state.mode = 'cinematic';
      state.cinematic.t = 0;
      state.cinematic.from = { x: state.camera.x, y: state.camera.y, zoom: state.camera.zoom };
      ui.hideHUD();
      ui.showCinematic();
      ui.setCinematicProgress(0);
    }

    function skipCinematic() {
      if (state.mode === 'cinematic') beginPlay();
    }

    function beginPlay() {
      state.mode = 'play';
      state.missionTime = 0;
      state.playTime = 0;
      state.clock = 22 * 60 + 41;
      state.lastDistrict = currentDistrict();
      ui.hideCinematic();
      ui.showHUD();
      ui.refreshRadio();
      ui.showMissionBanner('第一话 / ACT 01', data.MISSION.title, data.MISSION.en, 4600);
      schedule(5.4, function () { if (state.mode === 'play') ui.showArea(currentDistrict()); });
      ui.sayLines(data.EVENT_DIALOGUE.start);
      refreshHud();
      schedule(1.4, function () { ui.toast('索尔 · 2 条新消息', { color: 'var(--pink)' }); });
      schedule(4.5, function () {
        const host = radioStation();
        if (host.id !== 'off' && host.hostLines && host.hostLines.length) {
          ui.toast(host.name + ' · ' + host.hostLines[0], { icon: 'radio' });
        }
      });
    }

    function restartMission() {
      ui.closeAll({ silent: true });
      ui.hideMissionComplete();
      ui.hideWasted();
      ui.clearSubtitle();
      resetOverlayDepth();
      resetScene();
      state.mode = 'play';
      ui.showHUD();
      ui.refreshRadio();
      ui.showMissionBanner('第一话 / RE-RUN', data.MISSION.title, data.MISSION.en, 3200);
      ui.sayLines(data.EVENT_DIALOGUE.start);
      updateCamera(0, true);
      refreshHud();
    }

    function continueFreeRoam() {
      ui.closeAll({ silent: true });
      ui.hideMissionComplete();
      ui.hideWasted();
      ui.clearSubtitle();
      resetOverlayDepth();
      state.mode = 'free';
      state.phase = 'free';
      state.missionActive = false;
      state.route = null;
      state.marker = null;
      state.cops = [];
      state.wanted = 0;
      state.wantedDecay = 0;
      ui.clearToasts();
      ui.showHUD();
      ui.sayLines(data.EVENT_DIALOGUE.free);
      ui.toast('自由驾驶已解锁 · 第二话「玻璃雨」准备中', { color: 'var(--gold)' });
      refreshHud();
    }

    function backToTitle() {
      ui.closeAll({ silent: true });
      ui.hideMissionComplete();
      ui.hideWasted();
      ui.clearSubtitle();
      resetOverlayDepth();
      resetScene();
      state.mode = 'attract';
      state.camera.x = 2450;
      state.camera.y = 1700;
      state.camera.zoom = W < 620 ? 0.68 : 0.62;
      state.camera.shake = 0;
      updateCamera(0, true);
      ui.hideHUD();
      ui.showBoot();
      audio.setStation('nova');
    }

    // -------------------------------------------------------------------------
    // Input
    // -------------------------------------------------------------------------
    function onKeyDown(e) {
      const k = e.key;
      const lk = k.length === 1 ? k.toLowerCase() : k;
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].indexOf(k) >= 0) e.preventDefault();

      // Any key counts as a user gesture for audio.
      audio.ensure();

      if (ui.isOverlayOpen()) {
        const top = ui.topOverlay();
        if (k === 'Escape') { ui.closeTop(); return; }
        if (top === 'radioWheel' && /^[1-6]$/.test(k)) { ui.selectStationIndex(Number(k) - 1); return; }
        if (top === 'radioWheel' && lk === 'r') { ui.closeOverlay('radioWheel'); return; }
        if (top === 'phoneOverlay' && lk === 'p') { ui.closeOverlay('phoneOverlay'); return; }
        if (top === 'mapOverlay' && lk === 'm') { ui.closeOverlay('mapOverlay'); return; }
        if (top === 'weaponOverlay' && k === 'Tab') { ui.closeOverlay('weaponOverlay'); return; }
        return;
      }

      if (state.mode === 'attract') {
        if (k === 'Enter' || k === ' ') startStory();
        return;
      }
      if (state.mode === 'cinematic') {
        if (k === 'Enter' || k === ' ' || k === 'Escape') skipCinematic();
        return;
      }
      if (state.mode === 'complete') {
        if (k === 'Enter') continueFreeRoam();
        return;
      }
      if (state.mode === 'dead') {
        if (k === 'Enter') restartMission();
        return;
      }
      if (state.mode !== 'play' && state.mode !== 'free') return;

      keys[lk] = true;
      if (k === 'Escape') { ui.openOverlay('pauseOverlay'); return; }
      if (lk === 'r') { ui.openOverlay('radioWheel'); return; }
      if (lk === 'p') { ui.openOverlay('phoneOverlay', { tab: 'messages' }); return; }
      if (lk === 'm') { ui.openOverlay('mapOverlay'); return; }
      if (k === 'Tab') { ui.openOverlay('weaponOverlay'); return; }
      if (lk === 'e') { interact(); return; }
      if (/^[1-4]$/.test(k)) { selectWeapon(data.WEAPONS[Number(k) - 1].id); return; }
      if (lk === 'shift') state.sprint = true;
    }

    function onKeyUp(e) {
      const k = e.key;
      const lk = k.length === 1 ? k.toLowerCase() : k;
      delete keys[lk];
      if (lk === 'shift') state.sprint = false;
    }

    function down() {
      for (let i = 0; i < arguments.length; i++) if (keys[arguments[i]]) return true;
      return false;
    }

    function onMouseMove(e) {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      mouse.active = true;
    }

    function onMouseDown(e) {
      if (e.button !== 0) return;
      audio.ensure();
      if (ui.isOverlayOpen()) return;
      if (state.mode !== 'play' && state.mode !== 'free') return;
      state.firing = true;
      mouse.active = true;
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      if (e.pointerType !== 'touch') e.preventDefault();
    }

    function onMouseUp() { state.firing = false; }

    function bindInput() {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', function () { clearInput(); });
      canvas.addEventListener('pointermove', onMouseMove);
      canvas.addEventListener('pointerdown', onMouseDown);
      window.addEventListener('pointerup', onMouseUp);
      canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      window.addEventListener('resize', resize);
      bindTouch();
    }

    function resetStickVisual() {
      const knob = document.getElementById('stickKnob');
      if (knob) knob.style.transform = 'translate(0px, 0px)';
      touch.stickX = 0; touch.stickY = 0; touch.active = false;
    }

    function bindTouch() {
      if (touchBound) return;
      touchBound = true;
      const stick = document.getElementById('stick');
      const knob = document.getElementById('stickKnob');
      if (stick) {
        stick.addEventListener('pointerdown', function (e) {
          if (state.mode !== 'play' && state.mode !== 'free') return;
          e.preventDefault();
          stickPointer = e.pointerId;
          stick.setPointerCapture(e.pointerId);
          touch.active = true;
          updateStick(e);
        });
        stick.addEventListener('pointermove', function (e) {
          if (stickPointer === e.pointerId) { e.preventDefault(); updateStick(e); }
        });
        const end = function (e) {
          if (stickPointer !== e.pointerId) return;
          stickPointer = null;
          if (knob) knob.style.transform = 'translate(0px,0px)';
          touch.active = false; touch.stickX = 0; touch.stickY = 0;
        };
        stick.addEventListener('pointerup', end);
        stick.addEventListener('pointercancel', end);
      }
      function hold(id, key) {
        const node = document.getElementById(id);
        if (!node) return;
        const on = function (e) { e.preventDefault(); touch[key] = true; node.classList.add('pressed'); };
        const off = function () { touch[key] = false; node.classList.remove('pressed'); };
        node.addEventListener('pointerdown', on);
        node.addEventListener('pointerup', off);
        node.addEventListener('pointercancel', off);
        node.addEventListener('pointerleave', off);
      }
      hold('touchGas', 'gas');
      hold('touchBrake', 'brake');
      hold('touchHandbrake', 'handbrake');
      const fire = document.getElementById('touchFire');
      if (fire) {
        fire.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          if (state.mode === 'play' || state.mode === 'free') { touch.firing = true; state.firing = true; }
        });
        fire.addEventListener('pointerup', function () { touch.firing = false; state.firing = false; });
        fire.addEventListener('pointercancel', function () { touch.firing = false; state.firing = false; });
      }
      const interactBtn = document.getElementById('touchInteract');
      if (interactBtn) interactBtn.addEventListener('click', function (e) { e.preventDefault(); interact(); });
    }

    function updateStick(e) {
      const stick = document.getElementById('stick');
      const knob = document.getElementById('stickKnob');
      if (!stick) return;
      const r = stick.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2);
      let dy = e.clientY - (r.top + r.height / 2);
      const max = r.width * 0.34;
      const len = Math.hypot(dx, dy);
      if (len > max) { dx *= max / len; dy *= max / len; }
      touch.stickX = dx / max;
      touch.stickY = dy / max;
      if (knob) knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    }

    // -------------------------------------------------------------------------
    // Resize / init
    // -------------------------------------------------------------------------
    function resize() {
      W = Math.max(1, window.innerWidth);
      H = Math.max(1, window.innerHeight);
      dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2600000 / (W * H)));
      const width = Math.max(1, Math.floor(W * dpr)), height = Math.max(1, Math.floor(H * dpr));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      NV.render.ensureRain(state, W, H);
      updateCamera(0, true);
    }

    function init() {
      resize();
      resetScene();
      state.mode = 'attract';
      state.camera.x = 2450;
      state.camera.y = 1700;
      state.camera.zoom = W < 620 ? 0.68 : 0.62;
      bindInput();
      ui.hideHUD();
      ui.showBoot();
    }

    // -------------------------------------------------------------------------
    // Public methods used by UI
    // -------------------------------------------------------------------------
    function overlayOpened(id) {
      state.overlayDepth++;
      if (state.mode === 'play' || state.mode === 'free') {
        state.savedMode = state.mode;
        state.mode = 'paused';
        clearInput();
        ui.updatePrompt(null);
        ui.updateHUD(getSnapshot());
      }
    }

    function overlayClosed(id) {
      state.overlayDepth = Math.max(0, state.overlayDepth - 1);
      if (state.overlayDepth === 0 && state.mode === 'paused' && state.savedMode) {
        state.mode = state.savedMode;
        state.savedMode = null;
        state.firing = false;
        touch.firing = false;
      }
    }

    function canOpenUI() { return state.mode === 'play' || state.mode === 'free'; }
    function selectStation(id) {
      state.radioId = id;
      audio.setStation(id);
      ui.refreshRadio();
      refreshHud();
    }
    function selectWeapon(id) {
      const w = data.WEAPONS.filter(function (x) { return x.id === id; })[0];
      if (!w) return;
      state.weaponId = id;
      state.cooldown = 0.12;
      ui.toast('已装备 · ' + w.name, { color: w.ammo == null ? 'var(--ink-dim)' : 'var(--gold)' });
      refreshHud();
    }
    function getRadio() { return radioStation(); }
    function setRain(on) {
      state.rain = !!on;
      if (state.rain) NV.render.ensureRain(state, W, H);
      refreshHud();
    }

    // -------------------------------------------------------------------------
    // Timers / mission actions
    // -------------------------------------------------------------------------
    function schedule(delay, fn) {
      state.timers.push({ t: Math.max(0, delay), fn: fn });
    }

    function updateTimers(dt) {
      if (!state.timers.length) return;
      for (let i = state.timers.length - 1; i >= 0; i--) {
        const timer = state.timers[i];
        timer.t -= dt;
        if (timer.t <= 0) {
          state.timers.splice(i, 1);
          try { timer.fn(); } catch (err) { /* keep the frame alive */ }
        }
      }
    }

    function interact() {
      if (state.mode !== 'play' && state.mode !== 'free') return;
      if (state.cutscene > 0) return;
      if (!state.inCar) {
        if (dist(state.player.x, state.player.y, state.car.x, state.car.y) < 96) enterCar();
        return;
      }
      if (state.phase === 'toMotel') {
        const d = dist(state.car.x, state.car.y, world.LOCATIONS.motel.x, world.LOCATIONS.motel.y);
        if (d < 265) {
          if (state.car.speed < 92) startPickup();
          else ui.toast('减速，停进旅馆的粉色光圈。', { color: 'var(--gold)' });
        }
      } else if (state.phase === 'escape') {
        const d = dist(state.car.x, state.car.y, world.LOCATIONS.garage.x, world.LOCATIONS.garage.y);
        if (d < 205) {
          if (state.car.speed < 110) finishMission();
          else ui.toast('减速，冲进海盐车库。', { color: 'var(--gold)' });
        }
      }
    }

    function enterCar() {
      if (state.inCar) return;
      state.inCar = true;
      state.phase = 'toMotel';
      state.routeStartDist = Math.max(1, dist(state.car.x, state.car.y, world.LOCATIONS.motel.x, world.LOCATIONS.motel.y));
      state.route = world.roadPath(state.car, world.LOCATIONS.motel);
      state.marker = markPoint(world.LOCATIONS.motel, 'S');
      state.sol = null;
      ui.updatePrompt(null);
      ui.sayLines(data.EVENT_DIALOGUE.enterCar);
      ui.toast('新目标 · 潮汐汽车旅馆', { color: 'var(--gold)' });
      audio.click();
      refreshHud();
    }

    function startPickup() {
      if (state.phase !== 'toMotel' || state.cutscene > 0) return;
      state.phase = 'pickup';
      state.cutscene = 1.65;
      state.route = null;
      state.marker = markPoint(world.LOCATIONS.motel, 'S');
      state.sol = {
        x: world.LOCATIONS.motel.x + 58, y: world.LOCATIONS.motel.y - 58,
        angle: Math.PI / 2, aim: Math.PI / 2, active: true, running: true,
        walk: 0, moving: true, speed: 95
      };
      state.car.vx *= 0.12;
      state.car.vy *= 0.12;
      clearInput();
      ui.updatePrompt(null);
      ui.sayLines(data.EVENT_DIALOGUE.pickup);
      audio.click();
      refreshHud();
    }

    function afterPickup() {
      if (state.phase !== 'pickup') return;
      state.phase = 'escape';
      state.cutscene = 0;
      state.sol.active = false;
      state.routeStartDist = Math.max(1, dist(state.car.x, state.car.y, world.LOCATIONS.garage.x, world.LOCATIONS.garage.y));
      state.route = world.roadPath(state.car, world.LOCATIONS.garage);
      state.marker = markPoint(world.LOCATIONS.garage, 'G');
      setWanted(2);
      state.wantedFlash = 1;
      ui.toast('通缉等级 ★★ · 警方已介入', { color: 'var(--danger)' });
      ui.toast('新目标 · 海盐车库', { color: 'var(--gold)' });
      schedule(2.0, function () {
        if (!state.dialogue.wanted) {
          state.dialogue.wanted = true;
          ui.sayLines(data.EVENT_DIALOGUE.wanted);
        }
      });
      refreshHud();
    }

    function finishMission() {
      if (state.mode !== 'play' || state.phase !== 'escape') return;
      state.mode = 'complete';
      state.phase = 'done';
      state.missionActive = false;
      state.route = null;
      state.marker = null;
      state.cops = [];
      state.wanted = 0;
      state.wantedFlash = 0;
      state.cash += data.MISSION.reward;
      state.car.vx *= .25;
      state.car.vy *= .25;
      clearInput();
      resetOverlayDepth();
      const accuracy = state.shots ? state.hits / state.shots : 0;
      let rating = 3;
      if (state.maxWanted <= 2 && state.missionTime < 190) rating = 4;
      if (state.maxWanted <= 2 && state.missionTime < 150 && accuracy >= .42) rating = 5;
      if (state.maxWanted >= 4 || state.missionTime > 340) rating = 2;
      audio.success();
      resetOverlayDepth();
      ui.showMissionComplete({
        time: state.missionTime,
        maxWanted: state.maxWanted,
        reward: data.MISSION.reward,
        shots: state.shots,
        hits: state.hits,
        rating: rating,
        sub: '你接到了索尔，也接到了不该属于你们的账本。海盐车库的卷帘门落下时，科斯塔维拉的雨刚好变大。'
      });
      ui.toast('任务完成 · 潮汐线', { color: 'var(--success)', duration: 6200 });
      refreshHud();
    }

    function triggerWasted(title, sub) {
      if (state.mode === 'dead' || state.mode === 'complete') return;
      state.mode = 'dead';
      clearInput();
      state.cops = [];
      resetOverlayDepth();
      audio.crash(2);
      ui.showWasted(title || 'WASTED', sub);
    }

    function applyDamage(amount, source) {
      if (state.mode !== 'play' && state.mode !== 'free') return;
      if (!amount || amount <= 0) return;
      let dmg = amount;
      const absorb = Math.min(state.armor, dmg * 0.55);
      state.armor -= absorb;
      dmg -= absorb;
      if (state.inCar) {
        state.car.health = Math.max(0, state.car.health - dmg);
      } else {
        state.player.health = Math.max(0, state.player.health - dmg);
        state.player.damageCooldown = 7;
      }
      state.damageFlash = Math.min(.8, state.damageFlash + amount * .025);
      state.camera.shake = Math.min(1.2, state.camera.shake + amount * .012);
      if (state.car && state.car.health <= 0) {
        explode(state.car.x, state.car.y, 2.2);
        triggerWasted('WASTED', '车毁人亡。科斯塔维拉从不缺故事，只是你的这一页写短了。');
      } else if (state.player.health <= 0) {
        triggerWasted('WASTED', '你倒在了潮湿的路面上。城市甚至没有为你减速。');
      }
    }

    function setWanted(n) {
      n = clamp(Math.round(n), 0, 5);
      const prev = state.wanted;
      state.wanted = n;
      if (n > state.maxWanted) state.maxWanted = n;
      if (n > prev) {
        state.wantedDecay=0;
        state.wantedFlash = 1;
        audio.wanted();
        if (n > 0) spawnCops();
      }
      if (n === 0) {
        state.cops = [];
        state.wantedDecay = 0;
      }
      refreshHud();
    }

    function spawnCops() {
      if (state.wanted <= 0) return;
      const targetCount = Math.min(6, state.wanted + 1);
      let guard = 0;
      while (state.cops.length < targetCount && guard++ < 60) {
        const pos = activePos();
        let x = 0, y = 0, found = false;
        for (let attempt = 0; attempt < 20; attempt++) {
          const vi = Math.floor(Math.random() * world.V_ROADS.length);
          const hi = Math.floor(Math.random() * world.H_ROADS.length);
          x = world.V_ROADS[vi] + rnd(-32, 32);
          y = world.H_ROADS[hi] + rnd(-32, 32);
          const d = dist(x, y, pos.x, pos.y);
          if (d > 480 && d < 1350) { found = true; break; }
        }
        if (!found) continue;
        const cop = sim.createCar({
          x, y, angle: Math.atan2(pos.y - y, pos.x - x), health: 78, color: '#eff2f2',
          name: 'VELA PD', kind: 'police', maxHealth: 78,
          spec: { maxSpeed: 355, accel: 335, brake: 500, turnRate: 2.85, grip: 8.3 }
        });
        cop.shootTimer = rnd(.9, 2.1);
        cop.stuck = 0;
        cop.spawnGrace = 1.4;
        cop.radius = 24;
        state.cops.push(cop);
      }
    }

    function destroyCop(cop) {
      const i = state.cops.indexOf(cop);
      if (i < 0) return;
      state.cops.splice(i, 1);
      explode(cop.x, cop.y, 1.5);
      audio.crash(2);
      state.camera.shake = Math.min(1.3, state.camera.shake + .7);
      if (state.phase === 'escape') {
        setWanted(Math.min(5, state.wanted + 1));
      } else if (state.mode === 'free') {
        setWanted(Math.min(5, Math.max(1, state.wanted + 1)));
      }
    }

    // -------------------------------------------------------------------------
    // Particle helpers
    // -------------------------------------------------------------------------
    function addParticle(type, x, y, options) {
      options = options || {};
      state.particles.push({
        type: type, x: x, y: y, px: x, py: y,
        vx: options.vx || 0, vy: options.vy || 0,
        life: options.life || .6, maxLife: options.life || .6,
        size: options.size || 3, color: options.color || null, alpha: options.alpha == null ? 1 : options.alpha
      });
      if (state.particles.length > 280) state.particles.splice(0, state.particles.length - 280);
    }

    function sparks(x, y, n, color) {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, TAU);
        const sp = rnd(50, 220);
        addParticle('spark', x + rnd(-4, 4), y + rnd(-4, 4), {
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rnd(.18, .4), size: 1.4, color: color || '#ffce7a'
        });
      }
    }

    function smoke(x, y, n, dark) {
      for (let i = 0; i < n; i++) {
        addParticle('smoke', x + rnd(-10, 10), y + rnd(-10, 10), {
          vx: rnd(-18, 18), vy: rnd(-18, 18), life: rnd(.8, 1.7), size: rnd(5, 12),
          color: dark ? 'rgba(18,22,28,.35)' : 'rgba(205,210,214,.18)', alpha: .9
        });
      }
    }

    function explode(x, y, scale) {
      scale = scale || 1;
      addParticle('explosion', x, y, { life: 1.2, size: 22 * scale });
      for (let i = 0; i < 9; i++) {
        addParticle('spark', x, y, { vx: rnd(-180, 180), vy: rnd(-180, 180), life: rnd(.3, .8), size: 2, color: '#ffb35c' });
      }
      smoke(x, y, 8, true);
    }

    function updateParticles(dt) {
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.px = p.x;
        p.py = p.y;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.exp(-1.8 * dt);
        p.vy *= Math.exp(-1.8 * dt);
        p.life -= dt;
        if (p.life <= 0) state.particles.splice(i, 1);
      }
    }

    // -------------------------------------------------------------------------
    // Player / vehicle movement
    // -------------------------------------------------------------------------
    function mouseWorld() {
      const cam = state.camera;
      return {
        x: cam.x + (mouse.x - W / 2) / cam.zoom,
        y: cam.y + (mouse.y - H / 2) / cam.zoom
      };
    }

    function nearestCop(maxDist) {
      let best = null, bd = maxDist;
      state.cops.forEach(function (c) {
        const d = dist(c.x, c.y, activePos().x, activePos().y);
        if (d < bd) { bd = d; best = c; }
      });
      return best;
    }

    function aimAngle() {
      const origin = state.inCar ? state.car : state.player;
      if (touch.firing || (ui.isTouchMode && ui.isTouchMode())) {
        const cop = nearestCop(900);
        if (cop) return Math.atan2(cop.y - origin.y, cop.x - origin.x);
        return state.inCar ? state.car.angle : state.player.aim;
      }
      if (mouse.active) {
        const p = mouseWorld();
        return Math.atan2(p.y - origin.y, p.x - origin.x);
      }
      return state.inCar ? state.car.angle : state.player.aim;
    }

    function updateOnFoot(dt) {
      const p = state.player;
      let mx = 0, my = 0;
      if (down('d', 'arrowright')) mx += 1;
      if (down('a', 'arrowleft')) mx -= 1;
      if (down('s', 'arrowdown')) my += 1;
      if (down('w', 'arrowup')) my -= 1;
      mx += touch.stickX;
      my += touch.stickY;
      const mag = Math.hypot(mx, my);
      if (mag > .08) {
        mx /= Math.max(1, mag);
        my /= Math.max(1, mag);
        p.angle = Math.atan2(my, mx);
      }
      p.moving = mag > .1;
      const targetSpeed = p.moving ? (down('shift') ? 238 : 148) : 0;
      p.speed = sim.damp(p.speed, targetSpeed, 10, dt);
      if (p.moving) {
        const nx = p.x + Math.cos(p.angle) * p.speed * dt;
        const ny = p.y + Math.sin(p.angle) * p.speed * dt;
        p.x = nx;
        p.y = ny;
        p.walk += dt * (p.speed / 26);
      } else {
        p.walk += dt * 1.5;
      }
      collidePlayerBuildings(p);
      // Keep feet on dry land.
      p.x = clamp(p.x, 28, world.WATER_X - 28);
      p.y = clamp(p.y, 28, world.WORLD.h - 28);
      if (mouse.active && !touch.firing) {
        const m = mouseWorld();
        p.aim = Math.atan2(m.y - p.y, m.x - p.x);
      } else {
        const target = aimAngle();
        p.aim = sim.angleLerp(p.aim, target, 1 - Math.exp(-10 * dt));
      }
    }

    function collidePlayerBuildings(p) {
      const r = p.radius || 13;
      for (let i = 0; i < world.BUILDINGS.length; i++) {
        const b = world.BUILDINGS[i];
        if (Math.abs(p.x - (b.x + b.w / 2)) > b.w / 2 + r + 4 || Math.abs(p.y - (b.y + b.h / 2)) > b.h / 2 + r + 4) continue;
        const hit = sim.circleRect(p.x, p.y, r, b);
        if (hit) {
          p.x += hit.nx * hit.depth;
          p.y += hit.ny * hit.depth;
        }
      }
    }

    function vehicleControls() {
      let throttle = 0, steer = 0, handbrake = false;
      if (down('w', 'arrowup') || touch.gas) throttle += 1;
      if (down('s', 'arrowdown') || touch.brake) throttle -= 1;
      if (down('d', 'arrowright')) steer += 1;
      if (down('a', 'arrowleft')) steer -= 1;
      steer += touch.stickX;
      throttle += touch.stickY < -.55 ? -.0 : 0;
      if (down(' ')) handbrake = true;
      if (touch.handbrake) handbrake = true;
      return { throttle: clamp(throttle, -1, 1), steer: clamp(steer, -1, 1), handbrake: handbrake };
    }

    function updateVehicle(dt) {
      const car = state.car;
      let controls = vehicleControls();
      if (state.cutscene > 0) controls = { throttle: 0, steer: 0, handbrake: true };
      controls.player = state.cutscene <= 0;
      if (!controls.player) sim.cancelSlide(car);
      sim.stepCar(car, controls, dt);
      state.player.x = car.x;
      state.player.y = car.y;

      // World bounds / water.
      if (car.x > world.WATER_X - 70) {
        sim.cancelSlide(car);
        car.x = world.WATER_X - 70;
        car.vx = -Math.abs(car.vx) * .32;
        car.vy *= .65;
        if (Math.abs(car.forwardSpeed) > 80 && state.hitCooldown <= 0) {
          applyDamage(4);
          state.hitCooldown = .6;
          sparks(car.x, car.y, 5, '#9ce9ed');
          audio.crash(.5);
        }
      }
      if (car.x < 30) { car.x = 30; car.vx = Math.abs(car.vx) * .3; }
      if (car.y < 30) { car.y = 30; car.vy = Math.abs(car.vy) * .3; }
      if (car.y > world.WORLD.h - 30) { car.y = world.WORLD.h - 30; car.vy = -Math.abs(car.vy) * .3; }

      // Building collisions.
      let impact = 0;
      for (let i = 0; i < world.BUILDINGS.length; i++) {
        const b = world.BUILDINGS[i];
        if (Math.abs(car.x - (b.x + b.w / 2)) > b.w / 2 + 80 || Math.abs(car.y - (b.y + b.h / 2)) > b.h / 2 + 80) continue;
        const d = sim.resolveCarRect(car, b, 26);
        if (d > 0) impact = Math.max(impact, d);
      }
      if (impact > 0) sim.cancelSlide(car);
      if (impact > 0 && state.hitCooldown <= 0) {
        applyDamage(Math.max(1, impact * 1.1));
        state.hitCooldown = .38;
        state.camera.shake = Math.min(1.4, state.camera.shake + .3);
        audio.crash(Math.min(2, impact / 7));
        sparks(car.x, car.y, 5, '#ffce7a');
      }

      // Traffic collisions.
      state.traffic.forEach(function (t) {
        if (t.wrecked) return;
        const d = dist(car.x, car.y, t.x, t.y);
        if (d < 46) {
          sim.cancelSlide(car);
          const push = (46 - d) / 2 + .1;
          const nx = (car.x - t.x) / Math.max(.1, d);
          const ny = (car.y - t.y) / Math.max(.1, d);
          car.x += nx * push;
          car.y += ny * push;
          t.x -= nx * push;
          t.y -= ny * push;
          if (state.hitCooldown <= 0 && car.speed > 70) {
            applyDamage(Math.min(12, 2 + car.speed * .015));
            state.hitCooldown = .45;
            audio.crash(1);
            sparks((car.x + t.x) / 2, (car.y + t.y) / 2, 7, '#ffd080');
          }
          if (car.speed > 190) {
            t.wrecked = true;
            t.wreckTimer = 13;
            t.health = 0;
            smoke(t.x, t.y, 4, true);
          }
        }
      });

      // Tire smoke and wet spray.
      state.smokeCooldown -= dt;
      if (state.smokeCooldown <= 0 && car.speed > 42) {
        if ((controls.handbrake && car.speed > 85) || car.drift > 24) {
          const back = -26;
          smoke(car.x + Math.cos(car.angle) * back, car.y + Math.sin(car.angle) * back, 1, false);
          state.smokeCooldown = .055;
        } else if (state.rain && car.speed > 160) {
          addParticle('splash', car.x - Math.cos(car.angle) * 28, car.y - Math.sin(car.angle) * 28, { life: .35, size: 2 });
          state.smokeCooldown = .28;
        }
      }

      // Police rams.
      state.cops.forEach(function (cop) {
        const d = dist(car.x, car.y, cop.x, cop.y);
        if (d < 48) {
          sim.cancelSlide(car);
          const nx = (car.x - cop.x) / Math.max(.1, d);
          const ny = (car.y - cop.y) / Math.max(.1, d);
          const push = (48 - d) * .5;
          car.x += nx * push; car.y += ny * push;
          cop.x -= nx * push; cop.y -= ny * push;
          if (state.hitCooldown <= 0) {
            applyDamage(Math.min(9, 1 + Math.abs(car.speed - cop.speed) * .035));
            state.hitCooldown = .4;
            audio.crash(1);
            sparks((car.x + cop.x) / 2, (car.y + cop.y) / 2, 6, '#ff8ca0');
          }
        }
      });

      // Busted timer when boxed in at low speed.
      const closeCop = state.cops.some(function (c) { return dist(c.x, c.y, car.x, car.y) < 110; });
      if (state.wanted > 0 && closeCop && car.speed < 30) state.bustTimer += dt;
      else state.bustTimer = Math.max(0, state.bustTimer - dt * 2.2);
      if (state.bustTimer > 2.7) { triggerWasted('BUSTED', '警灯把你围在中间。科斯塔维拉今晚不打算听你的解释。'); }
    }

    // -------------------------------------------------------------------------
    // Traffic / peds / Sol
    // -------------------------------------------------------------------------
    function updateTraffic(dt) {
      const pos = activePos();
      state.traffic.forEach(function (c) {
        if (c.wrecked) {
          c.wreckTimer -= dt;
          c.speed = sim.damp(c.speed, 0, 3, dt);
          if (Math.random() < dt * 2.4) smoke(c.x + rnd(-10, 10), c.y + rnd(-10, 10), 1, true);
          if (c.wreckTimer <= 0) respawnTraffic(c);
          return;
        }
        const nx = c.x + Math.cos(c.angle) * c.speed * dt;
        const ny = c.y + Math.sin(c.angle) * c.speed * dt;
        c.x = nx; c.y = ny;
        if (c.x < -80 || c.x > world.WORLD.w + 80 || c.y < -80 || c.y > world.WORLD.h + 80 || dist(c.x, c.y, pos.x, pos.y) > 2900) {
          respawnTraffic(c);
        }
      });
    }

    function respawnTraffic(c) {
      const vertical = Math.random() < .5;
      const dir = Math.random() < .5 ? 1 : -1;
      if (vertical) {
        const road = pick(world.V_ROADS);
        c.x = road + dir * 30;
        c.y = rnd(70, world.WORLD.h - 70);
        c.angle = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        const road = pick(world.H_ROADS);
        c.y = road - dir * 30;
        c.x = rnd(70, world.WORLD.w - 70);
        c.angle = dir > 0 ? 0 : Math.PI;
      }
      c.vertical = vertical;
      c.dir = dir;
      c.speed = rnd(80, 150);
      c.cruise = c.speed;
      c.wrecked = false;
      c.health = 26;
      c.wreckTimer = 0;
      c.color = randomCarColor();
    }

    function updatePeds(dt) {
      const pos = activePos();
      state.peds.forEach(function (p) {
        if (p.pause > 0) {
          p.pause -= dt;
          p.moving = false;
          return;
        }
        p.moving = true;

        const d = dist(p.x, p.y, pos.x, pos.y);
        if (state.inCar && d < 105) {
          p.flee = 2.2;
          const a = Math.atan2(p.y - pos.y, p.x - pos.x);
          p.angle = a;
        } else if (p.flee > 0) {
          p.flee -= dt;
        } else if (Math.random() < dt * .12) {
          p.angle += rnd(-1.4, 1.4);
          p.pause = rnd(0, 1.8);
        }
        const sp = p.flee > 0 ? 95 : p.speed;
        p.walk += dt * sp * (p.flee > 0 ? .15 : .26);
        const nx = p.x + Math.cos(p.angle) * sp * dt;
        const ny = p.y + Math.sin(p.angle) * sp * dt;
        if (nx > 20 && nx < world.WATER_X - 30 && ny > 20 && ny < world.WORLD.h - 20 && !insideAnyBuilding(nx, ny, 10)) {
          p.x = nx; p.y = ny;
        } else {
          p.angle += Math.PI * .7;
        }
      });
    }

    function updateSol(dt) {
      const s = state.sol;
      if (!s || !s.active) return;
      if (s.running) {
        const dx = state.car.x - s.x;
        const dy = state.car.y - s.y;
        const d = Math.hypot(dx, dy);
        s.aim = Math.atan2(dy, dx);
        s.angle = s.aim;
        s.walk += dt * 7;
        if (d > 28) {
          s.x += dx / d * s.speed * dt;
          s.y += dy / d * s.speed * dt;
        }
      }
    }

    // -------------------------------------------------------------------------
    // Cops / bullets
    // -------------------------------------------------------------------------
    // Liang–Barsky clip against the same footprints as vehicle collisions.
    function occluded(cop,pos){
      const dx=pos.x-cop.x,dy=pos.y-cop.y;
      return world.BUILDINGS.some(b=>{
        if(!dx && (cop.x<b.x||cop.x>b.x))return false;
        if(!dy && (cop.y<b.y||cop.y>b.y))return false;
        const left=dx?(b.x-cop.x)/dx:-Infinity,right=dx?(b.x+b.w-cop.x)/dx:Infinity;
        const top=dy?(b.y-cop.y)/dy:-Infinity,bottom=dy?(b.y+b.h-cop.y)/dy:Infinity;
        return Math.max(0,Math.min(left,right),Math.min(top,bottom))<Math.min(1,Math.max(left,right),Math.max(top,bottom));
      });
    }

    function updateCops(dt) {
      if (!state.cops.length) return;
      const pos = activePos();
      state.cops.forEach(function (cop,index) {
        cop.visible=dist(pos.x,pos.y,cop.x,cop.y)<800 && !occluded(cop,pos);
        if(cop.visible || !cop.lastSeen){
          cop.lastSeen={x:pos.x,y:pos.y};
          cop.lost=0;
          cop.sweep=null;
        }else{
          cop.lost=(cop.lost||0)+dt;
          const origin=cop.lastSeen;
          const phase=Math.floor(cop.lost/3);
          if(!cop.sweep || cop.sweep.phase!==phase){
            const near=(roads,value)=>roads.slice().sort((a,b)=>Math.abs(a-value)-Math.abs(b-value));
            const xs=near(world.V_ROADS,origin.x),ys=near(world.H_ROADS,origin.y);
            const lane=(index+phase)%4;
            cop.sweep={phase,x:xs[lane%2]??xs[0],y:ys[lane>>1]??ys[0]};
          }
        }
        const goal=cop.lost>1.6?cop.sweep:cop.lastSeen;
        const dx=goal.x-cop.x,dy=goal.y-cop.y;
        const d = Math.hypot(dx, dy);
        const targetAngle = Math.atan2(dy, dx);
        const diff = sim.normalizeAngle(targetAngle - cop.angle);
        const steer = clamp(diff * 2.2, -1, 1);
        const throttle = d > 85 ? 1 : 0.2;
        sim.stepCar(cop, { throttle: throttle, steer: steer, handbrake: false }, dt);
        cop.spawnGrace = Math.max(0, cop.spawnGrace - dt);
        for (let i = 0; i < world.BUILDINGS.length; i++) {
          const b = world.BUILDINGS[i];
          if (Math.abs(cop.x - (b.x + b.w / 2)) > b.w / 2 + 70 || Math.abs(cop.y - (b.y + b.h / 2)) > b.h / 2 + 70) continue;
          sim.resolveCarRect(cop, b, 24);
        }
        if (cop.x < 20) cop.x = 20;
        if (cop.x > world.WATER_X - 40) cop.x = world.WATER_X - 40;
        if (cop.y < 20) cop.y = 20;
        if (cop.y > world.WORLD.h - 20) cop.y = world.WORLD.h - 20;
        if (cop.speed < 18 && d > 300) {
          cop.stuck += dt;
          if (cop.stuck > 2.4) {
            // Reverse clear of the obstruction without teleporting into view.
            cop.angle=sim.normalizeAngle(cop.angle+Math.PI*.88);
            cop.speed=0;
            cop.stuck = 0;
          }
        } else cop.stuck = 0;

        cop.shootTimer -= dt;
        if (cop.visible && d < 560 && cop.shootTimer <= 0 && cop.spawnGrace <= 0 && (cop.speed < 70 || d < 300)) {
          cop.shootTimer = rnd(1.35, 2.7);
          const a = Math.atan2(pos.y - cop.y, pos.x - cop.x) + rnd(-.09, .09);
          const sx = cop.x + Math.cos(a) * 28;
          const sy = cop.y + Math.sin(a) * 28;
          state.bullets.push({ x: sx, y: sy, px: sx, py: sy, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, life: 1.1, owner: 'cop', damage: rnd(4, 7) });
          sparks(sx, sy, 2, '#ff8a9e');
        }
      });
    }

    function updateBullets(dt) {
      for (let i = state.bullets.length - 1; i >= 0; i--) {
        const b = state.bullets[i];
        b.px = b.x;
        b.py = b.y;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        let dead = b.life <= 0 || b.x < 0 || b.x > world.WORLD.w || b.y < 0 || b.y > world.WORLD.h;
        if (!dead && insideAnyBuilding(b.x, b.y, 0)) {
          dead = true;
          sparks(b.x, b.y, 3, '#d8d2c0');
        }
        if (!dead && b.owner === 'player') {
          for (let c = 0; c < state.cops.length; c++) {
            const cop = state.cops[c];
            if (dist(b.x, b.y, cop.x, cop.y) < 25) {
              cop.health -= b.damage;
              state.hits++;
              sparks(b.x, b.y, 4, '#ffd080');
              dead = true;
              if (cop.health <= 0) destroyCop(cop);
              break;
            }
          }
          if (!dead) {
            for (let t = 0; t < state.traffic.length; t++) {
              const car = state.traffic[t];
              if (car.wrecked) continue;
              if (dist(b.x, b.y, car.x, car.y) < 25) {
                car.health -= b.damage;
                state.hits++;
                sparks(b.x, b.y, 3, '#ffd080');
                dead = true;
                if (car.health <= 0) {
                  car.wrecked = true;
                  car.wreckTimer = 12;
                  car.speed = 0;
                  explode(car.x, car.y, .6);
                }
                break;
              }
            }
          }
        } else if (!dead && b.owner === 'cop') {
          const pos = activePos();
          if (dist(b.x, b.y, pos.x, pos.y) < (state.inCar ? 28 : 16)) {
            applyDamage(b.damage);
            sparks(b.x, b.y, 3, '#ff8a9e');
            dead = true;
          }
        }
        if (dead) state.bullets.splice(i, 1);
      }
    }

    function tryFire() {
      if (state.mode !== 'play' && state.mode !== 'free') return;
      if (state.cooldown > 0 || state.cutscene > 0) return;
      const w = weapon();
      if (w.id === 'fist') {
        state.cooldown = w.rate;
        const p = state.inCar ? state.car : state.player;
        let hit = false;
        state.cops.forEach(function (cop) {
          if (dist(cop.x, cop.y, p.x, p.y) < 64) {
            cop.health -= w.damage;
            sparks(cop.x, cop.y, 4, '#fff0bd');
            hit = true;
            if (cop.health <= 0) destroyCop(cop);
          }
        });
        if (!hit) sparks(p.x + Math.cos(state.inCar ? state.car.angle : state.player.aim) * 16, p.y + Math.sin(state.inCar ? state.car.angle : state.player.aim) * 16, 2, '#d8d2c0');
        return;
      }
      if (state.ammo[w.id] <= 0) {
        state.cooldown = .35;
        ui.toast('弹药耗尽', { color: 'var(--danger)' });
        return;
      }
      const origin = state.inCar ? state.car : state.player;
      const angle = aimAngle();
      const pellets = w.pellets || 1;
      const ox = origin.x + Math.cos(angle) * (state.inCar ? 32 : 16);
      const oy = origin.y + Math.sin(angle) * (state.inCar ? 32 : 16);
      state.ammo[w.id]--;
      state.shots += pellets;
      state.cooldown = w.rate;
      for (let i = 0; i < pellets; i++) {
        const a = angle + rnd(-w.spread, w.spread);
        const speed = w.speed;
        state.bullets.push({
          x: ox, y: oy, px: ox, py: oy,
          vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
          life: 1.1, owner: 'player', damage: w.damage
        });
      }
      sparks(ox, oy, pellets > 1 ? 5 : 2, '#ffe7b3');
      addParticle('explosion', ox, oy, { life: .12, size: 4 });
      audio.shot();
      state.camera.shake = Math.min(1, state.camera.shake + (pellets > 2 ? .2 : .06));
      refreshHud();
    }

    // -------------------------------------------------------------------------
    // Mission / world update
    // -------------------------------------------------------------------------
    function updateMissionTriggers() {
      if (state.phase === 'toMotel' && !state.dialogue.nearMotel) {
        if (dist(state.car.x, state.car.y, world.LOCATIONS.motel.x, world.LOCATIONS.motel.y) < 590) {
          state.dialogue.nearMotel = true;
          ui.sayLines(data.EVENT_DIALOGUE.nearMotel);
          ui.toast('索尔在等你 · 停进粉色光圈', { color: 'var(--pink)' });
        }
      }
      if (state.phase === 'escape' && !state.dialogue.nearGarage) {
        if (dist(state.car.x, state.car.y, world.LOCATIONS.garage.x, world.LOCATIONS.garage.y) < 680) {
          state.dialogue.nearGarage = true;
          ui.sayLines(data.EVENT_DIALOGUE.nearGarage);
        }
      }
    }

    function updateDistrict() {
      const d = currentDistrict();
      if (d && (!state.lastDistrict || d.id !== state.lastDistrict.id)) {
        state.lastDistrict = d;
        state.district = d;
        if (state.mode === 'play' || state.mode === 'free') {
          ui.showArea(d);
        }
      }
      state.district = d;
    }

    function computePrompt() {
      if (state.mode !== 'play' && state.mode !== 'free') return null;
      if (state.cutscene > 0) return null;
      if (!state.inCar) {
        if (dist(state.player.x, state.player.y, state.car.x, state.car.y) < 96) return { show: true, key: 'E', text: '上车' };
        return null;
      }
      if (state.phase === 'toMotel') {
        const d = dist(state.car.x, state.car.y, world.LOCATIONS.motel.x, world.LOCATIONS.motel.y);
        if (d < 265) return { show: true, key: 'E', text: state.car.speed < 92 ? '接索尔上车' : '减速停车' };
      }
      if (state.phase === 'escape') {
        const d = dist(state.car.x, state.car.y, world.LOCATIONS.garage.x, world.LOCATIONS.garage.y);
        if (d < 205) return { show: true, key: 'E', text: state.car.speed < 110 ? '进入海盐车库' : '减速进入车库' };
      }
      return null;
    }

    function updateWantedLogic(dt) {
      if (state.wanted <= 0) return;
      if (state.mode !== 'free' && state.phase !== 'escape') return;
      if(state.cops.some(c=>c.visible)){
        state.wantedDecay=0;
        return;
      }
      const previous=state.wantedDecay;
      state.wantedDecay+=dt;
      if(previous<1.5 && state.wantedDecay>=1.5)ui.toast('视线已切断 · 保持隐蔽');
      if(state.wantedDecay>=8){
        state.wantedDecay=0;
        setWanted(state.wanted-1);
        state.cops.length=Math.min(state.cops.length,state.wanted+1);
        ui.toast(state.wanted?'追捕减弱 · 减少一星':'已摆脱追捕');
      }
    }

    function update(dt) {
      dt = clamp(dt, 0, .05);
      state.time += dt;
      state.wantedFlash = Math.max(0, state.wantedFlash - dt * 1.8);
      state.damageFlash = Math.max(0, state.damageFlash - dt * 1.6);
      audio && audio.context && audio.context.state === 'suspended' && audio.resume();
      if (NV.render && state.rain) NV.render.updateRain(state, dt, W, H);

      if (state.mode === 'attract') {
        updateTraffic(dt);
        updatePeds(dt);
        updateCamera(dt);
      } else if (state.mode === 'cinematic') {
        state.cinematic.t += dt;
        updateTraffic(dt);
        updatePeds(dt);
        updateCamera(dt);
        ui.setCinematicProgress(clamp(state.cinematic.t / state.cinematic.dur, 0, 1));
        if (state.cinematic.t >= state.cinematic.dur) beginPlay();
      } else if (state.mode === 'play' || state.mode === 'free') {
        state.playTime += dt;
        if (state.mode === 'play') state.missionTime += dt;
        state.clock += dt * .12;
        state.cooldown = Math.max(0, state.cooldown - dt);
        state.hitCooldown = Math.max(0, state.hitCooldown - dt);
        state.player.damageCooldown = Math.max(0, state.player.damageCooldown - dt);
        updateTimers(dt);
        if (state.mode !== 'play' && state.mode !== 'free') { ui.tick(dt, state.time); return; }

        if (state.cutscene > 0) {
          state.cutscene -= dt;
          if (state.cutscene <= 0) afterPickup();
        }
        if (state.cutscene <= 0) {
          if (state.inCar) updateVehicle(dt); else updateOnFoot(dt);
        } else {
          updateSol(dt);
        }
        updateTraffic(dt);
        updatePeds(dt);
        updateSol(dt);
        updateCops(dt);
        updateBullets(dt);
        updateParticles(dt);
        updateMissionTriggers();
        updateDistrict();
        updateWantedLogic(dt);
        updateCamera(dt);

        // Aim / fire.
        if ((state.firing || touch.firing) && !state.cutscene && !ui.isOverlayOpen()) tryFire();
        if (!state.firing && !touch.firing) state.firing = false;

        // Health regen when the heat has cooled.
        if (state.player.damageCooldown <= 0 && state.wanted === 0) {
          state.player.health = Math.min(100, state.player.health + dt * 2.2);
        }
        if (state.inCar && state.wanted === 0) {
          state.car.health = Math.min(100, state.car.health + dt * .35);
        }

        state.prompt = computePrompt();
        ui.updatePrompt(state.prompt);

        hudAccumulator += dt;
        if (hudAccumulator > .1) {
          hudAccumulator = 0;
          ui.updateHUD(getSnapshot());
        }
        if (state.car && state.car.health <= 0 && (state.mode === 'play' || state.mode === 'free')) {
          triggerWasted('WASTED', '车毁人亡。科斯塔维拉从不缺故事，只是你的这一页写短了。');
        }
        if (state.player.health <= 0 && (state.mode === 'play' || state.mode === 'free')) {
          triggerWasted('WASTED', '你倒在了潮湿的路面上。城市甚至没有为你减速。');
        }
      } else {
        // Paused / complete / dead: keep overlays and ambient motion alive.
        updateParticles(dt);
        updateTraffic(dt);
        updateCamera(dt);
      }
      ui.tick(dt, state.time);
    }

    // -------------------------------------------------------------------------
    // Render
    // -------------------------------------------------------------------------
    function render() {
      NV.render.renderScene(ctx, state, W, H, dpr, state.time * 1000);
    }

    return {
      init: init,
      resize: resize,
      update: update,
      render: render,
      getSnapshot: getSnapshot,
      getRadio: getRadio,
      canOpenUI: canOpenUI,
      overlayOpened: overlayOpened,
      overlayClosed: overlayClosed,
      startStory: startStory,
      skipCinematic: skipCinematic,
      continueFreeRoam: continueFreeRoam,
      restartMission: restartMission,
      backToTitle: backToTitle,
      selectStation: selectStation,
      selectWeapon: selectWeapon,
      setRain: setRain,
      getState: function () { return state; }
    };
  }

  NV.game = { createGame: createGame };
})(window);
