/**
 * scoreUtils.js
 * ─────────────────────────────────────────────────────────────
 * Pure helper functions for focus score presentation.
 * No side effects, no React imports.
 * ─────────────────────────────────────────────────────────────
 */

/** Score → CSS color string */
export function scoreColor(score) {
  if (score >= 70) return '#10b981'; // green
  if (score >= 40) return '#f59e0b'; // amber
  return '#f43f5e';                  // rose
}

/** Score → human label */
export function scoreLabel(score) {
  if (score >= 70) return 'EXCELLENT';
  if (score >= 40) return 'MODERATE';
  return 'LOW';
}

/** Score → background tint for cards/chips */
export function scoreBg(score) {
  if (score >= 70) return 'rgba(16,185,129,0.1)';
  if (score >= 40) return 'rgba(245,158,11,0.1)';
  return 'rgba(244,63,94,0.1)';
}

/** Score → border color */
export function scoreBorder(score) {
  if (score >= 70) return 'rgba(16,185,129,0.28)';
  if (score >= 40) return 'rgba(245,158,11,0.28)';
  return 'rgba(244,63,94,0.28)';
}

/**
 * Compute SVG arc dashoffset for a gauge of given radius.
 *
 * @param {number} score       0–100
 * @param {number} radius      SVG circle radius (default 58)
 * @returns {{ offset: number, circumference: number }}
 */
export function gaugeOffset(score, radius = 58) {
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference;
  return { offset, circumference };
}

/** Efficiency → CSS color */
export function efficiencyColor(eff) {
  if (eff >= 70) return '#10b981';
  if (eff >= 40) return '#f59e0b';
  return '#f43f5e';
}

/**
 * Compute efficiency from total distractions (5 pts each).
 * @param {number} totalDistractions
 * @returns {number} 0–100
 */
export function calcEfficiency(totalDistractions) {
  return Math.max(0, 100 - totalDistractions * 5);
}

/**
 * Emoji grade for end-of-session celebration.
 * @param {number} score
 * @returns {string}
 */
export function sessionEmoji(score) {
  if (score >= 85) return '🎉';
  if (score >= 65) return '👍';
  if (score >= 40) return '💪';
  return '🔄';
}

/**
 * One-line verdict for the session summary modal.
 * @param {number} score
 * @param {number} efficiency
 * @returns {string}
 */
export function sessionVerdict(score, efficiency) {
  if (score >= 85 && efficiency >= 80) return 'Outstanding focus — keep it up!';
  if (score >= 70)  return 'Great session — solid concentration.';
  if (score >= 50)  return 'Decent effort — a few distractions crept in.';
  if (score >= 30)  return 'Room to improve — try lowering the noise.';
  return 'Tough session — experiment with the environment.';
}

/**
 * Map a distraction type key to its display color.
 * Centralised here so components import from one place.
 */
export const DISTRACTION_COLORS = {
  eye:   '#f59e0b',
  face:  '#f43f5e',
  phone: '#a78bfa',
  noise: '#ec4899',
};

export const DISTRACTION_META = {
  eye:   { icon: '👁',  label: 'Eyes Closed',    color: DISTRACTION_COLORS.eye   },
  face:  { icon: '🔍', label: 'Face Absent',     color: DISTRACTION_COLORS.face  },
  phone: { icon: '📱', label: 'Phone Detected',  color: DISTRACTION_COLORS.phone },
  noise: { icon: '🔊', label: 'Loud Noise',      color: DISTRACTION_COLORS.noise },
};
