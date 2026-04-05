/**
 * DetectionEngine.js  (v2 — fixed)
 * ─────────────────────────────────────────────────────────────
 * Key fixes vs v1:
 *  • modelReady gate — signals are suppressed until FaceMesh has
 *    successfully processed at least one frame (prevents face-absent
 *    firing before the model even loads)
 *  • WARMUP_MS grace period (5 s) — even after model init, we give
 *    face-absent an extra buffer so the camera can stabilise
 *  • faceDetectedOnce flag — phone + noise detection still works
 *    even if face model is slow to init
 *  • Graceful fallback — if FaceMesh CDN load fails, engine keeps
 *    running with phone + noise only (face signals stay false)
 * ─────────────────────────────────────────────────────────────
 */

import FaceTracker   from './faceTracking.js';
import PhoneDetector from './phoneDetection.js';
import NoiseDetector from './noiseDetection.js';

// ── Sensitivity presets ────────────────────────────────────────
export const SENSITIVITY_PRESETS = {
  low: {
    earThreshold:    0.15,
    faceAbsentMs:    4000,
    gazeThreshold:   0.45,
    noiseThreshold:  0.50,
    noiseDurationMs: 3000,
    phoneConfidence: 0.72,
    phoneDurationMs: 5000,
    eyeClosedMs:     3000,
  },
  medium: {
    earThreshold:    0.22,
    faceAbsentMs:    2500,
    gazeThreshold:   0.32,
    noiseThreshold:  0.32,
    noiseDurationMs: 2200,
    phoneConfidence: 0.52,
    phoneDurationMs: 3000,
    eyeClosedMs:     2000,
  },
  high: {
    earThreshold:    0.27,
    faceAbsentMs:    1400,
    gazeThreshold:   0.22,
    noiseThreshold:  0.20,
    noiseDurationMs: 1500,
    phoneConfidence: 0.40,
    phoneDurationMs: 1600,
    eyeClosedMs:     1400,
  },
};

/** How long after engine.start() before face-absent can fire (ms) */
const WARMUP_MS = 6000;

const VIDEO_CONSTRAINTS = {
  width:      { ideal: 640 },
  height:     { ideal: 480 },
  facingMode: 'user',
  frameRate:  { ideal: 30, max: 30 },
};

export default class DetectionEngine {
  constructor({ onSignal, onError, sensitivity = 'medium' }) {
    this._onSignal = onSignal;
    this._onError  = onError ?? console.error;
    this._preset   = SENSITIVITY_PRESETS[sensitivity] ?? SENSITIVITY_PRESETS.medium;

    this._stream   = null;
    this._rafId    = null;
    this._running  = false;
    this._videoEl  = null;
    this._canvasEl = null;

    this._face  = null;
    this._phone = null;
    this._noise = null;

    this._faceResult  = null;
    this._phoneResult = null;
    this._noiseResult = null;

    // ── State guards ──────────────────────────────────────────
    /** True once FaceMesh has returned at least one result (even empty) */
    this._faceModelReady = false;
    /** Timestamp of engine.start() — used for warmup gate */
    this._startedAt = 0;
    /** Set to true as soon as we see hasFace=true once */
    this._faceDetectedOnce = false;
  }

  // ── Public ────────────────────────────────────────────────

