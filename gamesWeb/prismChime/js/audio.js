'use strict';
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PrismAudio = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function createAudio() {
    let ctx = null;
    let master = null;
    let delayL = null;
    let delayR = null;
    let muted = false;

    function ensure() {
      if (muted) return null;
      const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
      if (!AC) return null;
      if (!ctx) {
        try {
          ctx = new AC();
          master = ctx.createGain();
          master.gain.value = 0.32;

          const comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -16;
          comp.ratio.value = 4;

          // Warm observatory echo bus
          delayL = ctx.createDelay(1.0);
          delayR = ctx.createDelay(1.0);
          delayL.delayTime.value = 0.28;
          delayR.delayTime.value = 0.41;

          const fbL = ctx.createGain();
          const fbR = ctx.createGain();
          fbL.gain.value = 0.28;
          fbR.gain.value = 0.24;

          const wetFilter = ctx.createBiquadFilter();
          wetFilter.type = 'lowpass';
          wetFilter.frequency.value = 2600;

          const wetGain = ctx.createGain();
          wetGain.gain.value = 0.34;

          master.connect(comp);
          master.connect(wetFilter);
          wetFilter.connect(delayL);
          delayL.connect(fbL);
          fbL.connect(delayR);
          delayR.connect(fbR);
          fbR.connect(delayL);
          delayL.connect(wetGain);
          delayR.connect(wetGain);
          wetGain.connect(comp);
          comp.connect(ctx.destination);
        } catch {
          ctx = null;
          return null;
        }
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function unlock() {
      ensure();
    }

    function setMuted(v) {
      muted = Boolean(v);
      if (master && ctx) {
        master.gain.setTargetAtTime(muted ? 0.0001 : 0.32, ctx.currentTime, 0.03);
      }
    }

    function isMuted() {
      return muted;
    }

    function chime(freq, volume) {
      const ac = ensure();
      if (!ac || !master || muted) return;
      const now = ac.currentTime;
      const amp = Math.min(0.45, Math.max(0.05, volume || 0.24));

      // Fundamental glass-harp sine
      const osc1 = ac.createOscillator();
      const g1 = ac.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.linearRampToValueAtTime(amp, now + 0.012);
      g1.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);
      osc1.connect(g1);
      g1.connect(master);

      // Luminous celesta overtone (2x)
      const osc2 = ac.createOscillator();
      const g2 = ac.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, now);
      g2.gain.setValueAtTime(0.0001, now);
      g2.gain.linearRampToValueAtTime(amp * 0.26, now + 0.008);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
      osc2.connect(g2);
      g2.connect(master);

      // Delicate crystalline bell shimmer (2.756x)
      const osc3 = ac.createOscillator();
      const g3 = ac.createGain();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freq * 2.756, now);
      g3.gain.setValueAtTime(0.0001, now);
      g3.gain.linearRampToValueAtTime(amp * 0.09, now + 0.005);
      g3.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      osc3.connect(g3);
      g3.connect(master);

      osc1.start(now);
      osc2.start(now);
      osc3.start(now);
      osc1.stop(now + 1.9);
      osc2.stop(now + 0.76);
      osc3.stop(now + 0.46);
    }

    function click(bright) {
      const ac = ensure();
      if (!ac || !master || muted) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bright ? 920 : 620, now);
      osc.frequency.exponentialRampToValueAtTime(bright ? 480 : 280, now + 0.035);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 0.045);
    }

    function chord(freqs) {
      const ac = ensure();
      if (!ac || !master || muted || !Array.isArray(freqs)) return;
      const list = freqs.length ? freqs : [261.63, 329.63, 392.0, 523.25];
      list.slice(0, 6).forEach((f, idx) => {
        setTimeout(() => {
          chime(f, 0.22);
          if (idx === list.length - 1 || idx === 5) {
            setTimeout(() => chime(f * 2, 0.14), 110);
          }
        }, idx * 85);
      });
    }

    return { unlock, setMuted, isMuted, chime, click, chord };
  }

  return { createAudio };
}));
