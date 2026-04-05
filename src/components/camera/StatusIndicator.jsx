/**
 * StatusIndicator.jsx
 * ─────────────────────────────────────────────────────────────
 * The floating status chip that sits at the top-centre of the
 * camera feed panel. Transitions smoothly between states with
 * matching colours and icons.
 *
 * Props:
 *   camState: 'idle' | 'focused' | 'distracted' | 'absent'
 * ─────────────────────────────────────────────────────────────
 */

const STATES = {
  idle: {
    text:    'INITIALISING',
    dot:     'rgba(28,20,6,0.3)',
    bg:      'rgba(255,255,255,0.7)',
    border:  'rgba(28,20,6,0.1)',
    color:   'rgba(28,20,6,0.5)',
    blink:   false,
  },
  focused: {
    text:    'FOCUSED',
    dot:     '#10b981',
    bg:      'rgba(209,250,229,0.88)',
    border:  'rgba(16,185,129,0.35)',
    color:   '#065f46',
    blink:   false,
  },
  distracted: {
    text:    'DISTRACTED',
    dot:     '#f43f5e',
    bg:      'rgba(255,241,242,0.92)',
    border:  'rgba(244,63,94,0.4)',
    color:   '#be123c',
    blink:   true,
  },
  absent: {
    text:    'LOOKING AWAY',
    dot:     '#f59e0b',
    bg:      'rgba(254,243,199,0.88)',
    border:  'rgba(245,158,11,0.38)',
    color:   '#92600a',
    blink:   true,
  },
};

const PREFIX = {
  idle:       '○',
  focused:    '●',
  distracted: '⚠',
  absent:     '◎',
};

/**
 * @param {{ camState: 'idle'|'focused'|'distracted'|'absent' }} props
 */
export default function StatusIndicator({ camState = 'idle' }) {
  const s = STATES[camState] ?? STATES.idle;

  return (
    <>
      <div
        style={{
          position:       'absolute',
          top:            10,
          left:           '50%',
          transform:      'translateX(-50%)',
          display:        'flex',
          alignItems:     'center',
          gap:            6,
          padding:        '4px 14px',
          borderRadius:   100,
          background:     s.bg,
          border:         `1px solid ${s.border}`,
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          whiteSpace:     'nowrap',
          zIndex:         12,
          transition:     'background 0.45s ease, border-color 0.45s ease',
          boxShadow:      '0 2px 12px rgba(0,0,0,0.06)',
        }}
      >
        {/* Dot */}
        <div
          style={{
            width:        6,
            height:       6,
            borderRadius: '50%',
            background:   s.dot,
            boxShadow:    `0 0 5px ${s.dot}`,
            flexShrink:   0,
            transition:   'background 0.4s ease',
            animation:    s.blink ? 'chipDotBlink 1.4s ease-in-out infinite' : 'none',
          }}
        />

        {/* Prefix symbol + text */}
        <span
          style={{
            fontFamily:    "'Space Mono', monospace",
            fontSize:      8.5,
            letterSpacing: 2,
            color:         s.color,
            transition:    'color 0.4s ease',
            fontWeight:    700,
          }}
        >
          {PREFIX[camState]} &nbsp;{s.text}
        </span>
      </div>

      <style>{`
        @keyframes chipDotBlink {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%      { opacity: 0.35; transform: scale(0.8); }
        }
      `}</style>
    </>
  );
}
