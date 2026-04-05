/**
 * FocusScoreRing.jsx  (v2 — fixed)
 * ─────────────────────────────────────────────────────────────
 * Fix: gauge offset is now computed internally from `score` prop
 * so the arc always matches the displayed number — no stale prop
 * mismatch possible.
 *
 * Outer API unchanged: just pass `score` (0-100) and optional
 * color/label overrides.
 * ─────────────────────────────────────────────────────────────
 */

const RADIUS = 58;
const CIRC   = 2 * Math.PI * RADIUS; // ≈ 364.4

function scoreTheme(s) {
  if (s >= 70) return { color: '#10b981', label: 'EXCELLENT' };
  if (s >= 40) return { color: '#f59e0b', label: 'MODERATE'  };
  return              { color: '#f43f5e', label: 'LOW'       };
}

/**
 * @param {object}      props
 * @param {number}      props.score      0–100
 * @param {string}      [props.reason]   distraction reason tag below gauge
 * @param {number}      [props.size=160]
 */
export default function FocusScoreRing({ score = 100, reason = null, size = 160 }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));

  // Compute everything from score directly — no prop dependency
  const offset = CIRC - (clamped / 100) * CIRC;
  const { color, label } = scoreTheme(clamped);

  const cx = size / 2;
  const cy = size / 2;

  // 5 tick marks at 0 / 25 / 50 / 75 / 100
  const ticks = [0, 25, 50, 75, 100].map(v => {
    const a = (-90 + (v / 100) * 360) * (Math.PI / 180);
    return {
      x1: cx + (RADIUS + 7)  * Math.cos(a),
      y1: cy + (RADIUS + 7)  * Math.sin(a),
      x2: cx + (RADIUS + 14) * Math.cos(a),
      y2: cy + (RADIUS + 14) * Math.sin(a),
    };
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>

      {/* Label */}
      <div style={{
        fontFamily:    "'DM Sans', sans-serif",
        fontSize:      11,
        fontWeight:    700,
        letterSpacing: 2.5,
        color:         'rgba(28,20,6,0.38)',
        textTransform: 'uppercase',
      }}>
        Focus Score
      </div>

      <svg
        viewBox={`0 0 ${size} ${size}`}
        width={size}
        height={size}
        style={{ overflow: 'visible', display: 'block' }}
      >
        {/* Outer glow ring */}
        <circle cx={cx} cy={cy} r={RADIUS + 10}
          fill="none" stroke={color} strokeWidth={1} opacity={0.12}
          style={{ transition: 'stroke 0.6s ease' }}
        />

        {/* Track */}
        <circle cx={cx} cy={cy} r={RADIUS}
          fill="none" stroke="rgba(28,20,6,0.07)" strokeWidth={12}
        />

        {/* Progress arc — offset computed from score directly */}
        <circle
          cx={cx} cy={cy} r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth={12}
          strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${cx} ${cy})`}
          style={{
            transition: 'stroke-dashoffset 0.9s cubic-bezier(0.16,1,0.3,1), stroke 0.5s ease',
            filter:     `drop-shadow(0 0 6px ${color}88)`,
          }}
        />

        {/* Tick marks */}
        {ticks.map((t, i) => (
          <line key={i}
            x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2}
            stroke="rgba(28,20,6,0.12)" strokeWidth={1.5}
          />
        ))}

        {/* Score number */}
        <text
          x={cx} y={cy - 6}
          textAnchor="middle"
          fontFamily="Fraunces, serif"
          fontWeight={900}
          fontSize={34}
          fill="#1c1406"
          style={{ transition: 'all 0.4s ease' }}
        >
          {clamped}
        </text>

        {/* "FOCUS" label */}
        <text
          x={cx} y={cy + 10}
          textAnchor="middle"
          fontFamily="DM Sans, sans-serif"
          fontWeight={700}
          fontSize={9}
          fill="rgba(28,20,6,0.38)"
          letterSpacing={2}
        >
          FOCUS
        </text>

        {/* Status dot */}
        <circle cx={cx} cy={cy + 28} r={4} fill={color}
          style={{ filter: `drop-shadow(0 0 4px ${color})`, transition: 'fill 0.5s ease' }}
        />

        {/* Score label (EXCELLENT / MODERATE / LOW) */}
        <text
          x={cx} y={cy + 50}
          textAnchor="middle"
          fontFamily="DM Sans, sans-serif"
          fontWeight={700}
          fontSize={10}
          fill={color}
          letterSpacing={2}
          style={{ transition: 'fill 0.5s ease' }}
        >
          {label}
        </text>
      </svg>

      {/* Distraction reason tag */}
      {reason && (
        <div style={{
          background:    'rgba(254,243,199,0.88)',
          border:        '1.5px solid rgba(245,158,11,0.3)',
          borderRadius:  10,
          padding:       '5px 12px',
          fontFamily:    "'DM Sans', sans-serif",
          fontSize:      11,
          fontWeight:    500,
          color:         '#92600a',
          lineHeight:    1.55,
          maxWidth:      200,
          textAlign:     'center',
          animation:     'reasonFadeIn 0.3s ease',
        }}>
          ⚡ {reason}
        </div>
      )}

      <style>{`
        @keyframes reasonFadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
