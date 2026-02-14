import { motion, AnimatePresence } from 'framer-motion';

// overlay - displays animated warning/alarm overlays

const Overlay = ({ warning, onDismiss }) => {
	if (!warning) return null;

	const getSeverityStyle = (severity) => {
		switch (severity) {
		case 'high':
			return {
				backgroundColor: 'rgba(255, 59, 48, 0.95)',
				borderColor: '#FF3B30',
				icon: '🚨'
			};
		case 'medium':
			return {
				backgroundColor: 'rgba(255, 149, 0, 0.95)',
				borderColor: '#FF9500',
				icon: '⚠️'
			};
		case 'low':
			return {
				backgroundColor: 'rgba(255, 204, 0, 0.95)',
				borderColor: '#FFCC00',
				icon: 'ℹ️'
			};
		default:
			return {
				backgroundColor: 'rgba(52, 199, 89, 0.95)',
				borderColor: '#34C759',
				icon: '✓'
			};
		}
	};

	const severityStyle = getSeverityStyle(warning.severity);

	return (
	
	<AnimatePresence>
	
		<motion.div
			initial={{ opacity: 0, scale: 0.8, y: -50 }}
			animate={{ opacity: 1, scale: 1, y: 0 }}
			exit={{ opacity: 0, scale: 0.8, y: -50 }}
			transition={{ type: 'spring', damping: 20, stiffness: 300 }}
			style={{
			...styles.overlay,
			backgroundColor: severityStyle.backgroundColor,
			borderColor: severityStyle.borderColor
			}}
		>
			<motion.div
			animate={{ rotate: [0, 10, -10, 0] }}
			transition={{ repeat: Infinity, duration: 0.5 }}
			style={styles.icon}
			>
			{severityStyle.icon}
			</motion.div>

			<div style={styles.content}>
			<div style={styles.title}>
				{warning.severity === 'high' ? 'ALERT' : 'Warning'}
			</div>
			<div style={styles.message}>{warning.message}</div>
			</div>

			<button 
			onClick={onDismiss}
			style={styles.dismissButton}
			>
			✕
			</button>
		</motion.div>
		</AnimatePresence>
	);
};

const styles = {
	
	overlay: {
		position: 'fixed',
		top: '20px',
		left: '50%',
		transform: 'translateX(-50%)',
		zIndex: 9999,
		display: 'flex',
		alignItems: 'center',
		gap: '15px',
		padding: '20px 30px',
		borderRadius: '16px',
		border: '3px solid',
		boxShadow: '0 10px 40px rgba(0, 0, 0, 0.4)',
		minWidth: '400px',
		maxWidth: '600px'
	},
	
	icon: {
		fontSize: '48px',
		lineHeight: 1
	},
	
	content: {
		flex: 1,
		color: '#FFFFFF'
	},
	
	title: {
		fontSize: '18px',
		fontWeight: '800',
		textTransform: 'uppercase',
		letterSpacing: '1px',
		marginBottom: '5px'
	},

	message: {
		fontSize: '15px',
		fontWeight: '500',
		lineHeight: 1.4
	},
	
	dismissButton: {
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		border: 'none',
		color: '#FFFFFF',
		fontSize: '20px',
		width: '32px',
		height: '32px',
		borderRadius: '50%',
		cursor: 'pointer',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		transition: 'background-color 0.2s'
	}
};

export default Overlay;
