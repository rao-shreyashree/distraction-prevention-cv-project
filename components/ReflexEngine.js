// src/components/ReflexEngine.js
import { useEffect, useRef } from 'react';
import { playSound } from '../services/soundManager';

export default function ReflexEngine({ detection, setOverlay }) {
  const distractionStart = useRef({ phone: null, eyes: null, noise: null });
  const snooze = useRef({ phone: false, eyes: false, noise: false });
  const alertTriggered = useRef({ phone: false, eyes: false, noise: false });

  const thresholds = {
    phoneWarning: 30,
    phoneAlarm: 120,
    eyes: 5,       // sustained high movement seconds
    noise: 10      // sustained noise seconds
  };

  // Eye decay timer
  const eyeTimer = useRef(0);

  // Handle Snooze requests from Overlay
  const handleSnooze = (type, duration = 120000) => {
    snooze.current[type] = true;
    setOverlay({ show: false }); // Hide overlay when snoozed
    
    // Auto-remove snooze after duration
    setTimeout(() => {
      snooze.current[type] = false;
      alertTriggered.current[type] = false; // Reset alert state
    }, duration);
  };

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();

      // -------------------------
      // PHONE DETECTION
      // -------------------------
      if (detection.phoneDetected) {
        if (!distractionStart.current.phone) {
          distractionStart.current.phone = now;
          alertTriggered.current.phone = false;
        }
        
        const elapsed = (now - distractionStart.current.phone) / 1000;

        if (!snooze.current.phone && !alertTriggered.current.phone) {
          if (elapsed >= thresholds.phoneWarning && elapsed < thresholds.phoneAlarm) {
            setOverlay({
              show: true,
              type: 'phone',
              message: '📱 Phone detected! Please focus.',
              duration: 5,
              onSnooze: () => handleSnooze('phone')
            });
            playSound('phone');
            alertTriggered.current.phone = true;
          } else if (elapsed >= thresholds.phoneAlarm) {
            setOverlay({
              show: true,
              type: 'phone',
              message: '📱 Phone usage too long! Alarm triggered.',
              duration: 5,
              onSnooze: () => handleSnooze('phone')
            });
            playSound('phone');
            alertTriggered.current.phone = true;
          }
        }
      } else {
        distractionStart.current.phone = null;
        snooze.current.phone = false;
        alertTriggered.current.phone = false;
      }

      // -------------------------
      // EYE MOVEMENT DETECTION (Decay Filter)
      // -------------------------
      if (detection.eyeMovementLevel > 25) {
        eyeTimer.current = Math.min(eyeTimer.current + 1, thresholds.eyes);
      } else {
        eyeTimer.current = Math.max(eyeTimer.current - 2, 0);
      }

      if (eyeTimer.current >= thresholds.eyes && !snooze.current.eyes && !alertTriggered.current.eyes) {
        setOverlay({
          show: true,
          type: 'eyes',
          message: '👀 Eye strain detected! Take a break.',
          duration: 5,
          onSnooze: () => handleSnooze('eyes')
        });
        playSound('eyes');
        alertTriggered.current.eyes = true;
        eyeTimer.current = 0; // Reset timer after alert
      }

      // Reset eye alert when timer goes back to 0
      if (eyeTimer.current === 0) {
        alertTriggered.current.eyes = false;
      }

      // -------------------------
      // NOISE DETECTION
      // -------------------------
      if (detection.noiseLevel > 25) {
        if (!distractionStart.current.noise) {
          distractionStart.current.noise = now;
          alertTriggered.current.noise = false;
        }
        
        const elapsed = (now - distractionStart.current.noise) / 1000;

        if (elapsed >= thresholds.noise && !snooze.current.noise && !alertTriggered.current.noise) {
          setOverlay({
            show: true,
            type: 'noise',
            message: '🔊 High noise detected! Concentrate.',
            duration: 5,
            onSnooze: () => handleSnooze('noise')
          });
          playSound('noise');
          alertTriggered.current.noise = true;
          distractionStart.current.noise = null; // Reset to avoid spam
        }
      } else {
        distractionStart.current.noise = null;
        snooze.current.noise = false;
        alertTriggered.current.noise = false;
      }

    }, 1000);

    return () => clearInterval(interval);
  }, [detection, setOverlay]);

  return null;
}