// Sound for Wattle on the Run, all synthesized with WebAudio: no audio files, nothing to load.
// Short oscillator-and-noise effects for the actions, plus a gentle plucked folk loop that only
// plays while the turkey is running. Everything is guarded so a browser without WebAudio, or one
// that has not unlocked audio yet, simply stays silent.

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = 0;
    this.musicStep = 0;
  }

  /** Create (or resume) the audio context; call from a user gesture so the browser allows it. */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.context = new AudioCtor();
    this.master = this.context.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.context.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  /** One oscillator note with a quick envelope. */
  tone({ frequency = 440, end = null, type = 'square', duration = 0.12, volume = 0.2, delay = 0 }) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    if (end !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain).connect(this.master);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  /** A burst of filtered noise, for whooshes and thuds. */
  noise({ duration = 0.15, volume = 0.25, from = 3000, to = 400, delay = 0 }) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + delay;
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), start + duration);
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(start);
  }

  jump() {
    this.tone({ frequency: 300, end: 720, type: 'square', duration: 0.14, volume: 0.16 });
  }

  laneSwap() {
    this.noise({ duration: 0.08, volume: 0.1, from: 1800, to: 900 });
  }

  collectCorn() {
    this.tone({ frequency: 880, type: 'sine', duration: 0.09, volume: 0.2 });
    this.tone({ frequency: 1318, type: 'sine', duration: 0.14, volume: 0.2, delay: 0.06 });
  }

  collectPumpkin() {
    this.tone({ frequency: 523, type: 'triangle', duration: 0.1, volume: 0.22 });
    this.tone({ frequency: 659, type: 'triangle', duration: 0.1, volume: 0.22, delay: 0.07 });
    this.tone({ frequency: 784, type: 'triangle', duration: 0.18, volume: 0.22, delay: 0.14 });
  }

  nearMiss() {
    this.noise({ duration: 0.22, volume: 0.22, from: 4200, to: 500 });
  }

  stumble() {
    this.tone({ frequency: 160, end: 60, type: 'sawtooth', duration: 0.25, volume: 0.28 });
    this.noise({ duration: 0.2, volume: 0.2, from: 900, to: 200 });
  }

  caught() {
    this.tone({ frequency: 392, type: 'triangle', duration: 0.22, volume: 0.25 });
    this.tone({ frequency: 330, type: 'triangle', duration: 0.22, volume: 0.25, delay: 0.2 });
    this.tone({ frequency: 262, type: 'triangle', duration: 0.4, volume: 0.25, delay: 0.4 });
    this.tone({ frequency: 196, end: 130, type: 'triangle', duration: 0.6, volume: 0.25, delay: 0.62 });
  }

  escaped() {
    const notes = [523, 659, 784, 1046, 784, 1046, 1318];
    notes.forEach((frequency, index) => {
      this.tone({ frequency, type: 'triangle', duration: 0.22, volume: 0.22, delay: index * 0.11 });
    });
  }

  click() {
    this.tone({ frequency: 660, type: 'sine', duration: 0.06, volume: 0.15 });
  }

  /**
   * The running loop: a soft plucked pattern in D major, two bars of eighth notes, scheduled a
   * step at a time from the game's own update so it never drifts from the action.
   */
  updateMusic(dt, running) {
    if (!this.context || this.muted || !running) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.21;
    const bass = [146.8, 0, 110, 0, 146.8, 0, 110, 0, 164.8, 0, 123.5, 0, 146.8, 0, 110, 0];
    const pluck = [587, 0, 440, 494, 0, 587, 659, 0, 587, 0, 440, 494, 392, 0, 440, 0];
    const step = this.musicStep % 16;
    this.musicStep += 1;
    if (bass[step]) this.tone({ frequency: bass[step], type: 'triangle', duration: 0.2, volume: 0.1 });
    if (pluck[step]) this.tone({ frequency: pluck[step], type: 'sine', duration: 0.16, volume: 0.055 });
  }
}
