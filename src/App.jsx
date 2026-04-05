/**
 * App.jsx
 * ─────────────────────────────────────────────────────────────
 * Root application component.
 * Simple client-side page state — no router library needed
 * since there are only two pages.
 *
 * Pages:
 *   'landing'  → LandingPage
 *   'session'  → FocusSession
 * ─────────────────────────────────────────────────────────────
 */

import { useState, useCallback } from 'react';
import LandingPage  from './pages/LandingPage.jsx';
import FocusSession from './pages/FocusSession.jsx';
import { soundManager } from './services/soundManager.js';

export default function App() {
  const [page, setPage] = useState('landing');

  const goToSession = useCallback(() => {
    // Unlock AudioContext on the user gesture that starts the session
    soundManager.unlock();
    setPage('session');
  }, []);

  const goToLanding = useCallback(() => {
    setPage('landing');
  }, []);

  if (page === 'session') {
    return <FocusSession onExit={goToLanding} />;
  }

  return <LandingPage onStart={goToSession} />;
}
