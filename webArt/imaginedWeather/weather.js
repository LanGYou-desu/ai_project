(() => {
  const colors = {
    fog: ['#263c4d', '#ce805d', '#ffcf84', '#fff3cc', '#ac7471', '#704959', '#152c36'],
    rain: ['#0f2337', '#31556a', '#8fb6b6', '#bcd7d0', '#3f6476', '#24465a', '#071f30'],
    snow: ['#275072', '#7b9dd2', '#ffd7ce', '#ffefdf', '#8194ba', '#3f577f', '#172c47'],
    storm: ['#0b1530', '#53376b', '#ef838f', '#fed3fa', '#654367', '#382f57', '#110f2c'],
    glow: ['#453d8c', '#ed7590', '#ffbe65', '#fff9d1', '#c55d73', '#773a62', '#28234a'],
    wind: ['#165575', '#49a7af', '#ffe6a0', '#fffcd5', '#6aa19c', '#326d6e', '#0b3643'],
    ash: ['#301b2f', '#952e3b', '#ffa444', '#ffda6d', '#9f3931', '#602c37', '#231c2c'],
  };
  const { PI, sin, cos, floor, abs, min, max } = Math;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  class Lake {
    constructor(canvas) {
      this.canvas = canvas;
      this.c = canvas.getContext('2d', { alpha: false });
      this.back = document.createElement('canvas');
      this.t = 0;
      this.waves = [];
      this.last = 0;
      addEventListener('resize', () => this.rebuild());
      canvas.addEventListener('pointerdown', (e) => {
        this.waves.push({
          x: (e.clientX / innerWidth) * this.w,
          y: max(this.y + 2, (e.clientY / innerHeight) * this.h),
          start: this.t,
        });
        this.waves = this.waves.slice(-8);
      });
      const frame = (now) => {
        const dt = min(0.1, (now - this.last) * 0.001);
        if (dt > 1 / 32 && !reduced.matches && this.spec) {
          this.last = now;
          this.t += dt;
          this.draw();
        }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }
    set(spec, hour) {
      this.spec = spec;
      this.hour = hour;
      this.rebuild();
    }
    rebuild() {
      const q = min(2, devicePixelRatio, Math.sqrt(2580000 / (innerWidth * innerHeight)));
      const w = (this.w = this.canvas.width = this.back.width = round(innerWidth * q));
      const h = (this.h = this.canvas.height = this.back.height = round(innerHeight * q));
      const g = this.back.getContext('2d'),
        spec = this.spec,
        k = spec.familyKey;
      const y = (this.y = round(h * (w < h ? 0.52 : 0.688))),
        r = min(w, h) / 850;
      let seed = spec.seed || 1437;
      const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      let p = colors[k];
      if (Array.isArray(spec.blend)) {
        const [a, b, t] = spec.blend;
        if (Object.hasOwn(colors, a) && Object.hasOwn(colors, b) && t >= 0 && t <= 1) {
          p = colors[a].map(
            (v, i) =>
              '#' +
              [1, 3, 5]
                .map((j) =>
                  round(
                    parseInt(v.slice(j, j + 2), 16) * (1 - t) + parseInt(colors[b][i].slice(j, j + 2), 16) * t
                  )
                    .toString(16)
                    .padStart(2, '0')
                )
                .join('')
          );
        }
      }
      this.p = p;
      const phase = this.hour;
      const gradient = (a, b, stops) => {
        const grad = g.createLinearGradient(0, a, 0, b);
        stops.forEach((v, i) => grad.addColorStop(i / (stops.length - 1), v));
        return grad;
      };
      function dot(x, y, R, color) {
        g.fillStyle = color;
        g.beginPath();
        g.arc(x, y, R, 0, PI * 2);
        g.fill();
      }
      function polygon(points, color) {
        g.fillStyle = color;
        g.beginPath();
        for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
        g.closePath();
        g.fill();
      }
      function box(X, Y, W, H, C) {
        g.fillStyle = C;
        g.fillRect(X, Y, W, H);
      }
      const night = phase === 3,
        bright = phase === 1;
      box(0, 0, w, y, gradient(0, y, [night ? '#060e2b' : p[0], night ? p[0] : p[1], p[2]]));
      const sun = (this.sun = w * (w < h ? 0.659 : 0.684));
      const sy = y * [0.5, 0.34, 0.58, 0.44][phase];
      const radius = r * (night ? 45 : 76);
      const halo = g.createRadialGradient(sun, sy, radius * 0.39, sun, sy, 425 * r);
      halo.addColorStop(0, p[3] + 'cf');
      halo.addColorStop(0.58, p[2] + '58');
      halo.addColorStop(1, p[2] + '00');
      dot(sun, sy, 425 * r, halo);
      if (k !== 'storm') dot(sun, sy, radius, p[3]);
      if (k === 'glow')
        for (let i = 0; i < 5; i++) {
          g.strokeStyle = p[3] + '55';
          g.lineWidth = (i === 1 ? 5 : 1) * r;
          g.beginPath();
          g.arc(sun, sy, (125 + i * 10) * r, 0, 2 * PI);
          g.stroke();
        }
      for (let i = 0; i < 330; i++) dot(rand() * w, rand() * y, rand() * r * 1.5, p[3] + (night ? 'd3' : '56'));
      // Soft streaks of high cloud and distant fog.
      for (let i = 0; i < 186; i++) {
        const x = rand() * w,
          H = rand() * y * 0.89;
        g.globalAlpha = 0.02 + 0.12 * rand();
        g.beginPath();
        g.ellipse(
          x,
          H,
          (19 + rand() * 182) * r,
          (1 + rand() ** 3 * (k === 'storm' ? 36 : 12)) * r,
          -0.045,
          0,
          PI * 2
        );
        g.fillStyle = k === 'storm' ? p[6] : p[3];
        g.fill();
      }
      g.globalAlpha = 1;
      // Fractal ridge profiles; front layers grow individual firs.
      function fir(x, Y, size, color) {
        box(x - size * 0.019, Y - size, size * 0.039, size, color);
        for (let j = 1; j < 10; j++) {
          const a = j * size * 0.019,
            b = Y - size + j * 0.095 * size;
          polygon(
            [
              x,
              b - 0.208 * size,
              x - a * (0.6 + rand() * 0.5),
              b,
              x,
              b - 0.04 * size,
              x + a * (0.5 + rand() * 0.6),
              b,
            ],
            color
          );
          if (k === 'snow')
            polygon([x, b - 0.202 * size, x - a * 0.85, b, x - a * 0.15, b - 0.09 * size], p[3] + '87');
        }
      }
      for (let layer = 0; layer < 7; layer++) {
        const offset = rand() * 16,
          levels = Float32Array.from({ length: 1000 }, rand);
        const col = [p[4], p[4], p[5], p[5], p[6], p[6], p[6]][layer];
        g.globalAlpha = [0.36, 0.63, 0.54, 0.76, 0.63, 0.84, 1][layer];
        const ridge = (X) => {
          const u = X / w;
          let height = (0.074 + 0.37 * abs(sin((u - 0.675) * 4 + sin(layer) * 0.47))) * y * (1 - layer * 0.113);
          for (let j = 0; j < 8; j++) {
            const scale = 2 ** j,
              at = (u + 1) * scale * 5 + offset,
              n = floor(at),
              f = at - n;
            height +=
              ((levels[n % 999] * (1 - f) + levels[(n + 1) % 999] * f - 0.5) * y * 0.23) / scale ** 0.84;
          }
          return min(y, y - height + y * 0.021 * layer);
        };
        const H = new Float32Array(w);
        for (let x = 0; x < w; x++) {
          H[x] = ridge(x);
          box(x, H[x], 1, y - H[x] + 1, col);
        }
        if (layer > 2)
          for (let i = 0; i < w / (r * 2.3); i++) {
            const x = floor(rand() * w);
            if (H[x] < y - 8 * r) fir(x, H[x] + 3 * r, r * (7 + rand() ** 3 * 53) * (layer - 2) * 0.29, col);
          }
        g.globalAlpha = 1;
        if (layer < 6)
          box(
            0,
            y * 0.45,
            w,
            y * 0.55,
            gradient(y * 0.45, y, [p[2] + '00', p[2] + (k === 'fog' ? 'a4' : '53')])
          );
      }
      const X = (this.house = round(w * 0.777));
      box(X - 64 * r, y - 5 * r, w - X + 64 * r, 5 * r, p[6]);
      for (let j = 0; j < 16; j++) fir(X + (58 + rand() * 233) * r, y, (26 + rand() * 99) * r, p[6]);
      g.save();
      g.translate(X, y);
      g.scale(r, r);
      box(-28, -39, 76, 36, '#522a32');
      box(-28, -39, 33, 36, '#a44735');
      polygon([-34, -37, -9, -63, 35, -63, 54, -37], k === 'snow' ? p[3] : p[6]);
      polygon([-28, -36, -10, -59, 7, -36], '#c35231');
      box(28, -72, 6, 22, p[6]);
      for (let i = -2; i <= 3; i++) {
        box(i * 12, -30, 8, 13, '#ffae36');
        box(i * 12 + 3, -30, 1, 13, '#a35531');
        box(i * 12, -25, 8, 1, '#a35531');
      }
      box(-11, -14, 9, 12, '#ffcb62');
      g.restore();
      if (phase === 3 || phase === 0) box(0, 0, w, y, phase === 3 ? '#00143455' : '#424c8629');
      if (bright) box(0, 0, w, y, p[3] + '16');
      const grain = g.getImageData(0, 0, w, y);
      for (let i = 0; i < grain.data.length; i += 4) {
        const b = (rand() - 0.5) * 20;
        for (let j = 0; j < 3; j++) grain.data[i + j] += b;
      }
      g.putImageData(grain, 0, 0);
      this.draw();
    }
    draw() {
      const { c, w, h, y, t, p, spec, back, house, sun } = this,
        k = spec.familyKey,
        r = min(w, h) / 850;
      c.drawImage(back, 0, 0);
      c.fillStyle = p[6];
      c.fillRect(0, y, w, h - y);
      c.globalAlpha = 0.76;
      const step = max(1, floor(r * 1.8));
      for (let j = 0; j < h - y; j += step) {
        const a = j / (h - y),
          x = (sin(j * 0.45 + t * 2) + cos(j * 0.077 + t) + sin(j * 1.39 + t)) * (0.45 + 6 * a) * r;
        c.drawImage(
          back,
          0,
          max(0, y - step - floor(j * min(1, (y - 1) / (h - y)))),
          w,
          step,
          x - 7 * r,
          y + j,
          w + 14 * r,
          step
        );
      }
      c.globalAlpha = 1;
      let seed = spec.seed || 56;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      function line(x, Y, X, B, color, l) {
        c.strokeStyle = color;
        c.lineWidth = l;
        c.beginPath();
        c.moveTo(x, Y);
        c.lineTo(X, B);
        c.stroke();
      }
      for (let i = 0; i < 530; i++) {
        const a = rnd(),
          Y = y + a * (h - y),
          X = (i % 3 ? sun : house) + (rnd() - 0.5) * (i % 3 ? 154 : 90) * r * (a + 0.33);
        c.globalAlpha = 0.22 + 0.21 * sin(i + t * 2);
        line(X, Y, X + rnd() * 24 * r, Y, i % 3 ? p[3] : '#ffae57', r);
      }
      c.globalAlpha = 1;
      if (k === 'storm' && !reduced.matches) {
        const phase = t % 6;
        if (phase < 0.67) {
          c.globalAlpha = 0.6 * (1 - phase / 0.67);
          let x = w * 0.58,
            Y = 0;
          for (let i = 0; i < 21; i++) {
            const tx = x + sin(21 * i + floor(t / 6)) * 39 * r;
            line(x, Y, tx, Y + y / 26, '#fff6ff', r * 2.3);
            x = tx;
            Y += y / 26;
          }
          c.globalAlpha = 1;
        }
      }
      for (
        let i = 0;
        i < { rain: 520, snow: 430, wind: 108, ash: 185, glow: 90, fog: 23, storm: 540 }[k];
        i++
      ) {
        const f = rnd(),
          speed = 0.31 + f;
        let x = rnd() * w,
          Y = rnd() * h;
        if (k === 'fog') {
          c.globalAlpha = 0.041;
          c.beginPath();
          c.ellipse(
            ((x + t * 22 * r) % (w * 1.6)) - w * 0.3,
            y * (0.71 + f * 0.32),
            w * 0.33,
            7 * r + f * 11 * r,
            0,
            0,
            2 * PI
          );
          c.fillStyle = p[3];
          c.fill();
          continue;
        }
        if (k === 'wind') {
          x = (x + t * 94 * r * speed) % (w + 100 * r);
          Y += sin(i + t * 2) * 22 * r;
          c.globalAlpha = 0.75;
          c.beginPath();
          c.ellipse(x, Y, r * 7 * speed, r * 2.2, sin(i + t * 3), 0, PI * 2);
          c.fillStyle = i % 2 ? p[3] : p[4];
          c.fill();
          continue;
        }
        if (k === 'rain' || k === 'storm') {
          Y = (Y + t * 520 * r * speed) % h;
          x -= Y * 0.15;
          line((x + w) % w, Y, ((x + w) % w) - 3 * r, Y + 22 * r * speed, '#cee7f04a', r * f + 0.45);
        } else {
          Y = (((Y + t * r * speed * (k === 'snow' ? 49 : -16)) % h) + h) % h;
          x += sin(t + i) * 16 * r;
          c.globalAlpha = 0.54 + 0.38 * sin(t * 1.5 + i);
          c.fillStyle = k === 'ash' ? '#ffb440' : p[3];
          c.beginPath();
          c.arc(x, Y, (1 + f * 2.1) * r, 0, 2 * PI);
          c.fill();
        }
      }
      c.globalAlpha = 1;
      for (const wave of this.waves) {
        const f = (t - wave.start) / 2;
        if (f >= 1) continue;
        c.globalAlpha = 1 - f;
        c.strokeStyle = p[3];
        c.lineWidth = r;
        for (let j = 1; j <= 3; j++) {
          c.beginPath();
          c.ellipse(wave.x, wave.y, 76 * r * f * j, 14 * r * f * j, 0, 0, 2 * PI);
          c.stroke();
        }
      }
      c.globalAlpha = 1;
    }
  }
  function round(x) {
    return Math.max(1, Math.round(x));
  }
  window.Lake = Lake;
  class WeatherSound {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.padFilter = null;
      this.padGain = null;
      this.noiseFilter = null;
      this.noiseGain = null;
      this.oscillators = [];
      this.delay = null;
      this.delayFeedback = null;
      this.delayGain = null;
      this.active = false;
      this.spec = null;
      this.noiseSource = null;
    }

    init() {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;
      this.ctx = new AudioContextClass();
      const ctx = this.ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 0.0001;
      this.master.connect(ctx.destination);

      this.padFilter = ctx.createBiquadFilter();
      this.padFilter.type = 'lowpass';
      this.padFilter.frequency.value = 500;
      this.padFilter.Q.value = 0.6;

      this.padGain = ctx.createGain();
      this.padGain.gain.value = 0.016;
      this.padFilter.connect(this.padGain);
      this.padGain.connect(this.master);

      this.delay = ctx.createDelay(1.2);
      this.delay.delayTime.value = 0.47;
      this.delayFeedback = ctx.createGain();
      this.delayFeedback.gain.value = 0.22;
      this.delayGain = ctx.createGain();
      this.delayGain.gain.value = 0.22;
      this.padGain.connect(this.delay);
      this.delay.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delay);
      this.delay.connect(this.delayGain);
      this.delayGain.connect(this.master);

      const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
      this.noiseSource = ctx.createBufferSource();
      this.noiseSource.buffer = buffer;
      this.noiseSource.loop = true;
      this.noiseFilter = ctx.createBiquadFilter();
      this.noiseFilter.type = 'lowpass';
      this.noiseFilter.frequency.value = 400;
      this.noiseGain = ctx.createGain();
      this.noiseGain.gain.value = 0.012;
      this.noiseSource.connect(this.noiseFilter);
      this.noiseFilter.connect(this.noiseGain);
      this.noiseGain.connect(this.master);
      this.noiseSource.start();

      for (let i = 0; i < 3; i += 1) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.value = 98 * [1, 1.5, 2][i];
        osc.detune.value = (i - 1) * 4;
        gain.gain.value = i === 0 ? 0.48 : 0.14;
        osc.connect(gain);
        gain.connect(this.padFilter);
        osc.start();
        this.oscillators.push({ osc: osc, gain: gain });
      }

      this.updateSpec(this.spec);
      return true;
    }

    enable() {
      if (!this.ctx && !this.init()) return false;
      this.active = true;
      if (this.ctx.state === 'suspended') {
        const resuming = this.ctx.resume();
        if (resuming && typeof resuming.catch === 'function') {
          resuming.catch(function () {
            /* a browser may still block audio; the scene stays silent */
          });
        }
      }
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(0.62, this.ctx.currentTime, 0.4);
      return true;
    }

    disable() {
      this.active = false;
      if (!this.ctx) return;
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.28);
    }

    updateSpec(spec) {
      this.spec = spec;
      if (!this.ctx || !spec) return;
      const family = window.YHJ_DATA.FAMILIES[spec.familyKey];
      if (!family || !family.audio) return;
      const config = family.audio;
      const now = this.ctx.currentTime;
      const root = config.root * (0.94 + ((spec.seed % 37) / 37) * 0.12);
      this.oscillators.forEach((item, index) => {
        const ratio = config.chord[index % config.chord.length];
        item.osc.frequency.setTargetAtTime(root * ratio, now, 0.55);
      });
      this.padFilter.frequency.setTargetAtTime(config.cutoff * 1.7, now, 0.6);
      this.padGain.gain.setTargetAtTime(config.padGain, now, 0.7);
      this.noiseFilter.type = config.noiseType;
      this.noiseFilter.frequency.setTargetAtTime(config.cutoff, now, 0.7);
      this.noiseGain.gain.setTargetAtTime(config.noiseGain, now, 0.7);
    }

    chime(spec) {
      if (!this.active || !this.ctx || !spec) return;
      const family = window.YHJ_DATA.FAMILIES[spec.familyKey];
      if (!family) return;
      const ctx = this.ctx;
      const now = ctx.currentTime + 0.02;
      const base = family.audio.root * 2;
      const scale = [0, 2, 4, 7, 9, 12, 14, 16];
      const notes = [0, 1, 2].map((i) => scale[(spec.seed + i * 3) % scale.length]);
      notes.forEach((semitone, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = base * Math.pow(2, semitone / 12);
        const at = now + index * 0.12;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.035 / (index + 1), at + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 2.1);
        osc.connect(gain);
        gain.connect(this.master);
        gain.connect(this.delay);
        osc.start(at);
        osc.stop(at + 2.2);
      });
    }
  }

  window.WeatherSound = WeatherSound;
})();
