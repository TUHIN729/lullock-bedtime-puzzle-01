// main.js — Lullock's heart: the render loop, pointer and keyboard input, the
// slow dimming, and the breathing cue that closes the session. One session, one
// puzzle, no score, no timer, no fail state.

import { RingPuzzle } from './puzzle.js';
import { Dimmer, DIM_END } from './dimming.js';
import { BreathingCue } from './breathing.js';
import { LullabyAudio } from './audio.js';
import {
  CENTER_X, CENTER_Y,
  drawBackground, drawGhost, drawRingGuides,
  drawOuterBand, drawMiddleBand, drawInnerBand,
  drawStars, drawFireflies,
} from './scene.js';

const WIDTH = 960;
const HEIGHT = 720;

const HINTS = [
  'Drag a ring slowly, or use ← → to turn the glowing ring · 1 2 3 to choose a ring',
  'One ring rests. The room is already a little darker.',
  'Two rings rest. The light is letting go, and the sound is softening.',
  'All three rings rest. Breathe with the circle.',
];

export class LullockApp {
  constructor(canvas, hintEl, beginBtn, againBtn) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.hintEl = hintEl;
    this.beginBtn = beginBtn;
    this.againBtn = againBtn;
    this.puzzle = new RingPuzzle();
    this.dimmer = new Dimmer();
    this.breathing = new BreathingCue();
    this.audio = new LullabyAudio();
    this.keys = new Set();
    this.lastTime = 0;
    this.begun = false;
    this.shotMode = false;

