/**
 * AnalyticsDashboard.jsx
 * ─────────────────────────────────────────────────────────────
 * Renders the ANALYTICS tab content:
 *   • Focus score line chart (Chart.js)
 *   • Distraction breakdown bars
 *   • Achievement grid
 *   • Session efficiency summary
 *
 * All data comes from useDetection() props — no internal fetching.
 * ─────────────────────────────────────────────────────────────
 */

import { useEffect, useRef } from 'react';
import { DistBar } from './StatCard.jsx';

const DIST_META = {
  eye:   { icon: '👁',  label: 'Eyes Closed',    color: '#f59e0b' },
  face:  { icon: '🔍', label: 'Face Absent',     color: '#f43f5e' },
  phone: { icon: '📱', label: 'Phone Detected',  color: '#a78bfa' },
  noise: { icon: '🔊', label: 'Loud Noise',      color: '#ec4899' },
};

const ACHIEVEMENT_DEFS = [
  { id: 'first_session', icon: '🎯', name: 'First Watch',  desc: 'Complete a full session'   },
  { id: 'zen_5min',      icon: '🧘', name: 'Zen State',    desc: '5 min without distraction' },
  { id: 'iron_focus',    icon: '🔥', name: 'Iron Focus',   desc: 'Score 90+ in a session'    },
  { id: 'phone_free',    icon: '📵', name: 'Phone-Free',   desc: 'No phone detected'          },
  { id: 'early_bird',    icon: '🌅', name: 'Early Bird',   desc: 'Start before 9 AM'         },
  { id: 'marathon',      icon: '🏃', name: 'Marathon',     desc: 'Complete 30 min session'   },
];

function Card({ children, style = {} }) {
  return (
    <div style={{
      background:     'rgba(255,255,255,0.72)',
      border:         '1.5px solid rgba(255,255,255,0.95)',
      borderRadius:   20,
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      boxShadow:      '0 2px 16px rgba(0,0,0,0.04)',
      padding:        '18px 20px',
      ...style,
    }}>
      {children}
    </div>
  );
}

function SectionLabel({ children }) {
  return (
    <div style={{
      fontFamily:    "'Space Mono', monospace",
      fontSize:      9,
      letterSpacing: 2.5,
      color:         'rgba(28,20,6,0.38)',
      marginBottom:  14,
    }}>
      {children}
    </div>
  );
}

/**
 * @param {object} props
 * @param {number[]}  props.focusHistory    array of score snapshots
 * @param {object}    props.counts          { eye, face, phone, noise }
 * @param {number}    props.total           total distraction count
 * @param {object}    props.breakdown       { eye: %, face: %, ... }
 * @param {number}    props.efficiency      0–100
 * @param {string[]}  props.earnedIds       earned achievement IDs
 * @param {number}    props.sessionSeconds
 * @param {number}    props.score           current focus score
 * @param {string}    props.scoreColor
 */
