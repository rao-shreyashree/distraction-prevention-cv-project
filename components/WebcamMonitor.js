// src/components/WebcamMonitor.js
import React, { useRef, useEffect, useState } from 'react';
import Webcam from 'react-webcam';

export default function WebcamMonitor({ onDetectionUpdate }) {
  const webcamRef = useRef(null);
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState(null);
  const [cameraReady, setCameraReady] = useState(false);

  // Video constraints for optimal performance
  const videoConstraints = {
    width: 640,
    height: 480,
    facingMode: "user"
  };

  // Handle camera initialization
  const handleUserMedia = () => {
    console.log('✅ Camera initialized successfully');
    setCameraReady(true);
  };

  // Handle camera errors
  const handleUserMediaError = (error) => {
    console.error('❌ Camera error:', error);
    setError('Failed to access camera. Please check permissions.');
    setCameraReady(false);
  };

  // Toggle monitoring on/off
  const toggleMonitoring = () => {
    setIsActive(!isActive);
  };

  // This is where Person A's detection logic will be called
  useEffect(() => {
    if (!isActive || !cameraReady || !webcamRef.current) return;

    const detectionInterval = setInterval(() => {
      const imageSrc = webcamRef.current?.getScreenshot();
      
      if (imageSrc && onDetectionUpdate) {
        // TODO: Person A will replace this with their actual CV detection
        // For now, send dummy data
        const mockDetection = {
          phoneDetected: false,
          eyeMovementLevel: 0,
          noiseLevel: 0
        };
        
        onDetectionUpdate(mockDetection);
      }
    }, 1000); // Run detection every second

    return () => clearInterval(detectionInterval);
  }, [isActive, cameraReady, onDetectionUpdate]);

  return (
    <div className="webcam-monitor-container">
      <div className="webcam-header">
        <h3>📹 Camera Monitor</h3>
        <button 
          className={`toggle-btn ${isActive ? 'active' : ''}`}
          onClick={toggleMonitoring}
          disabled={!cameraReady}
        >
          {isActive ? '⏸️ Pause Monitoring' : '▶️ Start Monitoring'}
        </button>
      </div>

      {error && (
        <div className="error-message">
          ⚠️ {error}
        </div>
      )}

      <div className="webcam-wrapper">
        <Webcam
          ref={webcamRef}
          audio={false}
          screenshotFormat="image/jpeg"
          videoConstraints={videoConstraints}
          onUserMedia={handleUserMedia}
          onUserMediaError={handleUserMediaError}
          className="webcam-feed"
        />
        
        {!cameraReady && (
          <div className="loading-overlay">
            <div className="spinner"></div>
            <p>Initializing camera...</p>
          </div>
        )}

        {isActive && (
          <div className="monitoring-indicator">
            <span className="pulse-dot"></span>
            <span>Monitoring Active</span>
          </div>
        )}
      </div>

      <div className="webcam-info">
        <p>
          <strong>Status:</strong> {cameraReady ? '✅ Ready' : '⏳ Waiting...'} | 
          <strong> Mode:</strong> {isActive ? '🟢 Active' : '🔴 Paused'}
        </p>
        <p className="help-text">
          💡 Person A's AI detection will analyze this feed in real-time
        </p>
      </div>
    </div>
  );
}