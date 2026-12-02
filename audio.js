(function (global) {
  'use strict';

  const STORAGE_MUTE_KEY = 'potion_panic_muted';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = this._loadMuted();
    }

    _loadMuted() {
      try {
        return localStorage.getItem(STORAGE_MUTE_KEY) === '1';
      } catch (_) {
        return false;
      }
    }

    _saveMuted() {
      try {
        localStorage.setItem(STORAGE_MUTE_KEY, this.muted ? '1' : '0');
      } catch (_) {
        // Ignore storage restrictions
      }
    }

    unlock() {
      if (this.muted) return;
      try {
        if (!this.ctx) {
          const AudioCtx = global.AudioContext || global.webkitAudioContext;
          if (!AudioCtx) return;
          this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      } catch (_) {
        // Audio unavailable
      }
    }

    isMuted() {
      return this.muted;
    }

    toggleMute() {
      this.muted = !this.muted;
      this._saveMuted();
      if (!this.muted) {
        this.unlock();
        this.playClick();
      }
      return this.muted;
    }

    _canPlay() {
      if (this.muted) return false;
      this.unlock();
      return Boolean(this.ctx && this.ctx.state !== 'closed');
    }

    _tone(freq, duration, type = 'sine', volume = 0.14, delay = 0, endFreq = null) {
      if (!this._canPlay()) return;
      const ctx = this.ctx;
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
      }

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + duration + 0.02);
    }

    playClick() {
      this._tone(540, 0.06, 'triangle', 0.09, 0, 680);
    }

    playToss(ingIndex, countInCauldron) {
      // Pentatonic base notes + slight lift per cauldron slot
      const notes = [523.25, 587.33, 659.25, 783.99, 880.0];
      const base = notes[ingIndex % notes.length] * (1 + (countInCauldron - 1) * 0.06);
      // Liquid plop
      this._tone(210, 0.09, 'sine', 0.14, 0, 440);
      // Magical chime
      this._tone(base, 0.19, 'triangle', 0.12, 0.04, base * 1.03);
    }

    playDump() {
      this._tone(360, 0.14, 'sawtooth', 0.06, 0, 130);
      this._tone(220, 0.18, 'sine', 0.09, 0.04, 95);
    }

    playServeSuccess(combo) {
      const lift = Math.min(combo, 5) * 28;
      this._tone(523.25 + lift, 0.14, 'triangle', 0.13, 0);
      this._tone(659.25 + lift, 0.16, 'triangle', 0.13, 0.06);
      this._tone(783.99 + lift, 0.2, 'sine', 0.14, 0.12);
      this._tone(1046.5 + lift, 0.28, 'sine', 0.12, 0.18);
    }

    playWrong() {
      this._tone(210, 0.14, 'sawtooth', 0.09, 0, 165);
      this._tone(155, 0.22, 'sawtooth', 0.09, 0.11, 110);
    }

    playCustomerArrive() {
      // Soft shop door bell
      this._tone(880, 0.12, 'sine', 0.07, 0);
      this._tone(1174.66, 0.2, 'sine', 0.07, 0.07);
    }

    playCustomerLeave() {
      this._tone(330, 0.16, 'triangle', 0.13, 0, 260);
      this._tone(246.94, 0.28, 'triangle', 0.13, 0.14, 175);
    }

    playLevelUp() {
      const seq = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      seq.forEach((f, idx) => {
        this._tone(f, 0.22, 'triangle', 0.11, idx * 0.065);
      });
    }

    playGameOver() {
      const seq = [392.0, 349.23, 311.13, 261.63];
      seq.forEach((f, idx) => {
        this._tone(f, 0.34, 'triangle', 0.12, idx * 0.14, f * 0.96);
      });
    }
  }

  global.SoundEngine = SoundEngine;
})(window);
