// src/App.js
import React, { useState } from 'react';
import ReflexEngine from './components/ReflexEngine';
import Overlay from './components/Overlay';
import AlertSystem from './components/AlertSystem';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import WebcamMonitor from './components/WebcamMonitor';
import './App.css';

function App() {
  // Overlay state
  const [overlay, setOverlay] = useState({ 
    show: false, 
    type: null, 
    message: '', 
    duration: 5,
    onSnooze: null 
  });

  // Detection state - will be updated by WebcamMonitor/Person A's AI
  const [detection, setDetection] = useState({
    phoneDetected: false,
    eyeMovementLevel: 0,
    noiseLevel: 0
  });

  // Handle detection updates from WebcamMonitor
  const handleDetectionUpdate = (newDetection) => {
    setDetection(newDetection);
  };

  // Handle overlay close
  const handleOverlayClose = (type, snooze = false) => {
    setOverlay({ ...overlay, show: false });
    
    if (snooze) {
      console.log(`${type} alert snoozed for 2 minutes`);
    }
  };

  return (
    <div className="app-container">
      <h1>🧠 FocusGuard - AI Distraction Monitor</h1>
      <p>Your intelligent focus companion powered by computer vision</p>

      {/* Webcam Monitor - displays camera feed and runs AI detection */}
      <WebcamMonitor onDetectionUpdate={handleDetectionUpdate} />

      {/* ReflexEngine monitors detection state and triggers overlays */}
      <ReflexEngine detection={detection} setOverlay={setOverlay} />

      {/* Show Overlay if triggered */}
      {overlay.show && overlay.type && (
        <Overlay
          type={overlay.type}
          message={overlay.message}
          duration={overlay.duration}
          onClose={handleOverlayClose}
          onSnooze={overlay.onSnooze}
        />
      )}

      {/* AlertSystem handles audio playback */}
      <AlertSystem overlay={overlay} />

      {/* Analytics Dashboard shows session stats */}
      <AnalyticsDashboard detection={detection} />

      {/* ============================================ */}
      {/* SIMULATION PANEL (Remove when AI is ready) */}
      {/* ============================================ */}
      <div className="simulation-panel">
        <h3>🧪 Simulation Panel (For Testing)</h3>
        <p style={{ fontSize: '14px', color: '#666', marginBottom: '15px' }}>
          Simulate AI detection states to test the alert system
        </p>

        <div style={{ marginBottom: '20px' }}>
          <h4>Manual Overlays (Direct Trigger)</h4>
          <button
            onClick={() =>
              setOverlay({
                show: true,
                type: 'phone',
                message: '📱 Phone detected! Stay focused.',
                duration: 5,
                onSnooze: () => console.log('Phone snoozed')
              })
            }
          >
            📱 Phone Warning
          </button>

          <button
            onClick={() =>
              setOverlay({
                show: true,
                type: 'eyes',
                message: '👀 Eye strain detected! Take a break.',
                duration: 5,
                onSnooze: () => console.log('Eyes snoozed')
              })
            }
          >
            👀 Eyes Alert
          </button>

          <button
            onClick={() =>
              setOverlay({
                show: true,
                type: 'noise',
                message: '🔊 High noise detected! Concentrate.',
                duration: 5,
                onSnooze: () => console.log('Noise snoozed')
              })
            }
          >
            🔊 Noise Alert
          </button>
        </div>

        <div style={{ marginTop: '20px' }}>
          <h4>Simulate AI Detection State</h4>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setDetection({ ...detection, phoneDetected: !detection.phoneDetected })}
              style={{ 
                background: detection.phoneDetected ? '#f44336' : '#4caf50' 
              }}
            >
              {detection.phoneDetected ? '📱 Phone ON' : '📱 Phone OFF'}
            </button>

            <button
              onClick={() => setDetection({ ...detection, eyeMovementLevel: detection.eyeMovementLevel > 0 ? 0 : 30 })}
              style={{ 
                background: detection.eyeMovementLevel > 0 ? '#ff9800' : '#4caf50' 
              }}
            >
              👀 Eye Movement: {detection.eyeMovementLevel}
            </button>

            <button
              onClick={() => setDetection({ ...detection, noiseLevel: detection.noiseLevel > 0 ? 0 : 30 })}
              style={{ 
                background: detection.noiseLevel > 0 ? '#2196f3' : '#4caf50' 
              }}
            >
              🔊 Noise Level: {detection.noiseLevel}
            </button>
          </div>

          <div style={{ marginTop: '15px', padding: '10px', background: '#fff3cd', borderRadius: '5px' }}>
            <strong>📝 Note for Integration:</strong>
            <p style={{ margin: '5px 0', fontSize: '14px' }}>
              Your teammate should replace the <code>detection</code> state with real AI detection data from their hooks.
              The expected format is:
            </p>
            <pre style={{ background: '#f5f5f5', padding: '10px', borderRadius: '5px', fontSize: '12px' }}>
{`{
  phoneDetected: boolean,
  eyeMovementLevel: number (0-100),
  noiseLevel: number (0-100)
}`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;