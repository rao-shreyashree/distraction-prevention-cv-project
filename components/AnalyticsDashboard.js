import React, { useState } from 'react';
import { motion } from 'framer-motion';

// AnalyticsDashboard Component
// displays session metrics and analytics

const AnalyticsDashboard = ({ metrics, onReset }) => {
	const [showExport, setShowExport] = useState(false);

	const formatDuration = (seconds) => {
		const hours = Math.floor(seconds / 3600);
		const mins = Math.floor((seconds % 3600) / 60);
		const secs = seconds % 60;
		
		if (hours > 0) {
		return `${hours}h ${mins}m ${secs}s`;
		}
		return `${mins}m ${secs}s`;
	};

	const exportMetrics = () => {
		const exportData = {
		...metrics,
		exportedAt: new Date().toISOString(),
		sessionDuration: Date.now()
		};

		const blob = new Blob([JSON.stringify(exportData, null, 2)], {
		type: 'application/json'
		});
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `distraction-metrics-${Date.now()}.json`;
		a.click();
		URL.revokeObjectURL(url);
		
		setShowExport(false);
	};

	// productivity score
	const calculateProductivityScore = () => {
		const totalDistractions = 
		metrics.phoneDetectionCount + 
		metrics.eyeDistractionCount + 
		metrics.noiseWarningCount;
		
		const totalTime = metrics.totalPhoneTime + metrics.totalEyeDistractionTime;
		
		let score = 100;
		score -= Math.min(50, totalDistractions * 2);
		score -= Math.min(30, totalTime / 60);
		
		return Math.max(0, Math.round(score));
	};

	const productivityScore = calculateProductivityScore();

	return (
		<div style={styles.container}>
		{/* header */}
		<div style={styles.header}>
			<h2 style={styles.title}>📊 Analytics Dashboard</h2>
			<div style={styles.headerActions}>
			<button 
				onClick={() => setShowExport(!showExport)}
				style={styles.exportButton}
			>
				📥 Export
			</button>
			<button 
				onClick={onReset}
				style={styles.resetButton}
			>
				🔄 Reset Session
			</button>
			</div>
		</div>

		{showExport && (
			<motion.div
			initial={{ opacity: 0, height: 0 }}
			animate={{ opacity: 1, height: 'auto' }}
			style={styles.exportPanel}
			>
			<p style={styles.exportText}>Export metrics as JSON?</p>
			<div style={styles.exportActions}>
				<button onClick={exportMetrics} style={styles.confirmButton}>
				✓ Confirm
				</button>
				<button 
				onClick={() => setShowExport(false)} 
				style={styles.cancelButton}
				>
				✕ Cancel
				</button>
			</div>
			</motion.div>
		)}

		{/* productivity score */}
		<div style={styles.scoreCard}>
			<div style={styles.scoreLabel}>Productivity Score</div>
			<div style={{
			...styles.scoreValue,
			color: productivityScore >= 70 ? '#34C759' :
					productivityScore >= 40 ? '#FF9500' : '#FF3B30'
			}}>
			{productivityScore}/100
			</div>
			<div style={styles.scoreBar}>
			<div style={{
				...styles.scoreBarFill,
				width: `${productivityScore}%`,
				backgroundColor: productivityScore >= 70 ? '#34C759' :
							productivityScore >= 40 ? '#FF9500' : '#FF3B30'
			}} />
			</div>
		</div>

		{/* metrics grid */}
		<div style={styles.metricsGrid}>
			{/* phone metrics */}
			<MetricCard
			icon="📱"
			label="Phone Detections"
			value={metrics.phoneDetectionCount}
			subtitle={`Total time: ${formatDuration(metrics.totalPhoneTime)}`}
			color="#FF3B30"
			/>

			{/* eye metrics */}
			<MetricCard
			icon="👀"
			label="Eye Distractions"
			value={metrics.eyeDistractionCount}
			subtitle={`Total time: ${formatDuration(metrics.totalEyeDistractionTime)}`}
			color="#FF9500"
			/>

			{/* noise metrics */}
			<MetricCard
			icon="🔊"
			label="Noise Warnings"
			value={metrics.noiseWarningCount}
			subtitle="Environment disturbances"
			color="#FFCC00"
			/>

			{/* warning metrics */}
			<MetricCard
			icon="⚠️"
			label="Total Warnings"
			value={metrics.warningCount}
			subtitle="All warning triggers"
			color="#FF9500"
			/>

			{/* alarm metrics */}
			<MetricCard
			icon="🚨"
			label="Alarms Triggered"
			value={metrics.alarmCount}
			subtitle="Critical interventions"
			color="#FF3B30"
			/>

			<MetricCard
			icon="✓"
			label="Focus Streaks"
			value={metrics.phoneDetectionCount > 0 ? 
				Math.max(0, 10 - metrics.phoneDetectionCount) : 10}
			subtitle="Uninterrupted periods"
			color="#34C759"
			/>
		</div>

		{/* timeline */}
		<div style={styles.timeline}>
			<h3 style={styles.timelineTitle}>Session Timeline</h3>
			<div style={styles.timelineBar}>
			<div style={{
				...styles.timelineSegment,
				width: `${(metrics.totalPhoneTime / 300) * 100}%`,
				backgroundColor: '#FF3B30'
			}} title="Phone Time" />
			<div style={{
				...styles.timelineSegment,
				width: `${(metrics.totalEyeDistractionTime / 300) * 100}%`,
				backgroundColor: '#FF9500'
			}} title="Eye Distraction Time" />
			</div>
			<div style={styles.timelineLegend}>
			<div style={styles.legendItem}>
				<span style={{ backgroundColor: '#FF3B30', ...styles.legendDot }} />
				Phone Time
			</div>
			<div style={styles.legendItem}>
				<span style={{ backgroundColor: '#FF9500', ...styles.legendDot }} />
				Eye Distraction
			</div>
			</div>
		</div>
		</div>
	);
};

