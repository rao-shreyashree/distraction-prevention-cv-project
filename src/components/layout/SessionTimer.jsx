/**
 * SessionTimer.jsx
 * ─────────────────────────────────────────────────────────────
 * The session timer shown in the top bar.
 * Renders the formatted time + a pulsing live indicator dot.
 * Receives formatted string + isRunning from useFocusTimer().
 * ─────────────────────────────────────────────────────────────
 */

/**
 * @param {object}  props
 * @param {string}  props.formatted    e.g. "12:34"
 * @param {boolean} props.isRunning
 * @param {boolean} [props.compact]    smaller layout for mobile
 */
export default function SessionTimer({ formatted = '00:00', isRunning = true, compact = false }) {
  return (
    <div style={{
      display:    'flex',
      alignItems: 'center',
      gap:        compact ? 6 : 8,
    }}>
      {/* Pulsing dot */}
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <div style={{
          width:        compact ? 6 : 7,
          height:       compact ? 6 : 7,
          borderRadius: '50%',
          background:   isRunning ? '#f43f5e' : 'rgba(28,20,6,0.25)',
          transition:   'background 0.4s ease',
        }} />
        {isRunning && (
          <div style={{
            position:     'absolute',
            inset:        -3,
            borderRadius: '50%',
            border:       '1px solid rgba(244,63,94,0.45)',
            animation:    'timerPulse 1.8s ease-out infinite',
          }} />
        )}
      </div>

      {/* Time */}
      <span style={{
        fontFamily:    "'Space Mono', monospace",
        fontSize:      compact ? 17 : 21,
        letterSpacing: compact ? 2 : 3,
        fontWeight:    700,
        color:         '#1c1406',
        transition:    'opacity 0.3s',
        opacity:       isRunning ? 1 : 0.5,
        minWidth:      compact ? 52 : 62,
      }}>
        {formatted}
      </span>

      {/* LIVE / PAUSED badge */}
      <span style={{
        fontFamily:    "'Space Mono', monospace",
        fontSize:      8,
        letterSpacing: 2,
        color:         isRunning ? 'rgba(28,20,6,0.3)' : '#f59e0b',
        transition:    'color 0.3s',
      }}>
        {isRunning ? 'LIVE' : 'PAUSED'}
      </span>

      <style>{`
        @keyframes timerPulse {
          0%   { transform: scale(1); opacity: 0.7; }
          100% { transform: scale(2.2); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
