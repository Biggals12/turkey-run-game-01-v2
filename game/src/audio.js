// Procedural WebAudio: every sound is synthesized, no audio files.
// A tiny step sequencer plays a plucky bassline while running.
export class AudioSys {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
    this.musicTimer = null;
    this.step = 0;
  }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
    } catch (e) { this.ctx = null; }
  }
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }
  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  _noise(dur, vol, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = filterFreq || 1200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t);
  }
  sfx(name) {
    if (!this.ctx) return;
    switch (name) {
      case 'jump': this._tone(300, 0.16, 'square', 0.10, 620); break;
      case 'flap': this._noise(0.12, 0.12, 900); this._tone(420, 0.1, 'triangle', 0.08, 700); break;
      case 'land': this._noise(0.08, 0.10, 500); break;
      case 'corn': this._tone(880, 0.07, 'sine', 0.14); setTimeout(() => this._tone(1320, 0.09, 'sine', 0.12), 55); break;
      case 'golden': [660, 880, 1320].forEach((f, i) => setTimeout(() => this._tone(f, 0.1, 'sine', 0.14), i * 60)); break;
      case 'relic': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this._tone(f, 0.12, 'triangle', 0.13), i * 55)); break;
      case 'hit': this._tone(160, 0.25, 'sawtooth', 0.2, 60); this._noise(0.2, 0.18, 700); break;
      case 'gobble': [500, 380, 460, 340].forEach((f, i) => setTimeout(() => this._tone(f, 0.09, 'square', 0.09), i * 90)); break;
      case 'spotted': this._tone(220, 0.12, 'sawtooth', 0.16, 440); setTimeout(() => this._tone(440, 0.14, 'sawtooth', 0.16, 220), 120); break;
      case 'hide': this._noise(0.25, 0.08, 600); break;
      case 'leg': [392, 523, 659].forEach((f, i) => setTimeout(() => this._tone(f, 0.12, 'triangle', 0.13), i * 70)); break;
      case 'boss': this._tone(110, 0.4, 'sawtooth', 0.18, 55); break;
      case 'escape': [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => this._tone(f, 0.22, 'triangle', 0.14), i * 110)); break;
      case 'caught': [400, 350, 300, 200].forEach((f, i) => setTimeout(() => this._tone(f, 0.25, 'sawtooth', 0.14), i * 160)); break;
      case 'click': this._tone(700, 0.05, 'square', 0.08); break;
      default: break;
    }
  }
  musicStart() {
    if (!this.ctx || this.musicTimer) return;
    const bass = [110, 0, 130.8, 0, 98, 0, 146.8, 0, 110, 0, 130.8, 0, 164.8, 146.8, 130.8, 98];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const f = bass[this.step % bass.length];
      this.step++;
      if (f) this._tone(f, 0.22, 'triangle', 0.07);
    }, 170);
  }
  musicStop() {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }
}
