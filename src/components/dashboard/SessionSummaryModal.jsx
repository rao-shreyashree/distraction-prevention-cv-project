/**
 * SessionSummaryModal.jsx
 * ─────────────────────────────────────────────────────────────
 * Full-screen modal shown when the user clicks "End Session".
 * Displays the final score, efficiency, distraction breakdown,
 * longest focus run, and earned achievements for this session.
 * Offers "Save & Exit" → LandingPage, or "New Session" → restart.
 * ─────────────────────────────────────────────────────────────
 */

import { useState, useEffect } from 'react';
import { formatTime }          from '../../utils/timeUtils.js';
import { scoreColor, scoreLabel, efficiencyColor } from '../../utils/scoreUtils.js';

const DIST_META = {
  eye:   { icon: '👁',  label: 'Eyes Closed',   color: '#f59e0b' },
  face:  { icon: '🔍', label: 'Face Absent',    color: '#f43f5e' },
  phone: { icon: '📱', label: 'Phone Detected', color: '#a78bfa' },
  noise: { icon: '🔊', label: 'Loud Noise',     color: '#ec4899' },
};

function Divider() {
  return <div style={{ height: 1, background: 'rgba(28,20,6,0.06)', margin: '16px 0' }} />;
}

/**
 * @param {object}   props
 * @param {boolean}  props.open
 * @param {import('../../features/reflex/ReflexEngine').SessionSummary|null} props.summary
 * @param {function} props.onNewSession   () => void
 * @param {function} props.onExit         () => void
 */
