/* NEON VICE — tiny WebAudio radio synthesizer and diegetic SFX.
 * Original generative loops, no external audio files.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.NV = root.NV || {}; root.NV.audio = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const STATION_VOICES = {
    nova: { wave: 'sawtooth', bassWave: 'triangle', gain: 0.035, pattern: [0, 2, 4, 3, 1, 4, 5, 3], bass: [0, 0, 3, 3], pad: true },
    costa: { wave: 'triangle', bassWave: 'sine', gain: 0.055, pattern: [0, 2, 1, 4, 3, 2, 1, 0], bass: [0, 2, 1, 3], pad: true },
    salt: { wave: 'sine', bassWave: 'sine', gain: 0.06, pattern: [0, 4, 2, 5, 3, 1, 0, 2], bass: [0, 2, 0, 3], pad: true },
    night: { wave: 'square', bassWave: 'sawtooth', gain: 0.026, pattern: [0, 4, 2, 4, 5, 2, 3, 1], bass: [0, 0, 5, 3], pad: false },
    talk: null,
    off: null
  };

  function createAudio(data) {
    let ctx = null;
    let master = null;
    let musicBus = null;
    let muted = false;
    let started = false;
    let stationId = 'nova';
    let timer = null;
    let nextTime = 0;
    let step = 0;
    let noiseBuffer = null;
    let lastSiren = 0;

    function ensure() {
      if (ctx) return ctx;
      const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.9;
      musicBus.connect(master);
      const len = Math.floor(ctx.sampleRate * 0.35);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      started = true;
      nextTime = ctx.currentTime + 0.05;
      if (timer) clearInterval(timer);
      timer = setInterval(schedule, 180);
      return ctx;
    }

    function station() {
      for (let i = 0; i < data.STATIONS.length; i++) if (data.STATIONS[i].id === stationId) return data.STATIONS[i];
      return data.STATIONS[0];
    }

    function midiToHz(n) { return 440 * Math.pow(2, (n - 69) / 12); }

    function noteHz(st, degree, octave) {
      const scale = st.scale;
      if (!scale.length) return 0;
      const d = ((degree % scale.length) + scale.length) % scale.length;
      const o = Math.floor(degree / scale.length) + (octave || 0);
      return st.root * Math.pow(2, scale[d] / 12 + o);
    }

    function envNote(freq, time, dur, wave, gain) {
      if (!freq || !ctx) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(4200, freq * 7), time);
      filter.frequency.exponentialRampToValueAtTime(Math.max(280, freq * 2.2), time + dur);
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(gain, time + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(filter); filter.connect(g); g.connect(musicBus);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    }

    function schedule() {
      if (!ctx || ctx.state === 'suspended') return;
      const st = station();
      const voice = STATION_VOICES[st.id];
      if (!voice) return;
      if (nextTime < ctx.currentTime - 0.2) nextTime = ctx.currentTime + 0.05;
      while (nextTime < ctx.currentTime + 0.25) {
        const eighth = 60 / st.bpm / 2;
        const pattern = voice.pattern;
        const degree = pattern[step % pattern.length] + (step % 16 >= 8 ? 0 : 0);
        const hz = noteHz(st, degree, step % 16 === 0 ? 1 : 0);
        envNote(hz, nextTime, Math.max(0.09, eighth * 0.72), voice.wave, voice.gain);
        if (step % 4 === 0) {
          const bassDegree = voice.bass[Math.floor(step / 4) % voice.bass.length];
          envNote(noteHz(st, bassDegree, -1), nextTime, eighth * 3.2, voice.bassWave, voice.gain * 1.8);
        }
        if (voice.pad && step % 8 === 0) {
          envNote(noteHz(st, 0, 0), nextTime, eighth * 7, 'sine', voice.gain * 0.9);
          envNote(noteHz(st, 2, 0), nextTime, eighth * 7, 'sine', voice.gain * 0.55);
        }
        nextTime += eighth;
        step++;
      }
    }

    function setStation(id) {
      stationId = id || 'off';
      step = 0;
      if (ctx) {
        nextTime = ctx.currentTime + 0.05;
        const st = station();
        if (STATION_VOICES[st.id]) {
          // Small tuning blip, then the new loop fades in.
          sfxRadio();
        }
      }
      return station();
    }

    function getStation() { return station(); }

    function toggleMute() {
      muted = !muted;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.04);
      return muted;
    }

    function setMuted(v) {
      muted = !!v;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.04);
    }

    function isMuted() { return muted; }

    function noise(dur, gain, filterFreq, type) {
      if (!ctx) return;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const g = ctx.createGain();
      const f = ctx.createBiquadFilter();
      f.type = type || 'bandpass';
      f.frequency.value = filterFreq || 900;
      f.Q.value = 0.8;
      const t = ctx.currentTime;
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t);
      src.stop(t + dur + 0.02);
    }

    function sfxRadio() {
      if (!ctx) return;
      const t = ctx.currentTime;
      [880, 1320].forEach(function (f, i) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + i * 0.03);
        g.gain.exponentialRampToValueAtTime(0.04, t + i * 0.03 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.03 + 0.12);
        o.connect(g); g.connect(master);
        o.start(t + i * 0.03); o.stop(t + i * 0.03 + 0.14);
      });
    }

    function sfxClick() {
      if (!ctx) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.value = 520;
      const t = ctx.currentTime;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.022, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + 0.08);
    }

    function sfxShot() {
      noise(0.055, 0.17, 1800, 'bandpass');
    }

    function sfxCrash(intensity) {
      if (!ctx) return;
      noise(0.22 + Math.min(0.2, intensity || 0), 0.09 + Math.min(0.12, (intensity || 0) * 0.2), 210, 'lowpass');
    }

    function sfxWanted() {
      if (!ctx) return;
      const now = ctx.currentTime;
      if (now - lastSiren < 1.5) return;
      lastSiren = now;
      [0, 0.28].forEach(function (d, i) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(i ? 720 : 520, now + d);
        o.frequency.linearRampToValueAtTime(i ? 520 : 720, now + d + 0.25);
        g.gain.setValueAtTime(0.0001, now + d);
        g.gain.exponentialRampToValueAtTime(0.035, now + d + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + d + 0.28);
        o.connect(g); g.connect(master);
        o.start(now + d); o.stop(now + d + 0.3);
      });
    }

    function sfxSuccess() {
      if (!ctx) return;
      const now = ctx.currentTime;
      [0, 4, 7, 12].forEach(function (semi, i) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = 392 * Math.pow(2, semi / 12);
        g.gain.setValueAtTime(0.0001, now + i * 0.13);
        g.gain.exponentialRampToValueAtTime(0.045, now + i * 0.13 + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.13 + 0.5);
        o.connect(g); g.connect(master);
        o.start(now + i * 0.13); o.stop(now + i * 0.13 + 0.55);
      });
    }

    function suspend() { if (ctx && ctx.state === 'running') ctx.suspend(); }
    function resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); }

    return {
      ensure, setStation, getStation, toggleMute, setMuted, isMuted,
      click: sfxClick, radio: sfxRadio, shot: sfxShot, crash: sfxCrash,
      wanted: sfxWanted, success: sfxSuccess, suspend, resume,
      get context() { return ctx; },
      get started() { return started; }
    };
  }

  return { createAudio };
});