const MetricCard = ({ icon, label, value, subtitle, color }) => (
	<motion.div
		whileHover={{ scale: 1.05 }}
		style={styles.metricCard}
	>
		<div style={{ ...styles.metricIcon, color }}>{icon}</div>
		<div style={styles.metricLabel}>{label}</div>
		<div style={{ ...styles.metricValue, color }}>{value}</div>
		<div style={styles.metricSubtitle}>{subtitle}</div>
	</motion.div>
);

const styles = {
	container: {
		padding: '20px',
		backgroundColor: '#1C1C1E',
		borderRadius: '12px',
		color: '#FFFFFF',
		marginTop: '20px'
	},
	header: {
		display: 'flex',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: '20px',
		flexWrap: 'wrap',
		gap: '15px'
	},
	title: {
		fontSize: '24px',
		fontWeight: '700',
		margin: 0
	},
	headerActions: {
		display: 'flex',
		gap: '10px'
	},
	exportButton: {
		padding: '10px 20px',
		backgroundColor: '#007AFF',
		border: 'none',
		borderRadius: '8px',
		color: '#FFFFFF',
		fontSize: '14px',
		fontWeight: '600',
		cursor: 'pointer',
		transition: 'background-color 0.2s'
	},
	resetButton: {
		padding: '10px 20px',
		backgroundColor: '#FF3B30',
		border: 'none',
		borderRadius: '8px',
		color: '#FFFFFF',
		fontSize: '14px',
		fontWeight: '600',
		cursor: 'pointer',
		transition: 'background-color 0.2s'
	},
	exportPanel: {
		padding: '15px',
		backgroundColor: '#2C2C2E',
		borderRadius: '8px',
		marginBottom: '20px'
	},
	exportText: {
		margin: '0 0 10px 0',
		fontSize: '14px'
	},
	exportActions: {
		display: 'flex',
		gap: '10px'
	},
	confirmButton: {
		padding: '8px 16px',
		backgroundColor: '#34C759',
		border: 'none',
		borderRadius: '6px',
		color: '#FFFFFF',
		fontSize: '13px',
		cursor: 'pointer'
	},
	cancelButton: {
		padding: '8px 16px',
		backgroundColor: '#3A3A3C',
		border: 'none',
		borderRadius: '6px',
		color: '#FFFFFF',
		fontSize: '13px',
		cursor: 'pointer'
	},
	scoreCard: {
		padding: '25px',
		backgroundColor: '#2C2C2E',
		borderRadius: '12px',
		marginBottom: '20px',
		textAlign: 'center'
	},
	scoreLabel: {
		fontSize: '14px',
		color: '#8E8E93',
		marginBottom: '10px',
		textTransform: 'uppercase',
		letterSpacing: '0.5px'
	},
	scoreValue: {
		fontSize: '48px',
		fontWeight: '800',
		marginBottom: '15px'
	},
	scoreBar: {
		height: '10px',
		backgroundColor: '#3A3A3C',
		borderRadius: '5px',
		overflow: 'hidden'
	},
	scoreBarFill: {
		height: '100%',
		transition: 'width 0.5s ease, background-color 0.3s'
	},
	metricsGrid: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
		gap: '15px',
		marginBottom: '20px'
	},
	metricCard: {
		padding: '20px',
		backgroundColor: '#2C2C2E',
		borderRadius: '10px',
		textAlign: 'center',
		cursor: 'pointer',
		transition: 'transform 0.2s'
	},
	metricIcon: {
		fontSize: '36px',
		marginBottom: '10px'
	},
	metricLabel: {
		fontSize: '12px',
		color: '#8E8E93',
		marginBottom: '8px',
		textTransform: 'uppercase',
		letterSpacing: '0.5px'
	},
	metricValue: {
		fontSize: '32px',
		fontWeight: '700',
		marginBottom: '5px'
	},
	metricSubtitle: {
		fontSize: '11px',
		color: '#8E8E93'
	},
	timeline: {
		padding: '20px',
		backgroundColor: '#2C2C2E',
		borderRadius: '10px'
	},
	timelineTitle: {
		fontSize: '16px',
		fontWeight: '600',
		marginBottom: '15px'
	},
	timelineBar: {
		display: 'flex',
		height: '30px',
		backgroundColor: '#3A3A3C',
		borderRadius: '8px',
		overflow: 'hidden',
		marginBottom: '10px'
	},
	timelineSegment: {
		height: '100%',
		transition: 'width 0.5s ease'
	},
	timelineLegend: {
		display: 'flex',
		gap: '20px',
		fontSize: '12px'
	},
	legendItem: {
		display: 'flex',
		alignItems: 'center',
		gap: '8px'
	},
	legendDot: {
		width: '12px',
		height: '12px',
		borderRadius: '50%',
		display: 'inline-block'
	}
};

export default AnalyticsDashboard;
