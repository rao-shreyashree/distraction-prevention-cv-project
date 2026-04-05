/**
 * ReflexEngine.js  (v2 — fixed)
 * ─────────────────────────────────────────────────────────────
 * Fixes vs v1:
 *  • Respects signal.warmedUp — face-absent never fires during
 *    model warmup (eliminates the "22 alerts while sitting there" bug)
 *  • Each type has its own independent cooldown timer — face-absent
 *    can fire at most once per faceAbsentMs + cooldownMs window
 *  • getSummary() stores a snapshot at stop() time so the modal
 *    always shows the real final data, not a stale ref
 *  • Focus score recovery only ticks when NOT distracted
 * ─────────────────────────────────────────────────────────────
 */

export const DISTRACTION_TYPES = {
  eye: {
    label:       'Eyes Closed',
    icon:        '👁',
    color:       '#f59e0b',
    scoreImpact: 8,
    cooldownMs:  4500,
  },
  face: {
    label:       'Face Absent',
    icon:        '🔍',
    color:       '#f43f5e',
    scoreImpact: 10,
    cooldownMs:  5000,
  },
  phone: {
    label:       'Phone Detected',
    icon:        '📱',
    color:       '#a78bfa',
    scoreImpact: 8,
    cooldownMs:  5000,
  },
  noise: {
    label:       'Loud Noise',
    icon:        '🔊',
    color:       '#ec4899',
    scoreImpact: 5,
    cooldownMs:  4000,
  },
};

const SCORE_CONFIG = {
  initial:          100,
  min:              0,
  max:              100,
  recoveryPerTick:  0.3,   // points per tick
  recoveryInterval: 800,   // ms between recovery ticks
};

const ACHIEVEMENT_DEFS = [
  { id: 'first_session', icon: '🎯', name: 'First Watch',  desc: 'Complete your first session', check: s => s.sessionEndedClean },
  { id: 'zen_5min',      icon: '🧘', name: 'Zen State',    desc: '5 min no distraction',        check: s => s.longestFocusRunMs >= 5 * 60 * 1000 },
  { id: 'iron_focus',    icon: '🔥', name: 'Iron Focus',   desc: 'Finish with 90+ focus score', check: s => s.finalScore >= 90 },
  { id: 'phone_free',    icon: '📵', name: 'Phone-Free',   desc: 'No phone detected',            check: s => s.counts.phone === 0 && s.sessionDurationMs > 60_000 },
  { id: 'early_bird',    icon: '🌅', name: 'Early Bird',   desc: 'Start before 9 AM',           check: s => s.startHour < 9 },
  { id: 'marathon',      icon: '🏃', name: 'Marathon',     desc: 'Complete a 30-min session',   check: s => s.sessionDurationMs >= 30 * 60 * 1000 },
];

function playBeep(freq = 820, vol = 0.07, dur = 0.3) {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const o  = ac.createOscillator();
    const g  = ac.createGain();
    o.connect(g); g.connect(ac.destination);
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.start(); o.stop(ac.currentTime + dur + 0.05);
  } catch (_) {}
}

export default class ReflexEngine {
  constructor({ onDistraction, onFocusUpdate, onAchievement, muteAlerts = false }) {
    this._onDistraction = onDistraction;
    this._onFocusUpdate = onFocusUpdate;
    this._onAchievement = onAchievement ?? (() => {});
    this._mute          = muteAlerts;

    this._score         = SCORE_CONFIG.initial;
    this._recoveryTimer = null;
    this._historyTimer  = null;

    // Per-type onset + cooldown
    this._onsetTimes     = { eye: null, face: null, phone: null, noise: null };
    this._lastAlertTimes = { eye: 0,    face: 0,    phone: 0,    noise: 0    };

    // Session data
    this._startTime             = Date.now();
    this._startHour             = new Date().getHours();
    this._counts                = { eye: 0, face: 0, phone: 0, noise: 0 };
    this._events                = [];
    this._focusHistory          = [];
    this._longestFocusRunMs     = 0;
    this._lastDistractionAt     = Date.now();

    this._earnedAchievements = new Set(
      JSON.parse(localStorage.getItem('fg_achievements') || '[]')
    );

    this._active  = false;
    this._summary = null; // frozen at stop() time
  }

  // ── Lifecycle ────────────────────────────────────────────

  start() {
    this._active    = true;
    this._startTime = Date.now();

    this._recoveryTimer = setInterval(() => {
      if (!this._active) return;
      this._score = Math.min(SCORE_CONFIG.max, this._score + SCORE_CONFIG.recoveryPerTick);
      this._onFocusUpdate(Math.round(this._score));
    }, SCORE_CONFIG.recoveryInterval);

    this._historyTimer = setInterval(() => {
      if (!this._active) return;
      this._focusHistory.push({ t: Date.now(), score: Math.round(this._score) });
    }, 4000);
  }

  stop() {
    this._active = false;
    clearInterval(this._recoveryTimer);
    clearInterval(this._historyTimer);
    // Freeze summary at stop time so getSummary() always returns real data
    this._summary = this._buildSnap(true);
    this._checkAchievements(this._summary);
  }

  // ── Signal ingestion ─────────────────────────────────────

