/**
 * FocusSession.jsx  (v2 — fixed)
 *
 * Fixes vs v1:
 *  • `modelReady` now comes from `detection.modelReady` (was undefined var → crash)
 *  • `handleEndSession` calls stop() which freezes the summary, THEN shows modal
 *  • `handleNewSession` resets counter + focusScore before restarting
 *  • NoiseWave uses stable heights (not Math.random on every render → flicker)
 */

import { useState, useEffect, useCallback, useRef } from 'react';

import useDetection              from '../hooks/useDetection.js';
import MainLayout                from '../components/layout/MainLayout.jsx';
import Navbar                    from '../components/layout/Navbar.jsx';
import CameraFeed                from '../components/camera/CameraFeed.jsx';
import DetectionOverlay          from '../components/camera/DetectionOverlay.jsx';
import FocusScoreRing            from '../components/dashboard/FocusScoreRing.jsx';
import AnalyticsDashboard        from '../components/dashboard/AnalyticsDashboard.jsx';
import SessionSummaryModal       from '../components/dashboard/SessionSummaryModal.jsx';
import AlertSystem               from '../components/alerts/AlertSystem.jsx';
import { DistBar, StatRow }      from '../components/dashboard/StatCard.jsx';
import { soundManager }          from '../services/soundManager.js';
import { detectionStateManager } from '../services/detectionStateManager.js';
import { DISTRACTION_META }      from '../utils/scoreUtils.js';

