/**
 * AlertSystem.jsx
 * ─────────────────────────────────────────────────────────────
 * Composes AlertOverlay + AlertToast into one component the
 * Dashboard imports. Manages the toast queue so multiple rapid
 * events stack cleanly without fighting each other.
 *
 * Usage (inside Dashboard / FocusSession):
 *   <AlertSystem
 *     event={focusScore.alertEvent}
 *     show={focusScore.showAlert}
 *     onDismiss={focusScore.dismissAlert}
 *   />
 * ─────────────────────────────────────────────────────────────
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import AlertOverlay from './AlertOverlay.jsx';
import AlertToast   from './AlertToast.jsx';

const MAX_TOASTS = 4;

let toastIdCounter = 0;

/**
 * @param {object} props
 * @param {boolean} props.show          from useFocusScore
 * @param {object|null} props.event     DistractionEvent
 * @param {function} props.onDismiss    from useFocusScore
 * @param {boolean} [props.toastsOnly=false]  skip the big overlay
 */
export default function AlertSystem({ show, event, onDismiss, toastsOnly = false }) {
  const [toasts, setToasts] = useState([]);
  const prevEventId = useRef(null);

  // When a new event fires, push a toast
  useEffect(() => {
    if (!event || !show) return;
    // Prevent duplicate toasts for same event id
    if (event.id === prevEventId.current) return;
    prevEventId.current = event.id;

    const id = ++toastIdCounter;
    setToasts(prev => [...prev, { id, event }].slice(-MAX_TOASTS));
  }, [event, show]);

  const dismissToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <>
      {/* Centre overlay — main visual alert */}
      {!toastsOnly && (
        <AlertOverlay
          show={show}
          event={event}
          onDismiss={onDismiss}
        />
      )}

      {/* Toast stack — top-right corner */}
      {toasts.map((t, idx) => (
        <AlertToast
          key={t.id}
          event={t.event}
          index={idx}
          onDismiss={() => dismissToast(t.id)}
        />
      ))}
    </>
  );
}
