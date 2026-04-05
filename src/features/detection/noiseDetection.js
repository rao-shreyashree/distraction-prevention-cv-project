/**
 * noiseDetection.js
 * ─────────────────────────────────────────────────────────────
 * Web Audio API microphone analyser.
 * Computes RMS volume level (0–1) and exposes a smoothed value
 * so brief spikes don't immediately trigger an alert.
 *
 * Usage:
 *   const nd = new NoiseDetector(onResult);
 *   await nd.init(mediaStream);    // pass the existing getUserMedia stream
 *   nd.tick();                     // call every animation frame (or on interval)
 *   nd.destroy();
 * ─────────────────────────────────────────────────────────────
 */

/** Exponential smoothing factor (0 = no smoothing, 1 = frozen) */
const SMOOTHING = 0.82;

/** FFT size — power of 2, smaller = faster, less frequency resolution */
const FFT_SIZE = 256;

/** Gain applied to raw RMS before clamping to [0,1] */
const GAIN = 9;

/**
 * Compute RMS (root-mean-square) amplitude from a Float32 PCM buffer.
 * Returns a value in [0, 1] after applying GAIN.
 */
function rms(buffer) {
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) {
    sum += buffer[i] * buffer[i];
  }
  return Math.min(1, Math.sqrt(sum / buffer.length) * GAIN);
}

/**
 * Compute a rough speech/voice probability based on energy distribution.
 * Looks at the ratio of mid-frequency energy vs total energy.
 * Very rough heuristic — useful for distinguishing speech from background hum.
 *
 * @param {Uint8Array} freqData   getByteFrequencyData output
 * @returns {number} 0–1
 */
function voiceProbability(freqData) {
  if (!freqData || freqData.length === 0) return 0;
  const total   = freqData.reduce((a, v) => a + v, 0);
  if (total === 0) return 0;
  // Voice fundamental range roughly bins 8–40 out of 128 (for 48 kHz, FFT 256)
  const voiceBins = freqData.slice(8, 40);
  const voiceSum  = voiceBins.reduce((a, v) => a + v, 0);
  return voiceSum / total;
}

export default class NoiseDetector {
  /**
   * @param {(result: NoiseDetectionResult) => void} onResult
   */
  constructor(onResult) {
    this._onResult    = onResult;
    this._audioCtx    = null;
    this._analyser    = null;
    this._source      = null;
    this._timeBuf     = null;
    this._freqBuf     = null;
    this._ready       = false;
    this._smoothed    = 0;
    this._peakLevel   = 0;
    this._peakDecay   = 0.995;
  }

  // ─── Public ────────────────────────────────────────────────

  /**
   * Initialise with an existing MediaStream.
   * We tap the audio track — does NOT create a new getUserMedia request.
   *
   * @param {MediaStream} stream   the stream from DetectionEngine.init()
   */
  async init(stream) {
    if (!stream) throw new Error('[NoiseDetector] MediaStream is required.');

    try {
      this._audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      this._analyser = this._audioCtx.createAnalyser();
      this._analyser.fftSize      = FFT_SIZE;
      this._analyser.smoothingTimeConstant = 0;   // we do our own smoothing

      this._source = this._audioCtx.createMediaStreamSource(stream);
      this._source.connect(this._analyser);

      this._timeBuf = new Float32Array(this._analyser.frequencyBinCount);
      this._freqBuf = new Uint8Array(this._analyser.frequencyBinCount);
      this._ready   = true;
    } catch (err) {
      console.error('[NoiseDetector] AudioContext init failed:', err);
      throw err;
    }
  }

  /**
   * Read one frame of audio data and fire the callback.
   * Call this inside your animation frame loop or on a setInterval.
   */
  tick() {
    if (!this._ready || !this._analyser) return;

    this._analyser.getFloatTimeDomainData(this._timeBuf);
    this._analyser.getByteFrequencyData(this._freqBuf);

    const raw      = rms(this._timeBuf);
    const voiceP   = voiceProbability(this._freqBuf);

    // Exponential moving average — smoothed rises fast, falls slowly
    if (raw > this._smoothed) {
      this._smoothed = raw * (1 - SMOOTHING) + this._smoothed * SMOOTHING * 0.5;
    } else {
      this._smoothed = raw * (1 - SMOOTHING) + this._smoothed * SMOOTHING;
    }
    this._smoothed = Math.min(1, this._smoothed);

    // Peak hold with slow decay
    if (raw > this._peakLevel) {
      this._peakLevel = raw;
    } else {
      this._peakLevel = Math.max(0, this._peakLevel * this._peakDecay);
    }

    /** @type {NoiseDetectionResult} */
    const result = {
      raw,
      level:       this._smoothed,
      peak:        this._peakLevel,
      voiceProb:   voiceP,
      freqData:    this._freqBuf,
      timestamp:   Date.now(),
    };

    this._onResult(result);
    return result;
  }

  /**
   * Resume the AudioContext if the browser suspended it (autoplay policy).
   */
  async resume() {
    if (this._audioCtx && this._audioCtx.state === 'suspended') {
      await this._audioCtx.resume();
    }
  }

  /**
   * Cleanly tear down audio graph.
   */
  destroy() {
    this._ready = false;
    try {
      this._source?.disconnect();
      this._analyser?.disconnect();
      this._audioCtx?.close();
    } catch (_) {}
    this._source   = null;
    this._analyser = null;
    this._audioCtx = null;
  }

  // ─── Helpers (used by UI) ──────────────────────────────────

  /**
   * Get a snapshot of the frequency bar data for the wave visualiser.
   * Returns a normalised Float32Array (values 0–1).
   * @param {number} bands   number of output bands (default 16)
   */
  getWaveBands(bands = 16) {
    if (!this._freqBuf) return new Float32Array(bands);
    const step   = Math.floor(this._freqBuf.length / bands);
    const result = new Float32Array(bands);
    for (let i = 0; i < bands; i++) {
      let sum = 0;
      for (let j = 0; j < step; j++) {
        sum += this._freqBuf[i * step + j];
      }
      result[i] = Math.min(1, (sum / step) / 255);
    }
    return result;
  }
}

/**
 * @typedef {Object} NoiseDetectionResult
 * @property {number}     raw        Instantaneous RMS level (0–1)
 * @property {number}     level      Smoothed level (0–1) — use this for threshold checks
 * @property {number}     peak       Peak-hold level (0–1) — decays slowly
 * @property {number}     voiceProb  Rough probability of voice/speech (0–1)
 * @property {Uint8Array} freqData   Raw byte frequency data from AnalyserNode
 * @property {number}     timestamp  Date.now()
 */
