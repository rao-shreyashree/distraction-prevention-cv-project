// src/services/soundManager.js

/**
 * Sound Manager for FocusGuard Alert System
 * Handles audio playback for different alert types
 */

// Audio file mappings (can use web audio API or preloaded sounds)
const audioMap = {
  phone: '/sounds/phone.mp3',
  eyes: '/sounds/eyes.mp3',
  noise: '/sounds/noise.mp3'
};

// Fallback: Use Web Audio API to generate simple beep sounds
const generateBeep = (frequency = 440, duration = 200) => {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration / 1000);
  } catch (error) {
    console.warn('Audio playback failed:', error);
  }
};

/**
 * Play sound based on alert type
 * @param {string} type - Alert type: 'phone', 'eyes', or 'noise'
 */
export function playSound(type) {
  console.log(`🔊 Playing sound for: ${type}`);

  // Try to play audio file first
  if (audioMap[type]) {
    const audio = new Audio(audioMap[type]);
    audio.volume = 0.5;
    audio.play().catch(err => {
      console.warn(`Failed to play ${type} audio file, using fallback beep:`, err);
      playFallbackBeep(type);
    });
  } else {
    // Fallback to generated beeps
    playFallbackBeep(type);
  }
}

/**
 * Play fallback beep sounds when audio files are unavailable
 * @param {string} type - Alert type
 */
function playFallbackBeep(type) {
  switch (type) {
    case 'phone':
      // Double beep for phone
      generateBeep(800, 150);
      setTimeout(() => generateBeep(800, 150), 200);
      break;
    case 'eyes':
      // Gentle single beep for eye strain
      generateBeep(600, 300);
      break;
    case 'noise':
      // Triple quick beep for noise
      generateBeep(1000, 100);
      setTimeout(() => generateBeep(1000, 100), 150);
      setTimeout(() => generateBeep(1000, 100), 300);
      break;
    default:
      generateBeep(440, 200);
  }
}

/**
 * Test function to verify audio is working
 */
export function testSound() {
  console.log('🔊 Testing all alert sounds...');
  playSound('phone');
  setTimeout(() => playSound('eyes'), 1000);
  setTimeout(() => playSound('noise'), 2000);
}