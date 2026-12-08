// sound.js — 100% procedural WebAudio: kick, whistle, crowd murmur/cheer, cards, booms
// SPDX-License-Identifier: MIT
export class Sound {
  constructor() {
    this.ok = false;
    try {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.7;
        this.master.connect(this.ctx.destination);
        this.ok = true;
        this._murmur();
      }
    } catch (e) { this.ok = false; }
  }
  resume() { if (this.ok && this.ctx.state === 'suspended') this.ctx.resume(); }

  _noiseBuf(sec = 1) {
    const ctx = this.ctx, buf = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  _noise(dur, { freq = 800, q = 1, gain = 0.3, type = 'lowpass', attack = 0.01 } = {}) {
    if (!this.ok) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this._noiseBuf(dur + 0.05);
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t); src.stop(t + dur + 0.05);
  }
  _tone(freq, dur, { type = 'sine', gain = 0.2, slideTo } = {}) {
    if (!this.ok) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  _murmur() {
    // continuous filtered crowd bed, gain driven by Crowd level
    if (!this.ok) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = this._noiseBuf(2); src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.4;
    this.crowdGain = ctx.createGain(); this.crowdGain.gain.value = 0.05;
    src.connect(f).connect(this.crowdGain).connect(this.master);
    src.start();
  }
  setCrowd(level) {
    if (this.ok) this.crowdGain.gain.value = 0.03 + level * 0.12;
  }

  kick(power = 1) { this._noise(0.09, { freq: 300, gain: 0.4 * power }); this._tone(140, 0.08, { slideTo: 60, gain: 0.3 }); }
  whistle(long = false) {
    if (!this.ok) return;
    const dur = long ? 0.9 : 0.35;
    this._tone(2350, dur, { type: 'square', gain: 0.12 });
    this._tone(2790, dur, { type: 'square', gain: 0.08 });
  }
  cheer() { this._noise(2.2, { freq: 900, q: 0.5, gain: 0.55, type: 'bandpass', attack: 0.15 }); this.decayFix(); }
  card() { this._tone(880, 0.15, { type: 'triangle', gain: 0.25 }); this._tone(660, 0.2, { type: 'triangle', gain: 0.2 }); }
  boom() { this._tone(90, 0.7, { slideTo: 30, gain: 0.5 }); this._noise(0.6, { freq: 200, gain: 0.5 }); }
  goal() { this.cheer(); this._tone(523, 0.5, { gain: 0.2 }); this._tone(659, 0.5, { gain: 0.18 }); this._tone(784, 0.8, { gain: 0.2 }); }
  decayFix() {}
}
