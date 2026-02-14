import React, { useEffect, useRef } from 'react';

// AlertSystem Component
// manages audio alarms and persistent notifications
// pays different sounds based on alarm type

const AlertSystem = ({ alarm }) => {
	const audioContextRef = useRef(null);
	const lastAlarmRef = useRef(null);

	// alarm sound using Web Audio API
	const playAlarmSound = (type) => {

		// duplicate sounds within 2 seconds are prevented
		if (lastAlarmRef.current && Date.now() - lastAlarmRef.current < 2000) 
		{
			return;
		}
		lastAlarmRef.current = Date.now();

		if (!audioContextRef.current) 
		{
			audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
		}

		const ctx = audioContextRef.current;
		const oscillator = ctx.createOscillator();
		const gainNode = ctx.createGain();

		oscillator.connect(gainNode);
		gainNode.connect(ctx.destination);

		// different tones for different alarms
		const frequencies = {
			phone: [800, 1000],
			eye: [600, 800],
			noise: [400, 600]
		};

		const [freq1, freq2] = frequencies[type] || [500, 700];

		// to give pulsing alarm effect
		oscillator.frequency.setValueAtTime(freq1, ctx.currentTime);
		oscillator.frequency.setValueAtTime(freq2, ctx.currentTime + 0.2);
		oscillator.frequency.setValueAtTime(freq1, ctx.currentTime + 0.4);

		gainNode.gain.setValueAtTime(0, ctx.currentTime);
		gainNode.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.05);
		gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);

		oscillator.start(ctx.currentTime);
		oscillator.stop(ctx.currentTime + 0.6);
	};

	useEffect(() => {
		if (alarm && alarm.severity === 'high') {
		playAlarmSound(alarm.type);
		}
	}, [alarm]);

	if (!alarm) return null;

	return (
		<div style={styles.container}>
		<div style={styles.alarmBanner}>
			<div style={styles.alarmIcon}>🚨</div>
			<div style={styles.alarmText}>
			<div style={styles.alarmTitle}>SYSTEM ALARM</div>
			<div style={styles.alarmMessage}>{alarm.message}</div>
			</div>
		</div>
		</div>
	);
};

const styles = {
  container: {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    zIndex: 9998
  },
  alarmBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
    padding: '15px 20px',
    backgroundColor: '#FF3B30',
    borderRadius: '12px',
    boxShadow: '0 8px 30px rgba(255, 59, 48, 0.4)',
    minWidth: '300px',
    animation: 'pulse 1s infinite'
  },
  alarmIcon: {
    fontSize: '32px'
  },
  alarmText: {
    color: '#FFFFFF'
  },
  alarmTitle: {
    fontSize: '14px',
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: '1px',
    marginBottom: '4px'
  },
  alarmMessage: {
    fontSize: '13px',
    fontWeight: '500'
  }
};

export default AlertSystem;
