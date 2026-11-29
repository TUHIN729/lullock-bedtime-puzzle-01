// dimming.js — how the scene dims and the sound quiets as rings settle.
// Everything moves toward its target a little at a time, so the light and the
// volume never jump: a slow ease, never a cut.

export const DIM_START = 0.04; // the faintest dusk over the opening scene
export const DIM_END = 0.62; // the near-sleep dark at the end of the session
export const EASE_PER_SECOND = 0.55; // how quickly dim follows the rings

export class Dimmer {
  constructor() {
    this.progress = 0; // 0 = wide awake, 1 = every ring settled
    this.dim = DIM_START; // current darkness, eased toward its target
    this.target = DIM_START;
  }

  // Called whenever a ring settles: progress is the settled share, eased.
  setProgress(progress) {
    this.progress = Math.max(0, Math.min(1, progress));
    this.target = DIM_START + (DIM_END - DIM_START) * this.progress;
  }

  update(dtSeconds) {
    const step = 1 - Math.exp(-EASE_PER_SECOND * dtSeconds);
    this.dim += (this.target - this.dim) * step;
  }

  // Stars grow clearer as the room darkens; they are faintest at the start.
  get starBrightness() {
    return 0.45 + 0.55 * (this.dim - DIM_START) / (DIM_END - DIM_START);
  }

  get fireflyGlow() {
    return 0.35 + 0.65 * (this.dim - DIM_START) / (DIM_END - DIM_START);
  }

  // The sound's share of its full volume: full at the start, a whisper at the end.
  get volumeShare() {
    return 1 - 0.85 * (this.dim - DIM_START) / (DIM_END - DIM_START);
  }
}