export default function AnalyticsDashboard({
  focusHistory   = [],
  counts         = { eye: 0, face: 0, phone: 0, noise: 0 },
  total          = 0,
  breakdown      = {},
  efficiency     = 100,
  earnedIds      = [],
  sessionSeconds = 0,
  score          = 100,
  scoreColor     = '#10b981',
}) {
  const chartRef  = useRef(null);
  const chartInst = useRef(null);

  // ── Build / update Chart.js chart ────────────────────────
  useEffect(() => {
    if (!chartRef.current || typeof Chart === 'undefined') return;

    const ctx = chartRef.current.getContext('2d');

    if (chartInst.current) {
      chartInst.current.data.labels   = focusHistory.map((_, i) => i);
      chartInst.current.data.datasets[0].data = focusHistory;
      chartInst.current.update('none');
      return;
    }

    chartInst.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: focusHistory.map((_, i) => i),
        datasets: [{
          data:            focusHistory,
          borderColor:     '#f59e0b',
          backgroundColor: (ctx) => {
            const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 140);
            g.addColorStop(0, 'rgba(245,158,11,0.22)');
            g.addColorStop(1, 'rgba(245,158,11,0)');
            return g;
          },
          fill:        true,
          tension:     0.45,
          pointRadius: 0,
          borderWidth: 2.5,
        }],
      },
      options: {
        responsive:        false,
        animation:         { duration: 0 },
        plugins:           { legend: { display: false }, tooltip: { enabled: false } },
        scales: {
          y: {
            min:  0,
            max:  100,
            grid: { color: 'rgba(28,20,6,0.05)' },
            ticks: {
              color:        'rgba(28,20,6,0.35)',
              font:         { family: 'Space Mono', size: 9 },
              maxTicksLimit: 5,
            },
          },
          x: { display: false },
        },
      },
    });

    return () => {
      chartInst.current?.destroy();
      chartInst.current = null;
    };
  }, []); // init once

  // Update chart data on history change
  useEffect(() => {
    if (!chartInst.current) return;
    chartInst.current.data.labels          = focusHistory.map((_, i) => i);
    chartInst.current.data.datasets[0].data = focusHistory;
    chartInst.current.update('none');
  }, [focusHistory]);

  const minutes = Math.floor(sessionSeconds / 60);
  const secs    = sessionSeconds % 60;

  return (
    <div style={{
      display:             'grid',
      gridTemplateColumns: '1fr 1fr',
      gap:                 14,
      padding:             '18px 22px',
      animation:           'fadeInUp 0.4s ease both',
    }}>

      {/* ── Focus score chart (full width) ─────────────────── */}
      <Card style={{ gridColumn: '1 / -1' }}>
        <SectionLabel>FOCUS SCORE — SESSION TIMELINE</SectionLabel>
        <div style={{ position: 'relative', height: 140 }}>
          <canvas
            ref={chartRef}
            style={{ width: '100%', height: 140, display: 'block' }}
            width={600}
            height={140}
          />
          {focusHistory.length < 2 && (
            <div style={{
              position:  'absolute',
              inset:     0,
              display:   'flex',
              alignItems:'center',
              justifyContent: 'center',
              fontFamily:"'Fraunces', serif",
              fontSize:  13,
              fontStyle: 'italic',
              color:     'rgba(28,20,6,0.3)',
            }}>
              Chart fills as session progresses…
            </div>
          )}
        </div>

        {/* Summary row */}
        <div style={{
          display:             'grid',
          gridTemplateColumns: 'repeat(4,1fr)',
          gap:                 12,
          marginTop:           16,
          paddingTop:          14,
          borderTop:           '1px solid rgba(28,20,6,0.06)',
        }}>
          {[
            { label: 'SCORE',        value: Math.round(score),  color: scoreColor },
            { label: 'EFFICIENCY',   value: `${efficiency}%`,   color: efficiency >= 70 ? '#10b981' : efficiency >= 40 ? '#f59e0b' : '#f43f5e' },
            { label: 'DISTRACTIONS', value: total,              color: total > 0 ? '#f43f5e' : '#10b981' },
            { label: 'SESSION',      value: `${minutes}m ${secs}s`, color: '#a78bfa' },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: "'Space Mono',monospace", fontSize: 8.5, letterSpacing: 2, color: 'rgba(28,20,6,0.35)', marginBottom: 5 }}>{label}</div>
              <div style={{ fontFamily: "'Fraunces',serif", fontWeight: 700, fontSize: 22, color }}>{value}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* ── Breakdown ──────────────────────────────────────── */}
      <Card>
        <SectionLabel>DISTRACTION BREAKDOWN</SectionLabel>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          {Object.entries(DIST_META).map(([k, m]) => (
            <DistBar
              key={k}
              icon={m.icon}
              label={m.label}
              count={counts[k] ?? 0}
              pct={breakdown[k] ?? 0}
              color={m.color}
            />
          ))}
        </div>
        {total === 0 && (
          <div style={{
            textAlign: 'center', marginTop: 12,
            fontFamily: "'Fraunces',serif", fontStyle: 'italic',
            fontSize: 13, color: 'rgba(28,20,6,0.3)',
          }}>
            No distractions recorded 🎉
          </div>
        )}
      </Card>

      {/* ── Achievements ───────────────────────────────────── */}
      <Card>
        <SectionLabel>ACHIEVEMENTS</SectionLabel>
        <div style={{
          display:             'grid',
          gridTemplateColumns: '1fr 1fr',
          gap:                 8,
        }}>
          {ACHIEVEMENT_DEFS.map(a => {
            const earned = earnedIds.includes(a.id);
            return (
              <div
                key={a.id}
                style={{
                  borderRadius: 12,
                  padding:      '11px 12px',
                  border:       `1.5px solid ${earned ? 'rgba(245,158,11,0.3)' : 'rgba(255,255,255,0.9)'}`,
                  background:   earned ? 'rgba(254,243,199,0.65)' : 'rgba(255,255,255,0.55)',
                  transition:   'all 0.35s ease',
                  cursor:       'default',
                }}
              >
                <div style={{ fontSize: 18, marginBottom: 4 }}>{a.icon}</div>
                <div style={{
                  fontFamily:  "'Fraunces',serif",
                  fontWeight:  700,
                  fontSize:    12,
                  color:       earned ? '#1c1406' : 'rgba(28,20,6,0.32)',
                  marginBottom: 2,
                }}>{a.name}</div>
                <div style={{
                  fontSize: 10.5,
                  color:    earned ? 'rgba(28,20,6,0.42)' : 'rgba(28,20,6,0.25)',
                  lineHeight: 1.4,
                }}>{a.desc}</div>
                {earned && (
                  <div style={{
                    marginTop:     4,
                    fontFamily:    "'Space Mono',monospace",
                    fontSize:      8,
                    color:         '#d97706',
                    letterSpacing: 1,
                  }}>✓ EARNED</div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
