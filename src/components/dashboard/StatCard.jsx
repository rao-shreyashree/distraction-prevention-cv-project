/**
 * StatCard.jsx
 * ─────────────────────────────────────────────────────────────
 * Generic metric card. Used throughout the dashboard for
 * focus score, distraction counts, noise level, session stats.
 *
 * Variants:
 *   default  — label + large value + optional sub-label
 *   bar      — label + value + horizontal fill bar
 *   row      — compact key/value row (for session stats list)
 * ─────────────────────────────────────────────────────────────
 */

/** @param {{ pct: number, color: string }} */
function FillBar({ pct, color }) {
  return (
    <div style={{
      height:       5,
      background:   'rgba(28,20,6,0.07)',
      borderRadius: 4,
      overflow:     'hidden',
      marginTop:    5,
    }}>
      <div style={{
        height:          '100%',
        width:           `${Math.min(100, Math.max(0, pct))}%`,
        background:      color,
        borderRadius:    4,
        transition:      'width 0.8s cubic-bezier(0.16,1,0.3,1)',
      }} />
    </div>
  );
}

/**
 * Default variant — label on top, big value, optional sub-label.
 *
 * @param {object} props
 * @param {string}   props.label
 * @param {string|number} props.value
 * @param {string}   [props.subLabel]
 * @param {string}   [props.valueColor='#1c1406']
 * @param {string}   [props.icon]
 * @param {string}   [props.className]
 * @param {object}   [props.style]
 */
export function StatCard({
  label,
  value,
  subLabel,
  valueColor = '#1c1406',
  icon,
  className = '',
  style = {},
}) {
  return (
    <div className={`stat-card ${className}`} style={{
      background:     'rgba(255,255,255,0.72)',
      border:         '1.5px solid rgba(255,255,255,0.95)',
      borderRadius:   18,
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      boxShadow:      '0 2px 16px rgba(0,0,0,0.04)',
      padding:        '15px 16px',
      ...style,
    }}>
      <div style={{
        fontFamily:    "'Space Mono', monospace",
        fontSize:      9,
        letterSpacing: 2.5,
        color:         'rgba(28,20,6,0.38)',
        marginBottom:  8,
        display:       'flex',
        alignItems:    'center',
        gap:           6,
      }}>
        {icon && <span style={{ fontSize: 11 }}>{icon}</span>}
        {label}
      </div>
      <div style={{
        fontFamily:    "'Fraunces', serif",
        fontWeight:    700,
        fontSize:      28,
        color:         valueColor,
        lineHeight:    1,
        letterSpacing: '-0.5px',
        transition:    'color 0.5s ease',
      }}>
        {value}
      </div>
      {subLabel && (
        <div style={{
          fontFamily:    "'Space Mono', monospace",
          fontSize:      9,
          letterSpacing: 1.5,
          color:         'rgba(28,20,6,0.32)',
          marginTop:     5,
        }}>
          {subLabel}
        </div>
      )}
    </div>
  );
}

/**
 * Bar variant — label + value + animated fill bar.
 *
 * @param {object} props
 * @param {string}   props.icon
 * @param {string}   props.label
 * @param {number}   props.count
 * @param {number}   props.pct      0–100
 * @param {string}   props.color
 */
export function DistBar({ icon, label, count, pct, color }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ fontSize: 13, flexShrink: 0 }}>{icon}</span>
      <div style={{ flex: 1 }}>
        <div style={{
          display:        'flex',
          justifyContent: 'space-between',
          marginBottom:   3,
        }}>
          <span style={{ fontSize: 11.5, color: 'rgba(28,20,6,0.46)' }}>{label}</span>
          <span style={{
            fontFamily:    "'Space Mono', monospace",
            fontSize:      11,
            color,
            fontWeight:    700,
          }}>{count}</span>
        </div>
        <FillBar pct={pct} color={color} />
      </div>
    </div>
  );
}

/**
 * Row variant — compact key / value pair inside a list.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {string|node} props.value
 * @param {string} [props.valueColor]
 * @param {boolean} [props.last=false]   skip bottom border on last row
 */
export function StatRow({ label, value, valueColor = '#1c1406', last = false }) {
  return (
    <div style={{
      display:        'flex',
      justifyContent: 'space-between',
      alignItems:     'center',
      padding:        '7px 0',
      borderBottom:   last ? 'none' : '1px solid rgba(28,20,6,0.05)',
    }}>
      <span style={{ fontSize: 12.5, color: 'rgba(28,20,6,0.44)' }}>{label}</span>
      <span style={{
        fontFamily:    "'Space Mono', monospace",
        fontSize:      10.5,
        fontWeight:    700,
        color:         valueColor,
      }}>{value}</span>
    </div>
  );
}

export default StatCard;
