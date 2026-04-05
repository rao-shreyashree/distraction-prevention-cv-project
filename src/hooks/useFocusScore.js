/**
 * useFocusScore.js
 * ─────────────────────────────────────────────────────────────
 * Manages the live focus score display state.
 * ReflexEngine owns the actual score computation — this hook
 * just receives updates via `setScore` and maintains history +
 * derived UI states (color, label, alert visibility).
 *
 * Usage:
 *   const {
 *     score, history, color, label,
 *     showAlert, alertEvent, alertReason,
 *     setScore, triggerAlert, dismissAlert
 *   } = useFocusScore();
 * ─────────────────────────────────────────────────────────────
 */

import { useState, useCallback, useRef, useMemo, useEffect } from 'react';

const INITIAL_SCORE   = 100;
const ALERT_DURATION  = 2600;   // ms alert overlay stays visible
const HISTORY_MAX     = 80;     // max data points in the line chart

/** Map score → { color, label } */
function scoreTheme(score) {
  if (score >= 70) return { color: '#10b981', label: 'EXCELLENT' };
  if (score >= 40) return { color: '#f59e0b', label: 'MODERATE'  };
  return              { color: '#f43f5e', label: 'LOW'       };
}

export default function useFocusScore() {
  const [score,      setScoreState] = useState(INITIAL_SCORE);
  const [history,    setHistory]    = useState([INITIAL_SCORE]);
  const [showAlert,  setShowAlert]  = useState(false);
  const [alertEvent, setAlertEvent] = useState(/** @type {import('../features/reflex/ReflexEngine').DistractionEvent|null} */ (null));

  const alertTimer = useRef(null);

  // ── History sampling ───────────────────────────────────────
  // Push to history every 4 s (driven externally via setScore calls,
  // but we sample on a timer so the chart always has regular intervals)
  const scoreRef = useRef(INITIAL_SCORE);
  useEffect(() => {
    const t = setInterval(() => {
      setHistory(h => [...h.slice(-(HISTORY_MAX - 1)), Math.round(scoreRef.current)]);
    }, 4000);
    return () => clearInterval(t);
  }, []);

  // ── Public setters ─────────────────────────────────────────

  /**
   * Called by ReflexEngine.onFocusUpdate — just updates the display value.
   * @param {number} newScore
   */
  const setScore = useCallback((newScore) => {
    const clamped = Math.max(0, Math.min(100, newScore));
    scoreRef.current = clamped;
    setScoreState(clamped);
  }, []);

  /**
   * Show the distraction alert overlay.
   * Called by Dashboard when ReflexEngine fires onDistraction.
   * @param {import('../features/reflex/ReflexEngine').DistractionEvent} event
   */
  const triggerAlert = useCallback((event) => {
    // Clear any existing timer first (prevents overlapping alerts stacking)
    if (alertTimer.current) clearTimeout(alertTimer.current);

    setAlertEvent(event);
    setShowAlert(true);

    alertTimer.current = setTimeout(() => {
      setShowAlert(false);
    }, ALERT_DURATION);
  }, []);

  /** Manually dismiss the alert (e.g. user clicks it) */
  const dismissAlert = useCallback(() => {
    if (alertTimer.current) clearTimeout(alertTimer.current);
    setShowAlert(false);
  }, []);

  /** Reset to initial state for a new session */
  const reset = useCallback(() => {
    if (alertTimer.current) clearTimeout(alertTimer.current);
    setScoreState(INITIAL_SCORE);
    setHistory([INITIAL_SCORE]);
    setShowAlert(false);
    setAlertEvent(null);
    scoreRef.current = INITIAL_SCORE;
  }, []);

  // ── Derived ────────────────────────────────────────────────
  const { color, label } = useMemo(() => scoreTheme(score), [score]);

  /** The gauge arc offset for a 58px-radius SVG circle */
  const gaugeCircumference = 2 * Math.PI * 58; // ≈ 364.4
  const gaugeOffset = useMemo(
    () => gaugeCircumference - (score / 100) * gaugeCircumference,
    [score, gaugeCircumference]
  );

  /** Trend: 'up' | 'down' | 'stable' based on last 3 history points */
  const trend = useMemo(() => {
    if (history.length < 3) return 'stable';
    const last3 = history.slice(-3);
    const delta  = last3[2] - last3[0];
    if (delta > 2)  return 'up';
    if (delta < -2) return 'down';
    return 'stable';
  }, [history]);

  return {
    score,
    history,
    color,
    label,
    gaugeOffset,
    gaugeCircumference,
    trend,
    showAlert,
    alertEvent,
    setScore,
    triggerAlert,
    dismissAlert,
    reset,
  };
}
