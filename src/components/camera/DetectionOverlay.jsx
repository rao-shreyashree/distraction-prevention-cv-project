/**
 * DetectionOverlay.jsx
 * ─────────────────────────────────────────────────────────────
 * Optional debug / research overlay rendered on top of the camera.
 * Shows live EAR value, gaze deviation, noise level, and a
 * colour-coded attention heatmap trail of recent nose positions.
 *
 * This is toggled by a "Debug" button in settings — hidden by
 * default in production mode.
 *
 * Props come from useDetection().
 * ─────────────────────────────────────────────────────────────
 */

import { useEffect, useRef, useState } from 'react';

const TRAIL_MAX    = 40;   // max points in the heatmap trail
const TRAIL_RADIUS = 12;   // px

/**
 * @param {object} props
 * @param {boolean} props.visible         Whether overlay is shown
 * @param {number}  props.ear             Eye aspect ratio
 * @param {number}  props.gazeDeviation   0–1
 * @param {number}  props.noiseLevel      0–1
 * @param {boolean} props.hasFace
 * @param {boolean} props.eyesClosed
 * @param {boolean} props.phoneActive
 * @param {{x:number,y:number}} props.attentionPt  normalised nose tip
 * @param {number}  [props.width=640]
 * @param {number}  [props.height=480]
 */
export default function DetectionOverlay({
  visible        = false,
  ear            = 0,
  gazeDeviation  = 0,
  noiseLevel     = 0,
  hasFace        = false,
  eyesClosed     = false,
  phoneActive    = false,
  attentionPt    = { x: 0.5, y: 0.5 },
  width          = 640,
  height         = 480,
}) {
  const canvasRef = useRef(null);
  const trailRef  = useRef([]);   // {x, y, age} objects

  // ── Heatmap trail on canvas ────────────────────────────────
  useEffect(() => {
    if (!visible || !hasFace) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Add current point (mirrored x like the video)
    const px = (1 - attentionPt.x) * canvas.width;
    const py = attentionPt.y * canvas.height;

    trailRef.current.push({ x: px, y: py, age: 0 });
    if (trailRef.current.length > TRAIL_MAX) {
      trailRef.current.shift();
    }

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Age each point and draw
    trailRef.current.forEach((pt, i) => {
      pt.age++;
      const alpha   = (i / trailRef.current.length) * 0.55;
      const radius  = TRAIL_RADIUS * (0.4 + (i / trailRef.current.length) * 0.6);
      const hue     = eyesClosed ? 0 : 38; // red when closed, amber otherwise

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${hue}, 95%, 55%, ${alpha})`;
      ctx.fill();
    });

    // Latest point — bright dot
    if (trailRef.current.length > 0) {
      const last = trailRef.current.at(-1);
      ctx.beginPath();
      ctx.arc(last.x, last.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = eyesClosed ? 'rgba(244,63,94,0.9)' : 'rgba(245,158,11,0.9)';
      ctx.shadowBlur  = 10;
      ctx.shadowColor = eyesClosed ? '#f43f5e' : '#f59e0b';
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }, [visible, attentionPt, hasFace, eyesClosed]);

  // Clear trail when face disappears
  useEffect(() => {
    if (!hasFace) {
      trailRef.current = [];
      const canvas = canvasRef.current;
      if (canvas) canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [hasFace]);

  if (!visible) return null;

  return (
    <>
      {/* ── Attention heatmap canvas ───────────────────────── */}
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{
          position:      'absolute',
          inset:         0,
          width:         '100%',
          height:        '100%',
          pointerEvents: 'none',
          zIndex:        13,
          // The canvas is already in px relative to the container — no flip needed
          // (we manually mirror x when pushing points above)
        }}
      />

      {/* ── Live metric readouts ───────────────────────────── */}
      <div
        style={{
          position:    'absolute',
          bottom:      12,
          right:       12,
          zIndex:      14,
          display:     'flex',
          flexDirection: 'column',
          gap:         4,
          pointerEvents: 'none',
        }}
      >
        {[
          { label: 'EAR',  value: ear.toFixed(3),              warn: eyesClosed },
          { label: 'GAZE', value: gazeDeviation.toFixed(3),    warn: gazeDeviation > 0.3 },
          { label: 'NOISE',value: `${Math.round(noiseLevel * 100)}%`, warn: noiseLevel > 0.3 },
          { label: 'PHONE',value: phoneActive ? 'YES' : 'NO',  warn: phoneActive },
        ].map(({ label, value, warn }) => (
          <div
            key={label}
            style={{
              display:        'flex',
              justifyContent: 'space-between',
              gap:            10,
              padding:        '3px 9px',
              borderRadius:   6,
              background:     warn
                ? 'rgba(244,63,94,0.18)'
                : 'rgba(255,255,255,0.55)',
              border:         `1px solid ${warn ? 'rgba(244,63,94,0.35)' : 'rgba(255,255,255,0.8)'}`,
              backdropFilter: 'blur(8px)',
            }}
          >
            <span style={{
              fontFamily:    "'Space Mono', monospace",
              fontSize:      8.5,
              letterSpacing: 1.5,
              color:         'rgba(28,20,6,0.45)',
            }}>
              {label}
            </span>
            <span style={{
              fontFamily:    "'Space Mono', monospace",
              fontSize:      8.5,
              letterSpacing: 1,
              color:         warn ? '#be123c' : '#065f46',
              fontWeight:    700,
            }}>
              {value}
            </span>
          </div>
        ))}
      </div>

      {/* ── Face-absent message ────────────────────────────── */}
      {!hasFace && (
        <div
          style={{
            position:       'absolute',
            bottom:         12,
            left:           12,
            zIndex:         14,
            padding:        '4px 10px',
            borderRadius:   6,
            background:     'rgba(254,243,199,0.85)',
            border:         '1px solid rgba(245,158,11,0.35)',
            fontFamily:     "'Space Mono', monospace",
            fontSize:       8.5,
            letterSpacing:  1.5,
            color:          '#92600a',
            pointerEvents:  'none',
          }}
        >
          NO FACE IN FRAME
        </div>
      )}
    </>
  );
}
