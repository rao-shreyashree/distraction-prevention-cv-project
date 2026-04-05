/**
 * detectionStateManager.js
 * ─────────────────────────────────────────────────────────────
 * Singleton service that handles all localStorage persistence for
 * FocusGuard: session history, streak tracking, and achievements.
 *
 * Keeps engines and hooks free of storage concerns.
 *
 * Usage:
 *   import { detectionStateManager as dsm } from './detectionStateManager';
 *   dsm.startSession();
 *   dsm.recordDistraction(event);
 *   dsm.endSession(summary);
 *   const history  = dsm.getSessionHistory();
 *   const streak   = dsm.getStreak();
 * ─────────────────────────────────────────────────────────────
 */

const KEYS = {
  sessions:     'fg_sessions',
  achievements: 'fg_achievements',
  streak:       'fg_streak',
  lastDate:     'fg_last_session_date',
  prefs:        'fg_prefs',
};

const MAX_SESSIONS = 50; // rolling window of stored sessions

// ── Helpers ────────────────────────────────────────────────────────────────
function todayStr() {
  return new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
}

function read(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v !== null ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('[detectionStateManager] localStorage write failed:', e);
  }
}

// ── Manager class ──────────────────────────────────────────────────────────
class DetectionStateManager {
  constructor() {
    this._sessionStart  = null;
    this._pendingEvents = [];
  }

  // ─── Session lifecycle ──────────────────────────────────────

  startSession() {
    this._sessionStart  = Date.now();
    this._pendingEvents = [];
  }

  /**
   * Called by useDetection when ReflexEngine fires onDistraction.
   * Accumulates events so they're included in the saved summary.
   * @param {import('../features/reflex/ReflexEngine').DistractionEvent} event
   */
  recordDistraction(event) {
    this._pendingEvents.push({
      type:      event.type,
      reason:    event.reason,
      timestamp: event.timestamp,
    });
  }

  /**
   * Called by useDetection on session stop.
   * Persists the full session summary to localStorage.
   * @param {import('../features/reflex/ReflexEngine').SessionSummary|null} summary
   */
  endSession(summary) {
    if (!this._sessionStart) return;

    const durationMs = Date.now() - this._sessionStart;

    /** @type {StoredSession} */
    const record = {
      id:          `session_${this._sessionStart}`,
      date:        new Date(this._sessionStart).toLocaleString(),
      dateISO:     new Date(this._sessionStart).toISOString(),
      durationMs,
      durationFmt: this._formatMs(durationMs),
      score:       summary?.finalScore     ?? 0,
      efficiency:  summary?.efficiency     ?? 0,
      counts:      summary?.counts         ?? { eye: 0, face: 0, phone: 0, noise: 0 },
      totalDist:   summary?.totalDistractions ?? 0,
      events:      this._pendingEvents,
    };

    // Rolling history
    const existing = read(KEYS.sessions, []);
    const updated  = [record, ...existing].slice(0, MAX_SESSIONS);
    write(KEYS.sessions, updated);

    // Streak update
    this._updateStreak();

    this._sessionStart  = null;
    this._pendingEvents = [];
  }

  // ─── Achievements ───────────────────────────────────────────

  /**
   * @param {{ id: string, name: string, icon: string }} ach
   */
  recordAchievement(ach) {
    const existing = read(KEYS.achievements, []);
    if (existing.find(a => a.id === ach.id)) return; // already stored
    write(KEYS.achievements, [
      ...existing,
      { ...ach, earnedAt: new Date().toISOString() },
    ]);
  }

  getAchievements() {
    return read(KEYS.achievements, []);
  }

  clearAchievements() {
    write(KEYS.achievements, []);
  }

  // ─── Session history ────────────────────────────────────────

  /**
   * @returns {StoredSession[]}
   */
  getSessionHistory() {
    return read(KEYS.sessions, []);
  }

  clearSessionHistory() {
    write(KEYS.sessions, []);
  }

  /**
   * Aggregate stats across all stored sessions.
   */
  getLifetimeStats() {
    const sessions = this.getSessionHistory();
    if (!sessions.length) {
      return {
        totalSessions:    0,
        totalFocusMs:     0,
        avgScore:         0,
        avgEfficiency:    0,
        totalDistractions:0,
        countsByType:     { eye: 0, face: 0, phone: 0, noise: 0 },
      };
    }

    const totalSessions     = sessions.length;
    const totalFocusMs      = sessions.reduce((a, s) => a + s.durationMs, 0);
    const avgScore          = Math.round(sessions.reduce((a, s) => a + s.score, 0) / totalSessions);
    const avgEfficiency     = Math.round(sessions.reduce((a, s) => a + s.efficiency, 0) / totalSessions);
    const totalDistractions = sessions.reduce((a, s) => a + s.totalDist, 0);
    const countsByType      = sessions.reduce((acc, s) => {
      Object.entries(s.counts ?? {}).forEach(([k, v]) => {
        acc[k] = (acc[k] ?? 0) + v;
      });
      return acc;
    }, { eye: 0, face: 0, phone: 0, noise: 0 });

    return { totalSessions, totalFocusMs, avgScore, avgEfficiency, totalDistractions, countsByType };
  }

  // ─── Streak ────────────────────────────────────────────────

  /**
   * @returns {{ current: number, best: number, lastDate: string }}
   */
  getStreak() {
    return read(KEYS.streak, { current: 0, best: 0, lastDate: '' });
  }

  _updateStreak() {
    const today    = todayStr();
    const streak   = this.getStreak();
    const lastDate = streak.lastDate;

    if (lastDate === today) {
      // Already counted today — no change
      return;
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    const newCurrent = (lastDate === yesterdayStr)
      ? streak.current + 1   // consecutive day
      : 1;                   // streak broken or first session

    const newBest = Math.max(streak.best, newCurrent);

    write(KEYS.streak, {
      current:  newCurrent,
      best:     newBest,
      lastDate: today,
    });
  }

  // ─── Preferences ───────────────────────────────────────────

  getPrefs() {
    return read(KEYS.prefs, {
      sensitivity: 'medium',
      muted:       false,
      volume:      0.6,
      theme:       'light',
    });
  }

  savePrefs(prefs) {
    const existing = this.getPrefs();
    write(KEYS.prefs, { ...existing, ...prefs });
  }

  // ─── Private helpers ────────────────────────────────────────

  _formatMs(ms) {
    const totalSecs = Math.floor(ms / 1000);
    const m = Math.floor(totalSecs / 60);
    const s = totalSecs % 60;
    return `${m}m ${s}s`;
  }
}

// Export singleton
export const detectionStateManager = new DetectionStateManager();
export default detectionStateManager;

/**
 * @typedef {Object} StoredSession
 * @property {string} id
 * @property {string} date          Human-readable locale string
 * @property {string} dateISO       ISO 8601
 * @property {number} durationMs
 * @property {string} durationFmt   e.g. "12m 34s"
 * @property {number} score         Final focus score 0–100
 * @property {number} efficiency    0–100
 * @property {object} counts        { eye, face, phone, noise }
 * @property {number} totalDist
 * @property {any[]}  events        Lightweight distraction event log
 */
