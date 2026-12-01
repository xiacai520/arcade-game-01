// Prism Breaker — every sound is synthesised with WebAudio oscillators.
// No audio files, no network: the whole soundtrack is built at run time.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  // Browsers only allow audio after a user gesture; call from a key/click handler.
  ensure() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone({ freq = 440, to = null, seconds = 0.08, type = 'square', volume = 0.12, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  paddleHit() {
    this.tone({ freq: 220, to: 330, seconds: 0.06, type: 'square', volume: 0.1 });
  }

  wallHit() {
    this.tone({ freq: 180, seconds: 0.04, type: 'square', volume: 0.06 });
  }

  brickHit(hard) {
    this.tone({ freq: hard ? 520 : 660, to: 880, seconds: 0.07, type: 'triangle', volume: 0.14 });
  }

  prismSplit() {
    this.tone({ freq: 880, to: 1760, seconds: 0.16, type: 'sine', volume: 0.16 });
    this.tone({ freq: 1320, to: 660, seconds: 0.16, type: 'triangle', volume: 0.08, when: 0.05 });
  }

  powerUp() {
    [523, 659, 784, 1047].forEach((freq, i) =>
      this.tone({ freq, seconds: 0.09, type: 'sine', volume: 0.12, when: i * 0.06 }),
    );
  }

  laserShot() {
    this.tone({ freq: 1200, to: 300, seconds: 0.09, type: 'sawtooth', volume: 0.07 });
  }

  loseLife() {
    [392, 311, 233].forEach((freq, i) =>
      this.tone({ freq, seconds: 0.18, type: 'sawtooth', volume: 0.1, when: i * 0.14 }),
    );
  }

  waveClear() {
    [523, 659, 784, 1047, 1319].forEach((freq, i) =>
      this.tone({ freq, seconds: 0.12, type: 'triangle', volume: 0.12, when: i * 0.07 }),
    );
  }

  extraLife() {
    [784, 988, 1175, 1568].forEach((freq, i) =>
      this.tone({ freq, seconds: 0.1, type: 'sine', volume: 0.12, when: i * 0.05 }),
    );
  }

  gameOver() {
    [440, 415, 392, 370, 349].forEach((freq, i) =>
      this.tone({ freq, seconds: 0.22, type: 'triangle', volume: 0.11, when: i * 0.16 }),
    );
  }

  // A quiet two-bar bass loop while playing; a timer, not a file.
  startMusic() {
    if (!this.ctx || this.musicTimer !== null) return;
    const bass = [110, 0, 110, 0, 131, 0, 98, 0, 110, 0, 110, 0, 147, 131, 110, 0];
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const freq = bass[this.musicStep % bass.length];
      this.musicStep += 1;
      if (freq > 0) this.tone({ freq, seconds: 0.16, type: 'triangle', volume: 0.045 });
    }, 150);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
