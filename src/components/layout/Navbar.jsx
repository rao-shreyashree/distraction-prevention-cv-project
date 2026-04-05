/**
 * Navbar.jsx
 * ─────────────────────────────────────────────────────────────
 * Sticky top bar for the Focus Session page.
 * Contains: logo, session timer, tab switcher, sensitivity badge,
 * mute toggle, and End Session button.
 * ─────────────────────────────────────────────────────────────
 */

import SessionTimer from './SessionTimer.jsx';

const TABS = ['SESSION', 'ANALYTICS', 'HISTORY'];

/**
 * @param {object}   props
 * @param {string}   props.formatted        timer string
 * @param {boolean}  props.isRunning
 * @param {string}   props.activeTab        'SESSION' | 'ANALYTICS' | 'HISTORY'
 * @param {function} props.onTabChange      (tab: string) => void
 * @param {string}   props.sensitivity      'low' | 'medium' | 'high'
 * @param {function} props.onEndSession     () => void
 * @param {boolean}  [props.muted=false]
 * @param {function} [props.onMuteToggle]   () => void
 */
export default function Navbar({
  formatted,
  isRunning,
  activeTab,
  onTabChange,
  sensitivity,
  onEndSession,
  muted       = false,
  onMuteToggle,
}) {
  return (
    <nav style={{
      position:       'sticky',
      top:            0,
      zIndex:         100,
      background:     'rgba(253,248,240,0.9)',
      backdropFilter: 'blur(22px)',
      WebkitBackdropFilter: 'blur(22px)',
      borderBottom:   '1.5px solid rgba(245,158,11,0.1)',
      padding:        '10px 22px',
      display:        'flex',
      alignItems:     'center',
      justifyContent: 'space-between',
      gap:            12,
    }}>

      {/* ── Left: logo + timer ─────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        {/* Logo mark */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <div style={{
            width:          32,
            height:         32,
            borderRadius:   9,
            background:     'linear-gradient(135deg,#f59e0b,#ec4899)',
            display:        'flex',
            alignItems:     'center',
            justifyContent: 'center',
            fontSize:       15,
            boxShadow:      '0 3px 10px rgba(245,158,11,0.25)',
          }}>⬡</div>
          <span style={{
            fontFamily:    "'Fraunces', serif",
            fontWeight:    700,
            fontSize:      17,
            color:         '#1c1406',
            letterSpacing: '-0.3px',
          }}>FocusGuard</span>
        </div>

        <div style={{ width: 1, height: 20, background: 'rgba(28,20,6,0.1)', flexShrink: 0 }} />

        <SessionTimer formatted={formatted} isRunning={isRunning} />
      </div>

      {/* ── Centre: tab switcher ──────────────────────────── */}
      <div style={{ display: 'flex', gap: 3 }}>
        {TABS.map(tab => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => onTabChange(tab)}
              style={{
                fontFamily:    "'Space Mono', monospace",
                fontSize:      9,
                letterSpacing: 2,
                padding:       '7px 14px',
                borderRadius:  8,
                cursor:        'pointer',
                border:        `1.5px solid ${active ? 'rgba(245,158,11,0.3)' : 'transparent'}`,
                background:    active ? 'rgba(245,158,11,0.12)' : 'none',
                color:         active ? '#92600a' : 'rgba(28,20,6,0.38)',
                transition:    'all 0.2s ease',
                fontWeight:    active ? 700 : 400,
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(245,158,11,0.06)'; }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'none'; }}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* ── Right: controls ───────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {/* Sensitivity badge */}
        <div style={{
          fontFamily:    "'Space Mono', monospace",
          fontSize:      9,
          letterSpacing: 1,
          color:         'rgba(28,20,6,0.35)',
          padding:       '6px 12px',
          background:    'rgba(255,255,255,0.65)',
          border:        '1.5px solid rgba(255,255,255,0.95)',
          borderRadius:  8,
          backdropFilter:'blur(10px)',
        }}>
          SENS: <span style={{ color: '#d97706', fontWeight: 700 }}>{sensitivity.toUpperCase()}</span>
        </div>

        {/* Mute toggle */}
        {onMuteToggle && (
          <button
            onClick={onMuteToggle}
            title={muted ? 'Unmute alerts' : 'Mute alerts'}
            style={{
              width:          34,
              height:         34,
              borderRadius:   9,
              border:         '1.5px solid rgba(255,255,255,0.9)',
              background:     muted ? 'rgba(244,63,94,0.08)' : 'rgba(255,255,255,0.65)',
              cursor:         'pointer',
              display:        'flex',
              alignItems:     'center',
              justifyContent: 'center',
              fontSize:       14,
              transition:     'all 0.2s',
              color:          muted ? '#f43f5e' : 'rgba(28,20,6,0.5)',
            }}
          >
            {muted ? '🔇' : '🔔'}
          </button>
        )}

        {/* End session */}
        <button
          onClick={onEndSession}
          style={{
            fontFamily:    "'Space Mono', monospace",
            fontSize:      9,
            letterSpacing: 2,
            padding:       '8px 14px',
            borderRadius:  10,
            cursor:        'pointer',
            border:        '1.5px solid rgba(244,63,94,0.28)',
            background:    'rgba(244,63,94,0.07)',
            color:         '#be123c',
            transition:    'all 0.2s ease',
            fontWeight:    700,
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(244,63,94,0.14)'; e.currentTarget.style.borderColor = 'rgba(244,63,94,0.45)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(244,63,94,0.07)'; e.currentTarget.style.borderColor = 'rgba(244,63,94,0.28)'; }}
        >
          ■ END SESSION
        </button>
      </div>
    </nav>
  );
}