    this.puzzle.onSettle = (index) => this.onRingSettled(index);
    this.puzzle.onTurn = () => {
      if (this.begun) this.audio.start();
    };
  }

  start() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (shot) {
      this.shotMode = true;
      this.applyShot(shot);
      this.render();
      return;
    }
    this.bindInput();
    this.lastTime = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.update(dt);
      this.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // Deterministic states for screenshots: the session's story, frame by frame.
  // Shot mode is a still picture, not a playable session: the Begin button and
  // the play hint are put away so the picture shows only the game itself.
  applyShot(shot) {
    this.beginBtn.hidden = true;
    if (shot === 'start') {
      this.puzzle.setState([-38, 54, -71], [false, false, false]);
      this.dimmer.setProgress(0);
      this.dimmer.dim = 0.04;
      this.setHint(HINTS[0]);
    } else if (shot === 'mid') {
      this.puzzle.setState([0, 54, -71], [true, false, false]);
      this.dimmer.setProgress(1 / 3);
      this.dimmer.dim = this.dimmer.target;
      this.setHint(HINTS[1]);
    } else if (shot === 'breath') {
      this.puzzle.setState([0, 0, 0], [true, true, true]);
      this.dimmer.setProgress(1);
      this.dimmer.dim = DIM_END;
      this.breathing.setState('breathing', 2.0, 0);
      document.getElementById('hint').hidden = true;
    } else if (shot === 'sleep') {
      this.puzzle.setState([0, 0, 0], [true, true, true]);
      this.dimmer.setProgress(1);
      this.dimmer.dim = DIM_END;
      this.breathing.setState('done', 0, 3);
      document.getElementById('hint').hidden = true;
    }
    this.render();
  }

  bindInput() {
    const toCanvas = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      return [
        ((event.clientX - rect.left) / rect.width) * WIDTH,
        ((event.clientY - rect.top) / rect.height) * HEIGHT,
      ];
    };
    this.canvas.addEventListener('pointerdown', (event) => {
      const [x, y] = toCanvas(event);
      if (this.puzzle.beginDrag(x, y)) {
        this.canvas.setPointerCapture(event.pointerId);
        this.begin();
      }
    });
    this.canvas.addEventListener('pointermove', (event) => {
      if (!this.puzzle.dragging) return;
      const [x, y] = toCanvas(event);
      this.puzzle.dragTo(x, y);
    });
    this.canvas.addEventListener('pointerup', () => this.puzzle.endDrag());
    this.canvas.addEventListener('pointercancel', () => this.puzzle.endDrag());

    window.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        this.keys.add(event.key);
        this.begin();
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        this.puzzle.cycleSelection(event.key === 'ArrowDown' ? 1 : -1);
      } else if (event.key === '1' || event.key === '2' || event.key === '3') {
        this.puzzle.selectRing(Number(event.key) - 1);
      }
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.key));

    this.beginBtn.addEventListener('click', () => this.begin());
    this.againBtn.addEventListener('click', () => this.beginAgain());
  }

  // The first gesture wakes the sound and puts the Begin button away.
  begin() {
    if (!this.begun) {
      this.begun = true;
      this.audio.start();
      this.beginBtn.hidden = true;
    }
  }

  beginAgain() {
    this.puzzle.reset();
    this.dimmer.setProgress(0);
    this.dimmer.dim = 0.04;
    this.breathing.reset();
    this.againBtn.hidden = true;
    this.beginBtn.hidden = false;
    this.begun = false;
    this.setHint(HINTS[0]);
    this.audio.setVolumeShare(1);
  }

  onRingSettled(index) {
    this.audio.chime();
    this.dimmer.setProgress(this.puzzle.settledCount / 3);
    this.audio.setVolumeShare(this.dimmer.volumeShare);
    this.setHint(HINTS[this.puzzle.settledCount]);
    if (this.puzzle.allSettled) this.breathing.begin();
  }

  setHint(text) {
    this.hintEl.textContent = text;
  }

  update(dt) {
    if (this.keys.has('ArrowLeft')) this.puzzle.keyTurn(-1, dt);
    if (this.keys.has('ArrowRight')) this.puzzle.keyTurn(1, dt);
    this.dimmer.update(dt);
    this.audio.setVolumeShare(this.dimmer.volumeShare);
    this.breathing.update(dt);
    if (this.breathing.finished && this.againBtn.hidden) {
      this.againBtn.hidden = false;
      this.setHint('Good night. Lullock will keep the light low.');
    }
  }

  render() {
    const ctx = this.ctx;
    drawBackground(ctx, WIDTH, HEIGHT);
    // The ghost fades away once the picture is whole: no guide is needed then.
    if (!this.puzzle.allSettled) drawGhost(ctx);

    // The three rings, each turned by its own angle.
    const bands = [
      { angle: this.puzzle.angles[0], draw: () => drawOuterBand(ctx) },
      { angle: this.puzzle.angles[1], draw: () => drawMiddleBand(ctx) },
      { angle: this.puzzle.angles[2], draw: () => drawInnerBand(ctx) },
    ];
    for (const band of bands) {
      ctx.save();
      ctx.translate(CENTER_X, CENTER_Y);
      ctx.rotate((band.angle * Math.PI) / 180);
      band.draw();
      ctx.restore();
    }

    drawRingGuides(ctx, this.puzzle.settled);
    this.drawSelectedRing(ctx);

    // The slow dimming: one dark veil over the whole scene, deepening by degrees.
    ctx.save();
    ctx.fillStyle = `rgba(8, 10, 26, ${this.dimmer.dim.toFixed(3)})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();

    // Stars and fireflies shine through the veil: they grow clearer as the
    // room darkens, which is how the screenshots show the dimming progress.
    ctx.save();
    ctx.translate(CENTER_X, CENTER_Y);
    ctx.rotate((this.puzzle.angles[0] * Math.PI) / 180);
    drawStars(ctx, this.dimmer.starBrightness);
    ctx.restore();
    ctx.save();
    ctx.translate(CENTER_X, CENTER_Y);
    ctx.rotate((this.puzzle.angles[1] * Math.PI) / 180);
    drawFireflies(ctx, this.dimmer.fireflyGlow);
    ctx.restore();

    if (this.breathing.active || this.breathing.finished) this.drawBreathing(ctx);
  }

  // A soft highlight on the ring the arrow keys are turning.
  drawSelectedRing(ctx) {
    if (this.breathing.finished) return;
    const radii = [292, 196, 118];
    ctx.save();
    ctx.translate(CENTER_X, CENTER_Y);
    ctx.beginPath();
    ctx.arc(0, 0, radii[this.puzzle.selected], 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(201, 184, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 14]);
    ctx.stroke();
    ctx.restore();
  }

  drawBreathing(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 10, 26, 0.35)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const cx = CENTER_X;
    const cy = 330;
    const radius = 62 + 78 * this.breathing.circleShare;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(242, 223, 168, 0.10)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 223, 168, 0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#e9e6ff';
    ctx.textAlign = 'center';
    if (this.breathing.phase === 'breathing') {
      ctx.font = '34px Georgia, serif';
      ctx.fillText(this.breathing.cueText, cx, cy + 12);
      ctx.font = '16px Georgia, serif';
      ctx.fillStyle = '#9a97b3';
      ctx.fillText(this.breathing.breathLabel, cx, cy + radius + 36);
    } else if (this.breathing.phase === 'done') {
      ctx.font = '40px Georgia, serif';
      ctx.fillText('Good night.', cx, cy + 14);
      ctx.font = '17px Georgia, serif';
      ctx.fillStyle = '#9a97b3';
      ctx.fillText('Sleep well — Lullock will keep the light low.', cx, cy + 52);
    } else {
      ctx.font = '24px Georgia, serif';
      ctx.fillStyle = '#d9d6e8';
      ctx.fillText('The picture is whole. Rest now.', cx, cy + 10);
    }
    ctx.restore();
  }
}

const app = new LullockApp(
  document.getElementById('lullock'),
  document.getElementById('hint-text'),
  document.getElementById('begin'),
  document.getElementById('again'),
);
app.start();

// Exposed for headless checks: state a test can read without touching the DOM.
window.__lullock = app;
