/**
 * Synthesized Web Audio sound effects and cheerful Candy-Land background music.
 * Zero external audio file dependencies.
 */
export class SoundEngine {
  constructor(settings) {
    this.settings = { ...settings };
    this.ctx = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.sfxGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain.connect(this.ctx.destination);
        this.musicGain.connect(this.ctx.destination);
        this._syncVolumes();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      if (this.settings.musicEnabled && !this.musicTimer) {
        this.startMusic();
      }
    } catch {
      // Audio unavailable
    }
  }

  updateSettings(settings) {
    this.settings = { ...this.settings, ...settings };
    this._syncVolumes();
    if (this.settings.musicEnabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  _syncVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.sfxGain.gain.setTargetAtTime(
      this.settings.sfxEnabled ? this.settings.sfxVolume : 0,
      now,
      0.02
    );
    this.musicGain.gain.setTargetAtTime(
      this.settings.musicEnabled ? this.settings.musicVolume * 0.35 : 0,
      now,
      0.05
    );
  }

  _tone(freq, duration, type = 'sine', gainVal = 0.25, delay = 0, target = 'sfx', endFreq = null) {
    if (!this.ctx) return;
    if (target === 'sfx' && !this.settings.sfxEnabled) return;
    if (target === 'music' && !this.settings.musicEnabled) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(target === 'music' ? this.musicGain : this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.unlock();
    this._tone(680, 0.06, 'triangle', 0.18, 0, 'sfx', 880);
  }

  playSwap() {
    this.unlock();
    this._tone(340, 0.11, 'sine', 0.18, 0, 'sfx', 540);
  }

  playInvalidSwap() {
    this.unlock();
    this._tone(210, 0.12, 'sawtooth', 0.1, 0, 'sfx', 150);
    this._tone(160, 0.14, 'triangle', 0.14, 0.07, 'sfx', 120);
  }

  playMatch(combo = 1) {
    this.unlock();
    // Pentatonic scale climb per combo chain
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
    const base = scale[Math.min(combo - 1, scale.length - 1)];
    this._tone(base, 0.16, 'sine', 0.24, 0, 'sfx', base * 1.12);
    this._tone(base * 1.5, 0.14, 'triangle', 0.14, 0.03, 'sfx');
  }

  playSpecialCreate() {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this._tone(n, 0.18, 'triangle', 0.2, i * 0.045, 'sfx');
    });
  }

  playExplosion() {
    this.unlock();
    this._tone(180, 0.28, 'sawtooth', 0.18, 0, 'sfx', 48);
    this._tone(420, 0.18, 'triangle', 0.18, 0.02, 'sfx', 90);
  }

  playRainbow() {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((n, i) => {
      this._tone(n, 0.22, 'sine', 0.18, i * 0.04, 'sfx');
    });
  }

  playBooster() {
    this.unlock();
    this._tone(300, 0.16, 'triangle', 0.24, 0, 'sfx', 720);
    this._tone(720, 0.2, 'sine', 0.2, 0.06, 'sfx', 1080);
  }

  playWin() {
    this.unlock();
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 880, 1046.5, 1318.5];
    fanfare.forEach((n, i) => {
      this._tone(n, i === fanfare.length - 1 ? 0.55 : 0.18, 'triangle', 0.24, i * 0.09, 'sfx');
    });
  }

  playLose() {
    this.unlock();
    const notes = [440, 392, 349.23, 293.66];
    notes.forEach((n, i) => {
      this._tone(n, 0.25, 'sine', 0.2, i * 0.13, 'sfx');
    });
  }

  startMusic() {
    if (!this.ctx || !this.settings.musicEnabled || this.musicTimer) return;
    // Playful, light sweet-fantasy melody loop (C major / F major lullaby bounce)
    const melody = [
      523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, null,
      698.46, 880.0, 1046.5, 880.0, 783.99, 659.25, 587.33, 659.25,
      587.33, 659.25, 783.99, 659.25, 523.25, null, 392.0, null,
    ];
    const bass = [
      261.63, null, null, null, 220.0, null, null, null,
      174.61, null, null, null, 196.0, null, null, null,
      174.61, null, null, null, 261.63, null, null, null,
      196.0, null, null, null, 261.63, null, null, null,
    ];

    const stepMs = 280;
    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || !this.settings.musicEnabled) return;
      const idx = this.musicStep % melody.length;
      const m = melody[idx];
      const b = bass[idx];
      if (m) this._tone(m, 0.28, 'sine', 0.16, 0, 'music');
      if (b) this._tone(b, 0.55, 'triangle', 0.14, 0, 'music');
      this.musicStep++;
    }, stepMs);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
