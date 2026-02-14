
class SoundManager {
	constructor() {
		this.audioContext = null;
		this.masterVolume = 0.5;
		this.lastPlayTime = {};
		this.minInterval = 2000; 
		
		this.initAudioContext();
	}

	initAudioContext() 
	{
		try {
			this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
		} 
		catch (err) 
		{
			console.warn('Web Audio API not supported:', err);
			this.audioContext = null;
		}
	}

	canPlay(soundType) 
	{
		const now = Date.now();
		const lastPlay = this.lastPlayTime[soundType] || 0;
		return (now - lastPlay) >= this.minInterval;
	}

	playSound(type = 'warning', duration = 0.6) 
	{
		if (!this.audioContext || !this.canPlay(type)) 
		{
			return;
		}

		this.lastPlayTime[type] = Date.now();

		const ctx = this.audioContext;
		const oscillator = ctx.createOscillator();
		const gainNode = ctx.createGain();
		const now = ctx.currentTime;

		oscillator.connect(gainNode);
		gainNode.connect(ctx.destination);

		switch (type) 
		{
			case 'alarm':
				this.playAlarmPattern(oscillator, gainNode, now, duration);
				break;
			case 'warning':
				this.playWarningPattern(oscillator, gainNode, now, duration);
				break;
			case 'notification':
				this.playNotificationPattern(oscillator, gainNode, now, duration);
				break;
			case 'success':
				this.playSuccessPattern(oscillator, gainNode, now, duration);
				break;
			default:
				this.playWarningPattern(oscillator, gainNode, now, duration);
		}

		oscillator.start(now);
		oscillator.stop(now + duration);
	}

	playAlarmPattern(osc, gain, start, duration) 
	{
		osc.type = 'square';
		osc.frequency.setValueAtTime(880, start); 
		osc.frequency.setValueAtTime(1046, start + 0.15); 
		osc.frequency.setValueAtTime(880, start + 0.3);
		osc.frequency.setValueAtTime(1046, start + 0.45);
		gain.gain.setValueAtTime(0, start);
		gain.gain.linearRampToValueAtTime(this.masterVolume * 0.4, start + 0.01);
		gain.gain.setValueAtTime(this.masterVolume * 0.4, start + duration - 0.1);
		gain.gain.linearRampToValueAtTime(0, start + duration);
	}

	playWarningPattern(osc, gain, start, duration) 
	{
		osc.type = 'sine';
		osc.frequency.setValueAtTime(660, start);
		osc.frequency.setValueAtTime(880, start + 0.2);
		osc.frequency.setValueAtTime(660, start + 0.4);

		gain.gain.setValueAtTime(0, start);
		gain.gain.linearRampToValueAtTime(this.masterVolume * 0.3, start + 0.02);
		gain.gain.setValueAtTime(this.masterVolume * 0.3, start + duration - 0.1);
		gain.gain.linearRampToValueAtTime(0, start + duration);
	}

	playNotificationPattern(osc, gain, start, duration) 
	{
		osc.type = 'sine';
		osc.frequency.setValueAtTime(523, start);
		osc.frequency.setValueAtTime(659, start + 0.15);

		gain.gain.setValueAtTime(0, start);
		gain.gain.linearRampToValueAtTime(this.masterVolume * 0.2, start + 0.03);
		gain.gain.exponentialRampToValueAtTime(0.01, start + duration);
	}

	playSuccessPattern(osc, gain, start, duration) 
	{
		osc.type = 'sine';
		osc.frequency.setValueAtTime(523, start);
		osc.frequency.setValueAtTime(659, start + 0.1); 
		osc.frequency.setValueAtTime(784, start + 0.2); 
		gain.gain.setValueAtTime(0, start);
		gain.gain.linearRampToValueAtTime(this.masterVolume * 0.25, start + 0.02);
		gain.gain.exponentialRampToValueAtTime(0.01, start + duration);
	}

	playTone(frequency, duration = 0.3, volume = 0.3) 
	{
		if (!this.audioContext) 
			return;

		const ctx = this.audioContext;
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		const now = ctx.currentTime;

		osc.connect(gain);
		gain.connect(ctx.destination);

		osc.type = 'sine';
		osc.frequency.setValueAtTime(frequency, now);

		gain.gain.setValueAtTime(0, now);
		gain.gain.linearRampToValueAtTime(this.masterVolume * volume, now + 0.01);
		gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

		osc.start(now);
		osc.stop(now + duration);
	}

	setVolume(volume) {
		this.masterVolume = Math.max(0, Math.min(1, volume));
	}
	mute() {
		this.masterVolume = 0;
	}
	unmute(volume = 0.5) {
		this.masterVolume = volume;
	}

	playSequence(notes, duration = 0.2, gap = 0.05) 
	{
		if (!this.audioContext) return;

		notes.forEach((freq, index) => {
		setTimeout(() => {
			this.playTone(freq, duration);
		}, index * (duration + gap) * 1000);
		});
	}

	destroy() {
		if (this.audioContext) {
		this.audioContext.close();
		this.audioContext = null;
		}
	}
}

const soundManager = new SoundManager();
export default soundManager;

export const playAlarm = () => soundManager.playSound('alarm', 0.8);
export const playWarning = () => soundManager.playSound('warning', 0.6);
export const playNotification = () => soundManager.playSound('notification', 0.4);
export const playSuccess = () => soundManager.playSound('success', 0.5);
export const playCelebration = () => {
  soundManager.playSequence([523, 659, 784, 1046], 0.15, 0.05);
};
