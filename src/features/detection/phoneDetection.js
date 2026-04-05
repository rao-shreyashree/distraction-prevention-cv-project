/**
 * phoneDetection.js
 * ─────────────────────────────────────────────────────────────
 * TensorFlow.js COCO-SSD phone detector.
 * Runs inference every N frames (throttled) to keep CPU budget low.
 * Draws bounding boxes on the canvas overlay when a phone is found.
 *
 * Usage:
 *   const detector = new PhoneDetector(onResult);
 *   await detector.init();
 *   detector.tick(videoElement, ctx, W, H);  // call every frame
 *   detector.destroy();
 * ─────────────────────────────────────────────────────────────
 */

const COCO_PHONE_CLASS = 'cell phone';

/** Run inference every this many frames (~1.5 s at 30 fps) */
const INFERENCE_INTERVAL_FRAMES = 45;

export default class PhoneDetector {
  /**
   * @param {(result: PhoneDetectionResult) => void} onResult
   */
  constructor(onResult) {
    this._onResult    = onResult;
    this._model       = null;
    this._ready       = false;
    this._frameCount  = 0;
    this._lastResult  = this._makeEmptyResult();
  }

  // ─── Public ────────────────────────────────────────────────

  async init() {
    if (!window.cocoSsd) {
      throw new Error(
        'TensorFlow COCO-SSD is not loaded. Add @tensorflow-models/coco-ssd CDN script first.'
      );
    }

    // Re-use cached model (avoids re-downloading weights on hot reload)
    if (window.__fg_coco) {
      this._model = window.__fg_coco;
      this._ready = true;
      return;
    }

    this._model = await window.cocoSsd.load({
      base: 'mobilenet_v2',   // faster than 'lite_mobilenet_v2' but still light
    });
    window.__fg_coco = this._model;
    this._ready = true;
  }

  /**
   * Tick — call every animation frame.
   * Only runs inference on every INFERENCE_INTERVAL_FRAMES frame.
   * Always draws the last known bounding boxes so the overlay stays fresh.
   *
   * @param {HTMLVideoElement}          video
   * @param {CanvasRenderingContext2D}  ctx
   * @param {number}                    W     canvas width
   * @param {number}                    H     canvas height
   * @param {number}                    minConfidence  (0–1)
   */
  async tick(video, ctx, W, H, minConfidence = 0.5) {
    this._frameCount++;

    if (this._frameCount % INFERENCE_INTERVAL_FRAMES === 0) {
      await this._runInference(video, minConfidence);
    }

    this._drawBoxes(ctx, W, H);
  }

  /**
   * Force an immediate inference regardless of frame counter.
   * Useful when sensitivity changes.
   */
  async forceInference(video, minConfidence = 0.5) {
    await this._runInference(video, minConfidence);
  }

  /**
   * Get the most recent result without waiting for next inference.
   * @returns {PhoneDetectionResult}
   */
  getLastResult() {
    return this._lastResult;
  }

  destroy() {
    this._ready = false;
    // Model stays in window.__fg_coco for reuse
  }

  // ─── Private ───────────────────────────────────────────────

  async _runInference(video, minConfidence) {
    if (!this._ready || !this._model) return;
    if (!video || video.readyState < 2)   return;

    let predictions = [];
    try {
      predictions = await this._model.detect(video);
    } catch (err) {
      console.warn('[PhoneDetector] inference error:', err);
      return;
    }

    const phones = predictions.filter(
      p => p.class === COCO_PHONE_CLASS && p.score >= minConfidence
    );

    /** @type {PhoneDetectionResult} */
    const result = {
      detected:    phones.length > 0,
      phones:      phones.map(p => ({
        bbox:        p.bbox,           // [x, y, w, h] in video pixel coords
        score:       p.score,
        scoreLabel:  `${Math.round(p.score * 100)}%`,
      })),
      allPredictions: predictions,
      timestamp:   Date.now(),
    };

    this._lastResult = result;
    this._onResult(result);
  }

  _drawBoxes(ctx, W, H) {
    if (!this._lastResult.detected) return;

    // We need the original video dimensions to scale bbox correctly.
    // The canvas may be a different size than the video intrinsic size.
    // ctx canvas dimensions are passed as W / H.

    this._lastResult.phones.forEach(({ bbox, scoreLabel }) => {
      const [bx, by, bw, bh] = bbox;

      // ── Box fill ──────────────────────────────────────────
      ctx.save();
      ctx.fillStyle   = 'rgba(167,139,250,0.1)';
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth   = 2;
      ctx.shadowBlur  = 14;
      ctx.shadowColor = '#a78bfa';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // ── Corner brackets ────────────────────────────────────
      const cs = 12; // corner size
      ctx.save();
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth   = 2.5;
      ctx.shadowBlur  = 8;
      ctx.shadowColor = '#a78bfa';
      // top-left
      ctx.beginPath(); ctx.moveTo(bx, by + cs); ctx.lineTo(bx, by); ctx.lineTo(bx + cs, by); ctx.stroke();
      // top-right
      ctx.beginPath(); ctx.moveTo(bx + bw - cs, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + cs); ctx.stroke();
      // bottom-left
      ctx.beginPath(); ctx.moveTo(bx, by + bh - cs); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + cs, by + bh); ctx.stroke();
      // bottom-right
      ctx.beginPath(); ctx.moveTo(bx + bw - cs, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by + bh - cs); ctx.stroke();
      ctx.restore();

      // ── Label ─────────────────────────────────────────────
      ctx.save();
      const label  = `📱 Phone ${scoreLabel}`;
      const tx     = bx + 6;
      const ty     = by > 18 ? by - 6 : by + bh + 14;
      ctx.font     = 'bold 11px "Space Mono", monospace';
      ctx.fillStyle = '#a78bfa';
      ctx.shadowBlur  = 6;
      ctx.shadowColor = 'rgba(167,139,250,0.6)';
      ctx.fillText(label, tx, ty);
      ctx.restore();
    });
  }

  _makeEmptyResult() {
    return {
      detected:       false,
      phones:         [],
      allPredictions: [],
      timestamp:      Date.now(),
    };
  }
}

/**
 * @typedef {Object} PhoneBox
 * @property {number[]} bbox        [x, y, w, h] in video pixel space
 * @property {number}   score       0–1 confidence
 * @property {string}   scoreLabel  human-readable, e.g. "82%"
 *
 * @typedef {Object} PhoneDetectionResult
 * @property {boolean}    detected
 * @property {PhoneBox[]} phones
 * @property {any[]}      allPredictions  full COCO predictions for the frame
 * @property {number}     timestamp       Date.now() at inference time
 */
