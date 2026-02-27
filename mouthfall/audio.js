// audio.js — Optional mic + simple sound synthesis

class AudioManager {
  constructor() {
    this.micEnabled = false;
    this.micStream = null;
    this.analyser = null;
    this.audioCtx = null;
    this.rms = 0;
    this.blowThresh = 0.08;
    this.dataArray = null;

    // for synth chimes
    this.synthReady = false;
  }

  async initMic() {
    try {
      this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      let source = this.audioCtx.createMediaStreamSource(this.micStream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);
      this.dataArray = new Float32Array(this.analyser.fftSize);
      this.micEnabled = true;
      this.synthReady = true;
      console.log('[Audio] Mic initialized');
    } catch (e) {
      console.log('[Audio] Mic not available, continuing without');
      this.micEnabled = false;
      // still try to init audio context for chimes
      try {
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        this.synthReady = true;
      } catch (e2) {
        // no audio at all
      }
    }
  }

  updateRMS() {
    if (!this.micEnabled || !this.analyser) {
      this.rms = 0;
      return;
    }
    this.analyser.getFloatTimeDomainData(this.dataArray);
    let sum = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      sum += this.dataArray[i] * this.dataArray[i];
    }
    this.rms = Math.sqrt(sum / this.dataArray.length);
  }

  getBreathWind() {
    if (!this.micEnabled) return 0;
    if (this.rms > this.blowThresh) {
      return (this.rms - this.blowThresh) * 8;
    }
    return 0;
  }

  playChime(pitch) {
    if (!this.synthReady || !this.audioCtx) return;
    try {
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      let osc = this.audioCtx.createOscillator();
      let gain = this.audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = pitch || 600;
      gain.gain.setValueAtTime(0.08, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start();
      osc.stop(this.audioCtx.currentTime + 0.5);
    } catch (e) {
      // silently fail
    }
  }

  playCatchSound(itemType) {
    let pitches = {
      FOOD: [523, 587, 659, 698, 784],
      CONCEPT: [880, 932, 1047],
      HARD: [220, 247],
      CONTENT: [440, 494, 523]
    };
    let options = pitches[itemType] || pitches.FOOD;
    let pitch = options[Math.floor(Math.random() * options.length)];
    this.playChime(pitch);
  }
}
