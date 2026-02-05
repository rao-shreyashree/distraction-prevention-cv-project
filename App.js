import React, { useState, useCallback, useRef } from 'react';
import DetectionEngine from './components/DetectionEngine';
import ReflexEngine from './components/ReflexEngine';
import Overlay from './components/Overlay';
import AlertSystem from './components/AlertSystem';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import soundManager from './services/soundManager';
import './styles/overlays.css';

function App() 
{
	const [detectionState, setDetectionState] = useState({
		phoneDetected: false,
		eyeDistracted: false,
		noiseLevel: 0
	});

	const [currentWarning, setCurrentWarning] = useState(null);
	const [currentAlarm, setCurrentAlarm] = useState(null);

	const [metrics, setMetrics] = useState({
		phoneDetectionCount: 0,
		totalPhoneTime: 0,
		eyeDistractionCount: 0,
		totalEyeDistractionTime: 0,
		noiseWarningCount: 0,
		warningCount: 0,
		alarmCount: 0
	});

	const [showAnalytics, setShowAnalytics] = useState(true);
	const [appStatus, setAppStatus] = useState('initializing');
	const warningTimeoutRef = useRef(null);
	const alarmTimeoutRef = useRef(null);

	const handleDetectionUpdate = useCallback((newState) => {
		setDetectionState(newState);
		if (newState.phoneDetected) 
		{
			setAppStatus('phone-detected');
		} 
		else if (newState.eyeDistracted) 
		{
			setAppStatus('eyes-distracted');
		} 
		else if (newState.noiseLevel > 60) 
		{
			setAppStatus('noisy-environment');
		} 
		else 
		{
			setAppStatus('monitoring');
		}
	}, []);

	const handleWarning = useCallback((warning) => {
		console.log('Warning triggered:', warning);
		soundManager.playSound('warning');

		setCurrentWarning({
			...warning,
			timestamp: Date.now()
		});

		if (warningTimeoutRef.current) 
		{
			clearTimeout(warningTimeoutRef.current);
		}
		warningTimeoutRef.current = setTimeout(() => {
		setCurrentWarning(null);
		}, 5000);
	}, []);

	const handleAlarm = useCallback((alarm) => {
		console.log('Alarm triggered:', alarm);
		soundManager.playSound('alarm', 1.0);

		setCurrentAlarm({
		...alarm,
		timestamp: Date.now()
		});

		if (alarmTimeoutRef.current) 
		{
			clearTimeout(alarmTimeoutRef.current);
		}
		alarmTimeoutRef.current = setTimeout(() => {
		setCurrentAlarm(null);
		}, 10000);
	}, []);

	const handleMetricUpdate = useCallback((newMetrics) => {
		setMetrics(newMetrics);
	}, []);

	const dismissWarning = useCallback(() => {
		setCurrentWarning(null);
		if (warningTimeoutRef.current) {
		clearTimeout(warningTimeoutRef.current);
		}
	}, []);

	const handleResetSession = useCallback(() => {
		if (window.confirm('Reset all session data? This cannot be undone.')) {
		setMetrics({
			phoneDetectionCount: 0,
			totalPhoneTime: 0,
			eyeDistractionCount: 0,
			totalEyeDistractionTime: 0,
			noiseWarningCount: 0,
			warningCount: 0,
			alarmCount: 0
		});
		
		setCurrentWarning(null);
		setCurrentAlarm(null);
		
		soundManager.playSound('success');
		
		setTimeout(() => {
			alert('✓ Session reset successfully!');
		}, 100);
		}
	}, []);

	const getStatusColor = () => {
		switch (appStatus) {
		case 'phone-detected':
			return '#FF3B30';
		case 'eyes-distracted':
			return '#FF9500';
		case 'noisy-environment':
			return '#FFCC00';
		case 'monitoring':
			return '#34C759';
		default:
			return '#8E8E93';
		}
	};

	const getStatusText = () => {
		switch (appStatus) {
		case 'phone-detected':
			return 'Phone Detected';
		case 'eyes-distracted':
			return 'Eyes Distracted';
		case 'noisy-environment':
			return 'Noisy Environment';
		case 'monitoring':
			return 'Active Monitoring';
		default:
			return 'Initializing...';
		}
	};

	return (
		<div style={styles.app}>
		<header style={styles.header}>
			<div style={styles.headerLeft}>
			<h1 style={styles.appTitle}>🧠 Focus Guard</h1>
			<div style={styles.statusBadge}>
				<div 
				style={{
					...styles.statusDot,
					backgroundColor: getStatusColor()
				}}
				/>
				<span style={styles.statusText}>{getStatusText()}</span>
			</div>
			</div>
			
			<div style={styles.headerRight}>
			<button
				onClick={() => setShowAnalytics(!showAnalytics)}
				style={styles.toggleButton}
			>
				{showAnalytics ? '📊 Hide Analytics' : '📊 Show Analytics'}
			</button>
			</div>
		</header>

		<main style={styles.main}>
			{/* detection engine */}
			<DetectionEngine onDetectionUpdate={handleDetectionUpdate} />

			{/* reflex engine */}
			<ReflexEngine
			detectionState={detectionState}
			onWarning={handleWarning}
			onAlarm={handleAlarm}
			onMetricUpdate={handleMetricUpdate}
			/>

			{/* analytics dashboard */}
			{showAnalytics && (
			<AnalyticsDashboard
				metrics={metrics}
				onReset={handleResetSession}
			/>
			)}
		</main>

		{/* overlays and alerts */}
		{currentWarning && (
			<Overlay warning={currentWarning} onDismiss={dismissWarning} />
		)}
		
		{currentAlarm && <AlertSystem alarm={currentAlarm} />}

		{/* footer */}
		<footer style={styles.footer}>
			<p style={styles.footerText}>
			💡 Tip: Keep your workspace organized and minimize distractions for best results
			</p>
			<p style={styles.footerCopyright}>
			Built with React, TensorFlow.js, MediaPipe & Web Audio API
			</p>
		</footer>
		</div>
	);
}

