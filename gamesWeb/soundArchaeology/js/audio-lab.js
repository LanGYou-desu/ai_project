'use strict';
// ============================================================
// 声音考古学 · 音频实验室引擎
// 信号链: AudioBufferSource → 去噪(WaveShaper) → 滤波(Biquad)
//         → 增益 → 主音量 → 分析器(Analyser) → 扬声器
// 支持: 变速 / 倒放 / 循环 / 五类滤波 / 去噪门 / 增益 / 进度
// ============================================================

class AudioLab {
  constructor(ctx, { silent = false } = {}) {
    this.ctx = ctx;

    this.buffer = null; // 正向 AudioBuffer
    this._revBuffer = null; // 倒放缓存
    this.src = null;
    this.playing = false;
    this.frac = 0; // 播放进度 0..1（正向时间轴）
    this.startedAt = 0;
    this.speed = 1;
    this.reversed = false;
    this.loop = false;
    this.range = null;

    // 节点链
    this.gate = ctx.createWaveShaper();
    this.gate.oversample = 'none';
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'allpass'; // 直通
    this.filter.frequency.value = 1000;
    this.filter.Q.value = 0.7;
    this.boost = ctx.createGain();
    this.boost.gain.value = 1;
    this.master = ctx.createGain();
    this.master.gain.value = 1;

    this.gate.connect(this.filter);
    this.filter.connect(this.boost);
    this.boost.connect(this.master);
    // 直接输出到扬声器；频谱/波形分析器由视图层自建（复用长生命周期
    // 的分析器节点在部分环境下会退化导致读不到信号）
    if (!silent) this.master.connect(ctx.destination);

    this.setGate(0.05, false);
    this.onEnded = null;
  }

  // ---------- 素材 ----------

  setClip(buffer) {
    this.pause();
    this.buffer = buffer;
    this.range = null;
    this.loop = false;
    this._revBuffer = null;
    this.frac = this.reversed ? 1 : 0;
    this.onClip?.(buffer);
  }

  get duration() {
    return this.buffer ? this.buffer.duration : 0;
  }

  _activeBuffer() {
    if (!this.reversed) return this.buffer;
    if (!this._revBuffer) {
      const b = this.buffer;
      const rev = this.ctx.createBuffer(b.numberOfChannels, b.length, b.sampleRate);
      for (let ch = 0; ch < b.numberOfChannels; ch++) {
        const src = b.getChannelData(ch);
        const dst = rev.getChannelData(ch);
        for (let i = 0; i < src.length; i++) dst[i] = src[src.length - 1 - i];
      }
      this._revBuffer = rev;
    }
    return this._revBuffer;
  }

  // ---------- 传输控制 ----------

  // All visible positions are in original recording time. Convert only at the audio node.
  bounds() {
    return this.loop && this.range ? this.range : [0, 1];
  }
  origin() {
    return this.bounds()[this.reversed ? 1 : 0];
  }
  play() {
    if (!this.buffer || this.playing) return;
    const [lo, hi] = this.bounds();
    if (this.reversed ? this.frac <= lo || this.frac > hi : this.frac < lo || this.frac >= hi)
      this.frac = this.origin();
    if (this.ctx.state === 'suspended') this.ctx.resume?.().catch(() => {});
    const data = this._activeBuffer();
    const src = this.ctx.createBufferSource();
    src.buffer = data;
    src.loop = this.loop;
    src.loopStart = (this.reversed ? 1 - hi : lo) * this.duration;
    src.loopEnd = (this.reversed ? 1 - lo : hi) * this.duration;
    src.playbackRate.value = this.speed;
    src.connect(this.gate);
    src.onended = () => {
      if (this.src !== src) return;
      src.disconnect?.();
      this.src = null;
      this.playing = false;
      this.frac = this.origin();
      this.onEnded?.();
    };
    const offset = (this.reversed ? 1 - this.frac : this.frac) * data.duration;
    src.start(0, Math.min(offset, Math.max(0, data.duration - 1 / data.sampleRate)));
    this.src = src;
    this.startedAt = this.ctx.currentTime;
    this.playing = true;
    this.onPlay?.();
  }

