// src/components/AlertSystem.js
import { useEffect, useRef } from 'react';
import { playSound } from '../services/soundManager';

const COOLDOWN = 5000; // 5 seconds cooldown between same alert type

export default function AlertSystem({ overlay }) {
  const lastAlert = useRef({});

  useEffect(() => {
    if (overlay.show && overlay.type) {
      const now = Date.now();
      const lastTime = lastAlert.current[overlay.type];
      
      // Only play sound if cooldown has passed
      if (!lastTime || now - lastTime > COOLDOWN) {
        playSound(overlay.type);
        lastAlert.current[overlay.type] = now;
      }
    }
  }, [overlay]);

  return null;
}