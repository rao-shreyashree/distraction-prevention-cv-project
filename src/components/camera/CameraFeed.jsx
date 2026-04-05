/**
 * CameraFeed.jsx
 * ─────────────────────────────────────────────────────────────
 * The webcam panel: renders the <video> element, the canvas
 * overlay (for face mesh + phone boxes), all visual state
 * transitions (focused / distracted / absent), and the
 * detector status pills row beneath.
 *
 * Props come directly from useDetection().
 * ─────────────────────────────────────────────────────────────
 */

import { useEffect, useRef, useState } from 'react';
import StatusIndicator   from './StatusIndicator.jsx';
import DetectionOverlay  from './DetectionOverlay.jsx';

// ── Camera state → visual theme ─────────────────────────────
const CAM_THEMES = {
  idle: {
    ring:    'transparent',
    shadow:  'none',
    corner:  'rgba(28,20,6,0.15)',
  },
  focused: {
    ring:    'rgba(16,185,129,0.55)',
    shadow:  '0 0 0 2.5px rgba(16,185,129,0.5), 0 8px 36px rgba(16,185,129,0.12)',
    corner:  'rgba(16,185,129,0.65)',
  },
  distracted: {
    ring:    'rgba(244,63,94,0.6)',
    shadow:  '0 0 0 2.5px rgba(244,63,94,0.6), 0 8px 36px rgba(244,63,94,0.14)',
    corner:  'rgba(244,63,94,0.7)',
  },
  absent: {
    ring:    'rgba(245,158,11,0.55)',
    shadow:  '0 0 0 2.5px rgba(245,158,11,0.5), 0 8px 36px rgba(245,158,11,0.1)',
    corner:  'rgba(245,158,11,0.6)',
  },
};

// ── Detector pill definitions ────────────────────────────────
function buildPills({ hasFace, eyesClosed, phoneActive, noiseLevel }) {
  return [
    {
      key:    'face',
      label:  hasFace ? 'FACE' : 'NO FACE',
      active: hasFace,
      color:  '#10b981',
      dimColor: 'rgba(28,20,6,0.35)',
    },
    {
      key:    'eyes',
      label:  eyesClosed ? 'EYES CLOSED' : 'EYES OPEN',
      active: hasFace && !eyesClosed,
      color:  '#10b981',
      dimColor: '#f59e0b',
    },
    {
      key:    'phone',
      label:  phoneActive ? '📱 PHONE' : 'NO PHONE',
      active: phoneActive,
      color:  '#a78bfa',
      dimColor: 'rgba(28,20,6,0.35)',
      alertWhenActive: true,
    },
    {
      key:    'noise',
      label:  noiseLevel > 0.3 ? 'LOUD NOISE' : 'QUIET',
      active: noiseLevel > 0.3,
      color:  '#ec4899',
      dimColor: 'rgba(28,20,6,0.35)',
      alertWhenActive: true,
    },
  ];
}

/**
 * @param {object}  props
 * @param {React.RefObject} props.videoRef
 * @param {React.RefObject} props.canvasRef
 * @param {'idle'|'focused'|'distracted'|'absent'} props.camState
 * @param {boolean} props.hasFace
 * @param {boolean} props.eyesClosed
 * @param {boolean} props.phoneActive
 * @param {number}  props.noiseLevel   0–1
 * @param {{x:number,y:number}} props.attentionPt  normalised nose tip
 * @param {boolean} props.isDistracted  drives shake animation
 * @param {string}  [props.className]
 */
