// audio.js — Lullock's sound, made live with the WebAudio API: no audio files,
// no network. A soft low drone under a slow pentatonic lullaby, both eased down
// together as the scene dims. Sound only starts on a player's gesture.

const LULLABY_NOTES = [
  // [midi note, beats] — a slow C-major pentatonic descent, one phrase, looping.
  [72, 1], [69, 1], [67, 1.5], [64, 1], [67, 1], [69, 2], [64, 2],
];
const BEAT_SECONDS = 1.4; // one slow beat; the whole phrase takes about 15 seconds
const DRONE_FREQUENCIES = [110, 164.81, 220.5]; // A2, E3, A3 — a warm open fifth
const FULL_GAIN = 0.12; // quiet even at its loudest

function midiToFrequency(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class LullabyAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.droneGain = null;
    this.started = false;
    this.noteTimer = null;
    this.noteIndex = 0;
    this.volumeShare = 1;
  }

  // Build the graph on the first gesture; browsers require a user gesture.
  start() {
    if (this.started) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0;
    this.master.connect(this.context.destination);

    // The drone: three soft sines through a low-pass, breathing almost inaudibly.
    this.droneGain = this.context.createGain();
    this.droneGain.gain.value = 0.5;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    this.droneGain.connect(filter);
    filter.connect(this.master);
    for (const freq of DRONE_FREQUENCIES) {
      const osc = this.context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.connect(this.droneGain);
      osc.start();
    }
    const lfo = this.context.createOscillator();
    lfo.frequency.value = 0.07; // one slow swell every ~14 seconds
    const lfoGain = this.context.createGain();
    lfoGain.gain.value = 0.12;
    lfo.connect(lfoGain);
    lfoGain.connect(this.droneGain.gain);
    lfo.start();

    this.started = true;
    this.fadeMasterTo(FULL_GAIN, 2.5);
    this.scheduleNextNote();
  }

  fadeMasterTo(value, seconds) {
    if (!this.context || !this.master) return;
    const now = this.context.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(Math.max(0.0001, value), now + seconds);
  }

  // The quieting: ease the master gain down with the dimming, never a cut.
  setVolumeShare(share) {
    this.volumeShare = Math.max(0, Math.min(1, share));
    if (this.started) this.fadeMasterTo(FULL_GAIN * this.volumeShare, 1.5);
  }

  scheduleNextNote() {
    if (!this.context) return;
    const [midi, beats] = LULLABY_NOTES[this.noteIndex % LULLABY_NOTES.length];
    this.noteIndex += 1;
    this.playNote(midi, beats * BEAT_SECONDS);
    this.noteTimer = window.setTimeout(() => this.scheduleNextNote(), beats * BEAT_SECONDS * 1000);
  }

  playNote(midi, durationSeconds) {
    if (!this.context || !this.master) return;
    const osc = this.context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = midiToFrequency(midi);
    const gain = this.context.createGain();
    const now = this.context.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSeconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + durationSeconds + 0.1);
  }

  // A single soft chime when a ring settles — a small, warm confirmation.
  chime() {
    if (!this.started) return;
    this.playNote(84, 2.2);
    this.playNote(79, 2.6);
  }

  stop() {
    if (this.noteTimer !== null) window.clearTimeout(this.noteTimer);
    this.noteTimer = null;
    if (this.context) {
      this.fadeMasterTo(0.0001, 1.5);
    }
  }
}
