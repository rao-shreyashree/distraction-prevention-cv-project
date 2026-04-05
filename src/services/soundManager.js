/**
 * soundManager.js
 * ─────────────────────────────────────────────────────────────
 * Singleton service for all in-app sound effects.
 * Uses Web Audio API synthesis — no audio files required.
 * All sounds are soft and non-jarring to match the warm UI theme.
 *
 * Usage:
 *   import { soundManager } from './soundManager';
 *   soundManager.playAlert();
 *   soundManager.playAchievement();
 *   soundManager.setMuted(true);
 * ─────────────────────────────────────────────────────────────
 */

class SoundManager {
  constructor() {
    this._ctx    = null;
    this._muted  = false;
    this._volume = 0.6;   // master volume scalar (0–1)
  }

  // ── Lazy AudioContext init ─────────────────────────────────
  // Must be triggered by a user gesture the first time.
  _getCtx() {
    if (this._ctx && this._ctx.state !== 'closed') {
      if (this._ctx.state === 'suspended') this._ctx.resume();
      return this._ctx;
    }
    try {
      this._ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn('[SoundManager] AudioContext unavailable:', e);
      return null;
    }
    return this._ctx;
  }

  // ── Low-level helpers ──────────────────────────────────────

  /**
   * Play a single synthesised tone.
   * @param {object} opts
   * @param {number}   opts.freq      Hz
   * @param {number}   opts.duration  seconds
   * @param {number}   opts.volume    0–1
   * @param {string}   opts.type      OscillatorType
   * @param {number}   [opts.delay=0] seconds before onset
   */
  _tone({ freq, duration, volume, type = 'sine', delay = 0 }) {
    if (this._muted) return;
    const ctx = this._getCtx();
    if (!ctx) return;

    const gain = ctx.createGain();
    const osc  = ctx.createOscillator();

    osc.type            = type;
    osc.frequency.value = freq;

    const t = ctx.currentTime + delay;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume * this._volume, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  /**
   * Play multiple tones in sequence.
   * @param {Array<{freq,duration,volume,type,delay}>} notes
   */
  _sequence(notes) {
    notes.forEach(n => this._tone(n));
  }

  // ── Public sounds ──────────────────────────────────────────

  /**
   * Soft two-tone alert — gentle nudge, not a loud alarm.
   * Fires when a distraction is detected.
   */
  playAlert() {
    this._sequence([
      { freq: 660, duration: 0.18, volume: 0.07, type: 'sine',     delay: 0    },
      { freq: 520, duration: 0.22, volume: 0.06, type: 'sine',     delay: 0.14 },
    ]);
  }

  /**
   * Three-note ascending chime — used for achievements.
   */
  playAchievement() {
    this._sequence([
      { freq: 523, duration: 0.18, volume: 0.09, type: 'sine', delay: 0    },
      { freq: 659, duration: 0.18, volume: 0.09, type: 'sine', delay: 0.17 },
      { freq: 784, duration: 0.28, volume: 0.10, type: 'sine', delay: 0.34 },
    ]);
  }

  /**
   * Soft rising tone — session start confirmation.
   */
  playSessionStart() {
    this._sequence([
      { freq: 440, duration: 0.2, volume: 0.07, type: 'sine', delay: 0    },
      { freq: 550, duration: 0.2, volume: 0.07, type: 'sine', delay: 0.18 },
      { freq: 660, duration: 0.3, volume: 0.08, type: 'sine', delay: 0.36 },
    ]);
  }

  /**
   * Soft descending tone — session end.
   */
  playSessionEnd() {
    this._sequence([
      { freq: 660, duration: 0.2, volume: 0.07, type: 'sine', delay: 0    },
      { freq: 550, duration: 0.2, volume: 0.07, type: 'sine', delay: 0.18 },
      { freq: 440, duration: 0.3, volume: 0.07, type: 'sine', delay: 0.36 },
    ]);
  }

  /**
   * Very soft click — sensitivity change confirmation.
   */
  playClick() {
    this._tone({ freq: 880, duration: 0.08, volume: 0.04, type: 'sine' });
  }

  // ── Controls ───────────────────────────────────────────────

  setMuted(muted) {
    this._muted = muted;
  }

  isMuted() {
    return this._muted;
  }

  /**
   * @param {number} vol  0–1
   */
  setVolume(vol) {
    this._volume = Math.max(0, Math.min(1, vol));
  }

  getVolume() {
    return this._volume;
  }

  /**
   * Must be called from a user-gesture handler (click/keydown) at
   * least once to unlock AudioContext on iOS / some browsers.
   */
  unlock() {
    const ctx = this._getCtx();
    if (ctx?.state === 'suspended') ctx.resume();
  }
}

// Export singleton
export const soundManager = new SoundManager();
export default soundManager;
