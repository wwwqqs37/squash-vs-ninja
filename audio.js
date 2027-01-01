// 程序化 Web Audio 音效引擎（无外部音频依赖）
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, endFreq, dur, type = 'triangle', vol = 0.18, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), t + dur);
    }
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, filterFreq = 800, vol = 0.14, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  hit(heavy = false) {
    if (heavy) {
      this.tone(170, 42, 0.2, 'sawtooth', 0.26);
      this.noise(0.16, 480, 0.24);
    } else {
      this.tone(240, 80, 0.09, 'triangle', 0.18);
      this.noise(0.07, 1100, 0.14);
    }
  }

  guard() {
    this.tone(620, 320, 0.08, 'square', 0.09);
    this.noise(0.05, 1900, 0.08);
  }

  whoosh() {
    this.noise(0.13, 1400, 0.09);
    this.tone(360, 140, 0.12, 'sine', 0.06);
  }

  jump() {
    this.tone(180, 420, 0.12, 'sine', 0.1);
  }

  slam() {
    this.tone(130, 30, 0.36, 'sawtooth', 0.3);
    this.noise(0.28, 280, 0.28);
  }

  energy() {
    this.tone(420, 880, 0.16, 'sine', 0.13);
    this.tone(660, 260, 0.2, 'triangle', 0.1, 0.05);
  }

  thunder() {
    this.noise(0.32, 2200, 0.26);
    this.tone(860, 90, 0.28, 'sawtooth', 0.18);
  }

  sub() {
    // 木桩替身“砰”声
    this.noise(0.18, 950, 0.22);
    this.tone(340, 120, 0.11, 'square', 0.12);
    this.tone(520, 760, 0.1, 'sine', 0.1, 0.06);
  }

  armor() {
    this.tone(220, 440, 0.18, 'triangle', 0.15);
    this.tone(330, 660, 0.22, 'sine', 0.14, 0.05);
  }

  ultCutin() {
    this.tone(196, 98, 0.45, 'sawtooth', 0.22);
    this.tone(392, 587, 0.38, 'triangle', 0.18, 0.06);
    this.tone(587, 784, 0.45, 'sine', 0.16, 0.14);
  }

  bean() {
    this.tone(720, 1080, 0.12, 'sine', 0.11);
  }

  ko() {
    this.tone(160, 45, 0.7, 'sawtooth', 0.28);
    this.noise(0.45, 360, 0.22);
    this.tone(330, 220, 0.55, 'triangle', 0.14, 0.12);
  }

  bell() {
    this.tone(523, 520, 0.4, 'triangle', 0.18);
    this.tone(784, 780, 0.45, 'sine', 0.14, 0.04);
  }
}

window.sound = new SoundEngine();
