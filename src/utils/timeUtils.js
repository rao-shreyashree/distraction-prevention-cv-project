/**
 * timeUtils.js
 * ─────────────────────────────────────────────────────────────
 * All time / duration formatting utilities used across FocusGuard.
 * Pure functions — no side effects, no imports.
 * ─────────────────────────────────────────────────────────────
 */

/**
 * Format raw seconds → "MM:SS" or "H:MM:SS".
 * Used by the session timer and history list.
 *
 * @param {number} totalSeconds
 * @returns {string}  e.g. "05:42" or "1:02:09"
 */
export function formatTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

/**
 * Format milliseconds → short human string.
 * Used in session history rows and summary modal.
 *
 * @param {number} ms
 * @returns {string}  e.g. "12m 34s" or "1h 2m"
 */
export function formatDurationMs(ms) {
  const totalSecs = Math.max(0, Math.floor(ms / 1000));
  const h   = Math.floor(totalSecs / 3600);
  const m   = Math.floor((totalSecs % 3600) / 60);
  const s   = totalSecs % 60;

  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

/**
 * Format a Date → locale time string for event log timestamps.
 *
 * @param {Date|number} date
 * @returns {string}  e.g. "14:32:09"
 */
export function formatTimeLabel(date) {
  return new Date(date).toLocaleTimeString([], {
    hour:   '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/**
 * Format a Date → locale date+time for session history headers.
 *
 * @param {Date|number} date
 * @returns {string}  e.g. "23 May 2025, 14:32"
 */
export function formatSessionDate(date) {
  return new Date(date).toLocaleString([], {
    day:    '2-digit',
    month:  'short',
    year:   'numeric',
    hour:   '2-digit',
    minute: '2-digit',
  });
}

/**
 * Get today's date string in YYYY-MM-DD format (local time).
 * Used by detectionStateManager for streak tracking.
 *
 * @returns {string}
 */
export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Check whether two YYYY-MM-DD strings are consecutive days.
 *
 * @param {string} earlier  YYYY-MM-DD
 * @param {string} later    YYYY-MM-DD
 * @returns {boolean}
 */
export function isConsecutiveDay(earlier, later) {
  const a = new Date(earlier);
  const b = new Date(later);
  const diffMs   = b - a;
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return diffDays === 1;
}

/**
 * Convert seconds to a fractional minute value.
 * Useful for chart axis labels.
 *
 * @param {number} secs
 * @returns {number}  e.g. 90 → 1.5
 */
export function secsToMinutes(secs) {
  return Math.round((secs / 60) * 10) / 10;
}
