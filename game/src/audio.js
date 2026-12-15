// Synthesised sound effects for Twinlight — oscillators only,
// no audio files and no network.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    return true;
  }

  tone(freq, startIn, duration, type, volume, slideTo) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + startIn;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume || 0.16, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  click() {
    this.tone(660, 0, 0.07, 'triangle', 0.1);
  }

  // A rising two-note chime; pitch climbs with the streak.
  found(streak) {
    const base = 523 * Math.pow(2, Math.min(8, streak) / 12);
    this.tone(base, 0, 0.16, 'sine', 0.18);
    this.tone(base * 1.5, 0.07, 0.22, 'sine', 0.18);
    this.tone(base * 2, 0.14, 0.26, 'triangle', 0.1);
  }

  wrong() {
    this.tone(180, 0, 0.22, 'sawtooth', 0.1, 120);
    this.tone(95, 0, 0.24, 'square', 0.05, 70);
  }

  hint() {
    this.tone(880, 0, 0.14, 'sine', 0.12);
    this.tone(1174, 0.1, 0.2, 'sine', 0.12);
  }

  tick() {
    this.tone(1046, 0, 0.05, 'square', 0.045);
  }

  levelClear() {
    [523, 659, 784, 1046].forEach((f, i) => {
      this.tone(f, i * 0.11, 0.3, 'triangle', 0.16);
    });
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => {
      this.tone(f, i * 0.17, 0.34, 'triangle', 0.15);
    });
  }

  fanfare() {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => {
      this.tone(f, i * 0.13, 0.42, 'triangle', 0.17);
    });
    this.tone(262, 0, 0.9, 'sine', 0.1);
    this.tone(392, 0.26, 0.9, 'sine', 0.09);
  }
}
