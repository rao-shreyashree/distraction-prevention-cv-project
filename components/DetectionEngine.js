import React, { useEffect, useRef, useState } from 'react';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

import '@tensorflow/tfjs-backend-cpu';
import '@tensorflow/tfjs-backend-webgl';
import * as tf from '@tensorflow/tfjs';

const DetectionEngine = ({ onDetectionUpdate }) => {
	const videoRef = useRef(null);
	const canvasRef = useRef(null);
	const audioContextRef = useRef(null);
	const analyserRef = useRef(null);
	
	const [modelStatus, setModelStatus] = useState({
		cocoLoaded: false,
		mediaPipeLoaded: false,
		audioEnabled: false,
		error: null
	});

	const [showDebug, setShowDebug] = useState(true);

	// model instances
	const cocoModelRef = useRef(null);
	const faceLandmarkerRef = useRef(null);
	const animationFrameRef = useRef(null);

	// detection states
	const detectionStateRef = useRef({
		phoneDetected: false,
		eyeDistracted: false,
		noiseLevel: 0
});

const initCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await new Promise((resolve) => {
          videoRef.current.onloadedmetadata = () => resolve();
        });
        await videoRef.current.play();
      }
    } catch (err) {
      console.error('Camera access denied:', err);
      setModelStatus(prev => ({ ...prev, error: 'Camera permission denied' }));
    }
};

// initializing COCO-SSD model
const initCocoSsd = async () => {
    try {
		await tf.ready();
		const model = await cocoSsd.load({
			base: 'mobilenet_v2' // Using mobilenet for better browser performance
		});
		
		cocoModelRef.current = model;
		setModelStatus(prev => ({ ...prev, cocoLoaded: true }));
		console.log('COCO SSD loaded using backend:', tf.getBackend());
		} 
		catch (err) {
		console.error('COCO SSD failed:', err);
		setModelStatus(prev => ({ ...prev, error: 'Phone detection unavailable' }));
    }
};

// initializing MediaPipe face landmarker
const initMediaPipe = async () => {
    try {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
      );
      
      const faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'GPU'
        },
        numFaces: 1,
        runningMode: 'VIDEO',
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5
      });

      faceLandmarkerRef.current = faceLandmarker;
      setModelStatus(prev => ({ ...prev, mediaPipeLoaded: true }));
      console.log('MediaPipe face landmarker loaded');
    } catch (err) {
      console.error('MediaPipe failed:', err);
      setModelStatus(prev => ({ ...prev, error: 'Eye tracking unavailable' }));
    }
};

// initializing web audio API
const initAudio = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      
      analyser.fftSize = 256;
      source.connect(analyser);
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      
      setModelStatus(prev => ({ ...prev, audioEnabled: true }));
      console.log('Audio monitoring enabled');
    } 
	catch (err) {
      console.error('Microphone access denied:', err);
      setModelStatus(prev => ({ ...prev, error: 'Microphone permission denied' }));
    }
};

