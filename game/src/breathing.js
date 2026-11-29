// breathing.js — the short breathing cue that closes a Lullock session.
// A slowly pulsing circle, three slow breaths — in for four seconds, out for
// six — then a gentle "Good night." Nothing here counts, scores or hurries.

export const INHALE_SECONDS = 4;
export const EXHALE_SECONDS = 6;
export const BREATHS = 3;
export const SETTLE_PAUSE_SECONDS = 1.4; // a quiet beat after the last ring rests

export class BreathingCue {
  constructor() {
    this.phase = 'idle'; // idle | waiting | breathing | done
    this.elapsed = 0; // seconds inside the current phase
    this.breath = 0; // which breath we are on, 0-based
  }

  get active() {
    return this.phase === 'waiting' || this.phase === 'breathing';
  }

  get finished() {
    return this.phase === 'done';
  }

  // Called once, when the last ring settles.
  begin() {
    if (this.phase === 'idle') {
      this.phase = 'waiting';
      this.elapsed = 0;
      this.breath = 0;
    }
  }

  update(dtSeconds) {
    if (this.phase === 'idle' || this.phase === 'done') return;
    this.elapsed += dtSeconds;
    if (this.phase === 'waiting' && this.elapsed >= SETTLE_PAUSE_SECONDS) {
      this.phase = 'breathing';
      this.elapsed = 0;
    } else if (this.phase === 'breathing') {
      const breathLength = INHALE_SECONDS + EXHALE_SECONDS;
      if (this.elapsed >= breathLength) {
        this.elapsed = 0;
        this.breath += 1;
        if (this.breath >= BREATHS) this.phase = 'done';
      }
    }
  }

  // 0 at the start of a breath, 1 at its end; the circle grows on the in-breath.
  get breathProgress() {
    if (this.phase !== 'breathing') return 0;
    const breathLength = INHALE_SECONDS + EXHALE_SECONDS;
    return Math.min(1, this.elapsed / breathLength);
  }

  get inhaling() {
    return this.phase === 'breathing' && this.elapsed < INHALE_SECONDS;
  }

  get cueText() {
    if (this.phase === 'breathing') return this.inhaling ? 'Breathe in…' : 'Breathe out…';
    if (this.phase === 'done') return 'Good night.';
    return '';
  }

  get breathLabel() {
    if (this.phase === 'breathing') return `breath ${this.breath + 1} of ${BREATHS}`;
    return '';
  }

  // The circle's radius share: swells on the in-breath, releases on the out.
  get circleShare() {
    if (this.phase !== 'breathing') return 0.55;
    if (this.inhaling) {
      const t = this.elapsed / INHALE_SECONDS;
      return 0.55 + 0.45 * this.smooth(t);
    }
    const t = (this.elapsed - INHALE_SECONDS) / EXHALE_SECONDS;
    return 1 - 0.45 * this.smooth(t);
  }

  smooth(t) {
    return t * t * (3 - 2 * t);
  }

  // Deterministic states for screenshots: put the cue at an exact moment.
  setState(phase, elapsed, breath) {
    this.phase = phase;
    this.elapsed = elapsed;
    this.breath = breath;
  }

  reset() {
    this.phase = 'idle';
    this.elapsed = 0;
    this.breath = 0;
  }
}
