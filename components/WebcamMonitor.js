// src/components/WebcamMonitor.js
import React, { useRef, useEffect, useState } from 'react';
import Webcam from 'react-webcam';
import { FilesetResolver, ObjectDetector, FaceLandmarker } from '@mediapipe/tasks-vision';
import '../styles/webcam.css';

export default function WebcamMonitor({ onDetectionUpdate }) {
  const webcamRef = useRef(null);
  const detectorRef = useRef(null);
  const landmarkerRef = useRef(null);
  
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);

  const videoConstraints = {
    width: 640,
    height: 480,
    facingMode: "user"
  };

  // 1. Initialize MediaPipe Models on component mount
  useEffect(() => {
    const initAI = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );

        // Load Object Detector (MobileNet model)
        detectorRef.current = await ObjectDetector.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite`
          },
          scoreThreshold: 0.5,
          runningMode: "VIDEO"
        });

        // Load Face Landmarker
        landmarkerRef.current = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`
          },
          runningMode: "VIDEO",
          numFaces: 1
        });

        setModelsLoaded(true);
      } catch (err) {
        console.error("AI Initialization Error:", err);
        setError("Failed to load AI models.");
      }
    };
    initAI();
  }, []);

  // 2. Main Detection Loop
  useEffect(() => {
    if (!isActive || !cameraReady || !modelsLoaded || !webcamRef.current) return;

    const detectionInterval = setInterval(() => {
      const video = webcamRef.current.video;
      if (video.readyState !== 4) return;

      const startTimeMs = Date.now();

      // Detection A: Phone/Object Detection
      const objectResults = detectorRef.current?.detectForVideo(video, startTimeMs);
      const isPhoneDetected = objectResults?.detections.some(d => 
        d.categories[0].categoryName === 'cell phone'
      );

      // Detection B: Face/Eye Movement
      const faceResults = landmarkerRef.current?.detectForVideo(video, startTimeMs);
      let gazeScore = 0;
      
      if (faceResults?.faceLandmarks?.length > 0) {
        // Track the nose tip (landmark 1) relative to center of screen
        const nose = faceResults.faceLandmarks[0][1];
        gazeScore = Math.abs(nose.x - 0.5) * 100; // higher = further from center
      }

      // 3. Send data up to ReflexEngine
      onDetectionUpdate({
        phoneDetected: isPhoneDetected || false,
        eyeMovementLevel: gazeScore,
        noiseLevel: 0 // Audio logic can be added here if needed
      });

    }, 200); // 5 times per second

    return () => clearInterval(detectionInterval);
  }, [isActive, cameraReady, modelsLoaded, onDetectionUpdate]);

  const handleUserMedia = () => setCameraReady(true);
  const handleUserMediaError = () => {
    setError('Failed to access camera. Please check permissions.');
    setCameraReady(false);
  };

  const toggleMonitoring = () => setIsActive(!isActive);

  return (
    <div className="webcam-monitor-container">
      <div className="webcam-header">
        <h3>Vision Monitoring</h3>
        <button 
          className={`toggle-btn ${isActive ? 'active' : ''}`}
          onClick={toggleMonitoring}
          disabled={!cameraReady || !modelsLoaded}
        >
          {!modelsLoaded ? 'Loading AI...' : isActive ? '⏸️ Pause Monitoring' : '▶️ Start Monitoring'}
        </button>
      </div>

      {error && <div className="error-message">⚠️ {error}</div>}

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
        
        {(!cameraReady || !modelsLoaded) && (
          <div className="loading-overlay">
            <div className="spinner"></div>
            <p>{!modelsLoaded ? 'Downloading AI Models...' : 'Initializing camera...'}</p>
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
          <strong>Status:</strong> {modelsLoaded ? '✅ AI Ready' : '⏳ Loading AI...'} | 
          <strong> Mode:</strong> {isActive ? '🟢 Active' : '🔴 Paused'}
        </p>
      </div>
    </div>
  );
}