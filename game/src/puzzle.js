// puzzle.js — the one slow rotating puzzle: three rings, each with a place to
// settle into. Rings turn only at a gentle pace, snap softly when they arrive,
// and never hurry, flash or punish. There is no score, no timer, no fail state.

import { CENTER_X, CENTER_Y, RING_OUTER, RING_MIDDLE, RING_INNER } from './scene.js';

export const SNAP_DEGREES = 5; // within this of home, a ring settles by itself
export const KEY_TURN_SPEED = 26; // degrees per second on arrow keys — unhurried
export const DRAG_SMOOTHING = 0.35; // how much of each drag step the ring follows

// Starting turns, in degrees: the moon low, the hills rolled aside, the fox askew.
const START_ANGLES = [-38, 54, -71];

const BAND_EDGES = [RING_OUTER, RING_MIDDLE, RING_INNER, 0];

export class RingPuzzle {
  constructor() {
    this.angles = [...START_ANGLES];
    this.settled = [false, false, false];
    this.selected = 0; // which ring the arrow keys turn
    this.dragging = null; // { ring, lastAngle }
    this.onSettle = null; // called with the ring index when one settles
    this.onTurn = null; // called on any ring movement (wakes the sound)
  }

  get settledCount() {
    return this.settled.filter(Boolean).length;
  }

  get allSettled() {
    return this.settled.every(Boolean);
  }

  // Which band a canvas point falls in, or -1 outside the rings.
  ringAt(x, y) {
    const dx = x - CENTER_X;
    const dy = y - CENTER_Y;
    const r = Math.hypot(dx, dy);
    for (let i = 0; i < 3; i += 1) {
      if (r <= BAND_EDGES[i] && r > BAND_EDGES[i + 1]) return i;
    }
    return -1;
  }

  pointerAngle(x, y) {
    return (Math.atan2(y - CENTER_Y, x - CENTER_X) * 180) / Math.PI;
  }

  beginDrag(x, y) {
    const ring = this.ringAt(x, y);
    if (ring === -1) return false;
    this.selected = ring;
    this.dragging = { ring, lastAngle: this.pointerAngle(x, y) };
    return true;
  }

  dragTo(x, y) {
    if (!this.dragging) return;
    const angle = this.pointerAngle(x, y);
    let delta = angle - this.dragging.lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    this.dragging.lastAngle = angle;
    this.turnRing(this.dragging.ring, delta * DRAG_SMOOTHING);
  }

  endDrag() {
    this.dragging = null;
  }

  // Arrow keys: turn the selected ring a little, at a gentle pace.
  keyTurn(direction, dtSeconds) {
    this.turnRing(this.selected, direction * KEY_TURN_SPEED * dtSeconds);
  }

  selectRing(index) {
    if (index >= 0 && index < 3) this.selected = index;
  }

  cycleSelection(step) {
    this.selected = (this.selected + step + 3) % 3;
  }

  turnRing(index, degrees) {
    if (this.settled[index]) return;
    this.angles[index] = this.wrap(this.angles[index] + degrees);
    if (this.onTurn) this.onTurn(index);
    this.maybeSettle(index);
  }

  // A ring close to home eases itself the last few degrees and rests.
  maybeSettle(index) {
    if (this.settled[index]) return;
    const off = Math.abs(this.wrap(this.angles[index]));
    if (off <= SNAP_DEGREES) {
      this.angles[index] = 0;
      this.settled[index] = true;
      if (this.onSettle) this.onSettle(index);
    }
  }

  wrap(degrees) {
    let d = degrees % 360;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return d;
  }

  // Deterministic states for screenshots and testing: set rings and settling directly.
  setState(angles, settled) {
    this.angles = [...angles];
    this.settled = [...settled];
  }

  reset() {
    this.angles = [...START_ANGLES];
    this.settled = [false, false, false];
    this.selected = 0;
    this.dragging = null;
  }
}
