/**
 * faceTracking.js  (v3 — fixed EAR + robust init)
 *
 * Fixes:
 *  • Correct MediaPipe landmark indices for EAR (verified against spec)
 *  • EAR now uses 6 points per eye properly — no index confusion
 *  • Singleton reset: if FaceMesh previously errored we re-init cleanly
 *  • drawOverlay guards every landmark access so it never throws
 */

// ── Verified MediaPipe Face Mesh landmark indices ─────────────
// Left eye:  outer=33, inner=133
//   top points:    160, 159, 158, 157
//   bottom points: 144, 145, 153, 154
// Right eye: outer=362, inner=263
//   top points:    385, 386, 387, 388
//   bottom points: 373, 374, 380, 381

// Using the standard 6-point EAR formula:
//   p1=outer corner, p4=inner corner
//   p2,p3 = upper lid points, p5,p6 = lower lid points
const EYE_L = { p1: 33,  p2: 160, p3: 158, p4: 133, p5: 153, p6: 144 };
const EYE_R = { p1: 362, p2: 385, p3: 387, p4: 263, p5: 373, p6: 380 };

const NOSE_TIP   = 1;
const FACE_LEFT  = 234;
const FACE_RIGHT = 454;
const LEFT_IRIS  = 468;
const RIGHT_IRIS = 473;

function dist(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function computeEAR(lm, { p1, p2, p3, p4, p5, p6 }) {
  if (!lm[p1] || !lm[p2] || !lm[p3] || !lm[p4] || !lm[p5] || !lm[p6]) return 1;
  const vertical   = dist(lm[p2], lm[p6]) + dist(lm[p3], lm[p5]);
  const horizontal = 2 * dist(lm[p1], lm[p4]);
  if (horizontal < 1e-6) return 1;
  return vertical / horizontal;
}

function computeGazeDeviation(lm) {
  if (!lm[FACE_LEFT] || !lm[FACE_RIGHT] || !lm[NOSE_TIP]) return 0;
  const faceW = dist(lm[FACE_LEFT], lm[FACE_RIGHT]);
  if (faceW < 1e-6) return 0;
  const faceCenter = (lm[FACE_LEFT].x + lm[FACE_RIGHT].x) / 2;
  return Math.abs(lm[NOSE_TIP].x - faceCenter) / faceW;
}

export default class FaceTracker {
  constructor(onResult) {
    this._onResult   = onResult;
    this._faceMesh   = null;
    this._lastResult = null;
    this._ready      = false;
  }

  async init() {
    if (!window.FaceMesh) {
      throw new Error('MediaPipe FaceMesh script not loaded. Check index.html CDN scripts.');
    }

    // Reuse cached singleton but re-register callback
    if (window.__fg_facemesh) {
      this._faceMesh = window.__fg_facemesh;
      this._faceMesh.onResults(r => this._handleResults(r));
      this._ready = true;
      return;
    }

    const fm = new window.FaceMesh({
      locateFile: file =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4/${file}`,
    });

    fm.setOptions({
      maxNumFaces:            1,
      refineLandmarks:        true,  // needed for iris landmarks 468-477
      minDetectionConfidence: 0.55,
      minTrackingConfidence:  0.55,
    });

    fm.onResults(r => this._handleResults(r));

    try {
      await fm.initialize();
    } catch (err) {
      // If WASM failed to load (e.g. due to network), clean up so next
      // call doesn't get a half-initialised singleton
      delete window.__fg_facemesh;
      throw err;
    }

    window.__fg_facemesh = fm;
    this._faceMesh = fm;
    this._ready    = true;
  }

  async processFrame(video) {
    if (!this._ready || !this._faceMesh) return;
    if (!video || video.readyState < 2) return;
    try {
      await this._faceMesh.send({ image: video });
    } catch (_) {
      // Transient frame errors are safe to ignore
    }
  }

  drawOverlay(ctx, W, H) {
    if (!this._lastResult?.landmarks) return;
    const lm = this._lastResult.landmarks;

    // Subtle tessellation
    if (window.drawConnectors && window.FACEMESH_TESSELATION) {
      ctx.save();
      ctx.globalAlpha = 0.06;
      window.drawConnectors(ctx, lm, window.FACEMESH_TESSELATION, {
        color: '#f59e0b', lineWidth: 0.5,
      });
      ctx.restore();
    }

    // Eye ellipses — color depends on whether eyes are closed
    const eyeColor = this._lastResult.eyesClosed
      ? 'rgba(244,63,94,0.85)'
      : 'rgba(245,158,11,0.6)';

    [[EYE_L.p1, EYE_L.p4], [EYE_R.p1, EYE_R.p4]].forEach(([a, b]) => {
      if (!lm[a] || !lm[b]) return;
      const cx  = ((lm[a].x + lm[b].x) / 2) * W;
      const cy  = ((lm[a].y + lm[b].y) / 2) * H;
      const rw  = Math.abs(lm[b].x - lm[a].x) * W * 0.58;
      if (rw < 2) return;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rw, rw * 0.4, 0, 0, Math.PI * 2);
      ctx.strokeStyle = eyeColor;
      ctx.lineWidth   = 1.5;
      ctx.stroke();
    });

    // Nose / attention dot (mirrored — video is CSS scaleX(-1))
    if (lm[NOSE_TIP]) {
      const nx = (1 - lm[NOSE_TIP].x) * W;
      const ny = lm[NOSE_TIP].y * H;
      ctx.beginPath();
      ctx.arc(nx, ny, 4, 0, Math.PI * 2);
      ctx.fillStyle   = 'rgba(245,158,11,0.75)';
      ctx.shadowColor = 'rgba(245,158,11,0.5)';
      ctx.shadowBlur  = 6;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  destroy() {
    this._ready = false;
  }

  _handleResults(rawResult) {
    const hasFace = !!(rawResult.multiFaceLandmarks?.length);

    if (!hasFace) {
      const empty = this._makeEmpty();
      this._lastResult = empty;
      this._onResult(empty);
      return;
    }

    const lm = rawResult.multiFaceLandmarks[0];

    const earL = computeEAR(lm, EYE_L);
    const earR = computeEAR(lm, EYE_R);
    const ear  = (earL + earR) / 2;

    const gazeDeviation = computeGazeDeviation(lm);

    let irisX = lm[NOSE_TIP]?.x ?? 0.5;
    let irisY = lm[NOSE_TIP]?.y ?? 0.5;
    if (lm[LEFT_IRIS] && lm[RIGHT_IRIS]) {
      irisX = (lm[LEFT_IRIS].x + lm[RIGHT_IRIS].x) / 2;
      irisY = (lm[LEFT_IRIS].y + lm[RIGHT_IRIS].y) / 2;
    }

    const result = {
      hasFace:       true,
      landmarks:     lm,
      ear,
      earL,
      earR,
      eyesClosed:    false, // set by DetectionEngine after threshold check
      gazeDeviation,
      noseTip:       { x: lm[NOSE_TIP]?.x ?? 0.5, y: lm[NOSE_TIP]?.y ?? 0.5 },
      irisCenter:    { x: irisX, y: irisY },
      raw:           rawResult,
    };

    this._lastResult = result;
    this._onResult(result);
  }

  _makeEmpty() {
    return {
      hasFace:       false,
      landmarks:     null,
      ear:           1,
      earL:          1,
      earR:          1,
      eyesClosed:    false,
      gazeDeviation: 0,
      noseTip:       { x: 0.5, y: 0.5 },
      irisCenter:    { x: 0.5, y: 0.5 },
      raw:           null,
    };
  }
}
