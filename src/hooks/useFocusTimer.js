/**
 * useFocusTimer.js
 * ─────────────────────────────────────────────────────────────
 * Manages session elapsed time with pause / resume support.
 * Returns formatted time string + raw seconds + control functions.
 *
 * Usage:
 *   const { seconds, formatted, isRunning, pause, resume, reset } = useFocusTimer();
 * ─────────────────────────────────────────────────────────────
 */

import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Format raw seconds → "MM:SS" or "H:MM:SS"
 * @param {number} secs
 * @returns {string}
 */
export function formatTime(secs) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * @param {object} [opts]
 * @param {boolean} [opts.autoStart=true]  Start ticking immediately
 * @param {number}  [opts.initialSeconds=0]
 */
export default function useFocusTimer({ autoStart = true, initialSeconds = 0 } = {}) {
  const [seconds,   setSeconds]   = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(autoStart);

  // Store "running" in a ref too so the interval callback never stales
  const runningRef = useRef(autoStart);
  const intervalRef = useRef(null);

  const tick = useCallback(() => {
    if (!runningRef.current) return;
    setSeconds(s => s + 1);
  }, []);

  useEffect(() => {
    intervalRef.current = setInterval(tick, 1000);
    return () => clearInterval(intervalRef.current);
  }, [tick]);

  const pause = useCallback(() => {
    runningRef.current = false;
    setIsRunning(false);
  }, []);

  const resume = useCallback(() => {
    runningRef.current = true;
    setIsRunning(true);
  }, []);

  const reset = useCallback(() => {
    setSeconds(initialSeconds);
  }, [initialSeconds]);

  // Derived values
  const formatted       = formatTime(seconds);
  const minutes         = Math.floor(seconds / 60);
  const progressPercent = Math.min(100, (seconds / (30 * 60)) * 100); // % of 30 min session

  return {
    seconds,
    minutes,
    formatted,
    progressPercent,
    isRunning,
    pause,
    resume,
    reset,
  };
}
