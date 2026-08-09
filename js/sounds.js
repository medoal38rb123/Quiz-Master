
class SoundManager {
  constructor() {
    this.audioContext = null;
    this.muted = localStorage.getItem('quizMuted') === 'true';
  }

  getContext() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
  
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
    return this.audioContext;
  }

  isMuted() {
    return this.muted;
  }

  mute() {
    this.muted = true;
    localStorage.setItem('quizMuted', 'true');
  }

  unmute() {
    this.muted = false;
    localStorage.setItem('quizMuted', 'false');
  }

  toggleMute() {
    this.muted ? this.unmute() : this.mute();
    return this.muted;
  }

  /**
   * Play a single tone.
   * @param {number} frequency
   * @param {number} duration 
   * @param {string} type 
   * @param {number} startTime 
   * @param {number} volume 
   */
  
  playTone(frequency, duration, type = 'sine', startTime = 0, volume = 0.2) {
    if (this.muted) return;

    const ctx = this.getContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    const now = ctx.currentTime + startTime;

    gainNode.gain.setValueAtTime(volume, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  playCorrect() {
    this.playTone(523.25, 0.12, 'sine', 0, 0.25); 
    this.playTone(783.99, 0.18, 'sine', 0.1, 0.25);
  }

  playWrong() {
    this.playTone(220, 0.15, 'sawtooth', 0, 0.15); 
    this.playTone(164.81, 0.25, 'sawtooth', 0.1, 0.15); 
  }

  playTick() {
    this.playTone(880, 0.06, 'square', 0, 0.08);
  }

  playTimeUp() {
    this.playTone(440, 0.15, 'triangle', 0, 0.2);
    this.playTone(330, 0.15, 'triangle', 0.15, 0.2);
    this.playTone(220, 0.3, 'triangle', 0.3, 0.2);
  }

  playClick() {
    this.playTone(600, 0.05, 'square', 0, 0.1);
  }

  playComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.2, 'sine', i * 0.12, 0.22);
    });
  }

  playHighScore() {
    const notes = [659.25, 783.99, 987.77, 1318.51];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.18, 'triangle', i * 0.1, 0.25);
    });
  }
}

export default new SoundManager();