// ── History tab ───────────────────────────────────────────────
function HistoryTab() {
  const sessions = detectionStateManager.getSessionHistory();
  const streak   = detectionStateManager.getStreak();

  if (!sessions.length) {
    return (
      <div style={{ padding: '18px 22px' }}>
        <div style={{ background: 'rgba(255,255,255,0.72)', border: '1.5px solid rgba(255,255,255,0.95)', borderRadius: 20, padding: '48px 32px', textAlign: 'center', backdropFilter: 'blur(20px)', maxWidth: 540, margin: '0 auto' }}>
          <div style={{ fontSize: 38, marginBottom: 14 }}>📭</div>
          <div style={{ fontFamily: "'Fraunces',serif", fontWeight: 700, fontSize: 20, color: '#1c1406', marginBottom: 8 }}>No sessions yet</div>
          <div style={{ fontSize: 14, color: 'rgba(28,20,6,0.4)', lineHeight: 1.7 }}>Complete a focus session and it will appear here.</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '18px 22px' }}>
      <div style={{ background: 'rgba(254,243,199,0.65)', border: '1.5px solid rgba(245,158,11,0.25)', borderRadius: 16, padding: '14px 18px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', backdropFilter: 'blur(12px)' }}>
        <div>
          <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: 2, color: '#92600a', marginBottom: 5 }}>CURRENT STREAK</div>
          <div style={{ fontFamily: "'Fraunces',serif", fontWeight: 700, fontSize: 28, color: '#d97706' }}>🔥 {streak.current} {streak.current === 1 ? 'day' : 'days'}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: 2, color: '#92600a', marginBottom: 5 }}>BEST</div>
          <div style={{ fontFamily: "'Fraunces',serif", fontWeight: 700, fontSize: 22, color: '#d97706' }}>{streak.best} days</div>
        </div>
      </div>
      <div style={{ maxWidth: 600 }}>
        {sessions.slice(0, 12).map(s => {
          const sc    = s.score ?? 0;
          const color = sc >= 70 ? '#10b981' : sc >= 40 ? '#f59e0b' : '#f43f5e';
          return (
            <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '13px 15px', background: 'rgba(255,255,255,0.65)', border: '1.5px solid rgba(255,255,255,0.95)', borderRadius: 14, marginBottom: 8, transition: 'background .2s' }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.88)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.65)'}
            >
              <div>
                <div style={{ fontFamily: "'Fraunces',serif", fontWeight: 700, fontSize: 14, color: '#1c1406', marginBottom: 3 }}>{s.date}</div>
                <div style={{ fontSize: 12, color: 'rgba(28,20,6,0.35)' }}>{s.durationFmt} · {s.totalDist} distraction{s.totalDist !== 1 ? 's' : ''} · {s.efficiency}% efficiency</div>
              </div>
              <div style={{ fontFamily: "'Fraunces',serif", fontWeight: 700, fontSize: 28, color, lineHeight: 1 }}>{sc}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Stable noise wave (heights generated once, updated via CSS) ─
function NoiseWave({ level }) {
  const heights = useRef(Array.from({ length: 16 }, (_, i) => 6 + (i % 3) * 4 + 2));
  const color   = level > 0.35 ? '#f43f5e' : level > 0.2 ? '#f59e0b' : '#10b981';
  return (
    <div style={{ display: 'flex', alignItems: 'center', height: 26, gap: 1.5, justifyContent: 'center', marginBottom: 7 }}>
      {heights.current.map((baseH, i) => {
        const h = Math.max(4, baseH * (0.3 + level * 0.7));
        return (
          <div key={i} style={{
            width: 3, height: `${h}px`, borderRadius: 3,
            background: color, opacity: 0.65,
            transformOrigin: 'bottom',
            transition: 'height .15s ease, background .3s',
          }} />
        );
      })}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────
export default function FocusSession({ onExit }) {
  const [activeTab,    setActiveTab]   = useState('SESSION');
  const [showSummary,  setShowSummary] = useState(false);
  const [summary,      setSummary]     = useState(null);
  const [debugOverlay, setDebugOverlay]= useState(false);
  const [muted,        setMuted]       = useState(false);
  const [sensitivity,  setSensitivity] = useState('medium');

  const detection = useDetection({
    sensitivity,
    muteAlerts: muted,
    onSessionEnd: s => {
      setSummary(s);
      setShowSummary(true);
    },
  });

  // Start on mount
  useEffect(() => {
    detection.start();
    soundManager.playSessionStart();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleEndSession = useCallback(() => {
    // stop() freezes the summary snapshot inside ReflexEngine, THEN
    // onSessionEnd fires via the callback above — no race condition.
    detection.stop();
    soundManager.playSessionEnd();
  }, [detection]);

  const handleSensitivityChange = useCallback(level => {
    setSensitivity(level);
    detection.changeSensitivity(level);
    soundManager.playClick();
  }, [detection]);

  const handleMuteToggle = useCallback(() => {
    setMuted(m => { soundManager.setMuted(!m); return !m; });
  }, []);

  const handleNewSession = useCallback(() => {
    setShowSummary(false);
    setSummary(null);
    detection.focusScore.reset?.();
    detection.counter.reset?.();
    detection.start();
    soundManager.playSessionStart();
  }, [detection]);

  const { timer, focusScore, counter, modelReady } = detection;
  const totalDist  = counter.total;
  const efficiency = counter.efficiency;

  // Camera error fallback
  if (detection.camError) {
    return (
      <MainLayout>
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ background: 'rgba(255,255,255,0.8)', border: '1.5px solid rgba(244,63,94,0.2)', borderRadius: 24, padding: '48px 40px', textAlign: 'center', maxWidth: 380, backdropFilter: 'blur(20px)' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📷</div>
            <h3 style={{ fontFamily: "'Fraunces',serif", fontWeight: 700, fontSize: 22, marginBottom: 10 }}>Camera Error</h3>
            <p style={{ color: 'rgba(28,20,6,0.45)', fontSize: 14, marginBottom: 24, lineHeight: 1.7 }}>{detection.camError}</p>
            <button onClick={onExit} style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 600, padding: '10px 24px', borderRadius: 10, border: '1.5px solid rgba(28,20,6,0.15)', background: 'rgba(255,255,255,0.7)', cursor: 'pointer' }}>← Back</button>
          </div>
        </div>
      </MainLayout>
    );
  }

  const navbar = (
    <Navbar
      formatted={timer.formatted}
      isRunning={timer.isRunning}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      sensitivity={sensitivity}
      onEndSession={handleEndSession}
      muted={muted}
      onMuteToggle={handleMuteToggle}
    />
  );

  return (
    <MainLayout navbar={navbar}>
      <style>{`
        @keyframes fadeInUp   { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
        @keyframes slideRight { from{opacity:0;transform:translateX(16px)} to{opacity:1;transform:translateX(0)} }
        @keyframes logSlide   { from{opacity:0;transform:translateX(-8px)} to{opacity:1;transform:translateX(0)} }
        @keyframes loadPulse  { 0%,100%{opacity:.5} 50%{opacity:1} }
      `}</style>

      <AlertSystem
        show={focusScore.showAlert}
        event={focusScore.alertEvent}
        onDismiss={focusScore.dismissAlert}
      />

      <SessionSummaryModal
        open={showSummary}
        summary={summary}
        onNewSession={handleNewSession}
        onExit={onExit}
      />

      {/* ── SESSION TAB ── */}
      {activeTab === 'SESSION' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 16, padding: '18px 22px', minHeight: 'calc(100vh - 62px)', alignItems: 'start', animation: 'fadeInUp .4s ease both' }}>

          {/* LEFT */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>

            {/* Camera card */}
            <div style={{ background: 'rgba(255,255,255,0.72)', border: '1.5px solid rgba(255,255,255,0.95)', borderRadius: 20, backdropFilter: 'blur(20px)', boxShadow: '0 2px 18px rgba(0,0,0,0.04)', padding: 14 }}>
              <CameraFeed
                videoRef={detection.videoRef}
                canvasRef={detection.canvasRef}
                camState={detection.camState}
                hasFace={detection.hasFace}
                eyesClosed={detection.eyesClosed}
                phoneActive={detection.phoneActive}
                noiseLevel={detection.noiseLevel}
                attentionPt={detection.attentionPt}
                isDistracted={focusScore.showAlert}
              />

              {/* Status row below camera */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
                {!modelReady ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '5px 12px', borderRadius: 8, background: 'rgba(245,158,11,0.1)', border: '1.5px solid rgba(245,158,11,0.25)', animation: 'loadPulse 1.5s ease-in-out infinite' }}>
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#f59e0b' }} />
                    <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 600, color: '#92600a' }}>AI models loading… (≈6s)</span>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '5px 12px', borderRadius: 8, background: 'rgba(16,185,129,0.09)', border: '1.5px solid rgba(16,185,129,0.2)' }}>
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }} />
                    <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 600, color: '#065f46' }}>Detection active</span>
                  </div>
                )}
                <button onClick={() => setDebugOverlay(d => !d)} style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 500, padding: '5px 12px', borderRadius: 7, cursor: 'pointer', border: '1.5px solid rgba(28,20,6,0.1)', background: debugOverlay ? 'rgba(167,139,250,0.12)' : 'rgba(255,255,255,0.5)', color: debugOverlay ? '#5b21b6' : 'rgba(28,20,6,0.38)', transition: 'all .2s' }}>
                  {debugOverlay ? '🔬 Debug on' : '🔬 Debug'}
                </button>
              </div>

              {/* Debug overlay (only shown when toggled) */}
              {debugOverlay && (
                <DetectionOverlay
                  visible={debugOverlay}
                  ear={0}
                  gazeDeviation={0}
                  noiseLevel={detection.noiseLevel}
                  hasFace={detection.hasFace}
                  eyesClosed={detection.eyesClosed}
                  phoneActive={detection.phoneActive}
                  attentionPt={detection.attentionPt}
                />
              )}
            </div>

            {/* Distraction log */}
            <div style={{ background: 'rgba(255,255,255,0.72)', border: '1.5px solid rgba(255,255,255,0.95)', borderRadius: 20, backdropFilter: 'blur(20px)', boxShadow: '0 2px 18px rgba(0,0,0,0.04)', padding: '14px 16px', flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 11 }}>
                <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: 2, color: 'rgba(28,20,6,0.38)', textTransform: 'uppercase' }}>Distraction Log</span>
                <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, color: 'rgba(28,20,6,0.28)' }}>{counter.log.length} events</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto' }}>
                {counter.log.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '18px 0', color: 'rgba(28,20,6,0.28)', fontSize: 13, fontFamily: "'Fraunces',serif", fontStyle: 'italic' }}>
                    No distractions yet — you're doing great! 🎯
                  </div>
                ) : counter.log.slice(0, 12).map((e, i) => {
                  const m = DISTRACTION_META[e.type];
                  return (
                    <div key={e.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 11px', borderRadius: 11, background: 'rgba(255,255,255,0.6)', border: '1.5px solid rgba(255,255,255,0.9)', animation: `logSlide .3s ease ${i * 0.03}s both` }}>
                      <span style={{ fontSize: 13, flexShrink: 0 }}>{m?.icon}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                          <span style={{ fontSize: 11, fontWeight: 700, color: m?.color }}>{m?.label}</span>
                          <span style={{ fontSize: 10, color: 'rgba(28,20,6,0.28)', flexShrink: 0 }}>{e.timeLabel}</span>
                        </div>
                        <div style={{ fontSize: 11.5, color: 'rgba(28,20,6,0.42)', marginTop: 2, lineHeight: 1.4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.reason}</div>
                      </div>
                      <div style={{ width: 3, borderRadius: 2, background: m?.color, flexShrink: 0, alignSelf: 'stretch', opacity: 0.6 }} />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT — metrics */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11, animation: 'slideRight .5s ease both' }}>

            {/* Score gauge */}
            <div style={{ background: 'rgba(255,255,255,0.72)', border: '1.5px solid rgba(255,255,255,0.95)', borderRadius: 20, backdropFilter: 'blur(20px)', boxShadow: '0 2px 18px rgba(0,0,0,0.04)', padding: '16px 14px', textAlign: 'center' }}>
              <FocusScoreRing
                score={focusScore.score}
                reason={focusScore.alertEvent?.reason ?? null}
              />
            </div>

            {/* Distraction counts */}
            <div style={{ background: 'rgba(255,255,255,0.72)', border: '1.5px solid rgba(255,255,255,0.95)', borderRadius: 20, backdropFilter: 'blur(20px)', boxShadow: '0 2px 18px rgba(0,0,0,0.04)', padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 11 }}>
                <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: 2, color: 'rgba(28,20,6,0.38)', textTransform: 'uppercase' }}>Distractions</span>
                <span style={{ fontFamily: "'Fraunces',serif", fontWeight: 700, fontSize: 22, color: totalDist > 0 ? '#f43f5e' : '#10b981' }}>{totalDist}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {Object.entries(DISTRACTION_META).map(([k, m]) => (
                  <DistBar key={k} icon={m.icon} label={m.label} count={counter.counts[k] ?? 0} pct={counter.breakdown[k] ?? 0} color={m.color} />
                ))}
              </div>
            </div>

            {/* Noise */}
            <div style={{ background: 'rgba(255,255,255,0.72)', border: '1.5px solid rgba(255,255,255,0.95)', borderRadius: 20, backdropFilter: 'blur(20px)', boxShadow: '0 2px 18px rgba(0,0,0,0.04)', padding: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: 2, color: 'rgba(28,20,6,0.38)', textTransform: 'uppercase' }}>Noise</span>
                <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 700, color: detection.noiseLevel > 0.35 ? '#f43f5e' : detection.noiseLevel > 0.2 ? '#f59e0b' : '#10b981' }}>
                  {Math.round(detection.noiseLevel * 100)}%
                </span>
              </div>
              <NoiseWave level={detection.noiseLevel} />
              <div style={{ height: 5, background: 'rgba(28,20,6,0.07)', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${Math.round(detection.noiseLevel * 100)}%`, background: detection.noiseLevel > 0.35 ? '#f43f5e' : detection.noiseLevel > 0.2 ? '#f59e0b' : '#10b981', borderRadius: 4, transition: 'width .3s, background .3s' }} />
              </div>
            </div>

            {/* Session stats */}
            <div style={{ background: 'rgba(255,255,255,0.72)', border: '1.5px solid rgba(255,255,255,0.95)', borderRadius: 20, backdropFilter: 'blur(20px)', boxShadow: '0 2px 18px rgba(0,0,0,0.04)', padding: 13 }}>
              <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: 2, color: 'rgba(28,20,6,0.38)', marginBottom: 10, textTransform: 'uppercase' }}>Session Stats</div>
              <StatRow label="Status"     value={focusScore.showAlert ? 'DISTRACTED' : modelReady ? 'FOCUSED' : 'LOADING'} valueColor={focusScore.showAlert ? '#f43f5e' : modelReady ? '#10b981' : '#f59e0b'} />
              <StatRow label="Efficiency" value={`${efficiency}%`} valueColor={efficiency >= 70 ? '#10b981' : efficiency >= 40 ? '#f59e0b' : '#f43f5e'} />
              <StatRow label="Phone"      value={detection.phoneActive ? 'ACTIVE' : 'CLEAR'} valueColor={detection.phoneActive ? '#a78bfa' : '#10b981'} />
              <StatRow label="Streak"     value={`🔥 ${detectionStateManager.getStreak().current} days`} valueColor="#ec4899" last />
            </div>

            {/* Sensitivity */}
            <div style={{ background: 'rgba(255,255,255,0.72)', border: '1.5px solid rgba(255,255,255,0.95)', borderRadius: 20, backdropFilter: 'blur(20px)', boxShadow: '0 2px 18px rgba(0,0,0,0.04)', padding: 13 }}>
              <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: 2, color: 'rgba(28,20,6,0.38)', marginBottom: 9, textTransform: 'uppercase' }}>Sensitivity</div>
              <div style={{ display: 'flex', gap: 5 }}>
                {['low', 'medium', 'high'].map(lvl => (
                  <button key={lvl} onClick={() => handleSensitivityChange(lvl)} style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: sensitivity === lvl ? 700 : 500, padding: '7px 0', borderRadius: 8, cursor: 'pointer', flex: 1, border: `1.5px solid ${sensitivity === lvl ? 'rgba(245,158,11,0.4)' : 'rgba(28,20,6,0.1)'}`, background: sensitivity === lvl ? 'rgba(245,158,11,0.12)' : 'rgba(255,255,255,0.5)', color: sensitivity === lvl ? '#92600a' : 'rgba(28,20,6,0.45)', transition: 'all .2s' }}>
                    {lvl.charAt(0).toUpperCase() + lvl.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ANALYTICS TAB */}
      {activeTab === 'ANALYTICS' && (
        <AnalyticsDashboard
          focusHistory={detection.getFocusHistory()}
          counts={counter.counts}
          total={totalDist}
          breakdown={counter.breakdown}
          efficiency={efficiency}
          earnedIds={detection.getEarnedAchievements()}
          sessionSeconds={timer.seconds}
          score={focusScore.score}
          scoreColor={focusScore.color}
        />
      )}

      {/* HISTORY TAB */}
      {activeTab === 'HISTORY' && <HistoryTab />}
    </MainLayout>
  );
}
