/**
 * AlertOverlay.jsx
 * ─────────────────────────────────────────────────────────────
 * Full-screen centre modal that pops up when a distraction fires.
 * Soft backdrop blur + bouncy entrance. Auto-dismisses.
 * Clicking it also dismisses.
 *
 * Props:
 *   show      boolean — controls visibility
 *   event     DistractionEvent | null
 *   onDismiss () => void
 * ─────────────────────────────────────────────────────────────
 */

import { useEffect, useRef, useState } from 'react';

const TYPE_META = {
  eye:   { icon: '👁',  title: 'Eyes Closed!',    accent: '#f59e0b', bg: 'rgba(254,243,199,0.94)', tip: 'Keep your eyes on the screen.' },
  face:  { icon: '🔍', title: 'Face Not Visible!', accent: '#f43f5e', bg: 'rgba(255,241,242,0.94)', tip: 'Stay in front of the camera.' },
  phone: { icon: '📱', title: 'Phone Detected!',  accent: '#a78bfa', bg: 'rgba(237,233,254,0.94)', tip: 'Put the phone down to stay focused.' },
  noise: { icon: '🔊', title: 'Loud Noise!',      accent: '#ec4899', bg: 'rgba(252,231,243,0.94)', tip: 'Find a quieter environment.' },
};

/**
 * @param {{ show: boolean, event: object|null, onDismiss: function }} props
 */
export default function AlertOverlay({ show, event, onDismiss }) {
  const [mounted,  setMounted]  = useState(false);
  const [rendered, setRendered] = useState(false);
  const dismissTimer = useRef(null);

  const meta = TYPE_META[event?.type] ?? TYPE_META.noise;

  // Mount → render → animate in
  useEffect(() => {
    if (show) {
      setMounted(true);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setRendered(true))
      );
      // Auto dismiss
      if (dismissTimer.current) clearTimeout(dismissTimer.current);
      dismissTimer.current = setTimeout(handleDismiss, 2800);
    } else {
      handleDismiss();
    }
    return () => clearTimeout(dismissTimer.current);
  }, [show, event]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleDismiss() {
    setRendered(false);
    setTimeout(() => {
      setMounted(false);
      onDismiss?.();
    }, 350);
  }

  if (!mounted) return null;

  return (
    <div
      onClick={handleDismiss}
      style={{
        position:       'fixed',
        inset:          0,
        zIndex:         9000,
        display:        'flex',
        alignItems:     'center',
        justifyContent: 'center',
        pointerEvents:  rendered ? 'auto' : 'none',
        // soft backdrop
        background:     rendered ? 'rgba(253,248,240,0.25)' : 'rgba(253,248,240,0)',
        backdropFilter: rendered ? 'blur(4px)' : 'blur(0px)',
        WebkitBackdropFilter: rendered ? 'blur(4px)' : 'blur(0px)',
        transition:     'background 0.35s ease, backdrop-filter 0.35s ease',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background:     meta.bg,
          border:         `2px solid ${meta.accent}38`,
          borderRadius:   24,
          padding:        '36px 52px',
          textAlign:      'center',
          maxWidth:       340,
          width:          '90%',
          backdropFilter: 'blur(30px)',
          WebkitBackdropFilter: 'blur(30px)',
          boxShadow:      `0 24px 64px ${meta.accent}22, 0 4px 20px rgba(0,0,0,0.07)`,

          // pop animation
          opacity:   rendered ? 1 : 0,
          transform: rendered ? 'scale(1) translateY(0)' : 'scale(0.82) translateY(20px)',
          transition:'opacity 0.4s cubic-bezier(0.16,1,0.3,1), transform 0.4s cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        {/* Icon ring */}
        <div style={{
          width:          64,
          height:         64,
          borderRadius:   '50%',
          background:     `${meta.accent}18`,
          border:         `2px solid ${meta.accent}35`,
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'center',
          fontSize:       30,
          margin:         '0 auto 16px',
          animation:      'overlayIconPulse 1.8s ease-in-out infinite',
        }}>
          {meta.icon}
        </div>

        {/* Headline */}
        <div style={{
          fontFamily:    "'Fraunces', serif",
          fontWeight:    700,
          fontSize:      22,
          color:         '#1c1406',
          marginBottom:  6,
          letterSpacing: '-0.3px',
        }}>
          Stay Focused!
        </div>

        {/* Type label */}
        <div style={{
          fontFamily:    "'Space Mono', monospace",
          fontSize:      10,
          letterSpacing: 2,
          color:         meta.accent,
          marginBottom:  10,
        }}>
          {meta.title.toUpperCase()}
        </div>

        {/* Reason */}
        {event?.reason && (
          <div style={{
            fontSize:    13,
            color:       'rgba(28,20,6,0.5)',
            lineHeight:  1.6,
            marginBottom: 14,
          }}>
            {event.reason}
          </div>
        )}

        {/* Tip */}
        <div style={{
          fontSize:       12,
          color:          meta.accent,
          fontStyle:      'italic',
          fontFamily:     "'Fraunces', serif",
          marginBottom:   16,
        }}>
          {meta.tip}
        </div>

        {/* Score delta chip */}
        {event?.scoreDelta !== undefined && (
          <div style={{
            display:        'inline-flex',
            alignItems:     'center',
            gap:            5,
            background:     'rgba(244,63,94,0.08)',
            border:         '1.5px solid rgba(244,63,94,0.2)',
            borderRadius:   100,
            padding:        '4px 14px',
            fontFamily:     "'Space Mono', monospace",
            fontSize:       10,
            color:          '#be123c',
            letterSpacing:  1,
          }}>
            Focus score {event.scoreDelta} pts → {event.scoreAfter}
          </div>
        )}

        {/* Dismiss hint */}
        <div style={{
          marginTop:     12,
          fontFamily:    "'Space Mono', monospace",
          fontSize:      9,
          letterSpacing: 2,
          color:         'rgba(28,20,6,0.25)',
        }}>
          TAP TO DISMISS
        </div>
      </div>

      <style>{`
        @keyframes overlayIconPulse {
          0%, 100% { transform: scale(1); }
          50%      { transform: scale(1.08); }
        }
      `}</style>
    </div>
  );
}