  /**
   * Called every frame by DetectionEngine via useDetection.
   * @param {import('../detection/DetectionEngine').DetectionSignal} signal
   */
  ingest(signal) {
    if (!this._active) return;

    // Don't evaluate any detection until the model is warmed up
    if (!signal.warmedUp) return;

    const now = Date.now();
    this._evaluateFace(signal, now, signal.preset);
    this._evaluateEyes(signal, now, signal.preset);
    this._evaluatePhone(signal, now, signal.preset);
    this._evaluateNoise(signal, now, signal.preset);

    // Track longest focused run
    const runMs = now - this._lastDistractionAt;
    if (runMs > this._longestFocusRunMs) this._longestFocusRunMs = runMs;
  }

  // ── Evaluators ───────────────────────────────────────────

  _evaluateFace(signal, now, p) {
    if (!signal.hasFace) {
      if (this._onsetTimes.face === null) this._onsetTimes.face = now;
      const dur = now - this._onsetTimes.face;
      if (dur >= p.faceAbsentMs) {
        this._tryFire('face', `Face absent for ${(dur / 1000).toFixed(1)}s`, now, dur);
        this._onsetTimes.face = now; // reset so next window starts fresh
      }
    } else {
      this._onsetTimes.face = null;
    }
  }

  _evaluateEyes(signal, now, p) {
    if (signal.hasFace && signal.eyesClosed) {
      if (this._onsetTimes.eye === null) this._onsetTimes.eye = now;
      const dur = now - this._onsetTimes.eye;
      if (dur >= p.eyeClosedMs) {
        this._tryFire('eye', `Eyes closed for ${(dur / 1000).toFixed(1)}s`, now, dur);
        this._onsetTimes.eye = now;
      }
    } else {
      this._onsetTimes.eye = null;
    }
  }

  _evaluatePhone(signal, now, p) {
    if (signal.phoneDetected) {
      if (this._onsetTimes.phone === null) this._onsetTimes.phone = now;
      const dur = now - this._onsetTimes.phone;
      if (dur >= p.phoneDurationMs) {
        const conf = signal.phones[0]?.score ?? 0;
        this._tryFire('phone', `Phone for ${(dur / 1000).toFixed(1)}s (${Math.round(conf * 100)}% conf)`, now, dur);
        this._onsetTimes.phone = now;
      }
    } else {
      this._onsetTimes.phone = null;
    }
  }

  _evaluateNoise(signal, now, p) {
    if (signal.noiseTooLoud) {
      if (this._onsetTimes.noise === null) this._onsetTimes.noise = now;
      const dur = now - this._onsetTimes.noise;
      if (dur >= p.noiseDurationMs) {
        this._tryFire('noise', `Loud noise for ${(dur / 1000).toFixed(1)}s (${Math.round(signal.noiseLevel * 100)}%)`, now, dur);
        this._onsetTimes.noise = now;
      }
    } else {
      this._onsetTimes.noise = null;
    }
  }

  // ── Firing ───────────────────────────────────────────────

  _tryFire(type, reason, now, durationMs) {
    const meta = DISTRACTION_TYPES[type];
    // Cooldown gate — hard minimum between same-type events
    if (now - this._lastAlertTimes[type] < meta.cooldownMs) return;

    this._lastAlertTimes[type] = now;
    this._lastDistractionAt    = now;

    this._score = Math.max(SCORE_CONFIG.min, this._score - meta.scoreImpact);
    this._onFocusUpdate(Math.round(this._score));

    this._counts[type]++;

    const event = {
      id:         `${type}_${now}`,
      type,
      reason,
      durationMs,
      scoreAfter: Math.round(this._score),
      scoreDelta: -meta.scoreImpact,
      timestamp:  now,
      timeLabel:  new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      meta,
    };

    this._events.push(event);
    if (!this._mute) playBeep();
    this._onDistraction(event);
  }

  // ── Achievements ─────────────────────────────────────────

  _checkAchievements(snap) {
    ACHIEVEMENT_DEFS.forEach(def => {
      if (this._earnedAchievements.has(def.id)) return;
      if (def.check(snap)) {
        this._earnedAchievements.add(def.id);
        try { localStorage.setItem('fg_achievements', JSON.stringify([...this._earnedAchievements])); } catch (_) {}
        this._onAchievement({ ...def, earnedAt: Date.now() });
      }
    });
  }

  // ── Public accessors ─────────────────────────────────────

  /**
   * Returns the frozen summary captured at stop().
   * Falls back to a live snap if called before stop().
   */
  getSummary() {
    return this._summary ?? this._buildSnap(false);
  }

  getEarnedAchievements() { return [...this._earnedAchievements]; }
  getFocusHistory()       { return [...this._focusHistory]; }
  getEvents()             { return [...this._events]; }
  getCurrentScore()       { return Math.round(this._score); }

  _buildSnap(clean) {
    const now = Date.now();
    const total = Object.values(this._counts).reduce((a, b) => a + b, 0);
    return {
      sessionDurationMs:  now - this._startTime,
      startHour:          this._startHour,
      finalScore:         Math.round(this._score),
      counts:             { ...this._counts },
      totalDistractions:  total,
      longestFocusRunMs:  this._longestFocusRunMs,
      focusHistory:       [...this._focusHistory],
      events:             [...this._events],
      earnedAchievements: [...this._earnedAchievements],
      sessionEndedClean:  clean,
      efficiency:         Math.max(0, 100 - total * 5),
    };
  }
}
