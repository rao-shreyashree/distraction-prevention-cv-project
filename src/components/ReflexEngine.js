import { useEffect, useRef, useState } from 'react';

// ReflexEngine Component

const ReflexEngine = ({ 
    detectionState, 
    onWarning, 
    onAlarm, 
    onMetricUpdate 
}) => {
  
	const phoneTimerRef = useRef(0);
	const eyeTimerRef = useRef(0);
	const noiseTimerRef = useRef(0);
	const intervalRef = useRef(null);

	const [timers, setTimers] = useState({
		phoneTime: 0,
		eyeTime: 0,
		noiseTime: 0
	});

	const warningTriggeredRef = useRef({
		phone30s: false,
		phone2min: false,
		eye45s: false,
		noise20s: false
	});

	const metricsRef = useRef({
		totalPhoneTime: 0,
		totalEyeDistractionTime: 0,
		phoneDetectionCount: 0,
		eyeDistractionCount: 0,
		noiseWarningCount: 0,
		warningCount: 0,
		alarmCount: 0
	});

	const lastStateRef = useRef({
		phoneDetected: false,
		eyeDistracted: false,
		noiseHigh: false
	});

	useEffect(() => {
		intervalRef.current = setInterval(() => {
		const { phoneDetected, eyeDistracted, noiseLevel } = detectionState;

		if (phoneDetected) 
		{
			phoneTimerRef.current += 1;
			metricsRef.current.totalPhoneTime += 1;

			if (phoneTimerRef.current === 30 && !warningTriggeredRef.current.phone30s) 
			{
				warningTriggeredRef.current.phone30s = true;
				metricsRef.current.warningCount += 1;
				onWarning({
					type: 'phone',
					message: '📱 Phone detected for 30 seconds',
					severity: 'medium'
				});
			}

			if (phoneTimerRef.current === 120 && !warningTriggeredRef.current.phone2min) 
			{
				warningTriggeredRef.current.phone2min = true;
				metricsRef.current.alarmCount += 1;
				onAlarm({
					type: 'phone',
					message: '🚨 Phone detected for 2 minutes!',
					severity: 'high'
				});
			}
		} 
		else 
		{
			if (phoneTimerRef.current > 0) 
			{
				warningTriggeredRef.current.phone30s = false;
				warningTriggeredRef.current.phone2min = false;
			}
			phoneTimerRef.current = 0;
		}

		if (eyeDistracted) 
		{
			eyeTimerRef.current += 1;
			metricsRef.current.totalEyeDistractionTime += 1;

			if (eyeTimerRef.current === 45 && !warningTriggeredRef.current.eye45s) 
			{
				warningTriggeredRef.current.eye45s = true;
				metricsRef.current.warningCount += 1;
				onWarning({
					type: 'eye',
					message: '👀 Eyes distracted for 45 seconds',
					severity: 'medium'
				});
			}
		} 
		else 
		{
			if (eyeTimerRef.current > 0) 
			{
				warningTriggeredRef.current.eye45s = false;
			}
			eyeTimerRef.current = 0;
		}

		const noiseHigh = noiseLevel > 60;
		if (noiseHigh) 
		{
			noiseTimerRef.current += 1;
			if (noiseTimerRef.current === 20 && !warningTriggeredRef.current.noise20s) 
			{
				warningTriggeredRef.current.noise20s = true;
				metricsRef.current.noiseWarningCount += 1;
				metricsRef.current.warningCount += 1;
				onWarning({
					type: 'noise',
					message: '🔊 High noise for 20 seconds',
					severity: 'low'
				});
			}
		} 
		else 
		{
			if (noiseTimerRef.current > 0) 
			{
				warningTriggeredRef.current.noise20s = false;
			}
			noiseTimerRef.current = 0;
		}

		if (phoneDetected && !lastStateRef.current.phoneDetected) {
			metricsRef.current.phoneDetectionCount += 1;
		}
		if (eyeDistracted && !lastStateRef.current.eyeDistracted) {
			metricsRef.current.eyeDistractionCount += 1;
		}

		lastStateRef.current = {
			phoneDetected,
			eyeDistracted,
			noiseHigh
		};

		setTimers({
			phoneTime: phoneTimerRef.current,
			eyeTime: eyeTimerRef.current,
			noiseTime: noiseTimerRef.current
		});
		onMetricUpdate(metricsRef.current);
		}, 1000);

		return () => clearInterval(intervalRef.current);
	}, [detectionState, onWarning, onAlarm, onMetricUpdate]);

	const formatTime = (seconds) => {
		const mins = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
	};

	return (
		
		<div style={styles.container}>
		<h3 style={styles.title}>🧠 Reflex Monitor</h3>
		
		<div style={styles.timerGrid}>
			<div style={styles.timerCard}>
			<div style={styles.timerLabel}>📱 Phone Timer</div>
			<div style={{
				...styles.timerValue,
				color: timers.phoneTime >= 120 ? '#FF3B30' : 
					timers.phoneTime >= 30 ? '#FF9500' : '#34C759'
			}}>
				{formatTime(timers.phoneTime)}
			</div>
			<div style={styles.timerThreshold}>
				⚠️ Warning: 0:30 | 🚨 Alarm: 2:00
			</div>
			</div>

			<div style={styles.timerCard}>
			<div style={styles.timerLabel}>👀 Eye Timer</div>
			<div style={{
				...styles.timerValue,
				color: timers.eyeTime >= 45 ? '#FF9500' : '#34C759'
			}}>
				{formatTime(timers.eyeTime)}
			</div>
			<div style={styles.timerThreshold}>
				⚠️ Warning: 0:45
			</div>
			</div>

			<div style={styles.timerCard}>
			<div style={styles.timerLabel}>🔊 Noise Timer</div>
			<div style={{
				...styles.timerValue,
				color: timers.noiseTime >= 20 ? '#FF9500' : '#34C759'
			}}>
				{formatTime(timers.noiseTime)}
			</div>
			<div style={styles.timerThreshold}>
				⚠️ Warning: 0:20
			</div>
			</div>
		</div>

		<div style={styles.legend}>
			<div style={styles.legendItem}>
			<span style={{ color: '#34C759' }}>●</span> Safe
			</div>
			<div style={styles.legendItem}>
			<span style={{ color: '#FF9500' }}>●</span> Warning
			</div>
			<div style={styles.legendItem}>
			<span style={{ color: '#FF3B30' }}>●</span> Alarm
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
		color: '#FFFFFF',
		marginTop: '20px'
	},
	title: {
		fontSize: '18px',
		fontWeight: '700',
		marginBottom: '20px',
		textAlign: 'center'
	},
	timerGrid: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
		gap: '15px'
	},
	timerCard: {
		padding: '20px',
		backgroundColor: '#2C2C2E',
		borderRadius: '10px',
		textAlign: 'center'
	},
	timerLabel: {
		fontSize: '14px',
		color: '#8E8E93',
		marginBottom: '10px',
		fontWeight: '600'
	},
	timerValue: {
		fontSize: '36px',
		fontWeight: '700',
		fontFamily: 'monospace',
		marginBottom: '10px'
	},
	timerThreshold: {
		fontSize: '11px',
		color: '#8E8E93',
		marginTop: '10px'
	},
	legend: {
		display: 'flex',
		justifyContent: 'center',
		gap: '20px',
		marginTop: '20px',
		paddingTop: '15px',
		borderTop: '1px solid #3A3A3C'
	},
	legendItem: {
		fontSize: '13px',
		display: 'flex',
		alignItems: 'center',
		gap: '6px'
	}
};

export default ReflexEngine;