export default function CameraFeed({
  videoRef,
  canvasRef,
  camState      = 'idle',
  hasFace       = false,
  eyesClosed    = false,
  phoneActive   = false,
  noiseLevel    = 0,
  attentionPt   = { x: 0.5, y: 0.5 },
  isDistracted  = false,
  className     = '',
}) {
  const theme = CAM_THEMES[camState] ?? CAM_THEMES.idle;
  const pills = buildPills({ hasFace, eyesClosed, phoneActive, noiseLevel });

  // Shake trigger: fire CSS animation class briefly
  const [shaking, setShaking] = useState(false);
  const shakeRef = useRef(null);

  useEffect(() => {
    if (!isDistracted) return;
    if (shakeRef.current) clearTimeout(shakeRef.current);
    setShaking(true);
    shakeRef.current = setTimeout(() => setShaking(false), 550);
    return () => clearTimeout(shakeRef.current);
  }, [isDistracted]);

  // Attention dot position (mirrored: video is flipped CSS scaleX(-1))
  const dotLeft = `${(1 - attentionPt.x) * 100}%`;
  const dotTop  = `${attentionPt.y * 100}%`;

  return (
    <div
      className={`camera-feed-root ${className}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      {/* ── Main video wrapper ─────────────────────────────── */}
      <div
        style={{
          position:     'relative',
          borderRadius: 16,
          overflow:     'hidden',
          aspectRatio:  '4/3',
          background:   '#f0e8d8',
          boxShadow:    theme.shadow,
          transition:   'box-shadow 0.5s ease',
          animation:    shaking ? 'cameraShake 0.55s cubic-bezier(0.36,0.07,0.19,0.97) both' : 'none',
        }}
      >
        {/* Video element — mirrored so it feels natural (selfie view) */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{
            width:      '100%',
            height:     '100%',
            objectFit:  'cover',
            display:    'block',
            transform:  'scaleX(-1)',
          }}
        />

        {/* Canvas overlay (face mesh, phone boxes) — also mirrored */}
        <canvas
          ref={canvasRef}
          style={{
            position:  'absolute',
            inset:     0,
            width:     '100%',
            height:    '100%',
            transform: 'scaleX(-1)',
            pointerEvents: 'none',
            zIndex:    5,
          }}
        />

        {/* Scan line */}
        <div
          aria-hidden
          style={{
            position:   'absolute',
            left:       0,
            right:      0,
            height:     2,
            background: 'linear-gradient(90deg, transparent, rgba(245,158,11,0.5), transparent)',
            animation:  'scanLine 3.5s linear infinite',
            zIndex:     8,
            pointerEvents: 'none',
          }}
        />

        {/* Scanline texture */}
        <div
          aria-hidden
          style={{
            position:       'absolute',
            inset:          0,
            backgroundImage:'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.025) 3px, rgba(0,0,0,0.025) 4px)',
            pointerEvents:  'none',
            zIndex:         7,
          }}
        />

        {/* Corner brackets */}
        {[
          { top: 10, left: 10,  borderTop: 2, borderLeft: 2 },
          { top: 10, right: 10, borderTop: 2, borderRight: 2 },
          { bottom: 10, left: 10,  borderBottom: 2, borderLeft: 2 },
          { bottom: 10, right: 10, borderBottom: 2, borderRight: 2 },
        ].map((pos, i) => (
          <div
            key={i}
            aria-hidden
            style={{
              position: 'absolute',
              width: 16, height: 16,
              pointerEvents: 'none',
              zIndex: 11,
              transition: 'border-color 0.5s ease',
              borderStyle: 'solid',
              borderColor: theme.corner,
              borderTopWidth:    pos.borderTop    ?? 0,
              borderBottomWidth: pos.borderBottom ?? 0,
              borderLeftWidth:   pos.borderLeft   ?? 0,
              borderRightWidth:  pos.borderRight  ?? 0,
              ...Object.fromEntries(
                Object.entries(pos).filter(([k]) => ['top','bottom','left','right'].includes(k))
              ),
            }}
          />
        ))}

        {/* Status chip */}
        <StatusIndicator camState={camState} />

        {/* Face-absent overlay */}
        {!hasFace && camState !== 'idle' && (
          <div
            style={{
              position:       'absolute',
              inset:          0,
              background:     'rgba(253,248,240,0.35)',
              backdropFilter: 'blur(3px)',
              display:        'flex',
              flexDirection:  'column',
              alignItems:     'center',
              justifyContent: 'center',
              zIndex:         15,
            }}
          >
            <div style={{ fontSize: 32, marginBottom: 8 }}>🔍</div>
            <div style={{
              fontFamily: "'Space Mono', monospace",
              fontSize:   9,
              letterSpacing: 2.5,
              color:      '#d97706',
            }}>
              FACE NOT DETECTED
            </div>
          </div>
        )}

        {/* Attention crosshair dot — only when face present */}
        {hasFace && camState !== 'idle' && (
          <div
            aria-hidden
            style={{
              position:     'absolute',
              left:         dotLeft,
              top:          dotTop,
              width:        20,
              height:       20,
              border:       '2px solid rgba(245,158,11,0.75)',
              borderRadius: '50%',
              transform:    'translate(-50%, -50%)',
              pointerEvents:'none',
              zIndex:       12,
              boxShadow:    '0 0 8px rgba(245,158,11,0.35)',
              transition:   'left 0.12s ease, top 0.12s ease',
            }}
          >
            <div style={{
              position:     'absolute',
              top:          '50%',
              left:         '50%',
              width:        4,
              height:       4,
              background:   'rgba(245,158,11,0.85)',
              borderRadius: '50%',
              transform:    'translate(-50%,-50%)',
            }} />
          </div>
        )}
      </div>

      {/* ── Detector pills ─────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
        {pills.map(({ key, label, active, color, dimColor, alertWhenActive }) => {
          const activeColor   = alertWhenActive ? color    : color;
          const inactiveColor = alertWhenActive ? dimColor : dimColor;
          const isActive      = active;

          return (
            <div
              key={key}
              style={{
                display:    'flex',
                alignItems: 'center',
                gap:        5,
                padding:    '4px 12px',
                borderRadius: 100,
                border:     `1.5px solid ${isActive ? activeColor + '35' : 'rgba(255,255,255,0.88)'}`,
                background: isActive ? `${activeColor}12` : 'rgba(255,255,255,0.55)',
                transition: 'all 0.4s ease',
              }}
            >
              <div style={{
                width:      5,
                height:     5,
                borderRadius: '50%',
                background: isActive ? activeColor : 'rgba(28,20,6,0.2)',
                boxShadow:  isActive ? `0 0 5px ${activeColor}` : 'none',
                transition: 'all 0.4s ease',
                animation:  isActive && alertWhenActive ? 'pillBlink 1.5s ease-in-out infinite' : 'none',
              }} />
              <span style={{
                fontFamily:    "'Space Mono', monospace",
                fontSize:      8,
                letterSpacing: 1.5,
                color: isActive ? (alertWhenActive ? activeColor : '#065f46') : 'rgba(28,20,6,0.38)',
                transition: 'color 0.4s ease',
              }}>
                {label}
              </span>
            </div>
          );
        })}
      </div>

      {/* ── Keyframe styles ────────────────────────────────── */}
      <style>{`
        @keyframes cameraShake {
          0%,100% { transform: translateX(0); }
          15%     { transform: translateX(-7px); }
          30%     { transform: translateX(7px); }
          45%     { transform: translateX(-5px); }
          60%     { transform: translateX(5px); }
          75%     { transform: translateX(-2px); }
          90%     { transform: translateX(2px); }
        }
        @keyframes scanLine {
          0%   { top: 0%; }
          100% { top: 100%; }
        }
        @keyframes pillBlink {
          0%,100% { opacity: 1; }
          50%     { opacity: 0.3; }
        }
      `}</style>
    </div>
  );
}