  async start(videoEl, canvasEl) {
    this._videoEl  = videoEl;
    this._canvasEl = canvasEl;
    this._startedAt = Date.now();

    // 1. Camera + mic
    try {
      this._stream = await navigator.mediaDevices.getUserMedia({
        video: VIDEO_CONSTRAINTS,
        audio: true,
      });
    } catch (err) {
      this._onError(new Error(`Camera/mic permission denied: ${err.message}`));
      return;
    }

    // 2. Attach video
    videoEl.srcObject = this._stream;
    await new Promise((res, rej) => {
      videoEl.onloadedmetadata = res;
      videoEl.onerror = rej;
    });
    await videoEl.play().catch(() => {});

    // 3. Init detectors
    try {
      this._face  = new FaceTracker(r => {
        this._faceModelReady = true;   // model is live — first result received
        this._faceResult = r;
        if (r.hasFace) this._faceDetectedOnce = true;
      });
      this._phone = new PhoneDetector(r => { this._phoneResult = r; });
      this._noise = new NoiseDetector(r => { this._noiseResult = r; });

      // Init in parallel; face init may fail (CDN issues) — swallow it
      await Promise.allSettled([
        this._face.init().catch(err => {
          console.warn('[DetectionEngine] FaceMesh init failed:', err.message);
          // Mark as ready after a timeout so warmup still expires
          setTimeout(() => { this._faceModelReady = true; }, 3000);
        }),
        this._phone.init().catch(err => {
          console.warn('[DetectionEngine] COCO-SSD init failed:', err.message);
        }),
        this._noise.init(this._stream).catch(err => {
          console.warn('[DetectionEngine] AudioContext init failed:', err.message);
        }),
      ]);
    } catch (err) {
      this._onError(new Error(`Detector init error: ${err.message}`));
      return;
    }

    this._running = true;
    this._loop();
  }

  stop() {
    this._running = false;
    if (this._rafId) cancelAnimationFrame(this._rafId);
    this._face?.destroy();
    this._phone?.destroy();
    this._noise?.destroy();
    this._stream?.getTracks().forEach(t => t.stop());
    this._stream = null;
  }

  setSensitivity(level) {
    this._preset = SENSITIVITY_PRESETS[level] ?? SENSITIVITY_PRESETS.medium;
  }

  getStream()           { return this._stream; }
  getWaveBands(n = 16)  { return this._noise?.getWaveBands(n) ?? new Float32Array(n); }

  // ── Frame loop ─────────────────────────────────────────────

  _loop() {
    if (!this._running) return;
    this._rafId = requestAnimationFrame(async () => {
      await this._processFrame();
      this._loop();
    });
  }

  async _processFrame() {
    const video  = this._videoEl;
    const canvas = this._canvasEl;
    if (!video || !canvas || video.readyState < 2) return;

    canvas.width  = video.videoWidth  || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Face tracking
    await this._face?.processFrame(video);

    // Phone detection (throttled inside PhoneDetector)
    await this._phone?.tick(video, ctx, canvas.width, canvas.height, this._preset.phoneConfidence);

    // Noise
    this._noise?.tick();

    // Draw face overlay only if model is ready
    if (this._faceModelReady && this._faceResult) {
      this._face?.drawOverlay(ctx, canvas.width, canvas.height);
    }

    this._emitSignal();
  }

  _emitSignal() {
    const face  = this._faceResult;
    const phone = this._phoneResult;
    const noise = this._noiseResult;
    const p     = this._preset;

    const elapsed = Date.now() - this._startedAt;
    const warmedUp = elapsed > WARMUP_MS && this._faceModelReady;

    // Face values — suppress until warmed up to prevent false face-absent
    const hasFace       = warmedUp ? (face?.hasFace ?? false) : true; // pretend face present during warmup
    const ear           = face?.ear           ?? 1;
    const gazeDeviation = face?.gazeDeviation ?? 0;
    const eyesClosed    = warmedUp && hasFace && ear < p.earThreshold;
    const gazingAway    = warmedUp && hasFace && gazeDeviation > p.gazeThreshold;

    if (face) face.eyesClosed = eyesClosed;

    const phoneDetected = phone?.detected ?? false;
    const noiseLevel    = noise?.level    ?? 0;
    const noiseTooLoud  = noiseLevel > p.noiseThreshold;

    /** @type {DetectionSignal} */
    const signal = {
      hasFace,
      ear,
      eyesClosed,
      gazeDeviation,
      gazingAway,
      noseTip:    face?.noseTip    ?? { x: 0.5, y: 0.5 },
      irisCenter: face?.irisCenter ?? { x: 0.5, y: 0.5 },

      phoneDetected,
      phones: phone?.phones ?? [],

      noiseLevel,
      noiseTooLoud,
      voiceProb: noise?.voiceProb ?? 0,

      // UI helpers
      modelReady: this._faceModelReady,
      warmedUp,

      preset:    p,
      timestamp: Date.now(),
    };

    this._onSignal(signal);
  }
}