const styles = {
	app: {
		minHeight: '100vh',
		background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)',
		color: '#FFFFFF',
		paddingBottom: '40px'
	},
	header: {
		display: 'flex',
		justifyContent: 'space-between',
		alignItems: 'center',
		padding: '20px 40px',
		background: 'rgba(28, 28, 30, 0.8)',
		backdropFilter: 'blur(20px)',
		borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
		position: 'sticky',
		top: 0,
		zIndex: 100,
		flexWrap: 'wrap',
		gap: '15px'
	},
	headerLeft: {
		display: 'flex',
		alignItems: 'center',
		gap: '20px',
		flexWrap: 'wrap'
	},
	appTitle: {
		fontSize: '28px',
		fontWeight: '800',
		margin: 0,
		background: 'linear-gradient(135deg, #007AFF 0%, #5856D6 100%)',
		WebkitBackgroundClip: 'text',
		WebkitTextFillColor: 'transparent',
		backgroundClip: 'text'
	},
	statusBadge: {
		display: 'flex',
		alignItems: 'center',
		gap: '8px',
		padding: '8px 16px',
		backgroundColor: 'rgba(44, 44, 46, 0.8)',
		borderRadius: '20px',
		fontSize: '13px',
		fontWeight: '600'
	},
	statusDot: {
		width: '10px',
		height: '10px',
		borderRadius: '50%',
		animation: 'pulse 2s infinite'
	},
	statusText: {
		color: '#FFFFFF'
	},
	headerRight: {
		display: 'flex',
		gap: '10px'
	},
	toggleButton: {
		padding: '10px 20px',
		backgroundColor: 'rgba(0, 122, 255, 0.2)',
		border: '1px solid #007AFF',
		borderRadius: '8px',
		color: '#007AFF',
		fontSize: '14px',
		fontWeight: '600',
		cursor: 'pointer',
		transition: 'all 0.2s',
		whiteSpace: 'nowrap'
	},
	main: {
		maxWidth: '1400px',
		margin: '0 auto',
		padding: '20px 40px'
	},
	footer: {
		marginTop: '60px',
		padding: '30px 40px',
		textAlign: 'center',
		borderTop: '1px solid rgba(255, 255, 255, 0.1)',
		background: 'rgba(28, 28, 30, 0.5)'
	},
	footerText: {
		fontSize: '14px',
		color: '#8E8E93',
		marginBottom: '10px'
	},
	footerCopyright: {
		fontSize: '12px',
		color: '#636366',
		margin: 0
	}
};

export default App;