  pause() {
    if (!this.playing) return;
    this.frac = this.getFrac();
    this.playing = false;
    const src = this.src;
    this.src = null;
    if (src) {
      src.onended = null;
      src.stop();
      src.disconnect?.();
    }
  }

  stop() {
    this.pause();
    this.frac = this.origin();
  }

  getFrac() {
    if (!this.buffer) return 0;
    if (!this.playing || !this.src) return this.frac;
    const [lo, hi] = this.bounds();
    const elapsed = (Math.max(0, this.ctx.currentTime - this.startedAt) * this.speed) / this.duration;
    let distance = (this.reversed ? hi - this.frac : this.frac - lo) + elapsed;
    if (this.loop) distance %= hi - lo;
    return this.reversed ? Math.max(lo, hi - distance) : Math.min(hi, lo + distance);
  }

  seekFrac(value) {
    if (!Number.isFinite(value)) return;
    const resume = this.playing;
    this.pause();
    const [lo, hi] = this.bounds();
    this.frac = Math.max(lo, Math.min(hi, value));
    if (resume) this.play();
  }

  togglePlay() {
    if (this.playing) this.pause();
    else this.play();
  }

  setSpeed(rate) {
    if (!Number.isFinite(rate) || rate <= 0) return;
    if (this.playing) {
      this.frac = this.getFrac();
      this.startedAt = this.ctx.currentTime;
    }
    this.speed = rate;
    if (this.src) this.src.playbackRate.value = rate;
  }

  setReversed(value) {
    if (this.reversed === !!value) return;
    const resume = this.playing;
    this.pause();
    this.reversed = !!value;
    const [lo, hi] = this.bounds();
    if (this.frac <= lo || this.frac >= hi) this.frac = this.origin();
    if (resume) this.play();
  }

  setRange(a, b) {
    const resume = this.playing;
    this.pause();
    const lo = Math.max(0, Math.min(a, b)),
      hi = Math.min(1, Math.max(a, b));
    this.range =
      Number.isFinite(a) && Number.isFinite(b) && hi > lo && (hi - lo) * (this.buffer?.length || 0) >= 1
        ? [lo, hi]
        : null;
    this.loop = !!this.range;
    if (this.range) this.frac = this.origin();
    if (resume) this.play();
  }

  setLoop(value) {
    const resume = this.playing;
    this.pause();
    this.loop = !!value;
    if (!value) this.range = null;
    if (resume) this.play();
  }

  setFilterType(type) {
    this.filter.type = type; // 'allpass' 直通 / lowpass / highpass / bandpass / notch / peaking
  }

  setFilterFreq(hz) {
    this.filter.frequency.setTargetAtTime(hz, this.ctx.currentTime, 0.01);
  }

  setFilterQ(q) {
    this.filter.Q.setTargetAtTime(q, this.ctx.currentTime, 0.01);
  }

  setFilterGainDb(db) {
    this.filter.gain.setTargetAtTime(db, this.ctx.currentTime, 0.01);
  }

  // 去噪门：低于阈值的信号被压到 3%
  setGate(threshold, enabled) {
    const N = 4096;
    const curve = new Float32Array(N);
    const t = Math.max(0.001, Math.min(0.9, threshold));
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1)) * 2 - 1;
      const a = Math.abs(x);
      // Blend the threshold over a short soft knee to avoid a hard discontinuity.
      const mix = Math.min(1, Math.max(0, (a / t - 0.85) / 0.3));
      curve[i] = enabled ? x * (0.03 + 0.97 * mix * mix * (3 - 2 * mix)) : x;
    }
    this.gate.curve = curve;
  }

  setBoostDb(db) {
    this.boost.gain.setTargetAtTime(Math.pow(10, db / 20), this.ctx.currentTime, 0.01);
  }

  setMasterDb(db) {
    this.master.gain.setTargetAtTime(Math.pow(10, db / 20), this.ctx.currentTime, 0.01);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { AudioLab };
}
