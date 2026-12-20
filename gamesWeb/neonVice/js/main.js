/* NEON VICE — bootstrap and requestAnimationFrame loop. */
(function () {
  'use strict';
  const NV = window.NV;
  const audio = NV.audio.createAudio(NV.data);
  const ui = NV.ui.createUI({ data: NV.data, world: NV.world, sim: NV.sim, audio: audio });
  const game = NV.game.createGame({ sim: NV.sim, world: NV.world, data: NV.data, audio: audio, ui: ui });
  ui.bindGame(game);

  // Expose a tiny debug handle for curious players and automated smoke checks.
  window.NVGame = game;
  window.NVAudio = audio;

  game.init();

  // An uninterrupted high-speed streak ends on collision or slowing down.
  const result = document.createElement('output');
  result.style.cssText = 'position:fixed;top:14%;left:50%;transform:translateX(-50%);padding:6px 12px;color:#a6fff8;background:#06101dda;z-index:12;pointer-events:none;font:13px system-ui';
  result.hidden = true;
  document.body.append(result);
  let best = 0, streak = 0, lastHealth = 0, linger = 0;
  try { best = Number(localStorage.getItem('neon.clean-run')) || 0; } catch {}
  function cleanRun(dt) {
    const state = game.getState();
    const car = state.car;
    const active = car && state.inCar && !state.overlayDepth && (state.mode === 'play' || state.mode === 'free');
    result.hidden = !active;
    if (!active) {
      if (!state.overlayDepth) { streak = 0; linger = 0; }
      return;
    }
    if (car.speed > 155 && car.health >= lastHealth) {
      streak += dt;
      linger = 0;
      result.textContent = '无碰撞连击  ' + streak.toFixed(1) + ' s   ·   最佳  ' + Math.max(streak,best).toFixed(1);
    } else if (streak) {
      linger = streak >= 1 ? 3 : 0;
      result.textContent = (streak > best ? '刷新纪录 ' : '连击结束 ') + streak.toFixed(1) + ' s';
      best = Math.max(best, streak);
      if (streak === best) try { localStorage.setItem('neon.clean-run', String(best)); } catch {}
      streak = 0;
    }
    lastHealth = car.health;
    linger -= dt;
    result.hidden = streak < 1 && linger <= 0;
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    game.update(dt);
    game.render();
    cleanRun(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (audio && audio.suspend) audio.suspend();
    } else if (audio && audio.resume) {
      audio.resume();
    }
    last = performance.now();
  });
})();