export default function SessionSummaryModal({ open, summary, onNewSession, onExit }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
    else setVisible(false);
  }, [open]);

  if (!open || !summary) return null;

  const sc     = summary.finalScore ?? 0;
  const eff    = summary.efficiency ?? 0;
  const counts = summary.counts     ?? { eye: 0, face: 0, phone: 0, noise: 0 };
  const total  = summary.totalDistractions ?? 0;
  const durMs  = summary.sessionDurationMs ?? 0;
  const runMs  = summary.longestFocusRunMs ?? 0;
  const achs   = summary.earnedAchievements ?? [];

  const color = scoreColor(sc);
  const sLabel = scoreLabel(sc);
  const eColor = efficiencyColor(eff);

  return (
    <div style={{
      position:       'fixed',
      inset:          0,
      zIndex:         9500,
      display:        'flex',
      alignItems:     'center',
      justifyContent: 'center',
      background:     visible ? 'rgba(253,248,240,0.6)' : 'rgba(253,248,240,0)',
      backdropFilter: visible ? 'blur(12px)' : 'blur(0px)',
      WebkitBackdropFilter: visible ? 'blur(12px)' : 'blur(0px)',
      transition:     'all 0.4s ease',
      padding:        '20px',
    }}>
      <div style={{
        background:     'rgba(255,255,255,0.9)',
        border:         '1.5px solid rgba(255,255,255,0.98)',
        borderRadius:   28,
        backdropFilter: 'blur(30px)',
        WebkitBackdropFilter: 'blur(30px)',
        boxShadow:      '0 32px 80px rgba(0,0,0,0.1), 0 4px 20px rgba(0,0,0,0.06)',
        padding:        '36px 36px 28px',
        maxWidth:       480,
        width:          '100%',
        maxHeight:      '90vh',
        overflowY:      'auto',
        opacity:        visible ? 1 : 0,
        transform:      visible ? 'scale(1) translateY(0)' : 'scale(0.9) translateY(24px)',
        transition:     'opacity 0.45s cubic-bezier(0.16,1,0.3,1), transform 0.45s cubic-bezier(0.16,1,0.3,1)',
      }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 38, marginBottom: 10 }}>
            {sc >= 70 ? '🎉' : sc >= 40 ? '👍' : '💪'}
          </div>
          <div style={{
            fontFamily:    "'Fraunces', serif",
            fontWeight:    700,
            fontSize:      26,
            color:         '#1c1406',
            letterSpacing: '-0.5px',
            marginBottom:  5,
          }}>
            Session Complete
          </div>
          <div style={{
            fontFamily:    "'Space Mono', monospace",
            fontSize:      10,
            letterSpacing: 2.5,
            color:         'rgba(28,20,6,0.35)',
          }}>
            {new Date().toLocaleString()}
          </div>
        </div>

        {/* Score hero */}
        <div style={{
          background:   `${color}0f`,
          border:       `1.5px solid ${color}28`,
          borderRadius: 18,
          padding:      '20px',
          textAlign:    'center',
          marginBottom: 18,
        }}>
          <div style={{
            fontFamily:  "'Fraunces', serif",
            fontWeight:  700,
            fontSize:    64,
            color,
            lineHeight:  1,
            marginBottom: 6,
          }}>
            {sc}
          </div>
          <div style={{
            fontFamily:    "'Space Mono', monospace",
            fontSize:      10,
            letterSpacing: 2.5,
            color,
          }}>
            {sLabel} · FOCUS SCORE
          </div>
        </div>

        {/* Stats grid */}
        <div style={{
          display:             'grid',
          gridTemplateColumns: '1fr 1fr',
          gap:                 10,
          marginBottom:        18,
        }}>
          {[
            { label: 'Duration',       value: formatTime(Math.floor(durMs / 1000)), color: '#a78bfa' },
            { label: 'Efficiency',     value: `${eff}%`,                            color: eColor    },
            { label: 'Distractions',   value: total,                                color: total > 0 ? '#f43f5e' : '#10b981' },
            { label: 'Longest Focus',  value: formatTime(Math.floor(runMs / 1000)), color: '#10b981' },
          ].map(({ label, value, color: c }) => (
            <div key={label} style={{
              background:   'rgba(255,255,255,0.7)',
              border:       '1.5px solid rgba(255,255,255,0.95)',
              borderRadius: 14,
              padding:      '12px 14px',
              textAlign:    'center',
            }}>
              <div style={{ fontFamily: "'Space Mono',monospace", fontSize: 8.5, letterSpacing: 2, color: 'rgba(28,20,6,0.35)', marginBottom: 5 }}>{label.toUpperCase()}</div>
              <div style={{ fontFamily: "'Fraunces',serif", fontWeight: 700, fontSize: 20, color: c }}>{value}</div>
            </div>
          ))}
        </div>

        <Divider />

        {/* Distraction counts */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontFamily: "'Space Mono',monospace", fontSize: 9, letterSpacing: 2.5, color: 'rgba(28,20,6,0.38)', marginBottom: 10 }}>BREAKDOWN</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {Object.entries(DIST_META).map(([k, m]) => {
              const cnt = counts[k] ?? 0;
              const pct = total > 0 ? Math.round((cnt / total) * 100) : 0;
              return (
                <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 13, flexShrink: 0 }}>{m.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                      <span style={{ fontSize: 11.5, color: 'rgba(28,20,6,0.46)' }}>{m.label}</span>
                      <span style={{ fontFamily: "'Space Mono',monospace", fontSize: 11, color: m.color, fontWeight: 700 }}>{cnt}</span>
                    </div>
                    <div style={{ height: 4, background: 'rgba(28,20,6,0.07)', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: m.color, borderRadius: 4, transition: 'width 0.8s cubic-bezier(0.16,1,0.3,1)' }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Achievements earned this session */}
        {achs.length > 0 && (
          <>
            <Divider />
            <div style={{ marginBottom: 18 }}>
              <div style={{ fontFamily: "'Space Mono',monospace", fontSize: 9, letterSpacing: 2.5, color: 'rgba(28,20,6,0.38)', marginBottom: 10 }}>ACHIEVEMENTS UNLOCKED</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {achs.map(id => (
                  <div key={id} style={{
                    background:   'rgba(254,243,199,0.7)',
                    border:       '1.5px solid rgba(245,158,11,0.3)',
                    borderRadius: 100,
                    padding:      '5px 14px',
                    fontFamily:   "'Space Mono',monospace",
                    fontSize:     9,
                    color:        '#92600a',
                    letterSpacing: 1,
                  }}>
                    ✓ {id.replace(/_/g, ' ').toUpperCase()}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        <Divider />

        {/* Actions */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={onNewSession}
            style={{
              flex:          1,
              padding:       '13px',
              borderRadius:  12,
              border:        '1.5px solid rgba(245,158,11,0.3)',
              background:    'rgba(254,243,199,0.6)',
              fontFamily:    "'Space Mono',monospace",
              fontSize:      10,
              letterSpacing: 2,
              color:         '#92600a',
              cursor:        'pointer',
              transition:    'all 0.2s ease',
              fontWeight:    700,
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(254,243,199,0.9)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(254,243,199,0.6)'; }}
          >
            NEW SESSION
          </button>

          <button
            onClick={onExit}
            style={{
              flex:          1,
              padding:       '13px',
              borderRadius:  12,
              border:        'none',
              background:    'linear-gradient(135deg,#f59e0b,#ec4899)',
              fontFamily:    "'Space Mono',monospace",
              fontSize:      10,
              letterSpacing: 2,
              color:         '#fff',
              cursor:        'pointer',
              fontWeight:    700,
              boxShadow:     '0 4px 16px rgba(245,158,11,0.25)',
              transition:    'all 0.2s ease',
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(245,158,11,0.3)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 4px 16px rgba(245,158,11,0.25)'; }}
          >
            SAVE & EXIT
          </button>
        </div>
      </div>
    </div>
  );
}
