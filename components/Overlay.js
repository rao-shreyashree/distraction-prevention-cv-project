// src/components/Overlay.js
import React, { useState, useEffect } from 'react';
import '../styles/overlays.css';

export default function Overlay({ type, message: customMessage, duration = 5, onClose, onSnooze }) {
  const [visible, setVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [message, setMessage] = useState('');

  // Predefined alert configurations
  const alertConfig = {
    phone: {
      message: '📱 Phone detected! Stay focused.',
      bgColor: '#fff5f5',
      borderColor: '#f44336',
      icon: '📱'
    },
    eyes: {
      message: '👀 Eye strain detected! Take a break.',
      bgColor: '#fff8e1',
      borderColor: '#ff9800',
      icon: '👀'
    },
    noise: {
      message: '🔊 High noise detected! Concentrate.',
      bgColor: '#e8f5e9',
      borderColor: '#4caf50',
      icon: '🔊'
    }
  };

  // Show overlay when type changes
  useEffect(() => {
    if (type && alertConfig[type]) {
      setVisible(true);
      setIsExiting(false);
      setMessage(customMessage || alertConfig[type].message);

      const autoDismissTimer = setTimeout(() => handleDismiss(false), duration * 1000);
      return () => clearTimeout(autoDismissTimer);
    } else {
      handleDismiss(false);
    }
  }, [type, customMessage, duration]);

  // Handle dismiss (exit animation)
  const handleDismiss = (snooze = false) => {
    setIsExiting(true);
    setTimeout(() => {
      setVisible(false);
      setIsExiting(false);
      if (onClose) onClose(type, snooze);
    }, 300);
  };

  // Handle snooze button
  const handleSnooze = () => {
    if (onSnooze) {
      onSnooze(); // Call the snooze callback from ReflexEngine
    }
    handleDismiss(true);
  };

  if (!visible && !isExiting) return null;

  const config = type ? alertConfig[type] : {};

  return (
    <div className={`overlay-container ${isExiting ? 'exiting' : ''}`}>
      <div
        className={`overlay overlay-${type}`}
        style={{
          backgroundColor: config.bgColor || '#fff',
          borderLeft: `5px solid ${config.borderColor || '#ccc'}`
        }}
      >
        <div className="overlay-header">
          <span className="alert-icon">{config.icon || '⚠️'}</span>
          <span className="alert-title">
            {type === 'phone' && 'Phone Alert'}
            {type === 'eyes' && 'Eye Care Alert'}
            {type === 'noise' && 'Noise Alert'}
          </span>
        </div>

        <div className="overlay-body">
          <p>{message}</p>
          <div className="timer-bar">
            <div
              className="timer-progress"
              style={{ animationDuration: `${duration}s` }}
            ></div>
          </div>
        </div>

        <div className="overlay-footer">
          <button
            className="dismiss-btn"
            onClick={() => handleDismiss(false)}
            aria-label="Dismiss alert"
          >
            Dismiss
          </button>
          <button
            className="snooze-btn"
            onClick={handleSnooze}
            aria-label="Snooze alert for 2 minutes"
          >
            Snooze (2 min)
          </button>
        </div>
      </div>
    </div>
  );
}