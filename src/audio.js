const MELODY = Object.freeze([
  587.33, 739.99, 880.0, 1174.66,
  987.77, 880.0, 739.99, 659.25,
  587.33, 659.25, 739.99, 880.0,
  1174.66, 987.77, 880.0, 739.99
]);

const BASS = Object.freeze([
  293.66, 369.99, 440.0, 369.99,
  246.94, 293.66, 329.63, 440.0
]);

export class LanternPostAudio {
  constructor(options = {}) {
    this.volume = typeof options.volume === 'number' ? options.volume : 0.72;
    this.context = null;
    this.master = null;
    this.delaySend = null;
    this.unlocked = false;
    this.muted = Boolean(options.muted);
    this.scheduler = null;
    this.step = 0;
    this.nextNoteTime = 0;
    this.noteLength = 0.31;
  }

  unlock() {
    if (typeof window === 'undefined') {
      return false;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return false;
    }

    if (!this.context) {
      this.context = new AudioContextClass();
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.master.connect(this.context.destination);
      this.createEcho();
      this.nextNoteTime = this.context.currentTime + 0.08;
      this.unlocked = true;
      this.startScheduler();
    }

    if (this.context.state === 'suspended') {
      this.context.resume();
    }
    return true;
  }

  createEcho() {
    const delay = this.context.createDelay(1.2);
    const feedback = this.context.createGain();
    const wet = this.context.createGain();
    delay.delayTime.value = 0.34;
    feedback.gain.value = 0.22;
    wet.gain.value = 0.18;
    this.delaySend = this.context.createGain();
    this.delaySend.gain.value = 0.5;
    this.delaySend.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(this.master);
  }

  startScheduler() {
    if (this.scheduler || !this.context) {
      return;
    }
    this.scheduler = window.setInterval(() => {
      if (!this.context) {
        return;
      }
      const maxCatchupSeconds = 1.2;
      while (this.nextNoteTime < this.context.currentTime + 0.48) {
        const oldestUsefulTime = this.context.currentTime - maxCatchupSeconds;
        if (this.nextNoteTime < oldestUsefulTime) {
          const skippedSteps = Math.ceil((oldestUsefulTime - this.nextNoteTime) / this.noteLength);
          this.step += skippedSteps;
          this.nextNoteTime += skippedSteps * this.noteLength;
          continue;
        }
        this.scheduleStep(this.step, this.nextNoteTime);
        this.step += 1;
        this.nextNoteTime += this.noteLength;
      }
    }, 90);
  }

  scheduleStep(step, time) {
    const melodyIndex = step % MELODY.length;
    const phrase = Math.floor(step / MELODY.length);
    const frequency = MELODY[melodyIndex];
    const accent = melodyIndex % 4 === 0 ? 0.18 : 0.105;
    const rest = melodyIndex === 7 || melodyIndex === 15;
    if (!rest) {
      this.pluck(frequency, time, accent, 1.15, melodyIndex % 2 === 0 ? -0.16 : 0.16);
    }
    if (melodyIndex % 4 === 0) {
      const bassFrequency = BASS[(phrase * 2 + Math.floor(melodyIndex / 4)) % BASS.length];
      this.pluck(bassFrequency, time + 0.015, 0.07, 1.8, -0.28);
    }
    if (melodyIndex % 8 === 6) {
      this.pluck(frequency * 2, time + this.noteLength * 0.5, 0.035, 0.7, 0.3);
    }
  }

  pluck(frequency, time, volume, duration, pan = 0) {
    if (!this.context || !this.master) {
      return;
    }

    const carrier = this.context.createOscillator();
    const harmonic = this.context.createOscillator();
    const gain = this.context.createGain();
    const harmonicGain = this.context.createGain();
    const panner = this.createPanner(pan);

    carrier.type = 'sine';
    harmonic.type = 'triangle';
    carrier.frequency.setValueAtTime(frequency, time);
    harmonic.frequency.setValueAtTime(frequency * 2.01, time);
    harmonicGain.gain.value = 0.19;

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    carrier.connect(gain);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(gain);
    gain.connect(panner);
    panner.connect(this.master);
    if (this.delaySend) {
      gain.connect(this.delaySend);
    }

    carrier.start(time);
    harmonic.start(time);
    carrier.stop(time + duration + 0.06);
    harmonic.stop(time + duration + 0.06);
  }

  createPanner(pan) {
    if (this.context.createStereoPanner) {
      const panner = this.context.createStereoPanner();
      panner.pan.value = pan;
      return panner;
    }
    return this.context.createGain();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master && this.context) {
      const target = this.muted ? 0 : this.volume;
      this.master.gain.cancelScheduledValues(this.context.currentTime);
      this.master.gain.setTargetAtTime(target, this.context.currentTime, 0.025);
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  playEffect(name) {
    if (!this.unlocked || !this.context || this.context.state === 'closed') {
      return false;
    }
    const now = this.context.currentTime + 0.02;
    if (name === 'collect') {
      this.pluck(880, now, 0.16, 0.55, -0.2);
      this.pluck(1174.66, now + 0.09, 0.14, 0.62, 0.12);
      this.pluck(1760, now + 0.18, 0.08, 0.7, 0.22);
      return true;
    }
    if (name === 'lantern') {
      this.pluck(587.33, now, 0.12, 1.4, -0.18);
      this.pluck(880, now + 0.04, 0.12, 1.4, 0.08);
      this.pluck(1174.66, now + 0.08, 0.1, 1.35, 0.22);
      return true;
    }
    if (name === 'door') {
      this.pluck(440, now, 0.13, 0.75, 0);
      this.pluck(659.25, now + 0.13, 0.12, 0.8, 0.12);
      return true;
    }
    if (name === 'complete') {
      const notes = [587.33, 739.99, 880, 1174.66, 1480, 1760];
      notes.forEach((frequency, index) => {
        this.pluck(frequency, now + index * 0.105, 0.13, 1.1, index % 2 ? 0.2 : -0.2);
      });
      return true;
    }
    if (name === 'soft') {
      this.pluck(987.77, now, 0.07, 0.45, 0);
      return true;
    }
    return false;
  }

  dispose() {
    if (this.scheduler) {
      window.clearInterval(this.scheduler);
      this.scheduler = null;
    }
    if (this.context && this.context.state !== 'closed') {
      this.context.close();
    }
    this.context = null;
    this.master = null;
    this.unlocked = false;
  }
}

export function createLanternAudio(options) {
  return new LanternPostAudio(options);
}