const detectPhone = async () => {
    if (!cocoModelRef.current || !videoRef.current || videoRef.current.readyState < 2) 
		return false;

    try {
		const predictions = await cocoModelRef.current.detect(videoRef.current);
		const phoneDetected = predictions.some(p => 
			p.class === 'cell phone' && p.score > 0.5
		);

		if (canvasRef.current) {
			const ctx = canvasRef.current.getContext('2d');
			ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
			
			predictions.forEach(pred => {
			if (pred.class === 'cell phone' && pred.score > 0.5) {
				const [x, y, width, height] = pred.bbox;
				ctx.strokeStyle = '#FF3B30';
				ctx.lineWidth = 3;
				ctx.strokeRect(x, y, width, height);
				ctx.fillStyle = '#FF3B30';
				ctx.font = '16px Arial';
				ctx.fillText(`📱 ${(pred.score * 100).toFixed(0)}%`, x, y - 5);
			}
			});
		}
		return phoneDetected;
		} 
		catch (err) {
		return false;
		}
	};

	const detectEyeDistraction = () => {
		if (!faceLandmarkerRef.current || !videoRef.current || videoRef.current.readyState < 2) return false;

		try {
		const results = faceLandmarkerRef.current.detectForVideo(
			videoRef.current,
			performance.now()
		);

		if (!results.faceLandmarks || results.faceLandmarks.length === 0) {
			return true; 
		}

		const landmarks = results.faceLandmarks[0];
		const leftIris = landmarks[468];
		const rightIris = landmarks[473];
		const leftEyeLeft = landmarks[33];
		const leftEyeRight = landmarks[133];
		const rightEyeLeft = landmarks[362];
		const rightEyeRight = landmarks[263];

		const leftIrisRatio = (leftIris.x - leftEyeLeft.x) / (leftEyeRight.x - leftEyeLeft.x);
		const rightIrisRatio = (rightIris.x - rightEyeLeft.x) / (rightEyeRight.x - rightEyeLeft.x);

		const threshold = 0.28; // Adjusted for better accuracy
		return leftIrisRatio < threshold || leftIrisRatio > (1 - threshold) ||
				rightIrisRatio < threshold || rightIrisRatio > (1 - threshold);
		} catch (err) {
		return false;
		}
	};

	const measureNoise = () => {
		if (!analyserRef.current) return 0;
		const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
		analyserRef.current.getByteFrequencyData(dataArray);
		const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
		return Math.round(Math.min(100, (average / 255) * 100));
	};

	const detectLoop = async () => {
		const phoneDetected = await detectPhone();
		const eyeDistracted = detectEyeDistraction();
		const noiseLevel = measureNoise();

		detectionStateRef.current = { phoneDetected, eyeDistracted, noiseLevel };
		onDetectionUpdate(detectionStateRef.current);

		animationFrameRef.current = setTimeout(detectLoop, 150); // Balanced loop speed
	};

	useEffect(() => {
		const init = async () => {
		await initCamera();
		await initCocoSsd();
		await initMediaPipe();
		await initAudio();
		
		// Delay loop until everything is warm
		setTimeout(detectLoop, 2000);
		};

		init();

		return () => {
		if (animationFrameRef.current) clearTimeout(animationFrameRef.current);
		if (videoRef.current?.srcObject) {
			videoRef.current.srcObject.getTracks().forEach(track => track.stop());
		}
		if (audioContextRef.current) audioContextRef.current.close();
		};
	}, []);

	return (
		<div style={styles.container}>
		<div style={styles.statusBar}>
			<div style={styles.statusItem}>
			<span style={{ color: modelStatus.cocoLoaded ? '#34C759' : '#FF9500' }}>
				{modelStatus.cocoLoaded ? '✅' : '⏳'} Phone Detection
			</span>
			</div>
			<div style={styles.statusItem}>
			<span style={{ color: modelStatus.mediaPipeLoaded ? '#34C759' : '#FF9500' }}>
				{modelStatus.mediaPipeLoaded ? '✅' : '⏳'} Eye Tracking
			</span>
			</div>
			<div style={styles.statusItem}>
			<span style={{ color: modelStatus.audioEnabled ? '#34C759' : '#FF9500' }}>
				{modelStatus.audioEnabled ? '✅' : '⏳'} Audio Monitor
			</span>
			</div>
			<button onClick={() => setShowDebug(!showDebug)} style={styles.debugToggle}>
			{showDebug ? 'Hide' : 'Show'} Camera
			</button>
		</div>

		{modelStatus.error && <div style={styles.errorBanner}>{modelStatus.error}</div>}

		{showDebug && (
			<div style={styles.videoContainer}>
			<video ref={videoRef} style={styles.video} width="640" height="480" muted playsInline />
			<canvas ref={canvasRef} style={styles.canvas} width="640" height="480" />
			</div>
		)}

		<div style={styles.metrics}>

			<div style={styles.metricCard}>
			<div style={styles.metricLabel}>Phone Detected</div>
			<div style={{...styles.metricValue, color: detectionStateRef.current.phoneDetected ? '#FF3B30' : '#34C759'}}>
				{detectionStateRef.current.phoneDetected ? '📱 YES' : '✓ NO'}
			</div>
			</div>
			
			<div style={styles.metricCard}>
			<div style={styles.metricLabel}>Eye Focus</div>
			<div style={{...styles.metricValue, color: detectionStateRef.current.eyeDistracted ? '#FF9500' : '#34C759'}}>
				{detectionStateRef.current.eyeDistracted ? '👀 Distracted' : '✓ Focused'}
			</div>
			</div>
			
			<div style={styles.metricCard}>
			<div style={styles.metricLabel}>Noise Level</div>
			<div style={styles.metricValue}>{detectionStateRef.current.noiseLevel} dB</div>
			<div style={styles.noiseBar}>
				<div style={{
				...styles.noiseBarFill,
				width: `${detectionStateRef.current.noiseLevel}%`,
				backgroundColor: detectionStateRef.current.noiseLevel > 60 ? '#FF3B30' : '#34C759'
				}} />
			</div>
			</div>
		</div>
		</div>
	);
};

const styles = {
	container: { 
		padding: '20px', 
		backgroundColor: '#1C1C1E', 
		borderRadius: '12px', 
		color: '#FFFFFF' 
	},

	statusBar: { 
		display: 'flex', 
		gap: '15px', 
		marginBottom: '15px', 
		flexWrap: 'wrap', 
		alignItems: 'center' 
	},

	statusItem: { 
		fontSize: '14px', 
		fontWeight: '500' 
	},

	debugToggle: { 
		marginLeft: 'auto', 
		padding: '6px 12px', 
		backgroundColor: '#2C2C2E', 
		border: 'none', 
		borderRadius: '6px',
		color: '#FFFFFF', 
		cursor: 'pointer', 
		fontSize: '12px' 
	},

	errorBanner: { 
		padding: '12px', 
		backgroundColor: '#FF3B30', 
		borderRadius: '8px', 
		marginBottom: '15px', 
		fontSize: '14px' 
	},

	videoContainer: { 
		position: 'relative', 
		width: '640px', 
		height: '480px', 
		margin: '15px auto', 
		borderRadius: '12px', 
		overflow: 'hidden' 
	},

	video: { 
		position: 'absolute', 
		top: 0, 
		left: 0, 
		width: '100%', 
		height: '100%', 
		objectFit: 'cover' 
	},

	canvas: { 
		position: 'absolute', 
		top: 0, 
		left: 0, 
		width: '100%', 
		height: '100%', 
		pointerEvents: 'none' 
	},

	metrics: { 
		display: 'grid', 
		gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
		gap: '15px', 
		marginTop: '20px' 
	},

	metricCard: { 
		padding: '15px', 
		backgroundColor: '#2C2C2E', 
		borderRadius: '10px' 
	},

	metricLabel: { 
		fontSize: '12px', 
		color: '#8E8E93', 
		marginBottom: '8px', 
		textTransform: 'uppercase', 
		letterSpacing: '0.5px' 
	},

	metricValue: { 
		fontSize: '24px', 
		fontWeight: '700' 
	},

	noiseBar: { 
		marginTop: '10px', 
		height: '6px', 
		backgroundColor: '#3A3A3C', 
		borderRadius: '3px', 
		overflow: 'hidden' 
	},

	noiseBarFill: { 
		height: '100%', 
		transition: 'width 0.2s ease, background-color 0.2s ease' 
	}
};

export default DetectionEngine;
