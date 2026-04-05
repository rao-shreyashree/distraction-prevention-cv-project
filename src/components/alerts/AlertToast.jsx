/**
 * AlertToast.jsx
 * ─────────────────────────────────────────────────────────────
 * Small slide-in toast that appears in the top-right corner for
 * every distraction event. Stacks if multiple fire in quick
 * succession (handled by AlertSystem). Auto-dismisses after 3s.
 *
 * Props:
 *   event    DistractionEvent from ReflexEngine
 *   onDismiss () => void
 *   index    stack position (0 = topmost)
 * ─────────────────────────────────────────────────────────────
 */

import { useEffect, useRef, useState } from 'react';

const TYPE_META = {
  eye:   { icon: '👁',  label: 'Eyes Closed',    accent: '#f59e0b', bg: 'rgba(254,243,199,0.95)' },
  face:  { icon: '🔍', label: 'Face Absent',     accent: '#f43f5e', bg: 'rgba(255,241,242,0.95)' },
  phone: { icon: '📱', label: 'Phone Detected',  accent: '#a78bfa', bg: 'rgba(237,233,254,0.95)' },
  noise: { icon: '🔊', label: 'Loud Noise',      accent: '#ec4899', bg: 'rgba(252,231,243,0.95)' },
};

const TOAST_DURATION = 3000; // ms

/**
 * @param {{ event: import('../../features/reflex/ReflexEngine').DistractionEvent, onDismiss: function, index: number }} props
 */
export default function AlertToast({ event, onDismiss, index = 0 }) {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const timerRef = useRef(null);

  const meta = TYPE_META[event?.type] ?? TYPE_META.noise;

  // Mount → animate in
  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));

    timerRef.current = setTimeout(() => {
      dismiss();
    }, TOAST_DURATION);

    return () => clearTimeout(timerRef.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function dismiss() {
    setLeaving(true);
    setTimeout(onDismiss, 320);
  }

  const translateY = index * 72; // stack offset per toast

  return (
    <div
      onClick={dismiss}
      style={{
        position:       'fixed',
        top:            `${16 + translateY}px`,
        right:          16,
        zIndex:         8500,
        minWidth:       260,
        maxWidth:       340,
        cursor:         'pointer',

        background:     meta.bg,
        border:         `1.5px solid ${meta.accent}30`,
        borderLeft:     `4px solid ${meta.accent}`,
        borderRadius:   14,
        padding:        '11px 14px',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        boxShadow:      `0 8px 32px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04)`,

        display:        'flex',
        alignItems:     'flex-start',
        gap:            10,

        // slide-in / slide-out
        opacity:    leaving ? 0 : visible ? 1 : 0,
        transform:  leaving
          ? 'translateX(110%)'
          : visible ? 'translateX(0)' : 'translateX(110%)',
        transition: leaving
          ? 'opacity 0.28s ease, transform 0.28s ease'
          : 'opacity 0.32s cubic-bezier(0.16,1,0.3,1), transform 0.32s cubic-bezier(0.16,1,0.3,1)',
      }}
    >
      {/* Icon */}
      <div style={{
        width:       36,
        height:      36,
        borderRadius: 10,
        background:  `${meta.accent}18`,
        border:      `1.5px solid ${meta.accent}28`,
        display:     'flex',
        alignItems:  'center',
        justifyContent: 'center',
        fontSize:    18,
        flexShrink:  0,
      }}>
        {meta.icon}
      </div>

      {/* Text */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontFamily:    "'Space Mono', monospace",
          fontSize:      10,
          letterSpacing: 1.5,
          fontWeight:    700,
          color:         meta.accent,
          marginBottom:  3,
        }}>
          {meta.label.toUpperCase()}
        </div>
        <div style={{
          fontSize:   12.5,
          color:      'rgba(28,20,6,0.55)',
          lineHeight: 1.45,
          whiteSpace: 'nowrap',
          overflow:   'hidden',
          textOverflow: 'ellipsis',
        }}>
          {event?.reason ?? ''}
        </div>
      </div>

      {/* Dismiss × */}
      <div style={{
        fontSize:  14,
        color:     'rgba(28,20,6,0.3)',
        lineHeight: 1,
        flexShrink: 0,
        marginTop:  1,
        transition: 'color 0.15s',
      }}>×</div>

      {/* Progress bar */}
      <div style={{
        position:     'absolute',
        bottom:       0,
        left:         0,
        right:        0,
        height:       2.5,
        borderRadius: '0 0 14px 14px',
        background:   `${meta.accent}22`,
        overflow:     'hidden',
      }}>
        <div style={{
          height:          '100%',
          background:      meta.accent,
          borderRadius:    'inherit',
          animation:       `toastProgress ${TOAST_DURATION}ms linear forwards`,
          transformOrigin: 'left',
        }} />
      </div>

      <style>{`
        @keyframes toastProgress {
          from { transform: scaleX(1); }
          to   { transform: scaleX(0); }
        }
      `}</style>
    </div>
  );
}
