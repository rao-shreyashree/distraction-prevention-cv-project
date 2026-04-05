/**
 * useDistractionCounter.js
 * ─────────────────────────────────────────────────────────────
 * Maintains the distraction count map, full event log, and
 * per-type breakdown percentages. Exposes an `addEvent` function
 * that the Dashboard calls whenever ReflexEngine fires onDistraction.
 *
 * Usage:
 *   const {
 *     counts, total, log, breakdown,
 *     addEvent, clearLog
 *   } = useDistractionCounter();
 * ─────────────────────────────────────────────────────────────
 */

import { useState, useCallback, useMemo } from 'react';

const INITIAL_COUNTS = { eye: 0, face: 0, phone: 0, noise: 0 };

/** Max log entries kept in state (oldest are dropped) */
const MAX_LOG = 100;

export default function useDistractionCounter() {
  const [counts, setCounts] = useState({ ...INITIAL_COUNTS });
  const [log,    setLog]    = useState(/** @type {import('../features/reflex/ReflexEngine').DistractionEvent[]} */ ([]));

  /**
   * Record a new DistractionEvent from ReflexEngine.
   * @param {import('../features/reflex/ReflexEngine').DistractionEvent} event
   */
  const addEvent = useCallback((event) => {
    // Update count map
    setCounts(prev => ({
      ...prev,
      [event.type]: (prev[event.type] ?? 0) + 1,
    }));

    // Prepend to log (newest first), cap at MAX_LOG
    setLog(prev => [event, ...prev].slice(0, MAX_LOG));
  }, []);

  /** Reset everything (e.g. on session restart) */
  const reset = useCallback(() => {
    setCounts({ ...INITIAL_COUNTS });
    setLog([]);
  }, []);

  // ── Derived ──────────────────────────────────────────────
  const total = useMemo(
    () => Object.values(counts).reduce((a, b) => a + b, 0),
    [counts]
  );

  /**
   * Per-type percentage of total distractions.
   * { eye: 33, face: 17, phone: 33, noise: 17 }
   */
  const breakdown = useMemo(() => {
    const denom = total || 1;
    return Object.fromEntries(
      Object.entries(counts).map(([k, v]) => [k, Math.round((v / denom) * 100)])
    );
  }, [counts, total]);

  /**
   * The type with the highest count (null if all zero).
   */
  const worstType = useMemo(() => {
    if (total === 0) return null;
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  }, [counts, total]);

  /**
   * Efficiency score: starts at 100, drops 5 pts per distraction, floored at 0.
   */
  const efficiency = useMemo(() => Math.max(0, 100 - total * 5), [total]);

  return {
    counts,
    total,
    log,
    breakdown,
    worstType,
    efficiency,
    addEvent,
    reset,
  };
}
