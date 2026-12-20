export interface RadioStation {
  name: string;
  track: string;
  bpm: number;
  scale: number[];
  wave: OscillatorType;
}

export const RADIO_STATIONS: RadioStation[] = [
  {
    name: 'VICE SYNTH FM 104.8',
    track: 'Neon Flamingo Overdrive',
    bpm: 118,
    scale: [110, 130.81, 146.83, 164.81, 196.0, 220.0],
    wave: 'sawtooth'
  },
  {
    name: 'OCEAN BASS 98.2',
    track: 'Albor Sunset Cruise',
    bpm: 102,
    scale: [98.0, 116.54, 130.81, 146.83, 174.61, 196.0],
    wave: 'triangle'
  },
  {
    name: 'OUTLAW HEAT 107.5',
    track: 'Midnight Heist Chase',
    bpm: 132,
    scale: [82.41, 98.0, 110.0, 123.47, 146.83, 164.81],
    wave: 'square'
  },
  {
    name: 'RADIO OFF',
    track: 'Engine Pure Sound',
    bpm: 0,
    scale: [],
    wave: 'sine'
  }
];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSub: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  private stationIdx = 0;
  private radioActive = false;
  private beatStep = 0;
  private radioTimer = 0;
  private sirenPhase = 0;

  init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();

    // Persistent vehicle engine oscillators
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 55;

    this.engineSub = this.ctx.createOscillator();
    this.engineSub.type = 'triangle';
    this.engineSub.frequency.value = 27.5;

    this.engineOsc.connect(filter);
    this.engineSub.connect(filter);
    filter.connect(this.engineGain);
    this.engineGain.connect(this.ctx.destination);

    this.engineOsc.start();
    this.engineSub.start();

    // Police siren
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'triangle';
    this.sirenOsc.frequency.value = 650;
    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.ctx.destination);
    this.sirenOsc.start();
  }

  getCurrentStation(): RadioStation {
    return RADIO_STATIONS[this.stationIdx];
  }

  nextStation(): RadioStation {
    this.stationIdx = (this.stationIdx + 1) % RADIO_STATIONS.length;
    this.beatStep = 0;
    return this.getCurrentStation();
  }

  setRadioActive(active: boolean): void {
    this.radioActive = active;
  }

  update(dt: number, inVehicle: boolean, speedRatio: number, nitro: boolean, policeDistance: number | null): void {
    if (!this.ctx || !this.engineGain || !this.engineOsc || !this.engineSub) return;

    // Engine pitch & volume
    const targetVol = inVehicle ? 0.08 + Math.min(0.1, speedRatio * 0.08) : 0;
    this.engineGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.06);

    if (inVehicle) {
      const gearMod = (speedRatio * 3.2) % 1;
      const baseFreq = 46 + speedRatio * 95 + gearMod * 36 + (nitro ? 35 : 0);
      this.engineOsc.frequency.setTargetAtTime(baseFreq, this.ctx.currentTime, 0.05);
      this.engineSub.frequency.setTargetAtTime(baseFreq * 0.5, this.ctx.currentTime, 0.05);
    }

    // Police Siren modulation
    if (this.sirenGain && this.sirenOsc) {
      if (policeDistance !== null && policeDistance < 95) {
        this.sirenPhase += dt * 4.5;
        const atten = Math.max(0, 1 - policeDistance / 95);
        this.sirenGain.gain.setTargetAtTime(atten * 0.065, this.ctx.currentTime, 0.08);
        const freq = 640 + Math.sin(this.sirenPhase) * 240;
        this.sirenOsc.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.04);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
      }
    }

    // Procedural Synthwave Car Radio
    const st = this.getCurrentStation();
    if (this.radioActive && inVehicle && st.bpm > 0) {
      const stepDur = 60 / st.bpm / 2;
      this.radioTimer += dt;
      if (this.radioTimer >= stepDur) {
        this.radioTimer -= stepDur;
        this.playSynthStep(st);
      }
    }
  }

  private playSynthStep(st: RadioStation): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const step = this.beatStep++;

    // Kick on 0, 4
    if (step % 2 === 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.11);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    }

    // Bassline & arpeggio
    const bassNote = st.scale[step % st.scale.length];
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = st.wave;
    osc.frequency.setValueAtTime(step % 4 === 3 ? bassNote * 2 : bassNote, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(750 + Math.sin(step * 0.5) * 350, now);

    gain.gain.setValueAtTime(0.036, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playGunshot(heavy = false): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = heavy ? 0.26 : 0.14;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * (heavy ? 0.06 : 0.03)));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = heavy ? 520 : 1150;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.34 : 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  playExplosion(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.85;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.22));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.exponentialRampToValueAtTime(60, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.55, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  playCrash(intensity = 0.5): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.16);
    gain.gain.setValueAtTime(Math.min(0.28, intensity * 0.25), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playPickup(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.1, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.16);
      osc.connect(gain);
      gain.connect(this.ctx!.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.17);
    });
  }
}
