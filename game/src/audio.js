// Every sound is synthesised: water, birds, the reel's ratchet, the
// creak of a line about to give. Nothing loads, nothing phones home.
// Audio starts on the first user gesture, as browsers insist.

export class LakeAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.ambientOn = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.startAmbient();
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, { gain = 0.2, freq = 1200, q = 0.7, delay = 0, sweepTo = null } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t0);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }

  // A looping wash of filtered noise for the lake, plus slow swells.
  startAmbient() {
    if (!this.ctx || this.ambientOn) return;
    this.ambientOn = true;
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    const g = this.ctx.createGain();
    g.gain.value = 0.16;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(this.master);
    src.start();
    lfo.start();
  }

  birdChirp() {
    const base = 2400 + Math.random() * 900;
    this.tone(base, 0.14, { type: 'sine', gain: 0.045, slideTo: base * 1.35 });
    this.tone(base * 1.12, 0.11, { type: 'sine', gain: 0.04, slideTo: base * 0.9, delay: 0.17 });
  }

  castWhoosh(power) {
    this.noise(0.42, { gain: 0.13 + power / 100 * 0.12, freq: 700, sweepTo: 2600, q: 1.4 });
  }

  splash(big = false) {
    this.noise(big ? 0.5 : 0.3, { gain: big ? 0.34 : 0.2, freq: 1500, sweepTo: 420, q: 0.6 });
    this.tone(320, 0.18, { type: 'sine', gain: 0.06, slideTo: 140 });
  }

  nibble() {
    this.tone(880, 0.07, { type: 'sine', gain: 0.07, slideTo: 660 });
  }

  biteAlarm() {
    this.tone(1240, 0.12, { type: 'square', gain: 0.07 });
    this.tone(1560, 0.16, { type: 'square', gain: 0.07, delay: 0.11 });
  }

  hookSet() {
    this.noise(0.16, { gain: 0.2, freq: 2400, sweepTo: 900, q: 1.2 });
    this.tone(520, 0.14, { type: 'triangle', gain: 0.12, slideTo: 780 });
  }

  reelClick() {
    this.noise(0.03, { gain: 0.055, freq: 3200, q: 3 });
  }

  tensionCreak(frac) {
    this.tone(140 + frac * 260, 0.16, { type: 'sawtooth', gain: 0.028 + frac * 0.05, slideTo: 120 + frac * 300 });
  }

  snap() {
    this.noise(0.12, { gain: 0.3, freq: 3800, q: 2 });
    this.tone(190, 0.4, { type: 'triangle', gain: 0.14, slideTo: 70, delay: 0.05 });
  }

  landedFanfare(rare) {
    const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784];
    notes.forEach((n, i) => this.tone(n, 0.34, { type: 'triangle', gain: 0.13, delay: i * 0.11 }));
    this.splash(true);
  }

  coin() {
    this.tone(1560, 0.09, { type: 'square', gain: 0.045 });
    this.tone(2090, 0.16, { type: 'square', gain: 0.045, delay: 0.07 });
  }

  denied() {
    this.tone(220, 0.18, { type: 'square', gain: 0.06, slideTo: 170 });
  }

  uiClick() {
    this.tone(700, 0.05, { type: 'sine', gain: 0.05, slideTo: 900 });
  }
}
